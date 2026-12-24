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
  { label: "ICE MOUTH · HOT BLOOD FLOOD", color: "#38bdf8" },
  { label: "COLD FIRES TRIGEMINAL SPARK", color: "#facc15" },
  { label: "ARTERY SLAMS WIDE OPEN", color: "#ef4444" },
  { label: "37°C FLOOD · BRAIN NEVER FROZE", color: "#fb7185" },
  { label: "BRAIN TISSUE: 0 PAIN RECEPTORS", color: "#94a3b8" },
  { label: "MENINGES STRETCH → FOREHEAD PAIN", color: "#f97316" },
  { label: "30S: VESSEL CONSTRICTS · FADES", color: "#34d399" },
  { label: "BRAVE THE SPIKE OR SLOW SIP?", color: "#38bdf8" },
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

const EpisodeE126: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#130a1e"
            setup={async (scene) => {
              const [skelSys, nervSys, cardioSys, viscSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("visceral"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull Cutaway + Palate & Cervical Spine Context (skeletal.glb)
              const skullXRay = pickAnatomyParts(
                skelSys,
                /^(Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Sphenoid bone|Zygomatic bone\.[lr]|Mandible)$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.19) }
              );
              const frontalBone = pickAnatomyParts(skelSys, /^Frontal bone$/i, {
                material: makeRealXRayMaterial(0xe2e8f0, 0.24),
              });
              const palateAndNeckBones = pickAnatomyParts(
                skelSys,
                /^(Maxilla\.[lr]|Palatine bone\.[lr]|Atlas|Axis|Cervical vertebra.*)$/i,
                { material: makeRealBoneMaterial(0.84) }
              );
              root.add(skullXRay, frontalBone, palateAndNeckBones);

              const { center: frontalCenter } = measureAnatomyGroup(frontalBone);

              // Oral tongue context (visceral.glb)
              const realTongue = pickAnatomyParts(viscSys, /tongue/i, {
                exclude: /artery|vein|nerve|muscle|bone|gland|tonsil/i,
                material: makeRealOrganMaterial(0xfb7185, {
                  emissive: 0x881337,
                  opacity: 0.42,
                }),
              });
              root.add(realTongue);

              // 2. Real Brain Cortex, Brainstem, Trigeminal Nerve & Meninges (nervous.glb)
              const realCortex = pickAnatomyParts(
                nervSys,
                /gyrus|gyri|lobe|cerebr|corpus callosum|insula|cuneus|precuneus|operculum/i,
                {
                  exclude:
                    /artery|vein|sinus|ganglion|plexus|nerve|root|ramus|rami|ventricle|choroid|dura|pia|arachnoid|falx|tentorium|tract|pons|medulla|midbrain|brainstem|cerebell/i,
                  material: makeRealOrganMaterial(0xf59e0b, {
                    emissive: 0xb45309,
                    opacity: 0.48,
                    shininess: 52,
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
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x881337,
                    opacity: 0.72,
                    shininess: 56,
                  }),
                }
              );
              const { pivot: brainstemPivot } = wrapInCenterPivot(
                realBrainstem,
                new THREE.Vector3(0, 1.54, -0.01)
              );
              root.add(brainstemPivot);

              const realTrigeminal = pickAnatomyParts(
                nervSys,
                /trigeminal|maxillary nerve|mandibular nerve|ophthalmic nerve|palatine nerve|nasopalatine/i,
                {
                  exclude: /artery|vein|muscle|bone|foramen|canal/i,
                  material: makeRealOrganMaterial(0xfacc15, {
                    emissive: 0xca8a04,
                    opacity: 0.94,
                    shininess: 85,
                  }),
                }
              );
              const { center: trigeminalCenter } = measureAnatomyGroup(realTrigeminal);
              root.add(realTrigeminal);

              const realMeninges = pickAnatomyParts(
                nervSys,
                /dura mater|falx cerebri|tentorium cerebelli|mening/i,
                {
                  exclude: /artery|vein|sinus/i,
                  material: makeRealOrganMaterial(0x818cf8, {
                    emissive: 0x4338ca,
                    opacity: 0.28,
                    shininess: 68,
                  }),
                }
              );
              const { pivot: meningesPivot } = wrapInCenterPivot(
                realMeninges,
                new THREE.Vector3(0, 1.64, 0.01)
              );
              root.add(meningesPivot);

              // 3. Real Heart, Carotid Arteries & Anterior Cerebral Artery (cardiovascular.glb)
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

              const carotidArteries = pickAnatomyParts(
                cardioSys,
                /common carotid artery|internal carotid artery|middle cerebral artery|cerebral arterial circle/i,
                {
                  exclude: /vein|sinus|plexus/i,
                  material: makeRealOrganMaterial(0xdc2626, {
                    emissive: 0x7f1d1d,
                    opacity: 0.78,
                    shininess: 82,
                  }),
                }
              );
              root.add(carotidArteries);

              const realAca = pickAnatomyParts(
                cardioSys,
                /anterior cerebral artery|anterior communicating artery/i,
                {
                  exclude: /vein|sinus|plexus/i,
                  material: makeRealOrganMaterial(0xef4444, {
                    emissive: 0xdc2626,
                    opacity: 0.98,
                    shininess: 95,
                  }),
                }
              );
              const { pivot: acaPivot, center: acaCenter } = wrapInCenterPivot(
                realAca,
                new THREE.Vector3(0.0, 1.64, 0.03)
              );
              root.add(acaPivot);

              // 4. Micro-Physics: Icy Liquid Mouth Flow, Yellow Trigeminal Spark, 37°C Blood Flood & Pain Rings
              const palateTarget = new THREE.Vector3(0.0, 1.545, 0.062);
              const coldMouthCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.0, 1.515, 0.125),
                new THREE.Vector3(0.0, 1.535, 0.095),
                palateTarget,
                new THREE.Vector3(0.014, 1.552, 0.045),
              ]);
              const coldMouthFlow = createCurveFlowParticles(coldMouthCurve, 48, {
                color: 0x38bdf8,
                emissive: 0x0ea5e9,
                radius: 0.0038,
                jitter: 0.005,
              });
              root.add(coldMouthFlow.mesh);

              const trigeminalAnchor =
                trigeminalCenter.lengthSq() > 0.01
                  ? trigeminalCenter
                  : new THREE.Vector3(0.022, 1.585, 0.018);
              const trigeminalSparkCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.012, 1.548, 0.062),
                new THREE.Vector3(0.02, 1.568, 0.04),
                trigeminalAnchor,
                new THREE.Vector3(0.008, 1.58, -0.005),
              ]);
              const trigeminalSparkFlow = createCurveFlowParticles(trigeminalSparkCurve, 44, {
                color: 0xfacc15,
                emissive: 0xeab308,
                radius: 0.0036,
                jitter: 0.004,
              });
              root.add(trigeminalSparkFlow.mesh);

              const bloodFloodCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.02, 1.43, 0.008),
                new THREE.Vector3(0.018, 1.53, 0.012),
                new THREE.Vector3(0.012, 1.59, 0.018),
                new THREE.Vector3(acaCenter.x, acaCenter.y, acaCenter.z + 0.012),
                new THREE.Vector3(acaCenter.x, acaCenter.y + 0.035, acaCenter.z + 0.015),
                new THREE.Vector3(0.0, brainCenter.y + 0.055, brainCenter.z - 0.01),
              ]);
              const bloodFloodFlow = createCurveFlowParticles(bloodFloodCurve, 84, {
                color: 0xef4444,
                emissive: 0xdc2626,
                radius: 0.0044,
                discShape: true,
                jitter: 0.004,
              });
              root.add(bloodFloodFlow.mesh);

              // Anterior Cerebral Artery Dilation Rings (Lines 2-6)
              const dilationMat = makeGlowMaterial(0xef4444, 1.45);
              dilationMat.transparent = true;
              const dilationRings = [-0.01, 0.012].map((dy) => {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.016, 0.0024, 10, 26),
                  dilationMat
                );
                ring.rotation.x = Math.PI / 2;
                ring.position.set(acaCenter.x, acaCenter.y + dy, acaCenter.z);
                ring.visible = false;
                root.add(ring);
                return ring;
              });

              // Forehead Meninges Pain Rings (Line 5)
              const painMat = makeGlowMaterial(0xf97316, 1.55);
              painMat.transparent = true;
              const foreheadAnchor =
                frontalCenter.lengthSq() > 0.01
                  ? frontalCenter
                  : new THREE.Vector3(0.0, 1.66, 0.075);
              const painRings = [0, 1].map((idx) => {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.026 + idx * 0.014, 0.0026, 10, 28),
                  painMat
                );
                ring.position.set(0.0, foreheadAnchor.y - 0.01, foreheadAnchor.z + 0.006);
                ring.visible = false;
                root.add(ring);
                return ring;
              });

              const hookTarget = new THREE.Vector3(0.0, 1.585, 0.025);
              const palateTargetCam = new THREE.Vector3(0.015, 1.56, 0.045);
              const acaTargetCam = new THREE.Vector3(acaCenter.x, acaCenter.y + 0.01, acaCenter.z + 0.01);
              const foreheadTargetCam = new THREE.Vector3(0.0, brainCenter.y + 0.015, brainCenter.z + 0.03);

              return {
                update({ t, lineIndex: li, sceneTime: scT, sceneDuration: scD, lights, camera }) {
                  // Heartbeat context
                  const hr = li >= 2 && li <= 5 ? 7.4 : 5.2;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.09 * (lub + dub));

                  // 1. Cold liquid chilling mouth/palate (Line 0, fading Line 1, loop preview Line 7)
                  const coldActive =
                    li === 0
                      ? 1
                      : li === 1
                        ? lerp(1, 0.25, ramp(scT, 0, 1.2))
                        : li === 7
                          ? smoothstep(ramp(scT, 0.6, 2.2))
                          : 0;
                  coldMouthFlow.mesh.visible = coldActive > 0.02;
                  if (coldMouthFlow.mesh.visible) {
                    coldMouthFlow.update(t, li === 0 ? 0.42 : 0.3, false, 0.75 + coldActive * 0.5);
                  }

                  // 2. Yellow Trigeminal Nerve Spark (Line 1 peak, subtle on 0 & 5)
                  const sparkActive =
                    li === 1 ? 1 : li === 0 ? 0.25 : li === 5 ? 0.4 : 0;
                  trigeminalSparkFlow.mesh.visible = sparkActive > 0.02;
                  if (trigeminalSparkFlow.mesh.visible) {
                    trigeminalSparkFlow.update(t, li === 1 ? 0.68 : 0.32, false, 0.8 + sparkActive * 0.6);
                  }
                  const nerveGlow = li === 1 ? 0.85 + 0.45 * Math.sin(t * 14) : li === 0 ? 0.32 : 0.16;
                  setGroupPhongState(realTrigeminal, {
                    color: li === 1 ? 0xfef08a : 0xfacc15,
                    emissive: 0xeab308,
                    emissiveIntensity: nerveGlow,
                  });

                  // 3. Anterior Cerebral Artery Dilation (Slams open Line 2 -> stays swollen 3-5 -> constricts Line 6 -> normal Line 7)
                  let dilation = 0;
                  if (li === 0) dilation = 0.18 + 0.08 * Math.sin(t * 5);
                  else if (li === 1) dilation = 0.12;
                  else if (li === 2) dilation = smoothstep(ramp(scT, 0.2, 0.85));
                  else if (li >= 3 && li <= 5) dilation = 1.0 + 0.08 * Math.sin(t * 9);
                  else if (li === 6) dilation = lerp(1.0, 0.0, smoothstep(ramp(scT, 0.15, 2.2)));
                  else if (li === 7) dilation = lerp(0.0, 0.18, smoothstep(ramp(scT, 0.4, 2.0)));

                  const acaScale = 1 + dilation * 0.36;
                  acaPivot.scale.setScalar(acaScale);
                  setGroupPhongState(realAca, {
                    color: dilation > 0.5 ? 0xff4d6d : 0xef4444,
                    emissive: 0xdc2626,
                    emissiveIntensity: 0.25 + dilation * 0.75,
                  });

                  dilationRings.forEach((ring, idx) => {
                    ring.visible = dilation > 0.25 && li >= 2 && li <= 6;
                    if (ring.visible) {
                      const pulse = 1 + 0.25 * ((t * 2.2 + idx * 0.5) % 1);
                      ring.scale.setScalar((0.8 + dilation * 0.55) * pulse);
                    }
                  });
                  dilationMat.opacity = clamp01(dilation * 0.85);

                  // 4. Hot 37°C Blood Flood Flow
                  const bloodSpeed =
                    li === 0
                      ? 0.48
                      : li === 1
                        ? 0.22
                        : li === 2 || li === 3
                          ? 0.72
                          : li === 4 || li === 5
                            ? 0.52
                            : li === 6
                              ? lerp(0.48, 0.18, ramp(scT, 0.1, 2.0))
                              : lerp(0.18, 0.48, ramp(scT, 0.2, 2.2));
                  const bloodScale = li === 2 || li === 3 ? 1.25 : 0.95;
                  bloodFloodFlow.update(t, bloodSpeed, false, bloodScale);

                  // 5. Brain Cortex: warm coral during 37°C flood (Line 3), numb slate-teal "0 pain receptors" (Line 4)
                  if (li === 4) {
                    const u = smoothstep(ramp(scT, 0.1, 0.7));
                    setGroupPhongState(realCortex, {
                      color: u > 0.5 ? 0x64748b : 0xf59e0b,
                      emissive: u > 0.5 ? 0x334155 : 0xb45309,
                      emissiveIntensity: lerp(0.28, 0.1, u),
                      opacity: lerp(0.48, 0.34, u),
                    });
                  } else if (li === 3) {
                    setGroupPhongState(realCortex, {
                      color: 0xfb7185,
                      emissive: 0xbe123c,
                      emissiveIntensity: 0.35 + 0.12 * Math.sin(t * 7),
                      opacity: 0.52,
                    });
                  } else {
                    setGroupPhongState(realCortex, {
                      color: 0xf59e0b,
                      emissive: 0xb45309,
                      emissiveIntensity: 0.22,
                      opacity: 0.46,
                    });
                  }

                  // 6. Meninges Stretch & Sharp Forehead Pain (Line 5 -> fades Line 6)
                  const painAmt =
                    li === 5
                      ? smoothstep(ramp(scT, 0.15, 0.8))
                      : li === 6
                        ? lerp(1, 0, smoothstep(ramp(scT, 0.1, 1.8)))
                        : 0;
                  const stretch = 1 + painAmt * (0.045 + 0.025 * Math.sin(t * 13));
                  meningesPivot.scale.setScalar(stretch);
                  setGroupPhongState(realMeninges, {
                    color: painAmt > 0.2 ? 0xf97316 : 0x818cf8,
                    emissive: painAmt > 0.2 ? 0xea580c : 0x4338ca,
                    emissiveIntensity: 0.2 + painAmt * 0.85,
                    opacity: 0.26 + painAmt * 0.38,
                  });

                  setGroupPhongState(frontalBone, {
                    color: painAmt > 0.25 ? 0xfb7185 : 0xe2e8f0,
                    emissive: painAmt > 0.25 ? 0xef4444 : 0xe2e8f0,
                    emissiveIntensity: 0.22 + painAmt * 0.65,
                    opacity: 0.24 + painAmt * 0.2,
                  });

                  painRings.forEach((ring, idx) => {
                    ring.visible = painAmt > 0.05;
                    if (ring.visible) {
                      const wave = 1 + 0.45 * ((t * 2.4 + idx * 0.45) % 1);
                      ring.scale.setScalar(wave);
                    }
                  });
                  painMat.opacity = clamp01(painAmt * 0.85);

                  // Studio Accent Light Color
                  lights.accent.color.setHex(
                    li === 0 || li === 7
                      ? 0x38bdf8
                      : li === 1
                        ? 0xfacc15
                        : li === 5
                          ? 0xf97316
                          : li === 6
                            ? 0x34d399
                            : 0xef4444
                  );
                  lights.accent.intensity = li === 2 || li === 3 || li === 5 ? 2.8 : 2.0;

                  // 7. Smooth Camera Choreography (Meter scale, loops seamlessly to Frame 0 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, hookTarget, {
                      azimuth: -0.58 + scT * 0.12,
                      elevation: 0.12,
                      distance: 0.56,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(hookTarget, palateTargetCam, u),
                      {
                        azimuth: lerp(-0.1, 0.42, scT / Math.max(1, scD)),
                        elevation: 0.1,
                        distance: lerp(0.56, 0.42, u),
                      }
                    );
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(palateTargetCam, acaTargetCam, u),
                      {
                        azimuth: lerp(0.42, -0.35, u) + scT * 0.06,
                        elevation: lerp(0.1, 0.2, u),
                        distance: lerp(0.42, 0.36, u),
                        shakeAmp: 0.002 * u,
                        t,
                      }
                    );
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, acaTargetCam, {
                      azimuth: -0.18 + Math.sin(scT * 0.9) * 0.22,
                      elevation: 0.18,
                      distance: 0.37,
                    });
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: 0.35 + scT * 0.14,
                      elevation: 0.22,
                      distance: 0.44,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, foreheadTargetCam, {
                      azimuth: -0.45 + scT * 0.1,
                      elevation: 0.15,
                      distance: 0.41,
                      shakeAmp: 0.003 * painAmt,
                      t,
                    });
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 2.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(foreheadTargetCam, hookTarget, u),
                      {
                        azimuth: lerp(-0.15, -0.35, u),
                        elevation: lerp(0.15, 0.14, u),
                        distance: lerp(0.41, 0.5, u),
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, Math.max(1.8, scD - 0.5)));
                    aimCameraAtAnatomy(camera, hookTarget, {
                      azimuth: lerp(-0.35, -0.58, u),
                      elevation: lerp(0.14, 0.12, u),
                      distance: lerp(0.5, 0.56, u),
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
  id: "e126",
  component: EpisodeE126,
};

export default def;
