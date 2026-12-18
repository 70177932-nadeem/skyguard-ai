// Public landing page for SkyGuard AI.
// Logged-in users are redirected to /dashboard; guests see the warm hero, 3D drone, and overview.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import HeroDrone from "@/components/HeroDrone";
import Reveal from "@/components/Reveal";
import Warmup from "@/components/Warmup";
import { Badge, Button, Card, DroneLogoIcon } from "@/components/ui";

// Checks the session cookie inside a Suspense boundary (required by Next.js 16 Cache Components).
async function AuthRedirect() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }
  return null;
}

const STATS_ITEMS = [
  { value: "6,000", label: "simulated flights" },
  { value: "5", label: "sensor readings" },
  { value: "3", label: "fault classes" },
  { value: "86%", label: "test accuracy" },
];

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
    badgeVariant: "orange",
    title: "Beginner mode",
    description:
      "Just answer 4 simple questions about vibration, motor heat, battery life, and flight feel — SkyGuard maps your answers automatically.",
    highlight: "Best for hobbyists and quick field checks",
  },
  {
    badge: "Full telemetry control",
    badgeVariant: "sky",
    title: "Advanced mode",
    description:
      "Enter real readings from your flight controller log with interactive sliders, exact number inputs, and live status zone labels.",
    highlight: "Best for lab testing and log inspections",
  },
];

const DETECTION_CLASSES = [
  {
    key: "healthy",
    title: "Healthy",
    badge: "Low risk",
    badgeVariant: "green",
    iconBg: "bg-success/12 text-success",
    description:
      "Balanced motor vibration, safe operating temperature, and steady battery voltage under load.",
  },
  {
    key: "motor",
    title: "Motor Fault",
    badge: "Inspect drivetrain",
    badgeVariant: "red",
    iconBg: "bg-danger/12 text-danger",
    description:
      "Flags signs of bearing wear, propeller imbalance, or winding stress from elevated vibration, heat, or RPM drops.",
  },
  {
    key: "battery",
    title: "Battery Fault",
    badge: "Check power pack",
    badgeVariant: "amber",
    iconBg: "bg-warning/15 text-[#B45309]",
    description:
      "Detects voltage sag under load, high internal resistance, weak cells, or deep discharge before takeoff.",
  },
];

const TECH_STACK = [
  "Next.js",
  "FastAPI",
  "scikit-learn",
  "MongoDB",
  "Vercel",
];

