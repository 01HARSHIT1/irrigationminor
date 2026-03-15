# Smart Irrigation Digital Twin – Project Details Report

**Version:** 0.0.1  
**Project Name:** Design Smart Irrigation Dashboard  
**Subtitle:** Green Valley Farm – AI-Driven Digital Twin Smart Irrigation System

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Project Architecture](#2-project-architecture)
3. [Project Structure](#3-project-structure)
4. [Frontend](#4-frontend)
5. [Backend](#5-backend)
6. [ESP32 & Serial Bridge](#6-esp32--serial-bridge)
7. [Database](#7-database)
8. [API Reference](#8-api-reference)
9. [Configuration](#9-configuration)
10. [Scripts & Commands](#10-scripts--commands)
11. [Data Flow](#11-data-flow)
12. [Machine Learning Pipeline](#12-machine-learning-pipeline)
13. [Status Indicators](#13-status-indicators)
14. [Environment Variables](#14-environment-variables)
15. [Recent Updates & Changelog](#15-recent-updates--changelog)

---

## 1. Executive Summary

This project is an **AI-Driven Digital Twin Smart Irrigation System** that combines:

- **Real-time IoT sensor data** from an ESP32 via USB serial
- **Predictive maintenance** for pump health using anomaly detection, classification, and RUL (Remaining Useful Life)
- **3D digital twin** visualization (Babylon.js) of borewell → tank → pump → fields
- **Irrigation recommendations** based on ETc (crop evapotranspiration)
- **Crop disease detection** and **crop recognition** via image upload
- **Live sensor data** dashboard with ESP/connection status

The system is built as a **full-stack web application** with a React frontend, FastAPI backend, SQLite database, and a Python serial bridge for ESP32 communication.

---

## 2. Project Architecture

```
┌─────────────────┐     USB Serial      ┌──────────────────────┐
│     ESP32       │ ◄──────────────────► │  esp32_serial_bridge │
│  (Arduino)      │    115200 baud      │  (Python script)     │
└─────────────────┘                     └──────────┬───────────┘
                                                   │ HTTP POST
                                                   ▼
┌─────────────────┐     REST API        ┌──────────────────────┐
│  React Frontend │ ◄──────────────────► │  FastAPI Backend    │
│  (Vite + React) │     localhost:5173   │  (localhost:8000)   │
└─────────────────┘                     └──────────┬───────────┘
                                                   │
                                                   ▼
                                          ┌──────────────────────┐
                                          │  SQLite Database     │
                                          │  (irrigation.db)      │
                                          └──────────────────────┘
```

---

## 3. Project Structure

```
Design Smart Irrigation Dashboard (1)/
├── backend/                    # FastAPI Python backend
│   ├── main.py                 # App entry, CORS, routers
│   ├── config.py               # Settings (DB, API prefix, CORS)
│   ├── bridge_status.py        # Serial bridge connection status
│   ├── database/
│   │   ├── db.py               # SQLAlchemy engine, init_db, migrations
│   │   ├── models.py           # ORM models
│   │   ├── store.py            # Dashboard/store logic
│   │   ├── seed.py             # Initial seed data
│   │   └── __init__.py
│   ├── api/
│   │   ├── dashboard.py        # Dashboard summary & metrics
│   │   ├── sensors.py          # Sensor data, status, live-table
│   │   ├── pump.py             # Pump status, vibration, prediction
│   │   ├── irrigation.py      # Irrigation zones, schedules, ETc
│   │   ├── crop.py             # Disease detection, crop recognition
│   │   ├── analytics.py        # Historical analytics
│   │   ├── ingest.py           # ESP32 data ingestion, bridge-status
│   │   └── websocket.py        # WebSocket for sensors
│   ├── services/
│   │   ├── pump_predictor.py   # AIML pump health
│   │   └── crop_models.py      # Disease/recognition
│   ├── ml/
│   │   ├── train_hybrid_model.py
│   │   ├── train_pump_model.py
│   │   ├── train_predictive_model.py
│   │   └── autoencoder_threshold.json
│   ├── uploads/                # Crop/disease images
│   └── requirements.txt
├── scripts/
│   ├── esp32_serial_bridge.py  # Serial → API bridge
│   └── upload_esp32.js         # Arduino CLI: compile & upload sketch to ESP32
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.ts
│   │   ├── pages/              # 11 page components
│   │   └── components/         # Reusable UI
│   ├── contexts/
│   │   └── LiveDataContext.tsx
│   ├── services/
│   │   ├── api.ts
│   │   └── useSensors.ts
│   └── styles/
├── docs/
│   └── ESP32_INTEGRATION.md
├── data.csv                    # Serial bridge CSV output
├── package.json
├── vite.config.ts
├── index.html
└── README.md
```

---

## 4. Frontend

### 4.1 Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Vite | 6.3.5 | Build tool & dev server |
| React | 18.3.1 | UI framework |
| TypeScript | - | Type safety |
| TailwindCSS | 4.1.12 | Styling |
| React Router | 7.13.0 | Routing |
| Recharts | 2.15.2 | Charts |
| Babylon.js | 8.55.1 | 3D digital twin |
| Radix UI | Various | Accessible components |
| Lucide React | 0.487.0 | Icons |
| Motion | 12.23.24 | Animations |
| MUI | 7.3.5 | Material UI components |

### 4.2 Pages & Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | Dashboard | Overview, metrics, digital twin preview |
| `/pump-health` | PumpHealth | Pump status, vibration charts, failure risk |
| `/water-tank` | WaterTank | Tank level visualization |
| `/irrigation-control` | IrrigationControl | Zones, schedules, ETc recommendations |
| `/crop-monitoring` | CropMonitoringPage | Crop health tracking |
| `/disease-detection` | DiseaseDetection | Image-based disease detection |
| `/ai-recommendations` | AIRecommendations | ETc irrigation calculator |
| `/historical-data` | HistoricalData | Analytics charts |
| `/babylon` | DigitalTwin | 3D digital twin (borewell, tank, pump, fields) |
| `/live-sensor-data` | LiveSensorData | Real-time sensor table + ESP status |
| `/settings` | Settings | Configuration |

### 4.3 Key Components

- **Root** – Layout with sidebar and top nav
- **Sidebar** – Navigation links
- **TopNav** – Dashboard title, weather, date/time, IoT status, ESP/sensor status (on Live Sensor Data page)
- **LiveDataContext** – Provides dashboard metrics, polls every 3 seconds
- **useSensors** – `useDashboardMetrics`, `useDashboardSummary`, `useVibrationHistory`

### 4.4 Vite Configuration

- **Proxy:** `/api` → `http://localhost:8000`
- **Alias:** `@` → `./src`
- **Assets:** SVG, CSV

---

## 5. Backend

### 5.1 Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| FastAPI | ≥0.109.0 | Web framework |
| Uvicorn | ≥0.27.0 | ASGI server |
| SQLAlchemy | ≥2.0 | ORM |
| Pydantic | ≥2.0 | Validation |
| scikit-learn | ≥1.3.0 | ML models |
| TensorFlow | ≥2.15.0 | Autoencoder |
| SHAP | ≥0.44.0 | Feature importance |
| pyserial | ≥3.5 | Serial (bridge only) |

### 5.2 API Prefix

All API routes use prefix `/api` (configurable via `API_PREFIX`).

---

## 6. ESP32 & Serial Bridge

### 6.1 Overview

The **ESP32 Serial Bridge** (`scripts/esp32_serial_bridge.py`) is a Python script that:

1. Connects to the ESP32 via USB serial (e.g., COM3)
2. Reads CSV lines from the serial port
3. Parses each line into a JSON payload
4. POSTs to `http://localhost:8000/api/ingest/data`
5. Optionally appends to `data.csv`
6. Sends heartbeat to `POST /api/ingest/bridge-status` for ESP connection status

### 6.2 Expected CSV Format

The ESP32 is expected to output CSV every ~1 second. Two formats are supported:

**Base format (15 columns)** – when `USE_ARDUINO_FFT 0`:

```
Time(ms),FlowRate,FlowAvg5,FlowStabilityIndex,TotalVolume,FlowTrend,ZeroFlowSeconds,
VibrationRMS,VibrationStdDev,VibrationPeak,CrestFactor,Current_mA,Voltage_V,Power_mW,EnergyPerLiter
```

**Extended format (22 columns)** – when `USE_ARDUINO_FFT 1` (industrial predictive maintenance):

```
...base 15 columns...,DominantFrequency,SpectralEnergy,FaultType,CavitationFlag,
FlowEfficiency,ElectricalLoadIndex,ThermalLoadProxy
```

- **DominantFrequency** – FFT-derived dominant frequency (Hz)
- **SpectralEnergy** – Total spectral energy
- **FaultType** – `normal`, `imbalance` (40–55 Hz), `misalignment` (90–110 Hz), `bearing_wear` (>200 Hz)
- **CavitationFlag** – 1 when flow instability + high vibration + negative flow trend
- **FlowEfficiency**, **ElectricalLoadIndex**, **ThermalLoadProxy** – Edge-computed features

The serial bridge tolerates both 15- and 22-column CSV.

### 6.3 Port Detection

- **Auto mode:** Scans all COM ports, tries each for up to 25 seconds (single port) or 8 seconds (multi-port)
- **Single port fallback:** If only one port exists (e.g., COM3), connects to it even if no valid CSV detected
- **Retry:** If no ESP32 found, retries every 10 seconds

### 6.4 Bridge Status

- Sends `{"connected": true, "port": "COM3"}` when connected
- Sends heartbeat every 5 seconds
- Sends `{"connected": false}` when exiting (Ctrl+C)

### 6.5 Command-Line Options

| Option | Default | Description |
|--------|---------|-------------|
| `--port` | `auto` | Serial port (e.g., COM3) or `auto` |
| `--baud` | 115200 | Baud rate |
| `--api` | `http://localhost:8000/api/ingest/data` | Ingest API URL |
| `--csv` | `data.csv` | CSV output path |
| `--no-api` | - | Disable API POST |
| `--no-csv` | - | Disable CSV logging |

### 6.6 Environment Variables

- `ESP32_PORT` – Override port (e.g., COM4)
- `API_URL` – Override ingest API URL

### 6.7 ESP32 Upload (arduino-cli)

The project includes `scripts/upload_esp32.js` to compile and upload the sketch via **arduino-cli**.

**Requirements:**
- arduino-cli installed and in PATH
- Install: `winget install ArduinoSA.CLI` (Windows) or https://arduino.github.io/arduino-cli/installation/
- If PATH not updated: `[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Program Files\Arduino CLI", "Machine")` (run in Admin PowerShell, then restart terminal)

**Libraries installed automatically:** Adafruit INA219, arduinoFFT, ESP32 core

**Commands:**
```powershell
arduino-cli lib install arduinoFFT
arduino-cli lib install "Adafruit INA219"
npm run esp32:upload
```

Connect ESP32 via USB before upload. The script uses `shell: false` to handle project paths with spaces correctly.

---

## 7. Database

### 7.1 Database Engine

- **SQLite** (`irrigation.db` in backend directory)
- Default path: `sqlite:///./irrigation.db`

### 7.2 Schema (Models)

| Table | Purpose |
|-------|---------|
| **farms** | Farm/facility |
| **sensors** | Registered ESP32 devices |
| **sensor_readings** | Raw + engineered features from ESP32 |
| **pump_predictions** | Legacy AIML output |
| **pump_health_history** | Predictive maintenance (health score, RUL, SHAP) |
| **irrigation_logs** | ETc recommendations |
| **automation_schedules** | Pump schedules |
| **crop_health** | Disease detection results |
| **crop_recognition** | Crop recognition results |

### 7.3 SensorReading Columns

- `sensor_id`, `source` (e.g., "serial"), `timestamp`, `time_ms`
- Flow: `flow_rate`, `flow_avg5`, `flow_stability_index`, `total_volume`, `flow_trend`, `zero_flow_seconds`
- Vibration: `vibration_rms`, `vibration_std_dev`, `vibration_peak`, `crest_factor`
- Electrical: `current_ma`, `voltage_v`, `power_mw`, `energy_per_liter`
- **Extended (FFT/fault):** `dominant_frequency`, `spectral_energy`, `fault_type`, `cavitation`, `flow_efficiency`, `electrical_load_index`, `thermal_load_proxy`
- Other: `soil_moisture`, `tank_level`, `temperature`, `humidity`, `field_a/b/c_moisture`

### 7.4 Migrations

- `db.py` includes `_migrate_add_missing_columns()` for SQLite
- Adds missing columns (e.g., `time_ms`, `source`) via `ALTER TABLE`

---

## 8. API Reference

### 8.1 Dashboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/summary` | Dashboard summary |
| GET | `/api/dashboard/metrics` | Dashboard metrics |

### 8.2 Sensors

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sensors/status` | ESP & sensor data status |
| GET | `/api/sensors/live` | Real-time data for digital twin |
| GET | `/api/sensors/live-table` | Live sensor table (limit param) |
| GET | `/api/sensors/soil-moisture` | Soil moisture series |
| GET | `/api/sensors/tank-level` | Tank level series |
| GET | `/api/sensors/vibration` | Vibration series |
| GET | `/api/sensors/temperature` | Temperature series |
| GET | `/api/sensors/water-consumption` | Water consumption series |

### 8.3 Pump

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/pump/status` | Pump status |
| GET | `/api/pump/vibration-history` | Vibration history |
| GET | `/api/pump/temperature-trend` | Temperature trend |
| GET | `/api/pump/prediction` | Prediction |
| GET | `/api/pump/history` | History |

### 8.4 Irrigation

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/irrigation/crops` | Crop list |
| POST | `/api/irrigation/recommend` | ETc recommendation |
| POST | `/api/irrigation/schedule` | Create schedule |
| GET | `/api/irrigation/schedules` | Schedules |
| GET | `/api/irrigation/zones` | Zones |
| GET | `/api/irrigation/logs` | Logs |

### 8.5 Crop

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/crop/disease` | Disease detection (image upload) |
| POST | `/api/crop/recognize` | Crop recognition (image upload) |
| GET | `/api/crop/disease-history` | Disease history |
| GET | `/api/crop/recognition-history` | Recognition history |

### 8.6 Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/soil-moisture-history` | Soil moisture history |
| GET | `/api/analytics/pump-vibration-history` | Pump vibration history |
| GET | `/api/analytics/tank-level-history` | Tank level history |
| GET | `/api/analytics/water-consumption-history` | Water consumption history |
| GET | `/api/analytics/irrigation-history` | Irrigation history |

### 8.7 Ingest

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ingest/data` | ESP32 sensor data |
| POST | `/api/ingest/bridge-status` | Bridge connection status |

### 8.8 Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check (for wait-on) |

---

## 9. Configuration

### 9.1 Package.json Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `build` | `vite build` | Production build |
| `dev` | `vite` | Frontend dev server (port 5173) |
| `dev:backend` | `cd backend && python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000` | Backend |
| `esp32:upload` | `node scripts/upload_esp32.js` | Compile & upload sketch to ESP32 (arduino-cli) |
| `esp32:serial` | `python scripts/esp32_serial_bridge.py --port auto` | Serial bridge |
| `dev:all` | `npm run esp32:upload && concurrently ...` | Upload sketch first, then backend + frontend + serial bridge |

### 9.2 dev:all Flow

1. `npm run esp32:upload` – Compile and upload sketch (skipped if arduino-cli not found)
2. `wait-on http-get://localhost:8000/health -t 60000` – Wait for backend
3. `npm run dev` – Start frontend
4. `npm run dev:backend` – Start backend
5. `npm run esp32:serial` – Start serial bridge

---

## 10. Scripts & Commands

### 10.1 Full Stack

```bash
npm run dev:all
```

Runs ESP32 upload (if arduino-cli present), then frontend + backend + serial bridge. Connect ESP32 via USB before running if you want to upload the sketch.

### 10.2 ESP32 Upload

```bash
arduino-cli lib install arduinoFFT
arduino-cli lib install "Adafruit INA219"
npm run esp32:upload
```

Requires arduino-cli in PATH. Install: `winget install ArduinoSA.CLI` (Windows).

### 10.3 Individual Services

```bash
npm run dev              # Frontend only (http://localhost:5173)
npm run dev:backend      # Backend only (http://localhost:8000)
npm run esp32:serial     # Serial bridge only
```

### 10.4 Manual Serial Bridge

```bash
.venv\Scripts\python scripts/esp32_serial_bridge.py --port COM3
.venv\Scripts\python scripts/esp32_serial_bridge.py --port auto
```

### 10.5 ML Training

```bash
cd backend
python ml/train_hybrid_model.py
```

Produces: `autoencoder_model.keras`, `pump_classifier.pkl`, `pump_rul_model.pkl`, `feature_scaler.pkl`

---

## 11. Data Flow

### 11.1 Sensor Data Flow

```
ESP32 (CSV) → Serial Bridge → POST /api/ingest/data → SensorReading
                                    ↓
                            PumpPredictor (AIML)
                                    ↓
                            PumpHealthHistory
```

### 11.2 Dashboard Polling

- **Dashboard:** `GET /api/dashboard/metrics` every 3 seconds
- **Live Sensor Data:** `GET /api/sensors/live-table` every 3 seconds
- **Status:** `GET /api/sensors/status` every 2 seconds (on Live Sensor Data page)
- **Babylon:** `GET /api/sensors/live` every 5 seconds when visible

### 11.3 Bridge Status Flow

```
Serial Bridge → POST /api/ingest/bridge-status (every 5 sec)
                        ↓
                bridge_status.py (in-memory)
                        ↓
                GET /api/sensors/status → esp: "connected"
```

---

## 12. Machine Learning Pipeline

### 12.1 Pump Predictor

1. **Feature normalization** – 18 features (extended)
2. **Autoencoder** – Anomaly score
3. **RandomForest classifier** – normal / warning / failure
4. **Health score** – 0–100 (with penalties for cavitation, low flow efficiency, high electrical load)
5. **RUL model** – Remaining life hours
6. **SHAP** – Feature importance
7. **Industrial diagnostics** – `fault_type`, `cavitation`, `dominant_frequency`

### 12.2 Health Score Interpretation

| Health Score | Status |
|--------------|--------|
| 90–100 | Healthy |
| 70–90 | Mild degradation |
| 50–70 | Warning |
| <50 | Failure approaching |

### 12.3 Feature Vector (18 features)

Base: VibrationRMS, VibrationStdDev, VibrationPeak, CrestFactor, FlowRate, FlowAvg5, FlowStabilityIndex, FlowTrend, ZeroFlowSeconds, Current_mA, Voltage_V, Power_mW, EnergyPerLiter

Extended: DominantFrequency, SpectralEnergy, FlowEfficiency, ElectricalLoadIndex, ThermalLoadProxy, CavitationFlag, FaultType (encoded)

---

## 13. Status Indicators

### 13.1 ESP Status

- **Green (connected):** Serial bridge has sent a heartbeat within the last 20 seconds
- **Red (disconnected):** No heartbeat or heartbeat older than 20 seconds

### 13.2 Sensor Data Status

- **Green (receiving):** Backend has received a sensor reading within the last 5 seconds
- **Red (not receiving):** No recent sensor reading in database

### 13.3 Display Location

ESP and sensor status are shown only on the **Live Sensor Data** page, below the header (e.g., below "John Farmer").

---

## 14. Environment Variables

### 14.1 Backend

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./irrigation.db` | Database URL |
| `API_PREFIX` | `/api` | API prefix |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | CORS origins |
| `DEBUG` | `true` | Debug mode |

### 14.2 Frontend

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | (empty) | Backend base URL (empty = use Vite proxy) |

### 14.3 Serial Bridge

| Variable | Default | Description |
|----------|---------|-------------|
| `ESP32_PORT` | (none) | Serial port override |
| `API_URL` | `http://localhost:8000/api/ingest/data` | Ingest API URL |

---

## Appendix: CSV Data Format

The `data.csv` file stores sensor data. Base format (15 columns):

```
Time(ms),FlowRate,FlowAvg5,FlowStabilityIndex,TotalVolume,FlowTrend,ZeroFlowSeconds,
VibrationRMS,VibrationStdDev,VibrationPeak,CrestFactor,Current_mA,Voltage_V,Power_mW,EnergyPerLiter
```

Extended format (22 columns, when `USE_ARDUINO_FFT 1`):

```
...base...,DominantFrequency,SpectralEnergy,FaultType,CavitationFlag,FlowEfficiency,ElectricalLoadIndex,ThermalLoadProxy
```

---

## 15. Recent Updates & Changelog

### Industrial Predictive Maintenance Upgrade

| Component | Changes |
|-----------|---------|
| **ESP32 firmware** | ArduinoFFT (128 samples @ 500 Hz), motor fault detection (imbalance/misalignment/bearing_wear), cavitation detection, edge features (FlowEfficiency, ElectricalLoadIndex, ThermalLoadProxy). `USE_ARDUINO_FFT 1` enables; `0` keeps 15-column CSV. |
| **Serial bridge** | Parsing for 7 new columns; backward compatible with 15-column firmware. |
| **Database** | New columns: `dominant_frequency`, `spectral_energy`, `fault_type`, `cavitation`, `flow_efficiency`, `electrical_load_index`, `thermal_load_proxy`. |
| **Pump predictor** | Extended feature vector (18 features), health score penalties for cavitation/low efficiency, returns `fault_type`, `cavitation`, `dominant_frequency`. |
| **ML training** | Synthetic data includes extended features; models in `backend/ml/`. |
| **Digital twin** | Displays fault type, cavitation warning, dominant frequency. |
| **API** | `POST /api/ingest/data` returns extended diagnostics. |

### ESP32 Upload Script & arduino-cli

| Item | Details |
|------|---------|
| **Script** | `scripts/upload_esp32.js` – compiles and uploads sketch via arduino-cli |
| **Fix** | `shell: false` in spawn calls to handle project paths with spaces (avoids "accepts at most 1 arg(s), received 5") |
| **Libraries** | Adafruit INA219, arduinoFFT – installed automatically by script |
| **Install** | `winget install ArduinoSA.CLI` (Windows); add to PATH: `[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Program Files\Arduino CLI", "Machine")` |
| **Commands** | `arduino-cli lib install arduinoFFT`, `arduino-cli lib install "Adafruit INA219"`, `npm run esp32:upload` |

### ML Models

- `backend/ml/autoencoder_model.keras`
- `backend/ml/pump_classifier.pkl`
- `backend/ml/pump_rul_model.pkl`
- `backend/ml/feature_scaler.pkl`
- `backend/ml/autoencoder_threshold.json`

Retrain: `cd backend && python -m ml.train_hybrid_model`

---

*Report generated for Smart Irrigation Digital Twin project.*
