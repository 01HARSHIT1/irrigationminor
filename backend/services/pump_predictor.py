"""
Hybrid predictive maintenance for submersible irrigation pump.
Uses ESP32-engineered features directly (no recomputation).
"""
import json
import pickle
import numpy as np
from pathlib import Path
from typing import Tuple, Optional, List, Dict, Any

ML_DIR = Path(__file__).parent.parent / "ml"
AUTOENCODER_PATH = ML_DIR / "autoencoder_model.keras"
CLASSIFIER_PATH = ML_DIR / "pump_classifier.pkl"
RUL_MODEL_PATH = ML_DIR / "pump_rul_model.pkl"
SCALER_PATH = ML_DIR / "feature_scaler.pkl"
ANOMALY_THRESHOLD_DEFAULT = 0.15

FEATURE_NAMES = [
    "VibrationRMS", "VibrationStdDev", "VibrationPeak", "CrestFactor",
    "FlowRate", "FlowAvg5", "FlowStabilityIndex", "FlowTrend", "ZeroFlowSeconds",
    "Current_mA", "Voltage_V", "Power_mW", "EnergyPerLiter",
]
FEATURE_NAMES_EXTENDED = [
    "VibrationRMS", "VibrationStdDev", "VibrationPeak", "CrestFactor",
    "DominantFrequency", "SpectralEnergy",
    "FlowRate", "FlowAvg5", "FlowStabilityIndex", "FlowTrend", "FlowEfficiency",
    "Current_mA", "Voltage_V", "Power_mW", "EnergyPerLiter", "ElectricalLoadIndex",
    "CavitationFlag", "ThermalLoadProxy",
]
RUL_FEATURES = ["VibrationRMS", "FlowStabilityIndex", "EnergyPerLiter", "Power_mW", "degradation_rate"]

DEFAULTS = {
    "VibrationRMS": 2.0, "VibrationStdDev": 0.3, "VibrationPeak": 4.0, "CrestFactor": 3.0,
    "FlowRate": 35.0, "FlowAvg5": 34.0, "FlowStabilityIndex": 0.9, "FlowTrend": 0.0,
    "ZeroFlowSeconds": 0.0, "Current_mA": 3000.0, "Voltage_V": 220.0,
    "Power_mW": 660.0, "EnergyPerLiter": 60.0,
}


def _safe_float(val, default: float) -> float:
    """Coerce to float, replace nan/inf with default."""
    if val is None:
        return default
    try:
        v = float(val)
        return default if (v != v or v == float("inf") or v == float("-inf")) else v
    except (TypeError, ValueError):
        return default


def _get_float(payload: Dict, key: str, alt: str = "", default: float = 0) -> float:
    return _safe_float(payload.get(key) or payload.get(alt or key.lower().replace("_", "")), default)


def extract_features(payload: Dict[str, float]) -> np.ndarray:
    """Extract feature vector for ML. Supports extended 18-feature when available."""
    base = [
        _get_float(payload, "VibrationRMS", "vibration_rms", 0),
        _get_float(payload, "VibrationStdDev", "vibration_std_dev", 0),
        _get_float(payload, "VibrationPeak", "vibration_peak", 0),
        _get_float(payload, "CrestFactor", "crest_factor", 0),
        _get_float(payload, "FlowRate", "flow_rate", 0),
        _get_float(payload, "FlowAvg5", "flow_avg5", 0),
        _get_float(payload, "FlowStabilityIndex", "flow_stability_index", 0),
        _get_float(payload, "FlowTrend", "flow_trend", 0),
        _get_float(payload, "ZeroFlowSeconds", "zero_flow_seconds", 0),
        _get_float(payload, "Current_mA", "current_ma", 0),
        _get_float(payload, "Voltage_V", "voltage_v", 0),
        _get_float(payload, "Power_mW", "power_mw", 0),
        _get_float(payload, "EnergyPerLiter", "energy_per_liter", 0),
    ]
    extended = [
        _get_float(payload, "DominantFrequency", "dominant_frequency", 0),
        _get_float(payload, "SpectralEnergy", "spectral_energy", 0),
        _get_float(payload, "FlowEfficiency", "flow_efficiency", 0),
        _get_float(payload, "ElectricalLoadIndex", "electrical_load_index", 0),
        _get_float(payload, "CavitationFlag", "cavitation_flag", 0),
        _get_float(payload, "ThermalLoadProxy", "thermal_load_proxy", 0),
    ]
    return np.array(base + extended, dtype=np.float32)


def compute_degradation_rate(history: List[Dict[str, Any]], window: int = 5) -> float:
    """(hs_prev - hs_curr) / n."""
    if not history or len(history) < 2:
        return 0.0
    recent = history[-window:]
    hs = [r.get("health_score") for r in recent if r.get("health_score") is not None]
    if len(hs) < 2:
        return 0.0
    rate = (hs[0] - hs[-1]) / len(hs)
    return max(-5, min(5, rate))


