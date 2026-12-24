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
  createBeatingHeart,
  createLungPair,
  createCurveFlowParticles,
  setCameraOrbit,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) => clamp01((t - start) / Math.max(0.05, dur));

const HUD_BEATS: Array<{ label: string; color: string; sub: string; subColor: string }> = [
  { label: "NOSE PINCHED", color: "#22d3ee", sub: "INTERNAL SHOCKWAVE", subColor: "#fb7185" },
  { label: "30-40 MPH BLAST", color: "#f59e0b", sub: "DIAPHRAGM SLAM", subColor: "#ef4444" },
  { label: "EXITS SEALED", color: "#ef4444", sub: "SHOCKWAVE REBOUND", subColor: "#f59e0b" },
  { label: "EUSTACHIAN SURGE", color: "#f59e0b", sub: "EARDRUMS BULGING", subColor: "#fb7185" },
  { label: "20X PRESSURE", color: "#ef4444", sub: "AIRWAY OVERLOAD", subColor: "#f59e0b" },
  { label: "EYE CAPILLARIES", color: "#ef4444", sub: "CRIMSON SPIKE", subColor: "#fb7185" },
  { label: "THROAT STRETCH", color: "#f59e0b", sub: "TEAR & AIR LEAK", subColor: "#ef4444" },
  { label: "LUNG PRESSURE", color: "#22d3ee", sub: "LET GO OR PINCH?", subColor: "#f59e0b" },
];

/** Builds 3D Eustachian tubes + bulging tympanic eardrums on both sides of the head. */
function buildEarAssemblies(root: THREE.Group) {
  const tubeMat = makeVesselMaterial(0x38bdf8, 0.48);
  const drumMat = makeTissueMaterial(0xfda4af, {
    emissive: 0xe11d48,
    emissiveIntensity: 0.3,
    roughness: 0.25,
    opacity: 0.88,
  });
  const ringMat = makeGlowMaterial(0xf59e0b, 0.8);

  const drums: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; side: number; baseX: number }> = [];
  const eustachianCurves: THREE.CatmullRomCurve3[] = [];

  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.06, 2.72, 0.14),
      new THREE.Vector3(side * 0.26, 2.82, 0.04),
      new THREE.Vector3(side * 0.46, 2.92, -0.05),
      new THREE.Vector3(side * 0.62, 2.96, -0.08),
    ]);
    eustachianCurves.push(curve);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.042, 10, false), tubeMat));

    const drumGeo = new THREE.SphereGeometry(0.14, 22, 18);
    drumGeo.scale(0.32, 1.0, 0.92);
    const drum = new THREE.Mesh(drumGeo, drumMat);
    drum.position.set(side * 0.64, 2.96, -0.08);
    root.add(drum);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 10, 24), ringMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.63, 2.96, -0.08);
    root.add(ring);

    drums.push({ mesh: drum, ring, side, baseX: side * 0.64 });
  }

  return { tubeMat, drumMat, ringMat, drums, eustachianCurves };
}

/** Builds 3D eyeballs with branching crimson surface capillaries. */
function buildEyeAssemblies(root: THREE.Group) {
  const scleraMat = makeTissueMaterial(0xf8fafc, { emissive: 0x334155, emissiveIntensity: 0.12, roughness: 0.18 });
  const irisMat = makeTissueMaterial(0x0284c7, { emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.22 });
  const pupilMat = makeTissueMaterial(0x020617, { emissive: 0x000000, emissiveIntensity: 0, roughness: 0.1 });
  const capMat = makeGlowMaterial(0xe11d48, 0.7);

  const eyeGroups: THREE.Group[] = [];
  const capCurves: THREE.CatmullRomCurve3[] = [];

  for (const side of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(side * 0.22, 3.06, 0.44);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 18), scleraMat);
    const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 18), irisMat);
    iris.rotation.x = Math.PI / 2;
    iris.position.z = 0.122;
    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 14), pupilMat);
    pupil.rotation.x = Math.PI / 2;
    pupil.position.z = 0.125;

    eg.add(sclera, iris, pupil);

    // Branching capillaries wrapping sclera
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + (side > 0 ? 0.35 : -0.35);
      const c1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.08, Math.sin(ang) * 0.08, 0.105),
        new THREE.Vector3(Math.cos(ang + 0.2) * 0.125, Math.sin(ang + 0.2) * 0.125, 0.055),
        new THREE.Vector3(Math.cos(ang - 0.15) * 0.132, Math.sin(ang - 0.15) * 0.132, -0.02),
      ]);
      eg.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 14, 0.0085, 6, false), capMat));

      if (b === 0) {
        const worldCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.16, 2.78, 0.26),
          new THREE.Vector3(side * 0.22, 2.94, 0.38),
          new THREE.Vector3(side * 0.24, 3.06, 0.48),
          new THREE.Vector3(side * 0.28, 3.12, 0.44),
        ]);
        capCurves.push(worldCurve);
      }
    }

    root.add(eg);
    eyeGroups.push(eg);
  }

  return { eyeGroups, capMat, capCurves };
}

