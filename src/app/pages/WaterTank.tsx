import { motion } from "motion/react";
import { Droplet, TrendingUp, TrendingDown, Calendar, Waves } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useLiveData } from "../../contexts/LiveDataContext";
import { useState, useEffect } from "react";
import { api } from "../../services/api";

export default function WaterTank() {
  const { metrics } = useLiveData();
  const [levelHistory, setLevelHistory] = useState<{ time: string; level: number }[]>([]);

  const tankLevel = Math.max(0, Math.min(100, metrics?.tankLevel ?? 75));
  const flowRate = metrics?.flowRate ?? 32;
  const tankCapacity = 20000;
  const currentLiters = Math.round((tankLevel / 100) * tankCapacity);
  const outflow = Math.round(flowRate * 0.88);
  const dailyUsage = metrics?.dailyWaterUsage ?? 400;

  useEffect(() => {
    api.analytics.tankLevelHistory(7).then((r) => {
      if (r.data?.length) {
        setLevelHistory(r.data.map((d) => ({ time: d.date?.slice(5) ?? String(d.value), level: d.value })));
      } else {
        setLevelHistory([]);
      }
    }).catch(() => setLevelHistory([]));
  }, []);

  const levelData = levelHistory.length
    ? levelHistory
    : [
        { time: "Mon", level: tankLevel - 3 },
        { time: "Tue", level: tankLevel - 2 },
        { time: "Wed", level: tankLevel },
        { time: "Thu", level: tankLevel + 1 },
        { time: "Fri", level: tankLevel },
      ];

  const backupDays = flowRate > 0 ? Math.round((currentLiters / (outflow * 60 * 24)) * 100) / 100 : 18;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">Water Tank System</h1>
        <p className="text-sm text-[#6B7280] mt-1">Monitor water storage and flow management</p>
      </div>

      {/* Main Tank Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex items-center justify-center">
          <div className="text-center">
            <div className="relative w-40 h-80 rounded-3xl bg-gradient-to-b from-gray-200 to-gray-300 border-4 border-gray-400 overflow-hidden mx-auto mb-6">
              <motion.div
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-b from-[#4DA8DA] to-[#2563EB]"
                initial={false}
                animate={{ height: `${tankLevel}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              >
                <motion.div
                  className="absolute top-0 left-0 right-0 h-3 bg-white/30"
                  animate={{ y: [-3, 3, -3] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
              </motion.div>
              {[25, 50, 75].map((level) => (
                <div key={level} className="absolute left-0 right-0 border-t-2 border-dashed border-gray-500/30" style={{ bottom: `${level}%` }} />
              ))}
              <div className="absolute left-0 right-0 flex items-center justify-center" style={{ bottom: `${tankLevel}%` }}>
                <div className="absolute -right-20 bg-[#4DA8DA] text-white px-4 py-2 rounded-lg text-lg font-bold">
                  {Math.round(tankLevel)}%
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-4xl font-bold text-[#1F2933]">{currentLiters.toLocaleString()} L</p>
              <p className="text-sm text-[#6B7280]">Current Volume</p>
              <p className="text-xs text-[#6B7280]">Capacity: {tankCapacity.toLocaleString()} L</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-[#22C55E] flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-[#6B7280]">Inflow Rate</p>
                  <p className="text-2xl font-bold text-[#1F2933]">{Math.round(flowRate)} L/min</p>
                </div>
              </div>
              <p className="text-xs text-[#6B7280]">From borewell pump</p>
            </div>

            <div className="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-[#F59E0B] flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-[#6B7280]">Outflow Rate</p>
                  <p className="text-2xl font-bold text-[#1F2933]">{outflow} L/min</p>
                </div>
              </div>
              <p className="text-xs text-[#6B7280]">To irrigation system</p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-4">
              <Calendar className="w-8 h-8" />
              <div>
                <p className="text-sm opacity-90">Estimated Irrigation Backup</p>
                <p className="text-4xl font-bold">{backupDays} Days</p>
              </div>
            </div>
            <p className="text-sm opacity-90">Based on current usage patterns</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <Droplet className="w-6 h-6 text-[#4DA8DA] mb-2" />
              <p className="text-lg font-bold text-[#1F2933]">{dailyUsage} L</p>
              <p className="text-xs text-[#6B7280]">Daily Usage</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <Waves className="w-6 h-6 text-[#38B48B] mb-2" />
              <p className="text-lg font-bold text-[#1F2933]">{Math.round(dailyUsage * 7)} L</p>
              <p className="text-xs text-[#6B7280]">Weekly Usage</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <TrendingDown className="w-6 h-6 text-[#22C55E] mb-2" />
              <p className="text-lg font-bold text-[#1F2933]">{Math.round(tankLevel)}%</p>
              <p className="text-xs text-[#6B7280]">Tank Level</p>
            </div>
          </div>
        </div>
      </div>

      {/* 24-Hour Level Trend */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Water Level Trend</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={levelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="time" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Water Level %', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '12px' }} />
              <Area type="monotone" dataKey="level" stroke="#4DA8DA" fill="#4DA8DA" fillOpacity={0.3} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Tank Alerts</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 bg-[#ECFDF5] rounded-xl">
              <div className="w-2 h-2 bg-[#22C55E] rounded-full mt-2" />
              <div>
                <p className="text-sm font-semibold text-[#1F2933]">Water Level {tankLevel >= 50 ? "Optimal" : "Low"}</p>
                <p className="text-sm text-[#6B7280] mt-1">
                  {tankLevel >= 50 ? "Current level is within ideal range" : "Consider refilling soon"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 bg-[#F0F9FF] rounded-xl">
              <div className="w-2 h-2 bg-[#4DA8DA] rounded-full mt-2" />
              <div>
                <p className="text-sm font-semibold text-[#1F2933]">Flow Rate</p>
                <p className="text-sm text-[#6B7280] mt-1">Inflow: {Math.round(flowRate)} L/min from borewell</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-[#1F2933] mb-4">AI Insights</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 bg-gradient-to-br from-[#E0F2FE] to-[#BAE6FD] rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-[#4DA8DA] flex items-center justify-center flex-shrink-0">
                <Droplet className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F2933]">Live Data</p>
                <p className="text-sm text-[#6B7280] mt-1">Tank and flow data updated in real-time from sensors</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
