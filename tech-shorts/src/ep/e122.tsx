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
  makeVesselMaterial,
  makeGlowMaterial,
  createHumanTorsoShell,
  createBrainModel,
  createCurveFlowParticles,
  setCameraOrbit,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_BEATS: Array<{ label: string; color: string; sub: string; subColor: string }> = [
  { label: "EYE SHIELD ACTIVE", color: "#22d3ee", sub: "IMMUNE CELLS BLOCKED", subColor: "#fb7185" },
  { label: "BARRIER IMPACT", color: "#f59e0b", sub: "WHITE CELLS REBOUND", subColor: "#22d3ee" },
  { label: "24mm EYE CUTAWAY", color: "#38bdf8", sub: "T-CELL BLIND ZONE", subColor: "#a855f7" },
  { label: "SEALED SPHERE", color: "#ef4444", sub: "RETINA SCARRING", subColor: "#f59e0b" },
  { label: "BARRIER BREACHED", color: "#ef4444", sub: "WHITE CELL FLOOD", subColor: "#fb7185" },
  { label: "UNKNOWN PROTEINS", color: "#f59e0b", sub: "FALSE PARASITE LOCK", subColor: "#ef4444" },
  { label: "SKULL CROSSOVER", color: "#ef4444", sub: "HEALTHY EYE HIT", subColor: "#fb7185" },
  { label: "BOTH EYES AT RISK", color: "#f59e0b", sub: "SHIELD TURNS ROGUE", subColor: "#22d3ee" },
];

