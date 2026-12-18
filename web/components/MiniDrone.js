// Small 3D drone status preview for the dashboard.
// Renders the shared quadcopter model with health-colored LEDs and an underglow ring,
// pauses off-screen or in hidden tabs, disposes GPU resources on unmount, and falls back to SVG.
"use client";

import { useEffect, useRef, useState } from "react";
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  RingGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import { createDrone } from "@/lib/droneModel";

// Only pass the Three.js classes needed by createDrone so bundling stays lightweight.
const DRONE_THREE = {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
};

// Maps a health score (0-100) to green, amber, red, or grey when there is no data.
function getHealthColorTheme(score) {
  const numeric = Number(score);
  if (score === null || score === undefined || !Number.isFinite(numeric)) {
    return {
      label: "No data",
      cssColor: "#94A3B8",
      hex: 0x94a3b8,
      emissiveHex: 0x64748b,
    };
  }
  if (numeric >= 75) {
    return {
      label: "Healthy",
      cssColor: "#12B76A",
      hex: 0x12b76a,
      emissiveHex: 0x22c55e,
    };
  }
  if (numeric >= 40) {
    return {
      label: "Caution",
      cssColor: "#F59E0B",
      hex: 0xf59e0b,
      emissiveHex: 0xfbbf24,
    };
  }
  return {
    label: "Critical",
    cssColor: "#EF4444",
    hex: 0xef4444,
    emissiveHex: 0xf87171,
  };
}

// Checks whether WebGL is supported in the current browser.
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

