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
  { label: "EYE FLICK -> VISION MUTED", color: "#22d3ee" },
  { label: "UNMASKED MOTION: CORTEX BLUR", color: "#f43f5e" },
  { label: "NEURAL GATE SHUTS: 50 MS", color: "#ef4444" },
  { label: "3 RAPID JUMPS / SECOND", color: "#f59e0b" },
  { label: "BLINDED TO STOP NAUSEA", color: "#a855f7" },
  { label: "SHARP FRAME STAMPED BACK", color: "#34d399" },
  { label: "40 MIN ERASED EVERY DAY", color: "#fb7185" },
  { label: "KEEP BLACKOUT OR SEE SMEAR?", color: "#38bdf8" },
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

/** Smooth 3-Hz saccadic eye-jump envelope: sharp lateral flick + brief hold + blackout pulse. */
function getSaccadeState(t: number, freqHz = 1.6) {
  const phase = (t * freqHz) % 1;
  // Rapid flick between phase 0.15..0.32, hold new gaze, then flick back
  const flickA = smoothstep(clamp01((phase - 0.15) / 0.14));
  const flickB = smoothstep(clamp01((phase - 0.65) / 0.14));
  const yaw = lerp(-0.28, 0.28, flickA) * (1 - flickB) + lerp(0.28, -0.28, flickB) * flickB;
  const inJumpA = clamp01(1 - Math.abs(phase - 0.22) / 0.09);
  const inJumpB = clamp01(1 - Math.abs(phase - 0.72) / 0.09);
  const blackout = Math.max(inJumpA, inJumpB);
  return { yaw, blackout };
}

