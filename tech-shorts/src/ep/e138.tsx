import React from "react";
import * as THREE from "three";
import { SceneShell } from "../lib/SceneShell.tsx";
import { ThreeStage, HudTag3D } from "../lib/ThreeStage.tsx";
import {
  BODY_LANDMARKS,
  loadAnatomySystem,
  pickAnatomyParts,
  measureAnatomyGroup,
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
  { label: "SLEEP SHRINKS BRAIN CELLS", color: "#38bdf8" },
  { label: "CSF SWEEPS TOXIC PROTEINS", color: "#22d3ee" },
  { label: "20% ENERGY · CONSTANT WASTE", color: "#f59e0b" },
  { label: "ZERO LYMPH PIPES IN BRAIN", color: "#fb7185" },
  { label: "CHANNELS WIDEN BY 60%", color: "#34d399" },
  { label: "AWAKE: SWOLLEN CELLS CLAMP", color: "#ef4444" },
  { label: "CLUMPS DIM FIRING SYNAPSES", color: "#a855f7" },
  { label: "FLUSH TONIGHT OR MARINATE?", color: "#38bdf8" },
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

const EpisodeE138: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#0d1024"
            setup={async (scene) => {
              const [skelSys, nervSys, cardioSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("cardiovascular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull & Upper Neck/Chest Context (lean selection for 60fps WebGL)
              const skullContext = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Sphenoid bone|Zygomatic bone\.[lr]|Maxilla\.[lr]|Mandible)$/i,
                {
                  exclude: /tooth|molar|incisor|canine|premolar|cartilage/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.16),
                }
              );
              const neckChestContext = pickAnatomyParts(
                skelSys,
                /^(Cervical vertebra|Clavicle\.[lr]|First rib\.[lr]|Manubrium|Sternum)$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0x94a3b8, 0.14),
                }
              );
              root.add(skullContext, neckChestContext);

              // 2. Real Human Brain (Left & Right Hemispheres + Brainstem/Cerebellum in centered pivots)
              const brainLeft = pickAnatomyParts(
                nervSys,
                /^(Frontal lobe|Parietal lobe|Occipital lobe|Temporal lobe)\.l$/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges|dura|pia|arachnoid|falx|tentorium|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x6366f1, {
                    emissive: 0x312e81,
                    opacity: 0.42,
                    shininess: 72,
                  }),
                }
              );
              const brainRight = pickAnatomyParts(
                nervSys,
                /^(Frontal lobe|Parietal lobe|Occipital lobe|Temporal lobe)\.r$/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges|dura|pia|arachnoid|falx|tentorium|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x6366f1, {
                    emissive: 0x312e81,
                    opacity: 0.42,
                    shininess: 72,
                  }),
                }
              );
              const brainCore = pickAnatomyParts(
                nervSys,
                /^(Cerebrum|Cerebellum|Pons|Medulla oblongata)$/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges|dura|pia|arachnoid|falx|tentorium|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x4f46e5, {
                    emissive: 0x1e1b4b,
                    opacity: 0.34,
                    shininess: 65,
                  }),
                }
              );

              const { pivot: leftBrainPivot, center: leftCenter } = wrapInCenterPivot(
                brainLeft,
                BODY_LANDMARKS.HEAD_BRAIN.clone().add(new THREE.Vector3(0.032, 0.01, 0))
              );
              const { pivot: rightBrainPivot, center: rightCenter } = wrapInCenterPivot(
                brainRight,
                BODY_LANDMARKS.HEAD_BRAIN.clone().add(new THREE.Vector3(-0.032, 0.01, 0))
              );
              const { pivot: coreBrainPivot, center: coreCenter } = wrapInCenterPivot(
                brainCore,
                BODY_LANDMARKS.HEAD_BRAIN.clone()
              );
              root.add(leftBrainPivot, rightBrainPivot, coreBrainPivot);

              const brainAnchor = coreCenter.clone().add(new THREE.Vector3(0, 0.018, 0.012));

              // 3. Real Cerebral & Neck Vessels + Heart Context
              const cerebralVessels = pickAnatomyParts(
                cardioSys,
                /(sagittal sinus|transverse sinus|cerebral.*(vein|artery)|jugular|carotid)/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0x2563eb, {
                    emissive: 0x1e3a8a,
                    opacity: 0.58,
                    shininess: 82,
                  }),
                }
              );
              const heartContext = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|aortic|pulmonary trunk/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x881337,
                    opacity: 0.45,
                    shininess: 70,
                  }),
                }
              );
              root.add(cerebralVessels, heartContext);

              // 4. Micro-Cutaway Glymphatic Channel inside the Brain (real meter scale)
              const cutaway = new THREE.Group();
              cutaway.position.copy(brainAnchor);
              root.add(cutaway);

              // Glowing perivascular drainage vein at the top/back of the channel
              const drainCurveLocal = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.032, -0.008, 0.005),
                new THREE.Vector3(-0.008, 0.002, 0.006),
                new THREE.Vector3(0.016, 0.008, 0.004),
                new THREE.Vector3(0.036, -0.012, -0.004),
              ]);
              const drainVeinTube = new THREE.Mesh(
                new THREE.TubeGeometry(drainCurveLocal, 28, 0.0055, 14, false),
                makeRealXRayMaterial(0x38bdf8, 0.34)
              );
              cutaway.add(drainVeinTube);

              // Two opposing rows of 6 astrocyte/brain cell pods flanking the fluid channel
              const cellPods: Array<{
                mesh: THREE.Mesh;
                mat: THREE.MeshPhongMaterial;
                baseX: number;
                baseY: number;
                side: number;
                phase: number;
              }> = [];
              const cellGeo = new THREE.SphereGeometry(0.0072, 16, 14);
              for (let i = 0; i < 6; i++) {
                const u = i / 5;
                const x = lerp(-0.028, 0.022, u);
                const archY = Math.sin(u * Math.PI) * 0.006;
                for (const side of [-1, 1]) {
                  const mat = makeTissueMaterial(0x818cf8, {
                    emissive: 0x3730a3,
                    emissiveIntensity: 0.35,
                    opacity: 0.88,
                  });
                  const mesh = new THREE.Mesh(cellGeo, mat);
                  const baseY = archY + side * 0.0115;
                  mesh.position.set(x, baseY, 0.005);
                  cutaway.add(mesh);
                  cellPods.push({ mesh, mat, baseX: x, baseY, side, phase: i * 0.7 + side });
                }
              }

              // Pressure / Gate Clamp Ring (highlights zero lymph pipes or clamped awake state)
              const clampRingMat = makeGlowMaterial(0xef4444, 1.4);
              const clampRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.036, 0.0022, 10, 32),
                clampRingMat
              );
              clampRing.rotation.y = 0.25;
              clampRing.visible = false;
              cutaway.add(clampRing);

              // 5. Cerebrospinal Fluid (CSF) Surging Particles (world space along cutaway channel)
              const csfWorldPts = [
                new THREE.Vector3(-0.036, -0.01, 0.005),
                new THREE.Vector3(-0.014, 0.0, 0.006),
                new THREE.Vector3(0.01, 0.006, 0.005),
                new THREE.Vector3(0.034, -0.01, -0.003),
              ].map((p) => p.add(brainAnchor));
              const csfCurve = new THREE.CatmullRomCurve3(csfWorldPts);
              const csfFlow = createCurveFlowParticles(csfCurve, 72, {
                color: 0x22d3ee,
                emissive: 0x06b6d4,
                radius: 0.0022,
                jitter: 0.0042,
              });
              root.add(csfFlow.mesh);

              // 6. Dark Toxic Protein Clumps (swept out during sleep, piling up when awake)
              const wasteFlow = createCurveFlowParticles(csfCurve, 42, {
                color: 0x1e1b2e,
                emissive: 0x7f1d1d,
                radius: 0.0034,
                jitter: 0.0055,
              });
              root.add(wasteFlow.mesh);

              // 7. Firing Synaptic Sparks across the Cortex
              const synapseCurve = new THREE.CatmullRomCurve3([
                leftCenter.clone().add(new THREE.Vector3(-0.015, 0.025, 0.02)),
                brainAnchor.clone().add(new THREE.Vector3(0.0, 0.022, 0.018)),
                rightCenter.clone().add(new THREE.Vector3(0.015, 0.018, 0.015)),
                brainAnchor.clone().add(new THREE.Vector3(0.018, -0.008, 0.022)),
              ]);
              const synapseSparks = createCurveFlowParticles(synapseCurve, 44, {
                color: 0xfacc15,
                emissive: 0xf59e0b,
                radius: 0.002,
                jitter: 0.008,
              });
              root.add(synapseSparks.mesh);

              const neckOverviewTarget = BODY_LANDMARKS.THROAT_AIRWAY.clone().add(
                new THREE.Vector3(0, 0.04, 0.01)
              );

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Compute sleep-shrink vs awake-swell state (starts shrinking on Frame 1 & loops back on Line 7)
                  let shrinkAmt = 0;
                  let swellAmt = 0;
                  if (li === 0) {
                    shrinkAmt = 0.45 + 0.45 * smoothstep(ramp(scT, 0.1, 2.2));
                  } else if (li === 1) {
                    shrinkAmt = 0.92;
                  } else if (li === 2) {
                    shrinkAmt = lerp(0.85, 0.25, smoothstep(ramp(scT, 0.2, 1.5)));
                  } else if (li === 3) {
                    shrinkAmt = 0.2;
                  } else if (li === 4) {
                    shrinkAmt = lerp(0.25, 1.0, smoothstep(ramp(scT, 0.1, 1.0)));
                  } else if (li === 5) {
                    const clampU = smoothstep(ramp(scT, 0.15, 1.0));
                    shrinkAmt = lerp(1.0, 0.0, clampU);
                    swellAmt = clampU;
                  } else if (li === 6) {
                    swellAmt = 1.0;
                  } else {
                    const loopU = smoothstep(ramp(scT, 2.0, 2.2));
                    swellAmt = lerp(1.0, 0.0, loopU);
                    shrinkAmt = lerp(0.0, 0.45, loopU);
                  }

                  // Animate real brain hemispheres contracting/expanding around their Box3 centers
                  const brainScale = 1 - shrinkAmt * 0.065 + swellAmt * 0.035;
                  leftBrainPivot.scale.setScalar(brainScale);
                  rightBrainPivot.scale.setScalar(brainScale);
                  coreBrainPivot.scale.setScalar(1 - shrinkAmt * 0.04 + swellAmt * 0.02);

                  // Brain tissue color & glow: cool indigo-cyan during flush, warm gold on 20% energy, congested red-purple when toxic
                  const energyGlow = li === 2 ? 0.55 + 0.25 * Math.sin(t * 8) : 0.22;
                  const brainColor =
                    swellAmt > 0.4
                      ? 0x7e22ce
                      : li === 2
                        ? 0x818cf8
                        : shrinkAmt > 0.5
                          ? 0x38bdf8
                          : 0x6366f1;
                  const brainEmissive =
                    swellAmt > 0.4 ? 0x991b1b : li === 2 ? 0xd97706 : 0x312e81;
                  setGroupPhongState(brainLeft, {
                    color: brainColor,
                    emissive: brainEmissive,
                    emissiveIntensity: energyGlow + swellAmt * 0.28,
                  });
                  setGroupPhongState(brainRight, {
                    color: brainColor,
                    emissive: brainEmissive,
                    emissiveIntensity: energyGlow + swellAmt * 0.28,
                  });

                  // Animate micro-cutaway astrocyte/brain cell pods (shrink opens 60% channel; swell clamps it shut)
                  for (const pod of cellPods) {
                    const pulse = Math.sin(t * 3.5 + pod.phase) * 0.04;
                    const rScale = lerp(1.0, 0.58, shrinkAmt) + swellAmt * 0.36 + pulse;
                    pod.mesh.scale.setScalar(rScale);
                    const gapOffset = shrinkAmt * 0.0055 - swellAmt * 0.0042;
                    pod.mesh.position.set(
                      pod.baseX,
                      pod.baseY + pod.side * gapOffset,
                      0.005
                    );
                    pod.mat.color.setHex(
                      swellAmt > 0.4 ? 0xf43f5e : shrinkAmt > 0.5 ? 0x60a5fa : 0x818cf8
                    );
                    pod.mat.emissive.setHex(
                      swellAmt > 0.4 ? 0xbe123c : shrinkAmt > 0.5 ? 0x1d4ed8 : 0x3730a3
                    );
                    pod.mat.emissiveIntensity = 0.3 + swellAmt * 0.45;
                  }

                  // CSF surge speed & particle spread (fast & wide on Lines 0, 1, 4; stalled on Lines 5-6)
                  const csfSpeed =
                    li === 0
                      ? 0.48
                      : li === 1
                        ? 0.62
                        : li === 4
                          ? 0.78
                          : li === 5
                            ? lerp(0.4, 0.02, swellAmt)
                            : li === 6
                              ? 0.015
                              : li === 7
                                ? lerp(0.02, 0.48, smoothstep(ramp(scT, 2.0, 2.2)))
                                : 0.14;
                  const csfSpread = 0.55 + shrinkAmt * 0.85 - swellAmt * 0.4;
                  csfFlow.update(t, csfSpeed, false, Math.max(0.25, csfSpread));
                  csfFlow.mesh.visible = swellAmt < 0.92 || li === 7;

                  // Toxic protein clumps: swept rapidly on Lines 1 & 4; slow/piling up on Lines 2, 5, 6, 7
                  const wasteSpeed =
                    li === 1 || li === 4 ? 0.55 : li === 5 || li === 6 ? 0.03 : 0.12;
                  const wasteScale = li >= 5 ? 1.35 : li === 2 ? 0.95 : 0.8;
                  wasteFlow.mesh.visible = li >= 1;
                  wasteFlow.update(t, wasteSpeed, false, wasteScale);

                  // Firing synapses: bright gold on Lines 0-4, dim & sputtering on Lines 5-6, reigniting on Line 7 loop
                  const synapseDim =
                    li === 6
                      ? smoothstep(ramp(scT, 0.1, 1.2))
                      : li === 7
                        ? lerp(1.0, 0.0, smoothstep(ramp(scT, 2.0, 2.2)))
                        : li === 5
                          ? 0.35 * swellAmt
                          : 0;
                  synapseSparks.mat.color.setHex(synapseDim > 0.5 ? 0x64748b : 0xfacc15);
                  synapseSparks.mat.emissive.setHex(synapseDim > 0.5 ? 0x334155 : 0xf59e0b);
                  synapseSparks.mat.emissiveIntensity = lerp(1.35, 0.15, synapseDim);
                  synapseSparks.update(
                    t,
                    lerp(li === 2 ? 0.65 : 0.42, 0.04, synapseDim),
                    false,
                    1.0
                  );

                  // Warning / clamp ring on Line 3 (zero lymph pipes) and Lines 5-6 (clamped gates)
                  clampRing.visible = li === 3 || li === 5 || li === 6;
                  if (clampRing.visible) {
                    clampRing.scale.setScalar(1 + 0.12 * Math.sin(t * 10));
                    const rCol = li === 3 ? 0xfb7185 : 0xef4444;
                    clampRingMat.color.setHex(rCol);
                    clampRingMat.emissive.setHex(rCol);
                  }

                  lights.accent.color.setHex(
                    swellAmt > 0.4 ? 0xef4444 : li === 2 ? 0xf59e0b : 0x22d3ee
                  );
                  lights.accent.intensity = li === 4 || swellAmt > 0.4 ? 2.8 : 2.0;

                  // Smooth camera choreography in real meter scale (loops seamlessly back to Frame 0 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, brainAnchor, {
                      azimuth: 0.55 + scT * 0.06,
                      elevation: 0.16,
                      distance: 0.36,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(camera, brainAnchor, {
                      azimuth: lerp(0.84, 0.38, scT / 6.1),
                      elevation: lerp(0.16, 0.12, u),
                      distance: lerp(0.36, 0.28, u),
                    });
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(camera, coreCenter, {
                      azimuth: lerp(0.38, -0.35, scT / 4.8),
                      elevation: 0.18,
                      distance: lerp(0.28, 0.42, u),
                    });
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(coreCenter, neckOverviewTarget, u),
                      {
                        azimuth: lerp(-0.35, 0.28, scT / 4.7),
                        elevation: 0.14,
                        distance: lerp(0.42, 0.78, u),
                      }
                    );
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(neckOverviewTarget, brainAnchor, u),
                      {
                        azimuth: lerp(0.28, 0.62, u) + scT * 0.05,
                        elevation: 0.15,
                        distance: lerp(0.78, 0.24, u),
                      }
                    );
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, brainAnchor, {
                      azimuth: 0.78 - scT * 0.08,
                      elevation: 0.14,
                      distance: 0.22,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, brainAnchor, {
                      azimuth: 0.44 + scT * 0.09,
                      elevation: 0.18,
                      distance: 0.26,
                      shakeAmp: 0.0014,
                      t,
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.6));
                    aimCameraAtAnatomy(camera, brainAnchor, {
                      azimuth: lerp(0.78, 0.55, u),
                      elevation: lerp(0.18, 0.16, u),
                      distance: lerp(0.26, 0.36, u),
                    });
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
  id: "e138",
  component: EpisodeE138,
  flags: { progress: true, chapters: true },
};

export default def;
