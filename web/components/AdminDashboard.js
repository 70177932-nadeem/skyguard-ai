// Client component for the SkyGuard AI Admin area: stats, charts, users, and predictions.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Formats an ISO timestamp into a short readable date/time string.
function formatDate(isoString, includeTime = false) {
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
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

// Returns Tailwind badge classes based on the prediction risk level.
function getRiskBadgeClass(riskLevel) {
  if (riskLevel === "Low") {
    return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
  }
  if (riskLevel === "Medium") {
    return "border-yellow-500/40 bg-yellow-500/15 text-yellow-300";
  }
  if (riskLevel === "High") {
    return "border-red-500/40 bg-red-500/15 text-red-300";
  }
  return "border-slate-700 bg-slate-800 text-slate-300";
}

// Returns a bar fill color based on the prediction class name.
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

export default function AdminDashboard() {
  const router = useRouter();

  // Stats and charts state
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Paginated users table state
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Paginated predictions table state
  const [predictions, setPredictions] = useState([]);
  const [predictionsPage, setPredictionsPage] = useState(1);
  const [predictionsPagination, setPredictionsPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loadingPredictions, setLoadingPredictions] = useState(true);

  // Inline delete confirmation state (no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Feedback banners
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetches platform stats from /api/admin/stats.
  async function fetchStatsData() {
    const response = await fetch("/api/admin/stats", { cache: "no-store" });
    if (response.status === 401) {
      router.push("/login");
      return null;
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Unable to load admin statistics.");
    }
    return data;
  }

  // Fetches one page of users from /api/admin/users.
  async function fetchUsersData(page) {
    const response = await fetch(`/api/admin/users?page=${page}`, {
      cache: "no-store",
    });
    if (response.status === 401) {
      router.push("/login");
      return null;
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Unable to load users.");
    }
    return data;
  }

  // Fetches one page of predictions from /api/admin/predictions.
  async function fetchPredictionsData(page) {
    const response = await fetch(`/api/admin/predictions?page=${page}`, {
      cache: "no-store",
    });
    if (response.status === 401) {
      router.push("/login");
      return null;
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Unable to load predictions.");
    }
    return data;
  }

  // Load initial stats and charts on mount.
  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const response = await fetch("/api/admin/stats", { cache: "no-store" });
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        const data = await response.json().catch(() => ({}));
        if (!active) return;
        if (!response.ok) {
          setError(data.error || "Unable to load admin statistics.");
          return;
        }
        setStats(data);
      } catch {
        if (active) {
          setError("Network error while loading admin statistics.");
        }
      } finally {
        if (active) {
          setLoadingStats(false);
        }
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [router]);

  // Load users whenever usersPage changes.
  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const response = await fetch(`/api/admin/users?page=${usersPage}`, {
          cache: "no-store",
        });
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        const data = await response.json().catch(() => ({}));
        if (!active) return;
        if (!response.ok) {
          setError(data.error || "Unable to load users.");
          return;
        }
        setUsers(Array.isArray(data.users) ? data.users : []);
        if (data.pagination) {
          setUsersPagination(data.pagination);
        }
      } catch {
        if (active) {
          setError("Network error while loading users.");
        }
      } finally {
        if (active) {
          setLoadingUsers(false);
        }
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [router, usersPage]);

  // Load predictions whenever predictionsPage changes.
  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const response = await fetch(
          `/api/admin/predictions?page=${predictionsPage}`,
          { cache: "no-store" }
        );
        if (response.status === 401) {
          router.push("/login");
          return;
        }
        const data = await response.json().catch(() => ({}));
        if (!active) return;
        if (!response.ok) {
          setError(data.error || "Unable to load predictions.");
          return;
        }
        setPredictions(Array.isArray(data.predictions) ? data.predictions : []);
        if (data.pagination) {
          setPredictionsPagination(data.pagination);
        }
      } catch {
        if (active) {
          setError("Network error while loading predictions.");
        }
      } finally {
        if (active) {
          setLoadingPredictions(false);
        }
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [router, predictionsPage]);

  // Changes the users table page and shows loading feedback.
  function goToUsersPage(nextPage) {
    setLoadingUsers(true);
    setUsersPage(nextPage);
  }

  // Changes the predictions table page and clears any open delete prompt.
  function goToPredictionsPage(nextPage) {
    setConfirmDeleteId(null);
    setLoadingPredictions(true);
    setPredictionsPage(nextPage);
  }

  // Deletes one prediction after inline confirmation and refreshes data.
  async function handleDeletePrediction(id) {
    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      const response = await fetch(`/api/admin/predictions/${id}`, {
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
      setSuccess("Prediction deleted successfully.");

      // Refresh stats and user prediction counts.
      setLoadingStats(true);
      setLoadingUsers(true);

      const shouldStepBack = predictions.length === 1 && predictionsPage > 1;
      if (shouldStepBack) {
        setLoadingPredictions(true);
        setPredictionsPage((prev) => prev - 1);
      } else {
        setLoadingPredictions(true);
        const predData = await fetchPredictionsData(predictionsPage);
        if (predData) {
          setPredictions(
            Array.isArray(predData.predictions) ? predData.predictions : []
          );
          if (predData.pagination) {
            setPredictionsPagination(predData.pagination);
          }
        }
        setLoadingPredictions(false);
      }

      const [statsData, usersData] = await Promise.all([
        fetchStatsData(),
        fetchUsersData(usersPage),
      ]);
      if (statsData) {
        setStats(statsData);
      }
      if (usersData) {
        setUsers(Array.isArray(usersData.users) ? usersData.users : []);
        if (usersData.pagination) {
          setUsersPagination(usersData.pagination);
        }
      }
    } catch (err) {
      setError(err?.message || "Network error while deleting prediction.");
    } finally {
      setDeletingId(null);
      setLoadingStats(false);
      setLoadingUsers(false);
      setLoadingPredictions(false);
    }
  }

  const classCounts = stats?.predictionClassCounts || [];
  const maxClassCount = Math.max(
    1,
    ...classCounts.map((item) => item.count || 0)
  );

  const dailyCounts = stats?.predictionsPerDay || [];
  const maxDailyCount = Math.max(
    1,
    ...dailyCounts.map((day) => day.count || 0)
  );
  const hasAnyDailyPredictions = dailyCounts.some((day) => day.count > 0);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      {/* Page header */}
      <section className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Platform Administration
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Monitor platform usage, telemetry fault trends, registered pilots, and
          recent AI predictions.
        </p>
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

      {/* Summary stat cards */}
      <section aria-label="Platform statistics">
        {loadingStats ? (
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
                Total Users
              </p>
              <p className="mt-2 text-3xl font-bold text-white">
                {stats?.totalUsers ?? 0}
              </p>
            </div>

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
                {stats?.totalPredictions > 0
                  ? `${stats.averageHealthScore}`
                  : "—"}
              </p>
              <p className="mt-1 text-xs text-slate-400">Out of 100</p>
            </div>
          </div>
        )}
      </section>

      {/* Charts section: Prediction Class Breakdown & Last 7 Days */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bar chart of prediction class counts (plain CSS) */}
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Fault Distribution
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Predictions by Class
          </h2>

          {loadingStats ? (
            <div className="mt-5 space-y-3">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-8 animate-pulse rounded-lg bg-slate-800/70"
                />
              ))}
            </div>
          ) : classCounts.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-700 bg-[#071124] p-6 text-center text-sm text-slate-400">
              No predictions yet. Class counts will appear after users submit
              telemetry.
            </div>
          ) : (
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
          )}
        </div>

        {/* Small column chart of predictions per day for the last 7 days (plain CSS) */}
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Activity Trend
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Predictions (Last 7 Days)
          </h2>

          {loadingStats ? (
            <div className="mt-5 h-44 animate-pulse rounded-xl bg-slate-800/70" />
          ) : (
            <div className="mt-5">
              <div className="flex h-44 items-end gap-1.5 rounded-xl border border-slate-800 bg-[#071124] px-2.5 pt-6 pb-3 sm:gap-3 sm:px-4">
                {dailyCounts.map((day) => {
                  const heightPercent =
                    day.count > 0
                      ? Math.max(12, Math.round((day.count / maxDailyCount) * 100))
                      : 4;

                  return (
                    <div
                      key={day.date}
                      title={`${day.label}: ${day.count} predictions`}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="font-mono text-[11px] font-semibold text-slate-300">
                        {day.count}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className={
                            day.count > 0
                              ? "w-full max-w-[28px] rounded-t-md bg-cyan-400 transition-all duration-300"
                              : "w-full max-w-[28px] rounded-t-md bg-slate-800"
                          }
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>
                      <span className="w-full truncate text-center text-[10px] text-slate-400 sm:text-xs">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {!hasAnyDailyPredictions && (
                <p className="mt-2 text-center text-xs text-slate-400">
                  No predictions recorded in the past 7 days.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Users table with pagination */}
      <section className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Accounts
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Registered Users ({usersPagination.total})
            </h2>
          </div>
        </div>

        {loadingUsers ? (
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#071124] p-6 text-center text-sm text-slate-400">
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-700 bg-[#071124] p-6 text-center text-sm text-slate-400">
            No users found yet.
          </div>
        ) : (
          <>
            <div className="mt-4 w-full overflow-x-auto rounded-xl border border-slate-800 bg-[#071124]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-3 py-3 font-semibold sm:px-4">Name</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Email</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Role</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">
                      Predictions
                    </th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-800/30">
                      <td className="px-3 py-3 font-medium text-white sm:px-4">
                        {user.name}
                      </td>
                      <td className="px-3 py-3 text-slate-300 sm:px-4">
                        {user.email}
                      </td>
                      <td className="px-3 py-3 sm:px-4">
                        <span
                          className={
                            user.role === "admin"
                              ? "inline-block rounded-full border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-300"
                              : "inline-block rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300"
                          }
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-200 sm:px-4">
                        {user.predictionCount}
                      </td>
                      <td className="px-3 py-3 text-slate-400 sm:px-4">
                        {formatDate(user.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Users pagination controls */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs text-slate-400">
                Page {usersPagination.page} of {usersPagination.totalPages}
              </p>
              <div className="flex w-full gap-2 sm:w-auto">
                <button
                  type="button"
                  disabled={usersPage <= 1 || loadingUsers}
                  onClick={() => goToUsersPage(Math.max(1, usersPage - 1))}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={
                    usersPage >= usersPagination.totalPages || loadingUsers
                  }
                  onClick={() => goToUsersPage(usersPage + 1)}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Recent predictions table with pagination and inline delete confirmation */}
      <section className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              Telemetry Logs
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Recent Predictions ({predictionsPagination.total})
            </h2>
          </div>
        </div>

        {loadingPredictions ? (
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#071124] p-6 text-center text-sm text-slate-400">
            Loading predictions...
          </div>
        ) : predictions.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-700 bg-[#071124] p-6 text-center text-sm text-slate-400">
            No predictions recorded yet.
          </div>
        ) : (
          <>
            <div className="mt-4 w-full overflow-x-auto rounded-xl border border-slate-800 bg-[#071124]">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-3 py-3 font-semibold sm:px-4">User</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Drone</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">
                      Prediction
                    </th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Health</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Risk</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Source</th>
                    <th className="px-3 py-3 font-semibold sm:px-4">Date</th>
                    <th className="px-3 py-3 text-right font-semibold sm:px-4">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {predictions.map((item) => {
                    const isConfirming = confirmDeleteId === item.id;
                    const isDeleting = deletingId === item.id;

                    return (
                      <tr key={item.id} className="hover:bg-slate-800/30">
                        <td className="px-3 py-3 text-slate-200 sm:px-4">
                          {item.userEmail}
                        </td>
                        <td className="px-3 py-3 text-slate-300 sm:px-4">
                          {item.droneName || (
                            <span className="text-slate-500">No drone</span>
                          )}
                        </td>
                        <td className="px-3 py-3 font-medium text-white sm:px-4">
                          {item.prediction}
                        </td>
                        <td className="px-3 py-3 font-mono text-cyan-300 sm:px-4">
                          {item.healthScore}
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${getRiskBadgeClass(
                              item.riskLevel
                            )}`}
                          >
                            {item.riskLevel}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-300 sm:px-4">
                          {item.source}
                        </td>
                        <td className="px-3 py-3 text-slate-400 sm:px-4">
                          {formatDate(item.createdAt, true)}
                        </td>
                        <td className="px-3 py-3 text-right sm:px-4">
                          {isConfirming ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <span className="text-xs font-medium text-red-200">
                                Are you sure?
                              </span>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDeletePrediction(item.id)}
                                className="rounded-lg bg-red-500 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                              >
                                {isDeleting ? "Deleting..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-700 bg-[#0d1b36] px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-200 transition hover:bg-red-500/20 cursor-pointer"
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

            {/* Predictions pagination controls */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs text-slate-400">
                Page {predictionsPagination.page} of{" "}
                {predictionsPagination.totalPages}
              </p>
              <div className="flex w-full gap-2 sm:w-auto">
                <button
                  type="button"
                  disabled={predictionsPage <= 1 || loadingPredictions}
                  onClick={() =>
                    goToPredictionsPage(Math.max(1, predictionsPage - 1))
                  }
                  className="flex-1 rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={
                    predictionsPage >= predictionsPagination.totalPages ||
                    loadingPredictions
                  }
                  onClick={() => goToPredictionsPage(predictionsPage + 1)}
                  className="flex-1 rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
