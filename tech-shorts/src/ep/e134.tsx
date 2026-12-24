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
  makeGlowMaterial,
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "PINCHED NERVE · ELECTRIC NEEDLES", color: "#22d3ee" },
  { label: "HUMERUS CRUSHES NERVE · STALL", color: "#ef4444" },
  { label: "PRESSURE LIFTS · SPARKS BLAST", color: "#facc15" },
  { label: "STARVED FIBERS LOSE -70 mV", color: "#f59e0b" },
  { label: "70 M/S TOUCH OUTRUNS PAIN", color: "#22d3ee" },
  { label: "CHAOTIC STATIC HITS BRAIN", color: "#a855f7" },
  { label: "SHEATH TEARS · WRIST DROPS LIMP", color: "#ef4444" },
  { label: "SHAKE IT OR LET IT REBOOT?", color: "#38bdf8" },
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

const EpisodeE134: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#12081c"
            setup={async (scene) => {
              const [skelSys, muscSys, cardioSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skeleton: Left Arm + Light Upper-Torso Context
              const humerusOnly = pickAnatomyParts(skelSys, /^Humerus\.l$/i, {
                material: makeRealBoneMaterial(0.96),
              });
              const armBones = pickAnatomyParts(
                skelSys,
                /^(Radius|Ulna|Scapula|Clavicle)\.l$/i,
                { material: makeRealBoneMaterial(0.94) }
              );
              const handBones = pickAnatomyParts(
                skelSys,
                /^(Scaphoid|Lunate|Triquetrum|Capitate|Hamate|First metacarpal bone|Second metacarpal bone|Third metacarpal bone|Fourth metacarpal bone|Fifth metacarpal bone)\.l$/i,
                { material: makeRealBoneMaterial(0.95) }
              );
              const contextBones = pickAnatomyParts(
                skelSys,
                /^(Sternum|Frontal bone|Parietal bone\.[lr]|Mandible|First rib\.[lr]|Third rib\.[lr]|Fifth rib\.[lr]|Seventh rib\.[lr]|Thoracic vertebra|Cervical vertebra)$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.2),
                }
              );

              const { center: humerusCenter } = measureAnatomyGroup(humerusOnly);
              const humC =
                humerusCenter.lengthSq() > 0.01
                  ? humerusCenter
                  : new THREE.Vector3(0.21, 1.24, -0.02);

              const { box: handBox, center: handCenter } = measureAnatomyGroup(handBones);
              const wristJoint =
                handCenter.lengthSq() > 0.01
                  ? new THREE.Vector3(handCenter.x, handBox.max.y, handCenter.z)
                  : new THREE.Vector3(0.27, 0.85, 0.01);
              const wristPivot = new THREE.Group();
              wristPivot.position.copy(wristJoint);
              handBones.position.sub(wristJoint);
              wristPivot.add(handBones);

              root.add(humerusOnly, armBones, wristPivot, contextBones);

              // 2. Real Translucent Left Arm Muscles (X-ray cutaway so nerve & artery read clearly)
              const armMuscles = pickAnatomyParts(
                muscSys,
                /^(Deltoid muscle|Biceps brachii|Triceps brachii|Brachialis|Brachioradialis)\.l$/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.16) }
              );
              root.add(armMuscles);

              // 3. Real Heart + Left Arm Arteries (Subclavian -> Brachial -> Radial/Ulnar)
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|coronary|aortic|pulmonary trunk/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, shininess: 72 }),
                }
              );
              const { pivot: heartPivot, center: heartCenter } = wrapInCenterPivot(
                realHeart,
                BODY_LANDMARKS.CHEST_HEART
              );
              const armArteries = pickAnatomyParts(
                cardioSys,
                /^(Aorta|Subclavian artery\.l|Axillary artery\.l|Brachial artery\.l|Radial artery\.l|Ulnar artery\.l)$/i,
                {
                  material: makeRealOrganMaterial(0xdc2626, {
                    emissive: 0x7f1d1d,
                    opacity: 0.62,
                    shininess: 78,
                  }),
                }
              );
              root.add(heartPivot, armArteries);

              // 4. Real Nervous System: Radial Nerve, Brachial Plexus, Spinal Cord & Brain
              const radialNerve = pickAnatomyParts(
                nervSys,
                /^(Radial nerve\.l|Brachial plexus\.l|Posterior cord of brachial plexus\.l)$/i,
                {
                  exclude: /branch|twig|rootlet|cutaneous/i,
                  material: makeRealOrganMaterial(0xfacc15, {
                    emissive: 0xca8a04,
                    opacity: 0.94,
                    shininess: 88,
                  }),
                }
              );
              const otherNerves = pickAnatomyParts(
                nervSys,
                /^(Median nerve\.l|Ulnar nerve\.l|Spinal cord)$/i,
                {
                  exclude: /branch|twig|rootlet|cutaneous/i,
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0284c7,
                    opacity: 0.56,
                    shininess: 82,
                  }),
                }
              );
              const realBrain = pickAnatomyParts(
                nervSys,
                /^(Cerebrum|Frontal lobe|Parietal lobe|Temporal lobe|Occipital lobe|Cerebellum)/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges|dura|pia|arachnoid|falx|tentorium|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0xf472b6, {
                    emissive: 0x9d174d,
                    opacity: 0.42,
                    shininess: 68,
                  }),
                }
              );
              const { pivot: brainPivot, center: brainCenter } = wrapInCenterPivot(
                realBrain,
                BODY_LANDMARKS.HEAD_BRAIN
              );
              root.add(radialNerve, otherNerves, brainPivot);

              // 5. Micro-Physics Overlays anchored in real meter coordinates
              const pinchPoint = humC.clone().add(new THREE.Vector3(0.012, -0.025, -0.012));
              const shoulderPoint = new THREE.Vector3(0.16, 1.43, -0.02);
              const elbowPoint = new THREE.Vector3(0.23, 1.08, -0.015);
              const fingertipPoint = wristJoint.clone().add(new THREE.Vector3(0.02, -0.12, 0.015));

              // Compression clamp rings squeezing the radial nerve against the humerus
              const clampGroup = new THREE.Group();
              clampGroup.position.copy(pinchPoint);
              const clampMat = makeGlowMaterial(0xef4444, 1.45);
              const clampRingOuter = new THREE.Mesh(
                new THREE.TorusGeometry(0.036, 0.0042, 12, 32),
                clampMat
              );
              clampRingOuter.rotation.x = Math.PI / 2;
              const clampRingInner = new THREE.Mesh(
                new THREE.TorusGeometry(0.022, 0.0032, 10, 28),
                makeGlowMaterial(0xf59e0b, 1.35)
              );
              clampRingInner.rotation.x = Math.PI / 2;
              clampGroup.add(clampRingOuter, clampRingInner);
              root.add(clampGroup);

              // Myelin sheath glowing segments along the radial nerve (Lines 3, 4, 6)
              const sheathSegments: Array<{ mesh: THREE.Mesh; mat: THREE.MeshPhongMaterial; basePos: THREE.Vector3 }> = [];
              const sheathCurve = new THREE.CatmullRomCurve3([
                shoulderPoint,
                pinchPoint.clone().add(new THREE.Vector3(0, 0.04, 0)),
                pinchPoint,
                pinchPoint.clone().add(new THREE.Vector3(0.005, -0.05, 0.005)),
                elbowPoint,
              ]);
              for (let i = 0; i < 6; i++) {
                const u = 0.22 + i * 0.11;
                const pt = sheathCurve.getPointAt(u);
                const tan = sheathCurve.getTangentAt(u);
                const mat = makeGlowMaterial(0x38bdf8, 1.15);
                mat.transparent = true;
                mat.opacity = 0.72;
                const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.026, 14, 1, true), mat);
                seg.position.copy(pt);
                seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
                root.add(seg);
                sheathSegments.push({ mesh: seg, mat, basePos: pt.clone() });
              }

              // Arterial Blood Flow (Heart -> Subclavian -> Brachial -> Radial artery to hand)
              const armBloodCurve = new THREE.CatmullRomCurve3([
                heartCenter.clone(),
                new THREE.Vector3(0.07, 1.42, 0.01),
                shoulderPoint,
                pinchPoint,
                elbowPoint,
                wristJoint,
                fingertipPoint,
              ]);
              const rbcFlow = createCurveFlowParticles(armBloodCurve, 75, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0042,
                discShape: true,
                jitter: 0.006,
              });
              root.add(rbcFlow.mesh);

              // Downward Touch / Electric Needle Sparks (Spine/Plexus -> Humerus -> Fingertips)
              const touchNerveCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.01, 1.46, -0.03),
                shoulderPoint,
                pinchPoint,
                elbowPoint,
                wristJoint,
                fingertipPoint,
              ]);
              const touchSparks = createCurveFlowParticles(touchNerveCurve, 65, {
                color: 0x22d3ee,
                emissive: 0x06b6d4,
                radius: 0.0048,
                jitter: 0.005,
              });
              root.add(touchSparks.mesh);

              // Slower Pain Fiber Sparks (red-amber) racing inside the same nerve
              const painSparks = createCurveFlowParticles(touchNerveCurve, 36, {
                color: 0xf97316,
                emissive: 0xea580c,
                radius: 0.0042,
                jitter: 0.007,
              });
              root.add(painSparks.mesh);

              // Upward Chaotic Static (Arm -> Brachial Plexus -> Spinal Cord -> Brain)
              const brainStaticCurve = new THREE.CatmullRomCurve3([
                pinchPoint,
                shoulderPoint,
                new THREE.Vector3(0.02, 1.44, -0.035),
                new THREE.Vector3(0.0, 1.54, -0.02),
                brainCenter.clone(),
              ]);
              const brainStaticFlow = createCurveFlowParticles(brainStaticCurve, 55, {
                color: 0xa855f7,
                emissive: 0x9333ea,
                radius: 0.0052,
                jitter: 0.009,
              });
              root.add(brainStaticFlow.mesh);

              // Camera focus targets
              const hookTarget = pinchPoint.clone().add(new THREE.Vector3(-0.04, 0.02, 0.01));
              const forearmTarget = elbowPoint.clone().lerp(wristJoint, 0.52);
              const wristDropTarget = elbowPoint.clone().lerp(wristJoint, 0.68);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat rhythm
                  const hr = li === 2 ? 7.8 : li === 5 ? 6.6 : 5.2;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.11 * (lub + dub));

                  // Compression pinch state
                  const crushAmt =
                    li === 0
                      ? 0.45 + 0.35 * Math.sin(t * 4.5)
                      : li === 1
                        ? smoothstep(ramp(scT, 0.1, 1.1))
                        : li === 2
                          ? lerp(1, 0, smoothstep(ramp(scT, 0.05, 0.7)))
                          : li === 6
                            ? 0.85
                            : li === 7
                              ? lerp(0.85, 0.45, smoothstep(ramp(scT, 0.5, 2.0)))
                              : 0.1;

                  clampGroup.visible = crushAmt > 0.08;
                  const clampScale = lerp(1.38, 0.62, crushAmt);
                  clampGroup.scale.setScalar(clampScale);
                  clampRingOuter.rotation.z = t * (1.2 + crushAmt * 2.5);
                  clampRingInner.rotation.z = -t * (1.8 + crushAmt * 2.0);

                  // Radial nerve color & glow state
                  const nerveColor =
                    li === 1 || li === 6
                      ? 0xef4444
                      : li === 3
                        ? 0xf59e0b
                        : li === 5
                          ? 0xa855f7
                          : 0xfacc15;
                  const nerveEmissive =
                    li === 1 || li === 6
                      ? 0x991b1b
                      : li === 3
                        ? 0xb45309
                        : li === 5
                          ? 0x7e22ce
                          : 0xca8a04;
                  setGroupPhongState(radialNerve, {
                    color: nerveColor,
                    emissive: nerveEmissive,
                    emissiveIntensity: li === 1 ? 0.32 : li === 2 || li === 4 ? 0.92 : 0.65,
                  });

                  // Myelin sheath segments: voltage drop on Line 3, fast conduction on Line 4, tear on Line 6
                  const tearAmt =
                    li === 6
                      ? smoothstep(ramp(scT, 0.25, 1.4))
                      : li === 7
                        ? lerp(1, 0, smoothstep(ramp(scT, 0.2, 1.6)))
                        : 0;
                  for (let i = 0; i < sheathSegments.length; i++) {
                    const seg = sheathSegments[i];
                    const isMid = i === 2 || i === 3;
                    const dir = i % 2 === 0 ? 1 : -1;
                    seg.mesh.position.copy(seg.basePos);
                    if (isMid && tearAmt > 0.02) {
                      seg.mesh.position.x += dir * tearAmt * 0.014;
                      seg.mesh.position.z -= tearAmt * 0.008;
                      seg.mesh.rotation.z = dir * tearAmt * 0.45;
                    } else {
                      seg.mesh.rotation.z = 0;
                    }
                    const sheathCol =
                      isMid && tearAmt > 0.25
                        ? 0xef4444
                        : li === 3
                          ? 0xf59e0b
                          : li === 4
                            ? 0x22d3ee
                            : 0x38bdf8;
                    seg.mat.color.setHex(sheathCol);
                    seg.mat.emissive.setHex(sheathCol);
                    seg.mat.opacity = li === 3 ? 0.35 + 0.25 * Math.sin(t * 9 + i) : 0.72;
                  }

                  // Blood flow speed (stalled on Line 1, rushing in on Line 2)
                  const bloodSpeed =
                    li === 1
                      ? 0.03
                      : li === 2
                        ? 0.56
                        : li === 3
                          ? 0.14
                          : li === 6
                            ? 0.18
                            : 0.34;
                  rbcFlow.update(t, bloodSpeed, false, 1);

                  // Touch & Pain spark speeds
                  const touchSpeed =
                    li === 0
                      ? 0.48
                      : li === 1
                        ? 0.02
                        : li === 2
                          ? 0.72
                          : li === 3
                            ? 0.08
                            : li === 4
                              ? 0.78
                              : li === 5
                                ? 0.44
                                : li === 6
                                  ? 0.05
                                  : lerp(0.1, 0.48, smoothstep(ramp(scT, 0.4, 1.8)));
                  const painSpeed =
                    li === 4
                      ? 0.16
                      : li === 1
                        ? 0.02
                        : li === 5
                          ? 0.38
                          : li === 6
                            ? 0.22
                            : 0.12;
                  touchSparks.update(t, touchSpeed, false, li === 2 || li === 5 ? 1.5 : 1);
                  painSparks.mesh.visible = li === 0 || li >= 3;
                  painSparks.update(t, painSpeed, false, li === 5 ? 1.6 : 0.9);

                  // Upward chaotic static to brain on Line 5 (and subtle residual on Line 0/7)
                  const staticActive = li === 5;
                  brainStaticFlow.mesh.visible = staticActive;
                  if (staticActive) {
                    brainStaticFlow.update(t, 0.68, false, 1.45);
                  }
                  const brainGlow = li === 5 ? 0.65 + 0.35 * Math.sin(t * 14) : 0.22;
                  setGroupPhongState(realBrain, {
                    color: li === 5 ? 0xc084fc : 0xf472b6,
                    emissive: li === 5 ? 0x9333ea : 0x9d174d,
                    emissiveIntensity: brainGlow,
                  });
                  brainPivot.scale.setScalar(li === 5 ? 1 + 0.03 * Math.sin(t * 12) : 1);

                  // Saturday night palsy wrist drop on Line 6, smoothly recovering on Line 7
                  wristPivot.rotation.set(0, 0, tearAmt * 0.62);

                  // Dynamic medical accent lighting
                  lights.accent.color.setHex(
                    li === 1 || li === 6
                      ? 0xef4444
                      : li === 2
                        ? 0xfacc15
                        : li === 3
                          ? 0xf59e0b
                          : li === 5
                            ? 0xa855f7
                            : 0x22d3ee
                  );
                  lights.accent.intensity = li === 2 || li === 4 || li === 5 ? 2.7 : 2.0;

                  // Smooth camera choreography in real meter scale (loops back to Frame 1 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, hookTarget, {
                      azimuth: -0.35 + scT * 0.08,
                      elevation: 0.1,
                      distance: 0.62,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(hookTarget, pinchPoint, u),
                      {
                        azimuth: lerp(0.08, 0.36, scT / 4.3),
                        elevation: 0.08,
                        distance: lerp(0.62, 0.38, u),
                      }
                    );
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(pinchPoint, forearmTarget, u),
                      {
                        azimuth: lerp(0.36, -0.18, u),
                        elevation: 0.1,
                        distance: lerp(0.38, 0.58, u),
                      }
                    );
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(forearmTarget, pinchPoint, u),
                      {
                        azimuth: lerp(-0.18, 0.42, scT / 5.8),
                        elevation: 0.09,
                        distance: lerp(0.58, 0.36, u),
                      }
                    );
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, pinchPoint, {
                      azimuth: 0.42 + Math.sin(scT * 1.4) * 0.24,
                      elevation: 0.06,
                      distance: 0.34,
                    });
                  } else if (li === 5) {
                    const u = smoothstep(ramp(scT, 0, 1.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(pinchPoint, brainCenter, u),
                      {
                        azimuth: lerp(0.35, -0.25, u),
                        elevation: lerp(0.06, 0.12, u),
                        distance: lerp(0.36, 0.72, u),
                      }
                    );
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(brainCenter, wristDropTarget, u),
                      {
                        azimuth: lerp(-0.25, 0.28, u),
                        elevation: 0.1,
                        distance: lerp(0.72, 0.64, u),
                        shakeAmp: tearAmt * 0.003,
                        t,
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.6));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(wristDropTarget, hookTarget, u),
                      {
                        azimuth: lerp(0.28, -0.35, u),
                        elevation: 0.1,
                        distance: lerp(0.64, 0.62, u),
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
  id: "e134",
  component: EpisodeE134,
  flags: { progress: true, chapters: true },
};

export default def;
