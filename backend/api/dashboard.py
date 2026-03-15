"""Dashboard API - summary and overview data."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from database.store import get_summary_for_dashboard, get_metrics_for_dashboard

router = APIRouter()


@router.get("/summary")
def get_summary(db: Session = Depends(get_db)):
    """Summary for dashboard and Babylon digital twin. Uses latest ESP32 data + AIML output."""
    return get_summary_for_dashboard(db)


@router.get("/metrics")
def get_metrics(db: Session = Depends(get_db)):
    """Key metrics for dashboard cards."""
    return get_metrics_for_dashboard(db)
