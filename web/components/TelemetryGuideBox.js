// Collapsible beginner guide explaining where drone telemetry readings come from.
"use client";

import { useState } from "react";

export default function TelemetryGuideBox() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mb-5 rounded-xl border border-slate-800 bg-[#071124]">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="telemetry-guide-content"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
      >
        <span>Where do I get these values?</span>
        <span
          aria-hidden="true"
          className={`shrink-0 text-xs text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          ▼
        </span>
      </button>

      {isOpen && (
        <div
          id="telemetry-guide-content"
          className="space-y-2 border-t border-slate-800 px-4 py-3 text-xs leading-relaxed text-slate-300"
        >
          <p>
            These readings come from a drone&apos;s flight log (for example in
            Mission Planner or QGroundControl) or from onboard sensors like a
            power module, ESC telemetry, or a battery checker.
          </p>
          <p className="text-slate-400">
            No drone or sensor yet? Click any of the example buttons below (or{" "}
            <span className="font-medium text-cyan-300">Simulate flight</span>)
            to fill in realistic values and explore how the app works.
          </p>
        </div>
      )}
    </div>
  );
}
