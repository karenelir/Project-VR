from config import SCORES_CSV
from csvHandler import load_csv


def score_value(row, *keys):
    normalized = {}
    for key, value in row.items():
        normalized[(key or "").strip().lower().replace(" ", "_").replace("-", "_")] = (value or "").strip()
    for key in keys:
        value = normalized.get(key)
        if value:
            return value
    return ""


def get_scores(requested_session):
    rows = load_csv(SCORES_CSV)

    if not rows:
        return {
            "error": "scores.csv has no player rows yet. Add one row per player with a score.",
            "csv_file": SCORES_CSV
        }, 404

    session_values = [score_value(row, "session_id", "session") for row in rows]
    selected_session = requested_session
    if not selected_session:
        for value in reversed(session_values):
            if value:
                selected_session = value
                break
    if selected_session:
        rows = [row for row in rows if score_value(row, "session_id", "session") == selected_session]

    players = []
    for row in rows:
        score = score_value(row, "score", "points", "player_score")
        if not score:
            continue
        name = score_value(row, "player_name", "name", "player", "full_name")
        if not name:
            first = score_value(row, "first_name")
            last = score_value(row, "last_name")
            name = (first + " " + last).strip() or score_value(row, "email") or "Player"
        players.append({
            "name": name,
            "email": score_value(row, "email"),
            "score": score
        })

    if not players:
        return {
            "error": "No scored players matched the requested/latest session. Check the session_id and score columns.",
            "session_id": selected_session,
            "csv_file": SCORES_CSV
        }, 404

    game = next((score_value(row, "game", "game_name") for row in rows if score_value(row, "game", "game_name")), "")
    outcome = next((score_value(row, "outcome", "result") for row in rows if score_value(row, "outcome", "result")), "played").lower()
    if outcome not in ("win", "lose", "tie", "played"):
        outcome = "played"
    team = next((score_value(row, "team", "team_name", "group") for row in rows if score_value(row, "team", "team_name", "group")), "")
    numeric_scores = []
    for player in players:
        try:
            numeric_scores.append(float(player["score"]))
        except (TypeError, ValueError):
            pass
    total = float(sum(numeric_scores))
    total_score = str(int(total)) if total.is_integer() else str(total)

    return {
        "status": "ok",
        "csv_file": SCORES_CSV,
        "session_id": selected_session,
        "outcome": outcome,
        "game": game,
        "team": team,
        "score": total_score,
        "players": players
    }, 200
