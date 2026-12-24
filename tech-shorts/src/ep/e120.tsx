import React from "react";
import * as THREE from "three";
import { SceneShell } from "../lib/SceneShell.tsx";
import { ThreeStage, HudTag3D } from "../lib/ThreeStage.tsx";
import {
  clamp01,
  lerp,
  smoothstep,
  makeTissueMaterial,
  makeBoneMaterial,
  makeGlassBodyMaterial,
  makeVesselMaterial,
  makeGlowMaterial,
  createHumanTorsoShell,
  createBrainModel,
  createCurveFlowParticles,
  setCameraOrbit,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) => clamp01((t - start) / Math.max(0.05, dur));

const HUD_BEATS: Array<{ label: string; color: string; sub: string; subColor: string }> = [
  { label: "VESSELS PINCHING", color: "#22d3ee", sub: "NO WATER SWELLING", subColor: "#fb7185" },
  { label: "5 MIN SOAK", color: "#f59e0b", sub: "DEEP SKIN RIDGES", subColor: "#ef4444" },
  { label: "NERVE SEVERED", color: "#ef4444", sub: "SKIN STAYS SMOOTH", subColor: "#38bdf8" },
  { label: "BRAIN SPARKS", color: "#22d3ee", sub: "VESSEL CLAMP SIGNAL", subColor: "#f59e0b" },
  { label: "LIVING RAIN TREADS", color: "#38bdf8", sub: "PULP VOLUME SHRINKS", subColor: "#f59e0b" },
  { label: "WET MARBLE PRESS", color: "#22d3ee", sub: "WATER CHANNELS OUT", subColor: "#38bdf8" },
  { label: "+12% WET GRIP", color: "#10b981", sub: "TRACTION BOOST", subColor: "#22d3ee" },
  { label: "SMOOTH OR SHRUNK?", color: "#f59e0b", sub: "ACTIVE NERVE REFLEX", subColor: "#22d3ee" },
];