// Simple inline SVG icons for each detection outcome card.
function DetectionIcon({ kind }) {
  if (kind === "healthy") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
        <path
          d="M12 3L19 6V11.5C19 16 15.9 19.9 12 21C8.1 19.9 5 16 5 11.5V6L12 3Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M9 12.2L11.2 14.4L15.5 9.8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "motor") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        <path
          d="M12 3V7M12 17V21M3 12H7M17 12H21M5.6 5.6L8.5 8.5M15.5 15.5L18.4 18.4M18.4 5.6L15.5 8.5M8.5 15.5L5.6 18.4"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
      <rect
        x="3"
        y="7"
        width="16"
        height="10"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M21 10V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M11.5 9.5L9.5 12H12.5L10.5 14.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background font-sans text-text">
      <Warmup />
      {/* Redirect signed-in users without blocking the initial landing shell */}
      <Suspense fallback={null}>
        <AuthRedirect />
      </Suspense>

      {/* Light sticky top navigation bar */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-md shadow-[0_6px_24px_rgba(31,26,23,0.06)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 text-base font-extrabold tracking-tight text-text sm:text-lg"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <DroneLogoIcon className="h-5 w-5" />
            </span>
            <span>
              SkyGuard <span className="text-primary">AI</span>
            </span>
          </Link>

          <nav aria-label="Guest navigation" className="flex items-center gap-2 sm:gap-2.5">
            <Button href="/login" variant="secondary" size="sm" className="px-4 py-2 text-xs sm:text-sm">
              Login
            </Button>
            <Button href="/register" variant="primary" size="sm" className="px-4 py-2 text-xs sm:text-sm">
              Sign up
            </Button>
          </nav>
        </div>
      </header>

      {/* Main landing page content */}
      <main className="flex-1">
        {/* Hero on deep espresso-to-bronze gradient with soft orange glow and subtle sky accent */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#231914] via-[#2F2018] to-[#3B281E] text-white">
          {/* Ambient radial glows so the 3D drone pops */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_74%_42%,rgba(255,140,66,0.28),transparent_48%),radial-gradient(circle_at_88%_18%,rgba(56,189,248,0.14),transparent_36%),radial-gradient(circle_at_15%_80%,rgba(255,107,26,0.14),transparent_42%)]"
          />

          <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:py-20">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-glow-orange/35 bg-glow-orange/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#FFD4B8]">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
                Pre-flight drone health predictor
              </span>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.1]">
                Know your drone is safe before it flies
              </h1>

              <p className="mt-4 text-base text-[#E7D8CB] sm:text-lg">
                Turn five telemetry readings into an instant 0–100 health score and fault check.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  href="/register"
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto sm:min-w-[160px]"
                >
                  Get started
                </Button>
                <Button
                  href="/login"
                  variant="heroSecondary"
                  size="lg"
                  className="w-full sm:w-auto sm:min-w-[140px]"
                >
                  Login
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroDrone />
            </div>
          </div>
        </section>

        {/* (a) Stats strip with true model & dataset numbers */}
        <section aria-label="Model highlights" className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-12">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {STATS_ITEMS.map((stat, index) => (
              <Reveal key={stat.label} delay={index * 60}>
                <Card hover className="h-full px-4 py-5 text-center sm:px-6">
                  <p className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-muted sm:text-sm">
                    {stat.label}
                  </p>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        {/* (b) How it works with big numbers 01, 02, 03 */}
        <section
          aria-labelledby="how-it-works-heading"
          className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
        >
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                Simple workflow
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl"
              >
                How it works
              </h2>
            </div>
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
            {HOW_IT_WORKS_STEPS.map((item, index) => (
              <Reveal key={item.step} delay={index * 80} className="h-full">
                <Card hover className="h-full p-6 sm:p-7">
                  <span className="block text-4xl font-extrabold tracking-tight text-primary/85 sm:text-5xl">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-xl font-bold text-text">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {item.description}
                  </p>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        {/* (c) Beginner or advanced (two cards) */}
        <section
          aria-labelledby="modes-heading"
          className="border-y border-border bg-[#FFF4E8]/70"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <Reveal>
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-widest text-primary">
                  Built for every pilot
                </p>
                <h2
                  id="modes-heading"
                  className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl"
                >
                  Beginner or advanced
                </h2>
              </div>
            </Reveal>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
              {EXPERIENCE_MODES.map((mode, index) => (
                <Reveal key={mode.title} delay={index * 80} className="h-full">
                  <Card
                    hover
                    className="flex h-full flex-col justify-between p-6 sm:p-8"
                  >
                    <div>
                      <Badge variant={mode.badgeVariant}>{mode.badge}</Badge>
                      <h3 className="mt-4 text-2xl font-bold text-text">
                        {mode.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">
                        {mode.description}
                      </p>
                    </div>
                    <p className="mt-6 border-t border-border pt-4 text-xs font-semibold text-text/80">
                      {mode.highlight}
                    </p>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* (d) What it detects (three cards with simple inline SVG icons) */}
        <section
          aria-labelledby="detects-heading"
          className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
        >
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                Classification output
              </p>
              <h2
                id="detects-heading"
                className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl"
              >
                What it detects
              </h2>
            </div>
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
            {DETECTION_CLASSES.map((item, index) => (
              <Reveal key={item.title} delay={index * 80} className="h-full">
                <Card hover className="h-full p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.iconBg}`}
                    >
                      <DetectionIcon kind={item.key} />
                    </span>
                    <Badge variant={item.badgeVariant}>{item.badge}</Badge>
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-text">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {item.description}
                  </p>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        {/* (e) Slow CSS-only scrolling strip of technology names */}
        <section
          aria-label="Powered by technologies"
          className="border-t border-border bg-surface/65 py-8"
        >
          <Reveal>
            <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-muted">
              Built with
            </p>
            <div className="tech-marquee-viewport relative mt-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
              <div className="tech-marquee-track items-center gap-4">
                <div className="flex items-center gap-4 pr-4">
                  {TECH_STACK.map((tech) => (
                    <span
                      key={tech}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-sm font-semibold text-text shadow-xs"
                    >
                      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary/75" />
                      {tech}
                    </span>
                  ))}
                </div>
                {/* Duplicate set creates a seamless CSS marquee loop; hidden for screen readers and reduced motion */}
                <div
                  aria-hidden="true"
                  className="tech-marquee-duplicate flex items-center gap-4 pr-4"
                >
                  {TECH_STACK.map((tech) => (
                    <span
                      key={`dup-${tech}`}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-sm font-semibold text-text shadow-xs"
                    >
                      <span className="h-2 w-2 rounded-full bg-primary/75" />
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          </Reveal>
        </section>
      </main>

      {/* (f) Footer with prototype disclaimer */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Prototype trained on simulated data. Not a replacement for a professional inspection.
          </p>
          <p className="font-semibold text-text">SkyGuard AI</p>
        </div>
      </footer>
    </div>
  );
}
