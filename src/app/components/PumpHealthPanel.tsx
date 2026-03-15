import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Activity, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useVibrationHistory } from "../../services/useSensors";

interface PumpHealthPanelProps {
  pumpHealth?: number;
  vibration?: number;
}

export function PumpHealthPanel({ pumpHealth = 94, vibration = 2.2 }: PumpHealthPanelProps) {
  const { data: vibHistory } = useVibrationHistory();
  const vibrationData = vibHistory?.data?.length
    ? vibHistory.data.map((p) => ({ time: p.time ?? "", vibration: p.vibration }))
    : [
        { time: "00:00", vibration: vibration - 0.1 },
        { time: "06:00", vibration: vibration + 0.1 },
        { time: "12:00", vibration: vibration },
        { time: "18:00", vibration: vibration + 0.2 },
        { time: "24:00", vibration: vibration },
      ];
  const statusColor = pumpHealth >= 80 ? "text-[#22C55E]" : pumpHealth >= 50 ? "text-[#F59E0B]" : "text-[#EF4444]";
  const statusLabel = pumpHealth >= 80 ? "Healthy" : pumpHealth >= 50 ? "Warning" : "Failure";

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-[#1F2933]">Pump Health Monitoring</h3>
          <p className="text-sm text-[#6B7280] mt-1">Real-time vibration analysis</p>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
          pumpHealth >= 80 ? "bg-[#ECFDF5]" : pumpHealth >= 50 ? "bg-[#FEF3C7]" : "bg-[#FEE2E2]"
        }`}>
          <CheckCircle2 className={`w-5 h-5 ${pumpHealth >= 80 ? "text-[#22C55E]" : pumpHealth >= 50 ? "text-[#F59E0B]" : "text-[#EF4444]"}`} />
          <span className="text-sm font-medium text-[#1F2933]">{statusLabel}</span>
        </div>
      </div>

      {/* Health Score */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-5 h-5 text-[#22C55E]" />
            <p className="text-xs text-[#6B7280]">Health Score</p>
          </div>
          <p className="text-2xl font-bold text-[#1F2933]">{Math.round(pumpHealth)}%</p>
        </div>

        <div className="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
            <p className="text-xs text-[#6B7280]">Vibration Level</p>
          </div>
          <p className="text-2xl font-bold text-[#1F2933]">{vibration.toFixed(1)} mm/s</p>
        </div>

        <div className="bg-gradient-to-br from-[#E0F2FE] to-[#BAE6FD] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-5 h-5 text-[#4DA8DA]" />
            <p className="text-xs text-[#6B7280]">Last Maintenance</p>
          </div>
          <p className="text-sm font-bold text-[#1F2933]">Feb 15, 2026</p>
        </div>
      </div>

      {/* Vibration Trend Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={vibrationData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="time" stroke="#6B7280" style={{ fontSize: '12px' }} />
            <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Vibration (mm/s)', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #E5E7EB', 
                borderRadius: '8px',
                fontSize: '12px'
              }} 
            />
            <Line 
              type="monotone" 
              dataKey="vibration" 
              stroke="#1B7F5C" 
              strokeWidth={3}
              dot={{ fill: '#1B7F5C', r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Predicted Maintenance */}
      <div className="mt-4 p-4 bg-[#F0F9FF] rounded-xl border border-[#4DA8DA]/20">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#4DA8DA] flex items-center justify-center flex-shrink-0">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#1F2933]">Predictive Maintenance Alert</p>
            <p className="text-sm text-[#6B7280] mt-1">
              Next maintenance recommended in <span className="font-semibold text-[#1F2933]">45 days</span> based on current performance trends.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
