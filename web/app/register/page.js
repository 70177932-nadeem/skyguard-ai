// Registration page for creating a new SkyGuard AI account.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DroneScanOverlay, {
  getPilotInitials,
  useDroneScanAuth,
} from "@/components/DroneScanOverlay";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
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
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-[#071124] px-4 py-8 text-slate-100 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-block text-2xl font-bold tracking-tight text-white">
            SkyGuard <span className="text-cyan-400">AI</span>
          </Link>
          <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-cyan-400" />
          <h1 className="mt-4 text-xl font-semibold text-white">Create your account</h1>
          <p className="mt-1 text-sm text-slate-400">
            Start monitoring drone flight health
          </p>
        </div>

        {/* Display validation or server errors clearly */}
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
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-300">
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
              className="w-full rounded-xl border border-slate-700 bg-[#071124] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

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
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-slate-700 bg-[#071124] px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-cyan-400 hover:text-cyan-300">
            Login
          </Link>
        </p>
      </div>

      {showScan && (
        <DroneScanOverlay
          open={showScan}
          status={scanStatus}
          initials={getPilotInitials({ name, email })}
          onDone={handleScanDone}
          onClose={handleScanClose}
        />
      )}
    </main>
  );
}
