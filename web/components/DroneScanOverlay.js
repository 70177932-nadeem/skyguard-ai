// Lightweight floating SVG drone assistant for login and registration verification.
// Resets cleanly on mount/unmount and browser pageshow (bfcache Back navigation)
// so status states never stick on screen, and never blocks form interaction.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MIN_SCAN_WAIT_MS = 550;
const SUCCESS_HOLD_MS = 700;
const ERROR_HOLD_MS = 1500;
const FADE_OUT_MS = 200;

// Shared hook that coordinates an auth API request with the floating drone assistant timing.
export function useDroneScanAuth(onSuccessNavigate, onReset) {
  const [showScan, setShowScan] = useState(false);
  const [scanStatus, setScanStatus] = useState("scanning");
  const [scanKey, setScanKey] = useState(0);
  const authResultRef = useRef("pending");
  const navigatedRef = useRef(false);
  const successTimerRef = useRef(null);
  const submitTimeRef = useRef(0);
  const onNavigateRef = useRef(onSuccessNavigate);
  const onResetRef = useRef(onReset);

  useEffect(() => {
    onNavigateRef.current = onSuccessNavigate;
    onResetRef.current = onReset;
  }, [onSuccessNavigate, onReset]);

  const resetScan = useCallback(() => {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    authResultRef.current = "pending";
    navigatedRef.current = false;
    submitTimeRef.current = 0;
    setScanStatus("scanning");
    setShowScan(false);
  }, []);

  // Reset on mount/unmount and when returning via browser Back (pageshow / bfcache).
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      resetScan();
    });

    function handlePageShow() {
      resetScan();
      onResetRef.current?.();
    }

    function handlePageHide() {
      resetScan();
      onResetRef.current?.();
    }

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("pagehide", handlePageHide);
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      authResultRef.current = "pending";
      navigatedRef.current = false;
    };
  }, [resetScan]);

  function finishNavigation() {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    setShowScan(false);
    setScanStatus("scanning");
    onNavigateRef.current?.();
  }

  function startScan() {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    authResultRef.current = "pending";
    navigatedRef.current = false;
    submitTimeRef.current = performance.now();
    setScanKey((prev) => prev + 1);
    setScanStatus("scanning");
    setShowScan(true);
  }

  function markScanSuccess() {
    if (authResultRef.current === "skipped") {
      finishNavigation();
      return;
    }

    authResultRef.current = "success";
    const elapsedMs = performance.now() - submitTimeRef.current;
    const waitMs = Math.max(0, MIN_SCAN_WAIT_MS - elapsedMs);

    if (waitMs === 0) {
      setScanStatus("success");
    } else {
      successTimerRef.current = setTimeout(() => {
        setScanStatus("success");
      }, waitMs);
    }
  }

  function markScanError() {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    authResultRef.current = "error";
    setScanStatus("error");
  }

  const handleScanDone = useCallback(() => {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }

    if (authResultRef.current === "success") {
      finishNavigation();
      return;
    }

    if (authResultRef.current === "pending") {
      authResultRef.current = "skipped";
      setShowScan(false);
    }
  }, []);

  const handleScanClose = useCallback(() => {
    setShowScan(false);
    setScanStatus("scanning");
  }, []);

  return {
    showScan,
    scanStatus,
    scanKey,
    startScan,
    markScanSuccess,
    markScanError,
    handleScanDone,
    handleScanClose,
  };
}

// Builds 1-2 uppercase initials from the pilot's name or email address.
export function getPilotInitials({ name = "", email = "" } = {}) {
  const cleanName = name.trim();
  if (cleanName) {
    const words = cleanName.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    }
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
  }

  const localPart = email.trim().split("@")[0] || "";
  if (localPart) {
    const parts = localPart.split(/[._+-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return localPart.slice(0, 2).toUpperCase();
  }

  return "SG";
}

// Cute animated SVG drone companion with scanning, happy (^_^), and error (>_<) faces.
function DroneAssistantSvg({ status }) {
  const isSuccess = status === "success";
  const isError = status === "error";

  const accentColor = isSuccess
    ? "#12B76A"
    : isError
      ? "#EF4444"
      : "#38BDF8";

  const rotorColor = isSuccess
    ? "#34D399"
    : isError
      ? "#FCA5A5"
      : "#38BDF8";

  return (
    <svg
      viewBox="0 0 84 64"
      fill="none"
      aria-hidden="true"
      className="h-11 w-14 shrink-0 overflow-visible"
    >
      {/* Left & right rotor arms */}
      <path
        d="M25 27L15 16M59 27L69 16"
        stroke="#64748B"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Motor hubs */}
      <circle cx="15" cy="15" r="3" fill="#0F172A" />
      <circle cx="69" cy="15" r="3" fill="#0F172A" />

      {/* Spinning left rotor */}
      <g className={isError ? "" : "drone-rotor-spin"}>
        <ellipse cx="15" cy="11" rx="12" ry="2.4" fill={rotorColor} fillOpacity="0.45" />
        <rect x="4" y="10" width="22" height="2" rx="1" fill="#0284C7" />
      </g>

      {/* Spinning right rotor */}
      <g className={isError ? "" : "drone-rotor-spin"}>
        <ellipse cx="69" cy="11" rx="12" ry="2.4" fill={rotorColor} fillOpacity="0.45" />
        <rect x="58" y="10" width="22" height="2" rx="1" fill="#0284C7" />
      </g>

      {/* Landing skids */}
      <path
        d="M29 48L25 56M55 48L59 56M21 56H31M53 56H63"
        stroke="#94A3B8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Top antenna & status LED */}
      <line x1="42" y1="14" x2="42" y2="20" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="42" cy="12" r="3" fill={accentColor} />

      {/* Bright Sky drone shell */}
      <rect
        x="17"
        y="19"
        width="50"
        height="31"
        rx="15"
        fill="#FFFFFF"
        stroke={accentColor}
        strokeWidth="2.2"
      />

      {/* Dark visor screen for crisp facial expressions */}
      <rect x="22" y="23.5" width="40" height="22" rx="10" fill="#0F172A" />

      {/* Face expression */}
      {isSuccess ? (
        <g>
          {/* Happy ^_^ eyes */}
          <path
            d="M28.5 34Q32.5 28 36.5 34"
            stroke="#34D399"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M47.5 34Q51.5 28 55.5 34"
            stroke="#34D399"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Happy smile */}
          <path
            d="M36 38.5Q42 44 48 38.5"
            stroke="#34D399"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      ) : isError ? (
        <g>
          {/* Angry/frowning >_< eyes */}
          <path
            d="M28 29L35 33L28 37"
            stroke="#F87171"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M56 29L49 33L56 37"
            stroke="#F87171"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Frown */}
          <path
            d="M36 41.5Q42 36.5 48 41.5"
            stroke="#F87171"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Friendly blinking cyan eyes */}
          <g className="drone-eye-blink">
            <rect x="29.5" y="29" width="5.5" height="7.5" rx="2.75" fill="#38BDF8" />
            <circle cx="31.5" cy="31.2" r="1.1" fill="#E0F2FE" />
            <rect x="49" y="29" width="5.5" height="7.5" rx="2.75" fill="#38BDF8" />
            <circle cx="51" cy="31.2" r="1.1" fill="#E0F2FE" />
          </g>
          {/* Friendly subtle smile */}
          <path
            d="M37.5 39.5Q42 42.5 46.5 39.5"
            stroke="#38BDF8"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}

