"""Bridge connection status - serial bridge reports when it connects to ESP32."""
from datetime import datetime, timezone

_status = {"connected": False, "port": None, "last_heartbeat": None}


def update(connected: bool, port: str = None) -> None:
    global _status
    _status = {
        "connected": connected,
        "port": port if connected else None,
        "last_heartbeat": datetime.now(timezone.utc) if connected else _status.get("last_heartbeat"),
    }


def is_esp_connected(within_seconds: float = 20) -> bool:
    """True if bridge sent heartbeat within the last N seconds."""
    if not _status.get("connected") or not _status.get("last_heartbeat"):
        return False
    delta = (datetime.now(timezone.utc) - _status["last_heartbeat"]).total_seconds()
    return delta <= within_seconds


def get_port() -> str | None:
    return _status.get("port")
