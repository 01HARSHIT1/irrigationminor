"""
Training pipeline for predictive maintenance.
Generates synthetic degradation data, feature engineering, trains classifier + RUL model.
"""
import numpy as np
import pandas as pd
import pickle
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor

SCRIPT_DIR = Path(__file__).parent
CLASSIFIER_PATH = SCRIPT_DIR / "pump_classifier.pkl"
RUL_MODEL_PATH = SCRIPT_DIR / "pump_rul_model.pkl"
BASELINE_CURRENT = 3.0
BASELINE_FLOW = 35.0
WINDOW = 10
WINDOW_FLOW = 20

FEATURE_NAMES = [
    "vibration_mean_10",
    "vibration_std_10",
    "vibration_trend",
    "current_mean_10",
    "current_variance",
    "flow_mean_10",
    "flow_drop_ratio",
    "power_mean",
    "power_variance",
]


def generate_synthetic_data(n: int = 2000) -> pd.DataFrame:
    """Generate synthetic degradation sequences."""
    np.random.seed(42)
    rows = []
    for _ in range(n):
        seq_len = np.random.randint(15, 50)
        base_vib = np.random.uniform(1.5, 4.5)
        base_cur = np.random.uniform(2.5, 4.0)
        base_flow = np.random.uniform(30, 40)
        degradation = np.random.uniform(0.8, 1.2, seq_len).cumprod()

        for i in range(seq_len):
            vib = base_vib * degradation[i] + np.random.uniform(-0.2, 0.2)
            cur = base_cur * (1 + 0.1 * i / seq_len) + np.random.uniform(-0.1, 0.1)
            flow = base_flow * (1 - 0.3 * i / seq_len) + np.random.uniform(-2, 2)
            flow = max(5, flow)
            vol = 220 + np.random.uniform(-10, 10)
            rows.append({
                "vibration": vib,
                "current": cur,
                "flow_rate": flow,
                "voltage": vol,
                "power": vol * cur,
            })

    return pd.DataFrame(rows)


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Time-based feature extraction."""
    out = pd.DataFrame()
    out["vibration_mean_10"] = df["vibration"].rolling(WINDOW, min_periods=1).mean()
    out["vibration_std_10"] = df["vibration"].rolling(WINDOW, min_periods=1).std().fillna(0.1)
    out["vibration_trend"] = df["vibration"].diff().rolling(WINDOW, min_periods=1).mean().fillna(0)
    out["current_mean_10"] = df["current"].rolling(WINDOW, min_periods=1).mean()
    out["current_variance"] = df["current"].rolling(WINDOW, min_periods=1).var().fillna(0.01)
    out["flow_mean_10"] = df["flow_rate"].rolling(WINDOW, min_periods=1).mean()
    flow_max = df["flow_rate"].rolling(WINDOW_FLOW, min_periods=1).max()
    out["flow_drop_ratio"] = (df["flow_rate"] / flow_max).clip(0.3, 1.0)
    out["power_mean"] = df["power"].rolling(WINDOW, min_periods=1).mean()
    out["power_variance"] = df["power"].rolling(WINDOW, min_periods=1).var().fillna(0.01)
    return out


def generate_labels(feat: pd.DataFrame) -> tuple:
    """Synthetic labels: vibration, flow_drop, current rules."""
    y = np.zeros(len(feat), dtype=int)
    y[feat["vibration_mean_10"] > 3.5] = 1
    y[feat["vibration_mean_10"] > 4.5] = 2
    mask = feat["flow_drop_ratio"] < 0.7
    y[mask] = np.maximum(y[mask], 1)
    y[feat["flow_drop_ratio"] < 0.5] = 2
    mask2 = feat["current_mean_10"] > BASELINE_CURRENT * 1.2
    y[mask2] = np.maximum(y[mask2], 1)

    rul = 800 - feat["vibration_mean_10"] * 80 - (1 - feat["flow_drop_ratio"]) * 200 - y * 150
    rul = np.clip(rul.values, 50, 1500)
    return y, rul


def train_and_save():
    """Full training pipeline."""
    print("Generating synthetic degradation data...")
    df = generate_synthetic_data(5000)
    df["power"] = df["voltage"] * df["current"]

    print("Feature engineering...")
    feat = engineer_features(df)
    feat = feat.dropna()

    y_cls, y_rul = generate_labels(feat)
    X = feat[FEATURE_NAMES].values.astype(np.float32)

    valid = ~np.isnan(X).any(axis=1)
    X, y_cls, y_rul = X[valid], y_cls[valid], y_rul[valid]

    print("Training classifier...")
    clf = RandomForestClassifier(n_estimators=50, random_state=42)
    clf.fit(X, y_cls)

    print("Training RUL regressor...")
    reg = RandomForestRegressor(n_estimators=50, random_state=42)
    reg.fit(X, y_rul)

    print(f"Saving to {CLASSIFIER_PATH} and {RUL_MODEL_PATH}")
    with open(CLASSIFIER_PATH, "wb") as f:
        pickle.dump(clf, f)
    with open(RUL_MODEL_PATH, "wb") as f:
        pickle.dump(reg, f)
    print("Done.")


if __name__ == "__main__":
    train_and_save()