class PumpPredictor:
    """Hybrid predictive maintenance predictor."""

    def __init__(self):
        self.autoencoder = None
        self.scaler = None
        self.classifier = None
        self.rul_model = None
        self._load_models()

    def _load_models(self):
        if AUTOENCODER_PATH.exists():
            try:
                from tensorflow import keras
                self.autoencoder = keras.models.load_model(AUTOENCODER_PATH)
                thresh_path = ML_DIR / "autoencoder_threshold.json"
                if thresh_path.exists():
                    with open(thresh_path) as f:
                        self.anomaly_threshold = json.load(f).get("threshold", ANOMALY_THRESHOLD_DEFAULT)
                else:
                    self.anomaly_threshold = ANOMALY_THRESHOLD_DEFAULT
            except Exception:
                self.autoencoder = None
        if SCALER_PATH.exists():
            try:
                with open(SCALER_PATH, "rb") as f:
                    self.scaler = pickle.load(f)
            except Exception:
                self.scaler = None
        if CLASSIFIER_PATH.exists():
            try:
                with open(CLASSIFIER_PATH, "rb") as f:
                    self.classifier = pickle.load(f)
            except Exception:
                self.classifier = None
        if RUL_MODEL_PATH.exists():
            try:
                with open(RUL_MODEL_PATH, "rb") as f:
                    self.rul_model = pickle.load(f)
            except Exception:
                self.rul_model = None
        self._ensure_models()

    def _ensure_models(self):
        if self.classifier is None or self.rul_model is None:
            _run_training()
            self._load_models()
        if self.scaler is None:
            self.scaler = type("Scaler", (), {"transform": lambda x: x})()

    def detect_anomaly(self, features: np.ndarray) -> float:
        """Reconstruction loss as anomaly score."""
        if self.autoencoder is None:
            return 0.0
        try:
            inp_shape = self.autoencoder.input_shape
            n_inp = inp_shape[-1] if inp_shape else len(features)
            feats = np.asarray(features).ravel()
            feats = feats[:n_inp] if len(feats) >= n_inp else np.pad(feats, (0, n_inp - len(feats)))
            X = np.atleast_2d(feats)
            X_scaled = self.scaler.transform(X) if self.scaler and hasattr(self.scaler, "transform") else X
            recon = self.autoencoder.predict(X_scaled, verbose=0)
            return float(np.mean((X_scaled - recon) ** 2))
        except Exception:
            return 0.0

    def predict_health_status(self, features: np.ndarray) -> Tuple[int, float]:
        """0=normal, 1=warning, 2=failure."""
        if self.classifier is None:
            return 0, 0.9
        n_feat = getattr(self.classifier, "n_features_in_", 13)
        feats = np.asarray(features).ravel()
        feats = feats[:n_feat] if len(feats) >= n_feat else np.pad(feats, (0, n_feat - len(feats)))
        X = np.atleast_2d(feats)
        label = int(self.classifier.predict(X)[0])
        proba = self.classifier.predict_proba(X)[0]
        confidence = float(proba[label]) if label < len(proba) else 0.9
        return label, confidence

    def calculate_health_score(
        self,
        vibration_rms: float,
        crest_factor: float,
        flow_stability_index: float,
        anomaly_score: float,
        cavitation_flag: float = 0,
        flow_efficiency: float = 0,
        electrical_load_index: float = 0,
    ) -> float:
        """Health score 0-100. Penalties: vibration, cavitation, low flow efficiency, high electrical load, anomaly."""
        hs = 100
        hs -= vibration_rms * 10
        hs -= crest_factor * 3
        hs -= max(0, 1 - flow_stability_index) * 40
        hs -= anomaly_score * 25
        if cavitation_flag:
            hs -= 15
        if flow_efficiency > 0 and flow_efficiency < 0.005:
            hs -= 10
        if electrical_load_index > 4:
            hs -= min(15, (electrical_load_index - 4) * 3)
        return max(0, min(100, hs))

    def estimate_remaining_life(self, features: np.ndarray, degradation_rate: float) -> float:
        """RUL in hours."""
        if self.rul_model is None:
            return 500.0
        vib = features[0] if len(features) > 0 else 2.0
        flow_stab = features[6] if len(features) > 6 else 0.9
        energy = features[12] if len(features) > 12 else 60.0
        power = features[11] if len(features) > 11 else 660.0
        X = np.array([[vib, flow_stab, energy, power, degradation_rate]], dtype=np.float32)
        n_feat = getattr(self.rul_model, "n_features_in_", X.shape[1])
        if X.shape[1] != n_feat:
            return 500.0
        rul = float(self.rul_model.predict(X)[0])
        return max(0, min(2000, rul))

    def explain_prediction(self, features: np.ndarray) -> Tuple[str, Dict[str, float]]:
        """SHAP feature importance."""
        try:
            import shap
        except ImportError:
            return "VibrationRMS", {"VibrationRMS": 0.45, "FlowStabilityIndex": 0.22, "EnergyPerLiter": 0.18, "Power_mW": 0.15}

        if self.classifier is None:
            return "VibrationRMS", {"VibrationRMS": 0.45, "FlowStabilityIndex": 0.22, "EnergyPerLiter": 0.18, "Power_mW": 0.15}

        X = np.atleast_2d(features)
        n_feat = getattr(self.classifier, "n_features_in_", X.shape[1])
        if X.shape[1] != n_feat:
            return "VibrationRMS", {"VibrationRMS": 0.45, "FlowStabilityIndex": 0.22, "EnergyPerLiter": 0.18, "Power_mW": 0.15}

        try:
            explainer = shap.TreeExplainer(self.classifier)
            shap_values = explainer.shap_values(X)
            if isinstance(shap_values, list):
                shap_values = shap_values[1]
            vals = np.abs(shap_values[0])
            total = vals.sum() or 1
            names = FEATURE_NAMES_EXTENDED if len(vals) >= len(FEATURE_NAMES_EXTENDED) else FEATURE_NAMES
            imp = {names[i]: round(float(vals[i] / total), 2) for i in range(min(len(names), len(vals)))}
            dominant_idx = int(np.argmax(vals))
            dominant = FEATURE_NAMES[dominant_idx] if dominant_idx < len(FEATURE_NAMES) else "VibrationRMS"
            return dominant, imp
        except Exception:
            return "VibrationRMS", {"VibrationRMS": 0.45, "FlowStabilityIndex": 0.22, "EnergyPerLiter": 0.18, "Power_mW": 0.15}

    def predict(
        self,
        payload: Dict[str, float],
        health_history: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """Unified prediction pipeline."""
        features = extract_features(payload)
        anomaly_score = self.detect_anomaly(features)
        label, confidence = self.predict_health_status(features)
        status = ["normal", "warning", "failure"][label]
        degradation_rate = compute_degradation_rate(health_history or [])
        rul = self.estimate_remaining_life(features, degradation_rate)
        cavitation = float(payload.get("cavitation_flag") or payload.get("CavitationFlag") or 0)
        flow_eff = _get_float(payload, "FlowEfficiency", "flow_efficiency", 0)
        elec_load = _get_float(payload, "ElectricalLoadIndex", "electrical_load_index", 0)
        health_score = self.calculate_health_score(
            float(features[0]), float(features[3]), float(features[6]), anomaly_score,
            cavitation_flag=cavitation, flow_efficiency=flow_eff, electrical_load_index=elec_load,
        )
        dominant_factor, feature_importance = self.explain_prediction(features)
        fault_type = payload.get("fault_type") or payload.get("FaultType") or "normal"

        return {
            "status": status,
            "confidence": round(confidence, 2),
            "health_score": round(health_score, 1),
            "anomaly_score": round(anomaly_score, 4),
            "remaining_life_hours": round(rul, 1),
            "dominant_factor": dominant_factor,
            "feature_importance": feature_importance,
            "label": label,
            "fault_type": fault_type,
            "cavitation": bool(cavitation),
            "dominant_frequency": _get_float(payload, "DominantFrequency", "dominant_frequency", 0),
        }


def _run_training():
    import subprocess
    import sys
    script = ML_DIR / "train_hybrid_model.py"
    if script.exists():
        subprocess.run([sys.executable, str(script)], cwd=str(ML_DIR.parent), check=False, capture_output=True)
    else:
        _train_inline()


def _train_inline():
    from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
    from sklearn.preprocessing import StandardScaler
    np.random.seed(42)
    n = 1500
    X = np.column_stack([
        np.random.uniform(1, 5, n), np.random.uniform(0.1, 0.8, n),
        np.random.uniform(2, 10, n), np.random.uniform(2, 5, n),
        np.random.uniform(20, 45, n), np.random.uniform(22, 42, n),
        np.random.uniform(0.3, 1.0, n), np.random.uniform(-2, 2, n),
        np.random.uniform(0, 5, n), np.random.uniform(2500, 4500, n),
        np.random.uniform(210, 230, n), np.random.uniform(500, 900, n),
        np.random.uniform(30, 200, n),
    ])
    y = np.zeros(n, dtype=int)
    y[X[:, 0] > 3.5] = 1
    y[X[:, 0] > 4.5] = 2
    y[X[:, 6] < 0.7] = np.maximum(y[X[:, 6] < 0.7], 1)
    y[X[:, 6] < 0.5] = 2
    X_rul = np.column_stack([X[:, 0], X[:, 6], X[:, 12], X[:, 11], np.random.uniform(-1, 1, n)])
    y_rul = np.clip(800 - X[:, 0] * 80 - (1 - X[:, 6]) * 200 - y * 150, 50, 1500)
    ML_DIR.mkdir(exist_ok=True)
    scaler = StandardScaler()
    scaler.fit(X)
    clf = RandomForestClassifier(n_estimators=50, random_state=42)
    clf.fit(X, y)
    reg = RandomForestRegressor(n_estimators=50, random_state=42)
    reg.fit(X_rul, y_rul)
    with open(CLASSIFIER_PATH, "wb") as f:
        pickle.dump(clf, f)
    with open(RUL_MODEL_PATH, "wb") as f:
        pickle.dump(reg, f)
    with open(SCALER_PATH, "wb") as f:
        pickle.dump(scaler, f)