const EpisodeE119: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgTop="#050816"
            bgBottom="#160a1e"
            setup={(scene) => {
              const root = new THREE.Group();
              scene.add(root);

              // 1. Translucent X-Ray Human Upper-Body Silhouette + Ribcage
              const torso = createHumanTorsoShell({ opacity: 0.14, showRibs: false });
              torso.group.scale.setScalar(0.78);
              torso.group.position.set(0, 0.25, 0);
              root.add(torso.group);

              const boneMat = makeBoneMaterial();
              const ribcageGroup = new THREE.Group();
              root.add(ribcageGroup);

              for (let i = 0; i < 11; i++) {
                const y = 1.78 - i * 0.265;
                const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.128, 0.185, 14), boneMat);
                vert.position.set(0, y, -0.45);
                ribcageGroup.add(vert);
              }
              for (let i = 0; i < 6; i++) {
                const y = 1.42 - i * 0.245;
                const w = 0.68 + Math.sin((i / 5) * Math.PI) * 0.3;
                for (const side of [-1, 1]) {
                  const ribCurve = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(side * 0.11, y + 0.04, -0.4),
                    new THREE.Vector3(side * w, y - 0.02, -0.02),
                    new THREE.Vector3(side * (w * 0.74), y - 0.09, 0.44),
                    new THREE.Vector3(side * 0.09, y - 0.12, 0.51),
                  ]);
                  ribcageGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 18, 0.034, 8, false), boneMat));
                }
              }

              // 2. Twin Lungs, Beating Heart & Muscular Diaphragm Dome
              const lungs = createLungPair(0.68);
              lungs.group.position.set(0, 0.92, 0.04);
              root.add(lungs.group);
              const lungLobeMat = lungs.lobes[0].material as THREE.MeshPhongMaterial;

              const heart = createBeatingHeart(0.38);
              heart.group.position.set(0.14, 0.78, 0.22);
              root.add(heart.group);

              const diaphragmMat = makeTissueMaterial(0xbe123c, {
                emissive: 0x881337,
                emissiveIntensity: 0.28,
                roughness: 0.3,
                opacity: 0.92,
              });
              const diaphragmGeo = new THREE.SphereGeometry(0.86, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
              diaphragmGeo.scale(1.12, 0.36, 0.68);
              const diaphragmMesh = new THREE.Mesh(diaphragmGeo, diaphragmMat);
              diaphragmMesh.position.set(0, 0.06, 0.04);
              root.add(diaphragmMesh);

              // 3. Soft Throat Wall (Pharynx) + Sealed Nose/Lips Pinch Clamps
              const throatMat = makeTissueMaterial(0xfb7185, {
                emissive: 0xe11d48,
                emissiveIntensity: 0.28,
                roughness: 0.28,
                opacity: 0.52,
              });
              const throatWall = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.72, 24, 1, true), throatMat);
              throatWall.position.set(0, 2.34, 0.06);
              root.add(throatWall);

              // Stress/tear fracture rings on throat wall (visible when stretching on Line 6)
              const tearMat = makeGlowMaterial(0xff2a55, 1.4);
              const tearRings: THREE.Mesh[] = [];
              for (let i = 0; i < 3; i++) {
                const tr = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 8, 24), tearMat);
                tr.rotation.x = Math.PI / 2;
                tr.position.set(0, 2.18 + i * 0.16, 0.06);
                root.add(tr);
                tearRings.push(tr);
              }

              // Nasal & oral airway tubes
              const nasalCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 2.55, 0.08),
                new THREE.Vector3(0, 2.78, 0.18),
                new THREE.Vector3(0, 2.86, 0.42),
                new THREE.Vector3(0, 2.8, 0.58),
              ]);
              const nasalMat = makeVesselMaterial(0x38bdf8, 0.42);
              root.add(new THREE.Mesh(new THREE.TubeGeometry(nasalCurve, 22, 0.095, 12, false), nasalMat));

              // Pinched nostrils clamp + sealed lips bar
              const clampMat = makeGlowMaterial(0x22d3ee, 1.0);
              const pinchL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), clampMat);
              const pinchR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), clampMat);
              pinchL.scale.set(0.7, 1.2, 1.1);
              pinchR.scale.set(0.7, 1.2, 1.1);
              root.add(pinchL, pinchR);

              const lipsMat = makeTissueMaterial(0xf43f5e, { emissive: 0x9f1239, emissiveIntensity: 0.35 });
              const sealedLips = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 8, 14), lipsMat);
              sealedLips.rotation.z = Math.PI / 2;
              sealedLips.position.set(0, 2.66, 0.54);
              root.add(sealedLips);

              // 4. Eustachian Tubes, Eardrums, Eyeballs & Crimson Capillaries
              const ears = buildEarAssemblies(root);
              const eyes = buildEyeAssemblies(root);

              // 5. Shockwave Pressure Rings (travel up windpipe -> rebound -> surge)
              const waveMat = makeGlowMaterial(0xf59e0b, 1.5);
              const shockRings: THREE.Mesh[] = [];
              for (let i = 0; i < 4; i++) {
                const sr = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 10, 28), waveMat);
                sr.rotation.x = Math.PI / 2;
                root.add(sr);
                shockRings.push(sr);
              }

              // 6. Instanced 3D Airflow, Eustachian Surge, Eye RBCs & Throat Air-Leak Streams
              const windpipeCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0.65, 0.04),
                new THREE.Vector3(0, 1.25, 0.05),
                new THREE.Vector3(0, 1.95, 0.06),
                new THREE.Vector3(0, 2.68, 0.14),
                new THREE.Vector3(0, 2.82, 0.48),
              ]);
              const windpipeFlow = createCurveFlowParticles(windpipeCurve, 52, {
                color: 0x38bdf8,
                emissive: 0x0284c7,
                radius: 0.046,
                jitter: 0.08,
              });
              root.add(windpipeFlow.mesh);

              const eustachianFlows = ears.eustachianCurves.map((c) => {
                const f = createCurveFlowParticles(c, 22, {
                  color: 0xfbbf24,
                  emissive: 0xf59e0b,
                  radius: 0.036,
                  jitter: 0.025,
                });
                root.add(f.mesh);
                return f;
              });

              const eyeRbcFlows = eyes.capCurves.map((c) => {
                const f = createCurveFlowParticles(c, 18, {
                  color: 0xf43f5e,
                  emissive: 0xe11d48,
                  radius: 0.024,
                  discShape: true,
                  jitter: 0.015,
                });
                root.add(f.mesh);
                return f;
              });

              const leakCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.14, 2.28, 0.08),
                new THREE.Vector3(0.32, 2.34, 0.12),
                new THREE.Vector3(0.48, 2.42, 0.14),
              ]);
              const leakFlow = createCurveFlowParticles(leakCurve, 18, {
                color: 0x22d3ee,
                emissive: 0x38bdf8,
                radius: 0.032,
                jitter: 0.04,
              });
              root.add(leakFlow.mesh);

              // Color scratch helpers
              const cCyan = new THREE.Color(0x22d3ee);
              const cAmber = new THREE.Color(0xf59e0b);
              const cCrimson = new THREE.Color(0xe11d48);
              const cPink = new THREE.Color(0xf472b6);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  const loopBlend = li === 7 ? smoothstep(ramp(scT, 1.8, 2.0)) : 0;

                  // Heartbeat accelerates under 20x pressure spike
                  const heartRate = li === 4 || li === 5 ? 8.2 : li === 7 ? lerp(7.4, 5.4, loopBlend) : 5.6;
                  heart.pulse(t * heartRate, li === 4 || li === 5 ? 0.17 : 0.12);

                  // Lungs & Diaphragm slam upward on Line 1, build pressure on 4 & 7
                  const slam = li === 1 ? smoothstep(ramp(scT, 0.6, 0.9)) : 0;
                  const compress = li === 1 ? slam * 0.35 : li === 4 ? 0.25 : 0;
                  const lungDrive =
                    li === 0
                      ? 0.42 + 0.22 * Math.sin(t * 3.8)
                      : li === 1
                        ? lerp(0.75, 0.18, slam)
                        : li === 7
                          ? lerp(0.72, 0.42 + 0.22 * Math.sin(t * 3.8), loopBlend)
                          : 0.32 + 0.16 * Math.sin(t * 5.2);
                  lungs.inflate(lungDrive);
                  lungLobeMat.color.copy(cPink).lerp(cCrimson, li === 4 ? 0.55 : compress);

                  const diaphragmSlamY = li === 1 ? slam * 0.32 : li === 4 ? 0.16 : 0;
                  diaphragmMesh.position.y = 0.06 + diaphragmSlamY + Math.sin(t * 3.8) * 0.04;
                  diaphragmMesh.scale.set(1 - diaphragmSlamY * 0.2, 1 + diaphragmSlamY * 1.1, 1);

                  // Nose pinch clamp tightens on Line 0, 2, 4, 7
                  const pinchAmt = li === 0 ? 0.5 + 0.5 * Math.sin(t * 4) : li === 7 ? lerp(0.85, 0.5, loopBlend) : 0.92;
                  const pinchOffset = lerp(0.15, 0.072, pinchAmt);
                  pinchL.position.set(-pinchOffset, 2.82, 0.59);
                  pinchR.position.set(pinchOffset, 2.82, 0.59);
                  clampMat.color.copy(li === 2 || li === 4 ? cCrimson : cCyan);
                  clampMat.emissive.copy(li === 2 || li === 4 ? cCrimson : cCyan);

                  // Airway pressure color & windpipe particle speed
                  const highPress = li >= 1 && li <= 6 ? 1 : li === 7 ? lerp(0.85, 0.2, loopBlend) : 0.35;
                  windpipeFlow.mat.color.copy(cCyan).lerp(cAmber, highPress * 0.85);
                  windpipeFlow.mat.emissive.copy(cCyan).lerp(cCrimson, highPress * 0.7);
                  const flowSpeed = li === 1 ? 0.85 : li === 2 ? 0.65 : li === 4 ? 0.95 : 0.42;
                  windpipeFlow.update(t, flowSpeed, li === 2 && scT > 1.8, li === 4 ? 1.4 : 0.85);

                  // Shockwave rings traveling up trachea (Lines 0, 1, 2, 4)
                  for (let i = 0; i < shockRings.length; i++) {
                    const sr = shockRings[i];
                    const showWave = li === 0 || li === 1 || li === 2 || li === 4 || (li === 7 && loopBlend < 0.7);
                    sr.visible = showWave;
                    if (showWave) {
                      const phase = (t * (li === 1 || li === 4 ? 1.6 : 0.9) + i * 0.25) % 1;
                      const yPos = li === 2 ? lerp(2.8, 2.2, phase) : lerp(0.65, 2.82, phase);
                      sr.position.set(0, yPos, lerp(0.05, 0.24, (yPos - 0.65) / 2.2));
                      const s = 0.7 + 0.65 * Math.sin(phase * Math.PI);
                      sr.scale.setScalar(li === 4 ? s * 1.4 : s);
                    }
                  }
                  waveMat.color.copy(li === 4 ? cCrimson : cAmber);

                  // Eustachian surge & outward bulging eardrums (Lines 3, 4)
                  const earBulge =
                    li === 3
                      ? smoothstep(ramp(scT, 0.5, 1.4)) * (0.85 + 0.15 * Math.sin(t * 16))
                      : li === 4
                        ? 0.55
                        : 0.05;
                  for (const d of ears.drums) {
                    d.mesh.position.x = d.baseX + d.side * earBulge * 0.075;
                    d.mesh.scale.set(1 + earBulge * 2.1, 1 + earBulge * 0.25, 1 + earBulge * 0.25);
                    d.ring.scale.setScalar(1 + earBulge * 0.3);
                  }
                  ears.drumMat.emissiveIntensity = 0.3 + earBulge * 1.4;
                  for (const ef of eustachianFlows) {
                    ef.mesh.visible = li === 2 || li === 3 || li === 4;
                    if (ef.mesh.visible) ef.update(t, li === 3 ? 0.78 : 0.45, false, 1);
                  }

                  // Crimson eye capillaries spike (Line 5)
                  const eyeSpike = li === 5 ? smoothstep(ramp(scT, 0.3, 1.2)) : li === 4 ? 0.35 : 0.05;
                  eyes.capMat.emissiveIntensity = 0.4 + eyeSpike * 2.0;
                  for (const ef of eyeRbcFlows) {
                    ef.mesh.visible = li === 5 || li === 4;
                    if (ef.mesh.visible) ef.update(t, li === 5 ? 0.65 : 0.3, false, 1);
                  }

                  // Soft throat wall stretch & tear/air-leak threat (Line 6)
                  const stretch = li === 6 ? smoothstep(ramp(scT, 0.3, 1.2)) * (0.88 + 0.12 * Math.sin(t * 14)) : 0;
                  const wallRad = 1 + stretch * 0.55 + (li === 4 ? 0.28 : 0);
                  throatWall.scale.set(wallRad, 1, wallRad);
                  throatMat.emissiveIntensity = 0.28 + stretch * 1.1;
                  for (const tr of tearRings) {
                    tr.visible = li === 6;
                    tr.scale.setScalar(wallRad * 1.04);
                  }
                  leakFlow.mesh.visible = li === 6 && scT > 1.2;
                  if (leakFlow.mesh.visible) leakFlow.update(t, 0.6, false, 1);

                  // Dynamic lighting accent
                  lights.accent.color.setHex(
                    li === 1 || li === 3 ? 0xf59e0b : li === 4 || li === 5 || li === 6 ? 0xef4444 : 0x22d3ee
                  );
                  lights.accent.intensity = li === 4 || li === 5 ? 3.2 : 2.3;

                  // Continuous 3D Zack-D-style camera choreography (y=160..1180 safe framing + Frame-0 loop)
                  const camConfigs = [
                    { az: -0.3 + scT * 0.08, el: 0.12, dist: 10.6 - scT * 0.22, ty: 0.78 }, // 0: full head-neck-chest
                    { az: 0.28 - scT * 0.08, el: 0.06, dist: 6.4, ty: 0.92 },                // 1: diaphragm slam & windpipe blast
                    { az: -0.52 + scT * 0.12, el: 0.1, dist: 4.5, ty: 2.78 },                // 2: pinched nose & sealed lips rebound
                    { az: 0.76 - scT * 0.14, el: 0.14, dist: 4.1, ty: 2.94 },                // 3: Eustachian tubes & bulging eardrums
                    { az: -0.34 + scT * 0.14, el: 0.12, dist: 6.0, ty: 2.05 },               // 4: 20x airway pressure overload
                    { az: 0.22 - scT * 0.12, el: 0.08, dist: 3.6, ty: 3.06 },                // 5: crimson eye capillaries spike
                    { az: -0.4 + scT * 0.14, el: 0.06, dist: 4.3, ty: 2.32 },                // 6: soft throat wall stretch & leak
                    {
                      az: lerp(0.18, -0.3, loopBlend),
                      el: lerp(0.1, 0.12, loopBlend),
                      dist: lerp(7.0, 10.6, loopBlend),
                      ty: lerp(1.45, 0.78, loopBlend),
                    },                                                                       // 7: smooth Frame-0 loop!
                  ];
                  const cc = camConfigs[Math.min(li, camConfigs.length - 1)];
                  setCameraOrbit(camera, {
                    azimuth: cc.az,
                    elevation: cc.el,
                    distance: cc.dist,
                    targetY: cc.ty,
                    shakeAmp: li === 1 && slam > 0.3 ? 0.032 : li === 4 ? 0.028 : 0,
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
  id: "e119",
  component: EpisodeE119,
  flags: { neon: true },
};

export default def;
