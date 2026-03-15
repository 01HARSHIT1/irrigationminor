import { Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  Activity,
  Droplet,
  Sprout,
  Eye,
  Bug,
  Brain,
  BarChart3,
  Box,
  Radio,
  Settings,
} from "lucide-react";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: Activity, label: "Pump Health", path: "/pump-health" },
  { icon: Droplet, label: "Water Tank System", path: "/water-tank" },
  { icon: Sprout, label: "Irrigation Control", path: "/irrigation-control" },
  { icon: Eye, label: "Crop Monitoring", path: "/crop-monitoring" },
  { icon: Bug, label: "Disease Detection", path: "/disease-detection" },
  { icon: Brain, label: "AI Recommendations", path: "/ai-recommendations" },
  { icon: BarChart3, label: "Historical Data", path: "/historical-data" },
  { icon: Box, label: "Babylon", path: "/babylon" },
  { icon: Radio, label: "Live Sensor Data", path: "/live-sensor-data" },
  { icon: Settings, label: "Settings", path: "/settings" },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <div className="fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-gray-200 z-40">
      <nav className="p-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? "bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white shadow-lg shadow-[#1B7F5C]/20"
                  : "text-[#6B7280] hover:bg-[#F5F7FA] hover:text-[#1F2933]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
