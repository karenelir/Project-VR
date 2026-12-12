# UC01 - Welcome the Customer

Choregraphe project for Pepper (reception of a free-roam VR venue). Pepper waits in reception, greets the
group of customers when they tap the tablet, asks whether it is their first time, and gives a different
welcome to new, returning or mixed groups. The answer is saved in ALMemory for UC02 (Check In).

Built the same way as `UC02_ChooseGame` and `UC05_CelebrateWithTheUser`: Say boxes, one qichat dialog box,
Python boxes, and tablet pages that send taps back to Pepper as ALMemory events
(`html/js/qievents.js`).

Open `UC01_WelcomeTheCustomer.pml` in Choregraphe. The app uuid is `uc01_welcomethecustomer-3b8d52`
(`manifest.xml`); the behavior is `behavior_1` (interactive, may start on user request).

## Project files

| File | Role |
|---|---|
| `behavior_1/behavior.xar` | All boxes, their Python code, parameters and links |
| `visitor_d/visitor_d_enu.top` | qichat topic `visitor_d` (English) that listens to the answer |
| `html/pages/welcome.html` | Attract screen with "Tap to start", then "Hello everyone!" |
| `html/pages/visitor.html` | "Is this your first time here?" answer buttons (`?hint=1` = highlighted version) |
| `html/pages/newvisitor.html` | Free-roam VR introduction (`?mixed=1` = mixed-group titles) |
| `html/pages/welcomeback.html` | Short welcome back for returning players |
| `html/js/qievents.js` | `raiseEvent(name, value)`: tablet → ALMemory event (course template) |
| `html/js/uc01.js` | Page helpers: `uc01Param`, `uc01SetBackdrop`, `uc01Choose` |
| `html/css/uc01.css` | Shared style of the UC01 pages |

The other pages, scripts and pictures in `html/` come from the course template or the other use cases
and are not opened by UC01 (only `zerovr.png` and `spacemarines.png` are used as backdrops).

## Flow (behavior_1)

| Use case step | Box(es) | Tablet page |
|---|---|---|
| PRECOND-1 - idle in reception | Init | `welcome.html` (attract screen) |
| Step 1 - customers arrive | Wait For Customer (step 1) | `welcome.html` switches to "Hello everyone!" |
| 3a - greet the group | Welcome Group (3a), with a wave | - |
| 3a1 - first time? | Ask Group (3a1) | `visitor.html`, shown at the same time as the question |
| Step 4 / 3a2 - answer (voice or tap) | visitor_d → Save Visitor Status | - |
| 4a - answer not recognized / silence | visitor_d `showButtons` | `visitor.html?hint=1` |
| 5a - new customers | New Customer Intro (5a) | `newvisitor.html` |
| 5b - returning customers | Welcome Back (5b) | `welcomeback.html` |
| Open issue - mixed group | Mixed Group Welcome → New Customer Intro | `newvisitor.html?mixed=1` |

The single-customer path ("Welcome (step 2)" and "Ask First Time (step 3)") was removed in v1.4:
customers always come as a group.

### Links

```
start → Init → Show Web View (welcome) → Wait For Customer
Wait For Customer.group (number) → Welcome Group
Welcome Group → Ask Group  +  Show Web View (question)        (in parallel)
Ask Group → visitor_d
visitor_d.visitorStatus (string) → Save Visitor Status.onStart          (store only)
visitor_d.onStopped              → Save Visitor Status.onDialogStopped  (route)
visitor_d.showButtons            → Show Web View (tap your answer, 4a)
Save.newVisitor       → New Customer Intro + Show Web View (new intro)
Save.returningVisitor → Welcome Back       + Show Web View (welcome back)
Save.mixedGroup       → Mixed Group Welcome + Show Web View (mixed intro)
Mixed Group Welcome → New Customer Intro
New Customer Intro / Welcome Back → end of behavior
```

## Boxes

- **Init** - `Stand` posture, basic awareness `SemiEngaged` with head-only tracking, white eyes.
- **Show Web View** (6 copies) - opens `http://198.18.0.1/apps/<package uuid>/pages/<Page>?<Query>&t=<time>`
  with `ALTabletService.showWebview`. Parameters `Page` and `Query`; Query values are URL-encoded and
  `t=` is a cache buster. Does not call `cleanWebview()`. Without a tablet it just logs and continues.
- **Wait For Customer (step 1)** - waits for `customerTapped` (the "Tap to start" button), then counts
  the people (see Detection) and fires `group(count)`.
- **Say boxes** (Welcome Group, Ask Group, Mixed Group Welcome, New Customer Intro, Welcome Back) -
  `ALAnimatedSpeech`, speed 90 %. When the text contains an explicit `^start(...)` animation, contextual
  gestures are switched off so the two animations don't fight.
- **visitor_d** - dialog box running topic `visitor_d`. Outputs `visitorStatus` (string), `showButtons`,
  `onStopped`. Locks the Speech and Speech recognition resources.
- **Save Visitor Status** - stores the answer on `onStart`, routes on `onDialogStopped` (see v1.6).
  Unknown values fall back to `new` (the longer introduction).

## Detection (Wait For Customer box)

