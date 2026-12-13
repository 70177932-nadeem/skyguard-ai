// Landing page for SkyGuard AI with navigation buttons to log in or sign up.
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-[#071124] px-4 py-8 text-center text-slate-100 font-sans">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-2xl sm:p-10">
        <div className="mx-auto h-1 w-16 rounded-full bg-cyan-400" />
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          SkyGuard <span className="text-cyan-400">AI</span>
        </h1>
        <p className="mt-3 text-base font-medium text-slate-300 sm:text-lg">
          Drone Flight Health and Crash Predictor
        </p>

        {/* Responsive action buttons for authentication */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="w-full rounded-xl border border-cyan-400/50 bg-cyan-400/10 px-6 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/20 sm:w-auto sm:min-w-[140px]"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="w-full rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:w-auto sm:min-w-[140px]"
          >
            Sign up
          </Link>
        </div>
      </div>
    </main>
  );
}