/** Builds translucent 3D head/skull, brain, optic nerves, sliceable 24mm hero eye, and healthy eye. */
function buildHeadAndEyesAssembly(root: THREE.Group) {
  const torso = createHumanTorsoShell({ opacity: 0.12, showRibs: false });
  torso.group.scale.setScalar(0.82);
  torso.group.position.set(0, 0.18, 0);
  root.add(torso.group);

  const brain = createBrainModel(0.46);
  brain.group.position.set(0, 3.24, -0.05);
  root.add(brain.group);

  // Subtle cranial orbit rim around eyes for anatomical grounding
  const boneMat = makeBoneMaterial();
  boneMat.transparent = true;
  boneMat.opacity = 0.28;
  for (const side of [-1, 1]) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.024, 10, 28), boneMat);
    orbit.position.set(side * 0.34, 2.96, 0.36);
    orbit.rotation.y = side * 0.16;
    root.add(orbit);
  }

  // Optic nerves + chiasm connecting both eyes to visual cortex
  const nerveMat = makeGlowMaterial(0x38bdf8, 0.55);
  for (const side of [-1, 1]) {
    const opticCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.32, 2.96, 0.14),
      new THREE.Vector3(side * 0.14, 2.98, -0.04),
      new THREE.Vector3(0, 3.0, -0.14),
      new THREE.Vector3(side * 0.18, 3.08, -0.32),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(opticCurve, 20, 0.032, 10, false), nerveMat));
  }

  // 1. Hero Eye (Right side of head, x = +0.34) — sliceable 24mm cutaway
  const heroEye = new THREE.Group();
  heroEye.position.set(0.34, 2.96, 0.42);
  root.add(heroEye);

  const scleraMat = makeTissueMaterial(0xf8fafc, {
    emissive: 0x1e293b,
    emissiveIntensity: 0.14,
    roughness: 0.18,
  });
  const innerScleraMat = makeTissueMaterial(0xe2e8f0, {
    emissive: 0x0f172a,
    emissiveIntensity: 0.12,
    roughness: 0.25,
    opacity: 0.92,
  });

  // Posterior / medial hemisphere (always visible)
  const backGlobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 32, 24, Math.PI * 0.5, Math.PI * 1.15),
    innerScleraMat
  );
  backGlobe.rotation.y = Math.PI * 0.25;
  heroEye.add(backGlobe);

  // Sliceable lateral/anterior cutaway cap (slides & fades open on Line 2+)
  const sliceCap = new THREE.Group();
  const frontShellMat = makeTissueMaterial(0xf8fafc, {
    emissive: 0x334155,
    emissiveIntensity: 0.14,
    roughness: 0.16,
    opacity: 0.94,
  });
  const frontShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 28, 22, -Math.PI * 0.35, Math.PI * 0.85),
    frontShellMat
  );
  frontShell.rotation.y = Math.PI * 0.25;
  sliceCap.add(frontShell);
  heroEye.add(sliceCap);

  // Cornea, Iris, Pupil & Crystalline Lens
  const corneaMat = makeVesselMaterial(0xbae6fd, 0.32);
  const cornea = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    corneaMat
  );
  cornea.rotation.x = Math.PI / 2;
  cornea.position.z = 0.22;
  heroEye.add(cornea);

  const irisMat = makeTissueMaterial(0x0ea5e9, {
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const iris = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.036, 12, 24), irisMat);
  iris.position.z = 0.26;
  const pupil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.02, 18),
    makeTissueMaterial(0x020617, { emissive: 0x000000, emissiveIntensity: 0, roughness: 0.1 })
  );
  pupil.rotation.x = Math.PI / 2;
  pupil.position.z = 0.265;
  heroEye.add(iris, pupil);

  const lensMat = makeVesselMaterial(0xe0f2fe, 0.58);
  const lensGeo = new THREE.SphereGeometry(0.11, 20, 16);
  lensGeo.scale(1.0, 1.0, 0.55);
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.z = 0.16;
  heroEye.add(lens);

  // Glowing golden-orange Retina cup lining the back of the eye
  const retinaMat = makeTissueMaterial(0xf59e0b, {
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    opacity: 0.88,
  });
  const retina = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 28, 20, Math.PI * 0.65, Math.PI * 0.9),
    retinaMat
  );
  retina.rotation.y = Math.PI * 0.25;
  heroEye.add(retina);

  // Scar overlay mesh inside retina (appears on Line 3 swelling/scarring)
  const scarMat = makeGlowMaterial(0x991b1b, 0.9);
  scarMat.transparent = true;
  scarMat.opacity = 0;
  const scarRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 10, 24), scarMat);
  scarRing.position.z = -0.22;
  heroEye.add(scarRing);

  // 24mm caliper measurement ring (visible on Line 2)
  const caliperMat = makeGlowMaterial(0x38bdf8, 1.05);
  const caliperRing = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.012, 8, 36), caliperMat);
  heroEye.add(caliperRing);

  // Immune-Privileged Blind Zone + Shimmering Blood-Ocular Barrier dome
  const blindZoneMat = makeVesselMaterial(0x22d3ee, 0.18);
  const blindZone = new THREE.Mesh(new THREE.SphereGeometry(0.345, 28, 22), blindZoneMat);
  heroEye.add(blindZone);

  const barrierMat = makeVesselMaterial(0x38bdf8, 0.34);
  const barrierDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.41, 28, 22, Math.PI * 0.55, Math.PI * 0.95),
    barrierMat
  );
  barrierDome.rotation.y = Math.PI * 0.25;
  heroEye.add(barrierDome);

  const barrierRimMat = makeGlowMaterial(0x22d3ee, 1.25);
  const barrierRim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.018, 10, 36), barrierRimMat);
  barrierRim.rotation.y = Math.PI / 2;
  heroEye.add(barrierRim);

  // 2. Contralateral Healthy Eye (Left side of head, x = -0.34)
  const healthyEye = new THREE.Group();
  healthyEye.position.set(-0.34, 2.96, 0.42);
  root.add(healthyEye);

  const hSclera = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 20), scleraMat);
  const hIris = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.034, 12, 22), irisMat);
  hIris.position.z = 0.255;
  const hPupil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16),
    makeTissueMaterial(0x020617, { emissive: 0x000000, emissiveIntensity: 0, roughness: 0.1 })
  );
  hPupil.rotation.x = Math.PI / 2;
  hPupil.position.z = 0.26;
  healthyEye.add(hSclera, hIris, hPupil);

  const healthyAlertMat = makeGlowMaterial(0xef4444, 1.2);
  healthyAlertMat.transparent = true;
  healthyAlertMat.opacity = 0;
  const healthyAlertRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 10, 32), healthyAlertMat);
  healthyEye.add(healthyAlertRing);

  return {
    brain,
    nerveMat,
    heroEye,
    sliceCap,
    frontShellMat,
    retinaMat,
    scarRing,
    scarMat,
    caliperRing,
    blindZone,
    blindZoneMat,
    barrierDome,
    barrierMat,
    barrierRim,
    barrierRimMat,
    healthyEye,
    healthyAlertRing,
    healthyAlertMat,
  };
}

