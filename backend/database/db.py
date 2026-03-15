"""Database setup and session."""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DB_PATH = os.getenv("DATABASE_PATH", "irrigation.db")
DATABASE_URL = f"sqlite:///./{DB_PATH}"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _migrate_add_missing_columns():
    """Add missing columns for ESP32 engineered features and pump health."""
    from sqlalchemy import text
    migrations = [
        ("sensor_readings", [
            "time_ms", "flow_avg5", "flow_stability_index", "total_volume", "flow_trend",
            "zero_flow_seconds", "vibration_rms", "vibration_std_dev", "vibration_peak",
            "crest_factor", "current_ma", "voltage_v", "power_mw", "energy_per_liter", "voltage",
            "dominant_frequency", "spectral_energy", "flow_efficiency", "electrical_load_index", "thermal_load_proxy"
        ], "REAL"),
        ("sensor_readings", ["fault_type"], "TEXT"),
        ("sensor_readings", ["cavitation_flag"], "INTEGER"),
        ("sensor_readings", ["source"], "TEXT"),
        ("pump_health_history", [
            "vibration_rms", "flow_stability_index", "current_ma", "voltage_v",
            "power_mw", "energy_per_liter", "anomaly_score"
        ], "REAL"),
        ("pump_health_history", ["feature_importance"], "TEXT"),
    ]
    with engine.connect() as conn:
        try:
            for table, new_cols, col_type in migrations:
                r = conn.execute(text(f"PRAGMA table_info({table})"))
                cols = [row[1] for row in r.fetchall()]
                for col in new_cols:
                    if col not in cols:
                        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}"))
            conn.commit()
        except Exception:
            pass


def init_db():
    from database import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    _migrate_add_missing_columns()
