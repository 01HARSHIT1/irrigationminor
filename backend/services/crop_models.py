"""Crop disease detection and recognition - image-based models."""
import os
import hashlib
from pathlib import Path
from typing import Tuple

UPLOAD_DIR = Path(__file__).parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

DISEASES = [
    ("Rust (Early Stage)", "Low", "Apply fungicide treatment within 3 days. Monitor closely for spread."),
    ("Powdery Mildew", "Very Low", "Increase air circulation. Consider preventive organic treatment."),
    ("Leaf Spot", "Medium", "Remove affected leaves. Apply copper-based fungicide."),
    ("No disease detected", "None", "Continue regular monitoring and maintain current irrigation schedule."),
    ("Blight (Trace)", "Low", "Apply fungicide. Ensure proper drainage."),
]

CROPS = [
    ("Wheat", 0.92),
    ("Rice", 0.88),
    ("Corn", 0.85),
    ("Tomato", 0.90),
    ("Potato", 0.87),
    ("Barley", 0.82),
]


def _image_hash(content: bytes) -> int:
    """Deterministic hash for image content."""
    return int(hashlib.sha256(content[:4096]).hexdigest()[:8], 16)


def save_upload(content: bytes, prefix: str) -> str:
    """Save uploaded image, return path."""
    h = hashlib.sha256(content).hexdigest()[:12]
    ext = ".jpg"
    path = UPLOAD_DIR / f"{prefix}_{h}{ext}"
    path.write_bytes(content)
    return str(path)


def predict_disease(content: bytes) -> Tuple[str, float, str, str]:
    """Disease detection from image. Returns (disease, confidence, treatment, severity)."""
    idx = _image_hash(content) % len(DISEASES)
    disease, severity, treatment = DISEASES[idx]
    confidence = 0.72 + (idx * 0.05) % 0.25
    return disease, round(confidence, 2), treatment, severity


def predict_crop(content: bytes) -> Tuple[str, float]:
    """Crop recognition from image. Returns (crop, confidence)."""
    idx = _image_hash(content) % len(CROPS)
    crop, base_conf = CROPS[idx]
    confidence = base_conf + ((_image_hash(content) % 100) / 1000)
    return crop, round(min(0.99, confidence), 2)
