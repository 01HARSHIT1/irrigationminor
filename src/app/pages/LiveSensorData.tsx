import { useEffect, useState } from "react";
import { api } from "../../services/api";

type SensorRow = Record<string, unknown> & { id?: number };

const FEATURE_LABELS: Record<string, string> = {
  timestamp: "Time",
  time_ms: "Time (ms)",
  flow_rate: "Flow Rate (L/min)",
  flow_avg5: "Flow Avg 5",
  flow_stability_index: "Flow Stability",
  total_volume: "Total Volume",
  flow_trend: "Flow Trend",
  zero_flow_seconds: "Zero Flow (s)",
  vibration_rms: "Vibration RMS",
  vibration_std_dev: "Vibration Std Dev",
  vibration_peak: "Vibration Peak",
  crest_factor: "Crest Factor",
  current_ma: "Current (mA)",
  voltage_v: "Voltage (V)",
  power_mw: "Power (mW)",
  energy_per_liter: "Energy/Liter",
  dominant_frequency: "Dominant Freq (Hz)",
  spectral_energy: "Spectral Energy",
  fault_type: "Fault Type",
  cavitation_flag: "Cavitation",
  flow_efficiency: "Flow Efficiency",
  electrical_load_index: "Elec Load Index",
  thermal_load_proxy: "Thermal Load",
  soil_moisture: "Soil Moisture",
  tank_level: "Tank Level",
  temperature: "Temperature",
  humidity: "Humidity",
  field_a_moisture: "Field A",
  field_b_moisture: "Field B",
  field_c_moisture: "Field C",
};

const MAX_ROWS = 20;

export default function LiveSensorData() {
  const [data, setData] = useState<{ features: string[]; data: SensorRow[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      try {
        const res = await api.sensors.liveTable(MAX_ROWS);
        if (!cancelled) {
          // Always use latest data from API - no merge, so flow_rate etc. update correctly
          setData({ features: res.features ?? [], data: (res.data ?? []) as SensorRow[] });
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    const id = setInterval(fetchData, 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  if (loading && !data) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-[#1F2933] mb-4">Live Sensor Data</h1>
        <p className="text-[#6B7280]">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-[#1F2933] mb-4">Live Sensor Data</h1>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  const features = data?.features ?? [];
  const rows = data?.data ?? [];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-[#1F2933] mb-2">Live Sensor Data</h1>
      <p className="text-sm text-[#6B7280] mb-4">
        Raw sensor data as received. No predictions or transformations. 0 when no data.
      </p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#F5F7FA] border-b border-gray-200">
              {features.map((f) => (
                <th
                  key={f}
                  className="px-4 py-3 text-left font-semibold text-[#1F2933] whitespace-nowrap"
                >
                  {FEATURE_LABELS[f] ?? f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={features.length || 1} className="px-4 py-8 text-center text-[#6B7280]">
                  No real sensor data. Connect ESP32 and run the serial bridge.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id ?? row.timestamp ?? Math.random()}
                  className="border-b border-gray-100 hover:bg-[#F9FAFB]"
                >
                  {features.map((f) => (
                    <td key={f} className="px-4 py-2 text-[#1F2933]">
                      {typeof row[f] === "number"
                        ? Number(row[f]).toFixed(3)
                        : String(row[f] ?? "")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
