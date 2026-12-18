// Registration page for creating a new SkyGuard AI account.
"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DroneScanOverlay, {
  getPilotInitials,
  useDroneScanAuth,
} from "@/components/DroneScanOverlay";
import {
  Button,
  Card,
  DroneLogoIcon,
  inputClassName,
  labelClassName,
} from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleScanReset = useCallback(() => {
    setLoading(false);
  }, []);

  const {
    showScan,
    scanStatus,
    scanKey,
    startScan,
    markScanSuccess,
    markScanError,
    handleScanDone,
    handleScanClose,
  } = useDroneScanAuth(() => {
    // Navigate to the protected dashboard and refresh server session state.
    router.push("/dashboard");
    router.refresh();
  }, handleScanReset);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    // Show the scan overlay and start the registration request at the same time.
    startScan();

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "Unable to create account.");
        markScanError();
        setLoading(false);
        return;
      }

      markScanSuccess();
    } catch {
      setError("Network error. Please check your connection and try again.");
      markScanError();
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-background px-4 pt-20 pb-8 font-sans text-text sm:py-8">
      <div className="relative w-full max-w-md">
        {showScan && (
          <DroneScanOverlay
            key={scanKey}
            open={showScan}
            status={scanStatus}
            initials={getPilotInitials({ name, email })}
            onDone={handleScanDone}
            onClose={handleScanClose}
          />
        )}
        <Card className="w-full overflow-hidden shadow-[0_20px_50px_rgba(31,26,23,0.08)]">
        {/* Orange gradient header strip with drone icon */}
        <div className="bg-gradient-to-r from-[#FF6B1A] via-[#FF8C42] to-[#E0560A] px-6 py-5 text-center text-white">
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