- **Real robot**: nothing starts before "Tap to start" is tapped. Pepper then waits 0.8 s for the rest of
  the group to come into view and counts the people in `EngagementZones/PeopleInZone1` and `PeopleInZone2`
  (fallback: `PeoplePerception/VisiblePeopleList`). The count is always at least 2.
- After detection, basic awareness switches to `FullyEngaged` (head only) so Pepper stays on the customer
  and doesn't turn between people while talking.
- The box stores `UC01/GroupSize` and raises `customerDetected`, which switches `welcome.html` to the greeting.
- **Optional**: `Also start when someone walks up` also starts on `EngagementZones/PersonEnteredZone1`,
  `PersonEnteredZone2` or `PersonApproached` (off by default).
- **Virtual robot** (no tablet, so nobody can tap): detection is simulated after 3 s, with
  `Simulated people count` people (default 2). `Simulate detection after (s)` > 0 forces simulation on the
  real robot too.

## Dialog (visitor_d)

| Answer | Voice (concept) | Tablet event | `$visitorStatus` |
|---|---|---|---|
| First time | `~firstTime` (yes, yeah, first time, we're new, all of us…) | `yesAnswer` | `new` |
| Been here before | `~returning` (no, been here before, none of us…) | `noAnswer` | `returning` |
| Some of us | `~mixed` (some of us, one of us, my friends are, both…) | `mixedAnswer` | `mixed` |

Every answer sets `$visitorStatus` and `$onStopped=1`. Other rules (the dialog keeps listening):

- `e:Dialog/NotUnderstood` (4a): "Sorry, I didn't quite catch that…", asks again, `$showButtons=1`.
- `e:Dialog/NotSpeaking15` (15 s of silence): "Take your time!", `$showButtons=1`.
- "what? / pardon / can you repeat": Pepper repeats the question.
- "what is free roam?": short explanation, then the question again.

## Tablet ↔ Pepper events

| Event (ALMemory) | Raised by | Listened by |
|---|---|---|
| `customerTapped` | `welcome.html` "Tap to start" | Wait For Customer |
| `customerDetected` (people count) | Wait For Customer | `welcome.html` (shows "Hello everyone!") |
| `yesAnswer` / `noAnswer` / `mixedAnswer` | `visitor.html` buttons | visitor_d (`e:` rules) |

`uc01Choose(btn, event, value, keepSending)` marks the tapped button, fades the others, locks the page and
raises the event. On `visitor.html` it resends the event every 2 s (15 sends, about 30 s) until Pepper
changes the page (see v1.7).

## Postconditions

- **POSTCOND-1**: ALMemory holds `UC01/VisitorStatus` (`new`, `returning` or `mixed`),
  `UC01/LastVisitTime` (`YYYY-MM-DD HH:MM:SS`, by Save Visitor Status) and `UC01/GroupSize`
  (at least 2, by Wait For Customer), for the next use case.
- **POSTCOND-2**: both endings finish with "let's get you checked in" and the behavior ends (next: UC-02 Check In).

## Open issue: groups with conflicting answers

If the group answers "some of us" by voice, Pepper welcomes back the regulars, welcomes the first-timers,
and then gives the full introduction (`newvisitor.html?mixed=1`) so nobody is left out.

## Testing on the virtual robot

Press Play, wait 3 seconds for the simulated detection, then type in the Dialog panel:
`yes` (5a), `no` (5b), `some of us` (mixed group), or something random like `banana` (extension 4a).

## Known limitations

- The "Some of us" button exists in `visitor.html` but is hidden by CSS (`#mixedBtn { display: none; }`),
  so on the tablet only **Yes** and **No** are visible. The mixed answer works by voice only.
- Ask Group and the 4a re-ask say "Say yes or no": Pepper does not mention "some of us", so customers
  have to think of it themselves.
- Some code comments are older than v1.4 (the topic header mentions "Ask First Time (step 3)"; the Wait
  For Customer docstring calls the tap a fallback).
- Very short answers such as "never" or "not really" can be ambiguous; test them on the real robot.

## Version history

- **v1.3 - Speech smoothness**: speed 90 %; no random gestures on top of an explicit `^start` animation;
  no `^wait` in the middle of a sentence; head-only tracking locked on the customer after the tap;
  no `cleanWebview()` before each page (white flash); the answer page appears while Pepper asks.
- **v1.4 - Group only**: single-customer boxes removed; always "Hello everyone" and the group question;
  `UC01/GroupSize` is at least 2.
- **v1.5 - Tablet black screen**: `newvisitor.html` no longer uses a full-screen `filter: blur()` or
  clip-path/transform animations (Pepper's old tablet browser failed to draw them); the cards only fade in.
- **v1.6 - Behavior ended right after the answer**: qichat sets `$visitorStatus` and `$onStopped=1`
  together. Routing right away started the next Say box while ALDialog was still stopping, which cut the
  speech and ended the behavior. Save Visitor Status now only stores on `onStart` and routes on
  `onDialogStopped`, 0.5 s after the dialog has shut down.
- **v1.7 - Tablet taps ignored**: the answer page appears before visitor_d listens, so an early tap was
  lost and the buttons stayed locked. `uc01Choose(..., true)` now resends the event every 2 s
  (up to about 30 s); the dialog takes the first one it receives.
