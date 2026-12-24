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
  makeRealMuscleMaterial,
  makeRealOrganMaterial,
  makeRealXRayMaterial,
  aimCameraAtAnatomy,
} from "../lib/AnatomyAtlas.ts";
import {
  clamp01,
  lerp,
  smoothstep,
  makeGlowMaterial,
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "LIMP MUSCLES · SUDDEN LEG JERK", color: "#ef4444" },
  { label: "BRAINSTEM DIMS · HEART SLOWS", color: "#38bdf8" },
  { label: "DIAPHRAGM SINKS · LEGS SLACKEN", color: "#22d3ee" },
  { label: "BALANCE SENSORS: FREE-FALL ALERT", color: "#f59e0b" },
  { label: "ANCIENT BRAIN: FALLING ALARM", color: "#f97316" },
  { label: "100 M/S RED PULSE DOWN SPINE", color: "#ef4444" },
  { label: "70% JOLT · MUSCLE TWITCH", color: "#fb7185" },
  { label: "KEEP FALL ALARM OR SILENCE IT?", color: "#38bdf8" },
];

function wrapInPivot(obj: THREE.Object3D, pivotPoint: THREE.Vector3) {
  const pivot = new THREE.Group();
  pivot.position.copy(pivotPoint);
  obj.position.sub(pivotPoint);
  pivot.add(obj);
  return pivot;
}

