# AI-Driven Digital Twin Smart Irrigation System

A production-grade precision agriculture platform with IoT sensor monitoring, pump health prediction, smart irrigation, crop disease detection, crop recognition, automation scheduling, and a Babylon.js 3D digital twin.

## Tech Stack

**Frontend:** Vite, React, TypeScript, TailwindCSS, Recharts, Babylon.js  
**Backend:** FastAPI, Python, Pydantic  
**APIs:** REST

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Start the backend (optional, for live data)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Start the frontend

```bash
npm run dev
```

Open http://localhost:5173

## Features

- **Dashboard** – Real-time metrics (tank level, pump health, soil moisture, etc.) with 5s polling
- **Pump Health** – Vibration, temperature, failure risk
- **Water Tank** – Level monitoring
- **Irrigation Control** – Zone control, automation scheduler
- **Crop Monitoring** – Health tracking, crop recognition (image upload)
- **Disease Detection** – Image upload for AI disease prediction
- **AI Recommendations** – Irrigation calculator (ETc = Kc × ET0)
- **Historical Data** – Analytics
- **Babylon** – 3D digital twin (tank → pump → pipes → fields)
- **Settings** – Configuration

## API Endpoints

**ESP32 / Ingestion**
- `POST /api/ingest/data` – ESP32 sensor data

**Dashboard & Babylon**
- `GET /api/dashboard/summary` – State from ESP32 + AIML
- `GET /api/dashboard/metrics` – Key metrics

**Sensors**
- `GET /api/sensors/soil-moisture`, `/tank-level`, `/vibration`, `/temperature`, `/water-consumption`

**Pump**
- `GET /api/pump/status`, `/vibration-history`, `/temperature-trend`, `/prediction`

**Irrigation**
- `GET /api/irrigation/crops`, `/zones`, `/schedules`, `/logs`
- `POST /api/irrigation/recommend` – ETc recommendation (logged)
- `POST /api/irrigation/schedule` – Create schedule (persisted)

**Crop**
- `POST /api/crop/disease` – Disease detection (image, saved)
- `POST /api/crop/recognize` – Crop recognition (image, saved)
- `GET /api/crop/disease-history`, `/recognition-history`

**Analytics**
- `GET /api/analytics/soil-moisture-history`, `/pump-vibration-history`, `/tank-level-history`, `/water-consumption-history`, `/irrigation-history`

**WebSocket**
- `WS /ws/sensors` – Real-time connection

## Backend Structure

```
backend/
├── main.py
├── config.py
├── database/
│   ├── db.py, models.py, store.py, seed.py
├── api/
│   ├── dashboard, sensors, pump, irrigation, crop, analytics, ingest, websocket
├── services/
│   ├── pump_predictor.py (AIML)
│   ├── crop_models.py (disease/recognition)
├── ml/
│   ├── train_pump_model.py, pump_model.pkl
└── uploads/  (disease/crop images)
```

## ESP32 Integration

ESP32 sends sensor data via `POST /api/ingest/data`. See [docs/ESP32_INTEGRATION.md](docs/ESP32_INTEGRATION.md) for payload format and C code example.

## Environment

- `VITE_API_URL` – Backend URL (default: uses Vite proxy to localhost:8000)
