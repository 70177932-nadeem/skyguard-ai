// Client wrapper that lazy-loads the 3D DroneScene only in the browser
// so the landing page text and buttons appear right away without blocking.
"use client";

import dynamic from "next/dynamic";

// Calm warm placeholder shown while the Three.js bundle loads.
function DronePlaceholder() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading 3D drone preview"
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#1B120E]/70 px-6 text-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,140,66,0.2),transparent_62%),radial-gradient(circle_at_75%_25%,rgba(56,189,248,0.12),transparent_48%)]"
      />
      <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-glow-orange/40 bg-glow-orange/10 animate-pulse motion-reduce:animate-none">
        <span className="h-3 w-3 rounded-full bg-glow-orange" />
      </div>
      <p className="relative mt-4 text-xs font-medium tracking-wide text-[#E7D8CB]">
        Preparing 3D drone preview...
      </p>
    </div>
  );
}

const DroneScene = dynamic(() => import("@/components/DroneScene"), {
  ssr: false,
  loading: () => <DronePlaceholder />,
});

export default function HeroDrone() {
  return (
    <div className="h-[320px] w-full sm:h-[340px]">
      <DroneScene />
    </div>
  );
}
