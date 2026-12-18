# SkyGuard AI — Drone Flight Health & Crash Predictor

> Predict whether a drone is **Healthy**, has a **Motor Fault** or a **Battery Fault** from five telemetry readings, get a **0–100 health score**, a risk level and a plain-language recommendation.

| | |
|---|---|
| **Live app** | https://skyguard-ai-rho.vercel.app |
| **AI service (FastAPI docs)** | https://skyguard-api-kappa.vercel.app/docs |
| **Repository** | https://github.com/70177932-nadeem/skyguard-ai.git|
| **Author** | Muhammad Nadeem Ilyas — BS Robotics & AI, University of Lahore |
| **Course** | Introduction to Artificial Intelligence — semester project |

## Test account (for the evaluator)

| Role | Email | Password |
|---|---|---|
| User | `demo@skyguard.app` | `Demo@12345` |
| Admin | provided in the submission form | provided in the submission form |

The demo user already has a few sample predictions so History and the Dashboard are not empty.

---

## 1. Problem and target users

Drone pilots and maintenance technicians usually notice a failing motor or a weak battery **after** something goes wrong. Flight controllers already record vibration, temperature, battery voltage, current and motor RPM, but reading these logs by eye is slow and needs experience.

**SkyGuard AI** turns those five numbers into a clear answer: is the drone safe to fly, and if not, what should be inspected first?

*Primary users:* drone hobbyists, university robotics labs, small drone service teams.
*Beginners* can use example values, live "Normal / Warning / High risk" labels and help texts. *Advanced users* can enter real readings from their flight logs.

## 2. Features

- Register, login, logout (passwords hashed, protected pages, session survives refresh)
- **Prediction workspace**: five sliders with number boxes, status labels, help text, example buttons and a "Simulate flight" button
- **AI result card**: predicted class, health score, risk badge, class probabilities and a recommendation
- **My Drones**: create, view, edit and delete drones; every record belongs to one user
- **History**: paginated list of past predictions with filters, details and delete
- **Dashboard**: totals, average and latest health score, trend chart and class distribution chart
- **Admin area**: platform statistics, all users, all predictions (role-based access)
- Per-user limit of **20 predictions per day**, server-side validation, friendly error and empty states
- Responsive dark UI that works on a 360 px phone

## 3. Architecture

```mermaid
flowchart LR
    U[User browser] -->|HTTPS| W[Next.js app on Vercel<br/>pages + Node.js API routes]
    W -->|login, validation, limits| DB[(MongoDB Atlas<br/>users, drones, predictions)]
    W -->|POST /predict| F[FastAPI service on Vercel<br/>Random Forest model]
    F -->|prediction, score, probabilities| W
```

The browser never talks to the AI service or the database directly. All secrets live in server-side environment variables.

## 4. The AI pipeline

Every prediction goes through the same steps (`web/app/api/predictions/route.js`):

1. **Authenticate** the user (session cookie)
2. **Validate** the five readings with Zod (type and range)
3. **Check ownership** of the selected drone and the **daily limit** (20)
4. **Call the FastAPI service** (`/predict`, 45 s timeout)
5. **Verify** the response with a schema before trusting it
6. **Store** the readings and result in MongoDB with the user id
7. **Present** the result as a designed card, with a note that this is a prototype

If the AI service is down, the user sees a friendly message and nothing is saved.

**Health score** = probability of the *Healthy* class × 100.
**Risk level:** 75–100 Low · 40–74 Medium · 0–39 High.

## 5. Model and dataset

### Dataset (simulated, physics-based)

No public dataset with vibration, temperature, voltage, current and RPM recorded together for a labelled drone fault was found. The dataset is therefore **simulated** by `ml_model/generate_dataset_v2.py`. It is **not** recorded from a real drone.

The simulation is a small physical model of a 1.0–1.8 kg quadcopter with a 4S LiPo battery:

- thrust ∝ rpm², mechanical power ∝ rpm³
- battery voltage sags under load: `V = V_open − I · R_internal`, with `I = P / V`
- motor temperature rises with lost power using a first-order heating model
- vibration combines frame noise, wind, propeller imbalance (grows with rpm²) and bearing/winding noise
- three fault families per class: bearing wear, damaged propeller, winding fault (**Motor Fault**); high internal resistance, weak cell, deep discharge (**Battery Fault**)
- fault severity is random from mild to strong, so mild faults overlap with Healthy

| Class | Rows |
|---|---|
| Healthy | 3000 |
| Motor Fault | 1500 |
| Battery Fault | 1500 |

All constants are assumed typical values (see the top of the script). `ml_model/drone_data_v1_simple.csv` is the first, simpler version made from plain normal distributions, kept for comparison.

### Model

Random Forest (`n_estimators=200`, `max_depth=12`), stratified 80/20 split, `random_state=42`. Scikit-learn versions are pinned in `api_service/requirements.txt` so the saved `.pkl` loads correctly in production.