/** Builds deformable 3D fingertip skin, nail, phalanx bone, constricting vessels & severable nerve. */
function buildFingertipAssembly(root: THREE.Group) {
  const fingerGroup = new THREE.Group();
  fingerGroup.position.set(0, 0.5, 0);
  root.add(fingerGroup);

  // 1. Deformable 3D fingertip outer skin (sculpted dome-cylinder with palmar pad facing +Z)
  const skinGeo = new THREE.SphereGeometry(0.95, 48, 36);
  const posAttr = skinGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);
    // Taper toward fingertip apex (+Y) and elongate vertically
    const tipFactor = clamp01((y + 0.95) / 1.9);
    const taper = lerp(1.06, 0.72, Math.pow(tipFactor, 1.8));
    x *= taper * 0.92;
    z *= taper * 0.82;
    y = y * 1.48;
    // Flatten slightly on palmar side (+Z) for realistic finger pad
    if (z > 0) z *= 0.86;
    posAttr.setXYZ(i, x, y, z);
  }
  skinGeo.computeVertexNormals();
  const baseSkinPos = new Float32Array(posAttr.array.length);
  baseSkinPos.set(posAttr.array as Float32Array);

  const skinMat = makeTissueMaterial(0xfda4af, {
    emissive: 0x9f1239,
    emissiveIntensity: 0.22,
    roughness: 0.26,
    opacity: 0.62,
  });
  const skinMesh = new THREE.Mesh(skinGeo, skinMat);
  fingerGroup.add(skinMesh);

  // 2. Dorsal 3D Fingernail plate (-Z side near tip)
  const nailGeo = new THREE.SphereGeometry(0.58, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  nailGeo.scale(0.88, 1.15, 0.36);
  const nailMat = makeTissueMaterial(0xfef2f2, {
    emissive: 0xfecdd3,
    emissiveIntensity: 0.14,
    roughness: 0.15,
    opacity: 0.92,
  });
  const nailMesh = new THREE.Mesh(nailGeo, nailMat);
  nailMesh.position.set(0, 0.68, -0.52);
  nailMesh.rotation.x = -0.32;
  fingerGroup.add(nailMesh);

  // 3. Internal Distal Phalanx Bone
  const boneMat = makeBoneMaterial();
  const phalanxGroup = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.35, 18), boneMat);
  shaft.position.set(0, -0.15, -0.08);
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), boneMat);
  tuft.scale.set(1.15, 0.9, 0.72);
  tuft.position.set(0, 0.56, -0.08);
  const baseJoint = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), boneMat);
  baseJoint.scale.set(1.1, 0.8, 0.85);
  baseJoint.position.set(0, -0.85, -0.08);
  phalanxGroup.add(shaft, tuft, baseJoint);
  fingerGroup.add(phalanxGroup);

  // 4. Subdermal Vascular Bed (constricting arterioles + sphincter rings + RBC flow)
  const vesselMat = makeVesselMaterial(0xf43f5e, 0.78);
  const clampRingMat = makeGlowMaterial(0x22d3ee, 1.1);
  const vesselMeshes: THREE.Mesh[] = [];
  const clampRings: THREE.Mesh[] = [];
  const vesselCurves: THREE.CatmullRomCurve3[] = [];

  for (const side of [-1, 1]) {
    const vCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.34, -1.25, 0.16),
      new THREE.Vector3(side * 0.32, -0.55, 0.34),
      new THREE.Vector3(side * 0.24, 0.15, 0.42),
      new THREE.Vector3(side * 0.12, 0.78, 0.28),
      new THREE.Vector3(0, 1.05, 0.14),
    ]);
    vesselCurves.push(vCurve);
    const vMesh = new THREE.Mesh(new THREE.TubeGeometry(vCurve, 28, 0.068, 12, false), vesselMat);
    fingerGroup.add(vMesh);
    vesselMeshes.push(vMesh);

    // Glomus sphincter clamp rings along each arteriole
    for (let r = 0; r < 3; r++) {
      const u = 0.28 + r * 0.24;
      const pt = vCurve.getPointAt(u);
      const tan = vCurve.getTangentAt(u);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.016, 8, 20), clampRingMat);
      ring.position.copy(pt);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      fingerGroup.add(ring);
      clampRings.push(ring);
    }
  }

  // Palmar capillary loops
  const capCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.1, 0.44),
    new THREE.Vector3(-0.1, 0.45, 0.5),
    new THREE.Vector3(0.1, 0.45, 0.5),
    new THREE.Vector3(0.22, 0.1, 0.44),
  ]);
  const capMesh = new THREE.Mesh(new THREE.TubeGeometry(capCurve, 20, 0.042, 10, false), vesselMat);
  fingerGroup.add(capMesh);
  vesselMeshes.push(capMesh);

  const rbcFlows = vesselCurves.map((c) => {
    const f = createCurveFlowParticles(c, 26, {
      color: 0xf43f5e,
      emissive: 0xe11d48,
      radius: 0.032,
      discShape: true,
      jitter: 0.022,
    });
    fingerGroup.add(f.mesh);
    return f;
  });

  // 5. Digital Sympathetic Nerve inside finger + severable cut gap
  const nerveMat = makeGlowMaterial(0x38bdf8, 0.95);
  const nerveUpperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.44, -0.35, 0.04),
    new THREE.Vector3(-0.36, 0.25, 0.24),
    new THREE.Vector3(-0.18, 0.72, 0.26),
  ]);
  const nerveLowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.48, -1.4, -0.08),
    new THREE.Vector3(-0.46, -0.9, -0.02),
    new THREE.Vector3(-0.44, -0.52, 0.02),
  ]);
  const nerveUpper = new THREE.Mesh(new THREE.TubeGeometry(nerveUpperCurve, 18, 0.038, 10, false), nerveMat);
  const nerveLower = new THREE.Mesh(new THREE.TubeGeometry(nerveLowerCurve, 14, 0.038, 10, false), nerveMat);
  const nerveBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.22, 10),
    nerveMat
  );
  nerveBridge.position.set(-0.44, -0.43, 0.03);

  // Surgical sever flash ring
  const severRingMat = makeGlowMaterial(0xff2a55, 1.6);
  const severRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 10, 28), severRingMat);
  severRing.position.set(-0.44, -0.43, 0.03);
  severRing.rotation.x = Math.PI / 2;

  fingerGroup.add(nerveUpper, nerveLower, nerveBridge, severRing);

  return {
    fingerGroup,
    skinGeo,
    baseSkinPos,
    skinMat,
    vesselMat,
    clampRingMat,
    vesselMeshes,
    clampRings,
    rbcFlows,
    nerveMat,
    nerveBridge,
    severRing,
    deformSkin(wrinkleAmt: number, shrinkAmt: number, pressFlat: number) {
      const pos = skinGeo.attributes.position;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const bx = baseSkinPos[i * 3];
        const by = baseSkinPos[i * 3 + 1];
        const bz = baseSkinPos[i * 3 + 2];

        // Palmar mask: strongest on front pad (+Z) and middle-to-tip Y
        const palmarMask = clamp01((bz + 0.08) / 0.55) * clamp01(1 - Math.abs(by - 0.15) / 1.35);
        // Longitudinal 3D rain-tread ridges
        const ridgeWave = Math.sin(bx * 15.5 + by * 1.4);
        const ridgeDisp = wrinkleAmt * palmarMask * 0.085 * ridgeWave;
        // Volume contraction pulls palmar pad inward toward phalanx bone
        const volPull = shrinkAmt * palmarMask * 0.11;
        // Slight flattening when pressed against wet marble
        const flatPull = pressFlat * clamp01((bz - 0.25) / 0.45) * 0.09;

        const nx = bx * (1 - shrinkAmt * 0.06 * palmarMask);
        const ny = by;
        const nz = bz + ridgeDisp - volPull - flatPull;
        arr[i * 3] = nx;
        arr[i * 3 + 1] = ny;
        arr[i * 3 + 2] = nz;
      }
      pos.needsUpdate = true;
      skinGeo.computeVertexNormals();
    },
  };
}

