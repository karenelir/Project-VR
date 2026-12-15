// Extracted from the original check-in pages; behavior preserved.

function sendPepperEvent(eventMessage) {
  if (window.ALTabletBinding && typeof window.ALTabletBinding.raiseEvent === "function") {
    window.ALTabletBinding.raiseEvent(eventMessage);
  }
}
function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
}
function refreshSessions() {
  var xhr = new XMLHttpRequest();
  xhr.open("GET", "/api/summary", true);
  xhr.onreadystatechange = function () {
    if (xhr.readyState !== 4) return;
    var box = document.getElementById("sessions");
    if (xhr.status < 200 || xhr.status >= 300) {
      box.innerHTML = "Could not load sessions. Check the PC server.";
      return;
    }
    var data;
    try { data = JSON.parse(xhr.responseText); }
    catch (e) { box.innerHTML = "Invalid server response."; return; }
    var html = "";
    var i;
    for (i = 0; i < data.sessions.length; i++) {
      var session = data.sessions[i];
      var full = session.count >= session.capacity;
      var percent = Math.min(100, Math.round(100 * session.count / Math.max(1, session.capacity)));
      html += "<div class='session" + (full ? " full" : "") + "'><span class='name'>" + escapeHtml(session.session_name) + "</span>";
      var meta = [];
      if (session.game) meta.push(escapeHtml(session.game));
      if (session.start_time) meta.push(escapeHtml(session.start_time));
      if (meta.length) html += "<span class='meta'>" + meta.join(" &middot; ") + "</span>";
      html += "<div class='bar'><span style='width:" + percent + "%'></span></div>";
      html += "<div class='count'>" + session.count + " / " + session.capacity + " players" + (full ? " &middot; Full" : "") + "</div>";
      if (session.players.length) html += "<div class='players'>Checked in: " + escapeHtml(session.players.join(", ")) + "</div>";
      html += "</div>";
    }
    if (!html) html = "No active sessions. Add sessions in sessions.csv.";
    box.innerHTML = html;
  };
  xhr.send(null);
}
function finishCheckIn() {
  sendPepperEvent("checkin_finished");
  document.getElementById("status").innerHTML = "Check-in finished.";
}
window.onload = function () {
  refreshSessions();
  window.setInterval(refreshSessions, configuredNumber("dashboard_refresh_ms", 3000));
};

var currentEmail = "";
var currentSessionId = "";
var KIOSK = document.body.className.indexOf("kiosk-mode") !== -1;
if (window.self !== window.top) document.body.className += " embedded";
var EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function raisePepperEvent(eventName) {
  try {
    if (window.ALTabletBinding) {
      window.ALTabletBinding.raiseEvent(eventName);
    }
  } catch (e) {
    console.log("Pepper event error: " + e.message);
  }
}
function trim(value) { return value.replace(/^\s+|\s+$/g, ""); }
function hasClass(el, name) { return (" " + el.className + " ").indexOf(" " + name + " ") !== -1; }
function addClass(el, name) { if (!hasClass(el, name)) el.className = trim(el.className + " " + name); }
function removeClass(el, name) { el.className = trim((" " + el.className + " ").replace(" " + name + " ", " ")); }
function show(el, on) { el.style.display = on ? "block" : "none"; }

function postJson(url, data, onSuccess, onError) {
  var xhr = new XMLHttpRequest();
  xhr.open("POST", url, true);
  xhr.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
  xhr.onreadystatechange = function () {
    if (xhr.readyState !== 4) return;
    var result = {};
    try { result = JSON.parse(xhr.responseText || "{}"); }
    catch (e) { onError("The server returned an unreadable response."); return; }
    if (xhr.status >= 200 && xhr.status < 300) onSuccess(result);
    else onError(result.error || "The request failed. Please try again.");
  };
  xhr.onerror = function () { onError("Could not reach the check-in server. Please try again."); };
  xhr.send(JSON.stringify(data));
}
function getJson(url, onSuccess) {
  var xhr = new XMLHttpRequest();
  xhr.open("GET", url, true);
  xhr.onreadystatechange = function () {
    if (xhr.readyState !== 4 || xhr.status < 200 || xhr.status >= 300) return;
    try { onSuccess(JSON.parse(xhr.responseText)); } catch (e) { }
  };
  xhr.send(null);
}
var FRONTEND_CONFIG = {};
getJson("/api/config", function (config) {
  FRONTEND_CONFIG = config.frontend || {};
  window.PEPPER_SPEECH_CONFIG = config.pepper_speech || {};
});
function configuredNumber(name, fallback) {
  var value = Number(FRONTEND_CONFIG[name]);
  return value > 0 ? value : fallback;
}