/** Builds red blood vessels, killer white cells, germs, barrier breach, protein targets & skull march. */
function buildImmuneAndVascularAssembly(root: THREE.Group) {
  const vesselMat = makeVesselMaterial(0xe11d48, 0.42);

  // Ophthalmic artery feeding Hero Eye (neck -> skull -> barrier rim)
  const vesselCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 1.95, 0.12),
    new THREE.Vector3(0.36, 2.45, 0.16),
    new THREE.Vector3(0.52, 2.86, 0.24),
    new THREE.Vector3(0.68, 2.98, 0.32),
    new THREE.Vector3(0.75, 2.96, 0.42),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(vesselCurve, 32, 0.068, 12, false), vesselMat));

  // Contralateral vessel + cranial bridge across skull (Hero Eye -> Healthy Eye)
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 2.96, 0.32),
    new THREE.Vector3(0.18, 3.04, 0.14),
    new THREE.Vector3(0.0, 3.06, 0.1),
    new THREE.Vector3(-0.18, 3.04, 0.14),
    new THREE.Vector3(-0.34, 2.96, 0.34),
  ]);
  const bridgeMat = makeVesselMaterial(0xf43f5e, 0.32);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 28, 0.046, 10, false), bridgeMat));

  // Red Blood Cells flowing continuously from Frame 1
  const rbcFlow = createCurveFlowParticles(vesselCurve, 34, {
    color: 0xef4444,
    emissive: 0xdc2626,
    radius: 0.028,
    discShape: true,
    jitter: 0.03,
  });
  root.add(rbcFlow.mesh);

  // White Killer T-Cells racing along vessel toward the shimmering barrier
  const patrolWbcFlow = createCurveFlowParticles(vesselCurve, 22, {
    color: 0xf8fafc,
    emissive: 0x38bdf8,
    radius: 0.038,
    jitter: 0.028,
  });
  root.add(patrolWbcFlow.mesh);

  // Germs in outer bloodstream being shredded by killer cells (Frame 1 hook!)
  const germGroup = new THREE.Group();
  germGroup.position.set(0.56, 2.68, 0.28);
  root.add(germGroup);
  const germMat = makeGlowMaterial(0xa855f7, 1.0);
  const germs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Mesh(new THREE.DodecahedronGeometry(0.034, 0), germMat);
    const a = (i / 6) * Math.PI * 2;
    g.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.08, Math.sin(a * 2) * 0.04);
    germGroup.add(g);
    germs.push(g);
  }

  // Barrier impact ripple rings (pulse when white cells slam the barrier)
  const impactRings = [0, 1].map(() => {
    const mat = makeGlowMaterial(0xf59e0b, 1.3);
    mat.transparent = true;
    mat.opacity = 0;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 24), mat);
    ring.position.set(0.74, 2.96, 0.42);
    ring.rotation.y = Math.PI / 2;
    root.add(ring);
    return { ring, mat };
  });

  // Microscopic tear crack on the barrier (Line 4)
  const tearCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.75, 3.07, 0.4),
    new THREE.Vector3(0.74, 3.0, 0.46),
    new THREE.Vector3(0.75, 2.93, 0.39),
    new THREE.Vector3(0.74, 2.86, 0.45),
  ]);
  const tearMat = makeGlowMaterial(0xff2a55, 1.6);
  const tearMesh = new THREE.Mesh(new THREE.TubeGeometry(tearCurve, 18, 0.016, 8, false), tearMat);
  tearMesh.visible = false;
  root.add(tearMesh);

  // Flooding T-cells surging through breach into Hero Eye interior (Lines 4-5)
  const breachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.78, 2.96, 0.42),
    new THREE.Vector3(0.58, 2.97, 0.45),
    new THREE.Vector3(0.42, 2.96, 0.42),
    new THREE.Vector3(0.32, 2.94, 0.28),
    new THREE.Vector3(0.28, 2.98, 0.18),
  ]);
  const breachWbcFlow = createCurveFlowParticles(breachCurve, 28, {
    color: 0xfef2f2,
    emissive: 0x38bdf8,
    radius: 0.032,
    jitter: 0.045,
  });
  root.add(breachWbcFlow.mesh);

  // Unfamiliar Eye Protein clusters inside eye (Line 5 scan & false-parasite lock)
  const proteinGroup = new THREE.Group();
  proteinGroup.position.set(0.34, 2.96, 0.42);
  root.add(proteinGroup);
  const proteinMat = makeGlowMaterial(0x22d3ee, 1.15);
  const proteins: THREE.Mesh[] = [];
  const offsets = [
    [0.04, 0.08, 0.08],
    [-0.08, 0.04, 0.06],
    [0.06, -0.07, 0.02],
    [-0.04, -0.05, -0.04],
  ];
  for (const [px, py, pz] of offsets) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.036, 0), proteinMat);
    p.position.set(px, py, pz);
    proteinGroup.add(p);
    proteins.push(p);
  }
  const scanRingMat = makeGlowMaterial(0xf59e0b, 1.3);
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 26), scanRingMat);
  proteinGroup.add(scanRing);

  // Marching rogue T-cells crossing the skull to the healthy eye (Lines 6-7)
  const marchFlow = createCurveFlowParticles(bridgeCurve, 26, {
    color: 0xfb7185,
    emissive: 0xef4444,
    radius: 0.034,
    jitter: 0.025,
  });
  root.add(marchFlow.mesh);

  return {
    rbcFlow,
    patrolWbcFlow,
    germGroup,
    germs,
    impactRings,
    tearMesh,
    breachWbcFlow,
    proteinGroup,
    proteinMat,
    proteins,
    scanRing,
    marchFlow,
    bridgeMat,
  };
}