/** Builds translucent upper-body + 3D Brain + long sympathetic nerve highway for Line 3. */
function buildBrainNerveSystem(root: THREE.Group) {
  const sysGroup = new THREE.Group();
  root.add(sysGroup);

  const torso = createHumanTorsoShell({ opacity: 0.11, showRibs: false });
  torso.group.scale.setScalar(0.68);
  torso.group.position.set(-2.35, 1.35, -1.6);
  sysGroup.add(torso.group);

  const brain = createBrainModel(0.54);
  brain.group.position.set(-2.35, 3.68, -1.6);
  sysGroup.add(brain.group);

  // Continuous nerve highway from brainstem -> shoulder/arm -> finger base
  const highwayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 3.15, -1.65),
    new THREE.Vector3(-2.25, 2.35, -1.55),
    new THREE.Vector3(-1.65, 1.65, -1.15),
    new THREE.Vector3(-1.05, 0.45, -0.55),
    new THREE.Vector3(-0.48, -0.88, -0.06),
    new THREE.Vector3(-0.36, 0.72, 0.24),
    new THREE.Vector3(-0.18, 1.22, 0.26),
  ]);
  const highwayMat = makeGlowMaterial(0x22d3ee, 0.75);
  const highwayMesh = new THREE.Mesh(new THREE.TubeGeometry(highwayCurve, 44, 0.032, 10, false), highwayMat);
  sysGroup.add(highwayMesh);

  const sparkFlow = createCurveFlowParticles(highwayCurve, 42, {
    color: 0xfbbf24,
    emissive: 0x22d3ee,
    radius: 0.048,
    jitter: 0.02,
  });
  sysGroup.add(sparkFlow.mesh);

  return { sysGroup, brain, highwayMat, sparkFlow };
}

