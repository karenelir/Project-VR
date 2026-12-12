# Pepper: Your Zero Latency VR Host

**GIN456 Human-Robot Interaction, final project**
Team: Karen, Lea, Myriam, Jimmy

Pepper works as the host of a Zero Latency VR arena. It welcomes the group when they arrive, helps them choose a game, and checks every player in. It keeps them busy with mini-games while they wait. After the game it celebrates their result with them and takes a team photo.

Each use case is its own Choregraphe project (Choregraphe 2.5.5, NAOqi 2.5). The projects follow the course template:
- Say boxes and QiChat dialog boxes for speech.
- Python "Show Web View" boxes that put HTML pages on the tablet.
- Tablet pages that send taps back to the behavior as ALMemory events, through `html/js/qievents.js`.

Two PC programs extend what Pepper can do on its own:
- A Flask server for check-in and scores (`pepperApp`).
- A MediaPipe hand-shape server for camera Rock-Paper-Scissors (`UC06_RPS_Server`).

## Demo video

[`Pepper_HandsOn_Demo_GitHub (1).mp4`](Pepper_HandsOn_Demo_GitHub%20(1).mp4) runs 6:36 and shows each use case in turn:

| Time | Use case |
|---|---|
| 0:15 | UC-01 Welcome the Customer |
| 1:00 | UC-02 Choose a Game |
| 2:12 | UC-03 Check In the Customer |
| 3:08 | UC-05 Celebrate with the User |
| 4:48 | UC-06 Waiting Room |

## Presentation

The animated slides: [Pepper: Your Zero Latency VR Host](https://claude.ai/artifact/79Jm45SKsSXtc4KcXeJ3Eg#slide-3dd33bdac6c2)

## Use cases and work split

| Use case | Folder | What Pepper does | Done by | Status |
|---|---|---|---|---|
| UC-01 Welcome the Customer | `UC01_WelcomeTheCustomer` | Greets the group, introduces itself, and asks if it is their first visit (yes / no / some of us). Then it gives the full intro or a short welcome back. | Lea | Done |
| UC-02 Choose a Game | `UC02_ChooseGame` | Shows the game list on the tablet and describes the game the group picks, with its video. Then it asks which mode they want and confirms the choice. | Karen, Myriam | Done |
| UC-03 Check In the Customer | `UC03_CheckInCustomer` + `pepperApp` | Opens the check-in page, on the tablet or by QR code on the players' phones. It registers new players, greets returning ones, and saves everything on the PC server. | Jimmy | Done |
| UC-04 Watch the Game Trailer and Explain Rules | none | Planned: Pepper first shows a video of the selected game, then explains its rules and safety points. | none | Not implemented: we could not get access to the game videos |
| UC-05 Celebrate with the User | `UC05_CelebrateWithTheUser` | Gets the team's score, celebrates with a dance, and reacts to each player's score. Then it takes a team photo or selfie (shown with a QR code) and asks for a rating. | Myriam, Lea, Jimmy | Done |
| UC-06 Waiting Room (new) | `UC06_WaitingRoom` + `UC06_RPS_Server` | Keeps the group busy before their game with a games hub: Rock-Paper-Scissors with a real hand in front of Pepper's camera, whack-a-mole, memory, tic-tac-toe, and a photo. | Karen, Lea, Myriam | Done |
| Photo with Pepper, Christmas edition (new) | `PhotoWithPepper` | The photo part of UC-05 as a standalone, Christmas-themed project with festive poses, snow, lights and sounds. | Myriam | Done |

The corrected use cases (tables and storyboards, matching this code) are in the final report.

## Repository layout

```
UC01_WelcomeTheCustomer/    Choregraphe project (.pml, behavior_1, html/)
UC02_ChooseGame/            Choregraphe project
UC03_CheckInCustomer/       Choregraphe project: one Python box that opens the check-in page
pepperApp/                  Flask server on the PC for UC-03 and UC-05
  server/app.py               /join, /api/join, /api/register, /api/summary, /api/scores, /scoreboard
  server/config.json          server settings and Pepper's speech texts
  server/data/*.csv           customers, check-ins, sessions, scores
  html/, static/              check-in page and scoreboard
UC05_CelebrateWithTheUser/  Choregraphe project
UC06_WaitingRoom/           Choregraphe project (hub, rps, mole, memory, ttt, photo pages)
UC06_RPS_Server/            MediaPipe hand-shape server for camera Rock-Paper-Scissors
PhotoWithPepper/            Choregraphe project, Christmas edition
```

Tablet pages, scripts and styles are in each project's `html/` folder (`html/pages`, `html/js`, `html/css`), and images are in `html/pics`.

## How to run

1. Open a project's `.pml` file in Choregraphe, connect to Pepper, and press Play.
2. **UC-03 and UC-05:** start the server on a PC on the same network as Pepper:
   ```
   pip install flask qrcode
   python pepperApp/server/app.py
   ```
   Then put the PC's LAN IP in the "Customer Check-In" box of UC-03 (`http://<PC-IP>:5000/join`) and in UC-05's "Get Game Result" box. Don't use `localhost`, because on Pepper that points to the robot itself. If the server can't be reached, UC-05 falls back to the staff result page on the tablet.
3. **UC-06 camera Rock-Paper-Scissors:** start the UC-06 behavior first. Then run `UC06_RPS_Server/start_server.bat <pepper-ip>`; setup details are in [`UC06_RPS_Server/README.md`](UC06_RPS_Server/README.md). Without the server, the game switches to the tap version by itself.

Some projects have their own README with the box-by-box flow: UC-01, UC-03, UC-05, UC06_RPS_Server and PhotoWithPepper.

## Deliverables

- Project code: the folders above.
- Demo video: `Pepper_HandsOn_Demo_GitHub (1).mp4`.
- Final report (PDF): introduction, proposal and motivation, use cases with storyboards, personas, implementation, challenges, conclusion.
- Presentation: [animated slides](https://claude.ai/artifact/79Jm45SKsSXtc4KcXeJ3Eg#slide-3dd33bdac6c2).
