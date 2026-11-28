"""Entry point for Arduino App Lab on UNO Q.

Run from the backend folder:  python -m app.app_lab_main
It starts the same FastAPI app on a non-blocking thread and drives Bridge from
the official App.run user loop. Do not run this on a laptop without App Lab.
"""

from __future__ import annotations

import os
import time
from threading import Thread

os.environ.setdefault("FIXTRACK_DEVICE_MODE", "bridge")

import uvicorn  # noqa: E402
from arduino.app_utils import App  # noqa: E402

from .main import app, device_service  # noqa: E402

HOST = "0.0.0.0"
PORT = 8000


def serve_web() -> None:
    uvicorn.run(app, host=HOST, port=PORT, log_level="info")


def user_loop() -> None:
    # Never block here: this loop belongs to App.run and must keep yielding.
    device_service.flush()
    time.sleep(0.1)


Thread(target=serve_web, daemon=True, name="fixtrack-web").start()
print(f"FIXTRACK API listening on http://{HOST}:{PORT}")
App.run(user_loop=user_loop)
