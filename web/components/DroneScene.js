// Client component that renders the 3D SkyGuard quadcopter in a WebGL canvas
// with hover motion, spinning props, floating particles, pointer parallax,
// automatic pause when hidden/off-screen, reduced-motion support, and an SVG fallback.
"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createDrone } from "@/lib/droneModel";

// Checks whether the browser supports WebGL before creating a renderer.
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

// Simple SVG drone illustration shown when WebGL is unavailable.
function DroneSvgFallback() {
  return (
    <div
      role="img"
      aria-label="Illustration of the SkyGuard AI quadcopter drone"
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#071124]"
    >
      {/* Subtle cyan background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.16),transparent_65%)]"
      />
      <svg
        viewBox="0 0 320 220"
        className="relative h-56 w-auto max-w-full drop-shadow-[0_12px_28px_rgba(34,211,238,0.18)]"
        fill="none"
      >
        {/* Faint grid horizon */}
        <path
          d="M20 185 H300 M55 165 H265 M90 145 H230"
          stroke="#22d3ee"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
        {/* Diagonal quadcopter arms */}
        <line x1="88" y1="68" x2="232" y2="148" stroke="#334155" strokeWidth="9" strokeLinecap="round" />
        <line x1="232" y1="68" x2="88" y2="148" stroke="#334155" strokeWidth="9" strokeLinecap="round" />

        {/* Propellers */}
        <ellipse cx="88" cy="68" rx="34" ry="8" fill="#64748b" fillOpacity="0.35" stroke="#94a3b8" strokeWidth="1.5" />
        <ellipse cx="232" cy="68" rx="34" ry="8" fill="#64748b" fillOpacity="0.35" stroke="#94a3b8" strokeWidth="1.5" />
        <ellipse cx="88" cy="148" rx="34" ry="8" fill="#64748b" fillOpacity="0.35" stroke="#94a3b8" strokeWidth="1.5" />
        <ellipse cx="232" cy="148" rx="34" ry="8" fill="#64748b" fillOpacity="0.35" stroke="#94a3b8" strokeWidth="1.5" />

        {/* Motor pods */}
        <circle cx="88" cy="68" r="10" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
        <circle cx="232" cy="68" r="10" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
        <circle cx="88" cy="148" r="10" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
        <circle cx="232" cy="148" r="10" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />

        {/* Rear red LEDs and front green LEDs */}
        <circle cx="88" cy="79" r="3.5" fill="#ef4444" />
        <circle cx="232" cy="79" r="3.5" fill="#ef4444" />
        <circle cx="88" cy="159" r="3.5" fill="#4ade80" />
        <circle cx="232" cy="159" r="3.5" fill="#4ade80" />

        {/* Central body and top plate */}
        <rect x="132" y="80" width="56" height="56" rx="22" fill="#0f172a" stroke="#334155" strokeWidth="2" />
        <circle cx="160" cy="108" r="11" stroke="#22d3ee" strokeWidth="2.5" />
        <circle cx="160" cy="138" r="6" fill="#020617" stroke="#22d3ee" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export default function DroneScene() {
  const containerRef = useRef(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Show the SVG fallback if WebGL is missing on this device.
    if (!isWebGLAvailable()) {
      const id = requestAnimationFrame(() => setWebglUnavailable(true));
      return () => cancelAnimationFrame(id);
    }

    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let renderer;
    try {
      // Enable antialiasing on desktop only to keep mobile GPUs fast.
      renderer = new THREE.WebGLRenderer({
        antialias: isDesktop,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const id = requestAnimationFrame(() => setWebglUnavailable(true));
      return () => cancelAnimationFrame(id);
    }

    // Cap pixel ratio at 1.5 so high-DPI screens stay smooth.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    // --- Scene and camera ---
    const scene = new THREE.Scene();
    const initialWidth = container.clientWidth || 360;
    const initialHeight = container.clientHeight || 320;
    renderer.setSize(initialWidth, initialHeight, false);

    const camera = new THREE.PerspectiveCamera(
      40,
      initialWidth / initialHeight,
      0.1,
      50
    );
    camera.position.set(0, 1.15, 4.15);
    camera.lookAt(0, 0.08, 0);

    // --- Lighting ---
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x071124, 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.65);
    keyLight.position.set(3.2, 4.8, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-3.5, 2.2, -3.5);
    scene.add(rimLight);

    // Soft cyan point light highlighting the metallic drone frame
    const cyanPointLight = new THREE.PointLight(0x22d3ee, 2.4, 9);
    cyanPointLight.position.set(0.9, 0.85, 1.7);
    scene.add(cyanPointLight);

    // --- Faint cyan grid floor ---
    const gridFloor = new THREE.GridHelper(11, 22, 0x22d3ee, 0x0e7490);
    gridFloor.position.y = -0.88;
    const gridMaterials = Array.isArray(gridFloor.material)
      ? gridFloor.material
      : [gridFloor.material];
    gridMaterials.forEach((mat) => {
      mat.transparent = true;
      mat.opacity = 0.2;
    });
    scene.add(gridFloor);

    // --- Floating cyan particles ---
    const particleCount = 64;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleBaseY = new Float32Array(particleCount);
    const particleSpeeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      particlePositions[i3] = (Math.random() - 0.5) * 6.2;
      const baseY = -0.5 + Math.random() * 2.6;
      particlePositions[i3 + 1] = baseY;
      particlePositions[i3 + 2] = (Math.random() - 0.5) * 4.5 - 0.4;
      particleBaseY[i] = baseY;
      particleSpeeds[i] = 0.4 + Math.random() * 0.8;
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    const particleMaterial = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.04,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // --- Quadcopter drone inside a parallax group ---
    const parallaxGroup = new THREE.Group();
    scene.add(parallaxGroup);

    const { group: droneGroup, propellers } = createDrone(THREE);
    droneGroup.position.y = 0.18;
    // Slight initial angle so front camera, green LEDs, and arms read clearly
    droneGroup.rotation.set(0.14, 0.42, 0);
    parallaxGroup.add(droneGroup);

    // --- Animation state ---
    let animationFrameId = null;
    let isTabVisible = !document.hidden;
    let isInView = true;
    let prefersReducedMotion = motionQuery.matches;
    let elapsed = 0;
    let lastTimestamp = performance.now();

    // Pointer target and smoothed values for gentle parallax
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    function renderFrame() {
      renderer.render(scene, camera);
    }

    function stopAnimation() {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    }

    function tick(now) {
      if (!isTabVisible || !isInView || prefersReducedMotion) {
        animationFrameId = null;
        return;
      }

      // Clamp delta so switching back to the tab never causes a sudden jump
      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsed += delta;

      // Hover bobbing and slow rotation
      droneGroup.position.y = 0.18 + Math.sin(elapsed * 1.7) * 0.085;
      droneGroup.rotation.y = 0.42 + elapsed * 0.25;
      droneGroup.rotation.x = 0.14 + Math.sin(elapsed * 1.1) * 0.035;
      droneGroup.rotation.z = Math.cos(elapsed * 0.9) * 0.035;

      // Spin propellers in alternating CW / CCW directions
      for (let i = 0; i < propellers.length; i++) {
        const prop = propellers[i];
        prop.mesh.rotation.y += prop.direction * delta * 26;
      }

      // Gently float particles up and down
      const posAttr = particleGeometry.getAttribute("position");
      for (let i = 0; i < particleCount; i++) {
        posAttr.setY(
          i,
          particleBaseY[i] + Math.sin(elapsed * particleSpeeds[i] + i) * 0.12
        );
      }
      posAttr.needsUpdate = true;

      // Smooth pointer parallax on the drone pivot
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.06;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.06;
      parallaxGroup.rotation.y = pointerCurrent.x * 0.22;
      parallaxGroup.rotation.x = -pointerCurrent.y * 0.12;
      parallaxGroup.position.x = pointerCurrent.x * 0.12;

      renderFrame();
      animationFrameId = requestAnimationFrame(tick);
    }

    function syncAnimationState() {
      if (prefersReducedMotion) {
        stopAnimation();
        // Draw one crisp still frame without spinning
        renderFrame();
        return;
      }

      if (isTabVisible && isInView) {
        if (animationFrameId === null) {
          lastTimestamp = performance.now();
          animationFrameId = requestAnimationFrame(tick);
        }
      } else {
        stopAnimation();
      }
    }

    // --- Event listeners and observers ---
    function handlePointerMove(event) {
      if (prefersReducedMotion) return;
      const normX = (event.clientX / window.innerWidth) * 2 - 1;
      const normY = -((event.clientY / window.innerHeight) * 2 - 1);
      pointerTarget.x = Math.max(-1, Math.min(1, normX));
      pointerTarget.y = Math.max(-1, Math.min(1, normY));
    }

    function handleVisibilityChange() {
      isTabVisible = !document.hidden;
      syncAnimationState();
    }

    function handleMotionChange(event) {
      prefersReducedMotion = event.matches;
      syncAnimationState();
    }

    function handleResize() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      if (prefersReducedMotion) {
        renderFrame();
      }
    }

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInView = Boolean(entry?.isIntersecting);
        syncAnimationState();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener("change", handleMotionChange);

    // Start animation or draw a single still frame if reduced motion is enabled
    syncAnimationState();

    // --- Clean up GPU resources and listeners on unmount ---
    return () => {
      stopAnimation();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionQuery.removeEventListener("change", handleMotionChange);

      const geometries = new Set();
      const materials = new Set();

      scene.traverse((obj) => {
        if (obj.geometry) {
          geometries.add(obj.geometry);
        }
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
  }, []);

  if (webglUnavailable) {
    return <DroneSvgFallback />;
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D model of a SkyGuard AI quadcopter drone"
      role="img"
      className="relative h-full w-full overflow-hidden rounded-2xl border border-cyan-500/20 bg-[#08152d]/80 shadow-[0_0_50px_rgba(34,211,238,0.12)]"
    />
  );
}
