# SkyGuard AI

University project that predicts drone flight health from telemetry.

## Goal

SkyGuard reads live drone telemetry and predicts one of two states:

- **Healthy** — the drone is flying normally
- **Motor/Battery Fault** — a motor or battery problem is likely

The model uses these signals:

- Vibration
- Temperature
- Battery voltage
- Current
- RPM

## Tech stack

| Part | Technology |
| --- | --- |
| Machine learning | Python, scikit-learn (Random Forest) |
| Prediction API | FastAPI |
| Web app | Laravel |
| Database | MySQL |

## Folder structure

```
SkyGuard/
├── ml_model/       # Train and save the Random Forest model
├── api_service/    # FastAPI service that serves predictions
└── README.md
```

The Laravel web app and MySQL database will sit alongside these folders as the project grows.
