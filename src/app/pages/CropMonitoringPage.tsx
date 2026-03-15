import { Sprout, Camera, Thermometer, Droplets, Sun, Wind, Upload } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useState, useRef, useMemo } from "react";
import { api } from "../../services/api";
import { useLiveData } from "../../contexts/LiveDataContext";

export default function CropMonitoringPage() {
  const { metrics } = useLiveData();
  const soilMoisture = metrics?.soilMoisture ?? 42;
  const temperature = metrics?.temperature ?? 28;
  const humidity = metrics?.humidity ?? 65;

  const crops = useMemo(() => [
    { name: "Wheat", area: "3.5 hectares", health: Math.min(98, 80 + soilMoisture / 2), stage: "Flowering", expectedYield: "8.5 tons", soilMoisture, temperature, humidity },
    { name: "Rice", area: "2.8 hectares", health: Math.min(98, 75 + soilMoisture / 2), stage: "Vegetative", expectedYield: "7.2 tons", soilMoisture: Math.min(75, soilMoisture + 16), temperature: temperature + 2, humidity: humidity + 10 },
    { name: "Vegetables", area: "1.2 hectares", health: Math.min(98, 85 + soilMoisture / 3), stage: "Mature", expectedYield: "4.5 tons", soilMoisture: Math.min(70, soilMoisture + 3), temperature: temperature - 2, humidity: humidity - 5 },
  ], [soilMoisture, temperature, humidity]);

  const healthData = useMemo(() => [
    { week: "Week 1", wheat: crops[0].health - 7, rice: crops[1].health - 8, vegetables: crops[2].health - 8 },
    { week: "Week 2", wheat: crops[0].health - 4, rice: crops[1].health - 5, vegetables: crops[2].health - 5 },
    { week: "Week 3", wheat: crops[0].health - 2, rice: crops[1].health - 2, vegetables: crops[2].health - 2 },
    { week: "Week 4", wheat: crops[0].health, rice: crops[1].health, vegetables: crops[2].health },
  ], [crops]);
  const [cropResult, setCropResult] = useState<{ crop: string; confidence: number } | null>(null);
  const [recognizing, setRecognizing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleRecognize = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRecognizing(true);
    setCropResult(null);
    setPreview(URL.createObjectURL(file));
    try {
      const result = await api.crop.recognize(file);
      setCropResult(result);
    } catch {
      setCropResult({ crop: "Unknown", confidence: 0 });
    } finally {
      setRecognizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">Crop Monitoring</h1>
        <p className="text-sm text-[#6B7280] mt-1">Monitor crop health and environmental conditions</p>
      </div>

      {/* Crop Recognition */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Crop Recognition</h3>
        <p className="text-sm text-[#6B7280] mb-4">Upload a plant image to identify the crop</p>
        <div className="flex flex-col md:flex-row gap-6">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 min-h-[160px] border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-[#1B7F5C] hover:bg-[#F5F7FA] transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleRecognize}
              disabled={recognizing}
            />
            {preview ? (
              <img src={preview} alt="Preview" className="max-h-40 rounded-lg object-contain" />
            ) : (
              <>
                <Upload className="w-10 h-10 text-[#6B7280] mb-2" />
                <p className="text-sm text-[#6B7280]">Click to upload plant image</p>
              </>
            )}
          </div>
          {cropResult && (
            <div className="flex-1 bg-[#ECFDF5] rounded-xl p-4">
              <p className="text-sm font-semibold text-[#1F2933] mb-2">Prediction</p>
              <p className="text-xl font-bold text-[#22C55E]">{cropResult.crop}</p>
              <p className="text-sm text-[#6B7280]">Confidence: {Math.round(cropResult.confidence * 100)}%</p>
            </div>
          )}
        </div>
      </div>

      {/* Crop Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {crops.map((crop, index) => (
          <div key={index} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#38B48B] to-[#1B7F5C] flex items-center justify-center">
                  <Sprout className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#1F2933]">{crop.name}</h3>
                  <p className="text-sm text-[#6B7280]">{crop.area}</p>
                </div>
              </div>
            </div>

            {/* Health Score */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-[#6B7280]">Health Score</p>
                <p className="text-lg font-bold text-[#22C55E]">{crop.health}%</p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-[#22C55E] to-[#16A34A] h-2 rounded-full"
                  style={{ width: `${crop.health}%` }}
                />
              </div>
            </div>

            {/* Growth Info */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <p className="text-sm text-[#6B7280]">Growth Stage</p>
                <p className="text-sm font-semibold text-[#1F2933]">{crop.stage}</p>
              </div>
              <div className="flex justify-between">
                <p className="text-sm text-[#6B7280]">Expected Yield</p>
                <p className="text-sm font-semibold text-[#1F2933]">{crop.expectedYield}</p>
              </div>
            </div>

            {/* Environmental Conditions */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#E0F2FE] rounded-lg p-2">
                <Droplets className="w-4 h-4 text-[#4DA8DA] mb-1" />
                <p className="text-xs text-[#6B7280]">Moisture</p>
                <p className="text-sm font-bold text-[#1F2933]">{crop.soilMoisture}%</p>
              </div>
              <div className="bg-[#FEF3C7] rounded-lg p-2">
                <Thermometer className="w-4 h-4 text-[#F59E0B] mb-1" />
                <p className="text-xs text-[#6B7280]">Temp</p>
                <p className="text-sm font-bold text-[#1F2933]">{crop.temperature}°C</p>
              </div>
              <div className="bg-[#ECFDF5] rounded-lg p-2">
                <Wind className="w-4 h-4 text-[#22C55E] mb-1" />
                <p className="text-xs text-[#6B7280]">Humidity</p>
                <p className="text-sm font-bold text-[#1F2933]">{crop.humidity}%</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Camera Feeds */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Field Camera Feeds</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {["Zone A - Wheat", "Zone B - Rice", "Zone C - Vegetables"].map((zone, idx) => (
            <div key={idx} className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl aspect-video relative overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <Camera className="w-16 h-16 text-gray-400" />
              </div>
              <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1">
                <p className="text-xs font-medium text-[#1F2933]">{zone}</p>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-2 bg-[#22C55E] rounded-lg px-2 py-1">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <p className="text-xs font-medium text-white">Live</p>
              </div>
              <div className="absolute bottom-3 left-3 right-3 bg-black/50 backdrop-blur-sm rounded-lg px-3 py-2">
                <div className="flex items-center justify-between text-white text-xs">
                  <span className="flex items-center gap-1">
                    <Sun className="w-3 h-3" />
                    {temperature}°C
                  </span>
                  <span className="flex items-center gap-1">
                    <Droplets className="w-3 h-3" />
                    {soilMoisture}%
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Health Trend Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Crop Health Trends (4 Weeks)</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={healthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="week" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Health Score', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Legend />
              <Line type="monotone" dataKey="wheat" stroke="#F59E0B" strokeWidth={3} dot={{ fill: '#F59E0B', r: 4 }} />
              <Line type="monotone" dataKey="rice" stroke="#4DA8DA" strokeWidth={3} dot={{ fill: '#4DA8DA', r: 4 }} />
              <Line type="monotone" dataKey="vegetables" stroke="#22C55E" strokeWidth={3} dot={{ fill: '#22C55E', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
