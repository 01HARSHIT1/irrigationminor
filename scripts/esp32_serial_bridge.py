"""
ESP32 Serial Bridge - Reads sensor data from ESP32 via serial, saves to CSV,
and POSTs to backend API for AIML pump prediction and Babylon digital twin.

ESP32 outputs CSV every 1 second:
  Time(ms),FlowRate,FlowAvg5,FlowStabilityIndex,TotalVolume,FlowTrend,ZeroFlowSeconds,
  VibrationRMS,VibrationStdDev,VibrationPeak,CrestFactor,Current_mA,Voltage_V,Power_mW,EnergyPerLiter

Usage:
  1. Upload the Arduino sketch to ESP32
  2. Connect ESP32 via USB
  3. Start backend: npm run dev:backend (or uvicorn)
  4. Run: python scripts/esp32_serial_bridge.py
     Or: python scripts/esp32_serial_bridge.py --port COM10 --csv D:\\data\\irrigation_log.csv
"""
import argparse
import csv
import json
import os
import sys
import time
import urllib.request
import urllib.error

try:
    import serial
    from serial.tools import list_ports
except ImportError:
    print("Install pyserial: pip install pyserial")
    sys.exit(1)

# Project root
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(PROJECT_ROOT, "backend"))

DEFAULT_PORT = "COM10"
DEFAULT_BAUD = 115200
DEFAULT_API = "http://localhost:8000/api/ingest/data"
EXPECTED_COLS = 15

# Column names from ESP32 Arduino output (used for header-based mapping)
# Extended with: DominantFrequency, SpectralEnergy, FaultType, CavitationFlag, FlowEfficiency, ElectricalLoadIndex, ThermalLoadProxy
COLUMN_NAMES = [
    "Time(ms)",
    "FlowRate",
    "FlowAvg5",
    "FlowStabilityIndex",
    "TotalVolume",
    "FlowTrend",
    "ZeroFlowSeconds",
    "VibrationRMS",
    "VibrationStdDev",
    "VibrationPeak",
    "CrestFactor",
    "Current_mA",
    "Voltage_V",
    "Power_mW",
    "EnergyPerLiter",
    "DominantFrequency",
    "SpectralEnergy",
    "FaultType",
    "CavitationFlag",
    "FlowEfficiency",
    "ElectricalLoadIndex",
    "ThermalLoadProxy",
]

# Fallback: fixed indices when no header seen (matches Arduino order)
DEFAULT_INDICES = {name: i for i, name in enumerate(COLUMN_NAMES)}


def _safe_float(s: str, default: float = 0) -> float:
    """Parse float, replace nan/inf with default."""
    try:
        v = float(s)
        if v != v or v == float("inf") or v == float("-inf"):
            return default
        return v
    except (ValueError, TypeError):
        return default


def _parse_header(parts: list) -> dict[str, int] | None:
    """Build column index map from header line. Returns None if not a valid header. Backward compatible with 15 or 22 cols."""
    if len(parts) < 8:
        return None
    col_map = {}
    for i, p in enumerate(parts):
        name = p.strip()
        if name in COLUMN_NAMES:
            col_map[name] = i
    if len(col_map) >= 8:
        return col_map
    return None


def _safe_str(s: str, default: str = "") -> str:
    """Parse string, default for empty/invalid."""
    if s is None or not isinstance(s, str):
        return default
    return s.strip() or default


def parse_row(parts: list, col_map: dict[str, int] | None = None) -> dict | None:
    """Parse CSV row into API payload. Uses header-based col_map when available. Backward compatible with older 15-col firmware."""
    if len(parts) < 8:
        return None
    idx = col_map if col_map else DEFAULT_INDICES

    def _get(name: str, default: float = 0) -> float:
        i = idx.get(name)
        if i is not None and i < len(parts):
            return _safe_float(parts[i].strip(), default)
        return default

    def _get_str(name: str, default: str = "") -> str:
        i = idx.get(name)
        if i is not None and i < len(parts):
            return _safe_str(parts[i].strip(), default)
        return default

    try:
        payload = {
            "sensor_id": "esp32_1",
            "source": "serial",
            "time_ms": _get("Time(ms)", 0),
            "FlowRate": _get("FlowRate", 0),
            "FlowAvg5": _get("FlowAvg5", 0),
            "FlowStabilityIndex": _get("FlowStabilityIndex", 0),
            "TotalVolume": _get("TotalVolume", 0),
            "FlowTrend": _get("FlowTrend", 0),
            "ZeroFlowSeconds": _get("ZeroFlowSeconds", 0),
            "VibrationRMS": _get("VibrationRMS", 0),
            "VibrationStdDev": _get("VibrationStdDev", 0),
            "VibrationPeak": _get("VibrationPeak", 0),
            "CrestFactor": _get("CrestFactor", 0),
            "Current_mA": _get("Current_mA", 0),
            "Voltage_V": _get("Voltage_V", 0),
            "Power_mW": _get("Power_mW", 0),
            "EnergyPerLiter": _get("EnergyPerLiter", 0),
            "dominant_frequency": _get("DominantFrequency", 0),
            "spectral_energy": _get("SpectralEnergy", 0),
            "fault_type": _get_str("FaultType", "normal"),
            "cavitation_flag": int(_get("CavitationFlag", 0)),
            "flow_efficiency": _get("FlowEfficiency", 0),
            "electrical_load_index": _get("ElectricalLoadIndex", 0),
            "thermal_load_proxy": _get("ThermalLoadProxy", 0),
        }
        return payload
    except (ValueError, IndexError):
        return None


