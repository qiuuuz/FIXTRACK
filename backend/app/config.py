"""Central configuration for the FIXTRACK backend."""

from __future__ import annotations

import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = PROJECT_ROOT / "backend"
DATA_DIR = BACKEND_ROOT / "data"
DEFAULT_DB_PATH = DATA_DIR / "fixtrack.db"

DATABASE_URL = os.getenv(
    "FIXTRACK_DATABASE_URL",
    f"sqlite:///{DEFAULT_DB_PATH.as_posix()}",
)

DEVICE_MODE = os.getenv("FIXTRACK_DEVICE_MODE", "mock").strip().lower()
if DEVICE_MODE not in {"mock", "bridge"}:
    DEVICE_MODE = "mock"

CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "FIXTRACK_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,"
        "http://localhost:4173,http://127.0.0.1:4173",
    ).split(",")
    if origin.strip()
]

SESSION_COOKIE_NAME = "fixtrack_session"
SECURE_COOKIE_DEFAULT = "true" if os.getenv("FIXTRACK_ENV", "development").strip().lower() == "production" else "false"
SESSION_COOKIE_SECURE = os.getenv("FIXTRACK_COOKIE_SECURE", SECURE_COOKIE_DEFAULT).strip().lower() in {
    "1",
    "true",
    "yes",
}
SESSION_MAX_AGE_SECONDS = 12 * 60 * 60
