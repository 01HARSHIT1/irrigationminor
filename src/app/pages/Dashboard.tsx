import { MetricCard } from "../components/MetricCard";
import { DigitalTwinVisualization } from "../components/DigitalTwinVisualization";
import { PumpHealthPanel } from "../components/PumpHealthPanel";
import { TankVisualization } from "../components/TankVisualization";
import { CropMonitoring } from "../components/CropMonitoring";
import { AIRecommendation } from "../components/AIRecommendation";
import { AlertsSection } from "../components/AlertsSection";
import { ChartsSection } from "../components/ChartsSection";
import { Droplet, Activity, Sprout, Power, Waves, Bell } from "lucide-react";
import { useLiveData } from "../../contexts/LiveDataContext";

const defaultTankTrend = [
  { value: 70 }, { value: 72 }, { value: 74 }, { value: 73 }, { value: 75 }, { value: 76 }, { value: 75 }
];
const defaultPumpTrend = [
  { value: 92 }, { value: 93 }, { value: 94 }, { value: 95 }, { value: 94 }, { value: 94 }, { value: 94 }
];
const defaultSoilTrend = [
  { value: 38 }, { value: 40 }, { value: 42 }, { value: 43 }, { value: 42 }, { value: 42 }, { value: 42 }
];
const defaultWaterTrend = [
  { value: 420 }, { value: 410 }, { value: 400 }, { value: 390 }, { value: 380 }, { value: 390 }, { value: 400 }
];

export default function Dashboard() {
  const { metrics } = useLiveData();

  const tankLevel = metrics?.tankLevel ?? 75;
  const pumpHealth = Math.round(metrics?.pumpHealth ?? 94);
  const pumpStatus = metrics?.pumpStatus ?? "normal";
  const soilMoisture = metrics?.soilMoisture ?? 42;
  const flowRate = metrics?.flowRate ?? 32;
  const waterUsage = metrics?.dailyWaterUsage ?? 400;
  const irrigationStatus = metrics?.irrigationStatus ?? "ON";
  const alerts = metrics?.alerts ?? 3;

  const tankTrendData = defaultTankTrend.map((d, i) => ({ value: tankLevel + (i - 3) * 2 }));
  const pumpTrendData = defaultPumpTrend.map((d, i) => ({ value: pumpHealth + (i - 2) }));
  const soilTrendData = defaultSoilTrend.map((d, i) => ({ value: soilMoisture + (i - 2) }));
  const waterUsageTrendData = defaultWaterTrend.map((d, i) => ({ value: waterUsage + (i - 3) * 10 }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">Dashboard Overview</h1>
        <p className="text-sm text-[#6B7280] mt-1">
          Real-time monitoring of your irrigation system and farm conditions
        </p>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricCard
          icon={Droplet}
          label="Tank Water Level"
          value={Math.round(tankLevel)}
          unit="%"
          trend="stable"
          trendValue="+2%"
          chartData={tankTrendData}
          status="healthy"
          iconBg="bg-gradient-to-br from-[#4DA8DA] to-[#2563EB]"
        />
        
        <MetricCard
          icon={Activity}
          label="Pump Health Score"
          value={pumpHealth}
          unit="/100"
          trend="up"
          trendValue="+1"
          chartData={pumpTrendData}
          status="healthy"
        />
        
        <MetricCard
          icon={Sprout}
          label="Soil Moisture Level"
          value={Math.round(soilMoisture)}
          unit="%"
          trend="stable"
          trendValue="0%"
          chartData={soilTrendData}
          status="healthy"
          iconBg="bg-gradient-to-br from-[#38B48B] to-[#1B7F5C]"
        />
        
        <MetricCard
          icon={Power}
          label="Irrigation Status"
          value={irrigationStatus}
          trend="stable"
          status="healthy"
          iconBg="bg-gradient-to-br from-[#22C55E] to-[#16A34A]"
        />
        
        <MetricCard
          icon={Waves}
          label="Daily Water Usage"
          value={waterUsage}
          unit="L"
          trend="down"
          trendValue="-10L"
          chartData={waterUsageTrendData}
          status="healthy"
          iconBg="bg-gradient-to-br from-[#4DA8DA] to-[#3B82F6]"
        />
        
        <MetricCard
          icon={Bell}
          label="System Alerts"
          value={alerts}
          trend="up"
          trendValue="+1"
          status="warning"
          iconBg="bg-gradient-to-br from-[#F59E0B] to-[#D97706]"
        />
      </div>

      {/* Digital Twin Visualization */}
      <DigitalTwinVisualization
        tankLevel={tankLevel}
        flowRate={flowRate}
        pumpStatus={pumpStatus}
      />

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PumpHealthPanel pumpHealth={pumpHealth} vibration={metrics?.vibration ?? 2.2} />
        <TankVisualization tankLevel={tankLevel} flowRate={flowRate} />
      </div>

      {/* Crop Monitoring and AI Recommendation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CropMonitoring />
        <AIRecommendation />
      </div>

      {/* Alerts Section */}
      <AlertsSection />

      {/* Charts Section */}
      <ChartsSection />
    </div>
  );
}