function wrapInCenterPivot(obj: THREE.Object3D, fallback: THREE.Vector3) {
  const { center } = measureAnatomyGroup(obj);
  const c = center.lengthSq() > 0.01 ? center : fallback.clone();
  return { pivot: wrapInPivot(obj, c), center: c };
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

const EpisodeE127: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgTop="#040714"
            bgBottom="#12091c"
            setup={async (scene) => {
              const [skelSys, muscSys, viscSys, cardioSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skeleton: X-ray Skull + Ribcage, Solid Spine & Pelvis
              const skullXRay = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Zygomatic bone\.[lr]|Mandible)$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.2) }
              );
              const spineAndPelvis = pickAnatomyParts(
                skelSys,
                /^(Atlas|Axis|Cervical vertebra.*|Thoracic vertebra.*|Lumbar vertebra.*|Sacrum)$|^Hip bone\.[lr]$/i,
                { material: makeRealBoneMaterial(0.86) }
              );
              const ribCage = pickAnatomyParts(
                skelSys,
                /^(First|Third|Fifth|Seventh|Ninth) rib\.[lr]$|^Sternum$|^Clavicle\.[lr]$/i,
                { material: makeRealXRayMaterial(0xe2e8f0, 0.19) }
              );
              root.add(skullXRay, spineAndPelvis, ribCage);

              // 2. Real Cerebral Cortex, Brainstem & Spinal Cord (nervous.glb)
              const realCortex = pickAnatomyParts(
                nervSys,
                /gyrus|gyri|lobe|cerebr|corpus callosum|insula|cuneus|precuneus|operculum/i,
                {
                  exclude:
                    /artery|vein|sinus|ganglion|plexus|nerve|root|ramus|rami|ventricle|choroid|dura|pia|arachnoid|falx|tentorium|tract|pons|medulla|midbrain|brainstem|cerebell/i,
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0369a1,
                    opacity: 0.42,
                    shininess: 56,
                  }),
                }
              );
              const { pivot: cortexPivot, center: brainCenter } = wrapInCenterPivot(
                realCortex,
                BODY_LANDMARKS.HEAD_BRAIN
              );
              root.add(cortexPivot);

              const realBrainstem = pickAnatomyParts(
                nervSys,
                /pons|medulla oblongata|midbrain|brainstem|cerebell/i,
                {
                  exclude: /artery|vein|sinus|nerve|ventricle|peduncle|tract/i,
                  material: makeRealOrganMaterial(0xf59e0b, {
                    emissive: 0xb45309,
                    shininess: 68,
                  }),
                }
              );
              const { pivot: brainstemPivot, center: brainstemCenter } = wrapInCenterPivot(
                realBrainstem,
                new THREE.Vector3(0, 1.54, -0.01)
              );
              root.add(brainstemPivot);

              const spinalCord = pickAnatomyParts(nervSys, /spinal cord|medulla spinalis/i, {
                material: makeRealOrganMaterial(0xf97316, {
                  emissive: 0xc2410c,
                  opacity: 0.9,
                }),
              });
              root.add(spinalCord);

              // 3. Real Heart, Lungs & Diaphragm (centered pivots)
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|coronary|aortic|pulmonary trunk/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x881337,
                    shininess: 72,
                  }),
                }
              );
              const { pivot: heartPivot } = wrapInCenterPivot(
                realHeart,
                BODY_LANDMARKS.CHEST_HEART
              );
              root.add(heartPivot);

              const realLungs = pickAnatomyParts(viscSys, /lung|lobe of.*lung/i, {
                exclude: /bronch|artery|vein|lymph|nerve/i,
                material: makeRealOrganMaterial(0xfb7185, {
                  emissive: 0x9f1239,
                  opacity: 0.34,
                  shininess: 44,
                }),
              });
              const { pivot: lungsPivot } = wrapInCenterPivot(
                realLungs,
                BODY_LANDMARKS.LUNGS_CENTER
              );
              root.add(lungsPivot);

              const realDiaphragm = pickAnatomyParts(muscSys, /diaphragm/i, {
                exclude: /pelvic|urogenital|sella/i,
                material: makeRealMuscleMaterial(0xe11d48, 0.9),
              });
              const { pivot: diaphragmPivot, center: diaphragmCenter } = wrapInCenterPivot(
                realDiaphragm,
                new THREE.Vector3(0, 1.15, 0)
              );
              root.add(diaphragmPivot);

              // 4. Real Legs (Bones + Lean Key Muscles + Sciatic/Tibial Nerves) pivoted at hip joints
              const buildLegGroup = (side: "l" | "r", hipPivotPt: THREE.Vector3) => {
                const suffix = side === "l" ? /\.l$/i : /\.r$/i;
                const legBones = pickAnatomyParts(
                  skelSys,
                  new RegExp(`^(Femur|Patella|Tibia|Fibula)\\.${side}$`, "i"),
                  { material: makeRealBoneMaterial(0.92) }
                );
                const legMuscles = pickAnatomyParts(
                  muscSys,
                  new RegExp(
                    `^(Rectus femoris|Vastus lateralis|Biceps femoris|Lateral head of gastrocnemius|Medial head of gastrocnemius|Tibialis anterior muscle)\\.${side}$`,
                    "i"
                  ),
                  { material: makeRealMuscleMaterial(0xbe123c, 0.48) }
                );
                const legNerves = pickAnatomyParts(
                  nervSys,
                  /(sciatic nerve|femoral nerve|tibial nerve|common fibular nerve)/i,
                  {
                    exclude: /cutaneous|communicans/i,
                    material: makeRealOrganMaterial(0xfbbf24, {
                      emissive: 0xd97706,
                      opacity: 0.85,
                    }),
                  }
                );
                // Filter nerve meshes by side X coordinate (left > 0 in Z-Anatomy, right < 0)
                for (let i = legNerves.children.length - 1; i >= 0; i--) {
                  const child = legNerves.children[i] as THREE.Mesh;
                  const box = new THREE.Box3().setFromObject(child);
                  const cx = (box.min.x + box.max.x) * 0.5;
                  if ((side === "l" && cx < 0) || (side === "r" && cx > 0)) {
                    legNerves.remove(child);
                  }
                  if (suffix.test(child.name)) continue;
                }
                const group = new THREE.Group();
                group.add(legBones, legMuscles, legNerves);
                return {
                  pivot: wrapInPivot(group, hipPivotPt),
                  muscles: legMuscles,
                  nerves: legNerves,
                };
              };

              const leftLeg = buildLegGroup("l", new THREE.Vector3(0.09, 0.86, 0.0));
              const rightLeg = buildLegGroup("r", new THREE.Vector3(-0.09, 0.86, 0.0));
              root.add(leftLeg.pivot, rightLeg.pivot);

              // 5. Micro-Physics: Spinal Nerve Impulse Stream + Leg Nerve Spark + Balance Rings
              const spinePath = new THREE.CatmullRomCurve3([
                new THREE.Vector3(brainstemCenter.x, brainstemCenter.y, brainstemCenter.z),
                new THREE.Vector3(0, 1.44, -0.025),
                new THREE.Vector3(0, 1.25, -0.035),
                new THREE.Vector3(0, 1.02, -0.03),
                new THREE.Vector3(0.04, 0.84, -0.02),
                new THREE.Vector3(0.085, 0.52, -0.03),
                new THREE.Vector3(0.085, 0.22, -0.04),
              ]);
              const spineFlow = createCurveFlowParticles(spinePath, 96, {
                color: 0xef4444,
                emissive: 0xdc2626,
                radius: 0.0055,
                jitter: 0.006,
              });
              root.add(spineFlow.mesh);

              // Glowing balance sensor rings around brainstem (tilt/flash on free-fall misread)
              const balanceGroup = new THREE.Group();
              balanceGroup.position.copy(brainstemCenter);
              const balanceMat1 = makeGlowMaterial(0xf59e0b, 1.4);
              const balanceMat2 = makeGlowMaterial(0x22d3ee, 1.2);
              const ringA = new THREE.Mesh(
                new THREE.TorusGeometry(0.068, 0.0032, 10, 32),
                balanceMat1
              );
              ringA.rotation.x = Math.PI / 2;
              const ringB = new THREE.Mesh(
                new THREE.TorusGeometry(0.082, 0.0026, 10, 32),
                balanceMat2
              );
              ringB.rotation.y = Math.PI / 2;
              balanceGroup.add(ringA, ringB);
              root.add(balanceGroup);

              // Red 100 m/s pulse ring traveling down the spine on Line 5
              const pulseRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.034, 0.0042, 10, 26),
                makeGlowMaterial(0xef4444, 1.8)
              );
              pulseRing.rotation.x = Math.PI / 2;
              pulseRing.visible = false;
              root.add(pulseRing);

              const fullBodyTarget = new THREE.Vector3(0, 0.92, 0);
              const torsoLegTarget = new THREE.Vector3(0, 0.72, 0);
              const legFocusTarget = new THREE.Vector3(0.02, 0.54, 0);
              const spineMidTarget = new THREE.Vector3(0, 1.18, -0.02);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat & Breathing (slow on Lines 1-2, spike on Line 0 & 5-6)
                  const slowPhase = li === 1 || li === 2;
                  const hr = slowPhase ? 3.2 : li >= 4 && li <= 6 ? 6.8 : 5.2;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + (slowPhase ? 0.05 : 0.1) * (lub + dub));

                  const breathRate = slowPhase ? 1.3 : 2.3;
                  const breath = 0.5 + 0.5 * Math.sin(t * breathRate);
                  lungsPivot.scale.set(
                    0.96 + breath * 0.06,
                    0.97 + breath * 0.04,
                    0.96 + breath * 0.06
                  );

                  // Diaphragm sinks on Line 2
                  const sinkAmt =
                    li === 2
                      ? smoothstep(ramp(scT, 0.2, 1.4))
                      : li === 3
                        ? lerp(1, 0, ramp(scT, 0, 0.8))
                        : 0;
                  diaphragmPivot.position.y =
                    diaphragmCenter.y - breath * 0.014 - sinkAmt * 0.028;

                  // Brainstem & Cortex state
                  const dimAmt = li === 1 ? smoothstep(ramp(scT, 0.15, 1.2)) : li === 2 ? 0.7 : 0;
                  const alarmAmt =
                    li === 3
                      ? smoothstep(ramp(scT, 0.2, 0.9)) * 0.65
                      : li === 4 || li === 5
                        ? 1
                        : li === 6
                          ? 0.85
                          : li === 7
                            ? lerp(0.85, 0.2, ramp(scT, 0, 2.2))
                            : 0.25;

                  const stemCol =
                    dimAmt > 0.3
                      ? 0x3b82f6
                      : alarmAmt > 0.6
                        ? 0xef4444
                        : li === 3
                          ? 0xf59e0b
                          : 0xf97316;
                  setGroupPhongState(realBrainstem, {
                    color: stemCol,
                    emissive: stemCol,
                    emissiveIntensity: dimAmt > 0.3 ? 0.14 : 0.25 + alarmAmt * 0.45,
                  });
                  brainstemPivot.scale.setScalar(
                    1 + alarmAmt * 0.06 * Math.max(0, Math.sin(t * 9))
                  );

                  setGroupPhongState(realCortex, {
                    color: dimAmt > 0.3 ? 0x1e3a8a : 0x38bdf8,
                    emissive: dimAmt > 0.3 ? 0x1e293b : 0x0284c7,
                    emissiveIntensity: dimAmt > 0.3 ? 0.08 : 0.22,
                    opacity: dimAmt > 0.3 ? 0.28 : 0.4,
                  });

                  // Balance sensor rings (Line 3-4 free-fall tilt)
                  balanceGroup.visible = li === 3 || li === 4;
                  if (balanceGroup.visible) {
                    const tilt = Math.sin(t * 4.5) * 0.42;
                    balanceGroup.rotation.set(tilt, t * 1.8, tilt * 0.7);
                    const pulseCol = li === 4 ? 0xef4444 : 0xf59e0b;
                    balanceMat1.color.setHex(pulseCol);
                    balanceMat1.emissive.setHex(pulseCol);
                  }

                  // Leg muscle slackening (Line 2) vs sudden hypnic jerk (Line 0 hook & Line 6 jolt)
                  const slackAmt =
                    li === 2 ? smoothstep(ramp(scT, 0.2, 1.5)) : li === 3 ? 0.7 : 0;
                  const legOpacity = lerp(0.52, 0.22, slackAmt);
                  setGroupPhongState(leftLeg.muscles, {
                    color: li === 6 ? 0xf43f5e : 0xbe123c,
                    emissiveIntensity: li === 6 ? 0.55 : 0.2,
                    opacity: legOpacity,
                  });
                  setGroupPhongState(rightLeg.muscles, {
                    color: li === 6 ? 0xf43f5e : 0xbe123c,
                    emissiveIntensity: li === 6 ? 0.55 : 0.2,
                    opacity: legOpacity,
                  });

                  // Kinetic hypnic jerk on Frame 1 (0-2s hook) & Line 6 (70% jolt)
                  let jerkAngle = 0;
                  if (li === 0) {
                    // Immediate kinetic twitch in 0-2s hook!
                    const kick = Math.exp(-Math.pow((scT - 0.85) / 0.28, 2)) +
                      0.65 * Math.exp(-Math.pow((scT - 2.35) / 0.24, 2));
                    jerkAngle = -0.22 * kick;
                  } else if (li === 6) {
                    const jolt =
                      Math.exp(-Math.pow((scT - 0.65) / 0.26, 2)) +
                      0.7 * Math.exp(-Math.pow((scT - 1.85) / 0.24, 2));
                    jerkAngle = -0.28 * jolt;
                  } else if (li === 7) {
                    jerkAngle = lerp(-0.04, 0, ramp(scT, 0, 1.0));
                  }
                  leftLeg.pivot.rotation.x = jerkAngle;
                  rightLeg.pivot.rotation.x = jerkAngle * 0.78;
                  leftLeg.pivot.rotation.z = jerkAngle * 0.18;
                  rightLeg.pivot.rotation.z = -jerkAngle * 0.15;

                  // 100 m/s Red Nerve Pulse down spinal cord
                  const pulseSpeed =
                    li === 5 ? 0.72 : li === 0 ? 0.42 : li === 6 ? 0.55 : li === 1 ? 0.09 : 0.22;
                  const nerveColor =
                    li === 1 || li === 2 ? 0x38bdf8 : li === 3 || li === 4 ? 0xf59e0b : 0xef4444;
                  spineFlow.mat.color.setHex(nerveColor);
                  spineFlow.mat.emissive.setHex(nerveColor);
                  spineFlow.update(t, pulseSpeed, false, li === 5 ? 1.35 : 1.0);

                  pulseRing.visible = li === 5;
                  if (pulseRing.visible) {
                    const u = (scT * 0.65) % 1;
                    const pt = spinePath.getPointAt(u);
                    pulseRing.position.copy(pt);
                  }

                  lights.accent.color.setHex(
                    li === 1 || li === 2 ? 0x38bdf8 : li === 3 || li === 4 ? 0xf59e0b : 0xef4444
                  );
                  lights.accent.intensity = li === 5 || li === 6 ? 2.8 : 1.9;

                  // Smooth Camera Choreography (loops seamlessly back to Frame 0 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, fullBodyTarget, {
                      azimuth: -0.38 + scT * 0.1,
                      elevation: 0.1,
                      distance: 2.65,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.3));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(fullBodyTarget, brainstemCenter, u),
                      {
                        azimuth: lerp(0.08, 0.45, scT / 4.3),
                        elevation: 0.12,
                        distance: lerp(2.65, 0.58, u),
                      }
                    );
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.5));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(diaphragmCenter, torsoLegTarget, u),
                      {
                        azimuth: lerp(0.42, -0.22, u),
                        elevation: 0.09,
                        distance: lerp(1.05, 1.55, u),
                      }
                    );
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(torsoLegTarget, brainstemCenter, u),
                      {
                        azimuth: -0.22 + scT * 0.16,
                        elevation: 0.14,
                        distance: lerp(1.55, 0.5, u),
                      }
                    );
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: 0.58 + scT * 0.14,
                      elevation: 0.12,
                      distance: 0.62,
                    });
                  } else if (li === 5) {
                    const u = clamp01(scT / Math.max(0.5, sceneDuration));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(brainstemCenter, spineMidTarget, u),
                      {
                        azimuth: lerp(0.9, 0.32, u),
                        elevation: 0.08,
                        distance: lerp(0.58, 0.88, u),
                      }
                    );
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 0.8));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(spineMidTarget, legFocusTarget, u),
                      {
                        azimuth: lerp(0.32, -0.28, u),
                        elevation: 0.08,
                        distance: lerp(0.88, 1.48, u),
                        shakeAmp: scT > 0.45 && scT < 2.2 ? 0.005 : 0,
                        t,
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(legFocusTarget, fullBodyTarget, u),
                      {
                        azimuth: lerp(-0.28, -0.38, u),
                        elevation: 0.1,
                        distance: lerp(1.48, 2.65, u),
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
  id: "e127",
  component: EpisodeE127,
  flags: { neon: true },
};

export default def;
