// Client component for the user dashboard: welcome actions, 3D MiniDrone & latest status,
// count-up stat cards, SVG average gauge, blue trend line chart, and semantic class bars.
"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import ScoreRing, { useCountUp } from "@/components/ScoreRing";
import Reveal from "@/components/Reveal";
import {
  Badge,
  Button,
  Card,
  getClassBarColor,
  getRiskBadgeVariant,
} from "@/components/ui";

// Lazy-load the 3D MiniDrone only in the browser so SSR stays fast.
const MiniDrone = dynamic(() => import("@/components/MiniDrone"), {
  ssr: false,
  loading: () => (
    <div
      aria-busy="true"
      aria-label="Loading 3D drone status preview"
      className="flex h-[200px] w-full items-center justify-center rounded-2xl border border-border bg-gradient-to-b from-[#231914] to-[#17110E]"
    >
      <div className="h-8 w-8 rounded-full border border-glow-orange/40 bg-glow-orange/15 animate-pulse motion-reduce:animate-none" />
    </div>
  ),
});

// Shared hover lift for stat cards using transform-only transitions.
const STAT_CARD_CLASS =
  "p-5 transition-[transform,opacity] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

// Derives a fallback risk level from a 0-100 health score when only the score is available.
function inferRiskFromScore(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return null;
  }
  const num = Number(score);
  if (num >= 75) return "Low";
  if (num >= 40) return "Medium";
  return "High";
}

// Picks semantic dot and icon badge classes from the latest health score.
function getScoreBadgeTokens(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return {
      iconBadge: "bg-background text-muted border border-border",
      dot: "bg-muted/60",
    };
  }
  const num = Number(score);
  if (num >= 75) {
    return {
      iconBadge: "bg-success/12 text-success border border-success/25",
      dot: "bg-success",
    };
  }
  if (num >= 40) {
    return {
      iconBadge: "bg-warning/15 text-warning border border-warning/30",
      dot: "bg-warning",
    };
  }
  return {
    iconBadge: "bg-danger/12 text-danger border border-danger/25",
    dot: "bg-danger",
  };
}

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

