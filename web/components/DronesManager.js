// Client component that handles creating, listing, editing, and deleting drones.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function DronesManager() {
  const router = useRouter();
  const formRef = useRef(null);

  // List state
  const [drones, setDrones] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  // Form state (reused for both Add and Edit)
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [model, setModel] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Inline delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Feedback banners
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch the user's drones when the component loads.
  useEffect(() => {
    let active = true;

    async function loadDrones() {
      setLoadingList(true);
      setError("");
      try {
        const response = await fetch("/api/drones", { cache: "no-store" });

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (active) {
            setError(data.error || "Unable to load your drones.");
          }
          return;
        }

        if (active) {
          setDrones(Array.isArray(data.drones) ? data.drones : []);
        }
      } catch {
        if (active) {
          setError("Network error while loading drones. Please try again.");
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    }

    loadDrones();
    return () => {
      active = false;
    };
  }, [router]);

  // Reset the form back to "Add drone" mode.
  function resetForm() {
    setEditingId(null);
    setName("");
    setModel("");
    setNotes("");
  }

  // Load a drone into the shared form for editing.
  function startEdit(drone) {
    setEditingId(drone.id);
    setName(drone.name || "");
    setModel(drone.model || "");
    setNotes(drone.notes || "");
    setConfirmDeleteId(null);
    setError("");
    setSuccess("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // Handle form submit for either creating or updating a drone.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setError("Drone name must be between 2 and 60 characters.");
      return;
    }

    setSubmitting(true);
    const isEditing = Boolean(editingId);
    const url = isEditing ? `/api/drones/${editingId}` : "/api/drones";
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          model: model.trim(),
          notes: notes.trim(),
        }),
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Unable to save drone. Please try again.");
        return;
      }

      if (isEditing) {
        setDrones((prev) =>
          prev.map((item) => (item.id === editingId ? data.drone : item))
        );
        setSuccess("Drone updated successfully.");
      } else {
        setDrones((prev) => [data.drone, ...prev]);
        setSuccess("Drone added successfully.");
      }

      resetForm();
    } catch {
      setError("Network error while saving drone. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Confirm and delete a drone from the backend and local list.
  async function handleDelete(id) {
    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      const response = await fetch(`/api/drones/${id}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Unable to delete drone. Please try again.");
        return;
      }

      setDrones((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);

      // Clear the form if the user deleted the drone currently being edited.
      if (editingId === id) {
        resetForm();
      }

      setSuccess("Drone deleted successfully.");
    } catch {
      setError("Network error while deleting drone. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      {/* Page header */}
      <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Fleet Management
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
          My Drones
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Add, update, and organize the drones in your SkyGuard AI fleet.
        </p>
      </div>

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

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Shared Add / Edit drone form */}
        <section
          ref={formRef}
          className="min-w-0 rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-2xl sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">
              {editingId ? "Edit drone" : "Add drone"}
            </h2>
            {editingId && (
              <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
                Editing
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="drone-name"
                className="mb-1.5 block text-sm font-medium text-slate-300"
              >
                Drone name <span className="text-cyan-400">*</span>
              </label>
              <input
                id="drone-name"
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Falcon X1"
                className="w-full rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="drone-model"
                className="mb-1.5 block text-sm font-medium text-slate-300"
              >
                Model <span className="text-xs text-slate-400">(optional)</span>
              </label>
              <input
                id="drone-model"
                name="model"
                type="text"
                maxLength={60}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g., DJI Matrice 350"
                className="w-full rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="drone-notes"
                  className="block text-sm font-medium text-slate-300"
                >
                  Notes <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <span className="text-xs text-slate-400">
                  {notes.length}/300
                </span>
              </div>
              <textarea
                id="drone-notes"
                name="notes"
                rows={3}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Battery health, propeller checks, or mission notes..."
                className="w-full rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            </div>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? editingId
                    ? "Saving..."
                    : "Adding..."
                  : editingId
                    ? "Save changes"
                    : "Add drone"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setError("");
                  }}
                  disabled={submitting}
                  className="w-full rounded-xl border border-slate-700 bg-[#071124] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer sm:w-auto"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Drone cards list */}
        <section className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-lg font-semibold text-white">Your Fleet</h2>
            {!loadingList && (
              <span className="text-xs font-medium text-slate-400">
                {drones.length} {drones.length === 1 ? "drone" : "drones"}
              </span>
            )}
          </div>

          {loadingList ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-8 text-center text-sm text-slate-400 shadow-2xl">
              Loading your drones...
            </div>
          ) : drones.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-8 text-center shadow-2xl">
              <p className="text-sm font-medium text-slate-300">
                No drones yet. Add your first drone.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {drones.map((drone) => {
                const isConfirming = confirmDeleteId === drone.id;
                const isDeleting = deletingId === drone.id;

                return (
                  <article
                    key={drone.id}
                    className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-5 shadow-xl"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-lg font-semibold text-white">
                          {drone.name}
                        </h3>
                        <p className="mt-0.5 break-words text-sm text-cyan-300">
                          {drone.model ? drone.model : "No model specified"}
                        </p>
                      </div>

                      {drone.createdAt && (
                        <span className="shrink-0 text-xs text-slate-400">
                          Added{" "}
                          {new Date(drone.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {drone.notes && (
                      <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-slate-800 bg-[#071124] px-3.5 py-2.5 text-sm text-slate-300">
                        {drone.notes}
                      </p>
                    )}

                    {/* Card actions or inline delete confirmation */}
                    <div className="mt-4 border-t border-slate-800 pt-3.5">
                      {isConfirming ? (
                        <div className="flex flex-col gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <span className="text-sm font-medium text-red-200">
                            Are you sure?
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(drone.id)}
                              disabled={isDeleting}
                              className="rounded-lg bg-red-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                            >
                              {isDeleting ? "Deleting..." : "Yes"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isDeleting}
                              className="rounded-lg border border-slate-600 bg-[#071124] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(drone)}
                            className="rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-4 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-400/20 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(drone.id);
                              setError("");
                              setSuccess("");
                            }}
                            className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 cursor-pointer"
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
          )}
        </section>
      </div>
    </div>
  );
}
