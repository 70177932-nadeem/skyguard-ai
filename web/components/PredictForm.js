// Client component for entering drone telemetry, running AI predictions, and viewing results.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BeginnerPredictMode from "@/components/BeginnerPredictMode";
import ScoreRing from "@/components/ScoreRing";
import TelemetryGuideBox from "@/components/TelemetryGuideBox";
import {
  Badge,
  Button,
  Card,
  RISK_BADGE_CLASSES,
  getClassBarColor,
  getRiskBadgeVariant,
  inputClassName,
  labelClassName,
} from "@/components/ui";

// Configuration for each telemetry slider: range, beginner help text, and warning zones.
const TELEMETRY_FIELDS = [
  {
    key: "vibration",
    label: "Vibration",
    unit: "g",
    min: 0,
    max: 5,
    step: 0.01,
    whatItIs: "How much the drone shakes. A healthy drone shakes very little.",
    whereToFind:
      "Flight controller log (VIBE graph in Mission Planner or QGroundControl).",
    zones: { direction: "high", normalMax: 1.0, warningMax: 1.5 },
  },
  {
    key: "temperature",
    label: "Temperature",
    unit: "°C",
    min: 15,
    max: 110,
    step: 1,
    whatItIs: "How hot the motor or ESC is.",
    whereToFind:
      "ESC or motor temperature sensor, or an infrared thermometer after landing.",
    zones: { direction: "high", normalMax: 62, warningMax: 75 },
  },
  {
    key: "voltage",
    label: "Battery voltage",
    unit: "V",
    min: 10,
    max: 17,
    step: 0.1,
    whatItIs:
      "How much charge the battery has. Lower voltage means a weaker battery.",
    whereToFind: "Battery checker, power module or flight controller log.",
    zones: { direction: "low", normalMin: 14.0, warningMin: 13.2 },
  },
  {
    key: "current",
    label: "Current",
    unit: "A",
    min: 2,
    max: 60,
    step: 0.1,
    whatItIs: "How hard the motors are working and how much power they use.",
    whereToFind: "Power module or flight controller log.",
    zones: { direction: "high", normalMax: 30, warningMax: 35 },
  },
  {
    key: "rpm",
    label: "RPM",
    unit: "RPM",
    min: 1500,
    max: 8000,
    step: 50,
    whatItIs: "How fast the motors spin.",
    whereToFind: "ESC telemetry (BLHeli or DShot) or flight controller log.",
    zones: { direction: "low", normalMin: 4800, warningMin: 4500 },
  },
];

// Realistic base ranges and noise amplitudes for the "Simulate flight" button.
const SIMULATION_SCENARIOS = [
  {
    // Healthy flight readings
    vibration: [0.5, 1.1, 0.12],
    temperature: [36, 50, 3],
    voltage: [14.9, 16.2, 0.2],
    current: [13, 20.5, 1.0],
    rpm: [5150, 6200, 150],
  },
  {
    // Motor-fault-like readings (high shake, heat, and current; lower RPM)
    vibration: [2.1, 3.6, 0.25],
    temperature: [66, 92, 4],
    voltage: [14.6, 15.6, 0.2],
    current: [26.5, 40, 2.0],
    rpm: [4000, 4750, 150],
  },
  {
    // Battery-fault-like readings (low voltage, slightly elevated load)
    vibration: [0.6, 1.25, 0.12],
    temperature: [46, 60, 3],
    voltage: [12.0, 13.6, 0.25],
    current: [21.5, 27.5, 1.5],
    rpm: [4650, 5050, 100],
  },
];

// Styles for the live zone status pill shown next to each input value.
const STATUS_STYLES = {
  normal: "border-success/30 bg-success/10 text-[#0B7A46]",
  warning: "border-warning/35 bg-warning/12 text-[#A86200]",
  highRisk: "border-danger/30 bg-danger/10 text-[#C42B2B]",
  empty: "border-border bg-background text-muted",
};

// Returns the live status label and color classes for a single field reading.
function getFieldStatus(field, rawValue) {
  const num = Number(rawValue);
  if (rawValue === "" || !Number.isFinite(num)) {
    return { label: "—", className: STATUS_STYLES.empty };
  }

  const { zones } = field;
  if (zones.direction === "high") {
    if (num <= zones.normalMax) {
      return { label: "Normal", className: STATUS_STYLES.normal };
    }
    if (num <= zones.warningMax) {
      return { label: "Warning", className: STATUS_STYLES.warning };
    }
    return { label: "High risk", className: STATUS_STYLES.highRisk };
  }

  // Lower values are worse (battery voltage and motor RPM).
  if (num >= zones.normalMin) {
    return { label: "Normal", className: STATUS_STYLES.normal };
  }
  if (num >= zones.warningMin) {
    return { label: "Warning", className: STATUS_STYLES.warning };
  }
  return { label: "High risk", className: STATUS_STYLES.highRisk };
}

