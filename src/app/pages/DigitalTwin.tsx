import { useEffect, useRef, useState, useCallback } from "react";
import {
  Engine,
  Scene,
  ArcRotateCamera,
  HemisphericLight,
  DirectionalLight,
  Vector3,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  AbstractMesh,
  ActionManager,
  ExecuteCodeAction,
  ShadowGenerator,
} from "@babylonjs/core";
import { Link } from "react-router";
import { ArrowLeft, Play, Activity } from "lucide-react";
import { api } from "../../services/api";
import type { SensorLiveData } from "../../services/api";

function getStatusColor(status: string, faultType?: string): Color3 {
  if (status === "failure" || status === "critical" || faultType === "bearing_wear")
    return new Color3(0.94, 0.27, 0.27);
  if (status === "warning" || status === "low" || faultType === "imbalance" || faultType === "misalignment")
    return new Color3(0.96, 0.62, 0.04);
  return new Color3(0.13, 0.77, 0.37);
}

function getFieldColor(status: string): Color3 {
  switch (status) {
    case "healthy":
      return new Color3(0.33, 0.76, 0.27);
    case "low":
      return new Color3(0.96, 0.62, 0.04);
    case "irrigation_required":
      return new Color3(0.98, 0.55, 0.24);
    case "critical":
      return new Color3(0.94, 0.27, 0.27);
    default:
      return new Color3(0.33, 0.76, 0.27);
  }
}

/** No dummy data - zeros when sensors disconnected */
const DEFAULT_DATA: SensorLiveData = {
  flow_rate: 0,
  current: 0,
  voltage: 0,
  vibration: 0,
  tank_level: 0,
  soil_moisture: 0,
  pump_health: 0,
  remaining_pump_life: 0,
  pump_status: "normal",
  fieldA: "healthy",
  fieldB: "low",
  fieldC: "healthy",
  fault_type: "normal",
};