const EpisodeE122: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgTop="#040814"
            bgBottom="#0d172e"
            setup={(scene) => {
              const root = new THREE.Group();
              scene.add(root);

              const head = buildHeadAndEyesAssembly(root);
              const immune = buildImmuneAndVascularAssembly(root);

              const cCyan = new THREE.Color(0x22d3ee);
              const cAmber = new THREE.Color(0xf59e0b);
              const cCrimson = new THREE.Color(0xef4444);
              const cWhite = new THREE.Color(0xf8fafc);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  const loopBlend = li === 7 ? smoothstep(ramp(scT, 2.2, 1.9)) : 0;

                  // 1. Cutaway slice of 24mm Hero Eye (opens on Line 2, closes on loopBlend)
                  let sliceAmt = 0;
                  if (li === 2) sliceAmt = smoothstep(ramp(scT, 0.35, 1.2));
                  else if (li >= 3 && li <= 5) sliceAmt = 1;
                  else if (li === 6) sliceAmt = 1 - smoothstep(ramp(scT, 0.2, 1.0)) * 0.6;
                  else if (li === 7) sliceAmt = lerp(0.4, 0, loopBlend);

                  head.sliceCap.position.set(sliceAmt * 0.22, sliceAmt * 0.08, sliceAmt * 0.16);
                  head.sliceCap.rotation.y = sliceAmt * 0.55;
                  head.frontShellMat.opacity = lerp(0.94, 0.12, sliceAmt);
                  head.caliperRing.visible = li === 2;
                  if (li === 2) {
                    head.caliperRing.scale.setScalar(0.95 + 0.06 * Math.sin(t * 5));
                  }

                  // 2. Retinal glow & swelling/scarring (Line 3)
                  const swellAmt = li === 3 ? smoothstep(ramp(scT, 0.5, 1.8)) : 0;
                  head.heroEye.scale.setScalar(1 + swellAmt * 0.09 * (0.7 + 0.3 * Math.sin(t * 8)));
                  head.retinaMat.color.copy(cAmber).lerp(cCrimson, swellAmt * 0.85);
                  head.retinaMat.emissive.copy(cAmber).lerp(cCrimson, swellAmt * 0.9);
                  head.retinaMat.emissiveIntensity = lerp(0.55, 0.2, swellAmt);
                  head.scarMat.opacity = swellAmt * 0.85;
                  head.scarRing.scale.setScalar(0.75 + swellAmt * 0.45);

                  // 3. Barrier shimmer, impact ripples (Line 1), and microscopic tear (Line 4)
                  const breachAmt =
                    li === 4
                      ? smoothstep(ramp(scT, 0.6, 0.8))
                      : li === 5 || li === 6
                        ? 1
                        : li === 7
                          ? lerp(1, 0, loopBlend)
                          : 0;

                  head.blindZone.visible = breachAmt < 0.85;
                  head.blindZoneMat.opacity = lerp(0.18, 0.03, breachAmt) + 0.04 * Math.sin(t * 4);
                  head.barrierMat.opacity = lerp(0.36, 0.14, breachAmt) + 0.05 * Math.sin(t * 5);
                  head.barrierMat.color.copy(cCyan).lerp(cCrimson, breachAmt);
                  head.barrierRimMat.color.copy(cCyan).lerp(cCrimson, breachAmt);
                  head.barrierRim.scale.setScalar(1 + 0.03 * Math.sin(t * 4.5));

                  immune.tearMesh.visible = breachAmt > 0.1;
                  immune.tearMesh.scale.setScalar(0.5 + breachAmt * 0.65);

                  const impactActive = li === 1 || (li === 0 && scT > 2.2);
                  immune.impactRings.forEach((ir, idx) => {
                    ir.ring.visible = impactActive;
                    if (impactActive) {
                      const phase = (t * 1.4 + idx * 0.5) % 1;
                      ir.ring.scale.setScalar(0.4 + phase * 1.6);
                      ir.mat.opacity = (1 - phase) * 0.85;
                    }
                  });

                  // 4. Instanced 3D flow particles
                  immune.rbcFlow.update(t, 0.48, false, 1);
                  immune.patrolWbcFlow.update(t, li === 1 ? 0.72 : 0.45, false, 1);

                  // Germs shredding in outer bloodstream (Line 0 + loop return)
                  const showGerms = li === 0 || (li === 7 && loopBlend > 0.5);
                  immune.germGroup.visible = showGerms;
                  if (showGerms) {
                    immune.germGroup.rotation.z = t * 1.6;
                    immune.germs.forEach((g, idx) => {
                      const shred = li === 0 ? (Math.sin(t * 6 + idx) * 0.5 + 0.5) : 1;
                      g.scale.setScalar(0.55 + 0.55 * shred);
                    });
                  }

                  // Flooding white cells -> turn crimson on Line 5 false-parasite scan
                  const floodActive = li === 4 || li === 5 || (li === 6 && scT < 2.0);
                  immune.breachWbcFlow.mesh.visible = floodActive;
                  if (floodActive) {
                    const attack = li === 5 ? smoothstep(ramp(scT, 1.4, 1.2)) : li >= 6 ? 1 : 0;
                    immune.breachWbcFlow.mat.color.copy(cWhite).lerp(cCrimson, attack);
                    immune.breachWbcFlow.mat.emissive.copy(cCyan).lerp(cCrimson, attack);
                    immune.breachWbcFlow.update(t, li === 4 ? 0.78 : 0.52, false, 1);
                  }

                  // Unfamiliar eye proteins + scanning ring (Line 5)
                  const showProteins = li === 5;
                  immune.proteinGroup.visible = showProteins;
                  if (showProteins) {
                    immune.proteinGroup.rotation.y = t * 1.1;
                    immune.scanRing.rotation.x = t * 2.2;
                    immune.scanRing.scale.setScalar(0.85 + 0.25 * Math.sin(t * 7));
                    const lock = smoothstep(ramp(scT, 1.6, 1.2));
                    immune.proteinMat.color.copy(cCyan).lerp(cAmber, lock);
                  }

                  // Rogue T-cells marching across skull to healthy eye (Lines 6-7)
                  const marchActive = li === 6 || (li === 7 && loopBlend < 0.85);
                  immune.marchFlow.mesh.visible = marchActive;
                  immune.bridgeMat.opacity = marchActive ? lerp(0.55, 0.25, loopBlend) : 0.16;
                  if (marchActive) {
                    immune.marchFlow.update(t, 0.62, false, 1);
                  }

                  const healthyHit =
                    li === 6
                      ? smoothstep(ramp(scT, 1.6, 1.2))
                      : li === 7
                        ? lerp(1, 0, loopBlend)
                        : 0;
                  head.healthyAlertRing.visible = healthyHit > 0.05;
                  head.healthyAlertMat.opacity = healthyHit * (0.65 + 0.35 * Math.sin(t * 10));
                  head.healthyAlertRing.scale.setScalar(0.95 + 0.1 * Math.sin(t * 8));

                  // 5. Studio accent lighting
                  lights.accent.color.copy(
                    li >= 4 && li <= 6 ? cCrimson : li === 3 || li === 7 ? cAmber : cCyan
                  );
                  lights.accent.intensity = li === 4 || li === 6 ? 2.6 : 2.1;

                  // 6. Continuous 3D camera choreography + Frame-0 seamless loop
                  const camConfigs = [
                    { az: -0.32 + scT * 0.05, el: 0.12, dist: 4.9 - scT * 0.18, tx: 0.08, ty: 2.95, tz: 0.2 }, // 0: Hook
                    { az: lerp(-0.1, 0.25, clamp01(scT / 4.2)), el: 0.08, dist: 3.1, tx: 0.42, ty: 2.92, tz: 0.34 }, // 1: Barrier slam
                    { az: lerp(0.35, 0.62, clamp01(scT / 5.5)), el: 0.1, dist: 2.35, tx: 0.36, ty: 2.96, tz: 0.42 }, // 2: 24mm Slice
                    { az: lerp(0.55, 0.28, clamp01(scT / 4.8)), el: 0.08, dist: 2.15, tx: 0.34, ty: 2.96, tz: 0.38 }, // 3: Retina scar
                    { az: -0.22 + scT * 0.06, el: 0.1, dist: 2.4 - scT * 0.05, tx: 0.48, ty: 2.96, tz: 0.42 }, // 4: Breach
                    { az: lerp(-0.15, 0.28, clamp01(scT / 5.0)), el: 0.12, dist: 2.25, tx: 0.34, ty: 2.96, tz: 0.4 }, // 5: Protein scan
                    { az: lerp(0.16, -0.18, clamp01(scT / 3.8)), el: 0.14, dist: 4.2, tx: 0.0, ty: 2.96, tz: 0.25 }, // 6: Skull march
                    {
                      az: lerp(-0.18, -0.32, loopBlend),
                      el: lerp(0.14, 0.12, loopBlend),
                      dist: lerp(4.2, 4.9, loopBlend),
                      tx: lerp(0.0, 0.08, loopBlend),
                      ty: 2.95,
                      tz: lerp(0.25, 0.2, loopBlend),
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
                    shakeAmp: li === 4 && scT > 0.6 && scT < 1.5 ? 0.024 : 0,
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
  id: "e122",
  component: EpisodeE122,
};

export default def;