/* ---------- Chips: big tap targets backed by the hidden <select>s ---------- */

function buildChips(select, container, render, onPick) {
  var chips = [];
  var i;
  for (i = 0; i < select.options.length; i++) {
    var option = select.options[i];
    if (!option.value) continue;
    var chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.setAttribute("data-value", option.value);
    chip.innerHTML = render(option);
    chip.onclick = (function (value, el) {
      return function () {
        if (hasClass(el, "full")) return;
        pickChip(select, chips, value);
        if (onPick) onPick(value);
      };
    })(option.value, chip);
    container.appendChild(chip);
    chips.push(chip);
  }
  return chips;
}
function pickChip(select, chips, value) {
  var i;
  select.value = value;
  for (i = 0; i < chips.length; i++) {
    if (chips[i].getAttribute("data-value") === value) addClass(chips[i], "selected");
    else removeClass(chips[i], "selected");
  }
}
function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
}

/* ---------- On-screen keyboard (tablet only) ---------- */

var KEYBOARDS = {
  email: [
    "1234567890".split(""),
    "qwertyuiop".split(""),
    "asdfghjkl".split(""),
    ["z", "x", "c", "v", "b", "n", "m", ".", "-", "_", "{back}"],
    ["{@}", "{.com}", "{@gmail.com}", "{@hotmail.com}", "{hide}", "{go}"]
  ],
  name: [
    "qwertyuiop".split(""),
    "asdfghjkl".split(""),
    ["z", "x", "c", "v", "b", "n", "m", "-", "'", "{back}"],
    ["{hide}", "{space}", "{go}"]
  ],
  phone: [
    ["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["+", "0", "{back}"], ["{hide}", "{go}"]
  ]
};
var MAX_LENGTH = { email: 80, name: 40, phone: 20 };
getJson("/api/config", function (config) {
  if (config.frontend && config.frontend.max_length) MAX_LENGTH = config.frontend.max_length;
});
var activeInput = null;

function fieldType(input) { return input.getAttribute("data-kb"); }

function visibleFields() {
  var form = activeInput ? activeInput.form : null;
  var list = [];
  if (!form) return list;
  var inputs = form.getElementsByTagName("input");
  var i;
  for (i = 0; i < inputs.length; i++) { if (inputs[i].getAttribute("data-kb")) list.push(inputs[i]); }
  return list;
}

// What the green key does: go to the next field, submit the email step, or just close.
function goAction() {
  var fields = visibleFields();
  var index = -1, i;
  for (i = 0; i < fields.length; i++) { if (fields[i] === activeInput) index = i; }
  if (index !== -1 && index < fields.length - 1) return "next";
  if (activeInput && activeInput.form && activeInput.form.id === "email-form") return "submit";
  return "done";
}

function nameShouldCapitalize(value) {
  return value === "" || /[\s\-']$/.test(value);
}

function keyLabel(key, type) {
  if (key === "{back}") return "&#9003;";
  if (key === "{space}") return "space";
  if (key === "{hide}") return "Hide";
  if (key === "{go}") {
    var action = goAction();
    return action === "next" ? "Next &rarr;" : action === "submit" ? "Continue &rarr;" : "Done";
  }
  if (key.charAt(0) === "{") return escapeHtml(key.slice(1, -1));
  if (type === "name" && /[a-z]/.test(key) && nameShouldCapitalize(activeInput.value)) return key.toUpperCase();
  return escapeHtml(key);
}

function keyClass(key) {
  if (key === "{go}") return "key wide go";
  if (key === "{space}") return "key space";
  if (key === "{back}" || key === "{hide}") return "key fn";
  if (key.charAt(0) === "{") return "key wide fn";
  return "key";
}

function renderKeyboard() {
  var type = fieldType(activeInput);
  var rows = KEYBOARDS[type];
  var html = "";
  var r, k;
  for (r = 0; r < rows.length; r++) {
    html += "<div class='kb-row'>";
    for (k = 0; k < rows[r].length; k++) {
      var key = rows[r][k];
      html += "<button type='button' class='" + keyClass(key) + "' data-k=\"" + escapeHtml(key) + "\">" + keyLabel(key, type) + "</button>";
    }
    html += "</div>";
  }
  var keys = document.getElementById("kb-keys");
  keys.className = type === "phone" ? "numpad" : "";
  keys.innerHTML = html;
}

function updatePreview() {
  document.getElementById("kb-label").innerHTML = escapeHtml(activeInput.getAttribute("data-kb-label") || "");
  var text = document.getElementById("kb-text");
  if (activeInput.value) text.innerHTML = escapeHtml(activeInput.value);
  else text.innerHTML = "<span class='kb-placeholder'>" + escapeHtml(activeInput.getAttribute("placeholder") || "") + "</span>";
}

function openKeyboard(input) {
  if (activeInput) removeClass(activeInput, "active");
  activeInput = input;
  addClass(input, "active");
  addClass(document.body, "kb-open");
  renderKeyboard();
  updatePreview();
  window.setTimeout(function () { if (activeInput && activeInput.scrollIntoView) activeInput.scrollIntoView(false); }, configuredNumber("keyboard_scroll_delay_ms", 50));
}

function closeKeyboard() {
  if (activeInput) removeClass(activeInput, "active");
  activeInput = null;
  removeClass(document.body, "kb-open");
}

function pressKey(key) {
  if (!activeInput) return;
  var type = fieldType(activeInput);
  var value = activeInput.value;

  if (key === "{hide}") { closeKeyboard(); return; }
  if (key === "{go}") {
    var action = goAction();
    var fields = visibleFields();
    var i;
    if (action === "next") {
      for (i = 0; i < fields.length - 1; i++) { if (fields[i] === activeInput) { openKeyboard(fields[i + 1]); return; } }
    }
    var form = activeInput.form;
    closeKeyboard();
    if (action === "submit" && form && form.onsubmit) form.onsubmit();
    return;
  }

  if (key === "{back}") {
    value = value.slice(0, -1);
  } else if (key === "{space}") {
    if (value && value.slice(-1) !== " ") value += " ";
  } else if (key === "{@}") {
    if (value.indexOf("@") === -1) value += "@";
  } else if (key === "{.com}") {
    value += ".com";
  } else if (key.indexOf("{@") === 0) {
    var at = value.indexOf("@");
    value = (at === -1 ? value : value.slice(0, at)) + key.slice(1, -1);
  } else {
    var ch = key;
    if (type === "email") ch = ch.toLowerCase();
    if (type === "name" && /[a-z]/i.test(ch)) ch = nameShouldCapitalize(value) ? ch.toUpperCase() : ch.toLowerCase();
    if (type === "phone" && ch === "+" && value.length > 0) return;
    if (type === "email" && ch === "@" && value.indexOf("@") !== -1) return;
    value += ch;
  }

  if (value.length > MAX_LENGTH[type]) return;
  activeInput.value = value;
  updatePreview();
  renderKeyboard();   // refreshes the capital-letter labels and the green key's text
}

// A physical keyboard still works (e.g. testing on the PC); only characters that fit the field get through.
var ALLOWED = { email: /[a-z0-9@._+\-]/i, name: /[a-z \-']/i, phone: /[0-9+]/ };
function typeCharacter(ch) {
  if (ch === " ") { if (fieldType(activeInput) === "name") pressKey("{space}"); return; }
  if (ALLOWED[fieldType(activeInput)].test(ch)) pressKey(ch);
}
function setUpPhysicalKeyboard() {
  document.onkeydown = function (event) {
    event = event || window.event;
    if (!activeInput || event.ctrlKey || event.metaKey || event.altKey) return true;
    var code = event.keyCode;
    if (code === 8) { pressKey("{back}"); return false; }
    if (code === 13) { pressKey("{go}"); return false; }
    if (code === 27) { closeKeyboard(); return false; }
    // Modern browsers name the key here; returning false also stops the keypress below.
    if (event.key && event.key.length === 1) { typeCharacter(event.key); return false; }
    return true;
  };
  // Fallback for old browsers that don't fill in event.key.
  document.onkeypress = function (event) {
    event = event || window.event;
    if (!activeInput) return true;
    typeCharacter(String.fromCharCode(event.charCode || event.keyCode));
    return false;
  };
}

function setUpKeyboard() {
  var inputs = document.getElementsByTagName("input");
  var i;
  for (i = 0; i < inputs.length; i++) {
    if (!inputs[i].getAttribute("data-kb")) continue;
    inputs[i].setAttribute("readonly", "readonly");   // keeps the Android keyboard from popping up
    // Open on click only, not on focus: focus fires on press, the page then tightens up for the
    // keyboard, and the release would land on another element and count as a tap outside.
    inputs[i].onclick = function () { this.blur(); openKeyboard(this); };
  }
  // Each key press redraws the keys, so stop the tap here: by the time it bubbled up to the
  // document, the tapped button would no longer be inside the keyboard and it would close.
  document.getElementById("keyboard").onclick = function (event) {
    event = event || window.event;
    if (event.stopPropagation) event.stopPropagation();
    var target = event.target || event.srcElement;
    var keys = document.getElementById("kb-keys");
    while (target && target !== this && !(target.getAttribute && target.getAttribute("data-k"))) target = target.parentNode;
    if (target && target !== this && keys.contains(target)) pressKey(target.getAttribute("data-k"));
  };
  // Tapping anywhere outside the keyboard or a text field closes it.
  document.addEventListener("click", function (event) {
    if (!activeInput) return;
    var target = event.target;
    if (!document.documentElement.contains(target)) return;
    var keyboard = document.getElementById("keyboard");
    while (target) {
      if (target === keyboard || (target.getAttribute && target.getAttribute("data-kb"))) return;
      target = target.parentNode;
    }
    closeKeyboard();
  }, false);
  setUpPhysicalKeyboard();
}

/* ---------- Check-in flow ---------- */

window.onload = function () {
  var emailForm = document.getElementById("email-form");
  var registrationForm = document.getElementById("registration");
  var donePanel = document.getElementById("done-panel");
  var message = document.getElementById("message");
  var emailButton = document.getElementById("email-button");
  var registerButton = document.getElementById("register-button");
  var backButton = document.getElementById("back-button");
  var nextButton = document.getElementById("next-player");
  var finishButton = document.getElementById("finish-checkin");
  var sessionSelect = document.getElementById("session");
  var genderSelect = document.getElementById("gender");
  var subtitle = document.getElementById("subtitle");

  function setMessage(text, isError) {
    message.textContent = text || "";
    if (isError) addClass(message, "error"); else removeClass(message, "error");
  }
  function setStep(n) {
    var i;
    for (i = 1; i <= 3; i++) {
      var step = document.getElementById("step" + i);
      if (i === n) addClass(step, "on"); else removeClass(step, "on");
    }
  }
  function sessionName(id) {
    var i;
    for (i = 0; i < sessionSelect.options.length; i++) {
      if (sessionSelect.options[i].value === id) return sessionSelect.options[i].getAttribute("data-name") || "";
    }
    return "";
  }

  var sessionChips = buildChips(sessionSelect, document.getElementById("session-chips"), function (option) {
    var sub = [];
    if (option.getAttribute("data-game")) sub.push(option.getAttribute("data-game"));
    if (option.getAttribute("data-time")) sub.push(option.getAttribute("data-time"));
    return "<span class='c-name'>" + escapeHtml(option.getAttribute("data-name") || option.text) + "</span>" +
      (sub.length ? "<span class='c-sub'>" + escapeHtml(sub.join(" · ")) + "</span>" : "") +
      "<span class='c-count'></span>";
  }, function () { setMessage(""); });
  if (sessionChips.length === 1) pickChip(sessionSelect, sessionChips, sessionChips[0].getAttribute("data-value"));
  if (!sessionChips.length) setMessage("No sessions are open right now. Please ask a team member.", true);

  var genderChips = buildChips(genderSelect, document.getElementById("gender-chips"), function (option) {
    return "<span class='c-name'>" + escapeHtml(option.text) + "</span>";
  }, function () { setMessage(""); });

  // Show how full each session is, and grey out full ones.
  function refreshCounts() {
    getJson("/api/summary", function (data) {
      var i, j;
      for (i = 0; i < data.sessions.length; i++) {
        var s = data.sessions[i];
        for (j = 0; j < sessionChips.length; j++) {
          if (sessionChips[j].getAttribute("data-value") !== s.session_id) continue;
          var full = s.count >= s.capacity;
          var counter = sessionChips[j].getElementsByTagName("span");
          counter[counter.length - 1].textContent = full ? "Full" : s.count + " / " + s.capacity + " players";
          if (full) {
            addClass(sessionChips[j], "full");
            if (sessionSelect.value === s.session_id) pickChip(sessionSelect, sessionChips, "");
          } else {
            removeClass(sessionChips[j], "full");
          }
        }
      }
    });
  }
  refreshCounts();
  window.setInterval(refreshCounts, configuredNumber("session_refresh_ms", 10000));

  if (KIOSK) setUpKeyboard();

  // As before: on Pepper's tablet, "Finish check-in" is available from the start.
  if (window.ALTabletBinding && typeof window.ALTabletBinding.raiseEvent === "function") {
    finishButton.style.display = "block";
  }

  // The bottom bar shows only the current step's buttons ("Finish check-in" is handled separately).
  function showButtons(email, back, register, next) {
    show(emailButton, email); show(backButton, back); show(registerButton, register); show(nextButton, next);
  }

  function showStep1() {
    show(emailForm, true); show(registrationForm, false); show(donePanel, false);
    showButtons(true, false, false, false);
    subtitle.textContent = "Pick your session and enter your email. New players can register here.";
    setStep(1);
  }
  function showDone(title, text) {
    show(emailForm, false); show(registrationForm, false); show(donePanel, true);
    document.getElementById("done-title").textContent = title;
    document.getElementById("done-text").textContent = text;
    subtitle.textContent = "Next player? Tap below, or finish when everyone is in.";
    setMessage("");
    setStep(3);
    showButtons(false, false, false, true);
    refreshCounts();
  }

  finishButton.onclick = function () {
    raisePepperEvent("checkin_finished");
    setMessage("Check-in finished. Thank you!");
    finishButton.disabled = true;
  };

  nextButton.onclick = function () {
    document.getElementById("email").value = "";
    document.getElementById("phone").value = "";
    document.getElementById("first-name").value = "";
    document.getElementById("last-name").value = "";
    pickChip(genderSelect, genderChips, "");
    closeKeyboard();
    setMessage("");
    showStep1();
    raisePepperEvent("next_player");
  };

  // The buttons live in the bottom bar, outside the forms, so they run the forms' submit handlers.
  emailButton.onclick = function () { emailForm.onsubmit(); };
  registerButton.onclick = function () { registrationForm.onsubmit(); };

  backButton.onclick = function () {
    closeKeyboard();
    setMessage("");
    showStep1();
  };

  emailForm.onsubmit = function (event) {
    if (event && event.preventDefault) event.preventDefault();
    closeKeyboard();
    currentEmail = trim(document.getElementById("email").value).toLowerCase();
    currentSessionId = sessionSelect.value;
    if (!currentSessionId) { setMessage("Please choose your session first.", true); return false; }
    if (!EMAIL_PATTERN.test(currentEmail)) { setMessage("Please enter a valid email address.", true); return false; }
    emailButton.disabled = true;
    setMessage("Checking your account...");
    postJson("/api/join", { email: currentEmail, session_id: currentSessionId }, function (result) {
      var where = sessionName(currentSessionId);
      if (result.status === "existing" || result.status === "already") {
        if (result.status === "already") {
          showDone("You're all set, " + result.first_name + ".", "You're already checked in" + (where ? " for " + where : "") + ".");
        } else {
          showDone("Welcome back, " + result.first_name + "!", "You're checked in" + (where ? " for " + where : "") + ". Have fun!");
        }
        raisePepperEvent("player_returned|" + result.first_name);
      } else {
        setMessage("");
        show(emailForm, false);
        show(registrationForm, true);
        showButtons(false, true, true, false);
        subtitle.textContent = "First time here? Tell us a little about you.";
        setStep(2);
        raisePepperEvent("player_new");
      }
      emailButton.disabled = false;
    }, function (errorText) {
      setMessage(errorText, true);
      emailButton.disabled = false;
    });
    return false;
  };

  registrationForm.onsubmit = function (event) {
    if (event && event.preventDefault) event.preventDefault();
    closeKeyboard();
    var data = {
      email: currentEmail,
      session_id: currentSessionId,
      phone: trim(document.getElementById("phone").value),
      first_name: trim(document.getElementById("first-name").value),
      last_name: trim(document.getElementById("last-name").value),
      gender: genderSelect.value
    };
    if (!data.first_name || !data.last_name || !data.phone) { setMessage("Please fill in your name and phone number.", true); return false; }
    if (!data.gender) { setMessage("Please choose your gender.", true); return false; }
    registerButton.disabled = true;
    setMessage("Creating your account...");
    postJson("/api/register", data, function () {
      var where = sessionName(currentSessionId);
      showDone("Welcome, " + data.first_name + "!", "Your account is ready and you're checked in" + (where ? " for " + where : "") + ".");
      raisePepperEvent("player_registered|" + data.first_name);
      registerButton.disabled = false;
    }, function (errorText) {
      setMessage(errorText, true);
      registerButton.disabled = false;
    });
    return false;
  };
};
