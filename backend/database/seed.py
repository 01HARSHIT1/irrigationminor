"""Seed default data on first run."""
from database.db import SessionLocal
from database.models import Farm, Sensor, Base
from database.db import engine


def seed():
    db = SessionLocal()
    try:
        if db.query(Farm).first() is None:
            farm = Farm(name="Green Valley Farm")
            db.add(farm)
            db.commit()
            db.refresh(farm)
            sensor = Sensor(sensor_id="esp32_1", farm_id=farm.id, name="Main ESP32")
            db.add(sensor)
            db.commit()
    finally:
        db.close()
