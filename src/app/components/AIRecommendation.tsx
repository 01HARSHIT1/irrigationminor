import { Brain, Droplets, Cloud, Sprout, TrendingDown } from "lucide-react";

export function AIRecommendation() {
  return (
    <div className="bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] rounded-2xl p-6 shadow-lg text-white">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
          <Brain className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">AI Irrigation Recommendation</h3>
          <p className="text-sm opacity-90">Powered by Machine Learning</p>
        </div>
      </div>

      {/* Main Recommendation */}
      <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 mb-4">
        <p className="text-lg mb-3">
          Based on soil moisture, weather forecast, and crop type (Wheat), recommended irrigation for today is:
        </p>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold">32 L</span>
          <span className="text-lg opacity-90">per zone</span>
        </div>
      </div>

      {/* Factors */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Droplets className="w-4 h-4" />
            <p className="text-xs opacity-90">Soil Moisture</p>
          </div>
          <p className="text-lg font-semibold">42%</p>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Cloud className="w-4 h-4" />
            <p className="text-xs opacity-90">Weather</p>
          </div>
          <p className="text-lg font-semibold">Sunny 28°C</p>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Sprout className="w-4 h-4" />
            <p className="text-xs opacity-90">Crop Stage</p>
          </div>
          <p className="text-lg font-semibold">Flowering</p>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4" />
            <p className="text-xs opacity-90">Water Saved</p>
          </div>
          <p className="text-lg font-semibold">18% vs Manual</p>
        </div>
      </div>

      {/* Action Button */}
      <button className="w-full mt-4 bg-white text-[#1B7F5C] font-semibold py-3 rounded-xl hover:bg-gray-100 transition-colors">
        Apply Recommendation
      </button>
    </div>
  );
}
