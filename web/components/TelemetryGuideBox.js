// Collapsible beginner guide explaining where drone telemetry readings come from.
"use client";

import { useState } from "react";

export default function TelemetryGuideBox() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mb-5 rounded-xl border border-border bg-background/80">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="telemetry-guide-content"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-primary-dark transition hover:text-primary"
      >
        <span>Where do I get these values?</span>
        <span
          aria-hidden="true"
          className={`shrink-0 text-xs text-muted transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          ▼
        </span>
      </button>

      {isOpen && (
        <div
          id="telemetry-guide-content"
          className="space-y-2 border-t border-border px-4 py-3 text-xs leading-relaxed text-text/85"
        >
          <p>
            These readings come from a drone&apos;s flight log (for example in
            Mission Planner or QGroundControl) or from onboard sensors like a
            power module, ESC telemetry, or a battery checker.
          </p>
          <p className="text-muted">
            No drone or sensor yet? Click any of the example buttons below (or{" "}
            <span className="font-semibold text-primary-dark">Simulate flight</span>)
            to fill in realistic values and explore how the app works.
          </p>
        </div>
      )}
    </div>
  );
}
