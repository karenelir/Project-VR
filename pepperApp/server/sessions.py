from config import SESSIONS_CSV
from csvHandler import load_csv


def active_sessions():
    sessions = []
    for row in load_csv(SESSIONS_CSV):
        if row.get("active", "1").strip().lower() not in ("1", "true", "yes", "active"):
            continue
        session_id = row.get("session_id", "").strip()
        if not session_id:
            continue
        capacity_text = row.get("capacity", "8").strip()
        try:
            capacity = max(1, int(capacity_text))
        except ValueError:
            capacity = 8
        session_name = row.get("session_name", "").strip() or session_id
        game = row.get("game", "").strip()
        start_time = row.get("start_time", "").strip()
        label = session_name
        if game:
            label += " - " + game
        if start_time:
            label += " - " + start_time
        sessions.append({
            "session_id": session_id,
            "session_name": session_name,
            "game": game,
            "start_time": start_time,
            "capacity": capacity,
            "label": label
        })
    return sessions


def get_session(session_id):
    for session in active_sessions():
        if session["session_id"] == session_id:
            return session
    return None