| Class | Precision | Recall | F1 |
|---|---|---|---|
| Battery Fault | 0.95 | 0.72 | 0.82 |
| Healthy | 0.81 | 0.96 | 0.88 |
| Motor Fault | 0.92 | 0.81 | 0.87 |

**Overall accuracy: 86.4 %** on the held-out test set (1200 rows).
Feature importance: voltage 0.365 · vibration 0.289 · temperature 0.164 · rpm 0.103 · current 0.079.

![Confusion matrix](ml_model/confusion_matrix.png)
![Feature importance](ml_model/feature_importance.png)
![Simulated distributions](ml_model/dataset_distributions.png)

### Honest limitations

- The data is simulated, so this accuracy shows that the pipeline works. It is **not** the accuracy on real drones.
- Mild battery faults look like a low-charge healthy battery, which is why Battery Fault recall is 72 %.
- The Normal / Warning / High risk labels on the sliders come from the simulated training data, not from a manufacturer standard.
- This is a prototype and **not a replacement for a professional inspection**.

## 6. Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router), React, Tailwind CSS |
| Backend | Node.js (Next.js route handlers) |
| Database | MongoDB Atlas with Mongoose |
| Authentication | bcryptjs password hashing, signed JWT (jose) in an httpOnly cookie |
| Validation | Zod |
| AI service | Python, scikit-learn Random Forest, FastAPI |
| Hosting | Vercel (website) and Vercel Python runtime (FastAPI) |

## 7. Repository structure

```
skyguard-ai/
├── README.md
├── ml_model/        dataset generator, training script, model, charts
├── api_service/     FastAPI service (main.py, requirements.txt, model .pkl)
├── web/             Next.js application (app/, components/, lib/, models/)
└── docs/            report figures and screenshots
```

## 8. Main API routes (Next.js)

| Method | Route | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Account and session | Public / user |
| GET | `/api/auth/me` | Current user | User |
| GET, POST | `/api/drones` | List / create drones | User (own data) |
| GET, PUT, DELETE | `/api/drones/[id]` | One drone | Owner only |
| GET, POST | `/api/predictions` | History / run a prediction | User (own data) |
| GET, DELETE | `/api/predictions/[id]` | One prediction | Owner only |
| GET | `/api/stats` | Dashboard numbers | User (own data) |
| GET, DELETE | `/api/admin/...` | Platform stats, users, predictions | Admin only |

FastAPI: `GET /health`, `POST /predict` (interactive docs at `/docs`).

## 9. Security

- Passwords hashed with bcrypt (cost 10), never returned by any API
- Session token in an `httpOnly` cookie
- Every query filters by the logged-in user's id; opening another user's record returns 404
- Server-side validation on every endpoint, no stack traces returned
- Daily AI usage limit per user
- Admin role is decided only on the server from `ADMIN_EMAILS`
- No secrets in the repository (`.env*` files are ignored, `.env.example` lists names only)

## 10. Run locally

You need Node.js 20+, Python 3.12 and a MongoDB Atlas connection string.

```bash
# 1. AI service
cd api_service
python -m venv ../venv
../venv/Scripts/activate          # Windows
pip install -r requirements.txt
uvicorn main:app --reload         # http://127.0.0.1:8000

# 2. Website (new terminal)
cd web
npm install
# create web/.env.local from web/.env.example and fill in the values
npm run dev                       # http://localhost:3000
```

Retrain the model (optional):

```bash
cd ml_model
python generate_dataset_v2.py     # creates drone_data.csv
python train_model.py             # creates skyguard_model.pkl
# copy skyguard_model.pkl into api_service/
```

### Environment variables (`web/.env.local`)

| Name | Meaning |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `AUTH_SECRET` | Long random string used to sign session tokens |
| `FASTAPI_URL` | Base URL of the FastAPI service |
| `ADMIN_EMAILS` | Comma-separated emails that receive the admin role |

## 11. Screenshots

| Landing | Prediction |
|---|---|
| ![Landing](docs/screenshots/landing.png) | ![Prediction](docs/screenshots/predict.png) |

| Dashboard | Admin |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Admin](docs/screenshots/admin.png) |

## 12. Future work

- Train on real flight logs (for example ArduPilot or PX4 logs) and report real-world accuracy
- CSV upload of whole flight logs with per-flight trend analysis
- Direct MAVLink telemetry integration
- Explanation of the result in plain language with a language model

## 13. Use of AI tools (declaration)

- **Antigravity IDE (Gemini)** was used to generate most of the Next.js code from written prompts.
- **Claude (Anthropic)** was used for planning, debugging help, the dataset simulation script and drafting documentation.
- All generated code was run, tested and reviewed by the author, who is responsible for it.

## 14. Credits

Next.js, React, Tailwind CSS, Mongoose, Zod, bcryptjs, jose, FastAPI, scikit-learn, pandas, numpy, matplotlib. The dataset is simulated by the author's own script.
