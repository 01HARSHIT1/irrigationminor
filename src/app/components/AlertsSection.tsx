import { AlertCircle, AlertTriangle, Info, CheckCircle2 } from "lucide-react";

interface Alert {
  id: string;
  type: "critical" | "warning" | "info" | "success";
  title: string;
  message: string;
  time: string;
}

const alerts: Alert[] = [
  {
    id: "1",
    type: "warning",
    title: "Pump Vibration Abnormal",
    message: "Borewell pump vibration increased to 2.4 mm/s",
    time: "2 hours ago",
  },
  {
    id: "2",
    type: "info",
    title: "Soil Moisture Optimal",
    message: "Zone A soil moisture at ideal level for wheat",
    time: "5 hours ago",
  },
  {
    id: "3",
    type: "warning",
    title: "Crop Disease Detected",
    message: "Early signs of rust detected in Zone C",
    time: "1 day ago",
  },
  {
    id: "4",
    type: "success",
    title: "Water Conservation Goal Met",
    message: "20% water savings achieved this week",
    time: "2 days ago",
  },
];

export function AlertsSection() {
  const getAlertStyle = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return {
          bg: "bg-[#FEE2E2]",
          border: "border-[#EF4444]",
          icon: AlertCircle,
          iconColor: "text-[#EF4444]",
        };
      case "warning":
        return {
          bg: "bg-[#FEF3C7]",
          border: "border-[#F59E0B]",
          icon: AlertTriangle,
          iconColor: "text-[#F59E0B]",
        };
      case "success":
        return {
          bg: "bg-[#ECFDF5]",
          border: "border-[#22C55E]",
          icon: CheckCircle2,
          iconColor: "text-[#22C55E]",
        };
      default:
        return {
          bg: "bg-[#E0F2FE]",
          border: "border-[#4DA8DA]",
          icon: Info,
          iconColor: "text-[#4DA8DA]",
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-[#1F2933]">System Alerts & Notifications</h3>
        <button className="text-sm text-[#4DA8DA] hover:underline">View All</button>
      </div>
      
      <div className="space-y-3">
        {alerts.map((alert) => {
          const style = getAlertStyle(alert.type);
          const Icon = style.icon;

          return (
            <div
              key={alert.id}
              className={`${style.bg} border-l-4 ${style.border} rounded-lg p-4 transition-all hover:shadow-md`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`w-5 h-5 ${style.iconColor} flex-shrink-0 mt-0.5`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#1F2933]">{alert.title}</p>
                    <span className="text-xs text-[#6B7280] whitespace-nowrap">{alert.time}</span>
                  </div>
                  <p className="text-sm text-[#6B7280] mt-1">{alert.message}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
