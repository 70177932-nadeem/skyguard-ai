// Public landing page for SkyGuard AI.
// Logged-in users are redirected to /dashboard; guests see the 3D hero and product overview.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import HeroDrone from "@/components/HeroDrone";
import ScrollReveal from "@/components/ScrollReveal";

// Checks the session cookie inside a Suspense boundary (required by Next.js 16 Cache Components).
async function AuthRedirect() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }
  return null;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Enter readings",
    description:
      "Share vibration, temperature, battery voltage, current, and motor RPM — or pick a quick preset.",
  },
  {
    step: "02",
    title: "AI analyses them",
    description:
      "Our trained Random Forest model compares your telemetry against healthy and fault patterns.",
  },
  {
    step: "03",
    title: "Get a score and advice",
    description:
      "See a 0–100 health score, risk level, class probabilities, and a clear pre-flight recommendation.",
  },
];

const EXPERIENCE_MODES = [
  {
    badge: "No flight log needed",
    title: "Beginner mode",
    description:
      "Just answer 4 simple questions about vibration, motor heat, battery life, and flight feel — SkyGuard maps your answers automatically.",
    highlight: "Best for hobbyists and quick field checks",
  },
  {
    badge: "Full telemetry control",
    title: "Advanced mode",
    description:
      "Enter real readings from your flight controller log with interactive sliders, exact number inputs, and live status zone labels.",
    highlight: "Best for lab testing and log inspections",
  },
];

const DETECTION_CLASSES = [
  {
    title: "Healthy",
    badge: "Low risk",
    badgeStyle: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    accentBar: "bg-emerald-400",
    description:
      "Balanced motor vibration, safe operating temperature, and steady battery voltage under load.",
  },
  {
    title: "Motor Fault",
    badge: "Inspect drivetrain",
    badgeStyle: "border-rose-400/40 bg-rose-400/10 text-rose-300",
    accentBar: "bg-rose-400",
    description:
      "Flags signs of bearing wear, propeller imbalance, or winding stress from elevated vibration, heat, or RPM drops.",
  },
  {
    title: "Battery Fault",
    badge: "Check power pack",
    badgeStyle: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    accentBar: "bg-amber-400",
    description:
      "Detects voltage sag under load, high internal resistance, weak cells, or deep discharge before takeoff.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#071124] font-sans text-slate-100">
      {/* Redirect signed-in users without blocking the initial landing shell */}
      <Suspense fallback={null}>
        <AuthRedirect />
      </Suspense>

      {/* Sticky top navigation bar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#071124]/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-tight text-white sm:text-lg"
          >
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]"
            />
            <span>
              SkyGuard <span className="text-cyan-400">AI</span>
            </span>
          </Link>

          <nav aria-label="Guest navigation" className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl border border-slate-700 bg-[#0d1b36] px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white sm:px-4 sm:py-2"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-cyan-400 px-3 py-1.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:px-4 sm:py-2"
            >
              Sign up
            </Link>
          </nav>
        </div>
      </header>

      {/* Main landing page content */}
      <main className="flex-1">
        {/* Hero section: text renders immediately, 3D drone lazy-loads beside/below */}
        <section className="relative overflow-hidden border-b border-slate-800/70">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.14),transparent_70%)]"
          />
          <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-10 lg:py-16">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold tracking-wide text-cyan-300">
                Pre-flight drone health predictor
              </p>

              <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Know your drone is safe before it flies
              </h1>

              <p className="mt-4 text-base text-slate-300 sm:text-lg">
                Turn five telemetry readings into an instant 0–100 health score and fault check.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:w-auto sm:min-w-[150px]"
                >
                  Get started
                </Link>
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-cyan-400/40 bg-[#0d1b36] px-6 py-3 text-sm font-semibold text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-400/10 sm:w-auto sm:min-w-[140px]"
                >
                  Login
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroDrone />
            </div>
          </div>
        </section>

        {/* Section 1: How it works (3 steps) */}
        <section
          aria-labelledby="how-it-works-heading"
          className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
        >
          <ScrollReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Simple workflow
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                How it works
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <article
                  key={item.step}
                  className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-lg"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 font-mono text-xs font-bold text-cyan-300">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* Section 2: Beginner or advanced (2 cards) */}
        <section
          aria-labelledby="modes-heading"
          className="border-y border-slate-800/70 bg-[#09152c]"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <ScrollReveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Built for every pilot
                </p>
                <h2
                  id="modes-heading"
                  className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  Beginner or advanced
                </h2>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
                {EXPERIENCE_MODES.map((mode) => (
                  <article
                    key={mode.title}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-lg"
                  >
                    <div>
                      <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                        {mode.badge}
                      </span>
                      <h3 className="mt-4 text-xl font-semibold text-white">
                        {mode.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-300">
                        {mode.description}
                      </p>
                    </div>
                    <p className="mt-5 border-t border-slate-800 pt-4 text-xs font-medium text-slate-400">
                      {mode.highlight}
                    </p>
                  </article>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Section 3: What it detects (3 cards) */}
        <section
          aria-labelledby="detects-heading"
          className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
        >
          <ScrollReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Classification output
              </p>
              <h2
                id="detects-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                What it detects
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {DETECTION_CLASSES.map((item) => (
                <article
                  key={item.title}
                  className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-lg"
                >
                  <div className={`h-1 w-12 rounded-full ${item.accentBar}`} />
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-white">
                      {item.title}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.badgeStyle}`}
                    >
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </ScrollReveal>
        </section>
      </main>

      {/* Footer with prototype disclaimer */}
      <footer className="border-t border-slate-800/80 bg-[#060f20]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Prototype trained on simulated data. Not a replacement for a professional inspection.
          </p>
          <p className="font-medium text-slate-500">SkyGuard AI</p>
        </div>
      </footer>
    </div>
  );
}
