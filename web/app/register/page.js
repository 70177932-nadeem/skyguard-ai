// Registration page for creating a new SkyGuard AI account.
"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  DroneLogoIcon,
  inputClassName,
  labelClassName,
} from "@/components/ui";

// Load PilotDrone only in the browser with a fixed-height placeholder to prevent layout shift.
const PilotDrone = dynamic(() => import("@/components/PilotDrone"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="pointer-events-none h-[260px] w-full"
    />
  ),
});

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState("idle");

  const mountedRef = useRef(true);
  const errorTimerRef = useRef(null);
  const navTimerRef = useRef(null);

  function clearPendingTimers() {
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  }

  // Clean up all timers and reset state on unmount or browser bfcache restore.
  useEffect(() => {
    mountedRef.current = true;

    function handlePageShow(event) {
      if (event.persisted) {
        clearPendingTimers();
        setLoading(false);
        setMood("idle");
      }
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      mountedRef.current = false;
      clearPendingTimers();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  function showErrorMood() {
    clearPendingTimers();
    setMood("error");
    errorTimerRef.current = setTimeout(() => {
      errorTimerRef.current = null;
      if (mountedRef.current) {
        setMood("idle");
      }
    }, 2000);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearPendingTimers();
    setError("");
    setLoading(true);
    setMood("scanning");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json().catch(() => ({}));
      if (!mountedRef.current) return;

      if (!response.ok) {
        setError(data.error || "Unable to create account.");
        setLoading(false);
        showErrorMood();
        return;
      }

      // Show happy drone smile briefly (at most 1s), then replace history with /dashboard.
      setMood("success");
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const delayMs = prefersReduced ? 350 : 800;

      navTimerRef.current = setTimeout(() => {
        navTimerRef.current = null;
        if (!mountedRef.current) return;
        router.replace("/dashboard");
        router.refresh();
      }, delayMs);
    } catch {
      if (!mountedRef.current) return;
      setError("Network error. Please check your connection and try again.");
      setLoading(false);
      showErrorMood();
    }
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-background px-4 py-6 font-sans text-text sm:py-8">
      <div className="relative w-full max-w-md">
        <Card className="w-full overflow-hidden shadow-[0_20px_50px_rgba(31,26,23,0.08)]">
          {/* Orange gradient header strip with drone icon */}
          <div className="bg-gradient-to-r from-[#FF6B1A] via-[#FF8C42] to-[#E0560A] px-6 py-4 text-center text-white">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2.5 text-xl font-extrabold tracking-tight text-white"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-xs">
                <DroneLogoIcon className="h-5 w-5 text-white" />
              </span>
              <span>SkyGuard AI</span>
            </Link>
          </div>

          {/* Interactive 3D PilotDrone at the top of the card */}
          <div className="pointer-events-none border-b border-border/60 bg-gradient-to-b from-[#FFF4E8]/70 to-transparent">
            <PilotDrone mood={mood} />
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-extrabold tracking-tight text-text">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-muted">
                Start monitoring drone flight health
              </p>
            </div>

            {/* Display validation or server errors clearly */}
            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-[#B42318]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className={labelClassName}>
                  Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className={inputClassName}
                />
              </div>

              <div>
                <label htmlFor="email" className={labelClassName}>
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pilot@skyguard.ai"
                  className={inputClassName}
                />
              </div>

              <div>
                <label htmlFor="password" className={labelClassName}>
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={inputClassName}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={loading}
                className="mt-2 w-full"
              >
                {loading ? "Creating account..." : "Sign up"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-primary hover:text-primary-dark"
              >
                Login
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}