// Static SVG fallback shown when reduced motion is enabled or WebGL is unavailable.
function MiniDroneSvgFallback({ theme, score }) {
  const ariaLabel =
    score !== null && score !== undefined
      ? `Drone status preview: ${theme.label}, health score ${score}`
      : "Drone status preview: no prediction data yet";

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="relative flex h-[200px] w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-[#231914] to-[#17110E]"
    >
      <svg
        viewBox="0 0 280 170"
        className="h-40 w-auto max-w-full"
        fill="none"
      >
        {/* Glowing status ring under the drone */}
        <ellipse
          cx="140"
          cy="132"
          rx="84"
          ry="16"
          fill={theme.cssColor}
          fillOpacity="0.14"
          stroke={theme.cssColor}
          strokeWidth="2.5"
        />

        {/* Quadcopter arms */}
        <line
          x1="82"
          y1="52"
          x2="198"
          y2="112"
          stroke="#4D3E36"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <line
          x1="198"
          y1="52"
          x2="82"
          y2="112"
          stroke="#4D3E36"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Propellers */}
        <ellipse
          cx="82"
          cy="52"
          rx="26"
          ry="6"
          fill="#F6EDE4"
          fillOpacity="0.22"
          stroke="#F6EDE4"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <ellipse
          cx="198"
          cy="52"
          rx="26"
          ry="6"
          fill="#F6EDE4"
          fillOpacity="0.22"
          stroke="#F6EDE4"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <ellipse
          cx="82"
          cy="112"
          rx="26"
          ry="6"
          fill="#F6EDE4"
          fillOpacity="0.22"
          stroke="#F6EDE4"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <ellipse
          cx="198"
          cy="112"
          rx="26"
          ry="6"
          fill="#F6EDE4"
          fillOpacity="0.22"
          stroke="#F6EDE4"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />

        {/* Motor pods */}
        <circle cx="82" cy="52" r="8" fill="#261E1A" stroke="#FF6B1A" strokeWidth="1.6" />
        <circle cx="198" cy="52" r="8" fill="#261E1A" stroke="#FF6B1A" strokeWidth="1.6" />
        <circle cx="82" cy="112" r="8" fill="#261E1A" stroke="#FF6B1A" strokeWidth="1.6" />
        <circle cx="198" cy="112" r="8" fill="#261E1A" stroke="#FF6B1A" strokeWidth="1.6" />

        {/* Status-colored LEDs under each motor */}
        <circle cx="82" cy="61" r="3.2" fill={theme.cssColor} />
        <circle cx="198" cy="61" r="3.2" fill={theme.cssColor} />
        <circle cx="82" cy="121" r="3.2" fill={theme.cssColor} />
        <circle cx="198" cy="121" r="3.2" fill={theme.cssColor} />

        {/* Central fuselage and sky-blue lens */}
        <rect
          x="116"
          y="60"
          width="48"
          height="44"
          rx="18"
          fill="#1F1814"
          stroke="#4D3E36"
          strokeWidth="1.8"
        />
        <circle cx="140" cy="82" r="9" stroke="#FF6B1A" strokeWidth="2.2" />
        <circle cx="140" cy="106" r="4.8" fill="#120D0B" stroke="#38BDF8" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export default function MiniDrone({ score = null }) {
  const containerRef = useRef(null);
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  // Refs allow us to recolor LEDs and the status ring smoothly when score changes.
  const ledMeshesRef = useRef([]);
  const ringMaterialRef = useRef(null);
  const haloMaterialRef = useRef(null);
  const statusLightRef = useRef(null);
  const renderOnceRef = useRef(null);
  const initialThemeRef = useRef(getHealthColorTheme(score));

  const theme = getHealthColorTheme(score);

  // Set up the lightweight Three.js scene and animation loop once on mount.
  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Use the static SVG fallback if reduced motion is preferred or WebGL is missing.
    if (motionQuery.matches || !isWebGLAvailable()) {
      const id = requestAnimationFrame(() => setUseStaticFallback(true));
      return () => cancelAnimationFrame(id);
    }

    const container = containerRef.current;
    if (!container) return;

    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    let renderer;
    try {
      renderer = new WebGLRenderer({
        antialias: isDesktop,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const id = requestAnimationFrame(() => setUseStaticFallback(true));
      return () => cancelAnimationFrame(id);
    }

    // Cap pixel ratio at 1.5 so high-DPI screens stay smooth and lightweight.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const initialWidth = container.clientWidth || 320;
    const initialHeight = container.clientHeight || 200;
    renderer.setSize(initialWidth, initialHeight, false);

    const camera = new PerspectiveCamera(38, initialWidth / initialHeight, 0.1, 30);
    camera.position.set(0, 1.15, 3.85);
    camera.lookAt(0, -0.04, 0);

    // Warm base lighting plus a subtle status-colored point light under the drone.
    const hemiLight = new HemisphereLight(0xfff1e6, 0x231914, 1.15);
    scene.add(hemiLight);

    const keyLight = new DirectionalLight(0xfff5eb, 1.6);
    keyLight.position.set(2.8, 4.2, 3.5);
    scene.add(keyLight);

    const rimLight = new DirectionalLight(0x38bdf8, 0.7);
    rimLight.position.set(-3.0, 2.0, -3.0);
    scene.add(rimLight);

    const initialTheme = initialThemeRef.current;
    const statusLight = new PointLight(initialTheme.hex, 2.0, 6);
    statusLight.position.set(0, -0.25, 0.6);
    scene.add(statusLight);
    statusLightRef.current = statusLight;

    // Build the drone from the shared model and recolor all 4 motor LEDs to the score color.
    const { group: droneGroup, propellers, leds } = createDrone(DRONE_THREE);
    droneGroup.scale.setScalar(0.86);
    droneGroup.position.y = 0.08;
    droneGroup.rotation.set(0.18, 0.45, 0);
    scene.add(droneGroup);

    const allLedMeshes = [...leds.front, ...leds.rear];
    ledMeshesRef.current = allLedMeshes;
    allLedMeshes.forEach((mesh) => {
      if (mesh.material) {
        mesh.material.color.setHex(initialTheme.hex);
        mesh.material.emissive.setHex(initialTheme.emissiveHex);
        mesh.material.emissiveIntensity = 2.2;
      }
    });

    // Glowing status ring and soft halo sitting beneath the hovering drone.
    const ringGeometry = new TorusGeometry(1.08, 0.03, 12, 48);
    const ringMaterial = new MeshStandardMaterial({
      color: initialTheme.hex,
      emissive: initialTheme.emissiveHex,
      emissiveIntensity: 1.6,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92,
    });
    const statusRing = new Mesh(ringGeometry, ringMaterial);
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.y = -0.34;
    scene.add(statusRing);
    ringMaterialRef.current = ringMaterial;

    const haloGeometry = new RingGeometry(0.85, 1.32, 48);
    const haloMaterial = new MeshBasicMaterial({
      color: initialTheme.hex,
      transparent: true,
      opacity: 0.18,
      side: DoubleSide,
      depthWrite: false,
    });
    const statusHalo = new Mesh(haloGeometry, haloMaterial);
    statusHalo.rotation.x = -Math.PI / 2;
    statusHalo.position.y = -0.35;
    scene.add(statusHalo);
    haloMaterialRef.current = haloMaterial;

    let animationFrameId = null;
    let isTabVisible = !document.hidden;
    let isInView = true;
    let isPageActive = true;
    let elapsed = 0;
    let lastTimestamp = performance.now();

    function renderFrame() {
      renderer.render(scene, camera);
    }
    renderOnceRef.current = renderFrame;

    function stopAnimation() {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    }

    function tick(now) {
      if (!isTabVisible || !isInView || !isPageActive) {
        animationFrameId = null;
        return;
      }

      // Clamp delta so returning to the tab never causes a sudden jump.
      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsed += delta;

      // Gentle hover bobbing and slow yaw rotation.
      droneGroup.position.y = 0.08 + Math.sin(elapsed * 1.8) * 0.06;
      droneGroup.rotation.y = 0.45 + elapsed * 0.35;
      droneGroup.rotation.x = 0.18 + Math.sin(elapsed * 1.2) * 0.025;
      droneGroup.rotation.z = Math.cos(elapsed * 0.95) * 0.025;

      // Spin propellers in alternating directions.
      for (let i = 0; i < propellers.length; i++) {
        const prop = propellers[i];
        prop.mesh.rotation.y += prop.direction * delta * 26;
      }

      // Softly breathe the status ring glow.
      haloMaterial.opacity = 0.15 + Math.sin(elapsed * 2.4) * 0.05;

      renderFrame();
      animationFrameId = requestAnimationFrame(tick);
    }

    function syncAnimationState() {
      if (isTabVisible && isInView && isPageActive) {
        if (animationFrameId === null) {
          lastTimestamp = performance.now();
          animationFrameId = requestAnimationFrame(tick);
        }
      } else {
        stopAnimation();
      }
    }

    function handleVisibilityChange() {
      isTabVisible = !document.hidden;
      syncAnimationState();
    }

    function handlePageHide() {
      isPageActive = false;
      stopAnimation();
    }

    function handlePageShow() {
      isPageActive = true;
      syncAnimationState();
    }

    function handleMotionChange(event) {
      if (event.matches) {
        setUseStaticFallback(true);
      }
    }

    function handleResize() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
        syncAnimationState();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    motionQuery.addEventListener("change", handleMotionChange);

    syncAnimationState();

    // Dispose all Three.js geometries, materials, listeners, and the WebGL context on unmount.
    return () => {
      stopAnimation();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
      motionQuery.removeEventListener("change", handleMotionChange);

      ledMeshesRef.current = [];
      ringMaterialRef.current = null;
      haloMaterialRef.current = null;
      statusLightRef.current = null;
      renderOnceRef.current = null;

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
  }, [useStaticFallback]);

  // Recolor LEDs and the glowing ring whenever the latest health score changes.
  useEffect(() => {
    initialThemeRef.current = theme;
    ledMeshesRef.current.forEach((mesh) => {
      if (mesh.material) {
        mesh.material.color.setHex(theme.hex);
        mesh.material.emissive.setHex(theme.emissiveHex);
      }
    });
    if (ringMaterialRef.current) {
      ringMaterialRef.current.color.setHex(theme.hex);
      ringMaterialRef.current.emissive.setHex(theme.emissiveHex);
    }
    if (haloMaterialRef.current) {
      haloMaterialRef.current.color.setHex(theme.hex);
    }
    if (statusLightRef.current) {
      statusLightRef.current.color.setHex(theme.hex);
    }
    renderOnceRef.current?.();
  }, [theme]);

  if (useStaticFallback) {
    return <MiniDroneSvgFallback theme={theme} score={score} />;
  }

  const ariaLabel =
    score !== null && score !== undefined
      ? `3D drone status preview: ${theme.label}, health score ${score}`
      : "3D drone status preview: no prediction data yet";

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className="relative h-[200px] w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-[#231914] to-[#17110E] shadow-[0_12px_32px_rgba(31,26,23,0.12)]"
    />
  );
}