const EpisodeE140: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
              const [skelSys, nervSys, viscSys, muscSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("muscular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull, Orbits & Upper Neck Context (lean selection for 60fps WebGL)
              const skullContext = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Sphenoid bone|Zygomatic bone\.[lr]|Maxilla\.[lr]|Mandible|Nasal bone\.[lr])$/i,
                {
                  exclude: /tooth|molar|incisor|canine|premolar|cartilage/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.16),
                }
              );
              const orbitRim = pickAnatomyParts(
                skelSys,
                /^(Ethmoid bone|Lacrimal bone\.[lr]|Palatine bone\.[lr])$/i,
                { material: makeRealBoneMaterial(0.32) }
              );
              const neckContext = pickAnatomyParts(
                skelSys,
                /^(Cervical vertebra|Clavicle\.[lr]|First rib\.[lr]|Manubrium)$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0x94a3b8, 0.12),
                }
              );
              root.add(skullContext, orbitRim, neckContext);

              // 2. Real Human Brain: Translucent Anterior Lobes + Active Occipital Visual Cortex
              const anteriorBrain = pickAnatomyParts(
                nervSys,
                /^(Frontal lobe|Parietal lobe|Temporal lobe)\.[lr]$/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges|dura|pia|arachnoid|falx|tentorium|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x6366f1, {
                    emissive: 0x312e81,
                    opacity: 0.30,
                    shininess: 68,
                  }),
                }
              );
              const brainstemCore = pickAnatomyParts(
                nervSys,
                /^(Cerebellum|Pons|Medulla oblongata)$/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges/i,
                  material: makeRealOrganMaterial(0x4f46e5, {
                    emissive: 0x1e1b4b,
                    opacity: 0.32,
                    shininess: 60,
                  }),
                }
              );
              const occipitalLeft = pickAnatomyParts(
                nervSys,
                /^Occipital lobe\.l$/i,
                {
                  exclude: /artery|vein|nerve|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x22d3ee, {
                    emissive: 0x0891b2,
                    opacity: 0.86,
                    shininess: 82,
                  }),
                }
              );
              const occipitalRight = pickAnatomyParts(
                nervSys,
                /^Occipital lobe\.r$/i,
                {
                  exclude: /artery|vein|nerve|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x22d3ee, {
                    emissive: 0x0891b2,
                    opacity: 0.86,
                    shininess: 82,
                  }),
                }
              );
              const opticNervesReal = pickAnatomyParts(
                nervSys,
                /optic (nerve|chiasm|tract)/i,
                {
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0284c7,
                    opacity: 0.88,
                    shininess: 85,
                  }),
                }
              );

              const { pivot: occLeftPivot, center: occLeftCenter } = wrapInCenterPivot(
                occipitalLeft,
                new THREE.Vector3(0.025, 1.622, -0.055)
              );
              const { pivot: occRightPivot, center: occRightCenter } = wrapInCenterPivot(
                occipitalRight,
                new THREE.Vector3(-0.025, 1.622, -0.055)
              );
              root.add(anteriorBrain, brainstemCore, occLeftPivot, occRightPivot, opticNervesReal);

              // 3. Real Human Eyeballs & Extraocular Muscles (centered pivots for saccadic flicks)
              const leftEyeReal = pickAnatomyParts(
                viscSys,
                /(eyeball|sclera|cornea|iris|lens|retina).*\.l$/i,
                {
                  material: makeRealOrganMaterial(0xf8fafc, {
                    emissive: 0x0ea5e9,
                    opacity: 0.94,
                    shininess: 95,
                  }),
                }
              );
              const rightEyeReal = pickAnatomyParts(
                viscSys,
                /(eyeball|sclera|cornea|iris|lens|retina).*\.r$/i,
                {
                  material: makeRealOrganMaterial(0xf8fafc, {
                    emissive: 0x0ea5e9,
                    opacity: 0.94,
                    shininess: 95,
                  }),
                }
              );
              const eyeMuscles = pickAnatomyParts(
                muscSys,
                /(rectus|oblique) muscle.*\.[lr]$/i,
                {
                  exclude: /abdominis|femoris|capitis|externus|internus/i,
                  material: makeRealMuscleMaterial(0xe11d48, 0.78),
                }
              );

              const { pivot: leftEyePivot, center: leftEyeCenter } = wrapInCenterPivot(
                leftEyeReal,
                new THREE.Vector3(0.032, 1.635, 0.072)
              );
              const { pivot: rightEyePivot, center: rightEyeCenter } = wrapInCenterPivot(
                rightEyeReal,
                new THREE.Vector3(-0.032, 1.635, 0.072)
              );
              root.add(leftEyePivot, rightEyePivot, eyeMuscles);

              // 4. Optic Pathway Signal Streams (Retina -> Chiasm -> Visual Cortex)
              const chiasmPt = new THREE.Vector3(0, 1.618, 0.025);
              const leftOpticCurve = new THREE.CatmullRomCurve3([
                leftEyeCenter.clone().add(new THREE.Vector3(0, 0, -0.012)),
                leftEyeCenter.clone().add(new THREE.Vector3(-0.014, -0.008, -0.032)),
                chiasmPt,
                occLeftCenter.clone().add(new THREE.Vector3(0.004, 0, 0.018)),
                occLeftCenter.clone(),
              ]);
              const rightOpticCurve = new THREE.CatmullRomCurve3([
                rightEyeCenter.clone().add(new THREE.Vector3(0, 0, -0.012)),
                rightEyeCenter.clone().add(new THREE.Vector3(0.014, -0.008, -0.032)),
                chiasmPt,
                occRightCenter.clone().add(new THREE.Vector3(-0.004, 0, 0.018)),
                occRightCenter.clone(),
              ]);

              const opticFlowL = createCurveFlowParticles(leftOpticCurve, 48, {
                color: 0x22d3ee,
                emissive: 0x06b6d4,
                radius: 0.0023,
                jitter: 0.0024,
              });
              const opticFlowR = createCurveFlowParticles(rightOpticCurve, 48, {
                color: 0x22d3ee,
                emissive: 0x06b6d4,
                radius: 0.0023,
                jitter: 0.0024,
              });
              root.add(opticFlowL.mesh, opticFlowR.mesh);

              // 5. Neural Thalamocortical Gate Ring + Backdated Stamp Wavefront
              const gateMat = makeGlowMaterial(0xef4444, 1.45);
              const gateRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.018, 0.0024, 10, 32),
                gateMat
              );
              gateRing.position.copy(chiasmPt);
              root.add(gateRing);

              const stampMat = makeGlowMaterial(0x34d399, 1.4);
              const stampRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.028, 0.0022, 10, 32),
                stampMat
              );
              stampRing.position.copy(BODY_LANDMARKS.HEAD_BRAIN);
              stampRing.visible = false;
              root.add(stampRing);

              // 6. Cortical Motion-Smear Streaks (flashes red/magenta when unmasked blur hits)
              const smearCurve = new THREE.CatmullRomCurve3([
                occLeftCenter.clone().add(new THREE.Vector3(0.022, 0.014, 0.008)),
                BODY_LANDMARKS.HEAD_BRAIN.clone().add(new THREE.Vector3(0, 0.012, -0.045)),
                occRightCenter.clone().add(new THREE.Vector3(-0.022, 0.014, 0.008)),
              ]);
              const smearFlow = createCurveFlowParticles(smearCurve, 38, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.003,
                jitter: 0.007,
              });
              smearFlow.mesh.visible = false;
              root.add(smearFlow.mesh);

              const eyeTarget = new THREE.Vector3(0, 1.632, 0.055);
              const brainTarget = BODY_LANDMARKS.HEAD_BRAIN.clone().add(new THREE.Vector3(0, 0.008, 0));
              const cortexTarget = new THREE.Vector3(0, 1.622, -0.04);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Saccade cadence: faster on Line 3 (3 jumps/sec), smeared unmasked on Lines 1 & 7
                  const freq = li === 3 ? 3.0 : li === 2 ? 1.2 : 1.7;
                  const { yaw, blackout: rawBlackout } = getSaccadeState(t, freq);

                  // On Lines 1 and late 7, show what happens WITHOUT the gate (smear!)
                  const unmaskedMode = li === 1 || (li === 7 && scT < 2.1);
                  const gateClosed = unmaskedMode ? 0 : li === 2 ? Math.max(0.55, rawBlackout) : rawBlackout;

                  // Animate real eyeballs firing rapid horizontal saccades
                  leftEyePivot.rotation.y = yaw;
                  rightEyePivot.rotation.y = yaw;

                  // Optic signal flow pauses/cuts off when the neural gate slams shut
                  const flowSpeed = gateClosed > 0.35 ? 0.04 : 0.42;
                  const sigColor = unmaskedMode ? 0xf43f5e : gateClosed > 0.35 ? 0x64748b : 0x22d3ee;
                  opticFlowL.mat.color.setHex(sigColor);
                  opticFlowL.mat.emissive.setHex(sigColor);
                  opticFlowR.mat.color.setHex(sigColor);
                  opticFlowR.mat.emissive.setHex(sigColor);
                  opticFlowL.update(t, flowSpeed, false, 1 + (unmaskedMode ? 1.4 : 0));
                  opticFlowR.update(t, flowSpeed, false, 1 + (unmaskedMode ? 1.4 : 0));

                  // Neural gate ring contracts & flares crimson when slamming shut for 50ms
                  const gateScale = lerp(1.25, 0.42, gateClosed);
                  gateRing.scale.setScalar(gateScale);
                  gateMat.color.setHex(gateClosed > 0.35 ? 0xef4444 : unmaskedMode ? 0x475569 : 0x22d3ee);
                  gateMat.emissive.setHex(gateClosed > 0.35 ? 0xef4444 : 0x0ea5e9);

                  // Occipital visual cortex: bright cyan when sharp, dark/muted during blackout, hot red smear when unmasked
                  const stampActive = li === 5;
                  const stampU = stampActive ? (scT * 1.15) % 1 : 0;
                  stampRing.visible = stampActive;
                  if (stampActive) {
                    stampRing.scale.setScalar(0.6 + stampU * 1.4);
                    stampRing.position.z = lerp(-0.045, 0.035, stampU);
                  }

                  smearFlow.mesh.visible = unmaskedMode || li === 4;
                  if (smearFlow.mesh.visible) {
                    smearFlow.update(t, 0.72, false, 1.4);
                  }

                  const occColor = unmaskedMode
                    ? 0xf43f5e
                    : stampActive
                      ? 0x34d399
                      : gateClosed > 0.35
                        ? 0x0f172a
                        : 0x22d3ee;
                  const occEmissive = unmaskedMode
                    ? 0xbe123c
                    : stampActive
                      ? 0x059669
                      : gateClosed > 0.35
                        ? 0x020617
                        : 0x0891b2;
                  const occIntensity = unmaskedMode ? 0.55 : gateClosed > 0.35 ? 0.04 : 0.42;
                  const occScale = 1 + (unmaskedMode ? 0.04 * Math.sin(t * 28) : stampActive ? 0.035 : 0);

                  occLeftPivot.scale.setScalar(occScale);
                  occRightPivot.scale.setScalar(occScale);
                  setGroupPhongState(occipitalLeft, {
                    color: occColor,
                    emissive: occEmissive,
                    emissiveIntensity: occIntensity,
                  });
                  setGroupPhongState(occipitalRight, {
                    color: occColor,
                    emissive: occEmissive,
                    emissiveIntensity: occIntensity,
                  });

                  lights.accent.color.setHex(
                    unmaskedMode ? 0xf43f5e : gateClosed > 0.35 ? 0xef4444 : stampActive ? 0x34d399 : 0x22d3ee
                  );
                  lights.accent.intensity = unmaskedMode || gateClosed > 0.35 ? 2.6 : 1.9;

                  // Smooth camera choreography (Frame 1 recognizable 3/4 head/eye cutaway, loops back on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, brainTarget, {
                      azimuth: 0.58 + scT * 0.10,
                      elevation: 0.12,
                      distance: 0.44,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(brainTarget, cortexTarget, u),
                      {
                        azimuth: lerp(0.98, 2.35, u) + scT * 0.08,
                        elevation: 0.14,
                        distance: lerp(0.44, 0.38, u),
                        shakeAmp: 0.0022,
                        t,
                      }
                    );
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, chiasmPt, {
                      azimuth: 1.15 - scT * 0.12,
                      elevation: 0.10,
                      distance: 0.34,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, eyeTarget, {
                      azimuth: lerp(0.55, -0.35, clamp01(scT / 4.2)),
                      elevation: 0.06,
                      distance: 0.30,
                    });
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, brainTarget, {
                      azimuth: -0.65 - scT * 0.10,
                      elevation: 0.16,
                      distance: 0.42,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, cortexTarget, {
                      azimuth: -2.25 + scT * 0.12,
                      elevation: 0.12,
                      distance: 0.38,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, brainTarget, {
                      azimuth: 2.65 + scT * 0.16,
                      elevation: 0.18,
                      distance: 0.48,
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0.8, 2.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(cortexTarget, brainTarget, u),
                      {
                        azimuth: lerp(0.15, 0.58, u),
                        elevation: lerp(0.14, 0.12, u),
                        distance: lerp(0.40, 0.44, u),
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
  id: "e140",
  component: EpisodeE140,
  flags: { progress: true, chapters: true },
};

export default def;
