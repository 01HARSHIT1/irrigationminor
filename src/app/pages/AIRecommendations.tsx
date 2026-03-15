import { Brain, Droplets, Zap, TrendingDown, Sprout, Calendar, Cloud } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "../../services/api";
import { useLiveData } from "../../contexts/LiveDataContext";

const recommendations = [
  {
    id: 1,
    title: "Optimize Irrigation Schedule",
    category: "Water Management",
    priority: "High",
    impact: "Save 450L daily",
    description: "Shift Zone A irrigation to early morning (5-7 AM) to reduce evaporation losses.",
    factors: ["Soil moisture: 42%", "Weather: Sunny 28°C", "Crop stage: Flowering"],
    confidence: 92,
    icon: Droplets,
    color: "from-[#4DA8DA] to-[#2563EB]"
  },
  {
    id: 2,
    title: "Adjust Fertilizer Application",
    category: "Crop Nutrition",
    priority: "Medium",
    impact: "+12% yield potential",
    description: "Increase nitrogen application for wheat by 15% based on leaf color analysis.",
    factors: ["Crop health: 92%", "Growth stage: Critical", "Soil nutrients: Low N"],
    confidence: 88,
    icon: Sprout,
    color: "from-[#38B48B] to-[#1B7F5C]"
  },
  {
    id: 3,
    title: "Preventive Disease Treatment",
    category: "Crop Protection",
    priority: "High",
    impact: "Prevent 20% yield loss",
    description: "Apply organic fungicide to Zone C within 48 hours to prevent rust spread.",
    factors: ["Disease detected: Rust (early)", "Weather: Humid", "Risk level: Moderate"],
    confidence: 87,
    icon: Brain,
    color: "from-[#F59E0B] to-[#D97706]"
  },
  {
    id: 4,
    title: "Energy Cost Optimization",
    category: "Resource Efficiency",
    priority: "Low",
    impact: "Save $45/month",
    description: "Schedule pump operations during off-peak electricity hours (10 PM - 6 AM).",
    factors: ["Current cost: $280/month", "Peak hours: High rate", "Tank capacity: Sufficient"],
    confidence: 95,
    icon: Zap,
    color: "from-[#8B5CF6] to-[#6366F1]"
  },
];

const insights = [
  {
    metric: "Water Efficiency",
    current: "82%",
    potential: "95%",
    improvement: "+13%"
  },
  {
    metric: "Crop Yield",
    current: "8.2 tons/ha",
    potential: "9.5 tons/ha",
    improvement: "+15.9%"
  },
  {
    metric: "Cost Savings",
    current: "$840/month",
    potential: "$1,120/month",
    improvement: "+33%"
  },
];