/** Builds submerged water environment, wet 3D marble & outward water drainage jets. */
function buildWaterAndMarble(root: THREE.Group) {
  // 1. Ambient swirling water particles around the submerged fingertip
  const swirlCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.1, -0.8, 0.6),
      new THREE.Vector3(0.9, -0.3, 0.9),
      new THREE.Vector3(1.1, 0.8, -0.5),
      new THREE.Vector3(-0.8, 1.4, -0.7),
      new THREE.Vector3(-1.2, 0.3, 0.4),
    ],
    true
  );
  const waterParticles = createCurveFlowParticles(swirlCurve, 56, {
    color: 0x38bdf8,
    emissive: 0x0284c7,
    radius: 0.032,
    jitter: 0.42,
  });
  root.add(waterParticles.mesh);

  // Subtle translucent water meniscus ring
  const waterRingMat = makeGlassBodyMaterial(0x38bdf8, 0.24);
  const waterRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.045, 12, 48), waterRingMat);
  waterRing.rotation.x = Math.PI / 2;
  waterRing.position.set(0, -0.95, 0);
  root.add(waterRing);

  // 2. Glossy 3D Wet Marble (rises into palmar pad on Lines 5-6)
  const marbleGroup = new THREE.Group();
  const marbleMat = new THREE.MeshPhongMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.28,
    specular: 0xe0f2fe,
    shininess: 140,
    transparent: true,
    opacity: 0.9,
  });
  const marbleMesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 24), marbleMat);
  const sheenMat = makeGlassBodyMaterial(0xbae6fd, 0.28);
  const sheenMesh = new THREE.Mesh(new THREE.SphereGeometry(0.71, 24, 18), sheenMat);
  marbleGroup.add(marbleMesh, sheenMesh);
  marbleGroup.position.set(0, 0.35, 1.85);
  root.add(marbleGroup);

  // 3. Outward water drainage jets along wrinkle channels (Lines 5-6)
  const jetCurves = [-1, 1].flatMap((sx) =>
    [-0.18, 0.18].map(
      (dy) =>
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx * 0.12, 0.55 + dy, 0.95),
          new THREE.Vector3(sx * 0.52, 0.55 + dy * 1.6, 1.02),
          new THREE.Vector3(sx * 1.05, 0.48 + dy * 2.2, 0.85),
        ])
    )
  );
  const jetFlows = jetCurves.map((c) => {
    const f = createCurveFlowParticles(c, 16, {
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      radius: 0.03,
      jitter: 0.025,
    });
    root.add(f.mesh);
    return f;
  });

  // Grip traction glow ring on marble contact (Line 6)
  const gripRingMat = makeGlowMaterial(0x10b981, 1.35);
  const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 10, 32), gripRingMat);
  gripRing.position.set(0, 0.48, 0.82);
  root.add(gripRing);

  return { waterParticles, waterRing, marbleGroup, jetFlows, gripRing };
}

