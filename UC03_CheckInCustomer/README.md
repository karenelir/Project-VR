# UC03 - Multi-Player Check-In (Choregraphe)

Open `UC03_CheckInCustomer.pml` in Choregraphe. Pepper opens a full-screen, landscape check-in page on its tablet. Players can sign in directly there, one after another, or use the optional QR code to check in from their phones. The PC dashboard at `/` continues to show the live session list and player counts.

## Setup

1. Put the PC and phones on the same Wi-Fi/LAN. The phones must be able to reach the PC server.
2. Edit `pc_server/sessions.csv` with the real session IDs, names, games, start times, and capacities. The included Session 1/2/3 rows are examples. Give every scheduled slot a unique `session_id` (including its date/time) so old check-ins do not count toward a later session.
3. On the PC, install dependencies with `pip install -r pc_server/requirements.txt`, then run `python pc_server/app.py`.
4. Open `behavior_1/behavior.xar` in Choregraphe and replace `http://192.168.1.50:5000/join` in the Customer Check-In box with the PC's LAN IP, keeping `/join` at the end. Do not use `127.0.0.1` or `localhost`; those point to Pepper itself when entered on Pepper.
5. Connect behavior start to the box's `onStart`. Connect `onSuccess` to the next use case.
6. Run the behavior on Pepper. The check-in page now follows the dark, high-contrast UC05 style, with bright blue/cyan controls and a large input / next-step layout. When a player focuses an input, the page hides the QR and extra text, then scrolls the field into view above the keyboard. New-player registration replaces the email form so both forms do not overlap. The QR code remains an optional phone route and uses the PC's LAN address.
7. Pepper uses ALAnimatedSpeech with built-in gestures to welcome players, explain the new-account fields, greet returning players, and prompt the next player between sign-ins.
8. When everyone is done, tap **Finish check-in** on Pepper's tablet. Pepper then proceeds to the next use case.

On Windows, the PC app stores `customers.csv`, `checkins.csv`, and `sessions.csv` in `%LOCALAPPDATA%\ZeroLatencyCheckIn` so registration works even when `C:\pepperApp` is not writable. On first start it copies any existing CSV files from beside `app.py` into that folder. Close those CSVs in Excel while players are checking in. Set the `PEPPER_DATA_DIR` environment variable before starting the app to use a different writable folder. Each session's capacity controls how many distinct email addresses can join it.