def _is_valid_esp32_line(line: str) -> bool:
    """Check if line looks like ESP32 CSV (15 cols or header)."""
    parts = [p.strip() for p in line.split(",")]
    if len(parts) == EXPECTED_COLS:
        try:
            float(parts[0])
            return True
        except (ValueError, TypeError):
            pass
    if "Time(ms)" in line and len(parts) >= EXPECTED_COLS:
        return True
    # Relaxed: 8+ cols, first is numeric (common ESP32 formats)
    if len(parts) >= 8:
        try:
            float(parts[0])
            return True
        except (ValueError, TypeError):
            pass
    return False


def _auto_detect_port(baud: int, timeout_sec: float = 4.0) -> str | None:
    """Auto-detect ESP32 COM port by trying each port and looking for valid CSV."""
    ports = sorted(p.device for p in list_ports.comports())
    if not ports:
        return None
    # When only one port exists, use "connect and wait" - ESP32 may need time to boot
    single_port_timeout = 25.0 if len(ports) == 1 else timeout_sec
    for port in ports:
        try:
            with serial.Serial(port, baud, timeout=0.5) as ser:
                deadline = time.time() + single_port_timeout
                while time.time() < deadline:
                    line = ser.readline().decode("utf-8", errors="ignore").strip()
                    if line:
                        if _is_valid_esp32_line(line):
                            return port
                        # Relaxed: 8+ cols with first numeric
                        parts = [p.strip() for p in line.split(",")]
                        if len(parts) >= 5:
                            try:
                                float(parts[0])
                                if len(parts) >= 8:
                                    return port
                            except (ValueError, TypeError):
                                pass
        except (serial.SerialException, OSError):
            continue
    return None


def _send_bridge_status(connected: bool, port: str, ingest_url: str) -> None:
    """Report bridge connection status so dashboard shows ESP connected."""
    base = ingest_url.rsplit("/", 1)[0]  # .../api/ingest
    url = base + "/bridge-status"
    try:
        data = json.dumps({"connected": connected, "port": port}).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=5) as _:
            pass
    except Exception:
        pass  # Non-fatal


def post_to_backend(payload: dict, api_url: str) -> bool:
    """POST raw sensor data to backend. Backend stores as-is for live sensor data."""
    try:
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            api_url,
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            result = json.loads(resp.read().decode())
            if result.get("ok"):
                print(f"  -> API OK", flush=True)
                return True
            return False
    except urllib.error.URLError as e:
        reason = getattr(e, "reason", str(e))
        print(f"  -> API ERR: {reason}", flush=True)
        return False
    except Exception as e:
        print(f"  -> API ERR: {e}", flush=True)
        return False


