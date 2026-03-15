import { Power, Droplets, Clock, Zap, MapPin } from "lucide-react";
import { api } from "../../services/api";
import { useLiveData } from "../../contexts/LiveDataContext";
import { useState, useEffect } from "react";

export default function IrrigationControl() {
  const { metrics } = useLiveData();
  const [zones, setZones] = useState<{ id: number; name: string; status: string; moisture: number }[]>([]);

  const flowRate = Math.round(metrics?.flowRate ?? 28);
  const irrigationStatus = metrics?.irrigationStatus ?? "ON";
  const pumpStatus = metrics?.pumpStatus ?? "normal";

  useEffect(() => {
    api.irrigation.zones()
      .then((r) => setZones(r.zones))
      .catch(() =>
        setZones([
          { id: 1, name: "Zone A - Wheat Field", status: "active", moisture: 42 },
          { id: 2, name: "Zone B - Rice Paddy", status: "active", moisture: 58 },
          { id: 3, name: "Zone C - Vegetable Garden", status: "idle", moisture: 38 },
          { id: 4, name: "Zone D - Orchard", status: "idle", moisture: 35 },
        ])
      );
  }, []);

  const activeZones = zones.filter((z) => z.status === "active").length;
  const soilMoisture = metrics?.soilMoisture ?? 42;
  const displayZones = zones.length
    ? zones.map((z) => ({ ...z, moisture: z.moisture ?? soilMoisture }))
    : [
        { id: 1, name: "Zone A - Wheat Field", status: "active", moisture: soilMoisture },
        { id: 2, name: "Zone B - Rice Paddy", status: "active", moisture: 58 },
        { id: 3, name: "Zone C - Vegetable Garden", status: "idle", moisture: 38 },
        { id: 4, name: "Zone D - Orchard", status: "idle", moisture: 35 },
      ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">Irrigation Control</h1>
        <p className="text-sm text-[#6B7280] mt-1">Manage and control irrigation across all zones</p>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              irrigationStatus === "ON" ? "bg-gradient-to-br from-[#22C55E] to-[#16A34A]" : "bg-gray-300"
            }`}>
              <Power className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">System Status</p>
              <p className="text-xl font-bold text-[#1F2933]">{irrigationStatus === "ON" ? "Active" : "Idle"}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#4DA8DA] to-[#2563EB] flex items-center justify-center">
              <Droplets className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Active Zones</p>
              <p className="text-xl font-bold text-[#1F2933]">{activeZones} / {displayZones.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Flow Rate</p>
              <p className="text-xl font-bold text-[#1F2933]">{flowRate} L/min</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">Live from sensor</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Pump Status</p>
              <p className="text-xl font-bold text-[#1F2933]">{pumpStatus}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Zone Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {displayZones.map((zone) => (
          <div key={zone.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${zone.status === 'active' ? 'bg-gradient-to-br from-[#22C55E] to-[#16A34A]' : 'bg-gray-300'} flex items-center justify-center`}>
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#1F2933]">{zone.name}</h3>
                  <p className={`text-sm ${zone.status === 'active' ? 'text-[#22C55E]' : 'text-[#6B7280]'}`}>
                    {zone.status === 'active' ? 'Active' : 'Idle'}
                  </p>
                </div>
              </div>
              <button className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                zone.status === 'active' ? 'bg-[#EF4444] text-white hover:bg-[#DC2626]' : 'bg-[#22C55E] text-white hover:bg-[#16A34A]'
              }`}>
                {zone.status === 'active' ? 'Stop' : 'Start'}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-[#6B7280]">Soil Moisture</p>
                  <p className="text-sm font-semibold text-[#1F2933]">{zone.moisture}%</p>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${zone.moisture >= 40 ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`}
                    style={{ width: `${Math.min(100, zone.moisture)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3">
                <div className="bg-[#F5F7FA] rounded-lg p-3">
                  <p className="text-xs text-[#6B7280] mb-1">Flow Rate</p>
                  <p className="text-sm font-semibold text-[#1F2933]">{flowRate} L/min</p>
                </div>
                <div className="bg-[#F5F7FA] rounded-lg p-3">
                  <p className="text-xs text-[#6B7280] mb-1">Status</p>
                  <p className="text-sm font-semibold text-[#1F2933]">{zone.status}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Automation Scheduler */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Automation Scheduler</h3>
        <p className="text-sm text-[#6B7280] mb-4">Schedule pump operation (start/stop time, auto or manual mode)</p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Start Time</label>
            <input type="time" id="startTime" defaultValue="06:00" className="w-full px-3 py-2 border border-gray-200 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Stop Time</label>
            <input type="time" id="stopTime" defaultValue="08:00" className="w-full px-3 py-2 border border-gray-200 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Mode</label>
            <select id="scheduleMode" className="w-full px-3 py-2 border border-gray-200 rounded-lg">
              <option value="auto">Auto</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={async () => {
                const start = (document.getElementById("startTime") as HTMLInputElement)?.value || "06:00";
                const stop = (document.getElementById("stopTime") as HTMLInputElement)?.value || "08:00";
                const mode = (document.getElementById("scheduleMode") as HTMLSelectElement)?.value || "auto";
                try {
                  await api.irrigation.schedule({ start_time: start, stop_time: stop, mode });
                  alert("Schedule saved successfully");
                } catch {
                  alert("Failed to save schedule");
                }
              }}
              className="w-full px-4 py-2 bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white rounded-lg font-medium hover:shadow-md"
            >
              Save Schedule
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="p-4 bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-xl hover:shadow-md transition-shadow">
            <Power className="w-6 h-6 text-[#22C55E] mb-2" />
            <p className="text-sm font-semibold text-[#1F2933]">Start All Zones</p>
          </button>
          <button className="p-4 bg-gradient-to-br from-[#FEE2E2] to-[#FECACA] rounded-xl hover:shadow-md transition-shadow">
            <Power className="w-6 h-6 text-[#EF4444] mb-2" />
            <p className="text-sm font-semibold text-[#1F2933]">Stop All Zones</p>
          </button>
          <button className="p-4 bg-gradient-to-br from-[#E0F2FE] to-[#BAE6FD] rounded-xl hover:shadow-md transition-shadow">
            <Clock className="w-6 h-6 text-[#4DA8DA] mb-2" />
            <p className="text-sm font-semibold text-[#1F2933]">Schedule Irrigation</p>
          </button>
          <button className="p-4 bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] rounded-xl hover:shadow-md transition-shadow">
            <Zap className="w-6 h-6 text-[#F59E0B] mb-2" />
            <p className="text-sm font-semibold text-[#1F2933]">Apply AI Settings</p>
          </button>
        </div>
      </div>
    </div>
  );
}
