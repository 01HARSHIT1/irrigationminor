"""Train pump health prediction model. Run to generate pump_model.pkl."""
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier

MODEL_PATH = Path(__file__).parent / "pump_model.pkl"

np.random.seed(42)
n = 2000
X = np.column_stack([
    np.random.uniform(0, 5, n),
    np.random.uniform(20, 60, n),
    np.random.uniform(1, 5, n),
])
y = np.zeros(n, dtype=int)
y[X[:, 0] > 3.5] = 1
y[X[:, 0] > 4.5] = 2
y[X[:, 1] > 55] = np.maximum(y[X[:, 1] > 55], 1)

model = RandomForestClassifier(n_estimators=50, random_state=42)
model.fit(X, y)

with open(MODEL_PATH, "wb") as f:
    import pickle
    pickle.dump(model, f)

print(f"Model saved to {MODEL_PATH}")