export default function AIRecommendations() {
  const { metrics } = useLiveData();
  const [crops, setCrops] = useState<string[]>([]);
  const [irrigationForm, setIrrigationForm] = useState({
    crop: "Wheat",
    soil_moisture: 42,
    temperature: 28,
    humidity: 65,
    tank_level: 75,
  });
  const [irrigationResult, setIrrigationResult] = useState<{
    recommended_liters: number;
    next_irrigation_time: string;
    etc: number;
    kc: number;
    et0: number;
  } | null>(null);
  const [loadingRec, setLoadingRec] = useState(false);

  useEffect(() => {
    api.irrigation.crops().then((r) => setCrops(r.crops)).catch(() => setCrops(["Rice", "Wheat", "Corn", "Tomato", "Potato"]));
  }, []);

  useEffect(() => {
    if (metrics) {
      setIrrigationForm((f) => ({
        ...f,
        soil_moisture: metrics.soilMoisture ?? f.soil_moisture,
        temperature: metrics.temperature ?? f.temperature,
        humidity: metrics.humidity ?? f.humidity,
        tank_level: metrics.tankLevel ?? f.tank_level,
      }));
    }
  }, [metrics?.soilMoisture, metrics?.temperature, metrics?.humidity, metrics?.tankLevel]);

  const handleIrrigationRecommend = async () => {
    setLoadingRec(true);
    try {
      const res = await api.irrigation.recommend(irrigationForm);
      setIrrigationResult(res);
    } catch {
      setIrrigationResult(null);
    } finally {
      setLoadingRec(false);
    }
  };

  const getPriorityStyle = (priority: string) => {
    switch(priority.toLowerCase()) {
      case 'high':
        return 'bg-[#EF4444] text-white';
      case 'medium':
        return 'bg-[#F59E0B] text-white';
      default:
        return 'bg-[#6B7280] text-white';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">AI-Powered Recommendations</h1>
        <p className="text-sm text-[#6B7280] mt-1">Data-driven insights to optimize your farm operations</p>
      </div>

      {/* Irrigation Recommendation (ETc = Kc × ET0) */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Irrigation Recommendation Calculator</h3>
        <p className="text-sm text-[#6B7280] mb-4">ETc = Kc × ET0 — Select crop and enter sensor values</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Crop</label>
            <select
              value={irrigationForm.crop}
              onChange={(e) => setIrrigationForm((f) => ({ ...f, crop: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-[#1F2933]"
            >
              {(crops.length ? crops : ["Rice", "Wheat", "Corn", "Tomato", "Potato"]).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Soil Moisture (%)</label>
            <input
              type="number"
              value={irrigationForm.soil_moisture}
              onChange={(e) => setIrrigationForm((f) => ({ ...f, soil_moisture: +e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Temperature (°C)</label>
            <input
              type="number"
              value={irrigationForm.temperature}
              onChange={(e) => setIrrigationForm((f) => ({ ...f, temperature: +e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Humidity (%)</label>
            <input
              type="number"
              value={irrigationForm.humidity}
              onChange={(e) => setIrrigationForm((f) => ({ ...f, humidity: +e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1F2933] mb-1">Tank Level (%)</label>
            <input
              type="number"
              value={irrigationForm.tank_level}
              onChange={(e) => setIrrigationForm((f) => ({ ...f, tank_level: +e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg"
            />
          </div>
        </div>
        <button
          onClick={handleIrrigationRecommend}
          disabled={loadingRec}
          className="px-4 py-2 bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white rounded-lg font-medium hover:shadow-md disabled:opacity-70"
        >
          {loadingRec ? "Calculating..." : "Get Recommendation"}
        </button>
        {irrigationResult && (
          <div className="mt-4 p-4 bg-[#ECFDF5] rounded-xl">
            <p className="text-lg font-bold text-[#1F2933]">Recommended: {irrigationResult.recommended_liters} liters</p>
            <p className="text-sm text-[#6B7280]">Next irrigation: {irrigationResult.next_irrigation_time}</p>
            <p className="text-xs text-[#6B7280] mt-1">ETc={irrigationResult.etc} | Kc={irrigationResult.kc} | ET0={irrigationResult.et0}</p>
          </div>
        )}
      </div>

      {/* Insights Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {insights.map((insight, idx) => (
          <div key={idx} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-[#6B7280] mb-3">{insight.metric}</p>
            <div className="flex items-baseline gap-2 mb-2">
              <p className="text-2xl font-bold text-[#1F2933]">{insight.current}</p>
              <p className="text-sm text-[#6B7280]">→ {insight.potential}</p>
            </div>
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-[#22C55E]" />
              <p className="text-sm font-semibold text-[#22C55E]">{insight.improvement} improvement</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recommendations */}
      <div className="space-y-4">
        {recommendations.map((rec) => {
          const Icon = rec.icon;
          
          return (
            <div key={rec.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${rec.color} flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-lg font-semibold text-[#1F2933]">{rec.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(rec.priority)}`}>
                          {rec.priority}
                        </span>
                      </div>
                      <p className="text-sm text-[#6B7280]">{rec.category}</p>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm text-[#6B7280] mb-1">AI Confidence</p>
                      <p className="text-xl font-bold text-[#1F2933]">{rec.confidence}%</p>
                    </div>
                  </div>

                  <p className="text-base text-[#1F2933] mb-3">{rec.description}</p>

                  <div className="flex items-center gap-2 mb-3">
                    <div className="px-3 py-1 bg-[#ECFDF5] rounded-lg">
                      <p className="text-sm font-semibold text-[#22C55E]">{rec.impact}</p>
                    </div>
                  </div>

                  <div className="bg-[#F5F7FA] rounded-xl p-4">
                    <p className="text-xs font-semibold text-[#6B7280] mb-2">Based on:</p>
                    <div className="flex flex-wrap gap-2">
                      {rec.factors.map((factor, idx) => (
                        <span key={idx} className="text-xs bg-white px-3 py-1 rounded-full text-[#1F2933]">
                          {factor}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button className="px-4 py-2 bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white rounded-lg font-medium hover:shadow-md transition-shadow">
                      Apply Recommendation
                    </button>
                    <button className="px-4 py-2 bg-gray-100 text-[#1F2933] rounded-lg font-medium hover:bg-gray-200 transition-colors">
                      Learn More
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Learning Status */}
      <div className="bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">AI Learning System</h3>
            <p className="text-sm opacity-90">
              Continuously learning from your farm data to provide better recommendations
            </p>
          </div>
          <div className="w-14 h-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Brain className="w-7 h-7" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          <div>
            <p className="text-sm opacity-90 mb-1">Data Points</p>
            <p className="text-2xl font-bold">12,450</p>
          </div>
          <div>
            <p className="text-sm opacity-90 mb-1">Learning Accuracy</p>
            <p className="text-2xl font-bold">94.8%</p>
          </div>
          <div>
            <p className="text-sm opacity-90 mb-1">Recommendations</p>
            <p className="text-2xl font-bold">248</p>
          </div>
          <div>
            <p className="text-sm opacity-90 mb-1">Success Rate</p>
            <p className="text-2xl font-bold">91%</p>
          </div>
        </div>
      </div>

      {/* Weather Integration */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <Cloud className="w-6 h-6 text-[#4DA8DA]" />
          <h3 className="text-lg font-semibold text-[#1F2933]">7-Day Weather Forecast Integration</h3>
        </div>
        <div className="grid grid-cols-7 gap-3">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
            <div key={idx} className="bg-[#F5F7FA] rounded-xl p-3 text-center">
              <p className="text-xs text-[#6B7280] mb-2">{day}</p>
              <Cloud className="w-6 h-6 text-[#4DA8DA] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#1F2933]">{28 - idx}°C</p>
              <p className="text-xs text-[#6B7280] mt-1">{idx < 3 ? 'Sunny' : 'Cloudy'}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-[#6B7280] mt-4">
          AI automatically adjusts irrigation recommendations based on upcoming weather conditions
        </p>
      </div>
    </div>
  );
}
