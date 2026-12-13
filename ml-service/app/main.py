"""
QNX RoboGuard Python AI/ML Prediction Service (FastAPI + Scikit-learn)
"""
import json
import os
from contextlib import asynccontextmanager
from typing import Dict, List
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "rf_motor_model.joblib")
EVAL_PATH = os.path.join(BASE_DIR, "models", "model_evaluation.json")

CATEGORY_TO_CONDITION = {
    "Nominal Operation": ("NORMAL", "INFO", 95),
    "Early Bearing Wear": ("WARNING", "WARNING", 72),
    "Thermal Overload": ("WARNING", "WARNING", 68),
    "Electrical Overcurrent": ("ABNORMAL", "WARNING", 58),
    "Rotor / Speed Instability": ("ABNORMAL", "WARNING", 55),
    "Critical Multi-Fault": ("CRITICAL", "CRITICAL", 28),
}

state: Dict = {"bundle": None, "evaluation": None}


def load_artifacts():
    if os.path.exists(MODEL_PATH):
        state["bundle"] = joblib.load(MODEL_PATH)
    if os.path.exists(EVAL_PATH):
        with open(EVAL_PATH, "r", encoding="utf-8") as f:
            state["evaluation"] = json.load(f)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_artifacts()
    yield


app = FastAPI(
    title="QNX RoboGuard ML Prediction Service",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins_raw = os.getenv("ALLOWED_ORIGINS", "*").strip()
allowed_origins = (
    ["*"]
    if allowed_origins_raw == "*"
    else [o.strip().rstrip("/") for o in allowed_origins_raw.split(",") if o.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SensorInput(BaseModel):
    vibration: float = Field(..., ge=0.0, le=100.0, description="Vibration in mm/s")
    temperature: float = Field(..., ge=-40.0, le=250.0, description="Temperature in °C")
    speed: float = Field(..., ge=0.0, le=10000.0, description="Speed in RPM")
    current: float = Field(..., ge=0.0, le=500.0, description="Current in A")


@app.get("/health")
def health():
    return {
        "status": "ONLINE" if state["bundle"] is not None else "MODEL_NOT_LOADED",
        "modelLoaded": state["bundle"] is not None,
        "modelVersion": state["bundle"]["model_version"] if state["bundle"] else None,
    }


@app.get("/model-info")
def model_info():
    if state["evaluation"] is None:
        raise HTTPException(
            status_code=503,
            detail="Model evaluation report not found. Run scripts/train_model.py first.",
        )
    return state["evaluation"]


@app.post("/predict")
def predict(sensor: SensorInput):
    bundle = state["bundle"]
    if bundle is None:
        raise HTTPException(
            status_code=503,
            detail="ML model is not loaded. Run scripts/train_model.py first.",
        )

    model = bundle["model"]
    features = bundle["features"]
    baseline = bundle["baseline_stats"]
    importances = bundle["feature_importances"]

    vals = {
        "vibration": sensor.vibration,
        "temperature": sensor.temperature,
        "speed": sensor.speed,
        "current": sensor.current,
    }
    X = pd.DataFrame([[vals[f] for f in features]], columns=features)
    probs = model.predict_proba(X)[0]
    classes = model.classes_
    best_idx = int(np.argmax(probs))
    fault_category = str(classes[best_idx])
    confidence = round(float(probs[best_idx]), 4)

    condition, severity, base_health = CATEGORY_TO_CONDITION.get(
        fault_category, ("ABNORMAL", "WARNING", 60)
    )

    # Adjust health score smoothly using confidence and class
    if condition == "NORMAL":
        health_score = int(round(85 + confidence * 15))
    elif condition == "CRITICAL":
        health_score = int(round(max(10, 45 - confidence * 25)))
    else:
        health_score = int(round(max(40, min(79, base_health + (1 - confidence) * 10))))

    # Compute per-feature contribution & impact
    contributions: List[Dict] = []
    for feat in features:
        val = vals[feat]
        mean = baseline[feat]["mean"]
        std = max(0.01, baseline[feat]["std"])
        z = abs(val - mean) / std
        impact = "critical" if z >= 4.0 else "elevated" if z >= 2.0 else "normal"
        contributions.append(
            {
                "feature": feat,
                "value": round(val, 2),
                "importance": importances[feat],
                "impact": impact,
            }
        )

    contributions.sort(key=lambda x: x["importance"], reverse=True)

    return {
        "predictedCondition": condition,
        "faultCategory": fault_category,
        "severity": severity,
        "confidence": confidence,
        "healthScore": health_score,
        "featureContributions": contributions,
        "modelVersion": bundle["model_version"],
    }
