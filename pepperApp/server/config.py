"""Load application settings from config.json and resolve local data paths."""
import json
import os

SERVER_DIR = os.path.dirname(os.path.abspath(__file__))
APP_ROOT = os.path.dirname(SERVER_DIR)
CONFIG_PATH = os.path.join(SERVER_DIR, "config.json")

with open(CONFIG_PATH, "r", encoding="utf-8") as config_file:
    CONFIG = json.load(config_file)

SERVER_SETTINGS = CONFIG["server"]
STORAGE_SETTINGS = CONFIG["storage"]
CSV_FIELDS = CONFIG["csv_fields"]
DEFAULT_SESSIONS = CONFIG["default_sessions"]

_data_override = os.environ.get(STORAGE_SETTINGS["data_directory_env"])
if _data_override:
    DATA_DIR = os.path.abspath(_data_override)
else:
    DATA_DIR = os.path.join(SERVER_DIR, STORAGE_SETTINGS["default_data_directory"])

CUSTOMERS_CSV = os.path.join(DATA_DIR, STORAGE_SETTINGS["customers_csv"])
CHECKINS_CSV = os.path.join(DATA_DIR, STORAGE_SETTINGS["checkins_csv"])
SESSIONS_CSV = os.path.join(DATA_DIR, STORAGE_SETTINGS["sessions_csv"])
SCORES_CSV = os.path.abspath(os.environ.get(
    STORAGE_SETTINGS["scores_csv_env"],
    os.path.join(DATA_DIR, STORAGE_SETTINGS["scores_csv"])
))

CUSTOMER_FIELDS = CSV_FIELDS["customers"]
SESSION_FIELDS = CSV_FIELDS["sessions"]
SCORE_FIELDS = CSV_FIELDS["scores"]
CHECKIN_FIELDS = CSV_FIELDS["checkins"]