export default function DroneScanOverlay({
  open = true,
  status = "scanning",
  initials = "SG",
  onDone,
  onClose,
}) {
  const [isClosing, setIsClosing] = useState(false);
  const onDoneRef = useRef(onDone);
  const onCloseRef = useRef(onClose);
  const doneCalledRef = useRef(false);
  const closeCalledRef = useRef(false);

  useEffect(() => {
    onDoneRef.current = onDone;
    onCloseRef.current = onClose;
  }, [onDone, onClose]);

  const triggerDone = useCallback(() => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    onDoneRef.current?.();
  }, []);

  const triggerClose = useCallback(() => {
    if (closeCalledRef.current) return;
    closeCalledRef.current = true;
    onCloseRef.current?.();
  }, []);

  // Reset one-shot flags whenever a scan session opens or restarts.
  useEffect(() => {
    if (!open || status === "scanning") {
      doneCalledRef.current = false;
      closeCalledRef.current = false;
    }
  }, [open, status]);

  // Handle timed smooth exit on success and 1.5s shake-then-hide on error.
  useEffect(() => {
    if (!open) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (status === "success") {
      const holdMs = prefersReduced ? 280 : SUCCESS_HOLD_MS;
      const fadeTimer = setTimeout(() => setIsClosing(true), holdMs);
      const doneTimer = setTimeout(
        triggerDone,
        holdMs + (prefersReduced ? 50 : FADE_OUT_MS)
      );
      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(doneTimer);
      };
    }

    if (status === "error") {
      const fadeAt = Math.max(0, ERROR_HOLD_MS - (prefersReduced ? 0 : FADE_OUT_MS));
      const fadeTimer = setTimeout(() => setIsClosing(true), fadeAt);
      const closeTimer = setTimeout(triggerClose, ERROR_HOLD_MS);
      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(closeTimer);
      };
    }
  }, [open, status, triggerClose, triggerDone]);

  if (!open) {
    return null;
  }

  const badgeInitials =
    (initials || "SG").trim().slice(0, 2).toUpperCase() || "SG";

  const isSuccess = status === "success";
  const isError = status === "error";
  const shouldFadeOut = isClosing && status !== "scanning";

  const containerStyle = isSuccess
    ? "border-emerald-300 bg-emerald-50/95 text-emerald-800 shadow-[0_12px_28px_rgba(18,183,106,0.22)]"
    : isError
      ? "border-rose-300 bg-rose-50/95 text-[#B42318] shadow-[0_12px_28px_rgba(239,68,68,0.2)]"
      : "border-sky-300/85 bg-white/95 text-sky-900 shadow-[0_12px_28px_rgba(14,165,233,0.18)]";

  const badgeStyle = isSuccess
    ? "bg-emerald-100 text-emerald-800"
    : isError
      ? "bg-rose-100 text-[#B42318]"
      : "bg-sky-100 text-sky-700";

  const motionClass = isError
    ? "drone-error-shake"
    : isSuccess
      ? "drone-success-pop"
      : "drone-hover-float";

  const statusText = isSuccess
    ? "Pilot verified!"
    : isError
      ? "Check failed"
      : "Checking...";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Pilot verification assistant"
      className="pointer-events-none absolute -top-14 right-2 z-30 select-none sm:-top-10 sm:-right-8"
    >
      <div
        className={`transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none ${
          shouldFadeOut
            ? "-translate-y-1 scale-95 opacity-0"
            : "translate-y-0 scale-100 opacity-100"
        }`}
      >
        <div
          className={`flex items-center gap-2 rounded-2xl border px-3 py-1.5 backdrop-blur-sm ${containerStyle} ${motionClass}`}
        >
          <DroneAssistantSvg status={status} />
          <div className="min-w-0 pr-0.5 leading-tight">
            <span
              className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badgeStyle}`}
            >
              {badgeInitials}
            </span>
            <p className="mt-0.5 whitespace-nowrap text-xs font-bold tracking-tight sm:text-sm">
              {statusText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
