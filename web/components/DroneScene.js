// Client component that renders the 3D SkyGuard quadcopter in a WebGL canvas.
// Features hover bobbing, slow rotation, spinning propellers, soft orange & sky point lights,
// pointer parallax, tab/offscreen auto-pause, full resource disposal, reduced-motion still frame,
// and a warm SVG drone fallback when WebGL is missing.
"use client";

import { useEffect, useRef, useState } from "react";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import { createDrone } from "@/lib/droneModel";

// Bundle only the Three.js classes needed by createDrone so tree-shaking stays effective.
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

// Clean SVG quadcopter illustration shown when WebGL is unavailable.
function DroneSvgFallback() {
  return (
    <div
      role="img"
      aria-label="Illustration of the SkyGuard AI quadcopter drone"
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#1B120E]/80"
    >
      {/* Soft warm orange & sky-blue glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,140,66,0.24),transparent_62%),radial-gradient(circle_at_75%_25%,rgba(56,189,248,0.14),transparent_45%)]"
      />
      <svg
        viewBox="0 0 320 220"
        className="relative h-56 w-auto max-w-full drop-shadow-[0_14px_30px_rgba(255,107,26,0.25)]"
        fill="none"
      >
        {/* Subtle horizon lines */}
        <path
          d="M28 184 H292 M64 166 H256"
          stroke="#FF8C42"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        {/* Diagonal quadcopter arms */}
        <line x1="88" y1="68" x2="232" y2="148" stroke="#4D3E36" strokeWidth="9" strokeLinecap="round" />
        <line x1="232" y1="68" x2="88" y2="148" stroke="#4D3E36" strokeWidth="9" strokeLinecap="round" />

        {/* Propellers */}
        <ellipse cx="88" cy="68" rx="34" ry="8" fill="#F6EDE4" fillOpacity="0.22" stroke="#F6EDE4" strokeOpacity="0.55" strokeWidth="1.5" />
        <ellipse cx="232" cy="68" rx="34" ry="8" fill="#F6EDE4" fillOpacity="0.22" stroke="#F6EDE4" strokeOpacity="0.55" strokeWidth="1.5" />
        <ellipse cx="88" cy="148" rx="34" ry="8" fill="#F6EDE4" fillOpacity="0.22" stroke="#F6EDE4" strokeOpacity="0.55" strokeWidth="1.5" />
        <ellipse cx="232" cy="148" rx="34" ry="8" fill="#F6EDE4" fillOpacity="0.22" stroke="#F6EDE4" strokeOpacity="0.55" strokeWidth="1.5" />

        {/* Motor pods */}
        <circle cx="88" cy="68" r="10" fill="#261E1A" stroke="#FF6B1A" strokeWidth="2" />
        <circle cx="232" cy="68" r="10" fill="#261E1A" stroke="#FF6B1A" strokeWidth="2" />
        <circle cx="88" cy="148" r="10" fill="#261E1A" stroke="#FF6B1A" strokeWidth="2" />
        <circle cx="232" cy="148" r="10" fill="#261E1A" stroke="#FF6B1A" strokeWidth="2" />

        {/* Rear red LEDs and front green LEDs */}
        <circle cx="88" cy="79" r="3.5" fill="#EF4444" />
        <circle cx="232" cy="79" r="3.5" fill="#EF4444" />
        <circle cx="88" cy="159" r="3.5" fill="#12B76A" />
        <circle cx="232" cy="159" r="3.5" fill="#12B76A" />

        {/* Central body, orange top ring, and sky-blue camera lens */}
        <rect x="132" y="80" width="56" height="56" rx="22" fill="#1F1814" stroke="#4D3E36" strokeWidth="2" />
        <circle cx="160" cy="108" r="11" stroke="#FF6B1A" strokeWidth="2.5" />
        <circle cx="160" cy="138" r="6" fill="#120D0B" stroke="#38BDF8" strokeWidth="1.6" />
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
      // Enable antialiasing on desktop only so mobile GPUs stay fast.
      renderer = new WebGLRenderer({
        antialias: isDesktop,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const id = requestAnimationFrame(() => setWebglUnavailable(true));
      return () => cancelAnimationFrame(id);
    }

    // Cap pixel ratio at 1.5 so high-DPI screens remain smooth.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    // --- Scene and camera ---
    const scene = new Scene();
    const initialWidth = container.clientWidth || 360;
    const initialHeight = container.clientHeight || 320;
    renderer.setSize(initialWidth, initialHeight, false);

    const camera = new PerspectiveCamera(
      40,
      initialWidth / initialHeight,
      0.1,
      50
    );
    camera.position.set(0, 1.15, 4.15);
    camera.lookAt(0, 0.06, 0);

    // --- Warm espresso, orange, and subtle sky-blue lighting ---
    const hemiLight = new HemisphereLight(0xfff1e6, 0x231914, 1.15);
    scene.add(hemiLight);

    const keyLight = new DirectionalLight(0xfff5eb, 1.7);
    keyLight.position.set(3.2, 4.8, 4.0);
    scene.add(keyLight);

    const skyRimLight = new DirectionalLight(0x38bdf8, 0.75);
    skyRimLight.position.set(-3.5, 2.2, -3.5);
    scene.add(skyRimLight);

    // Soft orange point light highlighting the warm metallic drone body
    const orangePointLight = new PointLight(0xff8c42, 2.6, 10);
    orangePointLight.position.set(1.1, 0.9, 1.9);
    scene.add(orangePointLight);

    // Subtle sky-blue fill point light on the opposite side
    const skyPointLight = new PointLight(0x38bdf8, 1.1, 8);
    skyPointLight.position.set(-1.3, 0.5, 1.4);
    scene.add(skyPointLight);

    // --- Subtle warm floating dust motes ---
    const particleCount = 42;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleBaseY = new Float32Array(particleCount);
    const particleSpeeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      particlePositions[i3] = (Math.random() - 0.5) * 5.8;
      const baseY = -0.5 + Math.random() * 2.4;
      particlePositions[i3 + 1] = baseY;
      particlePositions[i3 + 2] = (Math.random() - 0.5) * 4.0 - 0.3;
      particleBaseY[i] = baseY;
      particleSpeeds[i] = 0.4 + Math.random() * 0.7;
    }

    const particleGeometry = new BufferGeometry();
    particleGeometry.setAttribute(
      "position",
      new BufferAttribute(particlePositions, 3)
    );
    const particleMaterial = new PointsMaterial({
      color: 0xffb380,
      size: 0.036,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const particles = new Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // --- Quadcopter drone inside a pointer-parallax group ---
    const parallaxGroup = new Group();
    scene.add(parallaxGroup);

    const { group: droneGroup, propellers } = createDrone(DRONE_THREE);
    droneGroup.position.y = 0.14;
    // Slight tilt so the camera sphere, green/red LEDs, and spinning props read clearly
    droneGroup.rotation.set(0.16, 0.44, 0);
    parallaxGroup.add(droneGroup);

    // --- Animation state ---
    let animationFrameId = null;
    let isTabVisible = !document.hidden;
    let isInView = true;
    let isPageActive = true;
    let prefersReducedMotion = motionQuery.matches;
    let elapsed = 0;
    let lastTimestamp = performance.now();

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
      if (!isTabVisible || !isInView || !isPageActive || prefersReducedMotion) {
        animationFrameId = null;
        return;
      }

      // Clamp delta so switching back to the tab never causes a sudden jump
      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsed += delta;

      // Gentle hover bobbing and slow rotation
      droneGroup.position.y = 0.14 + Math.sin(elapsed * 1.7) * 0.08;
      droneGroup.rotation.y = 0.44 + elapsed * 0.24;
      droneGroup.rotation.x = 0.16 + Math.sin(elapsed * 1.1) * 0.03;
      droneGroup.rotation.z = Math.cos(elapsed * 0.9) * 0.03;

      // Spin propellers in alternating CW / CCW directions
      for (let i = 0; i < propellers.length; i++) {
        const prop = propellers[i];
        prop.mesh.rotation.y += prop.direction * delta * 26;
      }

      // Softly float ambient particles
      const posAttr = particleGeometry.getAttribute("position");
      for (let i = 0; i < particleCount; i++) {
        posAttr.setY(
          i,
          particleBaseY[i] + Math.sin(elapsed * particleSpeeds[i] + i) * 0.1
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
        // Draw one crisp still frame when reduced motion is preferred
        renderFrame();
        return;
      }

      if (isTabVisible && isInView && isPageActive) {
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

    function handlePageHide() {
      isPageActive = false;
      stopAnimation();
    }

    function handlePageShow() {
      isPageActive = true;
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
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);
    motionQuery.addEventListener("change", handleMotionChange);

    // Start animation or draw a still frame immediately
    syncAnimationState();

    // --- Full GPU resource & listener disposal on unmount ---
    return () => {
      stopAnimation();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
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
      className="relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1B120E]/70 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
    />
  );
}