export default function DigitalTwin() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const [liveData, setLiveData] = useState<SensorLiveData>(DEFAULT_DATA);
  const [isLive, setIsLive] = useState(false);
  const [popup, setPopup] = useState<{ title: string; content: string } | null>(null);
  const meshRefs = useRef<{
    borewellPump?: AbstractMesh;
    irrigationPump?: AbstractMesh;
    tankWater?: AbstractMesh;
    fieldA?: AbstractMesh;
    fieldB?: AbstractMesh;
    fieldC?: AbstractMesh;
    fieldAPlants?: AbstractMesh[];
    fieldBPlants?: AbstractMesh[];
    fieldCPlants?: AbstractMesh[];
    pipes?: AbstractMesh[];
    waterDroplets?: { mesh: AbstractMesh; phase: number; start: Vector3; end: Vector3 }[];
    sprayDroplets?: AbstractMesh[];
    sprayPhase?: number;
    scene?: Scene;
  }>({});
  const flowRef = useRef({ rate: 0, active: false });

  const fetchLive = useCallback(async () => {
    try {
      const data = await api.sensors.live();
      setLiveData(data);
    } catch {
      setLiveData(DEFAULT_DATA); // Keep zeros on error, no dummy data
    }
  }, []);

  useEffect(() => {
    if (!isLive) return;
    fetchLive();
    const id = setInterval(fetchLive, 2000);
    return () => clearInterval(id);
  }, [isLive, fetchLive]);

  useEffect(() => {
    flowRef.current = { rate: liveData.flow_rate, active: isLive && liveData.flow_rate > 0 };
  }, [liveData.flow_rate, isLive]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new Engine(canvasRef.current, true, {
      preserveDrawingBuffer: true,
      stencil: true,
      antialias: true,
    });
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.93, 0.95, 0.97, 1);
    sceneRef.current = scene;

    const camera = new ArcRotateCamera(
      "camera",
      -Math.PI / 2.2,
      Math.PI / 2.4,
      90,
      new Vector3(0, 5, 0),
      scene
    );
    camera.attachControl(canvasRef.current, true);
    camera.wheelPrecision = 8;
    camera.minZ = 0.1;
    camera.lowerRadiusLimit = 40;
    camera.upperRadiusLimit = 150;

    new HemisphericLight("hemi", new Vector3(0, 1, 0), scene).intensity = 0.7;
    const dirLight = new DirectionalLight("sun", new Vector3(-1, -2, -1), scene);
    dirLight.position = new Vector3(30, 50, 30);
    dirLight.intensity = 1.2;

    const shadowGen = new ShadowGenerator(1024, dirLight);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurScale = 2;

    // Ground terrain
    const ground = MeshBuilder.CreateGround("ground", { width: 140, height: 120 }, scene);
    const groundMat = new StandardMaterial("groundMat", scene);
    groundMat.diffuseColor = new Color3(0.4, 0.52, 0.32);
    groundMat.specularColor = new Color3(0.1, 0.1, 0.1);
    ground.material = groundMat;
    ground.receiveShadows = true;

    // Borewell hole (left)
    const borewellHole = MeshBuilder.CreateCylinder("borewellHole", { height: 8, diameter: 4 }, scene);
    borewellHole.position = new Vector3(-50, -2, 0);
    const holeMat = new StandardMaterial("holeMat", scene);
    holeMat.diffuseColor = new Color3(0.25, 0.2, 0.15);
    borewellHole.material = holeMat;

    // Submersible borewell pump
    const borewellPump = MeshBuilder.CreateCylinder("borewellPump", { height: 2, diameter: 1.5 }, scene);
    borewellPump.position = new Vector3(-50, -2, 0);
    const borewellPumpMat = new StandardMaterial("borewellPumpMat", scene);
    borewellPumpMat.diffuseColor = getStatusColor(DEFAULT_DATA.pump_status, DEFAULT_DATA.fault_type);
    borewellPumpMat.metallic = 0.8;
    borewellPumpMat.roughness = 0.3;
    borewellPump.material = borewellPumpMat;
    borewellPump.name = "borewellPump";
    meshRefs.current.borewellPump = borewellPump;
    shadowGen.addShadowCaster(borewellPump);

    // Pipe borewell → tank
    const pipe1 = MeshBuilder.CreateCylinder("pipe1", { height: 35, diameter: 1.2 }, scene);
    pipe1.position = new Vector3(-32, 2, 0);
    pipe1.rotation.z = Math.PI / 2;
    const pipeMat = new StandardMaterial("pipeMat", scene);
    pipeMat.diffuseColor = new Color3(0.35, 0.35, 0.4);
    pipeMat.metallic = 0.8;
    pipe1.material = pipeMat;

    // Water storage tank (center)
    const tank = MeshBuilder.CreateCylinder("tank", { height: 14, diameter: 10 }, scene);
    tank.position = new Vector3(-15, 7, 0);
    const tankMat = new StandardMaterial("tankMat", scene);
    tankMat.diffuseColor = new Color3(0.7, 0.72, 0.75);
    tankMat.alpha = 0.4;
    tankMat.metallic = 0.6;
    tank.material = tankMat;

    const tankWater = MeshBuilder.CreateCylinder("tankWater", { height: 12, diameter: 9 }, scene);
    tankWater.position = new Vector3(-15, 3, 0);
    const waterMat = new StandardMaterial("waterMat", scene);
    waterMat.diffuseColor = new Color3(0.2, 0.5, 0.9);
    waterMat.alpha = 0.85;
    waterMat.roughness = 0.2;
    tankWater.material = waterMat;
    tankWater.name = "tankWater";
    meshRefs.current.tankWater = tankWater;

    // Submerged irrigation pump inside tank (at bottom)
    const irrigationPump = MeshBuilder.CreateCylinder("irrigationPump", { height: 2, diameter: 2 }, scene);
    irrigationPump.position = new Vector3(-15, 2, 0);
    const irrPumpMat = new StandardMaterial("irrPumpMat", scene);
    irrPumpMat.diffuseColor = getStatusColor(DEFAULT_DATA.pump_status, DEFAULT_DATA.fault_type);
    irrPumpMat.metallic = 0.8;
    irrigationPump.material = irrPumpMat;
    irrigationPump.name = "irrigationPump";
    meshRefs.current.irrigationPump = irrigationPump;
    shadowGen.addShadowCaster(irrigationPump);

    // Distribution pipes
    const pipe2 = MeshBuilder.CreateCylinder("pipe2", { height: 20, diameter: 1 }, scene);
    pipe2.position = new Vector3(-5, 0.5, 0);
    pipe2.rotation.z = Math.PI / 2;
    pipe2.material = pipeMat;

    const pipe3 = MeshBuilder.CreateCylinder("pipe3", { height: 25, diameter: 1 }, scene);
    pipe3.position = new Vector3(5, 0.5, -25);
    pipe3.rotation.z = Math.PI / 2;
    pipe3.material = pipeMat;

    const pipe4 = MeshBuilder.CreateCylinder("pipe4", { height: 25, diameter: 1 }, scene);
    pipe4.position = new Vector3(5, 0.5, 0);
    pipe4.rotation.z = Math.PI / 2;
    pipe4.material = pipeMat;

    const pipe5 = MeshBuilder.CreateCylinder("pipe5", { height: 25, diameter: 1 }, scene);
    pipe5.position = new Vector3(5, 0.5, 25);
    pipe5.rotation.z = Math.PI / 2;
    pipe5.material = pipeMat;

    meshRefs.current.pipes = [pipe1, pipe2, pipe3, pipe4, pipe5];
    meshRefs.current.scene = scene;

    // Pipe paths for water flow (start, end) - borewell→tank→fields
    const pipePaths: [Vector3, Vector3][] = [
      [new Vector3(-49.5, 2, 0), new Vector3(-14.5, 2, 0)], // pipe1: borewell → tank
      [new Vector3(-15, 0.5, 0), new Vector3(5, 0.5, 0)], // pipe2: tank → split
      [new Vector3(-7.5, 0.5, -25), new Vector3(17.5, 0.5, -25)], // pipe3: → field A
      [new Vector3(-7.5, 0.5, 0), new Vector3(17.5, 0.5, 0)], // pipe4: → field B
      [new Vector3(-7.5, 0.5, 25), new Vector3(17.5, 0.5, 25)], // pipe5: → field C
    ];

    // Water droplets flowing along pipes
    const dropletMat = new StandardMaterial("dropletMat", scene);
    dropletMat.diffuseColor = new Color3(0.25, 0.55, 0.95);
    dropletMat.emissiveColor = new Color3(0.15, 0.4, 0.8);
    dropletMat.alpha = 0.9;
    dropletMat.roughness = 0.2;
    const waterDroplets: { mesh: AbstractMesh; phase: number; start: Vector3; end: Vector3 }[] = [];
    const DROPLETS_PER_PIPE = 5;
    pipePaths.forEach(([start, end], i) => {
      for (let j = 0; j < DROPLETS_PER_PIPE; j++) {
        const droplet = MeshBuilder.CreateSphere(`droplet_${i}_${j}`, { diameter: 0.8, segments: 8 }, scene);
        droplet.material = dropletMat;
        droplet.position = start.clone();
        waterDroplets.push({
          mesh: droplet,
          phase: j / DROPLETS_PER_PIPE,
          start: start.clone(),
          end: end.clone(),
        });
      }
    });
    meshRefs.current.waterDroplets = waterDroplets;

    // Water flow animation: pipe glow + moving droplets
    const startTime = Date.now() / 1000;
    scene.onBeforeRenderObservable.add(() => {
      const { active, rate } = flowRef.current;
      const t = (Date.now() / 1000 - startTime) * 2;
      const pulse = active && rate > 0 ? 0.15 + 0.08 * Math.sin(t) : 0;
      [pipe1, pipe2, pipe3, pipe4, pipe5].forEach((p) => {
        const m = p.material as StandardMaterial;
        if (m) m.emissiveColor = new Color3(pulse * 0.3, pulse * 0.5, pulse * 0.6);
      });
      // Move water droplets along pipes when flow is active
      const speed = active && rate > 0 ? 0.15 + Math.min(rate / 50, 1) * 0.25 : 0;
      waterDroplets.forEach((d) => {
        d.mesh.setEnabled(active && rate > 0);
        if (speed > 0) {
          d.phase = (d.phase + speed * 0.016) % 1;
          const s = d.start;
          const e = d.end;
          d.mesh.position.x = s.x + (e.x - s.x) * d.phase;
          d.mesh.position.y = s.y + (e.y - s.y) * d.phase;
          d.mesh.position.z = s.z + (e.z - s.z) * d.phase;
        }
      });
      // Irrigation spray at field inlets - visible and animated when flow active
      const sprayRefs = meshRefs.current;
      if (sprayRefs.sprayDroplets) {
        sprayRefs.sprayPhase = (sprayRefs.sprayPhase ?? 0) + 0.02;
        const showSpray = active && rate > 0;
        const sprayT = sprayRefs.sprayPhase;
        sprayRefs.sprayDroplets.forEach((s, idx) => {
          s.setEnabled(showSpray);
          if (showSpray) {
            const inletIdx = Math.floor(idx / 4);
            const basePos = fieldInlets[inletIdx];
            const offset = (idx % 4) * 0.25;
            s.position.x = basePos.x + 0.5 * Math.sin(sprayT + offset * 4);
            s.position.y = basePos.y + 0.3 * Math.sin(sprayT * 2 + offset);
            s.position.z = basePos.z + 0.5 * Math.cos(sprayT + offset * 4);
          }
        });
      }
    });

    // Crop fields
    const createField = (name: string, z: number, color: Color3) => {
      const field = MeshBuilder.CreateBox(name, { width: 22, height: 0.4, depth: 18 }, scene);
      field.position = new Vector3(25, 0.2, z);
      const mat = new StandardMaterial(`${name}Mat`, scene);
      mat.diffuseColor = color;
      mat.specularColor = new Color3(0.1, 0.1, 0.1);
      field.material = mat;
      const plants: AbstractMesh[] = [];
      for (let i = -8; i <= 8; i += 4) {
        for (let j = -6; j <= 6; j += 3) {
          const plant = MeshBuilder.CreateCylinder(`${name}Plant`, { height: 1.8, diameter: 0.4 }, scene);
          plant.position = new Vector3(25 + i, 1.3, z + j);
          const plantMat = new StandardMaterial(`${name}PlantMat`, scene);
          plantMat.diffuseColor = new Color3(0.2, 0.6, 0.2);
          plant.material = plantMat;
          plants.push(plant);
        }
      }
      return { field, plants };
    };

    const { field: fieldA, plants: plantsA } = createField("fieldA", -25, getFieldColor(DEFAULT_DATA.fieldA));
    const { field: fieldB, plants: plantsB } = createField("fieldB", 0, getFieldColor(DEFAULT_DATA.fieldB));
    const { field: fieldC, plants: plantsC } = createField("fieldC", 25, getFieldColor(DEFAULT_DATA.fieldC));
    meshRefs.current.fieldA = fieldA;
    meshRefs.current.fieldB = fieldB;
    meshRefs.current.fieldC = fieldC;
    meshRefs.current.fieldAPlants = plantsA;
    meshRefs.current.fieldBPlants = plantsB;
    meshRefs.current.fieldCPlants = plantsC;

    // Irrigation spray at field inlets (where pipes meet crops) - visible when flow active
    const sprayMat = new StandardMaterial("sprayMat", scene);
    sprayMat.diffuseColor = new Color3(0.3, 0.6, 0.95);
    sprayMat.emissiveColor = new Color3(0.2, 0.45, 0.85);
    sprayMat.alpha = 0.85;
    const fieldInlets = [
      new Vector3(17.5, 1.2, -25), // field A
      new Vector3(17.5, 1.2, 0), // field B
      new Vector3(17.5, 1.2, 25), // field C
    ];
    const sprayDroplets: AbstractMesh[] = [];
    fieldInlets.forEach((pos, i) => {
      for (let j = 0; j < 4; j++) {
        const spray = MeshBuilder.CreateSphere(`spray_${i}_${j}`, { diameter: 0.5, segments: 6 }, scene);
        spray.material = sprayMat;
        spray.position = pos.clone();
        spray.setEnabled(false);
        sprayDroplets.push(spray);
      }
    });
    meshRefs.current.sprayDroplets = sprayDroplets;
    meshRefs.current.sprayPhase = 0;

    const addClick = (mesh: AbstractMesh, title: string, content: string) => {
      mesh.actionManager = new ActionManager(scene);
      mesh.actionManager.registerAction(
        new ExecuteCodeAction(ActionManager.OnPickTrigger, () => setPopup({ title, content }))
      );
    };
    addClick(borewellPump, "Borewell Pump", "Submersible pump extracting from underground source");
    addClick(irrigationPump, "Irrigation Pump", "Submerged pump distributing water to fields");
    addClick(tank, "Water Storage Tank", "Central water storage");
    addClick(fieldA, "Rice Field", "Field A - Rice");
    addClick(fieldB, "Wheat Field", "Field B - Wheat");
    addClick(fieldC, "Corn Field", "Field C - Corn");

    engine.runRenderLoop(() => scene.render());

    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const refs = meshRefs.current;
    const status = liveData.pump_status;
    const color = getStatusColor(status);
    if (refs.borewellPump?.material) {
      (refs.borewellPump.material as StandardMaterial).diffuseColor = color;
    }
    if (refs.irrigationPump?.material) {
      (refs.irrigationPump.material as StandardMaterial).diffuseColor = color;
    }
    if (refs.tankWater) {
      const level = Math.max(0.05, liveData.tank_level / 100);
      refs.tankWater.scaling.y = level;
      refs.tankWater.position.y = (level * 12) / 2;
    }
    if (refs.fieldA?.material) {
      (refs.fieldA.material as StandardMaterial).diffuseColor = getFieldColor(liveData.fieldA);
    }
    if (refs.fieldB?.material) {
      (refs.fieldB.material as StandardMaterial).diffuseColor = getFieldColor(liveData.fieldB);
    }
    if (refs.fieldC?.material) {
      (refs.fieldC.material as StandardMaterial).diffuseColor = getFieldColor(liveData.fieldC);
    }
  }, [liveData]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2933]">Irrigation Digital Twin</h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Borewell → Tank → Irrigation pump → Fields (Rice, Wheat, Corn)
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsLive(!isLive)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all ${
              isLive
                ? "bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white shadow-lg"
                : "bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white hover:shadow-md"
            }`}
          >
            <Play className="w-4 h-4" />
            {isLive ? "Live" : "Start Digital Twin"}
          </button>
          <Link
            to="/"
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-200 text-[#1F2933] hover:bg-[#F5F7FA] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
        <div className="relative" style={{ height: "calc(100vh - 220px)", minHeight: 500 }}>
          <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ width: "100%", height: "100%", outline: "none" }}
          />

          {/* Live data panel - top right */}
          <div className="absolute top-4 right-4 w-72 space-y-2">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100/80 p-4">
              <h3 className="text-sm font-semibold text-[#1F2933] mb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#1B7F5C]" />
                Live Sensor Data
              </h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Pump Health</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.pump_health}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Vibration</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.vibration} mm/s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Flow Rate</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.flow_rate} L/min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Tank Level</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.tank_level}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Soil Moisture</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.soil_moisture}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Remaining Pump Life</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.remaining_pump_life} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Dominant Freq</span>
                  <span className="font-semibold text-[#1F2933]">{liveData.dominant_frequency ?? 0} Hz</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Fault Type</span>
                  <span className={`font-semibold ${liveData.fault_type !== "normal" ? "text-amber-600" : "text-[#1F2933]"}`}>
                    {liveData.fault_type ?? "normal"}
                  </span>
                </div>
                {liveData.cavitation && (
                  <div className="flex items-center gap-2 rounded-lg bg-amber-100 px-2 py-1.5 text-amber-800">
                    <span className="text-sm font-medium">⚠ Cavitation detected</span>
                  </div>
                )}
                {liveData.flow_efficiency != null && liveData.flow_efficiency > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Flow Efficiency</span>
                    <span className="font-semibold text-[#1F2933]">{liveData.flow_efficiency.toFixed(4)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Popup */}
          {popup && (
            <div
              className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-10"
              onClick={() => setPopup(null)}
            >
              <div
                className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="text-lg font-semibold text-[#1F2933] mb-2">{popup.title}</h3>
                <p className="text-sm text-[#6B7280] mb-4">{popup.content}</p>
                {popup.title.includes("Tank") && (
                  <p className="text-[#1B7F5C] font-medium">Level: {liveData.tank_level}%</p>
                )}
                {popup.title.includes("Pump") && (
                  <p className="text-[#1B7F5C] font-medium">Status: {liveData.pump_status}</p>
                )}
                {popup.title.includes("Field") && (
                  <p className="text-[#1B7F5C] font-medium">Moisture: {liveData.soil_moisture}%</p>
                )}
                <button
                  onClick={() => setPopup(null)}
                  className="mt-4 w-full py-2 bg-[#1B7F5C] text-white rounded-lg font-medium hover:bg-[#38B48B]"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* Bottom legend */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-3">
            <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 shadow-md flex items-center gap-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  liveData.pump_status === "normal"
                    ? "bg-[#22C55E]"
                    : liveData.pump_status === "warning"
                    ? "bg-[#F59E0B]"
                    : "bg-[#EF4444]"
                }`}
              />
              <span className="text-sm font-medium text-[#1F2933]">Pump: {liveData.pump_status}</span>
            </div>
            <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 shadow-md">
              <span className="text-sm font-medium text-[#1F2933]">Tank: {liveData.tank_level}%</span>
            </div>
            <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 shadow-md">
              <span className="text-sm font-medium text-[#1F2933]">Rice: {liveData.fieldA}</span>
            </div>
            <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 shadow-md">
              <span className="text-sm font-medium text-[#1F2933]">Wheat: {liveData.fieldB}</span>
            </div>
            <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 shadow-md">
              <span className="text-sm font-medium text-[#1F2933]">Corn: {liveData.fieldC}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
