import { Sprout, Camera, CheckCircle2, AlertCircle } from "lucide-react";

export function CropMonitoring() {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-lg font-semibold text-[#1F2933] mb-6">Crop Health Monitoring</h3>
      
      <div className="grid grid-cols-2 gap-4">
        {/* Crop Info */}
        <div className="bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Sprout className="w-6 h-6 text-[#22C55E]" />
            <p className="text-sm text-[#6B7280]">Current Crop</p>
          </div>
          <p className="text-2xl font-bold text-[#1F2933] mb-1">Wheat</p>
          <p className="text-sm text-[#6B7280]">Growth Stage: Flowering</p>
        </div>

        {/* Health Score */}
        <div className="bg-gradient-to-br from-[#FEF3C7] to-[#FDE68A] rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-6 h-6 text-[#22C55E]" />
            <p className="text-sm text-[#6B7280]">Health Score</p>
          </div>
          <p className="text-2xl font-bold text-[#1F2933] mb-1">92%</p>
          <p className="text-sm text-[#22C55E]">Healthy Growth</p>
        </div>

        {/* Camera Preview */}
        <div className="col-span-2 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl p-4 aspect-video relative overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center">
            <Camera className="w-16 h-16 text-gray-400" />
          </div>
          <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1">
            <p className="text-xs font-medium text-[#1F2933]">Field Camera - Zone A</p>
          </div>
          <div className="absolute top-4 right-4 flex items-center gap-2 bg-[#22C55E] rounded-lg px-3 py-1">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            <p className="text-xs font-medium text-white">Live</p>
          </div>
        </div>

        {/* AI Detection Status */}
        <div className="col-span-2 space-y-2">
          <div className="flex items-center justify-between p-3 bg-[#ECFDF5] rounded-lg">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Healthy Crops Detected</p>
                <p className="text-xs text-[#6B7280]">No immediate action required</p>
              </div>
            </div>
            <span className="text-sm font-semibold text-[#22C55E]">98%</span>
          </div>

          <div className="flex items-center justify-between p-3 bg-[#FEF3C7] rounded-lg">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-[#F59E0B]" />
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Possible Disease - Rust</p>
                <p className="text-xs text-[#6B7280]">Early stage detected in Zone C</p>
              </div>
            </div>
            <span className="text-sm font-semibold text-[#F59E0B]">2%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
