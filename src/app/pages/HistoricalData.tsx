import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Calendar, TrendingUp, Download, Filter } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "../../services/api";
import { useLiveData } from "../../contexts/LiveDataContext";

export default function HistoricalData() {
  const { metrics } = useLiveData();
  const [waterData, setWaterData] = useState<{ month: string; usage: number; saved: number }[]>([]);
  const [soilData, setSoilData] = useState<{ date: string; value: number }[]>([]);
  const [pumpData, setPumpData] = useState<{ date: string; value: number }[]>([]);
  const [tankData, setTankData] = useState<{ date: string; value: number }[]>([]);

  const pumpHealth = metrics?.pumpHealth ?? 94;
  const tankLevel = metrics?.tankLevel ?? 75;

  useEffect(() => {
    api.analytics.waterConsumptionHistory(6).then((r) => {
      if (r.data?.length) {
        const months = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
        setWaterData(r.data.slice(-6).map((d, i) => ({
          month: months[i] ?? d.date?.slice(5, 7) ?? "",
          usage: Math.round(d.value * 60 * 24),
          saved: Math.round(d.value * 60 * 24 * 0.15),
        })));
      } else {
        setWaterData([
          { month: "Oct", usage: 12500, saved: 2100 },
          { month: "Nov", usage: 11800, saved: 2400 },
          { month: "Dec", usage: 10900, saved: 2800 },
          { month: "Jan", usage: 11200, saved: 2600 },
          { month: "Feb", usage: 10500, saved: 3100 },
          { month: "Mar", usage: 11000, saved: 2900 },
        ]);
      }
    }).catch(() => setWaterData([
      { month: "Oct", usage: 12500, saved: 2100 },
      { month: "Nov", usage: 11800, saved: 2400 },
      { month: "Dec", usage: 10900, saved: 2800 },
      { month: "Jan", usage: 11200, saved: 2600 },
      { month: "Feb", usage: 10500, saved: 3100 },
      { month: "Mar", usage: 11000, saved: 2900 },
    ]));
  }, []);

  useEffect(() => {
    api.analytics.pumpVibrationHistory(4).then((r) => {
      if (r.data?.length) {
        setPumpData(r.data.map((d) => ({ date: d.date ?? "", value: Math.min(100, (d.value ?? 2.2) * 40) })));
      }
    });
    api.analytics.tankLevelHistory(4).then((r) => {
      if (r.data?.length) {
        setTankData(r.data.map((d) => ({ date: d.date ?? "", value: d.value ?? 75 })));
      }
    });
  }, []);

  const monthlyWaterData = waterData.length ? waterData : [
    { month: "Oct", usage: 12500, saved: 2100 },
    { month: "Nov", usage: 11800, saved: 2400 },
    { month: "Dec", usage: 10900, saved: 2800 },
    { month: "Jan", usage: 11200, saved: 2600 },
    { month: "Feb", usage: 10500, saved: 3100 },
    { month: "Mar", usage: 11000, saved: 2900 },
  ];

  const cropYieldData = [
    { season: "Fall 2024", wheat: 7.8, rice: 6.5, vegetables: 4.2 },
    { season: "Winter 2024", wheat: 8.2, rice: 6.8, vegetables: 4.4 },
    { season: "Spring 2025", wheat: 8.5, rice: 7.0, vegetables: 4.5 },
    { season: "Summer 2025", wheat: 8.8, rice: 7.2, vegetables: 4.6 },
    { season: "Fall 2025", wheat: 8.9, rice: 7.3, vegetables: 4.7 },
    { season: "Current", wheat: 9.2, rice: 7.5, vegetables: 4.8 },
  ];

  const systemHealthData = pumpData.length && tankData.length
    ? pumpData.map((p, i) => ({
        week: `Week ${i + 1}`,
        pump: Math.round(p.value),
        tank: Math.round(tankData[i]?.value ?? tankLevel),
        irrigation: Math.round((p.value + (tankData[i]?.value ?? tankLevel)) / 2),
      }))
    : [
        { week: "Week 1", pump: pumpHealth - 2, tank: tankLevel, irrigation: 94 },
        { week: "Week 2", pump: pumpHealth - 1, tank: tankLevel + 1, irrigation: 95 },
        { week: "Week 3", pump: pumpHealth, tank: tankLevel - 1, irrigation: 96 },
        { week: "Week 4", pump: pumpHealth, tank: tankLevel, irrigation: 95 },
      ];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2933]">Historical Data & Analytics</h1>
          <p className="text-sm text-[#6B7280] mt-1">Track performance trends and analyze historical patterns</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Filter className="w-4 h-4 text-[#6B7280]" />
            <span className="text-sm font-medium text-[#1F2933]">Filter</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white rounded-lg hover:shadow-md transition-shadow">
            <Download className="w-4 h-4" />
            <span className="text-sm font-medium">Export Data</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#4DA8DA] to-[#2563EB] flex items-center justify-center">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm text-[#6B7280]">Total Days Active</p>
          </div>
          <p className="text-3xl font-bold text-[#1F2933]">180</p>
          <p className="text-sm text-[#22C55E] mt-1">Since Oct 2025</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#22C55E] to-[#16A34A] flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm text-[#6B7280]">Water Saved</p>
          </div>
          <p className="text-3xl font-bold text-[#1F2933]">16,900 L</p>
          <p className="text-sm text-[#22C55E] mt-1">+18% vs manual</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm text-[#6B7280]">Avg Crop Yield</p>
          </div>
          <p className="text-3xl font-bold text-[#1F2933]">8.5 t/ha</p>
          <p className="text-sm text-[#22C55E] mt-1">+12% vs baseline</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm text-[#6B7280]">Pump Health (Live)</p>
          </div>
          <p className="text-3xl font-bold text-[#1F2933]">{Math.round(pumpHealth)}%</p>
          <p className="text-sm text-[#22C55E] mt-1">From sensor</p>
        </div>
      </div>

      {/* Water Usage & Savings */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Monthly Water Usage & Savings (6 Months)</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyWaterData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Liters', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Legend />
              <Bar dataKey="usage" fill="#4DA8DA" radius={[8, 8, 0, 0]} name="Water Usage" />
              <Bar dataKey="saved" fill="#22C55E" radius={[8, 8, 0, 0]} name="Water Saved" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Crop Yield Trends */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Crop Yield Trends (6 Seasons)</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cropYieldData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="season" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Yield (tons/ha)', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Legend />
              <Line type="monotone" dataKey="wheat" stroke="#F59E0B" strokeWidth={3} dot={{ fill: '#F59E0B', r: 5 }} name="Wheat" />
              <Line type="monotone" dataKey="rice" stroke="#4DA8DA" strokeWidth={3} dot={{ fill: '#4DA8DA', r: 5 }} name="Rice" />
              <Line type="monotone" dataKey="vegetables" stroke="#22C55E" strokeWidth={3} dot={{ fill: '#22C55E', r: 5 }} name="Vegetables" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* System Health History */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">System Health History (Last 4 Weeks)</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={systemHealthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="week" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Health Score %', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Legend />
              <Area type="monotone" dataKey="pump" stackId="1" stroke="#1B7F5C" fill="#1B7F5C" fillOpacity={0.6} name="Pump Health" />
              <Area type="monotone" dataKey="tank" stackId="2" stroke="#4DA8DA" fill="#4DA8DA" fillOpacity={0.6} name="Tank Health" />
              <Area type="monotone" dataKey="irrigation" stackId="3" stroke="#22C55E" fill="#22C55E" fillOpacity={0.6} name="Irrigation Health" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Performance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] rounded-2xl p-6 text-white">
          <h3 className="text-lg font-semibold mb-4">6-Month Performance Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center pb-3 border-b border-white/20">
              <span className="text-sm opacity-90">Total Water Savings</span>
              <span className="text-xl font-bold">16,900 L</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-white/20">
              <span className="text-sm opacity-90">Average Crop Health</span>
              <span className="text-xl font-bold">92%</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-white/20">
              <span className="text-sm opacity-90">Energy Cost Reduction</span>
              <span className="text-xl font-bold">$280</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm opacity-90">Disease Prevention Rate</span>
              <span className="text-xl font-bold">94%</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Key Achievements</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-[#ECFDF5] rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-[#22C55E] flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F2933]">Water Efficiency Improved</p>
                <p className="text-sm text-[#6B7280]">From 72% to 89% in 6 months</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-[#E0F2FE] rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-[#4DA8DA] flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F2933]">Yield Increase</p>
                <p className="text-sm text-[#6B7280]">Average yield up by 15.8% vs last year</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-[#FEF3C7] rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-[#F59E0B] flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F2933]">Zero Critical Failures</p>
                <p className="text-sm text-[#6B7280]">100% uptime with preventive maintenance</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
