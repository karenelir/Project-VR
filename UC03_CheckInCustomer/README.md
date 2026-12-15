# UC03 - Multi-Player Check-In (Choregraphe)

## Setup

1. Connect Pepper, the PC and customer phones to a mutually reachable local network.
2. On the PC, go to `pepperApp/server` and install dependencies: `python -m pip install flask "qrcode[pil]"`.
3. Edit `config.json` and the session data in `data/sessions.csv` as needed. Start the server with `python app.py`. Data defaults to `pepperApp/server/data`; `PEPPER_DATA_DIR` can override this folder.
4. Open `UC03_CheckInCustomer.pml` in Choregraphe. In the Customer Check-In Python box, set `SERVER_URL` to the PC's LAN address and port (without `/join`), e.g. `http://10.10.42.225:5000`. Allow inbound TCP port 5000 on the PC firewall as needed.
5. Run the behavior. The tablet opens `/join`, and staff can open `/` on the PC. Phones can scan the QR code.

## Speech and gestures

Every spoken UC-03 sentence and explicit animation is configured in `pepperApp/server/config.json`, under `pepper_speech`. Edit `text`, `gesture` (animation path or null), and `movement` (`disabled`, `contextual`, or `random`). Use `{first_name}` in personalized sentences. Restart Flask after editing the file, then restart the Choregraphe behavior to retrieve the new configuration. There is no need to edit the robot dialogue code again.

Pepper fetches `/api/config` directly at startup and retains the successfully loaded configuration in memory. If the server is unreachable on the first start, no configuration is available, so the behavior logs the error and emits onFailure without speaking. If the configuration was already loaded, the configured error message can be spoken. ALTextToSpeech remains the fallback if ALAnimatedSpeech fails.

The phone interface does not directly trigger robot speech. Customer registration, CSV files, dashboard, QR check-in and the score API are otherwise unchanged.
