// Client component for the user dashboard: welcome actions, stat cards, SVG trend chart, and class bar chart.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Formats an ISO date string into a compact date/time label for chart axes and tooltips.
function formatShortDate(isoString, includeTime = false) {
  if (!isoString) {
    return "—";
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

// Picks a consistent bar color based on the prediction class name.
function getClassBarColor(label) {
  const lower = String(label || "").toLowerCase();
  if (lower.includes("healthy") || lower.includes("normal")) {
    return "bg-emerald-400";
  }
  if (lower.includes("battery")) {
    return "bg-amber-400";
  }
  if (lower.includes("motor") || lower.includes("fault")) {
    return "bg-rose-400";
  }
  return "bg-cyan-400";
}

// Renders a plain responsive SVG line chart of the last 20 health scores (0-100).
function HealthTrendSvg({ points }) {
  const width = 520;
  const height = 220;
  const padLeft = 38;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const coords = points.map((point, index) => {
    const score = Math.max(0, Math.min(100, Number(point.healthScore) || 0));
    const x =
      points.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (index / (points.length - 1)) * plotWidth;
    const y = padTop + (1 - score / 100) * plotHeight;
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      score,
      createdAt: point.createdAt,
    };
  });

  const linePoints = coords.map((pt) => `${pt.x},${pt.y}`).join(" ");
  const baselineY = padTop + plotHeight;
  const areaPoints =
    coords.length > 1
      ? `${coords[0].x},${baselineY} ${linePoints} ${coords[coords.length - 1].x},${baselineY}`
      : "";

  const firstLabel = formatShortDate(points[0]?.createdAt);
  const lastLabel = formatShortDate(points[points.length - 1]?.createdAt);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Line chart of recent health scores over time"
      className="h-auto w-full"
    >
      <defs>
        <linearGradient id="healthAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Horizontal reference gridlines at 0, 25, 50, 75, and 100 */}
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = padTop + (1 - tick / 100) * plotHeight;
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fill="#94a3b8"
              fontSize="11"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {/* Shaded area under the trend line */}
      {areaPoints && <polygon points={areaPoints} fill="url(#healthAreaGrad)" />}

      {/* Trend line connecting the points */}
      {coords.length > 1 && (
        <polyline
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePoints}
        />
      )}

      {/* Data point markers with hover tooltips */}
      {coords.map((pt, idx) => (
        <circle
          key={`${pt.createdAt || "pt"}-${idx}`}
          cx={pt.x}
          cy={pt.y}
          r={coords.length === 1 ? 5 : 4}
          fill="#071124"
          stroke="#22d3ee"
          strokeWidth="2.5"
        >
          <title>
            {`Health Score: ${pt.score} (${formatShortDate(pt.createdAt, true)})`}
          </title>
        </circle>
      ))}

      {/* X-axis oldest and newest timestamps */}
      <text
        x={padLeft}
        y={height - 8}
        textAnchor="start"
        fill="#94a3b8"
        fontSize="11"
      >
        {firstLabel}
      </text>
      {points.length > 1 && (
        <text
          x={width - padRight}
          y={height - 8}
          textAnchor="end"
          fill="#94a3b8"
          fontSize="11"
        >
          {lastLabel}
        </text>
      )}
    </svg>
  );
}

export default function DashboardOverview({ userName, userEmail }) {
  const router = useRouter();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch personal dashboard stats from /api/stats when the page loads.
  useEffect(() => {
    let active = true;

    async function loadStats() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/stats", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const data = await response.json().catch(() => ({}));
        if (!active) return;

        if (!response.ok) {
          setError(data.error || "Unable to load your dashboard stats.");
          return;
        }

        setStats(data);
      } catch {
        if (active) {
          setError("Network error while loading dashboard stats.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, [router]);

  const classCounts = stats?.predictionClassCounts || [];
  const maxClassCount = Math.max(
    1,
    ...classCounts.map((item) => item.count || 0)
  );
  const healthPoints = stats?.recentHealthScores || [];
  const hasPredictions = (stats?.totalPredictions || 0) > 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-10">
      {/* Welcome card with quick navigation buttons */}
      <section className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
          SkyGuard AI Dashboard
        </p>
        <h1 className="mt-2 break-words text-2xl font-bold text-white sm:text-3xl">
          Welcome, {userName}
        </h1>
        <p className="mt-1 truncate text-sm text-slate-400">{userEmail}</p>

        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#071124] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-300">
            Monitor drone health trends, run AI diagnostics, and review past
            flights.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
            <Link
              href="/predict"
              className="inline-flex w-full items-center justify-center rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:w-auto"
            >
              New Prediction
            </Link>
            <Link
              href="/history"
              className="inline-flex w-full items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-4 py-2.5 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/20 sm:w-auto"
            >
              History
            </Link>
            <Link
              href="/drones"
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-700 bg-[#0d1b36] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white sm:w-auto"
            >
              My Drones
            </Link>
          </div>
        </div>
      </section>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {/* Stat cards */}
      <section aria-label="Account statistics">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <div
                key={card}
                className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-xl"
              >
                <div className="h-3 w-24 animate-pulse rounded bg-slate-800" />
                <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-800" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Total Drones
              </p>
              <p className="mt-2 text-3xl font-bold text-white">
                {stats?.totalDrones ?? 0}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Total Predictions
              </p>
              <p className="mt-2 text-3xl font-bold text-cyan-400">
                {stats?.totalPredictions ?? 0}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Avg Health Score
              </p>
              <p className="mt-2 text-3xl font-bold text-cyan-400">
                {hasPredictions ? stats.averageHealthScore : "—"}
              </p>
              <p className="mt-1 text-xs text-slate-400">Out of 100</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Last Health Score
              </p>
              <p className="mt-2 text-3xl font-bold text-white">
                {stats?.lastHealthScore !== null &&
                stats?.lastHealthScore !== undefined
                  ? stats.lastHealthScore
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-slate-400">Most recent check</p>
            </div>
          </div>
        )}
      </section>

      {/* Charts or empty state */}
      {loading ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#0d1b36] p-6" />
          <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#0d1b36] p-6" />
        </section>
      ) : !hasPredictions ? (
        <section className="rounded-2xl border border-dashed border-slate-700 bg-[#0d1b36] p-8 text-center shadow-2xl">
          <p className="text-sm font-medium text-slate-300">
            No data yet. Make your first prediction.
          </p>
          <Link
            href="/predict"
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            New Prediction
          </Link>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Plain SVG line chart of the last 20 health scores */}
          <div className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Health Trend
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Last {healthPoints.length} Health{" "}
              {healthPoints.length === 1 ? "Score" : "Scores"}
            </h2>
            <div className="mt-4 rounded-xl border border-slate-800 bg-[#071124] p-3">
              <HealthTrendSvg points={healthPoints} />
            </div>
          </div>

          {/* CSS horizontal bar chart of prediction count per class */}
          <div className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Fault Breakdown
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Predictions by Class
            </h2>
            <div className="mt-5 space-y-3.5">
              {classCounts.map((item) => {
                const widthPercent = Math.max(
                  4,
                  Math.round((item.count / maxClassCount) * 100)
                );
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-slate-200">
                        {item.label}
                      </span>
                      <span className="shrink-0 font-mono text-xs font-semibold text-cyan-300">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#071124]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${getClassBarColor(
                          item.label
                        )}`}
                        style={{ width: `${widthPercent}%` }}
                        aria-label={`${item.label}: ${item.count}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
