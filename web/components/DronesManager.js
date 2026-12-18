// Client component that handles creating, listing, editing, and deleting drones.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  DroneLogoIcon,
  inputClassName,
  labelClassName,
} from "@/components/ui";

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
      <Card className="p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
          Fleet Management
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-text sm:text-3xl">
          My Drones
        </h1>
        <p className="mt-1 text-sm text-muted">
          Add, update, and organize the drones in your SkyGuard AI fleet.
        </p>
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

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Shared Add / Edit drone form */}
        <section ref={formRef} className="min-w-0 lg:col-span-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-text">
                {editingId ? "Edit drone" : "Add drone"}
              </h2>
              {editingId && <Badge variant="orange">Editing</Badge>}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="drone-name" className={labelClassName}>
                  Drone name <span className="text-primary">*</span>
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
                  className={inputClassName}
                />
              </div>

              <div>
                <label htmlFor="drone-model" className={labelClassName}>
                  Model <span className="text-xs font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="drone-model"
                  name="model"
                  type="text"
                  maxLength={60}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g., DJI Matrice 350"
                  className={inputClassName}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="drone-notes" className="block text-sm font-semibold text-text">
                    Notes <span className="text-xs font-normal text-muted">(optional)</span>
                  </label>
                  <span className="text-xs text-muted">{notes.length}/300</span>
                </div>
                <textarea
                  id="drone-notes"
                  name="notes"
                  rows={3}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Battery health, propeller checks, or mission notes..."
                  className={inputClassName}
                />
              </div>

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={submitting}
                  className="w-full"
                >
                  {submitting
                    ? editingId
                      ? "Saving..."
                      : "Adding..."
                    : editingId
                      ? "Save changes"
                      : "Add drone"}
                </Button>

                {editingId && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      resetForm();
                      setError("");
                    }}
                    disabled={submitting}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </section>

        {/* Drone cards list */}
        <section className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-lg font-bold text-text">Your Fleet</h2>
            {!loadingList && (
              <span className="text-xs font-semibold text-muted">
                {drones.length} {drones.length === 1 ? "drone" : "drones"}
              </span>
            )}
          </div>

          {loadingList ? (
            <div className="space-y-4">
              <p className="sr-only">Loading your drones...</p>
              {[1, 2].map((skeleton) => (
                <Card key={skeleton} className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-xl bg-border motion-reduce:animate-none" />
                    <div className="space-y-2">
                      <div className="h-4 w-36 animate-pulse rounded bg-border motion-reduce:animate-none" />
                      <div className="h-3 w-24 animate-pulse rounded bg-border/70 motion-reduce:animate-none" />
                    </div>
                  </div>
                  <div className="mt-4 h-8 w-32 animate-pulse rounded-full bg-border/60 motion-reduce:animate-none" />
                </Card>
              ))}
            </div>
          ) : drones.length === 0 ? (
            <Card className="border-dashed p-8 text-center">
              <p className="text-sm font-medium text-muted">
                No drones yet. Add your first drone.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {drones.map((drone) => {
                const isConfirming = confirmDeleteId === drone.id;
                const isDeleting = deletingId === drone.id;

                return (
                  <Card key={drone.id} className="p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"
                        >
                          <DroneLogoIcon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-lg font-bold text-text">
                            {drone.name}
                          </h3>
                          <p className="mt-0.5 break-words text-sm font-medium text-primary-dark">
                            {drone.model ? drone.model : "No model specified"}
                          </p>
                        </div>
                      </div>

                      {drone.createdAt && (
                        <span className="shrink-0 text-xs text-muted">
                          Added {new Date(drone.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {drone.notes && (
                      <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-border bg-background/80 px-3.5 py-2.5 text-sm text-text/90">
                        {drone.notes}
                      </p>
                    )}

                    {/* Card actions or inline delete confirmation */}
                    <div className="mt-4 border-t border-border pt-3.5">
                      {isConfirming ? (
                        <div className="flex flex-col gap-2.5 rounded-xl border border-danger/30 bg-danger/8 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <span className="text-sm font-semibold text-[#B42318]">
                            Are you sure?
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="danger"
                              size="xs"
                              onClick={() => handleDelete(drone.id)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? "Deleting..." : "Yes"}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="xs"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isDeleting}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="orangeOutline"
                            size="sm"
                            onClick={() => startEdit(drone)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => {
                              setConfirmDeleteId(drone.id);
                              setError("");
                              setSuccess("");
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
