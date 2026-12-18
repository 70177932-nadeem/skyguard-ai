// Beginner-friendly 4-question drone check form and simple result card.
"use client";

import { useState } from "react";
import ScoreRing from "@/components/ScoreRing";
import {
  Badge,
  Button,
  Card,
  getRiskBadgeVariant,
  inputClassName,
  labelClassName,
} from "@/components/ui";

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
      <Card className="min-w-0 p-4 sm:p-6 lg:col-span-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
              Quick Pre-Check
            </p>
            <p className="mt-1 text-sm text-muted">
              Tap one answer for each question. No numbers needed.
            </p>
          </div>
          <Badge variant="orange" className="shrink-0">
            {answeredCount} / {BEGINNER_QUESTIONS.length} answered
          </Badge>
        </div>

        <form onSubmit={handleBeginnerSubmit} className="space-y-5">
          {/* Optional drone selector */}
          <div>
            <label htmlFor="beginner-drone-select" className={labelClassName}>
              Drone <span className="text-xs font-normal text-muted">(optional)</span>
            </label>
            <select
              id="beginner-drone-select"
              value={selectedDroneId}
              onChange={(e) => onSelectDrone(e.target.value)}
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

          {/* 4 plain-language question groups */}
          <div className="space-y-4">
            {BEGINNER_QUESTIONS.map((item, index) => (
              <fieldset
                key={item.id}
                className="min-w-0 rounded-xl border border-border bg-background/70 p-3.5 sm:p-4"
              >
                <legend className="sr-only">{item.question}</legend>
                <p className="mb-3 text-sm font-bold leading-snug text-text sm:text-base">
                  <span className="mr-1.5 text-primary">Q{index + 1}.</span>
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
                            ? "border-primary bg-primary/10 text-text ring-2 ring-primary/20"
                            : "border-border bg-surface text-text hover:border-primary/45"
                        }`}
                      >
                        <span className="min-w-0 break-words leading-snug">
                          {option.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-primary bg-primary"
                              : "border-muted/50 bg-transparent"
                          }`}
                        >
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-white" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full py-3.5"
          >
            {submitting ? "Checking your drone..." : "Check my drone"}
          </Button>
        </form>
      </Card>

      {/* Beginner result card */}
      <section className="min-w-0 space-y-4 lg:col-span-5">
        {result ? (
          <div className="space-y-4">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                    Quick Check Result
                  </p>
                  <h2 className="mt-1 break-words text-2xl font-extrabold text-text">
                    {beginnerHeadline}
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
                  ariaLabel="Quick check health score"
                />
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

              {/* Pre-check disclaimer and shortcut to Advanced mode */}
              <div className="mt-5 space-y-3 rounded-xl border border-primary/25 bg-primary/8 p-4">
                <p className="text-xs leading-relaxed text-text/90">
                  This is a rough pre-check based on your answers. For an
                  accurate result switch to Advanced and enter real readings.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onSwitchToAdvanced}
                  className="w-full py-2.5"
                >
                  Switch to Advanced
                </Button>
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
              Quick Check Output
            </p>
            <p className="mt-2 text-sm text-muted">
              Answer the 4 questions on the left and tap{" "}
              <span className="font-semibold text-primary-dark">
                Check my drone
              </span>{" "}
              to see if your drone looks safe to fly.
            </p>
          </Card>
        )}
      </section>
    </div>
  );
}
