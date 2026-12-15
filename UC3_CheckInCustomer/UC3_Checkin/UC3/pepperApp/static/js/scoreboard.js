// Extracted from the original scoreboard; behavior preserved.

function getParameter(name) {
    var query = window.location.search.substring(1).split("&");
    var prefix = name + "=";
    var i;
    for (i = 0; i < query.length; i++) {
        if (query[i].indexOf(prefix) === 0) {
            return decodeURIComponent(query[i].substring(prefix.length).replace(/\+/g, " "));
        }
    }
    return "";
}
function setText(element, text) {
    if (typeof element.textContent !== "undefined") { element.textContent = text; }
    else { element.innerText = text; }
}
var players = [];
var playersValue = getParameter("players");
try { players = playersValue ? JSON.parse(playersValue) : []; } catch (e) { players = []; }
var game = getParameter("game");
if (game) { setText(document.getElementById("game"), game); }
if (players && players.length) {
    var body = document.getElementById("scoreRows");
    var total = 0;
    var numericCount = 0;
    var i;
    for (i = 0; i < players.length; i++) {
        var row = document.createElement("tr");
        var rankCell = document.createElement("td");
        var nameCell = document.createElement("td");
        var scoreCell = document.createElement("td");
        var scoreText = String(players[i].score || "0");
        setText(rankCell, String(i + 1));
        rankCell.className = "rank";
        setText(nameCell, String(players[i].name || "Player"));
        setText(scoreCell, scoreText + " pts");
        scoreCell.className = "points";
        row.appendChild(rankCell);
        row.appendChild(nameCell);
        row.appendChild(scoreCell);
        body.appendChild(row);
        var numericScore = parseFloat(scoreText.replace(/,/g, ""));
        if (!isNaN(numericScore)) { total += numericScore; numericCount++; }
    }
    document.getElementById("scoreTable").style.display = "table";
    if (numericCount) {
        var totalText = (Math.floor(total) === total) ? String(total) : total.toFixed(2);
        setText(document.getElementById("totalScore"), totalText + " pts");
        document.getElementById("totalLine").style.display = "block";
    }
} else {
    document.getElementById("emptyMessage").style.display = "block";
}