const EpisodeE120: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, sceneTime, sceneDuration, globalTime }) => {
        const hud = HUD_BEATS[Math.min(lineIndex, HUD_BEATS.length - 1)];

        return (
          <ThreeStage
            lineIndex={lineIndex}
            sceneTime={sceneTime}
            sceneDuration={sceneDuration}
            globalTime={globalTime}
            fov={38}
            bgTop="#040a17"
            bgBottom="#0a1c36"
            setup={(scene) => {
              const root = new THREE.Group();
              scene.add(root);

              const fingertip = buildFingertipAssembly(root);
              const brainSys = buildBrainNerveSystem(root);
              const waterMarble = buildWaterAndMarble(root);

              const cRed = new THREE.Color(0xf43f5e);
              const cPinchedBlue = new THREE.Color(0x3b82f6);
              const cCyan = new THREE.Color(0x22d3ee);
              const cAmber = new THREE.Color(0xf59e0b);
              const cCrimson = new THREE.Color(0xff2a55);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  const loopBlend = li === 7 ? smoothstep(ramp(scT, 1.9, 1.9)) : 0;

                  // 1. Vessel constriction & Skin wrinkling state per line
                  // Line 0: vessels actively pinching shut (0.25 -> 0.85)
                  // Line 1: 5 min -> deep ridges (wrinkle 0.15 -> 1.0, shrink 0.2 -> 1.0)
                  // Line 2: nerve severed -> vessels relax, skin smooths out (wrinkle -> 0)
                  // Line 3: brain fires sparks -> vessels clamp tight again
                  // Line 4-6: carved rain treads + wet marble press + grip
                  // Line 7: smooths back toward Frame 1 loop state
                  let pinch = 0.6;
                  let wrinkle = 0.18;
                  let shrink = 0.15;

                  if (li === 0) {
                    const p = smoothstep(ramp(scT, 0.3, 3.6));
                    pinch = lerp(0.35, 0.88, p) + 0.08 * Math.sin(t * 4.5);
                    wrinkle = lerp(0.12, 0.32, p);
                    shrink = lerp(0.08, 0.28, p);
                  } else if (li === 1) {
                    const p = smoothstep(ramp(scT, 0.4, 2.8));
                    pinch = lerp(0.88, 0.98, p);
                    wrinkle = lerp(0.32, 1.0, p);
                    shrink = lerp(0.28, 1.0, p);
                  } else if (li === 2) {
                    const cut = smoothstep(ramp(scT, 0.8, 1.8));
                    pinch = lerp(0.92, 0.08, cut);
                    wrinkle = lerp(0.95, 0.0, cut);
                    shrink = lerp(0.95, 0.0, cut);
                  } else if (li === 3) {
                    const fire = smoothstep(ramp(scT, 1.2, 1.8));
                    pinch = lerp(0.12, 0.94, fire);
                    wrinkle = lerp(0.05, 0.65, fire);
                    shrink = lerp(0.05, 0.65, fire);
                  } else if (li === 4) {
                    const carve = smoothstep(ramp(scT, 0.2, 1.6));
                    pinch = 0.95;
                    wrinkle = lerp(0.65, 1.0, carve);
                    shrink = lerp(0.65, 1.0, carve);
                  } else if (li === 5 || li === 6) {
                    pinch = 0.95;
                    wrinkle = 1.0;
                    shrink = 1.0;
                  } else if (li === 7) {
                    const choice = Math.sin(scT * 2.2) * 0.5 + 0.5;
                    pinch = lerp(lerp(0.25, 0.92, choice), 0.35, loopBlend);
                    wrinkle = lerp(lerp(0.05, 0.9, choice), 0.12, loopBlend);
                    shrink = lerp(lerp(0.05, 0.9, choice), 0.08, loopBlend);
                  }

                  // Marble contact & palmar flatten on Lines 5-6
                  const marbleIn =
                    li === 5
                      ? smoothstep(ramp(scT, 0.2, 1.3))
                      : li === 6
                        ? 1 - smoothstep(ramp(scT, 2.8, 0.8)) * 0.25
                        : 0;
                  const pressFlat = marbleIn * 0.85;

                  fingertip.deformSkin(wrinkle, shrink, pressFlat);

                  // 2. Update vessels, sphincter clamp rings & RBC flow
                  const vesselScale = lerp(1.15, 0.44, pinch);
                  for (const vm of fingertip.vesselMeshes) {
                    vm.scale.set(vesselScale, 1, vesselScale);
                  }
                  fingertip.vesselMat.color.copy(cRed).lerp(cPinchedBlue, pinch * 0.72);
                  fingertip.clampRingMat.color.copy(cCyan).lerp(cAmber, pinch);
                  for (const cr of fingertip.clampRings) {
                    cr.scale.setScalar(lerp(1.25, 0.58, pinch));
                  }
                  const rbcSpeed = lerp(0.58, 0.14, pinch);
                  for (const rf of fingertip.rbcFlows) {
                    rf.update(t, rbcSpeed, false, lerp(1.2, 0.45, pinch));
                  }

                  // 3. Severed nerve gap on Line 2
                  const isSevered = li === 2 && scT > 0.45;
                  fingertip.nerveBridge.visible = !isSevered;
                  fingertip.severRing.visible = isSevered;
                  if (isSevered) {
                    const pulse = 0.85 + 0.35 * Math.sin(t * 14);
                    fingertip.severRing.scale.setScalar(pulse);
                  }
                  fingertip.nerveMat.emissiveIntensity = isSevered ? 0.2 : 0.95 + 0.35 * Math.sin(t * 6);

                  // 4. Brain & Nerve Highway sparks (prominent on Line 3, subtle otherwise)
                  const showBrain = li === 3 || (li === 7 && scT > 1.4 && loopBlend < 0.75);
                  brainSys.sysGroup.visible = li === 3 || li === 0 || li === 7;
                  brainSys.sparkFlow.mesh.visible = li === 3;
                  if (li === 3) {
                    brainSys.sparkFlow.update(t, 0.78, false, 1);
                  }
                  brainSys.brain.brainMat.emissiveIntensity = showBrain ? 0.38 + 0.2 * Math.sin(t * 10) : 0.2;

                  // 5. Submerged water particles & wet marble + drainage jets
                  waterMarble.waterParticles.update(t, 0.22, false, 1.1);
                  waterMarble.waterRing.position.y = -0.95 + Math.sin(t * 2.2) * 0.04;

                  waterMarble.marbleGroup.visible = marbleIn > 0.02;
                  const liftY = li === 6 ? Math.sin(clamp01(scT / 2.2) * Math.PI * 0.5) * 0.25 : 0;
                  waterMarble.marbleGroup.position.set(0, 0.32 + liftY, lerp(2.35, 1.12, marbleIn));
                  fingertip.fingerGroup.position.y = 0.5 + liftY;

                  const jetsActive = (li === 5 && scT > 0.9) || (li === 6 && scT < 2.2);
                  for (const jf of waterMarble.jetFlows) {
                    jf.mesh.visible = jetsActive;
                    if (jetsActive) jf.update(t, 0.95, false, 1);
                  }
                  waterMarble.gripRing.visible = li === 6;
                  if (li === 6) {
                    waterMarble.gripRing.scale.setScalar(0.92 + 0.12 * Math.sin(t * 8));
                    waterMarble.gripRing.position.y = 0.48 + liftY;
                  }

                  // 6. Dynamic studio accent lighting
                  lights.accent.color.copy(
                    li === 2 ? cCrimson : li === 1 || li === 4 ? cAmber : cCyan
                  );
                  lights.accent.intensity = li === 2 || li === 3 ? 2.8 : 2.2;

                  // 7. Continuous 3D Zack-D-style camera choreography + Frame-0 seamless loop
                  const camConfigs = [
                    { az: -0.35 + scT * 0.09, el: 0.14, dist: 5.6 - scT * 0.12, tx: 0, ty: 0.55, tz: 0 }, // 0: Hook
                    { az: 0.18 + scT * 0.1, el: 0.08, dist: 4.35, tx: 0, ty: 0.58, tz: 0 },                // 1: Deep ridges
                    { az: -0.68 + scT * 0.1, el: 0.04, dist: 4.55, tx: -0.15, ty: 0.32, tz: 0 },           // 2: Nerve sever
                    { az: lerp(-0.2, 0.25, clamp01(scT / 3.5)), el: 0.18, dist: 8.6, tx: -1.05, ty: 1.75, tz: -0.6 }, // 3: Brain sparks
                    { az: 0.42 - scT * 0.12, el: 0.12, dist: 4.1, tx: 0, ty: 0.62, tz: 0.1 },              // 4: Rain treads
                    { az: 0.72 - scT * 0.14, el: 0.1, dist: 4.55, tx: 0, ty: 0.48, tz: 0.45 },             // 5: Wet marble press
                    { az: -0.42 + scT * 0.12, el: 0.16, dist: 4.75, tx: 0, ty: 0.58, tz: 0.35 },           // 6: +12% grip
                    {
                      az: lerp(0.25, -0.35, loopBlend),
                      el: lerp(0.16, 0.14, loopBlend),
                      dist: lerp(6.2, 5.6, loopBlend),
                      tx: lerp(-0.35, 0, loopBlend),
                      ty: lerp(0.95, 0.55, loopBlend),
                      tz: 0,
                    }, // 7: Seamless Frame-0 loop
                  ];
                  const cc = camConfigs[Math.min(li, camConfigs.length - 1)];
                  setCameraOrbit(camera, {
                    azimuth: cc.az,
                    elevation: cc.el,
                    distance: cc.dist,
                    targetX: cc.tx,
                    targetY: cc.ty,
                    targetZ: cc.tz,
                    shakeAmp: li === 2 && scT > 0.4 && scT < 1.3 ? 0.025 : 0,
                    t,
                  });
                },
              };
            }}
            overlay={
              <>
                <HudTag3D x={540} y={185} label={hud.label} color={hud.color} />
                <HudTag3D x={540} y={1135} label={hud.sub} color={hud.subColor} scale={0.9} />
              </>
            }
          />
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e120",
  component: EpisodeE120,
};

export default def;