def main():
    parser = argparse.ArgumentParser(description="ESP32 Serial Bridge -> Backend + CSV")
    parser.add_argument("--port", "-p", default=os.getenv("ESP32_PORT", "auto"), help="Serial port (e.g. COM10). Use 'auto' to auto-detect ESP32.")
    parser.add_argument("--baud", "-b", type=int, default=DEFAULT_BAUD, help="Baud rate")
    parser.add_argument("--api", "-a", default=os.getenv("API_URL", DEFAULT_API), help="Backend ingest API URL")
    parser.add_argument("--csv", "-c", nargs="?", default=os.path.join(PROJECT_ROOT, "data.csv"), const=os.path.join(PROJECT_ROOT, "data.csv"), help="CSV file path (default: project/data.csv). Use --no-csv to disable.")
    parser.add_argument("--no-api", action="store_true", help="Only save to CSV, do not POST to API")
    parser.add_argument("--no-csv", action="store_true", help="Disable CSV saving")
    args = parser.parse_args()

    csv_path = None if args.no_csv else args.csv
    port = args.port
    connect_anyway = False

    if port.lower() == "auto":
        retry_interval = 10
        retry_count = 0
        connect_anyway = False
        while True:
            retry_count += 1
            print(f"Auto-detecting ESP32 port... (attempt {retry_count})", flush=True)
            detected = _auto_detect_port(args.baud, timeout_sec=8.0)
            if detected:
                port = detected
                print(f"  Found ESP32 on {port}", flush=True)
                break
            ports = sorted(p.device for p in list_ports.comports())
            print(f"  No ESP32 detected. Available ports: {ports or ['(none)']}", flush=True)
            # If only one port, try connecting anyway (ESP32 may use different format)
            if len(ports) == 1:
                port = ports[0]
                connect_anyway = True
                print(f"  Connecting to {port} anyway - will accept any 8+ column CSV...", flush=True)
                break
            print(f"  Retrying in {retry_interval}s (connect ESP32 via USB)...", flush=True)
            time.sleep(retry_interval)

    print("=" * 60)
    print("ESP32 Serial Bridge")
    print("  Serial:", port, "@", args.baud)
    print("  API:  ", args.api)
    print("  CSV:  ", csv_path or "(disabled)")
    print("=" * 60)

    try:
        ser = serial.Serial(port, args.baud, timeout=1)
        print("Serial connected.\n", flush=True)
        _send_bridge_status(True, port, args.api)
    except Exception as e:
        print("Serial error on", port, ":", e, flush=True)
        if connect_anyway:
            print("  Port may be in use - close Arduino IDE or other serial monitors.", flush=True)
        if args.port.lower() != "auto":
            print("Trying auto-detect...")
            detected = _auto_detect_port(args.baud)
            if detected:
                port = detected
                ser = serial.Serial(port, args.baud, timeout=1)
                print("Connected on", port, "\n")
            else:
                ports = sorted(p.device for p in list_ports.comports())
                print("Available ports:", ports or ["(none)"])
                sys.exit(1)
        else:
            ports = sorted(p.device for p in list_ports.comports())
            print("Available ports:", ports or ["(none)"])
            sys.exit(1)

    file_exists = os.path.isfile(csv_path) if csv_path else False
    csv_file = open(csv_path, "a", newline="", encoding="utf-8") if csv_path else None
    csv_writer = csv.writer(csv_file) if csv_file else None
    header_written = file_exists if csv_path else False
    col_map: dict[str, int] | None = None  # Header-based column mapping for correct flow_rate etc.

    print("Waiting for data... Press Ctrl+C to stop.")
    print("Live sensor data will appear below:\n")
    sys.stdout.flush()

    count = 0
    last_heartbeat = time.time()
    try:
        while True:
            # Heartbeat every 5 sec so dashboard shows ESP connected
            if time.time() - last_heartbeat >= 5:
                _send_bridge_status(True, port, args.api)
                last_heartbeat = time.time()

            line = ser.readline().decode("utf-8", errors="ignore").strip()
            if not line:
                continue

            parts = [p.strip() for p in line.split(",")]

            # Detect header from device - use it for column mapping so flow_rate etc. are correct
            if "Time(ms)" in line and len(parts) >= 8:
                parsed = _parse_header(parts)
                if parsed:
                    col_map = parsed
                    print("[Column map from header]", list(col_map.keys())[:5], "...")
                if not header_written and csv_writer:
                    csv_writer.writerow(parts)
                    csv_file.flush()
                    header_written = True
                    print("[Header written to CSV]")
                continue

            if len(parts) < 8:
                # Flow debug from Arduino: "# Pulses: N" - show to help diagnose flow sensor
                if line.strip().startswith("#"):
                    print(f"[flow] {line.strip()}", flush=True)
                elif line and len(line) > 10:
                    print(f"[raw] {line[:80]}...", flush=True)
                continue

            count += 1
            payload = parse_row(parts, col_map)
            if not payload:
                continue

            # Pass through raw sensor values only. Do NOT derive vibration from flow or other sensors.
            # Save to CSV (write header if not yet written)
            if csv_writer:
                if not header_written:
                    header = ["Time(ms)", "FlowRate", "FlowAvg5", "FlowStabilityIndex", "TotalVolume", "FlowTrend", "ZeroFlowSeconds", "VibrationRMS", "VibrationStdDev", "VibrationPeak", "CrestFactor", "Current_mA", "Voltage_V", "Power_mW", "EnergyPerLiter"]
                    csv_writer.writerow(header)
                    csv_file.flush()
                    header_written = True
                csv_writer.writerow(parts)
                csv_file.flush()

            # POST to backend (AIML + Babylon)
            if not args.no_api:
                flow = payload["FlowRate"]
                vib = payload["VibrationRMS"]
                curr = payload.get("Current_mA", 0)
                volt = payload.get("Voltage_V", 0)
                print(f"[{count}] Flow: {flow:.2f} L/min | Vib: {vib:.3f} | I: {curr:.0f}mA V: {volt:.1f}V | ", end="", flush=True)
                post_to_backend(payload, args.api)
            else:
                print(f"[{count}] Flow: {payload['FlowRate']:.2f} L/min | Vib: {payload['VibrationRMS']:.3f} | {line[:60]}...")

    except KeyboardInterrupt:
        print("\n\nStopped.")
    finally:
        _send_bridge_status(False, port, args.api)
        ser.close()
        if csv_file:
            csv_file.close()


if __name__ == "__main__":
    main()
