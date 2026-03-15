/**
 * API service for Smart Irrigation Digital Twin backend.
 */

const API_BASE = import.meta.env.VITE_API_URL || "";

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  dashboard: {
    summary: () => fetchApi<DashboardSummary>(`/api/dashboard/summary`),
    metrics: () => fetchApi<DashboardMetrics>(`/api/dashboard/metrics`),
  },
  sensors: {
    live: () => fetchApi<SensorLiveData>(`/api/sensors/live`),
    status: () => fetchApi<{ esp: string; sensor_data: string; last_reading_seconds_ago: number | null }>(`/api/sensors/status`),
    liveTable: (limit = 100) =>
      fetchApi<{ features: string[]; data: Record<string, unknown>[] }>(
        `/api/sensors/live-table?limit=${limit}&_=${Date.now()}`,
        { cache: "no-store" }
      ),
    soilMoisture: () => fetchApi<SensorSeries>(`/api/sensors/soil-moisture`),
    tankLevel: () => fetchApi<SensorSeries>(`/api/sensors/tank-level`),
    vibration: () => fetchApi<SensorSeries>(`/api/sensors/vibration`),
    temperature: () => fetchApi<SensorSeries>(`/api/sensors/temperature`),
    waterConsumption: () => fetchApi<SensorSeries>(`/api/sensors/water-consumption`),
  },
  pump: {
    status: () => fetchApi<PumpStatus>(`/api/pump/status`),
    vibrationHistory: () => fetchApi<{ data: PumpTrendPoint[] }>(`/api/pump/vibration-history`),
    prediction: () => fetchApi<{ label: number; confidence: number; status: string }>(`/api/pump/prediction`),
  },
  irrigation: {
    crops: () => fetchApi<{ crops: string[] }>(`/api/irrigation/crops`),
    recommend: (req: IrrigationRecommendRequest) =>
      fetchApi<IrrigationRecommendResponse>(`/api/irrigation/recommend`, {
        method: "POST",
        body: JSON.stringify(req),
      }),
    schedule: (req: ScheduleRequest) =>
      fetchApi<{ ok: boolean }>(`/api/irrigation/schedule`, {
        method: "POST",
        body: JSON.stringify(req),
      }),
    zones: () => fetchApi<{ zones: Zone[] }>(`/api/irrigation/zones`),
  },
  crop: {
    disease: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_BASE}/api/crop/disease`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      return res.json() as Promise<DiseaseResult>;
    },
    recognize: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_BASE}/api/crop/recognize`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      return res.json() as Promise<CropResult>;
    },
  },
  analytics: {
    soilMoistureHistory: (days = 30) =>
      fetchApi<{ data: HistoryPoint[] }>(`/api/analytics/soil-moisture-history?days=${days}`),
    pumpVibrationHistory: (days = 30) =>
      fetchApi<{ data: HistoryPoint[] }>(`/api/analytics/pump-vibration-history?days=${days}`),
    tankLevelHistory: (days = 30) =>
      fetchApi<{ data: HistoryPoint[] }>(`/api/analytics/tank-level-history?days=${days}`),
    waterConsumptionHistory: (days = 30) =>
      fetchApi<{ data: HistoryPoint[] }>(`/api/analytics/water-consumption-history?days=${days}`),
  },
};

export interface DashboardSummary {
  pumpStatus: string;
  tankLevel: number;
  fieldA: string;
  fieldB: string;
  fieldC: string;
  soilMoisture?: number;
  temperature?: number;
  humidity?: number;
  pumpHealth?: number;
  vibration?: number;
  flowRate?: number;
}

export interface DashboardMetrics {
  tankLevel: number;
  pumpHealth: number;
  pumpStatus?: string;
  soilMoisture: number;
  temperature: number;
  humidity: number;
  flowRate: number;
  vibration: number;
  irrigationStatus: string;
  dailyWaterUsage: number;
  alerts: number;
}

export interface SensorLiveData {
  flow_rate: number;
  current: number;
  voltage: number;
  vibration: number;
  tank_level: number;
  soil_moisture: number;
  pump_health: number;
  remaining_pump_life: number;
  pump_status: string;
  fieldA: string;
  fieldB: string;
  fieldC: string;
  dominant_frequency?: number;
  fault_type?: string;
  cavitation?: boolean;
  flow_efficiency?: number;
}

export interface SensorSeries {
  series: { time: string; value: number }[];
  current: number;
}

export interface PumpStatus {
  status: string;
  health_score: number;
  vibration: number;
  temperature: number;
  current: number;
  failure_risk: string;
}

export interface PumpTrendPoint {
  time: string;
  vibration: number;
  temp: number;
}

export interface IrrigationRecommendRequest {
  crop: string;
  soil_moisture: number;
  temperature: number;
  humidity: number;
  tank_level: number;
}

export interface IrrigationRecommendResponse {
  recommended_liters: number;
  next_irrigation_time: string;
  etc: number;
  kc: number;
  et0: number;
}

export interface ScheduleRequest {
  start_time: string;
  stop_time: string;
  mode: string;
}

export interface Zone {
  id: number;
  name: string;
  status: string;
  moisture: number;
}

export interface DiseaseResult {
  disease: string;
  confidence: number;
  treatment: string;
  severity: string;
}

export interface CropResult {
  crop: string;
  confidence: number;
}

export interface HistoryPoint {
  date: string;
  value: number;
}
