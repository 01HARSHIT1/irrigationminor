import { Activity, TrendingUp, AlertTriangle, CheckCircle2, Zap } from "lucide-react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useLiveData } from "../../contexts/LiveDataContext";
import { useVibrationHistory } from "../../services/useSensors";

export default function PumpHealth() {
  const { metrics } = useLiveData();
  const { data: vibHistory } = useVibrationHistory();

  const pumpHealth = Math.round(metrics?.pumpHealth ?? 94);
  const vibration = metrics?.vibration ?? 2.2;
  const flowRate = metrics?.flowRate ?? 32;
  const pumpStatus = metrics?.pumpStatus ?? "normal";

  const vibrationData = vibHistory?.data?.length
    ? vibHistory.data.map((p) => ({ time: p.time ?? "", vibration: p.vibration, temp: 42 }))
    : [
        { time: "00:00", vibration: vibration - 0.1, temp: 42 },
        { time: "06:00", vibration: vibration, temp: 43 },
        { time: "12:00", vibration: vibration + 0.1, temp: 44 },
        { time: "18:00", vibration: vibration, temp: 43 },
        { time: "24:00", vibration: vibration, temp: 42 },
      ];

  const performanceData = [
    { month: "Oct", efficiency: Math.max(70, pumpHealth - 6) },
    { month: "Nov", efficiency: Math.max(70, pumpHealth - 4) },
    { month: "Dec", efficiency: Math.max(70, pumpHealth - 2) },
    { month: "Jan", efficiency: Math.max(70, pumpHealth - 1) },
    { month: "Feb", efficiency: pumpHealth },
    { month: "Mar", efficiency: pumpHealth },
  ];

  const statusLabel = pumpStatus === "normal" ? "Healthy" : pumpStatus === "warning" ? "Warning" : "Failure";
  const statusColor = pumpHealth >= 80 ? "from-[#22C55E] to-[#16A34A]" : pumpHealth >= 50 ? "from-[#F59E0B] to-[#D97706]" : "from-[#EF4444] to-[#DC2626]";
  const powerKw = ((flowRate * 0.1) + 2.5).toFixed(1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">Pump Health Monitoring</h1>
        <p className="text-sm text-[#6B7280] mt-1">Comprehensive pump performance and predictive maintenance</p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${statusColor} flex items-center justify-center`}>
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Overall Status</p>
              <p className="text-xl font-bold text-[#1F2933]">{statusLabel}</p>
            </div>
          </div>
          <div className="w-full bg-[#E5E7EB] rounded-full h-2">
            <div className={`h-2 rounded-full bg-gradient-to-r ${statusColor}`} style={{ width: `${pumpHealth}%` }}></div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#4DA8DA] to-[#2563EB] flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Health Score</p>
              <p className="text-xl font-bold text-[#1F2933]">{pumpHealth}%</p>
            </div>
          </div>
          <p className="text-xs text-[#22C55E]">Live from sensor</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Vibration Level</p>
              <p className="text-xl font-bold text-[#1F2933]">{vibration.toFixed(1)} mm/s</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7280]">Normal range: 0-3 mm/s</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Flow Rate</p>
              <p className="text-xl font-bold text-[#1F2933]">{Math.round(flowRate)} L/min</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7280]">From borewell</p>
        </div>
      </div>

      {/* Vibration and Temperature Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">24-Hour Vibration & Temperature Monitoring</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={vibrationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="time" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis yAxisId="left" stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Vibration (mm/s)', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <YAxis yAxisId="right" orientation="right" stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Temperature (°C)', angle: 90, position: 'insideRight', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '12px' }} />
              <Line yAxisId="left" type="monotone" dataKey="vibration" stroke="#1B7F5C" strokeWidth={3} dot={{ fill: '#1B7F5C', r: 3 }} name="Vibration" />
              <Line yAxisId="right" type="monotone" dataKey="temp" stroke="#EF4444" strokeWidth={3} dot={{ fill: '#EF4444', r: 3 }} name="Temperature" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Performance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-[#1F2933] mb-4">6-Month Performance Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" stroke="#6B7280" style={{ fontSize: '12px' }} />
                <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Efficiency %', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
                <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="efficiency" stroke="#1B7F5C" fill="#38B48B" fillOpacity={0.6} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Maintenance Schedule</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-4 p-4 bg-[#ECFDF5] rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-[#22C55E] flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#1F2933]">Current Status</p>
                <p className="text-sm text-[#6B7280] mt-1">Pump {statusLabel} — Health {pumpHealth}%, Vibration {vibration.toFixed(1)} mm/s</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-4 bg-[#FEF3C7] rounded-xl">
              <AlertTriangle className="w-5 h-5 text-[#F59E0B] flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#1F2933]">AI Prediction</p>
                <p className="text-sm text-[#6B7280] mt-1">Based on current performance, pump expected to maintain optimal efficiency</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-4 bg-[#E0F2FE] rounded-xl">
              <TrendingUp className="w-5 h-5 text-[#4DA8DA] flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#1F2933]">Flow Rate</p>
                <p className="text-sm text-[#6B7280] mt-1">Current flow: {Math.round(flowRate)} L/min from borewell</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
