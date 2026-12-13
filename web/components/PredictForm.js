// Client component for entering drone telemetry, running AI predictions, and viewing results.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Configuration for each of the 5 telemetry sliders and number inputs.
const TELEMETRY_FIELDS = [
  {
    key: "vibration",
    label: "Vibration",
    unit: "mm/s",
    min: 0,
    max: 5,
    step: 0.01,
  },
  {
    key: "temperature",
    label: "Temperature",
    unit: "°C",
    min: 15,
    max: 110,
    step: 1,
  },
  {
    key: "voltage",
    label: "Voltage",
    unit: "V",
    min: 10,
    max: 17,
    step: 0.1,
  },
  {
    key: "current",
    label: "Current",
    unit: "A",
    min: 2,
    max: 60,
    step: 0.1,
  },
  {
    key: "rpm",
    label: "RPM",
    unit: "RPM",
    min: 1500,
    max: 8000,
    step: 50,
  },
];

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

// Badge color classes mapped to each risk level.
const RISK_BADGE_STYLES = {
  Low: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  Medium: "border-yellow-500/40 bg-yellow-500/15 text-yellow-300",
  High: "border-red-500/40 bg-red-500/15 text-red-300",
};

export default function PredictForm() {
  const router = useRouter();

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

  // Validate inputs and send the telemetry payload to POST /api/predictions.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const payload = {};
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
      {/* Page header */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
          AI Diagnostics
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
          New Telemetry Prediction
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Adjust sensor readings or load a sample scenario to analyze drone health.
        </p>
      </div>

      {/* Error banner (including 429 daily limit and 502 service busy messages) */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Telemetry input form */}
        <section className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-4 shadow-2xl sm:p-6 lg:col-span-7">
          {/* Example preset buttons */}
          <div className="mb-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
              Load Example Values
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.values)}
                  className="rounded-xl border border-slate-700 bg-[#071124] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-300 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Optional drone selector */}
            <div>
              <label
                htmlFor="drone-select"
                className="mb-1.5 block text-sm font-medium text-slate-300"
              >
                Drone <span className="text-xs text-slate-400">(optional)</span>
              </label>
              <select
                id="drone-select"
                value={selectedDroneId}
                onChange={(e) => setSelectedDroneId(e.target.value)}
                disabled={loadingDrones}
                className="w-full rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60"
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

                return (
                  <div
                    key={field.key}
                    className="rounded-xl border border-slate-800 bg-[#071124] p-3.5"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <label
                        htmlFor={`${field.key}-number`}
                        className="text-sm font-medium text-slate-200"
                      >
                        {field.label}{" "}
                        <span className="text-xs text-slate-400">
                          ({field.unit})
                        </span>
                      </label>
                      <span className="text-xs text-slate-400">
                        {field.min} – {field.max}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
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
                        className="h-2 min-w-0 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
                      />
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
                        className="w-24 shrink-0 rounded-lg border border-slate-700 bg-[#0d1b36] px-2.5 py-1.5 text-right text-sm font-medium text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Running AI Prediction..." : "Run Prediction"}
            </button>
          </form>
        </section>

        {/* Prediction result card */}
        <section className="min-w-0 space-y-4 lg:col-span-5">
          {result ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                      Diagnostic Result
                    </p>
                    <h2 className="mt-1 break-words text-2xl font-bold text-white">
                      {result.prediction}
                    </h2>
                  </div>

                  {/* Color-coded risk level badge */}
                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                      RISK_BADGE_STYLES[result.riskLevel] ||
                      "border-slate-600 bg-slate-800 text-slate-200"
                    }`}
                  >
                    {result.riskLevel} Risk
                  </span>
                </div>

                {/* Health score big number */}
                <div className="mt-5 rounded-xl border border-slate-800 bg-[#071124] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Health Score
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-5xl font-bold tracking-tight text-cyan-400">
                      {result.healthScore}
                    </span>
                    <span className="text-sm font-medium text-slate-400">
                      / 100
                    </span>
                  </div>
                </div>

                {/* Class probability bars */}
                <div className="mt-5 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Class Probabilities
                  </p>
                  {probabilityEntries.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-slate-200">
                          {item.label}
                        </span>
                        <span className="shrink-0 font-semibold text-cyan-300">
                          {item.percent}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#071124]">
                        <div
                          className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Actionable recommendation */}
                <div className="mt-5 rounded-xl border border-slate-800 bg-[#071124] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                    Recommendation
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                    {result.recommendation}
                  </p>
                </div>
              </div>

              {/* Prototype disclaimer directly under the result */}
              <p className="rounded-xl border border-slate-800 bg-[#0d1b36] px-4 py-3 text-xs leading-relaxed text-slate-400">
                Prototype trained on simulated data. Not a replacement for a
                professional inspection.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 text-center shadow-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                Prediction Output
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Submit telemetry readings on the left to view the predicted fault
                status, health score, risk level, and maintenance recommendation.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
