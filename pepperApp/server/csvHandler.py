import csv
import os
import shutil

from config import (
    SERVER_DIR, DATA_DIR, CUSTOMERS_CSV, CHECKINS_CSV, SESSIONS_CSV, SCORES_CSV,
    STORAGE_SETTINGS, CUSTOMER_FIELDS, CHECKIN_FIELDS, SESSION_FIELDS, SCORE_FIELDS,
    DEFAULT_SESSIONS,
)


def ensure_csv_schema(path, fields, default_rows=None):
    if not os.path.exists(path) or os.path.getsize(path) == 0:
        with open(path, "w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=fields)
            writer.writeheader()
            if default_rows:
                writer.writerows(default_rows)
        return

    with open(path, "r", newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        old_fields = reader.fieldnames or []
        rows = list(reader)

    if old_fields != fields:
        temporary_path = path + ".tmp"
        with open(temporary_path, "w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=fields)
            writer.writeheader()
            for row in rows:
                writer.writerow({field: row.get(field, "") or "" for field in fields})
        os.replace(temporary_path, path)


def load_csv(path):
    with open(path, "r", newline="", encoding="utf-8-sig") as file:
        return list(csv.DictReader(file))


def write_csv_row(path, fields, row):
    with open(path, "a", newline="", encoding="utf-8") as file:
        csv.DictWriter(file, fieldnames=fields, extrasaction="ignore").writerow(row)


def migrate_csv_files(app):
    """Copy existing CSVs beside the server app into the writable data folder once."""
    os.makedirs(DATA_DIR, exist_ok=True)
    filenames = (
        STORAGE_SETTINGS["customers_csv"],
        STORAGE_SETTINGS["checkins_csv"],
        STORAGE_SETTINGS["sessions_csv"],
        STORAGE_SETTINGS["scores_csv"],
    )
    for filename in filenames:
        old_path = os.path.join(SERVER_DIR, filename)
        new_path = os.path.join(DATA_DIR, filename)
        if os.path.abspath(old_path) == os.path.abspath(new_path):
            continue
        if not os.path.exists(new_path) and os.path.isfile(old_path):
            try:
                shutil.copy2(old_path, new_path)
            except OSError:
                app.logger.exception("Could not migrate %s to %s", old_path, new_path)


def initialize_csv_files(app):
    migrate_csv_files(app)
    ensure_csv_schema(CUSTOMERS_CSV, CUSTOMER_FIELDS)
    ensure_csv_schema(CHECKINS_CSV, CHECKIN_FIELDS)
    ensure_csv_schema(SESSIONS_CSV, SESSION_FIELDS, DEFAULT_SESSIONS)
    os.makedirs(os.path.dirname(SCORES_CSV), exist_ok=True)
    if not os.path.exists(SCORES_CSV) or os.path.getsize(SCORES_CSV) == 0:
        ensure_csv_schema(SCORES_CSV, SCORE_FIELDS)
