# ESP32 Irrigation Sensor

## Hardware Setup (Pin Mapping)

| Sensor | Wire | ESP32 Pin |
|--------|------|------------|
| **Flow (ZJ-S201)** | Signal (yellow) | GPIO 27 |
| | Red | 5V |
| | Black | GND |
| **ADXL335** | X | GPIO 34 |
| | Y | GPIO 35 |
| | Z | GPIO 32 |
| | VCC | 3.3V |
| | GND | GND |
| **INA219** | SDA | GPIO 21 |
| | SCL | GPIO 22 |
| | VCC | 3.3V |
| | GND | GND |

**Flow sensor**: Use 10kΩ/15kΩ divider (signal → 10k → GPIO27, 15k → GND) to convert 5V to 3.3V.

## Arduino Sketch

1. Open `irrigation_sensor/irrigation_sensor.ino` in Arduino IDE
2. Install libraries: **Adafruit INA219**, **arduinoFFT** (required when `USE_ARDUINO_FFT` is 1)
3. Select board: ESP32 Dev Module
4. Upload to ESP32

**Smart Irrigation upgrade (Part 1):** Set `USE_ARDUINO_FFT 1` for FFT vibration analysis, motor fault detection, cavitation detection, and edge features. Set to `0` for backward-compatible 15-column CSV.

## Data Flow

```
ESP32 (Serial CSV) → Python Bridge → POST /api/ingest/data
                                         ↓
                              Backend stores + runs AIML
                                         ↓
                              GET /api/sensors/live ← Babylon + Dashboard
```

## Running with Real ESP32

1. **Start backend**: `npm run dev:backend`
2. **Start frontend**: `npm run dev`
3. **Run serial bridge** (in another terminal):
   ```bash
   npm run esp32:serial -- --port COM10 --csv D:\data\irrigation_log.csv
   ```
   Or without CSV:
   ```bash
   npm run esp32:serial -- --port COM10
   ```

Replace `COM10` with your ESP32's port (check Device Manager on Windows).

## Run Everything

```bash
npm run dev:all
```

Starts frontend, backend, and serial bridge for real sensor data.
