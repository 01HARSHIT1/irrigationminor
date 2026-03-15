import { motion } from "motion/react";
import { Activity, Droplets, Gauge, Radio } from "lucide-react";

import { Link } from "react-router";

interface DigitalTwinVisualizationProps {
  tankLevel?: number;
  flowRate?: number;
  pumpStatus?: string;
}

export function DigitalTwinVisualization({ tankLevel = 75, flowRate = 32, pumpStatus = "normal" }: DigitalTwinVisualizationProps) {
  const tankPct = Math.max(0, Math.min(100, tankLevel));
  const isActive = pumpStatus === "normal" || pumpStatus === "healthy";
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-[#1F2933]">System Digital Twin</h3>
        <Link
          to="/babylon"
          className="px-4 py-2 bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white rounded-xl font-medium hover:shadow-md transition-shadow text-sm"
        >
          Open 3D Digital Twin
        </Link>
      </div>
      
      <div className="relative h-96 bg-gradient-to-b from-[#F0F9FF] to-[#F5F7FA] rounded-xl p-8">
        {/* Borewell Pump */}
        <div className="absolute top-8 left-8">
          <div className="relative">
            <div className={`w-20 h-20 rounded-xl flex items-center justify-center shadow-lg ${
              isActive ? "bg-gradient-to-br from-[#1B7F5C] to-[#38B48B]" : "bg-gradient-to-br from-[#F59E0B] to-[#D97706]"
            }`}>
              <Radio className="w-10 h-10 text-white" />
            </div>
            {isActive && (
              <motion.div
                className="absolute -top-1 -right-1 w-4 h-4 bg-[#22C55E] rounded-full"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
            )}
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <p className="text-xs font-medium text-[#1F2933]">Borewell Pump</p>
              <p className={`text-xs ${isActive ? "text-[#22C55E]" : "text-[#F59E0B]"}`}>{isActive ? "Running" : pumpStatus}</p>
            </div>
          </div>
        </div>

        {/* Water Flow Animation - Borewell to Tank */}
        <motion.div
          className="absolute top-16 left-28 w-24 h-0.5 bg-gradient-to-r from-[#4DA8DA] to-transparent"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          <motion.div
            className="absolute top-0 left-0 w-2 h-2 bg-[#4DA8DA] rounded-full"
            animate={{ x: [0, 96, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          />
        </motion.div>

        {/* Water Storage Tank */}
        <div className="absolute top-4 left-56">
          <div className="relative">
            <div className="w-24 h-32 rounded-2xl bg-gradient-to-b from-gray-300 to-gray-400 flex flex-col justify-end overflow-hidden border-4 border-gray-500">
              <motion.div
                className="w-full bg-gradient-to-b from-[#4DA8DA] to-[#2563EB]"
                initial={false}
                animate={{ height: `${tankPct}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-white px-2 py-1 rounded-lg shadow-sm">
              <p className="text-xs font-medium text-[#1F2933]">{Math.round(tankPct)}%</p>
            </div>
            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <p className="text-xs font-medium text-[#1F2933]">Storage Tank</p>
              <p className="text-xs text-[#4DA8DA]">15,000 L</p>
            </div>
          </div>
        </div>

        {/* Water Flow Animation - Tank to Distribution */}
        <motion.div
          className="absolute top-24 left-80 w-32 h-0.5 bg-gradient-to-r from-[#4DA8DA] to-transparent rotate-12"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ repeat: Infinity, duration: 1.5, delay: 0.5 }}
        >
          <motion.div
            className="absolute top-0 left-0 w-2 h-2 bg-[#4DA8DA] rounded-full"
            animate={{ x: [0, 128, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear", delay: 0.5 }}
          />
        </motion.div>

        {/* Distribution Pump */}
        <div className="absolute top-32 right-48">
          <div className="relative">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#38B48B] to-[#1B7F5C] flex items-center justify-center shadow-lg">
              <Activity className="w-8 h-8 text-white" />
            </div>
            <motion.div
              className="absolute -top-1 -right-1 w-4 h-4 bg-[#22C55E] rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 2, delay: 0.5 }}
            />
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <p className="text-xs font-medium text-[#1F2933]">Dist. Pump</p>
              <p className="text-xs text-[#22C55E]">Active</p>
            </div>
          </div>
        </div>

        {/* Irrigation Field */}
        <div className="absolute bottom-8 right-8">
          <div className="relative">
            <div className="w-32 h-24 rounded-xl bg-gradient-to-br from-[#84CC16] to-[#65A30D] flex items-center justify-center shadow-lg relative overflow-hidden">
              <Droplets className="w-12 h-12 text-white/80" />
              <motion.div
                className="absolute inset-0 bg-[#4DA8DA]/20"
                animate={{ opacity: [0, 0.5, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
            </div>
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <p className="text-xs font-medium text-[#1F2933]">Irrigation Field</p>
              <p className="text-xs text-[#22C55E]">Watering</p>
            </div>
          </div>
        </div>

        {/* Flow Rate Indicator */}
        <div className="absolute bottom-4 left-4 bg-white rounded-lg px-4 py-2 shadow-md">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-[#4DA8DA]" />
            <div>
              <p className="text-xs text-[#6B7280]">Flow Rate</p>
              <p className="text-sm font-semibold text-[#1F2933]">{Math.round(flowRate)} L/min</p>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="absolute top-4 right-4 bg-white rounded-lg px-4 py-2 shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#22C55E] rounded-full animate-pulse" />
            <p className="text-sm font-medium text-[#1F2933]">System Active</p>
          </div>
        </div>
      </div>
    </div>
  );
}
