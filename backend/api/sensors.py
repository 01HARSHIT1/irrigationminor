"""Sensors API - IoT sensor data from ESP32."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc
from database import get_db
from database.models import SensorReading

router = APIRouter()


def _series(db: Session, attr: str, default: float, limit: int = 24) -> dict:
    rows = (
        db.query(SensorReading)
        .filter(getattr(SensorReading, attr).isnot(None))
        .order_by(desc(SensorReading.timestamp))
        .limit(limit)
        .all()
    )
    rows = list(reversed(rows))
    return {
        "series": [{"time": r.timestamp.strftime("%H:%M"), "value": getattr(r, attr)} for r in rows],
        "current": getattr(rows[-1], attr, default) if rows else default,
    }


@router.get("/soil-moisture")
def soil_moisture(db: Session = Depends(get_db)):
    return _series(db, "soil_moisture", 42)


@router.get("/tank-level")
def tank_level(db: Session = Depends(get_db)):
    return _series(db, "tank_level", 75)


@router.get("/vibration")
def vibration(db: Session = Depends(get_db)):
    return _series(db, "vibration", 2.2)


@router.get("/temperature")
def temperature(db: Session = Depends(get_db)):
    return _series(db, "temperature", 28)


@router.get("/water-consumption")
def water_consumption(db: Session = Depends(get_db)):
    return _series(db, "flow_rate", 400, 7)


@router.get("/status")
def sensor_status(db: Session = Depends(get_db)):
    """ESP = bridge connected to port. Sensor data = recent readings in DB."""
    from datetime import datetime, timezone
    from sqlalchemy import or_
    from bridge_status import is_esp_connected, get_port

    # ESP: connected if serial bridge has reported connection within 20 sec
    esp_connected = is_esp_connected(within_seconds=20)

    # Sensor data: receiving if we have a recent serial reading in DB (within 5 sec)
    r = (
        db.query(SensorReading)
        .filter(
            SensorReading.source == "serial",
            or_(SensorReading.time_ms.is_(None), SensorReading.time_ms < 5e9),
        )
        .order_by(desc(SensorReading.timestamp))
        .first()
    )
    now = datetime.now(timezone.utc)
    if r and r.timestamp:
        ts = r.timestamp.replace(tzinfo=timezone.utc) if r.timestamp.tzinfo is None else r.timestamp
        delta = (now - ts).total_seconds()
        receiving = delta <= 5
    else:
        delta = None
        receiving = False

    return {
        "esp": "connected" if esp_connected else "disconnected",
        "sensor_data": "receiving" if receiving else "not receiving",
        "last_reading_seconds_ago": round(delta, 1) if delta is not None else None,
        "esp_port": get_port() if esp_connected else None,
    }


@router.get("/live-table")
def live_table(db: Session = Depends(get_db), limit: int = 100):
    """Live sensor data table - real sensors only (source=serial, Arduino millis)."""
    from sqlalchemy import or_
    # source=serial AND (time_ms < 5e9 OR time_ms is null) - Arduino millis only, no Unix ts
    rows = (
        db.query(SensorReading)
        .filter(
            SensorReading.source == "serial",
            or_(SensorReading.time_ms.is_(None), SensorReading.time_ms < 5e9),
        )
        .order_by(desc(SensorReading.timestamp), desc(SensorReading.id))
        .limit(limit)
        .all()
    )
    features = [
        "timestamp", "time_ms", "flow_rate", "flow_avg5", "flow_stability_index", "total_volume",
        "flow_trend", "zero_flow_seconds", "vibration_rms", "vibration_std_dev", "vibration_peak",
        "crest_factor", "current_ma", "voltage_v", "power_mw", "energy_per_liter",
        "dominant_frequency", "spectral_energy", "fault_type", "cavitation_flag",
        "flow_efficiency", "electrical_load_index", "thermal_load_proxy",
        "soil_moisture", "tank_level", "temperature", "humidity",
        "field_a_moisture", "field_b_moisture", "field_c_moisture",
    ]
    data = []
    for r in rows:
        row = {"id": r.id, "timestamp": r.timestamp.strftime("%Y-%m-%d %H:%M:%S") if r.timestamp else ""}
        for f in features[1:]:
            val = getattr(r, f, None)
            # Show received value as-is; if not received, show 0
            row[f] = val if val is not None else 0
        data.append(row)
    return {"features": features, "data": data}


@router.get("/live")
def live(db: Session = Depends(get_db)):
    """Real-time sensor data for digital twin. Real sensor data only (source=serial)."""
    from database.store import get_summary_for_dashboard, get_latest_reading
    from database.models import PumpHealthHistory
    s = get_summary_for_dashboard(db)
    ph = db.query(PumpHealthHistory).order_by(desc(PumpHealthHistory.timestamp)).first()
    r = get_latest_reading(db)
    curr = (r.current_ma or r.current) if r else 0.0
    volt = (r.voltage_v or r.voltage) if r else 0.0
    return {
        "flow_rate": s.get("flowRate", 0.0),
        "current": curr,
        "voltage": volt,
        "vibration": s.get("vibration", 0.0),
        "tank_level": s.get("tankLevel", 0.0),
        "soil_moisture": s.get("soilMoisture", 0.0),
        "pump_health": s.get("pumpHealth", 0.0),
        "remaining_pump_life": ph.remaining_life_hours if ph else 0.0,
        "pump_status": s.get("pumpStatus", "normal"),
        "fieldA": s.get("fieldA", "healthy"),
        "fieldB": s.get("fieldB", "low"),
        "fieldC": s.get("fieldC", "healthy"),
        "dominant_frequency": s.get("dominant_frequency", 0.0),
        "fault_type": s.get("fault_type", "normal"),
        "cavitation": s.get("cavitation", False),
        "flow_efficiency": s.get("flow_efficiency", 0.0),
    }
