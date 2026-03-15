import { Bug, Camera, AlertCircle, CheckCircle2, Eye, Upload } from "lucide-react";
import { useState, useRef } from "react";
import { api } from "../../services/api";
import type { DiseaseResult } from "../../services/api";
import { useLiveData } from "../../contexts/LiveDataContext";

const detections = [
  {
    id: 1,
    crop: "Wheat",
    zone: "Zone C",
    disease: "Rust (Early Stage)",
    severity: "Low",
    confidence: 87,
    detected: "2 days ago",
    status: "monitoring",
    recommendation: "Apply fungicide treatment within 3 days. Monitor closely for spread."
  },
  {
    id: 2,
    crop: "Rice",
    zone: "Zone B",
    disease: "No disease detected",
    severity: "None",
    confidence: 95,
    detected: "1 hour ago",
    status: "healthy",
    recommendation: "Continue regular monitoring and maintain current irrigation schedule."
  },
  {
    id: 3,
    crop: "Vegetables",
    zone: "Zone C",
    disease: "Powdery Mildew (Trace)",
    severity: "Very Low",
    confidence: 72,
    detected: "5 hours ago",
    status: "watch",
    recommendation: "Increase air circulation. Consider preventive organic treatment."
  },
];

export default function DiseaseDetection() {
  const { metrics } = useLiveData();
  const [uploadResult, setUploadResult] = useState<DiseaseResult | null>(null);
  const alerts = metrics?.alerts ?? 2;
  const pumpHealth = metrics?.pumpHealth ?? 94;
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadResult(null);
    setPreview(URL.createObjectURL(file));
    try {
      const result = await api.crop.disease(file);
      setUploadResult(result);
    } catch {
      setUploadResult({
        disease: "Upload failed - using mock",
        confidence: 0,
        treatment: "Check backend connection.",
        severity: "Unknown",
      });
    } finally {
      setUploading(false);
    }
  };

  const getSeverityStyle = (severity: string) => {
    switch(severity.toLowerCase()) {
      case 'none':
        return { bg: 'bg-[#ECFDF5]', text: 'text-[#22C55E]', badge: 'bg-[#22C55E]' };
      case 'very low':
      case 'low':
        return { bg: 'bg-[#FEF3C7]', text: 'text-[#F59E0B]', badge: 'bg-[#F59E0B]' };
      case 'medium':
        return { bg: 'bg-[#FED7AA]', text: 'text-[#EA580C]', badge: 'bg-[#EA580C]' };
      default:
        return { bg: 'bg-[#FEE2E2]', text: 'text-[#EF4444]', badge: 'bg-[#EF4444]' };
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">AI Disease Detection</h1>
        <p className="text-sm text-[#6B7280] mt-1">Real-time crop disease monitoring powered by computer vision</p>
      </div>

      {/* Image Upload */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Upload Crop Image for Disease Detection</h3>
        <div className="flex flex-col md:flex-row gap-6">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 min-h-[200px] border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-[#1B7F5C] hover:bg-[#F5F7FA] transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
              disabled={uploading}
            />
            {preview ? (
              <img src={preview} alt="Preview" className="max-h-48 rounded-lg object-contain" />
            ) : (
              <>
                <Upload className="w-12 h-12 text-[#6B7280] mb-2" />
                <p className="text-sm text-[#6B7280]">Click to upload plant image</p>
              </>
            )}
          </div>
          {uploadResult && (
            <div className="flex-1 bg-[#F5F7FA] rounded-xl p-4">
              <p className="text-sm font-semibold text-[#1F2933] mb-2">Prediction Result</p>
              <p className="text-base font-medium text-[#1F2933]">{uploadResult.disease}</p>
              <p className="text-sm text-[#6B7280] mt-1">Confidence: {Math.round(uploadResult.confidence * 100)}%</p>
              <p className="text-sm text-[#6B7280] mt-2">Severity: {uploadResult.severity}</p>
              <p className="text-sm text-[#1F2933] mt-3 font-medium">Recommended treatment:</p>
              <p className="text-sm text-[#6B7280]">{uploadResult.treatment}</p>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#22C55E] to-[#16A34A] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Healthy Crops</p>
              <p className="text-xl font-bold text-[#1F2933]">97.5%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
              <Bug className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Active Alerts</p>
              <p className="text-xl font-bold text-[#1F2933]">{alerts}</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">From system</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#4DA8DA] to-[#2563EB] flex items-center justify-center">
              <Camera className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Scans Today</p>
              <p className="text-xl font-bold text-[#1F2933]">156</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-[#6B7280]">Pump Health</p>
              <p className="text-xl font-bold text-[#1F2933]">{Math.round(pumpHealth)}%</p>
            </div>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">Live</p>
        </div>
      </div>

      {/* Detection Results */}
      <div className="space-y-4">
        {detections.map((detection) => {
          const style = getSeverityStyle(detection.severity);
          
          return (
            <div key={detection.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4">
                  <div className={`w-16 h-16 rounded-xl ${style.bg} flex items-center justify-center flex-shrink-0`}>
                    {detection.status === 'healthy' ? (
                      <CheckCircle2 className={`w-8 h-8 ${style.text}`} />
                    ) : (
                      <Bug className={`w-8 h-8 ${style.text}`} />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-[#1F2933]">{detection.crop} - {detection.zone}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${style.badge}`}>
                        {detection.severity}
                      </span>
                    </div>
                    <p className="text-base text-[#1F2933] font-medium mb-1">{detection.disease}</p>
                    <p className="text-sm text-[#6B7280]">Detected: {detection.detected}</p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="text-sm text-[#6B7280] mb-1">AI Confidence</p>
                  <p className="text-2xl font-bold text-[#1F2933]">{detection.confidence}%</p>
                </div>
              </div>

              <div className="bg-[#F5F7FA] rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#4DA8DA] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#1F2933] mb-1">Recommendation</p>
                    <p className="text-sm text-[#6B7280]">{detection.recommendation}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Model Info */}
      <div className="bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-2">AI Detection Model</h3>
            <p className="text-sm opacity-90 mb-4">
              Powered by advanced deep learning trained on 50,000+ crop disease images
            </p>
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-sm opacity-90 mb-1">Diseases Detected</p>
                <p className="text-2xl font-bold">24 Types</p>
              </div>
              <div>
                <p className="text-sm opacity-90 mb-1">Accuracy Rate</p>
                <p className="text-2xl font-bold">94.2%</p>
              </div>
              <div>
                <p className="text-sm opacity-90 mb-1">Last Updated</p>
                <p className="text-2xl font-bold">Mar 2026</p>
              </div>
            </div>
          </div>
          <div className="w-16 h-16 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Eye className="w-8 h-8" />
          </div>
        </div>
      </div>
    </div>
  );
}
