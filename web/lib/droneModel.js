// Builds a stylized 3D quadcopter drone using only basic Three.js shapes.
// Accepts the Three.js classes object (or full THREE namespace) and returns { group, propellers, leds }.

export function createDrone(THREE) {
  // Root group holding the whole drone so we can float, tilt, and rotate it together.
  const group = new THREE.Group();

  // Warm dark metallic materials paired with glowing orange and subtle sky-blue accents.
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x261e1a,
    metalness: 0.72,
    roughness: 0.34,
  });

  const topPlateMaterial = new THREE.MeshStandardMaterial({
    color: 0x17110e,
    metalness: 0.82,
    roughness: 0.28,
  });

  const armMaterial = new THREE.MeshStandardMaterial({
    color: 0x3f332c,
    metalness: 0.7,
    roughness: 0.36,
  });

  const motorMaterial = new THREE.MeshStandardMaterial({
    color: 0x574840,
    metalness: 0.82,
    roughness: 0.28,
  });

  const propMaterial = new THREE.MeshStandardMaterial({
    color: 0xf6ede4,
    metalness: 0.25,
    roughness: 0.35,
    transparent: true,
    opacity: 0.85,
  });

  const orangeAccentMaterial = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    emissive: 0xff8c42,
    emissiveIntensity: 1.35,
    metalness: 0.2,
    roughness: 0.28,
  });

  const skyAccentMaterial = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    metalness: 0.2,
    roughness: 0.25,
  });

  const frontGreenLedMaterial = new THREE.MeshStandardMaterial({
    color: 0x12b76a,
    emissive: 0x22c55e,
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });

  const rearRedLedMaterial = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });

  const cameraHousingMaterial = new THREE.MeshStandardMaterial({
    color: 0x120d0b,
    metalness: 0.8,
    roughness: 0.22,
  });

  // --- Central body (capsule rotated flat along the Z axis) ---
  const bodyGeometry = new THREE.CapsuleGeometry(0.28, 0.48, 8, 20);
  const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
  bodyMesh.rotation.x = Math.PI / 2;
  bodyMesh.scale.set(1.18, 1.0, 0.44);
  group.add(bodyMesh);

  // --- Top canopy plate ---
  const topPlateGeometry = new THREE.CylinderGeometry(0.24, 0.3, 0.055, 24);
  const topPlateMesh = new THREE.Mesh(topPlateGeometry, topPlateMaterial);
  topPlateMesh.position.y = 0.125;
  topPlateMesh.scale.set(1.05, 1.0, 1.42);
  group.add(topPlateMesh);

  // Glowing orange status ring on the top plate
  const topRingGeometry = new THREE.TorusGeometry(0.11, 0.014, 10, 28);
  const topRingMesh = new THREE.Mesh(topRingGeometry, orangeAccentMaterial);
  topRingMesh.rotation.x = Math.PI / 2;
  topRingMesh.position.set(0, 0.158, -0.02);
  group.add(topRingMesh);

  // Side orange accent strips along the fuselage
  const sideStripGeometry = new THREE.BoxGeometry(0.02, 0.026, 0.44);
  const leftSideStrip = new THREE.Mesh(sideStripGeometry, orangeAccentMaterial);
  leftSideStrip.position.set(-0.31, 0.01, 0);
  group.add(leftSideStrip);

  const rightSideStrip = new THREE.Mesh(sideStripGeometry, orangeAccentMaterial);
  rightSideStrip.position.set(0.31, 0.01, 0);
  group.add(rightSideStrip);

  // --- Front under-nose camera sphere (positive Z faces forward) ---
  const cameraGroup = new THREE.Group();
  cameraGroup.position.set(0, -0.14, 0.34);

  const cameraSphereGeometry = new THREE.SphereGeometry(0.095, 18, 18);
  const cameraSphere = new THREE.Mesh(cameraSphereGeometry, cameraHousingMaterial);
  cameraGroup.add(cameraSphere);

  // Subtle sky-blue lens ring on the front of the camera sphere
  const lensRingGeometry = new THREE.TorusGeometry(0.042, 0.009, 8, 20);
  const lensRing = new THREE.Mesh(lensRingGeometry, skyAccentMaterial);
  lensRing.position.z = 0.084;
  cameraGroup.add(lensRing);

  group.add(cameraGroup);

  // --- 4 arms at 45°, 4 motors, 4 thin propellers, and front/rear LEDs ---
  const armConfigs = [
    { angle: Math.PI / 4, isFront: true, spinDirection: -1 }, // Front-right (CW)
    { angle: (3 * Math.PI) / 4, isFront: true, spinDirection: 1 }, // Front-left (CCW)
    { angle: (5 * Math.PI) / 4, isFront: false, spinDirection: -1 }, // Rear-left (CW)
    { angle: (7 * Math.PI) / 4, isFront: false, spinDirection: 1 }, // Rear-right (CCW)
  ];

  const armLength = 0.72;
  const armRadius = 0.56;
  const motorRadiusFromCenter = 0.92;

  const armGeometry = new THREE.BoxGeometry(0.075, 0.048, armLength);
  const armAccentGeometry = new THREE.BoxGeometry(0.082, 0.014, 0.16);
  const motorBodyGeometry = new THREE.CylinderGeometry(0.105, 0.115, 0.12, 20);
  const motorRingGeometry = new THREE.TorusGeometry(0.112, 0.011, 8, 22);
  const motorCapGeometry = new THREE.CylinderGeometry(0.032, 0.042, 0.05, 14);
  const propHubGeometry = new THREE.CylinderGeometry(0.042, 0.042, 0.025, 14);
  const propBladeGeometry = new THREE.BoxGeometry(0.58, 0.01, 0.068);
  const ledSphereGeometry = new THREE.SphereGeometry(0.036, 12, 12);

  const propellers = [];
  const leds = {
    front: [],
    rear: [],
    accents: [topRingMesh, leftSideStrip, rightSideStrip, lensRing],
  };

  armConfigs.forEach(({ angle, isFront, spinDirection }) => {
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);

    // Arm extending outward at 45 degrees
    const armMesh = new THREE.Mesh(armGeometry, armMaterial);
    armMesh.position.set(dirX * armRadius, 0.015, dirZ * armRadius);
    armMesh.rotation.y = Math.atan2(dirX, dirZ);
    group.add(armMesh);

    // Warm orange collar on each arm
    const armAccent = new THREE.Mesh(armAccentGeometry, orangeAccentMaterial);
    armAccent.position.set(dirX * 0.66, 0.018, dirZ * 0.66);
    armAccent.rotation.y = Math.atan2(dirX, dirZ);
    group.add(armAccent);
    leds.accents.push(armAccent);

    // Motor housing at the tip of the arm
    const motorX = dirX * motorRadiusFromCenter;
    const motorZ = dirZ * motorRadiusFromCenter;

    const motorGroup = new THREE.Group();
    motorGroup.position.set(motorX, 0.06, motorZ);

    const motorBody = new THREE.Mesh(motorBodyGeometry, motorMaterial);
    motorGroup.add(motorBody);

    const motorRing = new THREE.Mesh(motorRingGeometry, orangeAccentMaterial);
    motorRing.rotation.x = Math.PI / 2;
    motorRing.position.y = -0.025;
    motorGroup.add(motorRing);
    leds.accents.push(motorRing);

    const motorCap = new THREE.Mesh(motorCapGeometry, topPlateMaterial);
    motorCap.position.y = 0.085;
    motorGroup.add(motorCap);

    // Thin two-blade propeller spinning above the motor
    const propGroup = new THREE.Group();
    propGroup.position.y = 0.095;
    propGroup.userData.direction = spinDirection;

    const propHub = new THREE.Mesh(propHubGeometry, topPlateMaterial);
    propGroup.add(propHub);

    const propBlade = new THREE.Mesh(propBladeGeometry, propMaterial);
    propBlade.rotation.x = spinDirection * 0.08;
    propGroup.add(propBlade);

    motorGroup.add(propGroup);
    propellers.push({ mesh: propGroup, direction: spinDirection });

    // Front green LEDs and rear red LEDs mounted beneath each motor pod
    const ledMaterial = isFront ? frontGreenLedMaterial : rearRedLedMaterial;
    const ledMesh = new THREE.Mesh(ledSphereGeometry, ledMaterial);
    ledMesh.position.set(0, -0.08, 0);
    motorGroup.add(ledMesh);

    if (isFront) {
      leds.front.push(ledMesh);
    } else {
      leds.rear.push(ledMesh);
    }

    group.add(motorGroup);
  });

  return { group, propellers, leds };
}
