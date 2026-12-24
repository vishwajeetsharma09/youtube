import React from "react";
import * as THREE from "three";
import { SceneShell } from "../lib/SceneShell.tsx";
import { ThreeStage, HudTag3D } from "../lib/ThreeStage.tsx";
import {
  BODY_LANDMARKS,
  loadAnatomySystem,
  pickAnatomyParts,
  measureAnatomyGroup,
  makeRealBoneMaterial,
  makeRealOrganMaterial,
  makeRealXRayMaterial,
  aimCameraAtAnatomy,
} from "../lib/AnatomyAtlas.ts";
import {
  clamp01,
  lerp,
  smoothstep,
  makeTissueMaterial,
  makeGlowMaterial,
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "100 dB SHOCKWAVES SLAM EARDRUM", color: "#fb7185" },
  { label: "3 TINY BONES HAMMER COCHLEA", color: "#f59e0b" },
  { label: "16,000 HAIR CELLS WHIP & SNAP", color: "#ef4444" },
  { label: "CRUSHED PATCH STARVES NERVE", color: "#94a3b8" },
  { label: "BRAIN HEARING CENTER FLARES RED", color: "#ef4444" },
  { label: "4,000 Hz GAP · PHANTOM RINGING", color: "#f43f5e" },
  { label: "SILENCE CONCERT OR FAKE NOISE?", color: "#38bdf8" },
];

function wrapInCenterPivot(obj: THREE.Object3D, fallback: THREE.Vector3) {
  const { center } = measureAnatomyGroup(obj);
  const c = center.lengthSq() > 0.01 ? center : fallback.clone();
  const pivot = new THREE.Group();
  pivot.position.copy(c);
  obj.position.sub(c);
  pivot.add(obj);
  return { pivot, center: c };
}

function setGroupPhongState(
  group: THREE.Object3D,
  opts: { color?: number; emissive?: number; emissiveIntensity?: number; opacity?: number }
) {
  group.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.MeshPhongMaterial;
    if (!mat) return;
    if (opts.color != null) mat.color.setHex(opts.color);
    if (opts.emissive != null) mat.emissive.setHex(opts.emissive);
    if (opts.emissiveIntensity != null) mat.emissiveIntensity = opts.emissiveIntensity;
    if (opts.opacity != null) {
      mat.opacity = opts.opacity;
      mat.transparent = opts.opacity < 1;
      mat.depthWrite = opts.opacity >= 1;
    }
  });
}

