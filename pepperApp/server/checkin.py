import re
import uuid
from datetime import datetime

from config import CUSTOMERS_CSV, CHECKINS_CSV, CUSTOMER_FIELDS, CHECKIN_FIELDS
from csvHandler import load_csv, write_csv_row


def find_customer(email):
    for customer in load_csv(CUSTOMERS_CSV):
        if customer.get("email", "").strip().lower() == email:
            return customer
    return None


def session_players(session_id):
    players = {}
    for row in load_csv(CHECKINS_CSV):
        if row.get("session_id", "") != session_id:
            continue
        email = row.get("email", "").strip().lower()
        if not email or email in players:
            continue
        players[email] = row.get("first_name", "")
    return players


def add_checkin(customer, session, account_status):
    checkin_id = uuid.uuid4().hex
    row = {
        "checkin_id": checkin_id,
        "timestamp": datetime.now().astimezone().isoformat(timespec="seconds"),
        "email": customer["email"],
        "phone": customer.get("phone", ""),
        "first_name": customer.get("first_name", ""),
        "last_name": customer.get("last_name", ""),
        "gender": customer.get("gender", ""),
        "session_id": session["session_id"],
        "session_name": session["session_name"],
        "game": session["game"],
        "start_time": session["start_time"],
        "account_status": account_status
    }
    write_csv_row(CHECKINS_CSV, CHECKIN_FIELDS, row)
    return checkin_id


def session_full(session):
    return len(session_players(session["session_id"])) >= session["capacity"]


def valid_email(email):
    return re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email or "") is not None


def register_new_customer(customer):
    write_csv_row(CUSTOMERS_CSV, CUSTOMER_FIELDS, customer)
