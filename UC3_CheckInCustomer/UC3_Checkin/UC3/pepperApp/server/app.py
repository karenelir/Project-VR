import base64
import io
import os
import socket
import threading

import qrcode
from flask import Flask, jsonify, render_template, request

from checkin import (
    add_checkin, find_customer, register_new_customer, session_full,
    session_players, valid_email,
)
from config import (
    APP_ROOT, CONFIG, DATA_DIR, SCORES_CSV, SERVER_SETTINGS,
)
from csvHandler import initialize_csv_files
from scoreHandler import get_scores
from sessions import active_sessions, get_session

app = Flask(
    __name__,
    template_folder=os.path.join(APP_ROOT, "html"),
    static_folder=os.path.join(APP_ROOT, "static"),
    static_url_path="/static",
)
CSV_LOCK = threading.Lock()


def get_payload():
    return request.get_json(silent=True) or request.form.to_dict()


def qr_data_uri(url):
    image = qrcode.make(url)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")


def public_base_url():
    configured = os.environ.get(SERVER_SETTINGS["public_url_env"], "").strip().rstrip("/")
    if configured:
        return configured
    incoming_host = request.host.split(":", 1)[0].lower()
    if incoming_host in ("localhost", "127.0.0.1", "0.0.0.0"):
        try:
            address = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            address.connect(("192.0.2.1", 80))
            host_ip = address.getsockname()[0]
            address.close()
        except Exception:
            host_ip = socket.gethostbyname(socket.gethostname())
        port = request.environ.get("SERVER_PORT", str(SERVER_SETTINGS["port"]))
        return "%s://%s:%s" % (request.scheme, host_ip, port)
    return request.host_url.rstrip("/")


initialize_csv_files(app)


@app.get("/")
def host_dashboard():
    join_url = public_base_url() + "/join?phone=1"
    return render_template("app.html", page="host", join_url=join_url, qr_data=qr_data_uri(join_url))


@app.get("/join")
def join_page():
    with CSV_LOCK:
        sessions = active_sessions()
    join_url = public_base_url() + "/join?phone=1"
    phone_mode = request.args.get("phone", "") == "1"
    return render_template("app.html", page="join", sessions=sessions, join_url=join_url, qr_data=qr_data_uri(join_url), phone_mode=phone_mode)


@app.get("/scoreboard")
def scoreboard_page():
    return render_template("scoreboard.html")


@app.get("/api/config")
def public_config():
    """Pepper's Choregraphe and the browser can read the editable public settings."""
    return jsonify(
        frontend=CONFIG["frontend"],
        pepper_speech=CONFIG["pepper_speech"],
    )


@app.get("/api/summary")
def summary():
    with CSV_LOCK:
        sessions = active_sessions()
        result = []
        for session in sessions:
            players = session_players(session["session_id"])
            result.append({
                "session_id": session["session_id"],
                "session_name": session["session_name"],
                "game": session["game"],
                "start_time": session["start_time"],
                "capacity": session["capacity"],
                "count": len(players),
                "players": list(players.values())
            })
    return jsonify(sessions=result)


@app.get("/health")
def health():
    return jsonify(status="ok")


@app.get("/api/scores")
def scores_for_choregraphe():
    """Return score rows for Pepper. Choregraphe owns all display and celebration."""
    requested_session = request.args.get("session_id", "").strip()
    with CSV_LOCK:
        result, status_code = get_scores(requested_session)
    return jsonify(result), status_code


@app.post("/api/join")
def check_email_and_session():
    data = get_payload()
    email = data.get("email", "").strip().lower()
    session_id = data.get("session_id", "").strip()

    if not valid_email(email):
        return jsonify(status="error", error="Enter a valid email address."), 400

    with CSV_LOCK:
        session = get_session(session_id)
        if not session:
            return jsonify(status="error", error="Choose an available session."), 400

        customer = find_customer(email)
        if not customer:
            if session_full(session):
                return jsonify(status="error", error="That session is full. Please choose another session."), 409
            return jsonify(status="new")

        players = session_players(session_id)
        if email in players:
            return jsonify(status="already", first_name=customer["first_name"])
        if len(players) >= session["capacity"]:
            return jsonify(status="error", error="That session is full. Please choose another session."), 409

        add_checkin(customer, session, "Returning")
        return jsonify(status="existing", first_name=customer["first_name"])


@app.post("/api/register")
def register_customer():
    data = get_payload()
    email = data.get("email", "").strip().lower()
    session_id = data.get("session_id", "").strip()
    phone = data.get("phone", "").strip()
    first_name = data.get("first_name", "").strip()
    last_name = data.get("last_name", "").strip()
    gender = data.get("gender", "")

    if not valid_email(email):
        return jsonify(error="Enter a valid email address."), 400
    if not all([phone, first_name, last_name]):
        return jsonify(error="Complete all fields."), 400
    if gender not in ("Male", "Female"):
        return jsonify(error="Select Male or Female."), 400

    try:
        with CSV_LOCK:
            session = get_session(session_id)
            if not session:
                return jsonify(error="Choose an available session."), 400

            customer = find_customer(email)
            if customer:
                players = session_players(session_id)
                if email in players:
                    return jsonify(status="already", first_name=customer["first_name"]), 200
                if len(players) >= session["capacity"]:
                    return jsonify(error="That session is full. Please choose another session."), 409
                add_checkin(customer, session, "Returning")
                return jsonify(status="existing", first_name=customer["first_name"]), 200

            if session_full(session):
                return jsonify(error="That session is full. Please choose another session."), 409

            customer = {
                "email": email,
                "phone": phone,
                "first_name": first_name,
                "last_name": last_name,
                "gender": gender
            }
            register_new_customer(customer)
            add_checkin(customer, session, "New")
    except OSError:
        app.logger.exception("Could not write check-in CSV files")
        return jsonify(error="Could not save the player. Check that the CSV files are not open in Excel and that this folder is writable: " + DATA_DIR), 500

    return jsonify(status="registered", first_name=first_name), 201


if __name__ == "__main__":
    print("Score CSV: " + SCORES_CSV)
    print("Score API: http://<PC-LAN-IP>:%s/api/scores" % SERVER_SETTINGS["port"])
    app.run(
        host=SERVER_SETTINGS["host"],
        port=SERVER_SETTINGS["port"],
        threaded=SERVER_SETTINGS["threaded"],
        debug=SERVER_SETTINGS["debug"],
    )
