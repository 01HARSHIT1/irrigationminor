"""
Hybrid predictive maintenance for submersible irrigation pump.
Uses ESP32-engineered features directly (no recomputation).
Autoencoder (anomaly) + RandomForest (classification) + RandomForest (RUL).
"""
import json
import numpy as np
import pandas as pd
import pickle
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.preprocessing import StandardScaler

SCRIPT_DIR = Path(__file__).parent
AUTOENCODER_PATH = SCRIPT_DIR / "autoencoder_model.keras"
CLASSIFIER_PATH = SCRIPT_DIR / "pump_classifier.pkl"
RUL_MODEL_PATH = SCRIPT_DIR / "pump_rul_model.pkl"
SCALER_PATH = SCRIPT_DIR / "feature_scaler.pkl"

# 13 base + 5 extended = 18 features for autoencoder and classifier
FEATURE_NAMES = [
    "VibrationRMS",
    "VibrationStdDev",
    "VibrationPeak",
    "CrestFactor",
    "FlowRate",
    "FlowAvg5",
    "FlowStabilityIndex",
    "FlowTrend",
    "ZeroFlowSeconds",
    "Current_mA",
    "Voltage_V",
    "Power_mW",
    "EnergyPerLiter",
]
FEATURE_NAMES_EXTENDED = FEATURE_NAMES + [
    "DominantFrequency",
    "SpectralEnergy",
    "FlowEfficiency",
    "ElectricalLoadIndex",
    "CavitationFlag",
    "ThermalLoadProxy",
]

# RUL model: 5 features
RUL_FEATURES = [
    "VibrationRMS",
    "FlowStabilityIndex",
    "EnergyPerLiter",
    "Power_mW",
    "degradation_rate",
]

VIBRATION_WARNING = 3.5
VIBRATION_FAILURE = 4.5
FLOW_STABILITY_WARNING = 0.7
FLOW_STABILITY_FAILURE = 0.5


def generate_synthetic_data(n: int = 4000) -> pd.DataFrame:
    """Synthetic degradation data using ESP32 feature names. Includes extended features."""
    np.random.seed(42)
    rows = []
    for _ in range(n):
        degraded = np.random.random() > 0.7
        vib_base = np.random.uniform(2.0, 4.5) if degraded else np.random.uniform(1.0, 2.5)
        flow_stab = np.random.uniform(0.4, 0.9) if degraded else np.random.uniform(0.85, 1.0)
        energy = np.random.uniform(80, 200) if degraded else np.random.uniform(40, 90)
        flow_rate = np.random.uniform(20, 45)
        current_ma = np.random.uniform(2500, 4500)
        voltage_v = np.random.uniform(210, 230)
        power_mw = np.random.uniform(500, 900)

        rows.append({
            "VibrationRMS": vib_base + np.random.uniform(-0.2, 0.2),
            "VibrationStdDev": np.random.uniform(0.1, 0.8),
            "VibrationPeak": vib_base * np.random.uniform(1.5, 3.0),
            "CrestFactor": np.random.uniform(2.0, 5.0),
            "FlowRate": flow_rate,
            "FlowAvg5": np.random.uniform(22, 42),
            "FlowStabilityIndex": max(0.3, min(1.0, flow_stab + np.random.uniform(-0.05, 0.05))),
            "FlowTrend": np.random.uniform(-2, 2),
            "ZeroFlowSeconds": np.random.uniform(0, 5),
            "Current_mA": current_ma,
            "Voltage_V": voltage_v,
            "Power_mW": power_mw,
            "EnergyPerLiter": max(20, min(250, energy + np.random.uniform(-10, 10))),
            "DominantFrequency": np.random.uniform(20, 250),
            "SpectralEnergy": np.random.uniform(0.1, 2.0),
            "FlowEfficiency": flow_rate / current_ma if current_ma > 1 else 0,
            "ElectricalLoadIndex": power_mw / voltage_v if voltage_v > 0.1 else 0,
            "CavitationFlag": 1 if degraded and np.random.random() > 0.6 else 0,
            "ThermalLoadProxy": current_ma * current_ma,
        })
    return pd.DataFrame(rows)


def generate_labels(df: pd.DataFrame) -> np.ndarray:
    """Synthetic labels: VibrationRMS, FlowStabilityIndex, EnergyPerLiter."""
    y = np.zeros(len(df), dtype=int)
    y[df["VibrationRMS"] > VIBRATION_WARNING] = 1
    y[df["VibrationRMS"] > VIBRATION_FAILURE] = 2
    mask = df["FlowStabilityIndex"] < FLOW_STABILITY_WARNING
    y[mask] = np.maximum(y[mask], 1)
    y[df["FlowStabilityIndex"] < FLOW_STABILITY_FAILURE] = 2
    mask2 = df["EnergyPerLiter"] > 120
    y[mask2] = np.maximum(y[mask2], 1)
    return y


