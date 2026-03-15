"""Pump API - health, vibration, status."""
import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from database import get_db
from database.models import SensorReading, PumpPrediction, PumpHealthHistory
from database.store import get_summary_for_dashboard

router = APIRouter()


@router.get("/status")
def get_status(db: Session = Depends(get_db)):
    """Pump status from latest predictive maintenance output."""
    s = get_summary_for_dashboard(db)
    ph = db.query(PumpHealthHistory).order_by(desc(PumpHealthHistory.timestamp)).first()
    reading = db.query(SensorReading).order_by(desc(SensorReading.timestamp)).first()
    resp = {
        "status": s["pumpStatus"],
        "health_score": s["pumpHealth"],
        "vibration": s["vibration"],
        "vibration_rms": ph.vibration_rms if ph else (reading.vibration_rms if reading else None),
        "current": (reading.current_ma or reading.current) if reading else 3.2,
        "flow_rate": reading.flow_rate if reading else 35,
        "flow_stability_index": ph.flow_stability_index if ph else (reading.flow_stability_index if reading else None),
        "voltage": (reading.voltage_v or reading.voltage) if reading else 220,
        "failure_risk": "low" if s["pumpStatus"] == "normal" else "medium" if s["pumpStatus"] == "warning" else "high",
    }
    if ph:
        resp["remaining_life_hours"] = ph.remaining_life_hours
        resp["dominant_factor"] = ph.dominant_factor
        resp["anomaly_score"] = ph.anomaly_score
        resp["feature_importance"] = json.loads(ph.feature_importance or "{}") if ph.feature_importance else {}
    return resp


@router.get("/vibration-history")
def vibration_history(db: Session = Depends(get_db)):
    rows = (
        db.query(SensorReading)
        .filter(or_(SensorReading.vibration_rms.isnot(None), SensorReading.vibration.isnot(None)))
        .order_by(desc(SensorReading.timestamp))
        .limit(24)
        .all()
    )
    rows = list(reversed(rows))
    return {
        "data": [
            {"time": r.timestamp.strftime("%H:%M"), "vibration": r.vibration_rms or r.vibration, "temp": r.temperature or 0}
            for r in rows
        ]
    }


@router.get("/temperature-trend")
def temperature_trend(db: Session = Depends(get_db)):
    rows = (
        db.query(SensorReading)
        .filter(SensorReading.temperature.isnot(None))
        .order_by(desc(SensorReading.timestamp))
        .limit(24)
        .all()
    )
    rows = list(reversed(rows))
    return {"data": [{"time": r.timestamp.strftime("%H:%M"), "temp": r.temperature} for r in rows]}


@router.get("/prediction")
def prediction(db: Session = Depends(get_db)):
    """Latest prediction: 0=normal, 1=warning, 2=failure."""
    ph = db.query(PumpHealthHistory).order_by(desc(PumpHealthHistory.timestamp)).first()
    if ph:
        label = {"normal": 0, "warning": 1, "failure": 2}.get(ph.status, 0)
        return {
            "label": label,
            "confidence": ph.confidence or 0.9,
            "status": ph.status,
            "remaining_life_hours": ph.remaining_life_hours,
            "dominant_factor": ph.dominant_factor,
        }
    pred = db.query(PumpPrediction).order_by(desc(PumpPrediction.timestamp)).first()
    if pred:
        return {"label": pred.label, "confidence": pred.confidence, "status": pred.status}
    return {"label": 0, "confidence": 0.94, "status": "normal"}


@router.get("/history")
def pump_health_history(db: Session = Depends(get_db), limit: int = 100):
    """Degradation tracking - pump_health_history."""
    rows = db.query(PumpHealthHistory).order_by(desc(PumpHealthHistory.timestamp)).limit(limit).all()
    return {
        "history": [
            {
                "id": r.id,
                "timestamp": r.timestamp.isoformat(),
                "VibrationRMS": r.vibration_rms,
                "FlowRate": r.flow_rate,
                "FlowStabilityIndex": r.flow_stability_index,
                "Current_mA": r.current_ma,
                "Voltage_V": r.voltage_v,
                "Power_mW": r.power_mw,
                "EnergyPerLiter": r.energy_per_liter,
                "health_score": r.health_score,
                "status": r.status,
                "anomaly_score": r.anomaly_score,
                "remaining_life_hours": r.remaining_life_hours,
                "dominant_factor": r.dominant_factor,
            }
            for r in rows
        ]
    }
