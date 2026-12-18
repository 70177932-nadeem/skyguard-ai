// Client wrapper that lazy-loads the Three.js DroneScanScene only when scanning starts,
// keeping Three.js out of the initial /login and /register bundles.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const MIN_SCAN_WAIT_MS = 1600;

function DroneScanPlaceholder() {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pilot verification scan"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#071124]/92 px-4 font-sans text-slate-100 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-[320px] flex-col items-center text-center">
        <div className="h-24 w-24 rounded-full border-2 border-cyan-400/70 bg-[#0d1b36]/90 animate-pulse motion-reduce:animate-none" />
        <p className="mt-4 text-base font-semibold tracking-wide text-cyan-200">
          Scanning pilot...
        </p>
      </div>
    </div>
  );
}

const DroneScanScene = dynamic(() => import("@/components/DroneScanScene"), {
  ssr: false,
  loading: () => <DroneScanPlaceholder />,
});

// Shared hook that coordinates an auth API request with the drone scan overlay timing.
export function useDroneScanAuth(onSuccessNavigate) {
  const [showScan, setShowScan] = useState(false);
  const [scanStatus, setScanStatus] = useState("scanning");
  const authResultRef = useRef("pending");
  const navigatedRef = useRef(false);
  const successTimerRef = useRef(null);
  const submitTimeRef = useRef(0);
  const onNavigateRef = useRef(onSuccessNavigate);

  useEffect(() => {
    onNavigateRef.current = onSuccessNavigate;
  }, [onSuccessNavigate]);

  // Clear any pending timer if the page unmounts mid-request.
  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  function finishNavigation() {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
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
    setScanStatus("scanning");
    setShowScan(true);
  }

  function markScanSuccess() {
    // If the user already clicked Skip, navigate right away without showing fly-out.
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

    // If Skip was clicked while the API call is still running, close the overlay now
    // and navigate immediately once the request succeeds.
    if (authResultRef.current === "pending") {
      authResultRef.current = "skipped";
      setShowScan(false);
    }
  }, []);

  const handleScanClose = useCallback(() => {
    setShowScan(false);
  }, []);

  return {
    showScan,
    scanStatus,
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

export default function DroneScanOverlay(props) {
  if (!props.open) {
    return null;
  }

  return <DroneScanScene {...props} />;
}
