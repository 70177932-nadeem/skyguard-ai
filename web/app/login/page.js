// Login page for signing into an existing SkyGuard AI account.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DroneScanOverlay, {
  getPilotInitials,
  useDroneScanAuth,
} from "@/components/DroneScanOverlay";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    showScan,
    scanStatus,
    startScan,
    markScanSuccess,
    markScanError,
    handleScanDone,
    handleScanClose,
  } = useDroneScanAuth(() => {
    // Navigate to the protected dashboard and refresh server session state.
    router.push("/dashboard");
    router.refresh();
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    // Show the scan overlay and start the login request at the same time.
    startScan();

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "Invalid email or password");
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
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-[#071124] px-4 py-8 text-slate-100 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-block text-2xl font-bold tracking-tight text-white">
            SkyGuard <span className="text-cyan-400">AI</span>
          </Link>
          <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-cyan-400" />
          <h1 className="mt-4 text-xl font-semibold text-white">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in to access your flight dashboard
          </p>
        </div>

        {/* Display authentication errors clearly */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-300">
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
              className="w-full rounded-xl border border-slate-700 bg-[#071124] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-300">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-700 bg-[#071124] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-medium text-cyan-400 hover:text-cyan-300">
            Sign up
          </Link>
        </p>
      </div>

      {showScan && (
        <DroneScanOverlay
          open={showScan}
          status={scanStatus}
          initials={getPilotInitials({ email })}
          onDone={handleScanDone}
          onClose={handleScanClose}
        />
      )}
    </main>
  );
}
