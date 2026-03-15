# ESP32 Integration Guide

The backend accepts **engineered sensor features** from ESP32 via HTTP POST. Features are used directly for ML (no recomputation).

## Data Flow

```
ESP32 (engineered features) → POST /api/ingest/data → Backend
                                              ↓
                                    Feature normalization
                                              ↓
                                    Autoencoder (anomaly)
                                              ↓
                                    RandomForest (classification)
                                              ↓
                                    Health Score Engine
                                              ↓
                                    RUL model + SHAP
                                              ↓
                                    pump_health_history
```

## Endpoint

**POST** `http://<backend>:8000/api/ingest/data`

**Headers:** `Content-Type: application/json`

**Body (JSON):**

```json
{
  "sensor_id": "esp32_1",
  "time_ms": 12345678,
  "FlowRate": 35.2,
  "FlowAvg5": 34.8,
  "FlowStabilityIndex": 0.92,
  "TotalVolume": 1250.5,
  "FlowTrend": 0.1,
  "ZeroFlowSeconds": 0,
  "VibrationRMS": 2.1,
  "VibrationStdDev": 0.35,
  "VibrationPeak": 5.2,
  "CrestFactor": 2.8,
  "Current_mA": 3200,
  "Voltage_V": 220,
  "Power_mW": 704,
  "EnergyPerLiter": 58.5
}
```

## Feature Vector (13 features)

| Feature | Description |
|---------|-------------|
| VibrationRMS | Vibration RMS (mm/s) |
| VibrationStdDev | Vibration std dev |
| VibrationPeak | Peak vibration |
| CrestFactor | Crest factor |
| FlowRate | Flow rate (L/min) |
| FlowAvg5 | 5-sample flow average |
| FlowStabilityIndex | Flow stability 0-1 |
| FlowTrend | Flow trend |
| ZeroFlowSeconds | Zero flow duration |
| Current_mA | Current (mA) |
| Voltage_V | Voltage (V) |
| Power_mW | Power (mW) |
| EnergyPerLiter | Energy per liter |

## Response

```json
{
  "ok": true,
  "reading_id": 1,
  "pump_prediction": {
    "status": "warning",
    "health_score": 72,
    "anomaly_score": 0.13,
    "remaining_life_hours": 410,
    "dominant_factor": "VibrationRMS",
    "confidence": 0.89,
    "feature_importance": {
      "VibrationRMS": 0.45,
      "FlowStabilityIndex": 0.22,
      "EnergyPerLiter": 0.18,
      "Power_mW": 0.15
    }
  }
}
```

## Health Score Interpretation

- **90–100** → Healthy
- **70–90** → Mild degradation
- **50–70** → Warning
- **<50** → Failure approaching

## Training

```bash
cd backend
python ml/train_hybrid_model.py
```

Saves: `autoencoder_model.keras`, `pump_classifier.pkl`, `pump_rul_model.pkl`, `feature_scaler.pkl`
