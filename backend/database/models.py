"""SQLAlchemy models for Smart Irrigation system."""
from datetime import datetime
from sqlalchemy import Column, Integer, Float, String, DateTime, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship

from database.db import Base


class Farm(Base):
    """Farm/facility."""
    __tablename__ = "farms"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(128), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Sensor(Base):
    """Registered sensor (ESP32 device)."""
    __tablename__ = "sensors"

    id = Column(Integer, primary_key=True, autoincrement=True)
    sensor_id = Column(String(64), unique=True, nullable=False, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id"), nullable=True)
    name = Column(String(128), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class SensorReading(Base):
    """Sensor readings from ESP32 (raw + engineered features)."""
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    sensor_id = Column(String(64), nullable=False, index=True)
    source = Column(String(32), nullable=True, index=True)  # "serial" = real ESP32
    timestamp = Column(DateTime, default=datetime.utcnow)

    # ESP32 engineered features (used directly for ML)
    time_ms = Column(Float, nullable=True)
    flow_rate = Column(Float, nullable=True)
    flow_avg5 = Column(Float, nullable=True)
    flow_stability_index = Column(Float, nullable=True)
    total_volume = Column(Float, nullable=True)
    flow_trend = Column(Float, nullable=True)
    zero_flow_seconds = Column(Float, nullable=True)
    vibration_rms = Column(Float, nullable=True)
    vibration_std_dev = Column(Float, nullable=True)
    vibration_peak = Column(Float, nullable=True)
    crest_factor = Column(Float, nullable=True)
    current_ma = Column(Float, nullable=True)
    voltage_v = Column(Float, nullable=True)
    power_mw = Column(Float, nullable=True)
    energy_per_liter = Column(Float, nullable=True)

    # Advanced predictive maintenance (FFT, fault detection, cavitation)
    dominant_frequency = Column(Float, nullable=True)
    spectral_energy = Column(Float, nullable=True)
    fault_type = Column(String(32), nullable=True)
    cavitation_flag = Column(Integer, nullable=True)
    flow_efficiency = Column(Float, nullable=True)
    electrical_load_index = Column(Float, nullable=True)
    thermal_load_proxy = Column(Float, nullable=True)

    # Legacy / other
    vibration = Column(Float, nullable=True)
    voltage = Column(Float, nullable=True)
    soil_moisture = Column(Float, nullable=True)
    tank_level = Column(Float, nullable=True)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    current = Column(Float, nullable=True)
    field_a_moisture = Column(Float, nullable=True)
    field_b_moisture = Column(Float, nullable=True)
    field_c_moisture = Column(Float, nullable=True)


class PumpPrediction(Base):
    """AIML model output for pump health (legacy)."""
    __tablename__ = "pump_predictions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    reading_id = Column(Integer, nullable=True)

    label = Column(Integer, nullable=False)
    confidence = Column(Float, nullable=False)
    status = Column(String(32), nullable=False)
    health_score = Column(Float, nullable=True)


class PumpHealthHistory(Base):
    """Predictive maintenance - degradation tracking."""
    __tablename__ = "pump_health_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    reading_id = Column(Integer, nullable=True)

    vibration_rms = Column(Float, nullable=True)
    flow_rate = Column(Float, nullable=True)
    flow_stability_index = Column(Float, nullable=True)
    current_ma = Column(Float, nullable=True)
    voltage_v = Column(Float, nullable=True)
    power_mw = Column(Float, nullable=True)
    energy_per_liter = Column(Float, nullable=True)

    health_score = Column(Float, nullable=True)
    status = Column(String(32), nullable=True)
    anomaly_score = Column(Float, nullable=True)
    remaining_life_hours = Column(Float, nullable=True)
    dominant_factor = Column(String(64), nullable=True)
    confidence = Column(Float, nullable=True)
    feature_importance = Column(Text, nullable=True)  # JSON


class IrrigationLog(Base):
    """Log of irrigation recommendations and actions."""
    __tablename__ = "irrigation_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    crop = Column(String(64), nullable=True)
    soil_moisture = Column(Float, nullable=True)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    tank_level = Column(Float, nullable=True)
    recommended_liters = Column(Float, nullable=True)
    next_irrigation_time = Column(String(64), nullable=True)
    etc = Column(Float, nullable=True)
    kc = Column(Float, nullable=True)
    et0 = Column(Float, nullable=True)


class AutomationSchedule(Base):
    """Pump automation schedules."""
    __tablename__ = "automation_schedules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    start_time = Column(String(16), nullable=False)
    stop_time = Column(String(16), nullable=False)
    mode = Column(String(32), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class CropHealth(Base):
    """Crop health / disease detection results."""
    __tablename__ = "crop_health"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    image_path = Column(String(256), nullable=True)
    disease = Column(String(128), nullable=True)
    confidence = Column(Float, nullable=True)
    treatment = Column(Text, nullable=True)
    severity = Column(String(32), nullable=True)
    result_type = Column(String(32), nullable=False)  # "disease" | "recognition"


class CropRecognition(Base):
    """Crop recognition results."""
    __tablename__ = "crop_recognition"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    image_path = Column(String(256), nullable=True)
    crop = Column(String(64), nullable=True)
    confidence = Column(Float, nullable=True)
