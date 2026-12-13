"""SkyGuard AI API: predict drone flight health from telemetry."""

import joblib
import numpy as np
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# This folder, so the model loads no matter which directory the server is started from.
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "skyguard_model.pkl"

# Load once at startup, not on every request.
model = joblib.load(MODEL_PATH)

# Short advice for each predicted class.
RECOMMENDATIONS = {
    "Healthy": "The drone looks healthy and is safe to fly.",
    "Motor Fault": "Inspect the motors, propellers, and bearings before flying.",
    "Battery Fault": "Replace or recharge the battery and check the connections before flying.",
}

app = FastAPI(title="SkyGuard AI")

# Let any website call this API from a browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Telemetry(BaseModel):
    """One drone reading. Values outside these ranges are rejected."""

    vibration: float = Field(..., ge=0, le=20)
    temperature: float = Field(..., ge=-20, le=150)
    voltage: float = Field(..., ge=0, le=30)
    current: float = Field(..., ge=0, le=100)
    rpm: float = Field(..., ge=0, le=15000)


def risk_level_for(health_score):
    """Turn the Healthy probability into a simple risk label."""
    if health_score >= 75:
        return "Low"
    if health_score >= 40:
        return "Medium"
    return "High"


@app.get("/")
def root():
    return {"message": "SkyGuard AI API is running."}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict")
def predict(reading: Telemetry):
    # One row, columns in the training order.
    features = np.array(
        [[reading.vibration, reading.temperature, reading.voltage, reading.current, reading.rpm]]
    )

    predicted_class = model.predict(features)[0]
    class_probabilities = model.predict_proba(features)[0]

    # model.classes_ is the column order of predict_proba, not a fixed list.
    probabilities = {
        class_name: round(float(probability), 3)
        for class_name, probability in zip(model.classes_, class_probabilities)
    }

    healthy_probability = probabilities["Healthy"]
    health_score = int(round(healthy_probability * 100))

    return {
        "prediction": predicted_class,
        "health_score": health_score,
        "risk_level": risk_level_for(health_score),
        "probabilities": probabilities,
        "recommendation": RECOMMENDATIONS[predicted_class],
    }
