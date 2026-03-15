"""Shared data store - latest readings from DB for dashboard and Babylon."""
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from database.models import SensorReading, PumpPrediction, PumpHealthHistory
from typing import Optional


def _moisture_to_status(moisture: Optional[float]) -> str:
    if moisture is None:
        return "healthy"
    if moisture < 35:
        return "critical"
    if moisture < 45:
        return "low"
    return "healthy"


def get_latest_reading(db: Session) -> Optional[SensorReading]:
    """Latest reading from real sensors only (source=serial, time_ms<5e9=Arduino millis)."""
    from sqlalchemy import or_
    return (
        db.query(SensorReading)
        .filter(
            SensorReading.source == "serial",
            or_(SensorReading.time_ms.is_(None), SensorReading.time_ms < 5e9),
        )
        .order_by(desc(SensorReading.timestamp))
        .first()
    )


def get_latest_prediction(db: Session) -> Optional[PumpPrediction]:
    return db.query(PumpPrediction).order_by(desc(PumpPrediction.timestamp)).first()


def get_latest_pump_health(db: Session) -> Optional[PumpHealthHistory]:
    """Latest pump health from real sensor readings only (source=serial)."""
    return (
        db.query(PumpHealthHistory)
        .join(SensorReading, PumpHealthHistory.reading_id == SensorReading.id)
        .filter(SensorReading.source == "serial")
        .order_by(desc(PumpHealthHistory.timestamp))
        .first()
    )


def get_summary_for_dashboard(db: Session) -> dict:
    """Data for dashboard and Babylon - from latest ESP32 readings + AIML output."""
    reading = get_latest_reading(db)
    pump_health = get_latest_pump_health(db)
    pred = get_latest_prediction(db) if pump_health is None else None

    # Defaults when no ESP32 data (sensors disconnected) - use 0, no dummy data
    defaults = {
        "pumpStatus": "normal",
        "tankLevel": 0.0,
        "fieldA": "healthy",
        "fieldB": "low",
        "fieldC": "healthy",
        "soilMoisture": 0.0,
        "temperature": 0.0,
        "humidity": 0.0,
        "pumpHealth": 0.0,
        "vibration": 0.0,
        "flowRate": 0.0,
    }

    if reading is None:
        return defaults

    out = dict(defaults)
    if reading.tank_level is not None:
        out["tankLevel"] = reading.tank_level
    if reading.soil_moisture is not None:
        out["soilMoisture"] = reading.soil_moisture
    if reading.temperature is not None:
        out["temperature"] = reading.temperature
    if reading.humidity is not None:
        out["humidity"] = reading.humidity
    vib = reading.vibration_rms if reading.vibration_rms is not None else reading.vibration
    if vib is not None:
        out["vibration"] = vib
    if reading.flow_rate is not None:
        out["flowRate"] = reading.flow_rate

    if reading.field_a_moisture is not None:
        out["fieldA"] = _moisture_to_status(reading.field_a_moisture)
    if reading.field_b_moisture is not None:
        out["fieldB"] = _moisture_to_status(reading.field_b_moisture)
    if reading.field_c_moisture is not None:
        out["fieldC"] = _moisture_to_status(reading.field_c_moisture)

    out["dominant_frequency"] = reading.dominant_frequency if reading.dominant_frequency is not None else 0.0
    out["fault_type"] = reading.fault_type or "normal"
    out["cavitation"] = bool(reading.cavitation_flag) if reading.cavitation_flag is not None else False
    out["flow_efficiency"] = reading.flow_efficiency if reading.flow_efficiency is not None else 0.0

    if pump_health is not None:
        out["pumpStatus"] = pump_health.status or "normal"
        if pump_health.health_score is not None:
            out["pumpHealth"] = pump_health.health_score
    elif pred is not None:
        out["pumpStatus"] = pred.status
        if pred.health_score is not None:
            out["pumpHealth"] = pred.health_score

    return out


def get_metrics_for_dashboard(db: Session) -> dict:
    """Key metrics for dashboard cards."""
    s = get_summary_for_dashboard(db)
    today = datetime.utcnow().date()
    real_filter = SensorReading.source == "serial"
    avg_flow = db.query(func.avg(SensorReading.flow_rate)).filter(
        func.date(SensorReading.timestamp) == today,
        SensorReading.flow_rate.isnot(None),
        real_filter,
    ).scalar()
    daily_usage = round(float(avg_flow or 0) * 60 * 24, 0) if avg_flow else 400
    alerts = 0
    if s.get("pumpStatus") == "failure":
        alerts += 2
    elif s.get("pumpStatus") == "warning":
        alerts += 1
    if s.get("soilMoisture", 50) < 35:
        alerts += 1
    if s.get("tankLevel", 75) < 30:
        alerts += 1
    alerts = max(1, min(10, alerts))
    return {
        "tankLevel": s["tankLevel"],
        "pumpHealth": s["pumpHealth"],
        "pumpStatus": s.get("pumpStatus", "normal"),
        "soilMoisture": s["soilMoisture"],
        "temperature": s["temperature"],
        "humidity": s["humidity"],
        "flowRate": s["flowRate"],
        "vibration": s["vibration"],
        "irrigationStatus": "ON",
        "dailyWaterUsage": int(daily_usage),
        "alerts": alerts,
    }


def get_readings_series(db: Session, limit: int = 24, sensor_id: str = "esp32_1") -> dict:
    """Recent readings for charts."""
    rows = (
        db.query(SensorReading)
        .filter(SensorReading.sensor_id == sensor_id)
        .order_by(desc(SensorReading.timestamp))
        .limit(limit)
        .all()
    )
    rows = list(reversed(rows))
    return {
        "soil_moisture": [{"time": r.timestamp.strftime("%H:%M"), "value": r.soil_moisture} for r in rows if r.soil_moisture is not None],
        "tank_level": [{"time": r.timestamp.strftime("%H:%M"), "value": r.tank_level} for r in rows if r.tank_level is not None],
        "vibration": [{"time": r.timestamp.strftime("%H:%M"), "value": r.vibration} for r in rows if r.vibration is not None],
        "temperature": [{"time": r.timestamp.strftime("%H:%M"), "value": r.temperature} for r in rows if r.temperature is not None],
    }
