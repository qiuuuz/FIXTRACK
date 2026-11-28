"""DeviceService boundary.

Web code never touches a serial port. It talks to this service, which is either
an honest mock or an App Lab / Bridge RPC adapter. The adapter is lazy so the
web app still boots on a laptop without Arduino App Lab installed.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, replace
from datetime import datetime, timezone
from threading import Lock
from typing import Protocol

from ..config import DEVICE_MODE


def now() -> datetime:
    return datetime.now(timezone.utc)


@dataclass(frozen=True)
class DeviceState:
    mode: str
    connection: str
    priority_active: bool | None
    last_sent_priority: bool | None
    updated_at: datetime | None
    error: str | None
    message: str


class DeviceService(Protocol):
    mode: str

    def set_priority(self, active: bool) -> DeviceState: ...

    def get_status(self) -> DeviceState: ...


class MockDeviceService:
    """Offline development device. Always labelled as simulated in the UI."""

    mode = "mock"

    def __init__(self) -> None:
        self._lock = Lock()
        self._state = DeviceState(
            mode=self.mode,
            connection="simulated",
            priority_active=False,
            last_sent_priority=False,
            updated_at=now(),
            error=None,
            message="Simulasi perangkat: status dikirim ke mock, bukan ke UNO Q fisik.",
        )

    def set_priority(self, active: bool) -> DeviceState:
        with self._lock:
            self._state = replace(
                self._state,
                priority_active=active,
                last_sent_priority=active,
                updated_at=now(),
                error=None,
            )
            return self._state

    def get_status(self) -> DeviceState:
        with self._lock:
            return self._state


class BridgeDeviceService:
    """Arduino App Lab / Bridge RPC adapter.

    `set_priority` records the desired state and attempts a non-blocking call.
    `flush()` is called from the official App.run user loop so retries never
    block a web request. No internal serial device is opened here: the Arduino
    Router owns that, and Bridge is the supported channel.
    """

    mode = "bridge"

    def __init__(self) -> None:
        self._lock = Lock()
        self._bridge = None
        self._import_error: str | None = None
        try:
            from arduino.app_utils import Bridge  # type: ignore[import-not-found]

            self._bridge = Bridge
        except Exception as exc:  # App Lab is simply absent on a normal laptop
            self._import_error = (
                "Modul arduino.app_utils tidak tersedia. Jalankan lewat Arduino App Lab "
                "pada UNO Q untuk memakai Bridge RPC."
            )
        self._desired: bool | None = None
        self._confirmed: bool | None = None
        self._last_attempt = 0.0
        self._state = DeviceState(
            mode=self.mode,
            connection="unavailable" if self._bridge is None else "connecting",
            priority_active=None,
            last_sent_priority=None,
            updated_at=now(),
            error=self._import_error,
            message=(
                "Bridge belum tersedia; jalankan aplikasi dari Arduino App Lab di UNO Q."
                if self._bridge is None
                else "Menunggu konfirmasi Bridge dari sketch UNO Q."
            ),
        )

    def _call_bridge(self, active: bool) -> None:
        if self._bridge is None:
            raise RuntimeError(self._import_error or "Bridge tidak tersedia")
        self._bridge.call("set_priority", active)

    def set_priority(self, active: bool) -> DeviceState:
        with self._lock:
            self._desired = active
            if self._bridge is None:
                self._state = DeviceState(
                    mode=self.mode,
                    connection="unavailable",
                    priority_active=None,
                    last_sent_priority=self._desired,
                    updated_at=now(),
                    error=self._import_error,
                    message="Bridge belum tersedia; status prioritas menunggu UNO Q.",
                )
                return self._state
            self._state = replace(
                self._state,
                priority_active=None,
                last_sent_priority=self._desired,
                updated_at=now(),
                error=None,
                message="Status prioritas diterima dan menunggu pengiriman ke Bridge.",
            )
            return self._state

    def flush(self) -> DeviceState:
        """Called by the App.run user loop; throttled and safe to call often."""
        with self._lock:
            if self._desired is None or self._desired == self._confirmed:
                return self._state
            if time.monotonic() - self._last_attempt < 1.0:
                return self._state
            return self._try_callLocked()

    def _try_callLocked(self) -> DeviceState:
        assert self._desired is not None
        self._last_attempt = time.monotonic()
        try:
            self._call_bridge(self._desired)
            self._confirmed = self._desired
            self._state = DeviceState(
                mode=self.mode,
                connection="connected",
                priority_active=self._confirmed,
                last_sent_priority=self._desired,
                updated_at=now(),
                error=None,
                message="Bridge UNO Q terhubung; indikator mengikuti status prioritas.",
            )
        except Exception as exc:
            self._state = DeviceState(
                mode=self.mode,
                connection="unavailable" if self._bridge is None else "offline",
                priority_active=None,
                last_sent_priority=self._desired,
                updated_at=now(),
                error=str(exc),
                message="Gagal mengirim status ke UNO Q; Bridge akan mencoba lagi.",
            )
        return self._state

    def get_status(self) -> DeviceState:
        with self._lock:
            return self._state


def build_device_service() -> DeviceService:
    return BridgeDeviceService() if DEVICE_MODE == "bridge" else MockDeviceService()
