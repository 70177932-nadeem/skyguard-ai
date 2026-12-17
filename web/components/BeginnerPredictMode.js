// Beginner-friendly 4-question drone check form and simple result card.
"use client";

import { useState } from "react";

// Plain-language questions mapped to estimated telemetry values for the AI model.
const BEGINNER_QUESTIONS = [
  {
    id: "shake",
    question: "How much does the drone shake in the air?",
    options: [
      {
        id: "smooth",
        label: "Barely, it looks smooth",
        values: { vibration: 0.6 },
      },
      {
        id: "bit-more",
        label: "A bit more than usual",
        values: { vibration: 1.2 },
      },
      {
        id: "rough",
        label: "A lot, it looks rough",
        values: { vibration: 2.2 },
      },
    ],
  },
  {
    id: "heat",
    question: "How warm are the motors right after landing?",
    options: [
      {
        id: "warm",
        label: "Warm, normal",
        values: { temperature: 45 },
      },
      {
        id: "hot",
        label: "Hot, uncomfortable to touch",
        values: { temperature: 65 },
      },
      {
        id: "too-hot",
        label: "Too hot to touch",
        values: { temperature: 85 },
      },
    ],
  },
  {
    id: "battery",
    question: "How does the battery behave?",
    options: [
      {
        id: "normal",
        label: "Normal flight time, voltage looks good",
        values: { voltage: 15.3 },
      },
      {
        id: "faster",
        label: "Drains faster than before",
        values: { voltage: 14.0 },
      },
      {
        id: "puffy",
        label: "Dies very quickly or looks puffy",
        values: { voltage: 12.6 },
      },
    ],
  },
  {
    id: "flight",
    question: "How does the drone fly?",
    options: [
      {
        id: "smooth",
        label: "Smooth and normal",
        values: { current: 20, rpm: 5700 },
      },
      {
        id: "throttle",
        label: "Needs more throttle than before",
        values: { current: 25, rpm: 5300 },
      },
      {
        id: "struggles",
        label: "Struggles to hold height",
        values: { current: 28, rpm: 4800 },
      },
    ],
  },
];

// Simple status headlines shown to beginners for each AI risk level.
const BEGINNER_RISK_HEADLINES = {
  Low: "Looks good, safe to fly",
  Medium: "Needs attention, inspect before flying",
  High: "Do not fly, inspect now",
};

export default function BeginnerPredictMode({
  drones,
  loadingDrones,
  selectedDroneId,
  onSelectDrone,
  submitting,
  result,
  riskBadgeStyles,
  onSubmit,
  onValidationError,
  onSwitchToAdvanced,
}) {
  // Store the chosen option id for each of the 4 questions.
  const [answers, setAnswers] = useState({
    shake: "",
    heat: "",
    battery: "",
    flight: "",
  });

  const answeredCount = BEGINNER_QUESTIONS.filter((q) => Boolean(answers[q.id])).length;

  // Save the selected card for one question and clear any old validation error.
  function handleSelectOption(questionId, optionId) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
    onValidationError("");
  }

  // Require all 4 answers, combine their telemetry values, and submit with source "beginner".
  async function handleBeginnerSubmit(event) {
    event.preventDefault();

    const payload = { source: "beginner" };
    for (const question of BEGINNER_QUESTIONS) {
      const selectedId = answers[question.id];
      const matchedOption = question.options.find((opt) => opt.id === selectedId);
      if (!matchedOption) {
        onValidationError(
          "Please answer all 4 questions before checking your drone."
        );
        return;
      }
      Object.assign(payload, matchedOption.values);
    }

    if (selectedDroneId) {
      payload.droneId = selectedDroneId;
    }

    await onSubmit(payload);
  }

  const beginnerHeadline =
    BEGINNER_RISK_HEADLINES[result?.riskLevel] ||
    "Check complete, review details below";

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* 4-question beginner form */}
      <section className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-4 shadow-2xl sm:p-6 lg:col-span-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-400">
              Quick Pre-Check
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Tap one answer for each question. No numbers needed.
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-slate-700 bg-[#071124] px-3 py-1 text-xs font-semibold text-cyan-300">
            {answeredCount} / {BEGINNER_QUESTIONS.length} answered
          </span>
        </div>

        <form onSubmit={handleBeginnerSubmit} className="space-y-5">
          {/* Optional drone selector */}
          <div>
            <label
              htmlFor="beginner-drone-select"
              className="mb-1.5 block text-sm font-medium text-slate-300"
            >
              Drone <span className="text-xs text-slate-400">(optional)</span>
            </label>
            <select
              id="beginner-drone-select"
              value={selectedDroneId}
              onChange={(e) => onSelectDrone(e.target.value)}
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

          {/* 4 plain-language question groups */}
          <div className="space-y-4">
            {BEGINNER_QUESTIONS.map((item, index) => (
              <fieldset
                key={item.id}
                className="min-w-0 rounded-xl border border-slate-800 bg-[#071124] p-3.5 sm:p-4"
              >
                <legend className="sr-only">{item.question}</legend>
                <p className="mb-3 text-sm font-semibold leading-snug text-white sm:text-base">
                  <span className="mr-1.5 text-cyan-400">Q{index + 1}.</span>
                  {item.question}
                </p>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {item.options.map((option) => {
                    const isSelected = answers[item.id] === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectOption(item.id, option.id)}
                        className={`flex min-h-[60px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition sm:flex-col sm:items-start sm:justify-between ${
                          isSelected
                            ? "border-cyan-400 bg-cyan-400/15 text-white ring-2 ring-cyan-400/25"
                            : "border-slate-700 bg-[#0d1b36] text-slate-200 hover:border-cyan-400/50 hover:text-white"
                        }`}
                      >
                        <span className="min-w-0 break-words leading-snug">
                          {option.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-cyan-400 bg-cyan-400"
                              : "border-slate-500 bg-transparent"
                          }`}
                        >
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-slate-950" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl bg-cyan-400 px-5 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Checking your drone..." : "Check my drone"}
          </button>
        </form>
      </section>

      {/* Beginner result card */}
      <section className="min-w-0 space-y-4 lg:col-span-5">
        {result ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                    Quick Check Result
                  </p>
                  <h2 className="mt-1 break-words text-2xl font-bold text-white">
                    {beginnerHeadline}
                  </h2>
                </div>

                {/* Color-coded risk level badge */}
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                    riskBadgeStyles[result.riskLevel] ||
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

              {/* Actionable recommendation */}
              <div className="mt-5 rounded-xl border border-slate-800 bg-[#071124] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Recommendation
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {result.recommendation}
                </p>
              </div>

              {/* Pre-check disclaimer and shortcut to Advanced mode */}
              <div className="mt-5 space-y-3 rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-4">
                <p className="text-xs leading-relaxed text-slate-200">
                  This is a rough pre-check based on your answers. For an
                  accurate result switch to Advanced and enter real readings.
                </p>
                <button
                  type="button"
                  onClick={onSwitchToAdvanced}
                  className="w-full cursor-pointer rounded-xl border border-cyan-400/60 bg-[#071124] px-4 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-400/20"
                >
                  Switch to Advanced
                </button>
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
              Quick Check Output
            </p>
            <p className="mt-2 text-sm text-slate-300">
              Answer the 4 questions on the left and tap{" "}
              <span className="font-semibold text-cyan-300">
                Check my drone
              </span>{" "}
              to see if your drone looks safe to fly.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
