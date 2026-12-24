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
  makeTissueMaterial,
  makeGlowMaterial,
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "NERVE WAVE LOCKS BODY", color: "#ef4444" },
  { label: "CORTEX GOLD · STEM RED", color: "#fbbf24" },
  { label: "REM SWITCH CLAMPS NERVES", color: "#22d3ee" },
  { label: "CHEST LOCKED · DIAPHRAGM ONLY", color: "#38bdf8" },
  { label: "MIND AWAKE · LOCK HELD", color: "#f59e0b" },
  { label: "SHALLOW BREATH = WEIGHT", color: "#f97316" },
  { label: "AMYGDALA FLASHES RED (60S)", color: "#ef4444" },
  { label: "FIGHT OR WAIT TO BLINK?", color: "#38bdf8" },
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

const EpisodeE125: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#13081c"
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

              // 1. Real Human Skull, Spine & Ribcage (skeletal.glb, lean selection)
              const skullXRay = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Zygomatic bone\.[lr]|Maxilla\.[lr]|Mandible)$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.2) }
              );
              const spineBones = pickAnatomyParts(
                skelSys,
                /^(Atlas|Axis|Cervical vertebra.*|Thoracic vertebra.*)$/i,
                { material: makeRealBoneMaterial(0.84) }
              );
              const ribCage = pickAnatomyParts(
                skelSys,
                /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth) rib\.[lr]$|^Sternum$|^Clavicle\.[lr]$/i,
                { material: makeRealXRayMaterial(0xe2e8f0, 0.22) }
              );
              root.add(skullXRay, spineBones, ribCage);

              // 2. Real Cerebral Cortex, Brainstem & Spinal Cord (nervous.glb)
              const cortexMat = makeRealOrganMaterial(0xfbbf24, {
                emissive: 0xb45309,
                shininess: 58,
              });
              const realCortex = pickAnatomyParts(
                nervSys,
                /gyrus|gyri|lobe|cerebr|corpus callosum|insula|cuneus|precuneus|operculum/i,
                {
                  exclude:
                    /artery|vein|sinus|ganglion|plexus|nerve|root|ramus|rami|ventricle|choroid|dura|pia|arachnoid|falx|tentorium|tract|pons|medulla|midbrain|brainstem|cerebell/i,
                  material: cortexMat,
                }
              );
              const { pivot: cortexPivot, center: brainCenter } = wrapInCenterPivot(
                realCortex,
                BODY_LANDMARKS.HEAD_BRAIN
              );
              root.add(cortexPivot);

              const brainstemMat = makeRealOrganMaterial(0xef4444, {
                emissive: 0x991b1b,
                shininess: 66,
              });
              const realBrainstem = pickAnatomyParts(
                nervSys,
                /pons|medulla oblongata|midbrain|brainstem|cerebell/i,
                {
                  exclude: /artery|vein|sinus|nerve|ventricle|peduncle|tract/i,
                  material: brainstemMat,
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
                  opacity: 0.88,
                }),
              });
              root.add(spinalCord);

              const motorNerves = pickAnatomyParts(
                nervSys,
                /brachial plexus|phrenic nerve|intercostal nerve/i,
                {
                  exclude: /cutaneous|communicans/i,
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0284c7,
                    opacity: 0.72,
                  }),
                }
              );
              root.add(motorNerves);

              // 3. Real Heart, Lungs, Diaphragm & Locked Chest Muscles
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|coronary|aortic|pulmonary trunk/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x881337,
                    shininess: 70,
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
                  opacity: 0.36,
                  shininess: 44,
                }),
              });
              const { pivot: lungsPivot, center: lungsCenter } = wrapInCenterPivot(
                realLungs,
                BODY_LANDMARKS.LUNGS_CENTER
              );
              root.add(lungsPivot);

              const realDiaphragm = pickAnatomyParts(muscSys, /diaphragm/i, {
                exclude: /pelvic|urogenital|sella/i,
                material: makeRealMuscleMaterial(0xe11d48, 0.92),
              });
              const { pivot: diaphragmPivot } = wrapInCenterPivot(
                realDiaphragm,
                new THREE.Vector3(0, 1.15, 0)
              );
              root.add(diaphragmPivot);

              const chestMuscles = pickAnatomyParts(
                muscSys,
                /^(Pectoralis major|External intercostal|Deltoid muscle)\.[lr]$/i,
                { material: makeRealXRayMaterial(0x64748b, 0.24) }
              );
              root.add(chestMuscles);

              // 4. Micro-Physics: Nerve Wave Down Spine, Motor Nerve Branches & REM Clamp Rings
              const spineWaveCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(brainstemCenter.x, brainstemCenter.y + 0.01, brainstemCenter.z),
                new THREE.Vector3(0, 1.47, -0.02),
                new THREE.Vector3(0, 1.36, -0.03),
                new THREE.Vector3(0, 1.22, -0.035),
                new THREE.Vector3(0, 1.06, -0.03),
              ]);
              const spineNerveFlow = createCurveFlowParticles(spineWaveCurve, 72, {
                color: 0xef4444,
                emissive: 0xdc2626,
                radius: 0.0046,
                jitter: 0.005,
              });
              root.add(spineNerveFlow.mesh);

              const motorFlows = [-1, 1].map((side) => {
                const curve = new THREE.CatmullRomCurve3([
                  new THREE.Vector3(0, 1.42, -0.02),
                  new THREE.Vector3(side * 0.08, 1.39, -0.01),
                  new THREE.Vector3(side * 0.17, 1.34, 0.01),
                ]);
                const flow = createCurveFlowParticles(curve, 28, {
                  color: 0xfbbf24,
                  emissive: 0xd97706,
                  radius: 0.0038,
                  jitter: 0.004,
                });
                root.add(flow.mesh);
                return flow;
              });

              // REM Switch Clamp Rings around upper cervical spinal cord
              const clampMat = makeGlowMaterial(0x22d3ee, 1.45);
              const clampRings = [1.49, 1.45, 1.41].map((yPos) => {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.024, 0.0034, 10, 28),
                  clampMat
                );
                ring.rotation.x = Math.PI / 2;
                ring.position.set(0, yPos, -0.018);
                root.add(ring);
                return ring;
              });

              // Shallow Airway O2 Flow into lungs (Line 3 & 5)
              const breathFlows = [-1, 1].map((side) => {
                const curve = new THREE.CatmullRomCurve3([
                  new THREE.Vector3(0, 1.49, 0.02),
                  new THREE.Vector3(0, 1.38, 0.01),
                  new THREE.Vector3(side * 0.065, 1.29, 0.0),
                ]);
                const flow = createCurveFlowParticles(curve, 30, {
                  color: 0x38bdf8,
                  emissive: 0x0284c7,
                  radius: 0.0036,
                  jitter: 0.006,
                });
                root.add(flow.mesh);
                return flow;
              });

              // Crushing Weight Pressure Rings on ribcage (Line 5)
              const weightMat = makeGlowMaterial(0xf97316, 1.4);
              const weightRings = [1.34, 1.25].map((yPos) => {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.145, 0.0042, 10, 36),
                  weightMat
                );
                ring.rotation.x = Math.PI / 2;
                ring.scale.set(1.15, 0.72, 1);
                ring.position.set(0, yPos, 0.01);
                ring.visible = false;
                root.add(ring);
                return ring;
              });

              // Eye snap-open glow rings & Amygdala deep-brain flash nodes
              const eyeGlowMat = makeGlowMaterial(0x38bdf8, 1.3);
              const eyeRings = [-1, 1].map((side) => {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.014, 0.0022, 8, 22),
                  eyeGlowMat
                );
                ring.position.set(brainCenter.x + side * 0.032, brainCenter.y - 0.01, brainCenter.z + 0.078);
                root.add(ring);
                return ring;
              });

              const amygdalaMat = makeTissueMaterial(0xef4444, {
                emissive: 0xdc2626,
                emissiveIntensity: 1.2,
                opacity: 0.92,
              });
              const amygdalaNodes = [-1, 1].map((side) => {
                const node = new THREE.Mesh(new THREE.SphereGeometry(0.012, 18, 14), amygdalaMat);
                node.position.set(brainCenter.x + side * 0.022, brainCenter.y - 0.02, brainCenter.z + 0.01);
                node.visible = false;
                root.add(node);
                return node;
              });

              const hallucinationMat = makeGlowMaterial(0xef4444, 1.5);
              hallucinationMat.transparent = true;
              const hallucinationRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.038, 0.0032, 10, 28),
                hallucinationMat
              );
              hallucinationRing.position.copy(brainCenter);
              hallucinationRing.visible = false;
              root.add(hallucinationRing);

              const upperBodyTarget = new THREE.Vector3(0, 1.39, 0.01);
              const stemTarget = new THREE.Vector3(0, 1.47, -0.01);
              const chestTarget = new THREE.Vector3(lungsCenter.x, 1.25, 0.01);

              return {
                update({ t, lineIndex: li, sceneTime: scT, sceneDuration: scD, lights, camera }) {
                  // Heartbeat (faster during amygdala panic on Line 6)
                  const hr = li === 6 ? 7.8 : li === 5 ? 6.6 : 5.0;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.09 * (lub + dub));

                  // Eye snap-open highlight on Line 0 & Line 7
                  const eyeOpen = li === 0 ? ramp(scT, 0.05, 0.35) : li === 7 ? 0.8 : 0.25;
                  eyeRings.forEach((r) => {
                    r.scale.setScalar(0.75 + 0.35 * eyeOpen + 0.08 * Math.sin(t * 6));
                    r.visible = li === 0 || li === 4 || li === 7;
                  });

                  // Cortex vs Brainstem lighting & opacity
                  const cortexGold = li === 1 || li === 4 ? 1 : li === 0 ? 0.65 : 0.35;
                  const cortexXRay = li === 6 ? lerp(0.95, 0.24, ramp(scT, 0.1, 0.5)) : li === 7 ? lerp(0.24, 0.95, ramp(scT, 0, 0.8)) : 0.95;
                  setGroupPhongState(realCortex, {
                    color: li === 4 ? 0xfde047 : 0xfbbf24,
                    emissive: li === 1 || li === 4 ? 0xf59e0b : 0x92400e,
                    emissiveIntensity: 0.22 + cortexGold * 0.55,
                    opacity: cortexXRay,
                  });

                  const stemPulse = 0.5 + 0.5 * Math.sin(t * 9);
                  setGroupPhongState(realBrainstem, {
                    color: 0xef4444,
                    emissive: 0xdc2626,
                    emissiveIntensity: li === 1 || li === 2 || li === 4 ? 0.65 + stemPulse * 0.5 : 0.3,
                  });
                  brainstemPivot.scale.setScalar(1 + (li === 1 || li === 2 ? 0.045 * stemPulse : 0.015 * stemPulse));

                  // Spine & Motor Nerve Waves
                  const waveSpeed = li === 0 || li === 1 ? 0.52 : li === 2 ? 0.14 : 0.22;
                  spineNerveFlow.update(t, waveSpeed, false, 1);
                  const motorBlocked = li >= 2 && li <= 6;
                  motorFlows.forEach((f) => f.update(t, motorBlocked ? 0.03 : 0.42, false, 1));

                  // REM Switch Clamp Rings cinch tight on Lines 2-6
                  const clampAmt =
                    li === 2 ? smoothstep(ramp(scT, 0.15, 0.65))
                    : li >= 3 && li <= 6 ? 1
                    : li === 7 ? lerp(1, 0.2, ramp(scT, 0.2, 1.4))
                    : 0.2;
                  clampRings.forEach((ring, idx) => {
                    const s = lerp(1.38, 0.72, clampAmt) + 0.04 * Math.sin(t * 7 + idx);
                    ring.scale.set(s, s, 1);
                  });
                  clampMat.color.setHex(clampAmt > 0.6 ? 0xef4444 : 0x22d3ee);
                  clampMat.emissive.setHex(clampAmt > 0.6 ? 0xdc2626 : 0x06b6d4);

                  // Diaphragm shallow pump vs Locked chest muscles
                  const breathPhase = Math.sin(t * (li === 5 ? 5.8 : 4.2));
                  const shallowAmp = li === 3 || li === 5 ? 0.045 : 0.025;
                  diaphragmPivot.position.y = 1.15 - breathPhase * 0.012;
                  diaphragmPivot.scale.set(1 + breathPhase * shallowAmp, 1 - breathPhase * shallowAmp, 1);
                  lungsPivot.scale.setScalar(1 + breathPhase * (li === 3 || li === 5 ? 0.028 : 0.016));
                  breathFlows.forEach((f) => {
                    f.mesh.visible = li === 3 || li === 5 || li === 0;
                    f.update(t, li === 3 || li === 5 ? 0.28 : 0.16, false, 1);
                  });

                  // Chest muscles stay locked rigid
                  setGroupPhongState(chestMuscles, {
                    color: li === 3 || li === 5 ? 0x475569 : 0x64748b,
                    emissive: li === 3 ? 0x1e293b : 0x334155,
                    opacity: li === 3 || li === 5 ? 0.34 : 0.2,
                  });

                  // Crushing weight rings on Line 5
                  weightRings.forEach((ring, idx) => {
                    ring.visible = li === 5;
                    if (ring.visible) {
                      const press = 0.5 + 0.5 * Math.sin(scT * 5 + idx);
                      ring.position.y = (idx === 0 ? 1.34 : 1.25) - press * 0.025;
                      ring.scale.set(1.15 - press * 0.12, 0.72 - press * 0.08, 1);
                    }
                  });

                  // Amygdala threat flash & hallucination wave on Line 6
                  const amygAmt = li === 6 ? smoothstep(ramp(scT, 0.08, 0.45)) : li === 7 ? lerp(1, 0, ramp(scT, 0, 0.5)) : 0;
                  const flash = 0.5 + 0.5 * Math.sin(t * 16);
                  amygdalaNodes.forEach((n) => {
                    n.visible = amygAmt > 0.02;
                    n.scale.setScalar(0.85 + amygAmt * (0.45 + 0.35 * flash));
                  });
                  hallucinationRing.visible = amygAmt > 0.05;
                  if (hallucinationRing.visible) {
                    const waveU = (scT * 1.1) % 1;
                    hallucinationRing.scale.setScalar(0.6 + waveU * 2.1);
                    hallucinationMat.opacity = (1 - waveU) * 0.85;
                  }

                  lights.accent.color.setHex(li === 6 ? 0xef4444 : li === 1 || li === 4 ? 0xfbbf24 : 0x22d3ee);
                  lights.accent.intensity = li === 6 || li === 1 ? 2.8 : 1.9;

                  // Smooth camera choreography looping seamlessly back to Frame 1 on Line 7
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, upperBodyTarget, {
                      azimuth: -0.35 + scT * 0.1,
                      elevation: 0.09,
                      distance: 1.15,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(upperBodyTarget, brainCenter, u),
                      {
                        azimuth: lerp(0.08, 0.42, scT / Math.max(1, scD)),
                        elevation: 0.11,
                        distance: lerp(1.15, 0.62, u),
                      }
                    );
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, stemTarget, {
                      azimuth: 0.42 - scT * 0.12,
                      elevation: 0.07,
                      distance: 0.48,
                    });
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 0.9));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(stemTarget, chestTarget, u),
                      {
                        azimuth: lerp(-0.1, 0.25, scT / Math.max(1, scD)),
                        elevation: 0.08,
                        distance: lerp(0.48, 0.72, u),
                      }
                    );
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, new THREE.Vector3(0, 1.54, 0.0), {
                      azimuth: 0.28 + scT * 0.1,
                      elevation: 0.1,
                      distance: 0.65,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, chestTarget, {
                      azimuth: -0.22 + scT * 0.12,
                      elevation: 0.12,
                      distance: 0.68,
                      shakeAmp: 0.0025,
                      t,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: 0.32 + Math.sin(scT * 1.8) * 0.18,
                      elevation: 0.08,
                      distance: 0.42,
                      shakeAmp: 0.003,
                      t,
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, Math.max(1.2, scD - 0.3)));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(brainCenter, upperBodyTarget, u),
                      {
                        azimuth: lerp(0.32, -0.35, u),
                        elevation: lerp(0.08, 0.09, u),
                        distance: lerp(0.42, 1.15, u),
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
  id: "e125",
  component: EpisodeE125,
  flags: { progress: true, chapters: true },
};

export default def;
