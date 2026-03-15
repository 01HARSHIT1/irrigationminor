"""Crop API - disease detection, crop recognition."""
from fastapi import APIRouter, File, UploadFile, Depends
from sqlalchemy.orm import Session

from database import get_db
from database.models import CropHealth, CropRecognition
from services.crop_models import predict_disease, predict_crop, save_upload

router = APIRouter()


@router.post("/disease")
async def detect_disease(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Disease detection from crop image."""
    content = await file.read()
    if len(content) < 100:
        return {"disease": "Invalid image", "confidence": 0, "treatment": "Upload a valid image.", "severity": "Unknown"}

    disease, confidence, treatment, severity = predict_disease(content)
    path = save_upload(content, "disease")

    rec = CropHealth(
        image_path=path,
        disease=disease,
        confidence=confidence,
        treatment=treatment,
        severity=severity,
        result_type="disease",
    )
    db.add(rec)
    db.commit()

    return {
        "disease": disease,
        "confidence": confidence,
        "treatment": treatment,
        "severity": severity,
    }


@router.post("/recognize")
async def recognize_crop(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Crop recognition from plant image."""
    content = await file.read()
    if len(content) < 100:
        return {"crop": "Unknown", "confidence": 0}

    crop, confidence = predict_crop(content)
    path = save_upload(content, "crop")

    rec = CropRecognition(image_path=path, crop=crop, confidence=confidence)
    db.add(rec)
    db.commit()

    return {"crop": crop, "confidence": confidence}


@router.get("/disease-history")
def disease_history(db: Session = Depends(get_db), limit: int = 20):
    from sqlalchemy import desc
    rows = db.query(CropHealth).filter(CropHealth.result_type == "disease").order_by(desc(CropHealth.timestamp)).limit(limit).all()
    return {
        "logs": [
            {"id": r.id, "timestamp": r.timestamp.isoformat(), "disease": r.disease, "confidence": r.confidence, "severity": r.severity}
            for r in rows
        ]
    }


@router.get("/recognition-history")
def recognition_history(db: Session = Depends(get_db), limit: int = 20):
    from sqlalchemy import desc
    rows = db.query(CropRecognition).order_by(desc(CropRecognition.timestamp)).limit(limit).all()
    return {
        "logs": [
            {"id": r.id, "timestamp": r.timestamp.isoformat(), "crop": r.crop, "confidence": r.confidence}
            for r in rows
        ]
    }
