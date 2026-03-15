import { createBrowserRouter } from "react-router";
import Root from "./pages/Root";
import Dashboard from "./pages/Dashboard";
import PumpHealth from "./pages/PumpHealth";
import WaterTank from "./pages/WaterTank";
import IrrigationControl from "./pages/IrrigationControl";
import CropMonitoringPage from "./pages/CropMonitoringPage";
import DiseaseDetection from "./pages/DiseaseDetection";
import AIRecommendations from "./pages/AIRecommendations";
import HistoricalData from "./pages/HistoricalData";
import DigitalTwin from "./pages/DigitalTwin";
import LiveSensorData from "./pages/LiveSensorData";
import Settings from "./pages/Settings";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: Dashboard },
      { path: "pump-health", Component: PumpHealth },
      { path: "water-tank", Component: WaterTank },
      { path: "irrigation-control", Component: IrrigationControl },
      { path: "crop-monitoring", Component: CropMonitoringPage },
      { path: "disease-detection", Component: DiseaseDetection },
      { path: "ai-recommendations", Component: AIRecommendations },
      { path: "historical-data", Component: HistoricalData },
      { path: "babylon", Component: DigitalTwin },
      { path: "live-sensor-data", Component: LiveSensorData },
      { path: "settings", Component: Settings },
    ],
  },
]);
