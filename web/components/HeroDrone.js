// Client wrapper that lazy-loads the 3D DroneScene only in the browser
// so the landing page text and buttons appear immediately.
"use client";

import dynamic from "next/dynamic";

// Calm dark-navy placeholder shown while the Three.js bundle loads.
function DronePlaceholder() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading 3D drone preview"
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#08152d]/80 px-6 text-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.14),transparent_65%)]"
      />
      <div className="relative h-12 w-12 rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin motion-reduce:animate-none" />
      <p className="relative mt-4 text-xs font-medium tracking-wide text-slate-300">
        Loading 3D drone preview...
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
    <div className="h-[320px] w-full sm:h-[360px]">
      <DroneScene />
    </div>
  );
}