const EpisodeE136: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, sceneTime, sceneDuration, globalTime }) => {
        const hud = HUD_TAGS[Math.min(lineIndex, HUD_TAGS.length - 1)];

        return (
          <ThreeStage
            lineIndex={lineIndex}
            sceneTime={sceneTime}
            sceneDuration={sceneDuration}
            globalTime={globalTime}
            fov={34}
            bgTop="#040814"
            bgBottom="#13081a"
            setup={async (scene) => {
              const [skelSys, nervSys, viscSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("visceral"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull & Left Temporal Bone (skeletal.glb, lean selection for 60fps WebGL)
              const skullContext = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.r|Sphenoid bone|Zygomatic bone\.[lr]|Maxilla\.[lr]|Mandible)$/i,
                {
                  exclude: /tooth|molar|incisor|canine|premolar|cartilage/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.16),
                }
              );
              const leftTemporal = pickAnatomyParts(skelSys, /^Temporal bone\.l$/i, {
                material: makeRealXRayMaterial(0x94a3b8, 0.24),
              });
              const realOssicles = pickAnatomyParts(
                skelSys,
                /^(Malleus|Incus|Stapes)\.l$/i,
                { material: makeRealBoneMaterial(0.98) }
              );
              const realEarParts = pickAnatomyParts(
                viscSys,
                /^(Auricle|External acoustic meatus|Tympanic membrane|Cochlea)\.l$/i,
                { material: makeRealXRayMaterial(0x38bdf8, 0.22) }
              );
              root.add(skullContext, leftTemporal, realOssicles, realEarParts);

              // Measure left temporal bone to anchor the ear-to-brain cutaway in real meter scale
              const { center: temporalCenter } = measureAnatomyGroup(leftTemporal);
              const earAnchor =
                temporalCenter.lengthSq() > 0.01
                  ? temporalCenter.clone().add(new THREE.Vector3(0.008, -0.004, 0.004))
                  : new THREE.Vector3(0.068, 1.595, 0.005);

              // 2. Real Human Brain + Isolated Left Temporal Lobe (Hearing Center)
              const brainRest = pickAnatomyParts(
                nervSys,
                /^(Cerebrum|Frontal lobe|Parietal lobe|Occipital lobe|Cerebellum|Pons|Medulla oblongata|Temporal lobe\.r)/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges|dura|pia|arachnoid|falx|tentorium|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x6366f1, {
                    emissive: 0x312e81,
                    opacity: 0.34,
                    shininess: 68,
                  }),
                }
              );
              const leftTemporalLobe = pickAnatomyParts(
                nervSys,
                /^Temporal lobe\.l$/i,
                {
                  exclude: /artery|vein|nerve|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x818cf8, {
                    emissive: 0x3730a3,
                    opacity: 0.72,
                    shininess: 78,
                  }),
                }
              );
              const { pivot: hearingCortexPivot, center: cortexCenter } = wrapInCenterPivot(
                leftTemporalLobe,
                BODY_LANDMARKS.HEAD_BRAIN.clone().add(new THREE.Vector3(0.052, -0.01, 0.012))
              );
              const realAuditoryNerve = pickAnatomyParts(
                nervSys,
                /^Vestibulocochlear nerve\.l$/i,
                {
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0284c7,
                    opacity: 0.85,
                    shininess: 85,
                  }),
                }
              );
              root.add(brainRest, hearingCortexPivot, realAuditoryNerve);

              // 3. Micro-Cutaway Inner Ear Assembly anchored to earAnchor (real meters)
              const earCutaway = new THREE.Group();
              earCutaway.position.copy(earAnchor);
              root.add(earCutaway);

              // Translucent ear canal tube (lateral -> medial: +X -> -X)
              const canalCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.042, 0.0, 0.0),
                new THREE.Vector3(0.024, 0.001, 0.002),
                new THREE.Vector3(0.010, 0.001, 0.002),
              ]);
              const canalTube = new THREE.Mesh(
                new THREE.TubeGeometry(canalCurve, 18, 0.0065, 16, false),
                makeRealXRayMaterial(0x38bdf8, 0.24)
              );
              earCutaway.add(canalTube);

              // Eardrum (Tympanic Membrane)
              const eardrumPivot = new THREE.Group();
              eardrumPivot.position.set(0.009, 0.001, 0.002);
              const eardrumMat = makeTissueMaterial(0xfb7185, {
                emissive: 0xe11d48,
                emissiveIntensity: 0.45,
                opacity: 0.82,
              });
              const eardrumGeo = new THREE.CylinderGeometry(0.0078, 0.0078, 0.0012, 24);
              eardrumGeo.rotateZ(Math.PI / 2);
              const eardrumMesh = new THREE.Mesh(eardrumGeo, eardrumMat);
              eardrumMesh.rotation.y = 0.22;
              eardrumPivot.add(eardrumMesh);
              earCutaway.add(eardrumPivot);

              // Three Tiny Bones (Malleus, Incus, Stapes) lever chain
              const boneMat = makeRealBoneMaterial(0.98);
              const malleusPivot = new THREE.Group();
              malleusPivot.position.set(0.007, 0.003, 0.002);
              const malleusMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0012, 0.0009, 0.009, 10),
                boneMat
              );
              malleusMesh.position.set(-0.001, -0.0025, 0);
              malleusMesh.rotation.z = -0.35;
              malleusPivot.add(malleusMesh);

              const incusPivot = new THREE.Group();
              incusPivot.position.set(0.003, 0.0055, 0.001);
              const incusMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0013, 0.001, 0.0075, 10),
                boneMat
              );
              incusMesh.rotation.z = 1.1;
              incusPivot.add(incusMesh);

              const stapesPivot = new THREE.Group();
              stapesPivot.position.set(-0.002, 0.002, 0.001);
              const stapesMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0009, 0.0018, 0.0055, 10),
                boneMat
              );
              stapesMesh.rotation.z = Math.PI / 2;
              stapesPivot.add(stapesMesh);

              earCutaway.add(malleusPivot, incusPivot, stapesPivot);

              // Spiral Cochlea (2.25-turn 3D snail shell in medial temporal bone)
              const cochleaCenter = new THREE.Vector3(-0.015, 0.001, 0.003);
              const spiralPts: THREE.Vector3[] = [];
              const spiralTurns = 2.25;
              const spiralSteps = 72;
              for (let i = 0; i <= spiralSteps; i++) {
                const u = i / spiralSteps;
                const ang = u * Math.PI * 2 * spiralTurns;
                const r = lerp(0.0115, 0.0022, u);
                const x = cochleaCenter.x - u * 0.009;
                const y = cochleaCenter.y + Math.sin(ang) * r;
                const z = cochleaCenter.z + Math.cos(ang) * r;
                spiralPts.push(new THREE.Vector3(x, y, z));
              }
              const cochleaCurve = new THREE.CatmullRomCurve3(spiralPts);
              const cochleaMat = makeTissueMaterial(0x22d3ee, {
                emissive: 0x0891b2,
                emissiveIntensity: 0.55,
                opacity: 0.58,
              });
              const cochleaShell = new THREE.Mesh(
                new THREE.TubeGeometry(cochleaCurve, 72, 0.0026, 12, false),
                cochleaMat
              );
              earCutaway.add(cochleaShell);

              // 28 Stereocilia Hair Cells along the spiral cochlea (representing 16,000 sensors)
              const hairCells: Array<{
                pivot: THREE.Group;
                mat: THREE.MeshPhongMaterial;
                isGap: boolean;
                phase: number;
              }> = [];
              const hairCount = 28;
              for (let i = 0; i < hairCount; i++) {
                const u = 0.08 + (i / (hairCount - 1)) * 0.84;
                const pt = cochleaCurve.getPointAt(u);
                const isGap = i >= 10 && i <= 17; // 4,000 Hz mid-turn patch
                const hMat = makeGlowMaterial(isGap ? 0x22d3ee : 0x34d399, 1.1);
                const piv = new THREE.Group();
                piv.position.copy(pt);
                const stalk = new THREE.Mesh(
                  new THREE.CylinderGeometry(0.00035, 0.0005, 0.0032, 8),
                  hMat
                );
                stalk.position.y = 0.0016;
                piv.add(stalk);
                earCutaway.add(piv);
                hairCells.push({ pivot: piv, mat: hMat, isGap, phase: i * 0.55 });
              }

              // Crushed 4,000 Hz dark indicator ring on the cochlea
              const gapMarker = new THREE.Mesh(
                new THREE.TorusGeometry(0.0042, 0.0008, 10, 24),
                makeGlowMaterial(0xef4444, 1.5)
              );
              gapMarker.position.copy(cochleaCurve.getPointAt(0.48));
              gapMarker.rotation.y = Math.PI / 2;
              gapMarker.visible = false;
              earCutaway.add(gapMarker);

              // 4. Sound Shockwave Rings racing into the ear canal (Lines 0, 1, 6)
              const shockRings = Array.from({ length: 4 }, (_, i) => {
                const mat = makeGlowMaterial(0xfb7185, 1.4);
                mat.transparent = true;
                mat.opacity = 0.85;
                const mesh = new THREE.Mesh(
                  new THREE.TorusGeometry(0.009, 0.0011, 10, 28),
                  mat
                );
                mesh.rotation.y = Math.PI / 2;
                earCutaway.add(mesh);
                return { mesh, mat, offset: i / 4 };
              });

              // 5. Sound Wave Fluid Particles inside the spiral cochlea
              const cochleaWorldPts = spiralPts.map((p) => p.clone().add(earAnchor));
              const cochleaWorldCurve = new THREE.CatmullRomCurve3(cochleaWorldPts);
              const fluidWaveFlow = createCurveFlowParticles(cochleaWorldCurve, 44, {
                color: 0x38bdf8,
                emissive: 0x0ea5e9,
                radius: 0.0011,
                jitter: 0.0009,
              });
              root.add(fluidWaveFlow.mesh);

              // 6. Auditory Nerve Pathway + Neural Sparks (Cochlea -> Hearing Cortex)
              const nerveStart = earAnchor.clone().add(cochleaCenter).add(new THREE.Vector3(-0.008, 0, 0));
              const nerveCurve = new THREE.CatmullRomCurve3([
                nerveStart,
                nerveStart.clone().lerp(cortexCenter, 0.35).add(new THREE.Vector3(-0.006, -0.004, 0.004)),
                nerveStart.clone().lerp(cortexCenter, 0.72).add(new THREE.Vector3(-0.002, 0.004, 0.004)),
                cortexCenter.clone(),
              ]);
              const nerveTube = new THREE.Mesh(
                new THREE.TubeGeometry(nerveCurve, 28, 0.0016, 10, false),
                makeRealOrganMaterial(0x38bdf8, { emissive: 0x0284c7, opacity: 0.55 })
              );
              root.add(nerveTube);

              const nerveSparks = createCurveFlowParticles(nerveCurve, 36, {
                color: 0xfacc15,
                emissive: 0xf59e0b,
                radius: 0.0015,
                jitter: 0.0012,
              });
              root.add(nerveSparks.mesh);

              // 7. Phantom Tone Rings radiating from the Brain's Hearing Center (Lines 4-5)
              const phantomRings = Array.from({ length: 3 }, (_, i) => {
                const mat = makeGlowMaterial(0xef4444, 1.5);
                mat.transparent = true;
                mat.opacity = 0;
                const mesh = new THREE.Mesh(
                  new THREE.TorusGeometry(0.022, 0.0016, 10, 32),
                  mat
                );
                mesh.position.copy(cortexCenter).add(new THREE.Vector3(0.012, 0, 0));
                mesh.rotation.y = Math.PI / 2;
                root.add(mesh);
                return { mesh, mat, offset: i / 3 };
              });

              const cochleaWorldTarget = earAnchor.clone().add(cochleaCenter);
              const earCanalTarget = earAnchor.clone().add(new THREE.Vector3(0.012, 0.001, 0.002));
              const nerveMidTarget = nerveCurve.getPointAt(0.45);
              const brainOverviewTarget = BODY_LANDMARKS.HEAD_BRAIN.clone().add(
                new THREE.Vector3(0.025, -0.01, 0.008)
              );

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Shockwave intensity & eardrum slam
                  const isShock = li === 0 || li === 1 || li === 6;
                  const shockSpeed = li === 0 ? 1.55 : li === 1 ? 1.85 : 1.35;
                  for (const sr of shockRings) {
                    sr.mesh.visible = isShock;
                    if (!isShock) continue;
                    const u = (sr.offset + t * shockSpeed) % 1;
                    sr.mesh.position.set(lerp(0.055, 0.009, u), 0.001, 0.002);
                    const s = lerp(1.5, 0.72, u);
                    sr.mesh.scale.setScalar(s);
                    sr.mat.opacity = Math.sin(u * Math.PI) * 0.88;
                  }

                  // Eardrum vibration
                  const drumVib =
                    li === 0
                      ? Math.sin(t * 38) * 0.24
                      : li === 1
                        ? Math.sin(t * 46) * 0.28
                        : li === 6
                          ? Math.sin(t * 34) * 0.18
                          : Math.sin(t * 14) * 0.04;
                  eardrumPivot.scale.set(1 + Math.abs(drumVib), 1, 1);
                  eardrumPivot.position.x = 0.009 - Math.max(0, drumVib) * 0.008;

                  // Ossicle hammering (Malleus -> Incus -> Stapes)
                  const hammerAmp = li === 1 ? 0.36 : li === 0 ? 0.22 : li === 6 ? 0.2 : 0.05;
                  const hammerWave = Math.sin(t * (li === 1 ? 42 : 26));
                  malleusPivot.rotation.z = hammerWave * hammerAmp;
                  incusPivot.rotation.z = -hammerWave * hammerAmp * 0.85;
                  stapesPivot.position.x = -0.002 - hammerWave * hammerAmp * 0.004;

                  // Cochlea fluid wave flow
                  const waveSpeed = li === 1 || li === 2 ? 0.55 : li === 0 || li === 6 ? 0.36 : 0.08;
                  fluidWaveFlow.update(t, waveSpeed, false, li === 2 ? 1.5 : 0.9);

                  // Hair cell whipping & snapping dark in the 4,000 Hz patch
                  const whipAmt = li === 2 ? smoothstep(ramp(scT, 0.1, 0.6)) : 0;
                  const snapAmt =
                    li === 2
                      ? smoothstep(ramp(scT, 2.4, 1.1))
                      : li >= 3 && li <= 5
                        ? 1
                        : li === 6
                          ? lerp(1, 0, smoothstep(ramp(scT, 0.2, 1.8)))
                          : 0;

                  gapMarker.visible = snapAmt > 0.15;
                  gapMarker.scale.setScalar(1 + 0.15 * Math.sin(t * 12));

                  for (const hc of hairCells) {
                    if (hc.isGap) {
                      const whip =
                        li === 2
                          ? Math.sin(t * 36 + hc.phase) * whipAmt * (1 - snapAmt * 0.85) * 0.95
                          : Math.sin(t * 10 + hc.phase) * (1 - snapAmt) * 0.22;
                      hc.pivot.rotation.z = whip + snapAmt * 1.38;
                      hc.pivot.scale.y = lerp(1, 0.42, snapAmt);
                      const col = snapAmt > 0.35 ? 0x1e293b : 0x22d3ee;
                      hc.mat.color.setHex(col);
                      hc.mat.emissive.setHex(snapAmt > 0.35 ? 0x0f172a : 0x06b6d4);
                      hc.mat.emissiveIntensity = lerp(1.15, 0.12, snapAmt);
                    } else {
                      const sway = Math.sin(t * (li === 2 ? 24 : 12) + hc.phase) * (li === 2 ? 0.45 : 0.16);
                      hc.pivot.rotation.z = sway;
                      hc.pivot.scale.y = 1;
                      hc.mat.color.setHex(0x34d399);
                      hc.mat.emissive.setHex(0x10b981);
                      hc.mat.emissiveIntensity = 1.05;
                    }
                  }

                  // Auditory nerve sparks: normal -> starved -> phantom red feedback
                  if (li <= 1) {
                    nerveSparks.mat.color.setHex(0xfacc15);
                    nerveSparks.mat.emissive.setHex(0xf59e0b);
                    nerveSparks.mesh.visible = true;
                    nerveSparks.update(t, 0.48, false, 1);
                  } else if (li === 2 || li === 3) {
                    const starve = li === 3 ? smoothstep(ramp(scT, 0.2, 1.0)) : 0.35;
                    nerveSparks.mat.color.setHex(starve > 0.6 ? 0x475569 : 0xfacc15);
                    nerveSparks.mat.emissive.setHex(starve > 0.6 ? 0x1e293b : 0xca8a04);
                    nerveSparks.mesh.visible = starve < 0.92;
                    nerveSparks.update(t, lerp(0.32, 0.03, starve), false, 0.6);
                  } else if (li === 4 || li === 5) {
                    nerveSparks.mat.color.setHex(0xef4444);
                    nerveSparks.mat.emissive.setHex(0xdc2626);
                    nerveSparks.mesh.visible = true;
                    nerveSparks.update(t, 0.42, true, 1.3);
                  } else {
                    const u = smoothstep(ramp(scT, 0.2, 1.8));
                    nerveSparks.mat.color.setHex(u > 0.5 ? 0xfacc15 : 0xef4444);
                    nerveSparks.mat.emissive.setHex(u > 0.5 ? 0xf59e0b : 0xdc2626);
                    nerveSparks.mesh.visible = true;
                    nerveSparks.update(t, 0.42, u < 0.5, 1);
                  }

                  // Brain's Hearing Center (Temporal lobe.l) flares bright red on Lines 4-5
                  const flareAmt =
                    li === 4
                      ? smoothstep(ramp(scT, 0.15, 0.8))
                      : li === 5
                        ? 1
                        : li === 6
                          ? lerp(1, 0, smoothstep(ramp(scT, 0, 1.6)))
                          : 0;
                  const pulse = flareAmt * (0.5 + 0.5 * Math.sin(t * (li === 5 ? 16 : 10)));
                  hearingCortexPivot.scale.setScalar(1 + pulse * 0.055);
                  setGroupPhongState(leftTemporalLobe, {
                    color: flareAmt > 0.2 ? 0xef4444 : 0x818cf8,
                    emissive: flareAmt > 0.2 ? 0xdc2626 : 0x3730a3,
                    emissiveIntensity: lerp(0.24, 1.15 + pulse * 0.55, flareAmt),
                    opacity: lerp(0.72, 0.94, flareAmt),
                  });

                  // Phantom tone rings radiating from the hearing center
                  for (const pr of phantomRings) {
                    pr.mesh.visible = flareAmt > 0.15;
                    if (!pr.mesh.visible) continue;
                    const u = (pr.offset + t * (li === 5 ? 1.2 : 0.85)) % 1;
                    pr.mesh.scale.setScalar(lerp(0.6, 2.3, u));
                    pr.mat.opacity = Math.sin(u * Math.PI) * 0.82 * flareAmt;
                    pr.mat.color.setHex(li === 5 ? 0xf43f5e : 0xef4444);
                    pr.mat.emissive.setHex(li === 5 ? 0xe11d48 : 0xdc2626);
                  }

                  lights.accent.color.setHex(flareAmt > 0.3 ? 0xef4444 : 0x22d3ee);
                  lights.accent.intensity = flareAmt > 0.3 ? 2.8 : 1.9;

                  // Smooth camera choreography in real meter scale (loops seamlessly back to Frame 0 on Line 6)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, earCanalTarget, {
                      azimuth: 1.25 + scT * 0.04,
                      elevation: 0.12,
                      distance: 0.32,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(earCanalTarget, cochleaWorldTarget, u),
                      {
                        azimuth: lerp(1.45, 1.12, scT / 5.8),
                        elevation: 0.14,
                        distance: lerp(0.32, 0.21, u),
                      }
                    );
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, cochleaWorldTarget, {
                      azimuth: 1.15 + scT * 0.08,
                      elevation: 0.22,
                      distance: 0.17,
                      shakeAmp: whipAmt * (1 - snapAmt * 0.7) * 0.0012,
                      t,
                    });
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(cochleaWorldTarget, nerveMidTarget, u),
                      {
                        azimuth: lerp(1.55, 1.05, u),
                        elevation: lerp(0.22, 0.14, u),
                        distance: lerp(0.17, 0.26, u),
                      }
                    );
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(nerveMidTarget, brainOverviewTarget, u),
                      {
                        azimuth: lerp(1.05, 0.85, u) + scT * 0.05,
                        elevation: 0.15,
                        distance: lerp(0.26, 0.42, u),
                      }
                    );
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, cortexCenter, {
                      azimuth: 1.12 + Math.sin(scT * 1.6) * 0.16,
                      elevation: 0.14,
                      distance: 0.28,
                      shakeAmp: 0.0015,
                      t,
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(cortexCenter, earCanalTarget, u),
                      {
                        azimuth: lerp(1.12, 1.25, u),
                        elevation: lerp(0.14, 0.12, u),
                        distance: lerp(0.28, 0.32, u),
                      }
                    );
                  }
                },
              };
            }}
            overlay={<HudTag3D x={540} y={135} label={hud.label} color={hud.color} />}
          />
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e136",
  component: EpisodeE136,
  flags: { progress: true, chapters: true },
};

export default def;
