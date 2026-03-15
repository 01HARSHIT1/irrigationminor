import { motion } from "motion/react";
import { Droplet, ArrowDown, ArrowUp, Calendar } from "lucide-react";

interface TankVisualizationProps {
  tankLevel?: number;
  flowRate?: number;
}

export function TankVisualization({ tankLevel = 75, flowRate = 32 }: TankVisualizationProps) {
  const waterLevel = Math.max(0, Math.min(100, tankLevel ?? 75));
  const tankCapacity = 20000;
  const currentLiters = Math.round((waterLevel / 100) * tankCapacity);
  const inflow = flowRate ?? 32;
  const outflow = Math.round(inflow * 0.88);

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-lg font-semibold text-[#1F2933] mb-6">Tank Water Monitoring</h3>
      
      <div className="flex items-center justify-between gap-8">
        {/* Tank Visual */}
        <div className="flex-shrink-0">
          <div className="relative w-32 h-64 rounded-3xl bg-gradient-to-b from-gray-200 to-gray-300 border-4 border-gray-400 overflow-hidden">
            {/* Water Level */}
            <motion.div
              className="absolute bottom-0 left-0 right-0 bg-gradient-to-b from-[#4DA8DA] to-[#2563EB]"
              initial={{ height: "0%" }}
              animate={{ height: `${waterLevel}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
            >
              {/* Water Surface Animation */}
              <motion.div
                className="absolute top-0 left-0 right-0 h-2 bg-white/30"
                animate={{ y: [-2, 2, -2] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
            </motion.div>
            
            {/* Level Markers */}
            <div className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none">
              {[25, 50, 75].map((level) => (
                <div
                  key={level}
                  className="absolute left-0 right-0 border-t-2 border-dashed border-gray-500/30"
                  style={{ bottom: `${level}%` }}
                >
                  <span className="absolute -left-8 -top-2 text-xs text-[#6B7280]">{level}%</span>
                </div>
              ))}
            </div>

            {/* Current Level Indicator */}
            <div 
              className="absolute left-0 right-0 flex items-center justify-center"
              style={{ bottom: `${waterLevel}%` }}
            >
              <div className="absolute -right-16 bg-[#4DA8DA] text-white px-3 py-1 rounded-lg text-sm font-semibold">
                {waterLevel}%
              </div>
            </div>
          </div>
        </div>

        {/* Tank Info */}
        <div className="flex-1 space-y-4">
          {/* Current Level */}
          <div className="bg-gradient-to-br from-[#E0F2FE] to-[#BAE6FD] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Droplet className="w-5 h-5 text-[#4DA8DA]" />
              <p className="text-sm text-[#6B7280]">Current Water Level</p>
            </div>
            <p className="text-3xl font-bold text-[#1F2933]">{currentLiters.toLocaleString()} L</p>
            <p className="text-sm text-[#6B7280] mt-1">Tank Capacity: {tankCapacity.toLocaleString()} L</p>
          </div>

          {/* Flow Indicators */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#ECFDF5] rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <ArrowUp className="w-4 h-4 text-[#22C55E]" />
                <p className="text-xs text-[#6B7280]">Inflow</p>
              </div>
              <p className="text-lg font-bold text-[#1F2933]">{Math.round(inflow)} L/min</p>
              <p className="text-xs text-[#6B7280]">From Borewell</p>
            </div>

            <div className="bg-[#FEF3C7] rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <ArrowDown className="w-4 h-4 text-[#F59E0B]" />
                <p className="text-xs text-[#6B7280]">Outflow</p>
              </div>
              <p className="text-lg font-bold text-[#1F2933]">{outflow} L/min</p>
              <p className="text-xs text-[#6B7280]">To Irrigation</p>
            </div>
          </div>

          {/* Estimated Backup */}
          <div className="bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] rounded-xl p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5" />
              <p className="text-sm opacity-90">Estimated Irrigation Backup</p>
            </div>
            <p className="text-3xl font-bold">18 Days</p>
            <p className="text-sm opacity-90 mt-1">Based on current usage patterns</p>
          </div>
        </div>
      </div>
    </div>
  );
}