def compute_health_scores(df: pd.DataFrame, y: np.ndarray, anomaly: np.ndarray) -> np.ndarray:
    """Health score from 0 to 100."""
    hs = 100 - df["VibrationRMS"] * 10 - df["CrestFactor"] * 3
    hs -= np.maximum(0, 1 - df["FlowStabilityIndex"]) * 40
    hs -= anomaly * 25
    return np.clip(hs.values, 0, 100)


def compute_degradation_rate(hs_series: np.ndarray, window: int = 5) -> np.ndarray:
    """(hs_prev - hs_curr) / window."""
    n = len(hs_series)
    dr = np.zeros(n)
    for i in range(window, n):
        dr[i] = (hs_series[i - window] - hs_series[i]) / window
    dr[:window] = dr[window] if n > window else 0
    return np.clip(dr, -5, 5)


def train_and_save():
    """Full hybrid training pipeline."""
    print("Generating synthetic ESP32-style data...")
    df = generate_synthetic_data(4000)
    y = generate_labels(df)

    # Use extended features when available; fallback to base for backward compat
    use_cols = [c for c in FEATURE_NAMES_EXTENDED if c in df.columns]
    if len(use_cols) < len(FEATURE_NAMES_EXTENDED):
        use_cols = [c for c in FEATURE_NAMES if c in df.columns]
    X = df[use_cols].values.astype(np.float32)
    n_features = X.shape[1]
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Autoencoder on normal data only
    normal_mask = y == 0
    X_normal = X_scaled[normal_mask]
    if len(X_normal) < 100:
        X_normal = X_scaled[:500]

    print("Training autoencoder on normal data...")
    try:
        from tensorflow import keras
        import tensorflow as tf
        tf.keras.utils.set_random_seed(42)
        encoder = keras.Sequential([
            keras.layers.Input(shape=(n_features,)),
            keras.layers.Dense(32, activation="relu"),
            keras.layers.Dense(16, activation="relu"),
            keras.layers.Dense(8, activation="relu"),
        ])
        decoder = keras.Sequential([
            keras.layers.Dense(16, activation="relu"),
            keras.layers.Dense(32, activation="relu"),
            keras.layers.Dense(n_features),
        ])
        inp = keras.Input(shape=(n_features,))
        encoded = encoder(inp)
        decoded = decoder(encoded)
        autoencoder = keras.Model(inp, decoded)
        autoencoder.compile(optimizer="adam", loss="mse")
        autoencoder.fit(X_normal, X_normal, epochs=50, batch_size=64, verbose=0)

        recon = autoencoder.predict(X_normal, verbose=0)
        mse = np.mean((X_normal - recon) ** 2, axis=1)
        threshold = float(np.percentile(mse, 95))
        autoencoder.save(AUTOENCODER_PATH)
        with open(SCRIPT_DIR / "autoencoder_threshold.json", "w") as f:
            json.dump({"threshold": threshold}, f)
        print(f"  Autoencoder threshold: {threshold:.4f}")
    except ImportError:
        print("  TensorFlow not available, skipping autoencoder")

    print("Training classifier...")
    clf = RandomForestClassifier(n_estimators=50, random_state=42)
    clf.fit(X, y)

    # RUL uses subset of features

    anomaly_scores = np.zeros(len(df))
    if AUTOENCODER_PATH.exists():
        try:
            recon = autoencoder.predict(X_scaled, verbose=0)
            anomaly_scores = np.mean((X_scaled - recon) ** 2, axis=1)
        except Exception:
            pass

    hs = compute_health_scores(df, y, anomaly_scores)
    df["degradation_rate"] = compute_degradation_rate(hs)
    df["degradation_rate"] = df["degradation_rate"].fillna(0)
    X_rul = df[RUL_FEATURES].values.astype(np.float32)
    y_rul = np.clip(800 - df["VibrationRMS"] * 80 - (1 - df["FlowStabilityIndex"]) * 200 - y * 150, 50, 1500)

    print("Training RUL regressor...")
    reg = RandomForestRegressor(n_estimators=50, random_state=42)
    reg.fit(X_rul, y_rul)

    print("Saving models...")
    SCRIPT_DIR.mkdir(exist_ok=True)
    with open(CLASSIFIER_PATH, "wb") as f:
        pickle.dump(clf, f)
    with open(RUL_MODEL_PATH, "wb") as f:
        pickle.dump(reg, f)
    with open(SCALER_PATH, "wb") as f:
        pickle.dump(scaler, f)
    print(f"  {CLASSIFIER_PATH}")
    print(f"  {RUL_MODEL_PATH}")
    print(f"  {SCALER_PATH}")
    if AUTOENCODER_PATH.exists():
        print(f"  {AUTOENCODER_PATH}")
    print("Done.")


if __name__ == "__main__":
    train_and_save()
