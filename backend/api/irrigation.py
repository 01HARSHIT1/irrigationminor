"""Irrigation API - recommendations, scheduling, control."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database import get_db
from database.models import IrrigationLog, AutomationSchedule, SensorReading

router = APIRouter()

CROPS = ["Rice", "Wheat", "Corn", "Tomato", "Potato"]
KC_LOOKUP = {"Rice": 1.1, "Wheat": 1.15, "Corn": 1.2, "Tomato": 0.8, "Potato": 1.0}


class IrrigationRequest(BaseModel):
    crop: str
    soil_moisture: float
    temperature: float
    humidity: float
    tank_level: float


class IrrigationResponse(BaseModel):
    recommended_liters: float
    next_irrigation_time: str
    etc: float
    kc: float
    et0: float


class ScheduleRequest(BaseModel):
    start_time: str
    stop_time: str
    mode: str


@router.get("/crops")
def list_crops():
    return {"crops": CROPS}


@router.post("/recommend", response_model=IrrigationResponse)
def recommend(request: IrrigationRequest, db: Session = Depends(get_db)):
    """ETc = Kc × ET0. Simplified ET0 from temp/humidity."""
    kc = KC_LOOKUP.get(request.crop, 1.0)
    et0 = 5.0 * (1 + (request.temperature - 25) / 25) * (1 - request.humidity / 200)
    etc = kc * max(0.1, et0)
    deficit = max(0, 50 - request.soil_moisture)
    recommended = deficit * 20
    next_time = "2 hours" if request.soil_moisture < 45 else "6 hours"

    log = IrrigationLog(
        crop=request.crop,
        soil_moisture=request.soil_moisture,
        temperature=request.temperature,
        humidity=request.humidity,
        tank_level=request.tank_level,
        recommended_liters=recommended,
        next_irrigation_time=next_time,
        etc=etc,
        kc=kc,
        et0=et0,
    )
    db.add(log)
    db.commit()

    return IrrigationResponse(
        recommended_liters=round(recommended, 1),
        next_irrigation_time=next_time,
        etc=round(etc, 2),
        kc=kc,
        et0=round(et0, 2),
    )


@router.post("/schedule")
def create_schedule(schedule: ScheduleRequest, db: Session = Depends(get_db)):
    s = AutomationSchedule(
        start_time=schedule.start_time,
        stop_time=schedule.stop_time,
        mode=schedule.mode,
    )
    db.add(s)
    db.commit()
    return {"ok": True, "id": s.id, "message": f"Scheduled {schedule.start_time} - {schedule.stop_time} ({schedule.mode})"}


@router.get("/schedules")
def get_schedules(db: Session = Depends(get_db)):
    rows = db.query(AutomationSchedule).order_by(desc(AutomationSchedule.created_at)).limit(10).all()
    return {
        "schedules": [
            {"id": r.id, "start_time": r.start_time, "stop_time": r.stop_time, "mode": r.mode, "is_active": r.is_active}
            for r in rows
        ]
    }


def _get_zone_moisture(db: Session, field: str) -> float:
    r = db.query(SensorReading).order_by(desc(SensorReading.timestamp)).first()
    if not r:
        return 42
    attr = {"a": "field_a_moisture", "b": "field_b_moisture", "c": "field_c_moisture"}.get(field, "soil_moisture")
    val = getattr(r, attr, None) or getattr(r, "soil_moisture", None)
    return val if val is not None else 42


@router.get("/zones")
def get_zones(db: Session = Depends(get_db)):
    """Zones with latest moisture from ESP32."""
    ma = _get_zone_moisture(db, "a")
    mb = _get_zone_moisture(db, "b")
    mc = _get_zone_moisture(db, "c")
    return {
        "zones": [
            {"id": 1, "name": "Zone A - Wheat Field", "status": "active", "moisture": round(ma, 1)},
            {"id": 2, "name": "Zone B - Rice Paddy", "status": "active", "moisture": round(mb, 1)},
            {"id": 3, "name": "Zone C - Vegetable Garden", "status": "idle", "moisture": round(mc, 1)},
            {"id": 4, "name": "Zone D - Orchard", "status": "idle", "moisture": round((ma + mb) / 2, 1)},
        ]
    }


@router.get("/logs")
def get_logs(db: Session = Depends(get_db), limit: int = 20):
    rows = db.query(IrrigationLog).order_by(desc(IrrigationLog.timestamp)).limit(limit).all()
    return {
        "logs": [
            {
                "id": r.id,
                "timestamp": r.timestamp.isoformat(),
                "crop": r.crop,
                "recommended_liters": r.recommended_liters,
                "next_irrigation_time": r.next_irrigation_time,
            }
            for r in rows
        ]
    }
