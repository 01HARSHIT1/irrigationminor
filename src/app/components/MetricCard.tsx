import { LucideIcon } from "lucide-react";
import { LineChart, Line, ResponsiveContainer } from "recharts";

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  unit?: string;
  trend?: "up" | "down" | "stable";
  trendValue?: string;
  chartData?: { value: number }[];
  status?: "healthy" | "warning" | "critical";
  iconBg?: string;
  iconColor?: string;
}

export function MetricCard({
  icon: Icon,
  label,
  value,
  unit,
  trend,
  trendValue,
  chartData,
  status = "healthy",
  iconBg,
  iconColor,
}: MetricCardProps) {
  const statusColors = {
    healthy: "text-[#22C55E]",
    warning: "text-[#F59E0B]",
    critical: "text-[#EF4444]",
  };

  const defaultIconBg = iconBg || "bg-gradient-to-br from-[#1B7F5C] to-[#38B48B]";
  const defaultIconColor = iconColor || "text-white";

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl ${defaultIconBg} flex items-center justify-center`}>
          <Icon className={`w-6 h-6 ${defaultIconColor}`} />
        </div>
        {trend && (
          <div className={`text-xs font-medium ${statusColors[status]}`}>
            {trend === "up" ? "↗" : trend === "down" ? "↘" : "→"} {trendValue}
          </div>
        )}
      </div>
      
      <div className="mb-2">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold text-[#1F2933]">{value}</span>
          {unit && <span className="text-sm text-[#6B7280]">{unit}</span>}
        </div>
        <p className="text-sm text-[#6B7280] mt-1">{label}</p>
      </div>

      {chartData && chartData.length > 0 && (
        <div className="h-12 mt-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="value"
                stroke="#1B7F5C"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
