// Client component for viewing, filtering, inspecting, and deleting prediction history.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  getClassBarColor,
  getRiskBadgeVariant,
  inputClassName,
} from "@/components/ui";

// Returns the label and Badge variant for the Beginner / Advanced source badge.
function getSourceBadge(source) {
  if (source === "beginner") {
    return {
      label: "Beginner",
      variant: "sky",
    };
  }
  return {
    label: "Advanced",
    variant: "neutral",
  };
}

// Labels and units for the five telemetry readings shown in the details panel.
const READING_ITEMS = [
  { key: "vibration", label: "Vibration", unit: "g" },
  { key: "temperature", label: "Temperature", unit: "°C" },
  { key: "voltage", label: "Voltage", unit: "V" },
  { key: "current", label: "Current", unit: "A" },
  { key: "rpm", label: "RPM", unit: "RPM" },
];

// Formats an ISO timestamp into a short readable date and time string.
function formatDateTime(isoString) {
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
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

// Converts probabilities object values (0..1 or 0..100) into clean 0..100 percentages.
function formatProbabilities(probabilities) {
  if (!probabilities || typeof probabilities !== "object") {
    return [];
  }

  return Object.entries(probabilities).map(([label, value]) => {
    const numeric = typeof value === "number" ? value : Number(value) || 0;
    const percent = numeric <= 1 ? numeric * 100 : numeric;
    const clamped = Math.max(0, Math.min(100, percent));
    return {
      label: label.replace(/_/g, " "),
      percent: Math.round(clamped * 10) / 10,
    };
  });
}

export default function HistoryManager() {
  const router = useRouter();

  // Filter and pagination state
  const [drones, setDrones] = useState([]);
  const [selectedDroneId, setSelectedDroneId] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Prediction list and loading/feedback state
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Selected row for the details panel and inline delete confirmation state
  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Load the user's drones once for the filter dropdown.
  useEffect(() => {
    let active = true;

    async function loadDrones() {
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
        // Keep history usable even if the optional drone filter list fails to load.
      }
    }

    loadDrones();
    return () => {
      active = false;
    };
  }, [router]);

  // Fetch paginated predictions whenever the page or drone filter changes.
  useEffect(() => {
    let active = true;

    async function loadPredictions() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (selectedDroneId) {
        params.set("droneId", selectedDroneId);
      }

      try {
        const response = await fetch(`/api/predictions?${params.toString()}`, {
          cache: "no-store",
        });

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const data = await response.json().catch(() => ({}));
        if (!active) return;

        if (!response.ok) {
          setError(data.error || "Unable to load prediction history.");
          return;
        }

        setItems(Array.isArray(data.items) ? data.items : []);
        setTotal(typeof data.total === "number" ? data.total : 0);
        setPages(typeof data.pages === "number" ? data.pages : 1);
      } catch {
        if (active) {
          setError("Network error while loading prediction history.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPredictions();
    return () => {
      active = false;
    };
  }, [router, page, selectedDroneId]);

  // Switch drone filter and reset back to page 1.
  function handleDroneFilterChange(nextDroneId) {
    setSelectedDroneId(nextDroneId);
    setPage(1);
    setConfirmDeleteId(null);
    setSelectedPrediction(null);
    setSuccess("");
  }

  // Delete a prediction after inline confirmation and reload the current page.
  async function handleDelete(id) {
    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      const response = await fetch(`/api/predictions/${id}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Unable to delete prediction.");
        return;
      }

      setConfirmDeleteId(null);
      setSuccess("Prediction deleted.");

      if (selectedPrediction?.id === id) {
        setSelectedPrediction(null);
      }

      // If we just removed the last row on a later page, step back one page.
      if (items.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
        });
        if (selectedDroneId) {
          params.set("droneId", selectedDroneId);
        }
        const refreshResponse = await fetch(
          `/api/predictions?${params.toString()}`,
          { cache: "no-store" }
        );
        const refreshData = await refreshResponse.json().catch(() => ({}));
        if (refreshResponse.ok) {
          setItems(Array.isArray(refreshData.items) ? refreshData.items : []);
          setTotal(typeof refreshData.total === "number" ? refreshData.total : 0);
          setPages(typeof refreshData.pages === "number" ? refreshData.pages : 1);
        }
      }
    } catch {
      setError("Network error while deleting prediction.");
    } finally {
      setDeletingId(null);
    }
  }

  const probabilityEntries = selectedPrediction
    ? formatProbabilities(selectedPrediction.probabilities)
    : [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      {/* Page header and drone filter */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Telemetry Archive
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-text sm:text-3xl">
              Prediction History
            </h1>
            <p className="mt-1 text-sm text-muted">
              Click any prediction to inspect sensor readings, probabilities, and
              recommendations.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <label
              htmlFor="history-drone-filter"
              className="mb-1.5 block text-xs font-bold uppercase tracking-[0.15em] text-muted"
            >
              Filter by Drone
            </label>
            <select
              id="history-drone-filter"
              value={selectedDroneId}
              onChange={(e) => handleDroneFilterChange(e.target.value)}
              className={inputClassName}
            >
              <option value="">All drones</option>
              {drones.map((drone) => (
                <option key={drone.id} value={drone.id}>
                  {drone.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Feedback alerts */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-[#B42318]"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-[#0B7A46]"
        >
          {success}
        </div>
      )}

      {/* Main history list section */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-text">Saved Predictions</h2>
          {!loading && (
            <span className="text-xs font-semibold text-muted">
              {total} {total === 1 ? "prediction" : "predictions"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 rounded-xl border border-border bg-background/70 p-4 sm:p-6">
            <p className="text-center text-sm text-muted">
              Loading your prediction history...
            </p>
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 animate-pulse rounded-xl bg-border/60 motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-background/70 p-8 text-center">
            <p className="text-sm font-medium text-muted">No predictions yet</p>
            <Button href="/predict" variant="primary" size="md" className="mt-4">
              Run New Prediction
            </Button>
          </div>
        ) : (
          <>
            {/* Desktop table (hidden on small screens) */}
            <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/90 text-xs uppercase tracking-wider text-muted">
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Drone</th>
                    <th className="px-4 py-3 font-semibold">Source</th>
                    <th className="px-4 py-3 font-semibold">Prediction</th>
                    <th className="px-4 py-3 font-semibold">Health Score</th>
                    <th className="px-4 py-3 font-semibold">Risk</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => {
                    const isSelected = selectedPrediction?.id === item.id;
                    const isConfirming = confirmDeleteId === item.id;
                    const isDeleting = deletingId === item.id;
                    const sourceBadge = getSourceBadge(item.source);

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedPrediction(item)}
                        className={`cursor-pointer transition hover:bg-background/60 ${
                          isSelected ? "bg-primary/8" : ""
                        }`}
                      >
                        <td className="px-4 py-3 text-muted">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-text">
                          {item.droneName || (
                            <span className="text-muted/70">No drone</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={sourceBadge.variant}
                            className="px-2.5 py-0.5"
                          >
                            {sourceBadge.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-semibold text-text">
                          {item.prediction}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-primary-dark">
                          {item.healthScore}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={getRiskBadgeVariant(item.riskLevel)}
                            className="px-2.5 py-0.5"
                          >
                            {item.riskLevel}
                          </Badge>
                        </td>
                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isConfirming ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <span className="text-xs font-semibold text-[#B42318]">
                                Are you sure?
                              </span>
                              <Button
                                type="button"
                                variant="danger"
                                size="xs"
                                disabled={isDeleting}
                                onClick={() => handleDelete(item.id)}
                                className="px-2.5 py-1"
                              >
                                {isDeleting ? "Deleting..." : "Yes"}
                              </Button>
                              <Button
                                type="button"
                                variant="secondary"
                                size="xs"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="dangerOutline"
                              size="xs"
                              onClick={() => {
                                setConfirmDeleteId(item.id);
                                setError("");
                                setSuccess("");
                              }}
                              className="px-3 py-1"
                            >
                              Delete
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile card list (shown on small screens like 360px phones) */}
            <div className="space-y-3 md:hidden">
              {items.map((item) => {
                const isSelected = selectedPrediction?.id === item.id;
                const isConfirming = confirmDeleteId === item.id;
                const isDeleting = deletingId === item.id;
                const sourceBadge = getSourceBadge(item.source);

                return (
                  <article
                    key={item.id}
                    onClick={() => setSelectedPrediction(item)}
                    className={`cursor-pointer rounded-xl border p-4 transition ${
                      isSelected
                        ? "border-primary/50 bg-primary/8"
                        : "border-border bg-background/60 hover:border-primary/35"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-base font-bold text-text">
                          {item.prediction}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-medium text-primary-dark">
                          {item.droneName || "No drone"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                        <Badge
                          variant={sourceBadge.variant}
                          className="px-2.5 py-0.5"
                        >
                          {sourceBadge.label}
                        </Badge>
                        <Badge
                          variant={getRiskBadgeVariant(item.riskLevel)}
                          className="px-2.5 py-0.5"
                        >
                          {item.riskLevel}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
                      <span>{formatDateTime(item.createdAt)}</span>
                      <span className="font-mono font-bold text-primary-dark">
                        Health: {item.healthScore}
                      </span>
                    </div>

                    <div
                      className="mt-3 border-t border-border pt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isConfirming ? (
                        <div className="flex flex-col gap-2 rounded-lg border border-danger/30 bg-danger/8 p-2.5">
                          <span className="text-xs font-semibold text-[#B42318]">
                            Are you sure?
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="danger"
                              size="xs"
                              disabled={isDeleting}
                              onClick={() => handleDelete(item.id)}
                            >
                              {isDeleting ? "Deleting..." : "Yes"}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="xs"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <Button
                            type="button"
                            variant="orangeOutline"
                            size="xs"
                            onClick={() => setSelectedPrediction(item)}
                          >
                            View details
                          </Button>
                          <Button
                            type="button"
                            variant="dangerOutline"
                            size="xs"
                            onClick={() => {
                              setConfirmDeleteId(item.id);
                              setError("");
                              setSuccess("");
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination controls */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs text-muted">
                Page {page} of {pages}
              </p>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setPage((prev) => Math.max(1, prev - 1));
                  }}
                  className="flex-1 sm:flex-initial"
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page >= pages || loading}
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setPage((prev) => prev + 1);
                  }}
                  className="flex-1 sm:flex-initial"
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Details panel shown when the user clicks a prediction row or card */}
      {selectedPrediction && (
        <section aria-label="Prediction details">
          <Card className="border-primary/40 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  Prediction Details
                </p>
                <h2 className="mt-1 break-words text-xl font-extrabold text-text sm:text-2xl">
                  {selectedPrediction.prediction}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  {selectedPrediction.droneName || "No drone"} •{" "}
                  {formatDateTime(selectedPrediction.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getSourceBadge(selectedPrediction.source).variant}>
                  {getSourceBadge(selectedPrediction.source).label}
                </Badge>
                <Badge variant={getRiskBadgeVariant(selectedPrediction.riskLevel)}>
                  {selectedPrediction.riskLevel} Risk
                </Badge>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setSelectedPrediction(null)}
                >
                  Close
                </Button>
              </div>
            </div>

            {/* Five sensor readings */}
            <div className="mt-5">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                Telemetry Readings
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {READING_ITEMS.map((reading) => (
                  <div
                    key={reading.key}
                    className="rounded-xl border border-border bg-background/70 p-3"
                  >
                    <p className="text-[11px] font-medium text-muted">
                      {reading.label}
                    </p>
                    <p className="mt-1 font-mono text-base font-bold text-primary-dark">
                      {selectedPrediction[reading.key]}{" "}
                      <span className="text-xs font-normal text-muted">
                        {reading.unit}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Class probabilities and recommendation */}
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-background/70 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                  Class Probabilities
                </p>
                <div className="space-y-2.5">
                  {probabilityEntries.map((entry) => (
                    <div key={entry.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-text">
                          {entry.label}
                        </span>
                        <span className="shrink-0 font-bold text-primary-dark">
                          {entry.percent}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full border border-border/60 bg-surface">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${getClassBarColor(
                            entry.label
                          )}`}
                          style={{ width: `${entry.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-background/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                    Recommendation
                  </p>
                  <span className="font-mono text-xs font-bold text-primary-dark">
                    Health: {selectedPrediction.healthScore} / 100
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-text">
                  {selectedPrediction.recommendation}
                </p>
              </div>
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}
