/**
 * Upload Arduino sketch to ESP32 via arduino-cli.
 * Run before dev:all to auto-upload the latest sketch.
 *
 * Auto-detects arduino-cli from PATH or common install locations
 * (e.g. C:\Program Files\Arduino CLI on Windows).
 */
import { spawnSync } from "child_process";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const SKETCH_PATH = path.join(PROJECT_ROOT, "esp32", "irrigation_sensor");
const FQBN = "esp32:esp32:esp32";

const ARDUINO_CLI_PATHS = [
  "arduino-cli",
  ...(process.platform === "win32"
    ? [
        path.join(process.env.ProgramFiles || "C:\\Program Files", "Arduino CLI", "arduino-cli.exe"),
        path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Arduino CLI", "arduino-cli.exe"),
      ]
    : ["/usr/local/bin/arduino-cli", "/usr/bin/arduino-cli", "/opt/homebrew/bin/arduino-cli"]),
];

function resolveArduinoCli() {
  for (const p of ARDUINO_CLI_PATHS) {
    if (p === "arduino-cli") {
      const r = spawnSync("arduino-cli", ["version"], { stdio: "pipe", shell: false });
      if (r.status === 0) return "arduino-cli";
    } else if (existsSync(p)) {
      const r = spawnSync(p, ["version"], { stdio: "pipe", shell: false });
      if (r.status === 0) return p;
    }
  }
  return null;
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    cwd: PROJECT_ROOT,
    stdio: "inherit",
    shell: false,
    ...opts,
  });
  return r.status;
}

let ARDUINO_CLI = null;

function getEsp32Port() {
  const r = spawnSync(ARDUINO_CLI, ["board", "list", "--json"], {
    stdio: "pipe",
    shell: false,
    encoding: "utf-8",
  });
  if (r.status !== 0 || !r.stdout) return null;
  try {
    const ports = JSON.parse(r.stdout);
    if (!Array.isArray(ports)) return null;
    // Prefer ESP32; otherwise use first port with a detected board
    const esp32 = ports.find((p) =>
      p.boards?.some((b) => (b.FQBN || b.fqbn || "").includes("esp32"))
    );
    const any = ports.find((p) => p.boards && p.boards.length > 0);
    return (esp32 || any)?.address || null;
  } catch {
    return null;
  }
}

function main() {
  console.log("[esp32:upload] Resolving arduino-cli...");
  ARDUINO_CLI = resolveArduinoCli();
  if (!ARDUINO_CLI) {
    console.log(`
[esp32:upload] arduino-cli not found. Skipping upload.
  Install: winget install ArduinoSA.CLI
  Or: https://arduino.github.io/arduino-cli/installation/
  Then re-run npm run dev:all
`);
    process.exit(0);
  }
  console.log("[esp32:upload] Using arduino-cli at:", ARDUINO_CLI);

  console.log("[esp32:upload] Installing ESP32 core if needed...");
  if (run(ARDUINO_CLI, ["core", "install", "esp32:esp32"]) !== 0) {
    console.error("[esp32:upload] Failed to install ESP32 core");
    process.exit(1);
  }

  console.log("[esp32:upload] Installing Adafruit INA219 library if needed...");
  run(ARDUINO_CLI, ["lib", "install", "Adafruit INA219"]);
  console.log("[esp32:upload] Installing arduinoFFT library if needed...");
  run(ARDUINO_CLI, ["lib", "install", "arduinoFFT"]);

  console.log("[esp32:upload] Compiling sketch...");
  if (run(ARDUINO_CLI, ["compile", "-b", FQBN, SKETCH_PATH]) !== 0) {
    console.error("[esp32:upload] Compile failed");
    process.exit(1);
  }

  const port = getEsp32Port();
  if (!port) {
    console.log(`
[esp32:upload] No ESP32 found. Connect ESP32 via USB and run:
  npm run esp32:upload
`);
    process.exit(0);
  }

  console.log("[esp32:upload] Uploading to", port, "...");
  if (run(ARDUINO_CLI, ["upload", "-p", port, "-b", FQBN, SKETCH_PATH]) !== 0) {
    console.error("[esp32:upload] Upload failed");
    process.exit(1);
  }

  console.log("[esp32:upload] Done.");
  process.exit(0);
}

main();
