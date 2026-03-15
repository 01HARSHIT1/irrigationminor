"""Analytics API - historical data from DB."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta

from database import get_db
from database.models import SensorReading, IrrigationLog

router = APIRouter()


def _aggregate_by_date(db: Session, attr: str, days: int = 30) -> list:
    since = datetime.utcnow() - timedelta(days=days)
    col = getattr(SensorReading, attr)
    date_expr = func.date(SensorReading.timestamp)
    rows = (
        db.query(date_expr.label("date"), func.avg(col).label("value"))
        .filter(SensorReading.timestamp >= since, col.isnot(None))
        .group_by(date_expr)
        .order_by(date_expr)
        .all()
    )
    return [{"date": str(r.date), "value": round(float(r.value), 2)} for r in rows if r.value is not None]


def _fill_gaps(data: list, days: int, default: float) -> list:
    if not data:
        return [{"date": (datetime.utcnow() - timedelta(days=days - i)).strftime("%Y-%m-%d"), "value": default} for i in range(days)]
    dates = {d["date"]: d["value"] for d in data}
    out = []
    for i in range(days):
        dt = (datetime.utcnow() - timedelta(days=days - 1 - i)).strftime("%Y-%m-%d")
        out.append({"date": dt, "value": dates.get(dt, default)})
    return out


@router.get("/soil-moisture-history")
def soil_moisture_history(db: Session = Depends(get_db), days: int = 30):
    data = _aggregate_by_date(db, "soil_moisture", days)
    return {"data": _fill_gaps(data, days, 42)}


@router.get("/pump-vibration-history")
def pump_vibration_history(db: Session = Depends(get_db), days: int = 30):
    data = _aggregate_by_date(db, "vibration", days)
    return {"data": _fill_gaps(data, days, 2.2)}


@router.get("/tank-level-history")
def tank_level_history(db: Session = Depends(get_db), days: int = 30):
    data = _aggregate_by_date(db, "tank_level", days)
    return {"data": _fill_gaps(data, days, 75)}


@router.get("/water-consumption-history")
def water_consumption_history(db: Session = Depends(get_db), days: int = 30):
    data = _aggregate_by_date(db, "flow_rate", days)
    return {"data": _fill_gaps(data, days, 400)}


@router.get("/irrigation-history")
def irrigation_history(db: Session = Depends(get_db), limit: int = 50):
    rows = db.query(IrrigationLog).order_by(IrrigationLog.timestamp.desc()).limit(limit).all()
    return {
        "data": [
            {
                "id": r.id,
                "timestamp": r.timestamp.isoformat(),
                "crop": r.crop,
                "recommended_liters": r.recommended_liters,
                "soil_moisture": r.soil_moisture,
            }
            for r in rows
        ]
    }
