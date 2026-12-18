// Shared count-up animation hook and circular SVG health score gauge.
// Animates smoothly with requestAnimationFrame and CSS stroke-dashoffset,
// and automatically skips animation when prefers-reduced-motion is enabled.
"use client";

import { useEffect, useState } from "react";

// Smoothly counts from 0 up to the target number over ~700 ms.
export function useCountUp(target, duration = 700) {
  const numericTarget = Number(target);
  const isValid =
    target !== null && target !== undefined && Number.isFinite(numericTarget);

  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!isValid) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || duration <= 0) {
      const id = requestAnimationFrame(() => setDisplayValue(numericTarget));
      return () => cancelAnimationFrame(id);
    }

    const decimals = Number.isInteger(numericTarget) ? 0 : 1;
    const startTime = performance.now();
    let frameId = null;

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      // Ease-out cubic curve so the numbers settle naturally.
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = numericTarget * eased;
      const rounded =
        decimals === 0 ? Math.round(current) : Math.round(current * 10) / 10;

      setDisplayValue(progress >= 1 ? numericTarget : rounded);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    }

    frameId = requestAnimationFrame(step);
    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [isValid, numericTarget, duration]);

  return isValid ? displayValue : null;
}

// Picks the semantic ring color matching the 0-100 health score.
function getRingStrokeColor(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return "var(--border)";
  }
  const num = Number(score);
  if (num >= 75) return "var(--success)";
  if (num >= 40) return "var(--warning)";
  return "var(--danger)";
}

// Picks the text color class matching the 0-100 health score.
function getScoreTextColor(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return "text-muted";
  }
  const num = Number(score);
  if (num >= 75) return "text-[#0B7A46]";
  if (num >= 40) return "text-[#A86200]";
  return "text-[#C42B2B]";
}

// Animated circular SVG gauge showing a 0-100 health score in the center.
export default function ScoreRing({
  score = null,
  size = 132,
  strokeWidth = 10,
  showOutOf = true,
  compact = false,
  ariaLabel = "Health score gauge",
}) {
  const numericScore = Number(score);
  const hasScore =
    score !== null && score !== undefined && Number.isFinite(numericScore);
  const clampedTarget = hasScore
    ? Math.max(0, Math.min(100, numericScore))
    : 0;

  const [animatedPercent, setAnimatedPercent] = useState(0);
  const countedScore = useCountUp(hasScore ? clampedTarget : null, 700);

  // Trigger the CSS stroke-dashoffset transition after mount or score updates.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setAnimatedPercent(hasScore ? clampedTarget : 0);
    });
    return () => cancelAnimationFrame(id);
  }, [hasScore, clampedTarget]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - animatedPercent / 100);
  const strokeColor = getRingStrokeColor(hasScore ? clampedTarget : null);
  const textColor = getScoreTextColor(hasScore ? clampedTarget : null);

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        hasScore ? `${ariaLabel}: ${clampedTarget} out of 100` : `${ariaLabel}: no data`
      }
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {/* Background track ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />
        {/* Animated foreground progress ring */}
        {hasScore && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        )}
      </svg>

      {/* Center score readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-extrabold leading-none tracking-tight ${textColor} ${
            compact ? "text-xl" : "text-3xl sm:text-4xl"
          }`}
        >
          {hasScore ? (countedScore ?? clampedTarget) : "—"}
        </span>
        {showOutOf && hasScore && (
          <span className="mt-1 text-[11px] font-semibold text-muted">
            / 100
          </span>
        )}
      </div>
    </div>
  );
}
