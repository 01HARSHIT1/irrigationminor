"""ESP32 sensor data ingestion - store raw sensor data, run predictive maintenance, return diagnostics."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session

from database import get_db
from bridge_status import update as update_bridge_status
from database.models import SensorReading, PumpHealthHistory

router = APIRouter()


class BridgeStatusPayload(BaseModel):
    connected: bool = True
    port: Optional[str] = None


@router.post("/bridge-status")
def bridge_status(payload: BridgeStatusPayload):
    """Serial bridge reports when it connects to ESP32. Used for ESP status indicator."""
    update_bridge_status(connected=payload.connected, port=payload.port)
    return {"ok": True}


class ESP32SensorPayload(BaseModel):
    """ESP32 engineered sensor features (used directly for ML)."""
    sensor_id: Optional[str] = "esp32_1"
    source: Optional[str] = "serial"  # real ESP32 serial bridge
    time_ms: Optional[float] = None
    FlowRate: Optional[float] = None
    FlowAvg5: Optional[float] = None
    FlowStabilityIndex: Optional[float] = None
    TotalVolume: Optional[float] = None
    FlowTrend: Optional[float] = None
    ZeroFlowSeconds: Optional[float] = None
    VibrationRMS: Optional[float] = None
    VibrationStdDev: Optional[float] = None
    VibrationPeak: Optional[float] = None
    CrestFactor: Optional[float] = None
    Current_mA: Optional[float] = None
    Voltage_V: Optional[float] = None
    Power_mW: Optional[float] = None
    EnergyPerLiter: Optional[float] = None
    # Advanced predictive maintenance
    dominant_frequency: Optional[float] = None
    spectral_energy: Optional[float] = None
    fault_type: Optional[str] = None
    cavitation_flag: Optional[int] = None
    flow_efficiency: Optional[float] = None
    electrical_load_index: Optional[float] = None
    thermal_load_proxy: Optional[float] = None
    # Legacy / other
    soil_moisture: Optional[float] = None
    tank_level: Optional[float] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    field_a_moisture: Optional[float] = None
    field_b_moisture: Optional[float] = None
    field_c_moisture: Optional[float] = None


def _payload_to_dict(payload: ESP32SensorPayload) -> dict:
    """Convert payload to dict for predictor (supports both camelCase and snake_case)."""
    return {
        "sensor_id": payload.sensor_id,
        "source": payload.source,
        "time_ms": payload.time_ms,
        "FlowRate": payload.FlowRate,
        "FlowAvg5": payload.FlowAvg5,
        "FlowStabilityIndex": payload.FlowStabilityIndex,
        "TotalVolume": payload.TotalVolume,
        "FlowTrend": payload.FlowTrend,
        "ZeroFlowSeconds": payload.ZeroFlowSeconds,
        "VibrationRMS": payload.VibrationRMS,
        "VibrationStdDev": payload.VibrationStdDev,
        "VibrationPeak": payload.VibrationPeak,
        "CrestFactor": payload.CrestFactor,
        "Current_mA": payload.Current_mA,
        "Voltage_V": payload.Voltage_V,
        "Power_mW": payload.Power_mW,
        "EnergyPerLiter": payload.EnergyPerLiter,
        "dominant_frequency": payload.dominant_frequency,
        "spectral_energy": payload.spectral_energy,
        "fault_type": payload.fault_type,
        "cavitation_flag": payload.cavitation_flag,
        "flow_efficiency": payload.flow_efficiency,
        "electrical_load_index": payload.electrical_load_index,
        "thermal_load_proxy": payload.thermal_load_proxy,
    }


@router.post("/data")
def ingest_sensor_data(payload: ESP32SensorPayload, db: Session = Depends(get_db)):
    """Store raw sensor data, run predictive maintenance, return extended diagnostics."""
    reading = SensorReading(
        sensor_id=payload.sensor_id or "esp32_1",
        source=payload.source or "serial",
        time_ms=payload.time_ms,
        flow_rate=payload.FlowRate,
        flow_avg5=payload.FlowAvg5,
        flow_stability_index=payload.FlowStabilityIndex,
        total_volume=payload.TotalVolume,
        flow_trend=payload.FlowTrend,
        zero_flow_seconds=payload.ZeroFlowSeconds,
        vibration_rms=payload.VibrationRMS,
        vibration=payload.VibrationRMS,
        vibration_std_dev=payload.VibrationStdDev,
        vibration_peak=payload.VibrationPeak,
        crest_factor=payload.CrestFactor,
        current_ma=payload.Current_mA,
        voltage_v=payload.Voltage_V,
        power_mw=payload.Power_mW,
        energy_per_liter=payload.EnergyPerLiter,
        dominant_frequency=payload.dominant_frequency,
        spectral_energy=payload.spectral_energy,
        fault_type=payload.fault_type,
        cavitation_flag=payload.cavitation_flag,
        flow_efficiency=payload.flow_efficiency,
        electrical_load_index=payload.electrical_load_index,
        thermal_load_proxy=payload.thermal_load_proxy,
        soil_moisture=payload.soil_moisture,
        tank_level=payload.tank_level,
        temperature=payload.temperature,
        humidity=payload.humidity,
        field_a_moisture=payload.field_a_moisture,
        field_b_moisture=payload.field_b_moisture,
        field_c_moisture=payload.field_c_moisture,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    # Run predictive maintenance and store PumpHealthHistory
    pred_result = _run_predictor_and_store(db, reading.id, _payload_to_dict(payload))

    return {
        "ok": True,
        "reading_id": reading.id,
        **pred_result,
    }


def _run_predictor_and_store(db: Session, reading_id: int, payload: dict) -> dict:
    """Run pump predictor and store result. Return extended diagnostics for API response."""
    from services.pump_predictor import PumpPredictor
    from sqlalchemy import desc

    predictor = PumpPredictor()
    health_history = (
        db.query(PumpHealthHistory)
        .filter(PumpHealthHistory.reading_id.isnot(None))
        .order_by(desc(PumpHealthHistory.timestamp))
        .limit(10)
        .all()
    )
    history_list = [{"health_score": h.health_score, "status": h.status} for h in reversed(health_history)]

    result = predictor.predict(payload, history_list)

    ph = PumpHealthHistory(
        reading_id=reading_id,
        vibration_rms=payload.get("VibrationRMS") or payload.get("vibration_rms"),
        flow_rate=payload.get("FlowRate") or payload.get("flow_rate"),
        flow_stability_index=payload.get("FlowStabilityIndex") or payload.get("flow_stability_index"),
        current_ma=payload.get("Current_mA") or payload.get("current_ma"),
        voltage_v=payload.get("Voltage_V") or payload.get("voltage_v"),
        power_mw=payload.get("Power_mW") or payload.get("power_mw"),
        energy_per_liter=payload.get("EnergyPerLiter") or payload.get("energy_per_liter"),
        health_score=result.get("health_score"),
        status=result.get("status"),
        anomaly_score=result.get("anomaly_score"),
        remaining_life_hours=result.get("remaining_life_hours"),
        dominant_factor=result.get("dominant_factor"),
        confidence=result.get("confidence"),
        feature_importance=str(result.get("feature_importance", {})) if result.get("feature_importance") else None,
    )
    db.add(ph)
    db.commit()

    fault_type = payload.get("fault_type") or result.get("fault_type", "normal")
    cavitation = bool(payload.get("cavitation_flag", 0))
    dominant_freq = payload.get("dominant_frequency") or 0

    return {
        "status": result.get("status", "normal"),
        "confidence": result.get("confidence", 0.9),
        "health_score": result.get("health_score", 100),
        "remaining_life_hours": result.get("remaining_life_hours", 500),
        "dominant_factor": result.get("dominant_factor", "vibration"),
        "fault_type": fault_type,
        "cavitation": cavitation,
        "dominant_frequency": dominant_freq,
    }