// Renders a responsive SVG line chart of the last 20 health scores (0-100) in primary blue.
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
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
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
              stroke="var(--border)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              fill="var(--muted)"
              fontSize="11"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {/* Shaded sky-blue area under the trend line */}
      {areaPoints && <polygon points={areaPoints} fill="url(#healthAreaGrad)" />}

      {/* Primary blue trend line connecting the points */}
      {coords.length > 1 && (
        <polyline
          fill="none"
          stroke="#0EA5E9"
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
          fill="var(--surface)"
          stroke="#0EA5E9"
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
        fill="var(--muted)"
        fontSize="11"
      >
        {firstLabel}
      </text>
      {points.length > 1 && (
        <text
          x={width - padRight}
          y={height - 8}
          textAnchor="end"
          fill="var(--muted)"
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
  const [latestPrediction, setLatestPrediction] = useState(null);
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

        // Fetch the most recent prediction item to show its class name and risk badge.
        if ((data.totalPredictions || 0) > 0) {
          try {
            const latestRes = await fetch("/api/predictions?page=1&limit=1", {
              cache: "no-store",
            });
            if (latestRes.ok && active) {
              const latestData = await latestRes.json().catch(() => ({}));
              const firstItem = Array.isArray(latestData.items)
                ? latestData.items[0]
                : null;
              setLatestPrediction(firstItem || null);
            }
          } catch {
            // Keep dashboard usable even if the optional latest item lookup fails.
          }
        }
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

  const latestScore =
    stats?.lastHealthScore !== null && stats?.lastHealthScore !== undefined
      ? stats.lastHealthScore
      : null;

  const latestRiskLevel =
    latestPrediction?.riskLevel || inferRiskFromScore(latestScore);

  const latestClassName = hasPredictions
    ? latestPrediction?.prediction ||
      (latestScore !== null && latestScore >= 75
        ? "Healthy"
        : "Check Required")
    : "No data yet";

  const lastScoreTokens = getScoreBadgeTokens(latestScore);

  // Count-up numbers for the stat cards (skipped automatically for reduced motion).
  const animatedDrones = useCountUp(loading ? null : (stats?.totalDrones ?? 0), 700);
  const animatedPredictions = useCountUp(
    loading ? null : (stats?.totalPredictions ?? 0),
    700
  );
  const animatedLastScore = useCountUp(loading ? null : latestScore, 700);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-10">
      {/* Welcome card with quick navigation buttons */}
      <Reveal>
        <Card className="p-5 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            SkyGuard AI Dashboard
          </p>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-text sm:text-3xl">
            Welcome, {userName}
          </h1>
          <p className="mt-1 truncate text-sm text-muted">{userEmail}</p>

          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-border bg-background/80 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Monitor drone health trends, run AI diagnostics, and review past
              flights.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
              <Button href="/predict" variant="primary" size="md" className="w-full sm:w-auto">
                New Prediction
              </Button>
              <Button href="/history" variant="orangeOutline" size="md" className="w-full sm:w-auto">
                History
              </Button>
              <Button href="/drones" variant="secondary" size="md" className="w-full sm:w-auto">
                My Drones
              </Button>
            </div>
          </div>
        </Card>
      </Reveal>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-[#B42318]"
        >
          {error}
        </div>
      )}

      {/* 3D MiniDrone next to the Latest status card */}
      <section aria-label="Latest drone status">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="h-[200px] animate-pulse bg-surface p-5 motion-reduce:animate-none lg:col-span-5">
              <div className="h-full w-full rounded-xl bg-border/60" />
            </Card>
            <Card className="flex min-h-[200px] flex-col justify-between p-5 sm:p-6 lg:col-span-7">
              <div className="space-y-3">
                <div className="h-3 w-28 animate-pulse rounded bg-border motion-reduce:animate-none" />
                <div className="h-7 w-44 animate-pulse rounded bg-border motion-reduce:animate-none" />
              </div>
              <div className="flex items-center gap-4">
                <div className="h-10 w-24 animate-pulse rounded bg-border motion-reduce:animate-none" />
                <div className="h-6 w-20 animate-pulse rounded-full bg-border motion-reduce:animate-none" />
              </div>
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
            <Reveal className="min-w-0 lg:col-span-5">
              <MiniDrone score={hasPredictions ? latestScore : null} />
            </Reveal>

            <Reveal delay={80} className="flex min-w-0 lg:col-span-7">
              <Card className="flex w-full min-w-0 flex-col justify-between p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                    Latest status
                  </p>
                  <h2 className="mt-1.5 break-words text-2xl font-extrabold tracking-tight text-text">
                    {latestClassName}
                  </h2>
                </div>

                {latestRiskLevel ? (
                  <Badge variant={getRiskBadgeVariant(latestRiskLevel)}>
                    {latestRiskLevel} Risk
                  </Badge>
                ) : (
                  <Badge variant="neutral">No data</Badge>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/70 px-4 py-3.5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                    Health Score
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold tracking-tight text-text">
                      {latestScore !== null ? latestScore : "—"}
                    </span>
                    <span className="text-xs font-semibold text-muted">
                      / 100
                    </span>
                  </div>
                </div>

                <div className="text-right text-xs text-muted">
                  {latestPrediction?.droneName && (
                    <p className="font-semibold text-text">
                      {latestPrediction.droneName}
                    </p>
                  )}
                  <p>
                    {latestPrediction?.createdAt
                      ? formatShortDate(latestPrediction.createdAt, true)
                      : hasPredictions
                        ? "Most recent check"
                        : "Run a prediction to update status"}
                  </p>
                </div>
              </div>
              </Card>
            </Reveal>
          </div>
        )}
      </section>

      {/* Stat cards */}
      <section aria-label="Account statistics">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <Card key={card} className="p-5">
                <div className="h-3 w-24 animate-pulse rounded bg-border motion-reduce:animate-none" />
                <div className="mt-3 h-8 w-16 animate-pulse rounded bg-border motion-reduce:animate-none" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Total Drones */}
            <Reveal delay={0} className="h-full">
              <Card className={`h-full ${STAT_CARD_CLASS}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                    Total Drones
                  </p>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-success/25 bg-success/10 text-success"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                      <path
                        d="M6 6L18 18M18 6L6 18"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <circle cx="6" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="18" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="6" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="18" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                    </svg>
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-text">
                  {animatedDrones ?? 0}
                </p>
              </Card>
            </Reveal>

            {/* 2. Total Predictions */}
            <Reveal delay={60} className="h-full">
              <Card className={`h-full ${STAT_CARD_CLASS}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                    Total Predictions
                  </p>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary"
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                      <path
                        d="M4 16L9 11L13 14.5L20 7"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M16 7H20V11"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-text">
                  {animatedPredictions ?? 0}
                </p>
              </Card>
            </Reveal>

            {/* 3. Avg Health Score with animated circular SVG gauge */}
            <Reveal delay={120} className="h-full">
              <Card className={`h-full ${STAT_CARD_CLASS}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                      Avg Health Score
                    </p>
                    <p className="mt-2 text-xs text-muted">Out of 100</p>
                  </div>
                  <ScoreRing
                    score={hasPredictions ? stats.averageHealthScore : null}
                    size={74}
                    strokeWidth={7}
                    showOutOf={false}
                    compact
                    ariaLabel="Average health score gauge"
                  />
                </div>
              </Card>
            </Reveal>

            {/* 4. Last Health Score */}
            <Reveal delay={180} className="h-full">
              <Card className={`h-full ${STAT_CARD_CLASS}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                    Last Health Score
                  </p>
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${lastScoreTokens.iconBadge}`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${lastScoreTokens.dot}`} />
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-text">
                  {latestScore !== null ? (animatedLastScore ?? latestScore) : "—"}
                </p>
                <p className="mt-1 text-xs text-muted">Most recent check</p>
              </Card>
            </Reveal>
          </div>
        )}
      </section>

      {/* Charts or empty state */}
      {loading ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <div className="h-3 w-24 animate-pulse rounded bg-border motion-reduce:animate-none" />
            <div className="mt-2 h-5 w-44 animate-pulse rounded bg-border motion-reduce:animate-none" />
            <div className="mt-4 h-44 animate-pulse rounded-xl bg-border/60 motion-reduce:animate-none" />
          </Card>
          <Card className="p-5 sm:p-6">
            <div className="h-3 w-28 animate-pulse rounded bg-border motion-reduce:animate-none" />
            <div className="mt-2 h-5 w-44 animate-pulse rounded bg-border motion-reduce:animate-none" />
            <div className="mt-5 space-y-3">
              <div className="h-7 animate-pulse rounded-full bg-border/60 motion-reduce:animate-none" />
              <div className="h-7 animate-pulse rounded-full bg-border/60 motion-reduce:animate-none" />
              <div className="h-7 animate-pulse rounded-full bg-border/60 motion-reduce:animate-none" />
            </div>
          </Card>
        </section>
      ) : !hasPredictions ? (
        <Reveal>
          <Card className="border-dashed p-8 text-center">
            <p className="text-sm font-medium text-muted">
              No data yet. Make your first prediction.
            </p>
            <Button href="/predict" variant="primary" size="md" className="mt-4">
              New Prediction
            </Button>
          </Card>
        </Reveal>
      ) : (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Primary blue SVG line chart of the last 20 health scores */}
          <Reveal className="min-w-0">
            <Card className="h-full min-w-0 p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Health Trend
              </p>
              <h2 className="mt-1 text-lg font-bold text-text">
                Last {healthPoints.length} Health{" "}
                {healthPoints.length === 1 ? "Score" : "Scores"}
              </h2>
              <div className="mt-4 rounded-xl border border-border bg-background/70 p-3">
                <HealthTrendSvg points={healthPoints} />
              </div>
            </Card>
          </Reveal>

          {/* CSS horizontal bar chart of prediction count per class (green, amber, red) */}
          <Reveal delay={80} className="min-w-0">
            <Card className="h-full min-w-0 p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Fault Breakdown
              </p>
              <h2 className="mt-1 text-lg font-bold text-text">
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
                        <span className="truncate font-semibold text-text">
                          {item.label}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-bold text-primary-dark">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full border border-border/60 bg-background">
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
            </Card>
          </Reveal>
        </section>
      )}
    </div>
  );
}
