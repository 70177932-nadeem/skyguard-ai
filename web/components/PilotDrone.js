// Small 3D drone companion rendered above the login and register forms.
// Uses createDrone from lib/droneModel.js, draws an expressive face on a canvas texture,
// smoothly transitions between idle/scanning/error/success moods without rebuilding the scene,
// pauses when hidden or off-screen, disposes all GPU resources on unmount, and falls back to SVG.
"use client";

import { useEffect, useRef, useState } from "react";
import {
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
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

// Target colors for each mood so transitions can lerp smoothly every frame.
const MOOD_TARGETS = {
  idle: {
    frontLed: new Color(0x12b76a),
    frontEmissive: new Color(0x22c55e),
    rearLed: new Color(0xef4444),
    rearEmissive: new Color(0xef4444),
    accent: new Color(0xff6b1a),
    accentEmissive: new Color(0xff8c42),
    lens: new Color(0x38bdf8),
    lightColor: new Color(0xff8c42),
    lightIntensity: 1.5,
    ringColor: new Color(0x38bdf8),
    ringEmissive: new Color(0x22d3ee),
    ringBaseOpacity: 0,
  },
  scanning: {
    frontLed: new Color(0x22d3ee),
    frontEmissive: new Color(0x38bdf8),
    rearLed: new Color(0x22d3ee),
    rearEmissive: new Color(0x38bdf8),
    accent: new Color(0x38bdf8),
    accentEmissive: new Color(0x22d3ee),
    lens: new Color(0x22d3ee),
    lightColor: new Color(0x22d3ee),
    lightIntensity: 2.3,
    ringColor: new Color(0x22d3ee),
    ringEmissive: new Color(0x38bdf8),
    ringBaseOpacity: 0.72,
  },
  error: {
    frontLed: new Color(0xef4444),
    frontEmissive: new Color(0xff2a2a),
    rearLed: new Color(0xef4444),
    rearEmissive: new Color(0xff2a2a),
    accent: new Color(0xef4444),
    accentEmissive: new Color(0xdc2626),
    lens: new Color(0xef4444),
    lightColor: new Color(0xef4444),
    lightIntensity: 2.6,
    ringColor: new Color(0xef4444),
    ringEmissive: new Color(0xef4444),
    ringBaseOpacity: 0.42,
  },
  success: {
    frontLed: new Color(0x12b76a),
    frontEmissive: new Color(0x22c55e),
    rearLed: new Color(0x12b76a),
    rearEmissive: new Color(0x22c55e),
    accent: new Color(0x12b76a),
    accentEmissive: new Color(0x22c55e),
    lens: new Color(0x22c55e),
    lightColor: new Color(0x22c55e),
    lightIntensity: 2.5,
    ringColor: new Color(0x12b76a),
    ringEmissive: new Color(0x22c55e),
    ringBaseOpacity: 0.48,
  },
};

// Checks whether WebGL is supported before creating a Three.js renderer.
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

// Draws a rounded rectangle path on a 2D canvas context.
function traceRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// Draws the drone's face (two eyes and a mouth) onto the 256x128 visor canvas.
function drawDroneFace(ctx, mood, eyeLookX = 0, blinkAmount = 0) {
  ctx.clearRect(0, 0, 256, 128);

  const borderColor =
    mood === "error"
      ? "#EF4444"
      : mood === "success"
        ? "#22C55E"
        : mood === "scanning"
          ? "#22D3EE"
          : "#38BDF8";

  // Dark rounded OLED visor screen
  traceRoundedRect(ctx, 8, 8, 240, 112, 30);
  ctx.fillStyle = "#120F0E";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  if (mood === "error") {
    // Slanted angry eyebrows
    ctx.strokeStyle = "#FCA5A5";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(58, 30);
    ctx.lineTo(106, 44);
    ctx.moveTo(198, 30);
    ctx.lineTo(150, 44);
    ctx.stroke();

    // Red angry eyes
    ctx.fillStyle = "#EF4444";
    traceRoundedRect(ctx, 72, 46, 28, 22, 11);
    ctx.fill();
    traceRoundedRect(ctx, 156, 46, 28, 22, 11);
    ctx.fill();

    // Bright inner eye glints
    ctx.fillStyle = "#FEE2E2";
    ctx.beginPath();
    ctx.arc(82, 54, 4, 0, Math.PI * 2);
    ctx.arc(166, 54, 4, 0, Math.PI * 2);
    ctx.fill();

    // Frown mouth
    ctx.strokeStyle = "#F87171";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(94, 96);
    ctx.quadraticCurveTo(128, 72, 162, 96);
    ctx.stroke();
    return;
  }

  if (mood === "success") {
    // Happy curved eyes
    ctx.strokeStyle = "#34D399";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(64, 58);
    ctx.quadraticCurveTo(86, 32, 108, 58);
    ctx.moveTo(148, 58);
    ctx.quadraticCurveTo(170, 32, 192, 58);
    ctx.stroke();

    // Happy curved smile
    ctx.strokeStyle = "#22C55E";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(86, 76);
    ctx.quadraticCurveTo(128, 108, 170, 76);
    ctx.stroke();
    return;
  }

  if (mood === "scanning") {
    // Focused cyan eyes that look left and right
    const offset = Math.max(-16, Math.min(16, eyeLookX));
    ctx.fillStyle = "#083344";
    traceRoundedRect(ctx, 62, 36, 48, 32, 14);
    ctx.fill();
    traceRoundedRect(ctx, 146, 36, 48, 32, 14);
    ctx.fill();

    ctx.fillStyle = "#22D3EE";
    traceRoundedRect(ctx, 76 + offset, 40, 20, 24, 9);
    ctx.fill();
    traceRoundedRect(ctx, 160 + offset, 40, 20, 24, 9);
    ctx.fill();

    ctx.fillStyle = "#ECFEFF";
    ctx.beginPath();
    ctx.arc(83 + offset, 48, 3.8, 0, Math.PI * 2);
    ctx.arc(167 + offset, 48, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Focused neutral scanning mouth
    ctx.strokeStyle = "#67E8F9";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(110 + offset * 0.25, 90);
    ctx.lineTo(146 + offset * 0.25, 90);
    ctx.stroke();
    return;
  }

  // Idle: calm neutral face with occasional gentle blink
  const eyeScaleY = Math.max(0.16, 1 - blinkAmount * 0.84);
  const eyeHeight = 28 * eyeScaleY;
  const eyeTop = 52 - eyeHeight / 2;

  ctx.fillStyle = "#38BDF8";
  traceRoundedRect(ctx, 74, eyeTop, 24, eyeHeight, Math.min(12, eyeHeight / 2));
  ctx.fill();
  traceRoundedRect(ctx, 158, eyeTop, 24, eyeHeight, Math.min(12, eyeHeight / 2));
  ctx.fill();

  if (eyeScaleY > 0.5) {
    ctx.fillStyle = "#E0F2FE";
    ctx.beginPath();
    ctx.arc(82, eyeTop + 8, 4, 0, Math.PI * 2);
    ctx.arc(166, eyeTop + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Calm neutral mouth
  ctx.strokeStyle = "#BAE6FD";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(106, 90);
  ctx.quadraticCurveTo(128, 94, 150, 90);
  ctx.stroke();
}

// Static SVG drone fallback shown when prefers-reduced-motion is on or WebGL is missing.
function PilotDroneSvgFallback({ mood }) {
  const isError = mood === "error";
  const isSuccess = mood === "success";
  const isScanning = mood === "scanning";

  const ledColor = isError
    ? "#EF4444"
    : isSuccess
      ? "#12B76A"
      : isScanning
        ? "#22D3EE"
        : "#FF8C42";

  const visorStroke = isError
    ? "#EF4444"
    : isSuccess
      ? "#22C55E"
      : isScanning
        ? "#22D3EE"
        : "#38BDF8";

  return (
    <div
      role="img"
      aria-label={`SkyGuard pilot drone (${mood})`}
      className="pointer-events-none flex h-[260px] w-full select-none items-center justify-center"
    >
      <svg
        viewBox="0 0 320 220"
        className="h-56 w-auto max-w-full"
        fill="none"
      >
        {/* Under-drone status ring (visible on scanning, error, or success) */}
        {(isScanning || isError || isSuccess) && (
          <ellipse
            cx="160"
            cy="176"
            rx="92"
            ry="15"
            fill={ledColor}
            fillOpacity="0.12"
            stroke={ledColor}
            strokeWidth="2.5"
          />
        )}

        {/* Quadcopter arms */}
        <line x1="78" y1="68" x2="242" y2="132" stroke="#4D3E36" strokeWidth="9" strokeLinecap="round" />
        <line x1="242" y1="68" x2="78" y2="132" stroke="#4D3E36" strokeWidth="9" strokeLinecap="round" />

        {/* Propellers */}
        <ellipse cx="78" cy="64" rx="34" ry="7" fill="#F6EDE4" fillOpacity="0.5" stroke="#D6C8BA" strokeWidth="1.5" />
        <ellipse cx="242" cy="64" rx="34" ry="7" fill="#F6EDE4" fillOpacity="0.5" stroke="#D6C8BA" strokeWidth="1.5" />
        <ellipse cx="78" cy="128" rx="34" ry="7" fill="#F6EDE4" fillOpacity="0.5" stroke="#D6C8BA" strokeWidth="1.5" />
        <ellipse cx="242" cy="128" rx="34" ry="7" fill="#F6EDE4" fillOpacity="0.5" stroke="#D6C8BA" strokeWidth="1.5" />

        {/* Motor pods and status LEDs */}
        <circle cx="78" cy="68" r="10" fill="#261E1A" stroke={ledColor} strokeWidth="2.2" />
        <circle cx="242" cy="68" r="10" fill="#261E1A" stroke={ledColor} strokeWidth="2.2" />
        <circle cx="78" cy="132" r="10" fill="#261E1A" stroke={ledColor} strokeWidth="2.2" />
        <circle cx="242" cy="132" r="10" fill="#261E1A" stroke={ledColor} strokeWidth="2.2" />

        <circle cx="78" cy="143" r="4" fill={isError ? "#EF4444" : isSuccess ? "#12B76A" : isScanning ? "#22D3EE" : "#12B76A"} />
        <circle cx="242" cy="143" r="4" fill={isError ? "#EF4444" : isSuccess ? "#12B76A" : isScanning ? "#22D3EE" : "#12B76A"} />

        {/* Central body shell */}
        <rect x="112" y="68" width="96" height="64" rx="28" fill="#261E1A" stroke="#4D3E36" strokeWidth="2.5" />

        {/* Front visor screen */}
        <rect x="122" y="80" width="76" height="40" rx="14" fill="#120F0E" stroke={visorStroke} strokeWidth="2.2" />

        {/* Face expression matching current mood */}
        {isError ? (
          <g>
            <path d="M134 90L148 95M186 90L172 95" stroke="#FCA5A5" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="143" cy="99" r="3.6" fill="#EF4444" />
            <circle cx="177" cy="99" r="3.6" fill="#EF4444" />
            <path d="M148 112Q160 104 172 112" stroke="#F87171" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ) : isSuccess ? (
          <g>
            <path d="M136 99Q143 90 150 99" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M170 99Q177 90 184 99" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M146 107Q160 117 174 107" stroke="#22C55E" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ) : isScanning ? (
          <g>
            <rect x="142" y="92" width="7" height="10" rx="3.5" fill="#22D3EE" />
            <rect x="176" y="92" width="7" height="10" rx="3.5" fill="#22D3EE" />
            <line x1="152" y1="109" x2="168" y2="109" stroke="#67E8F9" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <rect x="139" y="92" width="7" height="10" rx="3.5" fill="#38BDF8" />
            <rect x="174" y="92" width="7" height="10" rx="3.5" fill="#38BDF8" />
            <path d="M150 109Q160 111 170 109" stroke="#BAE6FD" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}

export default function PilotDrone({ mood = "idle" }) {
  const containerRef = useRef(null);
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  // Refs store live mood state so mood changes update textures/colors without rebuilding the scene.
  const moodRef = useRef(mood);
  const prevMoodRef = useRef(mood);
  const shakeRemainingRef = useRef(0);
  const bounceRemainingRef = useRef(0);
  const faceDrawNeededRef = useRef(true);

  useEffect(() => {
    const previousMood = prevMoodRef.current;
    moodRef.current = mood;
    faceDrawNeededRef.current = true;

    if (previousMood !== mood) {
      if (mood === "error") {
        shakeRemainingRef.current = 0.6;
        bounceRemainingRef.current = 0;
      } else if (mood === "success") {
        bounceRemainingRef.current = 0.65;
        shakeRemainingRef.current = 0;
      } else {
        shakeRemainingRef.current = 0;
        bounceRemainingRef.current = 0;
      }
      prevMoodRef.current = mood;
    }
  }, [mood]);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Fall back to a simple static SVG drone when reduced motion is enabled or WebGL is missing.
    if (motionQuery.matches || !isWebGLAvailable()) {
      const frameId = requestAnimationFrame(() => setUseStaticFallback(true));
      return () => cancelAnimationFrame(frameId);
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
      const frameId = requestAnimationFrame(() => setUseStaticFallback(true));
      return () => cancelAnimationFrame(frameId);
    }

    // Cap pixel ratio at 1.5 so high-DPI screens stay smooth.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.pointerEvents = "none";
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const initialWidth = container.clientWidth || 320;
    const initialHeight = container.clientHeight || 260;
    renderer.setSize(initialWidth, initialHeight, false);

    const camera = new PerspectiveCamera(38, initialWidth / initialHeight, 0.1, 30);

    function updateCameraFraming(width, height) {
      const aspect = width / height;
      camera.aspect = aspect;
      // Pull back slightly on very narrow viewports so all four propellers fit cleanly.
      const zDist = aspect < 1.15 ? 3.25 / Math.max(0.72, aspect / 1.15) : 3.25;
      camera.position.set(0, 0.56, zDist);
      camera.lookAt(0, 0.02, 0);
      camera.updateProjectionMatrix();
    }
    updateCameraFraming(initialWidth, initialHeight);

    // Warm studio lighting + mood-reactive point light
    const hemiLight = new HemisphereLight(0xfff5eb, 0x261e1a, 1.25);
    scene.add(hemiLight);

    const keyLight = new DirectionalLight(0xfff7f0, 1.65);
    keyLight.position.set(2.4, 4.2, 3.8);
    scene.add(keyLight);

    const rimLight = new DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-3.0, 2.0, -3.0);
    scene.add(rimLight);

    const moodLight = new PointLight(0xff8c42, 1.5, 8);
    moodLight.position.set(0, -0.1, 1.4);
    scene.add(moodLight);

    // Build the drone once from the shared model.
    const { group: droneGroup, propellers, leds } = createDrone(DRONE_THREE);
    droneGroup.scale.setScalar(0.88);
    droneGroup.position.set(0, 0.08, 0);
    droneGroup.rotation.set(0.1, 0, 0);
    scene.add(droneGroup);

    // Collect unique LED & accent materials so we can smoothly lerp their colors per mood.
    const frontLedMaterials = new Set();
    const rearLedMaterials = new Set();
    const accentMaterials = new Set();
    let lensMaterial = null;

    leds.front.forEach((mesh) => {
      if (mesh.material) frontLedMaterials.add(mesh.material);
    });
    leds.rear.forEach((mesh) => {
      if (mesh.material) rearLedMaterials.add(mesh.material);
    });
    leds.accents.forEach((mesh, idx) => {
      if (!mesh.material) return;
      // In createDrone, index 3 of leds.accents is the sky-blue camera lensRing.
      if (idx === 3) {
        lensMaterial = mesh.material;
      } else {
        accentMaterials.add(mesh.material);
      }
    });

    // Small canvas texture on a plane mounted on the front of the drone body for the face.
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 256;
    faceCanvas.height = 128;
    const faceCtx = faceCanvas.getContext("2d");
    drawDroneFace(faceCtx, moodRef.current, 0, 0);

    const faceTexture = new CanvasTexture(faceCanvas);
    faceTexture.colorSpace = SRGBColorSpace;
    const faceGeometry = new PlaneGeometry(0.5, 0.25);
    const faceMaterial = new MeshBasicMaterial({
      map: faceTexture,
      transparent: true,
    });
    const faceMesh = new Mesh(faceGeometry, faceMaterial);
    faceMesh.position.set(0, 0.035, 0.535);
    faceMesh.rotation.x = -0.14;
    droneGroup.add(faceMesh);

    // Thin cyan light ring that pulses beneath the drone during scanning.
    const ringGeometry = new TorusGeometry(1.0, 0.026, 12, 48);
    const ringMaterial = new MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
    });
    const scanRing = new Mesh(ringGeometry, ringMaterial);
    scanRing.rotation.x = Math.PI / 2;
    scanRing.position.set(0, -0.38, 0);
    scene.add(scanRing);

    // --- Animation loop state ---
    let animationFrameId = null;
    let isTabVisible = !document.hidden;
    let isInView = true;
    let isPageActive = true;
    let elapsed = 0;
    let lastTimestamp = performance.now();
    let lastRenderedFaceKey = "";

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

      // Clamp delta so returning to a tab never causes sudden jumps.
      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsed += delta;

      const currentMood = moodRef.current;
      const target = MOOD_TARGETS[currentMood] || MOOD_TARGETS.idle;
      const colorStep = Math.min(1, delta * 9);

      // 1. Hover bobbing + gentle left/right drift
      const bobY = Math.sin(elapsed * 2.1) * 0.075;
      const driftX = Math.sin(elapsed * 0.95) * 0.14;

      // 2. Quick 0.6s left/right error shake
      let shakeX = 0;
      let shakeRoll = 0;
      if (shakeRemainingRef.current > 0) {
        shakeRemainingRef.current = Math.max(0, shakeRemainingRef.current - delta);
        const progress = 1 - shakeRemainingRef.current / 0.6;
        const decay = 1 - progress;
        shakeX = Math.sin(progress * Math.PI * 10) * 0.18 * decay;
        shakeRoll = -shakeX * 0.85;
      }

      // 3. Small happy bounce on success
      let bounceY = 0;
      let bouncePitch = 0;
      if (bounceRemainingRef.current > 0) {
        bounceRemainingRef.current = Math.max(0, bounceRemainingRef.current - delta);
        const progress = 1 - bounceRemainingRef.current / 0.65;
        bounceY = Math.abs(Math.sin(progress * Math.PI * 2)) * 0.18 * (1 - progress * 0.35);
        bouncePitch = -Math.sin(progress * Math.PI) * 0.1;
      }

      droneGroup.position.set(driftX + shakeX, 0.08 + bobY + bounceY, 0);
      droneGroup.rotation.set(
        0.1 + Math.sin(elapsed * 1.4) * 0.025 + bouncePitch,
        Math.sin(elapsed * 0.7) * 0.09,
        -Math.cos(elapsed * 0.95) * 0.045 + shakeRoll
      );

      // 4. Spin propellers continuously in alternating directions
      const propSpeed = currentMood === "scanning" ? 32 : 25;
      for (let i = 0; i < propellers.length; i++) {
        propellers[i].mesh.rotation.y += propellers[i].direction * delta * propSpeed;
      }

      // 5. Smoothly interpolate LEDs, accents, mood light, and under-drone ring
      frontLedMaterials.forEach((mat) => {
        mat.color.lerp(target.frontLed, colorStep);
        mat.emissive.lerp(target.frontEmissive, colorStep);
      });
      rearLedMaterials.forEach((mat) => {
        mat.color.lerp(target.rearLed, colorStep);
        mat.emissive.lerp(target.rearEmissive, colorStep);
      });
      accentMaterials.forEach((mat) => {
        mat.color.lerp(target.accent, colorStep);
        mat.emissive.lerp(target.accentEmissive, colorStep);
      });
      if (lensMaterial) {
        lensMaterial.color.lerp(target.lens, colorStep);
        lensMaterial.emissive.lerp(target.lens, colorStep);
      }

      moodLight.color.lerp(target.lightColor, colorStep);
      moodLight.intensity += (target.lightIntensity - moodLight.intensity) * colorStep;

      ringMaterial.color.lerp(target.ringColor, colorStep);
      ringMaterial.emissive.lerp(target.ringEmissive, colorStep);

      const targetOpacity =
        currentMood === "scanning"
          ? 0.52 + Math.sin(elapsed * 5.5) * 0.34
          : target.ringBaseOpacity;
      ringMaterial.opacity += (targetOpacity - ringMaterial.opacity) * colorStep;

      const ringScale =
        currentMood === "scanning"
          ? 0.96 + Math.sin(elapsed * 5.5) * 0.08
          : 1.0;
      scanRing.scale.setScalar(ringScale);
      scanRing.position.x = (driftX + shakeX) * 0.65;

      // 6. Update the 2D face texture only when expression or eye motion changes
      let eyeLookX = 0;
      let blinkAmount = 0;
      if (currentMood === "scanning") {
        eyeLookX = Math.round(Math.sin(elapsed * 4.4) * 14);
      } else if (currentMood === "idle") {
        const blinkCycle = elapsed % 3.8;
        if (blinkCycle > 3.55) {
          blinkAmount = Math.round(Math.sin(((blinkCycle - 3.55) / 0.25) * Math.PI) * 10) / 10;
        }
      }

      const faceKey = `${currentMood}:${eyeLookX}:${blinkAmount}`;
      if (faceDrawNeededRef.current || faceKey !== lastRenderedFaceKey) {
        drawDroneFace(faceCtx, currentMood, eyeLookX, blinkAmount);
        faceTexture.needsUpdate = true;
        lastRenderedFaceKey = faceKey;
        faceDrawNeededRef.current = false;
      }

      renderer.render(scene, camera);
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
      updateCameraFraming(width, height);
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

    // Clean up loop, listeners, observers, textures, geometries, materials, and renderer on unmount.
    return () => {
      stopAnimation();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
      motionQuery.removeEventListener("change", handleMotionChange);

      faceTexture.dispose();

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

  if (useStaticFallback) {
    return <PilotDroneSvgFallback mood={mood} />;
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`SkyGuard pilot drone (${mood})`}
      className="pointer-events-none relative h-[260px] w-full select-none overflow-hidden"
    />
  );
}
