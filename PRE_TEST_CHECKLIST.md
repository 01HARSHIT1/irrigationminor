# Pre-Test Checklist: Live Sensor Data Flow

## Data Flow Summary

```
ESP32 (Serial CSV) → Bridge (parse) → POST /api/ingest/data → sensor_readings DB
                                                                      ↓
Frontend ← GET /api/sensors/live-table (every 2s) ← Live Sensor Data API
```

---

## 1. Bridge → Ingest (Column Mapping)

| Arduino Output (index) | Bridge Payload Key | Ingest → DB Column |
|-----------------------|--------------------|--------------------|
| 0 | time_ms | time_ms |
| 1 | FlowRate | flow_rate |
| 2 | FlowAvg5 | flow_avg5 |
| 3 | FlowStabilityIndex | flow_stability_index |
| 4 | TotalVolume | total_volume |
| 5 | FlowTrend | flow_trend |
| 6 | ZeroFlowSeconds | zero_flow_seconds |
| 7 | VibrationRMS | vibration_rms |
| 8 | VibrationStdDev | vibration_std_dev |
| 9 | VibrationPeak | vibration_peak |
| 10 | CrestFactor | crest_factor |
| 11 | Current_mA | current_ma |
| 12 | Voltage_V | voltage_v |
| 13 | Power_mW | power_mw |
| 14 | EnergyPerLiter | energy_per_liter |

**Verified:** Bridge uses header-based column mapping when ESP32 sends header first. Fallback: fixed indices match Arduino order.

---

## 2. Ingest (No Predictions)

- Stores raw payload values directly into `sensor_readings`
- No pump predictor, no ML, no transformations
- Returns `{"ok": true, "reading_id": N}`

---

## 3. Live-Table API

- Filters: `source="serial"` AND `(time_ms IS NULL OR time_ms < 5e9)` (Arduino millis)
- Returns: `{ features: [...], data: [ { id, timestamp, flow_rate, ... } ] }`
- Missing values → `0`

---

## 4. Frontend

- Polls `/api/sensors/live-table?limit=100&_=timestamp` every **2 seconds**
- `cache: "no-store"` to avoid browser cache
- Replaces full dataset on each fetch (no merge)
- Displays: numbers as `toFixed(3)`, strings as-is

---

## 5. Run Order

1. **Backend** must be running first (port 8000)
2. **Frontend** (port 5173)
3. **Serial bridge** (connects to ESP32)

**Command:** `npm run dev:all` starts all three in correct order.

---

## 6. What to Verify During Test

| Check | Expected |
|-------|----------|
| Terminal shows `[N] Flow: X.XX L/min \| Vib: X.XXX \| ...` | Real values from ESP32 |
| Terminal shows `-> API OK` | Data posted successfully |
| Live Sensor Data table | New rows appear every ~1–2 sec |
| Flow Rate column | Matches terminal Flow value |
| Vibration RMS column | Matches terminal Vib value |
| When pump off | Flow = 0, other values as sent |
| When pump on | Flow > 0, vibration as sent |

---

## 7. Troubleshooting

- **No data in table:** Ensure ESP32 is connected, bridge found COM port, backend is running
- **Flow always 0:** Check terminal – if terminal shows non-zero Flow, the issue is API/DB; if terminal also 0, ESP32 or column mapping
- **Stale data:** Hard refresh (Ctrl+Shift+R) or clear cache; verify poll runs every 2s