// Picks a random number inside [baseMin, baseMax] + noise, clamped and snapped to field.step.
function generateFieldReading(field, [baseMin, baseMax, noise]) {
  const base = baseMin + Math.random() * (baseMax - baseMin);
  const jitter = (Math.random() * 2 - 1) * noise;
  const clamped = Math.min(field.max, Math.max(field.min, base + jitter));
  const stepped = Math.round(clamped / field.step) * field.step;
  const decimals = field.step < 1 ? String(field.step).split(".")[1]?.length || 0 : 0;
  return Number(stepped.toFixed(decimals));
}

// Preset example readings for quick testing.
const PRESETS = [
  {
    label: "Healthy",
    values: {
      vibration: 0.8,
      temperature: 45,
      voltage: 15.2,
      current: 18,
      rpm: 5500,
    },
  },
  {
    label: "Motor fault",
    values: {
      vibration: 2.5,
      temperature: 75,
      voltage: 15.0,
      current: 30,
      rpm: 4400,
    },
  },
  {
    label: "Battery fault",
    values: {
      vibration: 1.0,
      temperature: 55,
      voltage: 13.0,
      current: 24,
      rpm: 4900,
    },
  },
];

export default function PredictForm() {
  const router = useRouter();

  // Mode toggle ("beginner" by default, or "advanced" for manual sliders).
  const [mode, setMode] = useState("beginner");

  // Store input values as strings/numbers so typing in the number box feels natural.
  const [readings, setReadings] = useState({
    vibration: 0.8,
    temperature: 45,
    voltage: 15.2,
    current: 18,
    rpm: 5500,
  });

  // Drone dropdown state loaded from /api/drones.
  const [drones, setDrones] = useState([]);
  const [loadingDrones, setLoadingDrones] = useState(true);
  const [selectedDroneId, setSelectedDroneId] = useState("");

  // Request, error, and prediction result state.
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // Load the user's drones for the optional dropdown when the page opens.
  useEffect(() => {
    let active = true;

    async function loadDrones() {
      setLoadingDrones(true);
      try {
        const response = await fetch("/api/drones", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        const data = await response.json().catch(() => ({}));
        if (active && response.ok && Array.isArray(data.drones)) {
          setDrones(data.drones);
        }
      } catch {
        // Keep the form usable even if optional drone loading fails.
      } finally {
        if (active) {
          setLoadingDrones(false);
        }
      }
    }

    loadDrones();
    return () => {
      active = false;
    };
  }, [router]);

  // Update a single field from the range slider.
  function handleSliderChange(key, value) {
    setReadings((prev) => ({
      ...prev,
      [key]: Number(value),
    }));
  }

  // Update a single field from the number input while allowing temporary empty text.
  function handleNumberChange(key, rawValue) {
    setReadings((prev) => ({
      ...prev,
      [key]: rawValue === "" ? "" : rawValue,
    }));
  }

  // Fill all 5 inputs from one of the preset example buttons.
  function applyPreset(presetValues) {
    setReadings({ ...presetValues });
    setError("");
  }

  // Fill all 5 inputs with a randomly chosen realistic flight scenario plus small noise.
  function handleSimulateFlight() {
    const scenario =
      SIMULATION_SCENARIOS[
        Math.floor(Math.random() * SIMULATION_SCENARIOS.length)
      ];
    const simulated = {};
    for (const field of TELEMETRY_FIELDS) {
      simulated[field.key] = generateFieldReading(field, scenario[field.key]);
    }
    setReadings(simulated);
    setError("");
  }

  // Switch between Beginner and Advanced modes and reset stale results/errors.
  function handleModeChange(nextMode) {
    setMode(nextMode);
    setError("");
    setResult(null);
  }

  // Send a telemetry payload to POST /api/predictions (used by both modes).
  async function submitPrediction(payload) {
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429) {
          setError(data.error || "Daily limit reached");
        } else {
          setError(
            data.error || "Unable to run prediction right now. Please try again."
          );
        }
        return;
      }

      setResult(data);
    } catch {
      setError("Network error while contacting the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Validate inputs and send the telemetry payload to POST /api/predictions.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const payload = { source: "manual" };
    for (const field of TELEMETRY_FIELDS) {
      const raw = readings[field.key];
      const num = Number(raw);
      if (raw === "" || !Number.isFinite(num)) {
        setError(`Please enter a valid number for ${field.label}.`);
        return;
      }
      payload[field.key] = num;
    }

    if (selectedDroneId) {
      payload.droneId = selectedDroneId;
    }

    await submitPrediction(payload);
  }

  // Convert probabilities object values (0..1 or 0..100) into clean 0..100 percentages.
  const probabilityEntries = result?.probabilities
    ? Object.entries(result.probabilities).map(([label, value]) => {
        const numeric = typeof value === "number" ? value : Number(value) || 0;
        const percent = numeric <= 1 ? numeric * 100 : numeric;
        const clamped = Math.max(0, Math.min(100, percent));
        return {
          label: label.replace(/_/g, " "),
          percent: Math.round(clamped * 10) / 10,
        };
      })
    : [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      {/* Page header with Beginner / Advanced mode switch */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              AI Diagnostics
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-text sm:text-3xl">
              New Telemetry Prediction
            </h1>
            <p className="mt-1 text-sm text-muted">
              {mode === "beginner"
                ? "Answer 4 simple questions for a quick pre-flight check."
                : "Adjust sensor readings or load a sample scenario to analyze drone health."}
            </p>
          </div>

          {/* Two-button mode switch */}
          <div
            role="group"
            aria-label="Prediction mode"
            className="grid w-full grid-cols-2 gap-1.5 rounded-full border border-border bg-background p-1 sm:w-auto sm:shrink-0"
          >
            <button
              type="button"
              aria-pressed={mode === "beginner"}
              onClick={() => handleModeChange("beginner")}
              className={`min-h-[40px] cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition ${
                mode === "beginner"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted hover:text-text"
              }`}
            >
              Beginner
            </button>
            <button
              type="button"
              aria-pressed={mode === "advanced"}
              onClick={() => handleModeChange("advanced")}
              className={`min-h-[40px] cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition ${
                mode === "advanced"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted hover:text-text"
              }`}
            >
              Advanced
            </button>
          </div>
        </div>
      </Card>

      {/* Error banner (including 429 daily limit and 502 service busy messages) */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-[#B42318]"
        >
          {error}
        </div>
      )}

      {mode === "beginner" ? (
        <BeginnerPredictMode
          drones={drones}
          loadingDrones={loadingDrones}
          selectedDroneId={selectedDroneId}
          onSelectDrone={setSelectedDroneId}
          submitting={submitting}
          result={result}
          riskBadgeStyles={RISK_BADGE_CLASSES}
          onSubmit={submitPrediction}
          onValidationError={setError}
          onSwitchToAdvanced={() => handleModeChange("advanced")}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Telemetry input form */}
          <Card className="min-w-0 p-4 sm:p-6 lg:col-span-7">
            {/* Collapsible beginner guide */}
            <TelemetryGuideBox />

            {/* Example preset buttons and random flight simulator */}
            <div className="mb-5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted">
                  Load Example Values
                </p>
                <Button
                  type="button"
                  variant="orangeOutline"
                  size="xs"
                  onClick={handleSimulateFlight}
                >
                  Simulate flight
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => applyPreset(preset.values)}
                    className="py-2"
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Optional drone selector */}
              <div>
                <label htmlFor="drone-select" className={labelClassName}>
                  Drone <span className="text-xs font-normal text-muted">(optional)</span>
                </label>
                <select
                  id="drone-select"
                  value={selectedDroneId}
                  onChange={(e) => setSelectedDroneId(e.target.value)}
                  disabled={loadingDrones}
                  className={inputClassName}
                >
                  <option value="">
                    {loadingDrones
                      ? "Loading your drones..."
                      : "No drone selected (optional)"}
                  </option>
                  {drones.map((drone) => (
                    <option key={drone.id} value={drone.id}>
                      {drone.model ? `${drone.name} (${drone.model})` : drone.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Five synchronized range sliders and number boxes */}
              <div className="space-y-4">
                {TELEMETRY_FIELDS.map((field) => {
                  const rawVal = readings[field.key];
                  const parsedNum = Number(rawVal);
                  // Keep the slider position valid even while the user clears the number box.
                  const sliderVal =
                    rawVal !== "" && Number.isFinite(parsedNum)
                      ? Math.min(field.max, Math.max(field.min, parsedNum))
                      : field.min;
                  // Compute live Normal / Warning / High risk badge from current input value.
                  const status = getFieldStatus(field, rawVal);
                  const sliderPercent = Math.max(
                    0,
                    Math.min(
                      100,
                      ((sliderVal - field.min) / (field.max - field.min)) * 100
                    )
                  );

                  return (
                    <div
                      key={field.key}
                      className="rounded-xl border border-border bg-background/70 p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`${field.key}-number`}
                          className="text-sm font-semibold text-text"
                        >
                          {field.label}{" "}
                          <span className="text-xs font-normal text-muted">
                            ({field.unit})
                          </span>
                        </label>
                        <span className="shrink-0 text-xs text-muted">
                          {field.min} – {field.max}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap sm:gap-3">
                        <input
                          id={`${field.key}-slider`}
                          aria-label={`${field.label} slider`}
                          type="range"
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={sliderVal}
                          onChange={(e) =>
                            handleSliderChange(field.key, e.target.value)
                          }
                          style={{
                            background: `linear-gradient(to right, var(--primary) ${sliderPercent}%, rgba(255, 107, 26, 0.22) ${sliderPercent}%)`,
                          }}
                          className="h-3.5 min-w-[160px] flex-1 cursor-pointer appearance-none rounded-full accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-moz-range-progress]:h-3.5 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-primary [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-surface [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:shadow-[0_2px_8px_rgba(255,107,26,0.45)] [&::-moz-range-track]:h-3.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-primary/25 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-surface [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_2px_8px_rgba(255,107,26,0.45)]"
                        />
                        <div className="flex shrink-0 items-center gap-2">
                          <input
                            id={`${field.key}-number`}
                            name={field.key}
                            type="number"
                            min={field.min}
                            max={field.max}
                            step={field.step}
                            required
                            value={rawVal}
                            onChange={(e) =>
                              handleNumberChange(field.key, e.target.value)
                            }
                            className="w-20 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-right text-sm font-semibold text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 sm:w-24"
                          />
                          <span
                            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </div>
                      </div>

                      {/* Beginner-friendly help text */}
                      <div className="mt-2.5 space-y-1 border-t border-border/80 pt-2 text-xs leading-relaxed text-muted">
                        <p>
                          <span className="font-semibold text-text/85">
                            What it is:
                          </span>{" "}
                          {field.whatItIs}
                        </p>
                        <p>
                          <span className="font-semibold text-text/85">
                            Where to find it:
                          </span>{" "}
                          {field.whereToFind}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? "Running AI Prediction..." : "Run Prediction"}
              </Button>
            </form>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Zones come from the 5th to 95th percentile of the simulated training
              data, not a manufacturer standard.
            </p>
          </Card>

          {/* Prediction result card */}
          <section className="min-w-0 space-y-4 lg:col-span-5">
            {result ? (
              <div className="space-y-4">
                <Card className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                        Diagnostic Result
                      </p>
                      <h2 className="mt-1 break-words text-2xl font-extrabold text-text">
                        {result.prediction}
                      </h2>
                    </div>

                    {/* Color-coded risk level badge */}
                    <Badge
                      variant={getRiskBadgeVariant(result.riskLevel)}
                      className="shrink-0"
                    >
                      {result.riskLevel} Risk
                    </Badge>
                  </div>

                  {/* Large animated health score ring */}
                  <div className="mt-5 flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background/80 p-5 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                      Health Score
                    </p>
                    <ScoreRing
                      score={result.healthScore}
                      size={140}
                      strokeWidth={11}
                      ariaLabel="Predicted health score"
                    />
                  </div>

                  {/* Class probability bars */}
                  <div className="mt-5 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                      Class Probabilities
                    </p>
                    {probabilityEntries.map((item) => (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold text-text">
                            {item.label}
                          </span>
                          <span className="shrink-0 font-bold text-primary-dark">
                            {item.percent}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full border border-border/60 bg-background">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${getClassBarColor(
                              item.label
                            )}`}
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Actionable recommendation */}
                  <div className="mt-5 rounded-xl border border-border bg-background/80 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                      Recommendation
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-text">
                      {result.recommendation}
                    </p>
                  </div>
                </Card>

                {/* Prototype disclaimer directly under the result */}
                <Card className="px-4 py-3 text-xs leading-relaxed text-muted shadow-xs">
                  Prototype trained on simulated data. Not a replacement for a
                  professional inspection.
                </Card>
              </div>
            ) : (
              <Card className="p-6 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  Prediction Output
                </p>
                <p className="mt-2 text-sm text-muted">
                  Submit telemetry readings on the left to view the predicted fault
                  status, health score, risk level, and maintenance recommendation.
                </p>
              </Card>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
