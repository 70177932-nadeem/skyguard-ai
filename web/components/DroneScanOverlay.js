// Full-screen overlay that flies a 3D SkyGuard drone in to scan the pilot's initials
// while login or registration is in progress, with reduced-motion and no-WebGL fallbacks.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createDrone } from "@/lib/droneModel";

// Animation phase durations (in seconds and milliseconds).
const FLY_IN_SECONDS = 0.8;
const SCAN_SWEEP_SECONDS = 1.0;
const FLY_OUT_SECONDS = 0.6;
const MIN_SCAN_WAIT_MS = 1600;
const MIN_ERROR_WAIT_MS = 500;
const TEXT_ONLY_SUCCESS_WAIT_MS = 350;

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

// Checks whether the browser supports WebGL before creating a Three.js renderer.
function isWebGLAvailable() {
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext("webgl2") || testCanvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export default function DroneScanOverlay({
  open = true,
  status = "scanning",
  initials = "SG",
  onDone,
  onClose,
}) {
  const canvasHostRef = useRef(null);
  const beamRef = useRef(null);
  const [textOnlyMode, setTextOnlyMode] = useState(false);

  // Refs keep the latest props and one-shot guards accessible inside timers and rAF.
  const statusRef = useRef(status);
  const onDoneRef = useRef(onDone);
  const onCloseRef = useRef(onClose);
  const openedAtRef = useRef(0);
  const doneCalledRef = useRef(false);
  const closeCalledRef = useRef(false);

  const badgeInitials = (initials || "SG").trim().slice(0, 2).toUpperCase() || "SG";

  // Fires onDone at most once per overlay session.
  const triggerDone = useCallback(() => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    onDoneRef.current?.();
  }, []);

  // Fires onClose at most once per overlay session.
  const triggerClose = useCallback(() => {
    if (closeCalledRef.current) return;
    closeCalledRef.current = true;
    onCloseRef.current?.();
  }, []);

  // Keep refs in sync with the latest props.
  useEffect(() => {
    statusRef.current = status;
    onDoneRef.current = onDone;
    onCloseRef.current = onClose;
  }, [status, onDone, onClose]);

  // Reset per-session tracking whenever the overlay opens.
  useEffect(() => {
    if (!open) return;
    openedAtRef.current = performance.now();
    doneCalledRef.current = false;
    closeCalledRef.current = false;
  }, [open]);

  // Handle error closing (after at least 0.5 s) and fallback/safety completion timers.
  useEffect(() => {
    if (!open) return;

    if (status === "error") {
      const elapsedMs = performance.now() - openedAtRef.current;
      const remainingMs = Math.max(0, MIN_ERROR_WAIT_MS - elapsedMs);
      const timerId = setTimeout(triggerClose, remainingMs);
      return () => clearTimeout(timerId);
    }

    if (status === "success") {
      // In text-only mode there is no fly-away animation; finish after a brief pause.
      // In 3D mode this also acts as a safety fallback if rAF is throttled in a background tab.
      const waitMs = textOnlyMode
        ? TEXT_ONLY_SUCCESS_WAIT_MS
        : (FLY_OUT_SECONDS + 0.15) * 1000;
      const timerId = setTimeout(triggerDone, waitMs);
      return () => clearTimeout(timerId);
    }
  }, [open, status, textOnlyMode, triggerClose, triggerDone]);

  // Set up and animate the Three.js drone scene, then dispose everything on unmount.
  useEffect(() => {
    if (!open || textOnlyMode) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches || !isWebGLAvailable()) {
      const frameId = requestAnimationFrame(() => setTextOnlyMode(true));
      return () => cancelAnimationFrame(frameId);
    }

    const host = canvasHostRef.current;
    if (!host) return;

    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: isDesktop,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const frameId = requestAnimationFrame(() => setTextOnlyMode(true));
      return () => cancelAnimationFrame(frameId);
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);

    // Track visible bounds so the drone stays framed on 360 px phones and wide desktops.
    const bounds = { halfW: 2.2, halfH: 2.0, hoverY: 0.72 };

    function updateViewportSize() {
      const width = host.clientWidth || window.innerWidth || 360;
      const height = host.clientHeight || window.innerHeight || 640;
      const aspect = width / height;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);

      camera.aspect = aspect;
      // Pull the camera slightly back on narrow mobile screens so the wings fit comfortably.
      camera.position.set(0, 0.25, aspect < 0.75 ? 6.8 : 5.0);
      camera.lookAt(0, 0.05, 0);
      camera.updateProjectionMatrix();

      const halfH = Math.tan((42 * Math.PI) / 360) * camera.position.z;
      bounds.halfH = halfH;
      bounds.halfW = halfH * aspect;
      bounds.hoverY = aspect < 0.75 ? 0.85 : 0.72;
    }

    // --- Dark navy & cyan lighting ---
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x071124, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.7);
    keyLight.position.set(3.0, 4.5, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-3.5, 2.0, -3.5);
    scene.add(rimLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, 2.5, 10);
    cyanLight.position.set(0.8, 0.9, 1.8);
    scene.add(cyanLight);

    // --- Quadcopter drone built with the shared drone model ---
    const { group: droneGroup, propellers } = createDrone(THREE);
    scene.add(droneGroup);

    // Translucent cyan scan cone beneath the drone camera during the scan phase.
    const scanConeGeometry = new THREE.ConeGeometry(0.9, 1.65, 24, 1, true);
    const scanConeMaterial = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanCone = new THREE.Mesh(scanConeGeometry, scanConeMaterial);
    scanCone.position.set(0, -0.95, 0.25);
    droneGroup.add(scanCone);

    updateViewportSize();
    droneGroup.scale.setScalar(camera.aspect < 0.75 ? 0.76 : 0.92);

    // --- Animation state ---
    const animStart = performance.now();
    let lastTimestamp = animStart;
    let flyOutStart = null;
    let flyOutOrigin = { x: 0, y: bounds.hoverY, z: 0, rx: 0.2, ry: 0.22, rz: 0 };
    let animationFrameId = null;

    function tick(now) {
      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      const elapsed = (now - animStart) / 1000;

      // Spin all four propellers continuously.
      for (let i = 0; i < propellers.length; i++) {
        propellers[i].mesh.rotation.y += propellers[i].direction * delta * 28;
      }

      // Start flying away as soon as the page marks the request as successful.
      if (statusRef.current === "success" && flyOutStart === null) {
        flyOutStart = now;
        flyOutOrigin = {
          x: droneGroup.position.x,
          y: droneGroup.position.y,
          z: droneGroup.position.z,
          rx: droneGroup.rotation.x,
          ry: droneGroup.rotation.y,
          rz: droneGroup.rotation.z,
        };
      }

      if (flyOutStart !== null) {
        // Phase 3: Fly away to the top-left (~0.6 s) and call onDone.
        const outElapsed = (now - flyOutStart) / 1000;
        const t = Math.min(outElapsed / FLY_OUT_SECONDS, 1);
        const easeIn = t * t * t;

        const targetX = -(bounds.halfW + 1.6);
        const targetY = bounds.halfH + 1.2;
        droneGroup.position.set(
          flyOutOrigin.x + (targetX - flyOutOrigin.x) * easeIn,
          flyOutOrigin.y + (targetY - flyOutOrigin.y) * easeIn,
          flyOutOrigin.z - 0.5 * easeIn
        );
        droneGroup.rotation.set(
          flyOutOrigin.rx - 0.18 * easeIn,
          flyOutOrigin.ry - 0.45 * easeIn,
          flyOutOrigin.rz + 0.32 * easeIn
        );

        scanConeMaterial.opacity = 0;
        if (beamRef.current) {
          beamRef.current.style.opacity = "0";
        }

        renderer.render(scene, camera);

        if (t >= 1) {
          animationFrameId = null;
          triggerDone();
          return;
        }
      } else if (elapsed < FLY_IN_SECONDS) {
        // Phase 1: Fly in from the top-right to the center (~0.8 s).
        const t = elapsed / FLY_IN_SECONDS;
        const easeOut = 1 - Math.pow(1 - t, 3);

        const startX = bounds.halfW + 1.5;
        const startY = bounds.halfH + 1.1;
        droneGroup.position.set(
          startX * (1 - easeOut),
          bounds.hoverY + (startY - bounds.hoverY) * (1 - easeOut),
          -0.6 * (1 - easeOut)
        );
        droneGroup.rotation.set(
          0.18,
          0.22 + (1 - easeOut) * 0.32,
          (1 - easeOut) * 0.35
        );

        scanConeMaterial.opacity = 0;
        if (beamRef.current) {
          beamRef.current.style.opacity = "0";
        }

        renderer.render(scene, camera);
      } else {
        // Phase 2: Hover at center and sweep the cyan scan beam over the pilot badge (~1 s+).
        const scanElapsed = elapsed - FLY_IN_SECONDS;
        droneGroup.position.set(
          0,
          bounds.hoverY + Math.sin(scanElapsed * 2.5) * 0.04,
          0
        );
        droneGroup.rotation.set(
          0.22 + Math.sin(scanElapsed * 1.8) * 0.03,
          0.22 + Math.sin(scanElapsed * 1.1) * 0.08,
          Math.cos(scanElapsed * 1.3) * 0.03
        );

        scanConeMaterial.opacity = 0.12 + Math.sin(scanElapsed * 6) * 0.04;

        // Sweep the glowing cyan bar down across the 96px round badge.
        if (beamRef.current) {
          const cycle = (scanElapsed % SCAN_SWEEP_SECONDS) / SCAN_SWEEP_SECONDS;
          const beamY = -6 + cycle * 102;
          const beamOpacity = Math.sin(cycle * Math.PI);
          beamRef.current.style.transform = `translateY(${beamY}px)`;
          beamRef.current.style.opacity = beamOpacity.toFixed(2);
        }

        renderer.render(scene, camera);
      }

      animationFrameId = requestAnimationFrame(tick);
    }

    function handleMotionChange(event) {
      if (event.matches) {
        setTextOnlyMode(true);
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      updateViewportSize();
      droneGroup.scale.setScalar(camera.aspect < 0.75 ? 0.76 : 0.92);
    });
    resizeObserver.observe(host);
    motionQuery.addEventListener("change", handleMotionChange);

    animationFrameId = requestAnimationFrame(tick);

    // Dispose all Three.js geometries, materials, and WebGL context on unmount.
    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      resizeObserver.disconnect();
      motionQuery.removeEventListener("change", handleMotionChange);

      const geometries = new Set();
      const materials = new Set();
      scene.traverse((obj) => {
        if (obj.geometry) geometries.add(obj.geometry);
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => materials.add(mat));
          } else {
            materials.add(obj.material);
          }
        }
      });

      geometries.forEach((geo) => geo.dispose());
      materials.forEach((mat) => mat.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [open, textOnlyMode, triggerDone]);

  if (!open) {
    return null;
  }

  const isSuccess = status === "success";
  const statusLabel = isSuccess ? "Pilot verified" : "Scanning pilot...";

  // Simple text-only overlay when prefers-reduced-motion is on or WebGL is unavailable.
  if (textOnlyMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilot verification scan"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#071124]/95 px-4 font-sans text-slate-100"
      >
        <div className="flex w-full max-w-[320px] flex-col items-center rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 text-center shadow-2xl">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-cyan-400/60 bg-[#071124] text-xl font-bold tracking-wider text-white">
            {badgeInitials}
          </div>
          <p
            aria-live="polite"
            className={`mt-4 text-base font-semibold ${
              isSuccess ? "text-emerald-300" : "text-cyan-200"
            }`}
          >
            {statusLabel}
          </p>
          <button
            type="button"
            onClick={triggerDone}
            className="mt-4 cursor-pointer rounded-lg border border-slate-700 bg-[#071124] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400/60 hover:text-white"
          >
            Skip
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pilot verification scan"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#071124]/92 px-4 font-sans text-slate-100 backdrop-blur-sm"
    >
      {/* Full-screen WebGL canvas where the 3D drone flies and scans */}
      <div
        ref={canvasHostRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />

      {/* Centered pilot badge, scan beam, status label, and Skip button (fits 360 px phones) */}
      <div className="relative z-10 mt-28 flex w-full max-w-[320px] flex-col items-center text-center">
        <div
          className={`relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 bg-[#0d1b36]/90 transition-colors duration-200 ${
            isSuccess
              ? "border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.35)]"
              : "border-cyan-400/70 shadow-[0_0_28px_rgba(34,211,238,0.22)]"
          }`}
        >
          {/* Inner HUD ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-cyan-400/30"
          />

          <span className="relative z-10 text-2xl font-bold tracking-wider text-white">
            {badgeInitials}
          </span>

          {/* Cyan scan beam that sweeps down over the pilot badge */}
          <div
            ref={beamRef}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-1.5 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_14px_#22d3ee]"
          />
        </div>

        <p
          aria-live="polite"
          className={`mt-4 text-base font-semibold tracking-wide ${
            isSuccess ? "text-emerald-300" : "text-cyan-200"
          }`}
        >
          {statusLabel}
        </p>

        <button
          type="button"
          onClick={triggerDone}
          className="mt-4 cursor-pointer rounded-lg border border-slate-700/80 bg-[#0d1b36]/85 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/60 hover:text-white"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
