import { Bell, Cloud, Wifi, User } from "lucide-react";
import { useLiveData } from "../../contexts/LiveDataContext";
import { useLocation } from "react-router";
import { useEffect, useState } from "react";
import { api } from "../../services/api";

export function TopNav() {
  const { metrics, error } = useLiveData();
  const isConnected = !error && metrics != null;
  const location = useLocation();
  const [sensorStatus, setSensorStatus] = useState<{ esp: string; sensor_data: string } | null>(null);
  const showSensorStatus = location.pathname === "/live-sensor-data";

  useEffect(() => {
    if (!showSensorStatus) return;
    const fetchStatus = async () => {
      try {
        const s = await api.sensors.status();
        setSensorStatus({ esp: s.esp, sensor_data: s.sensor_data });
      } catch {
        setSensorStatus({ esp: "disconnected", sensor_data: "not receiving" });
      }
    };
    fetchStatus();
    const id = setInterval(fetchStatus, 2000);
    return () => clearInterval(id);
  }, [showSensorStatus]);
  const temp = metrics?.temperature ?? 28;
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const currentTime = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-50">
      <div className="flex items-center justify-between h-full px-6">
        {/* Left Section - Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
            <div className="w-6 h-6 text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
          </div>
          <div>
            <h1 className="text-base font-semibold text-[#1F2933]">Smart Irrigation Digital Twin</h1>
            <p className="text-xs text-[#6B7280]">Green Valley Farm</p>
          </div>
        </div>

        {/* Right Section - Status & Profile */}
        <div className="flex items-center gap-6">
          {/* Weather */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#EFF6FF] rounded-lg">
            <Cloud className="w-4 h-4 text-[#4DA8DA]" />
            <span className="text-sm text-[#1F2933]">{Math.round(temp)}°C Sunny</span>
          </div>

          {/* Date & Time */}
          <div className="text-right hidden lg:block">
            <p className="text-xs text-[#6B7280]">{currentDate}</p>
            <p className="text-sm font-medium text-[#1F2933]">{currentTime}</p>
          </div>

          {/* IoT Status */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${isConnected ? "bg-[#ECFDF5]" : "bg-[#FEF3C7]"}`}>
            <Wifi className={`w-4 h-4 ${isConnected ? "text-[#22C55E]" : "text-[#F59E0B]"}`} />
            <span className="text-sm text-[#1F2933]">{isConnected ? "Connected" : "Offline"}</span>
          </div>

          {/* Notifications */}
          <button className="relative w-10 h-10 rounded-full bg-[#F5F7FA] flex items-center justify-center hover:bg-gray-200 transition-colors">
            <Bell className="w-5 h-5 text-[#6B7280]" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-[#EF4444] rounded-full"></span>
          </button>

          {/* Profile */}
          <div className="flex flex-col items-end gap-1">
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-[#F5F7FA] transition-colors">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-medium text-[#1F2933] hidden lg:block">John Farmer</span>
            </button>
            {showSensorStatus && (
              <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-sm">
                <p className={`text-xs font-medium ${sensorStatus?.esp === "connected" ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
                  ESP → {sensorStatus?.esp ?? "—"}
                </p>
                <p className={`text-xs font-medium ${sensorStatus?.sensor_data === "receiving" ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
                  Sensor data → {sensorStatus?.sensor_data ?? "—"}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
