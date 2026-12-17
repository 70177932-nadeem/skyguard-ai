// Client component for viewing, filtering, inspecting, and deleting prediction history.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Risk level badge styles matching the dark navy and cyan theme.
const RISK_BADGE_STYLES = {
  Low: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  Medium: "border-yellow-500/40 bg-yellow-500/15 text-yellow-300",
  High: "border-red-500/40 bg-red-500/15 text-red-300",
};

// Returns the label and colors for the Beginner / Advanced source badge.
function getSourceBadge(source) {
  if (source === "beginner") {
    return {
      label: "Beginner",
      className: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
    };
  }
  return {
    label: "Advanced",
    className: "border-slate-600 bg-slate-800/80 text-slate-300",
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
      <section className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Telemetry Archive
            </p>
            <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
              Prediction History
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Click any prediction to inspect sensor readings, probabilities, and
              recommendations.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <label
              htmlFor="history-drone-filter"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-400"
            >
              Filter by Drone
            </label>
            <select
              id="history-drone-filter"
              value={selectedDroneId}
              onChange={(e) => handleDroneFilterChange(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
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
      </section>

      {/* Feedback alerts */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          {success}
        </div>
      )}

      {/* Main history list section */}
      <section className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">
            Saved Predictions
          </h2>
          {!loading && (
            <span className="text-xs font-medium text-slate-400">
              {total} {total === 1 ? "prediction" : "predictions"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-[#071124] p-8 text-center text-sm text-slate-400">
            Loading your prediction history...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#071124] p-8 text-center">
            <p className="text-sm font-medium text-slate-300">
              No predictions yet
            </p>
            <Link
              href="/predict"
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Run New Prediction
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop table (hidden on small screens) */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-800 bg-[#071124] md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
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
                <tbody className="divide-y divide-slate-800/80">
                  {items.map((item) => {
                    const isSelected = selectedPrediction?.id === item.id;
                    const isConfirming = confirmDeleteId === item.id;
                    const isDeleting = deletingId === item.id;
                    const sourceBadge = getSourceBadge(item.source);

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedPrediction(item)}
                        className={`cursor-pointer transition hover:bg-slate-800/40 ${
                          isSelected ? "bg-cyan-400/10" : ""
                        }`}
                      >
                        <td className="px-4 py-3 text-slate-300">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-slate-200">
                          {item.droneName || (
                            <span className="text-slate-500">No drone</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sourceBadge.className}`}
                          >
                            {sourceBadge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-white">
                          {item.prediction}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-cyan-300">
                          {item.healthScore}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              RISK_BADGE_STYLES[item.riskLevel] ||
                              "border-slate-700 bg-slate-800 text-slate-300"
                            }`}
                          >
                            {item.riskLevel}
                          </span>
                        </td>
                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isConfirming ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <span className="text-xs font-medium text-red-200">
                                Are you sure?
                              </span>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDelete(item.id)}
                                className="cursor-pointer rounded-lg bg-red-500 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {isDeleting ? "Deleting..." : "Yes"}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="cursor-pointer rounded-lg border border-slate-700 bg-[#0d1b36] px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(item.id);
                                setError("");
                                setSuccess("");
                              }}
                              className="cursor-pointer rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
                            >
                              Delete
                            </button>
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
                        ? "border-cyan-400/60 bg-cyan-400/10"
                        : "border-slate-800 bg-[#071124] hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-base font-semibold text-white">
                          {item.prediction}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-cyan-300">
                          {item.droneName || "No drone"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sourceBadge.className}`}
                        >
                          {sourceBadge.label}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            RISK_BADGE_STYLES[item.riskLevel] ||
                            "border-slate-700 bg-slate-800 text-slate-300"
                          }`}
                        >
                          {item.riskLevel}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>{formatDateTime(item.createdAt)}</span>
                      <span className="font-mono font-semibold text-cyan-300">
                        Health: {item.healthScore}
                      </span>
                    </div>

                    <div
                      className="mt-3 border-t border-slate-800 pt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isConfirming ? (
                        <div className="flex flex-col gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5">
                          <span className="text-xs font-medium text-red-200">
                            Are you sure?
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDelete(item.id)}
                              className="cursor-pointer rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {isDeleting ? "Deleting..." : "Yes"}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-lg border border-slate-600 bg-[#0d1b36] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedPrediction(item)}
                            className="cursor-pointer rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-400/20"
                          >
                            View details
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(item.id);
                              setError("");
                              setSuccess("");
                            }}
                            className="cursor-pointer rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination controls */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs text-slate-400">
                Page {page} of {pages}
              </p>
              <div className="flex w-full gap-2 sm:w-auto">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setPage((prev) => Math.max(1, prev - 1));
                  }}
                  className="flex-1 cursor-pointer rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pages || loading}
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setPage((prev) => prev + 1);
                  }}
                  className="flex-1 cursor-pointer rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Details panel shown when the user clicks a prediction row or card */}
      {selectedPrediction && (
        <section
          aria-label="Prediction details"
          className="rounded-2xl border border-cyan-400/40 bg-[#0d1b36] p-5 shadow-2xl sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                Prediction Details
              </p>
              <h2 className="mt-1 break-words text-xl font-bold text-white sm:text-2xl">
                {selectedPrediction.prediction}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {selectedPrediction.droneName || "No drone"} •{" "}
                {formatDateTime(selectedPrediction.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  getSourceBadge(selectedPrediction.source).className
                }`}
              >
                {getSourceBadge(selectedPrediction.source).label}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  RISK_BADGE_STYLES[selectedPrediction.riskLevel] ||
                  "border-slate-700 bg-slate-800 text-slate-300"
                }`}
              >
                {selectedPrediction.riskLevel} Risk
              </span>
              <button
                type="button"
                onClick={() => setSelectedPrediction(null)}
                className="cursor-pointer rounded-xl border border-slate-700 bg-[#071124] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>

          {/* Five sensor readings */}
          <div className="mt-5">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
              Telemetry Readings
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {READING_ITEMS.map((reading) => (
                <div
                  key={reading.key}
                  className="rounded-xl border border-slate-800 bg-[#071124] p-3"
                >
                  <p className="text-[11px] font-medium text-slate-400">
                    {reading.label}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-cyan-300">
                    {selectedPrediction[reading.key]}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      {reading.unit}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Class probabilities and recommendation */}
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#071124] p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                Class Probabilities
              </p>
              <div className="space-y-2.5">
                {probabilityEntries.map((entry) => (
                  <div key={entry.label} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-slate-200">
                        {entry.label}
                      </span>
                      <span className="shrink-0 font-semibold text-cyan-300">
                        {entry.percent}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0d1b36]">
                      <div
                        className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                        style={{ width: `${entry.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#071124] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Recommendation
                </p>
                <span className="font-mono text-xs font-semibold text-cyan-300">
                  Health: {selectedPrediction.healthScore} / 100
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                {selectedPrediction.recommendation}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
