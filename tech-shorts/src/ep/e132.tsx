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
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "ONE NOSTRIL SLAMS SHUT · NO MUCUS", color: "#fb7185" },
  { label: "TURBINATES FLOOD WITH PULSING BLOOD", color: "#ef4444" },
  { label: "EVERY 3 HRS: BRAIN FLIPS NASAL SIDE", color: "#facc15" },
  { label: "FAST BLAST VS SLOW SWIRLING AIR", color: "#22d3ee" },
  { label: "TWO SPEEDS OF SMELL AT ONCE", color: "#a855f7" },
  { label: "SLOW AIR TRAPS FAINT SCENTS", color: "#34d399" },
  { label: "BLOOD DRAINS · WHICH SIDE BREATHES?", color: "#38bdf8" },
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

const EpisodeE132: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            fov={33}
            bgTop="#040916"
            bgBottom="#130a1c"
            setup={async (scene) => {
              const [skelSys, viscSys, nervSys, cardioSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("cardiovascular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull Cutaway + Nasal Septum & Bridge (skeletal.glb)
              const skullContext = pickAnatomyParts(
                skelSys,
                /^(Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Sphenoid bone|Zygomatic bone\.[lr]|Mandible|Cervical vertebra.*)$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.16) }
              );
              const faceCutaway = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Maxilla\.[lr]|Palatine bone\.[lr])$/i,
                { material: makeRealXRayMaterial(0xe2e8f0, 0.21) }
              );
              const nasalSeptum = pickAnatomyParts(
                skelSys,
                /^(Nasal bone\.[lr]|Vomer|Ethmoid bone)$/i,
                { material: makeRealBoneMaterial(0.86) }
              );
              root.add(skullContext, faceCutaway, nasalSeptum);

              // Real Left & Right Inferior Nasal Conchae (Turbinates) wrapped in Box3-centered pivots
              const conchaL = pickAnatomyParts(skelSys, /^Inferior nasal concha\.l$/i, {
                material: makeRealOrganMaterial(0xe11d48, {
                  emissive: 0x881337,
                  opacity: 0.94,
                  shininess: 74,
                }),
              });
              const conchaR = pickAnatomyParts(skelSys, /^Inferior nasal concha\.r$/i, {
                material: makeRealOrganMaterial(0xfda4af, {
                  emissive: 0x9f1239,
                  opacity: 0.88,
                  shininess: 68,
                }),
              });
              const { pivot: conchaLPivot, center: conchaLCenter } = wrapInCenterPivot(
                conchaL,
                new THREE.Vector3(0.014, 1.56, 0.065)
              );
              const { pivot: conchaRPivot, center: conchaRCenter } = wrapInCenterPivot(
                conchaR,
                new THREE.Vector3(-0.014, 1.56, 0.065)
              );
              root.add(conchaLPivot, conchaRPivot);

              // 2. Real Nasal Cartilages & Pharyngeal Airway (visceral.glb)
              const nasalCartilage = pickAnatomyParts(
                viscSys,
                /nasal.*cartilage|alar cartilage|septal cartilage/i,
                { material: makeRealXRayMaterial(0x7dd3fc, 0.22) }
              );
              const airwayContext = pickAnatomyParts(
                viscSys,
                /nasopharynx|oropharynx|pharynx|trachea/i,
                {
                  exclude: /artery|vein|nerve|muscle|ganglion|gland|tonsil/i,
                  material: makeRealXRayMaterial(0x38bdf8, 0.14),
                }
              );
              root.add(nasalCartilage, airwayContext);

              // 3. Real Brain, Brainstem/Hypothalamus & Olfactory/Autonomic Nerves (nervous.glb)
              const realCortex = pickAnatomyParts(
                nervSys,
                /frontal lobe|parietal lobe|temporal lobe|occipital lobe|cerebr|gyrus|gyri/i,
                {
                  exclude:
                    /artery|vein|sinus|ganglion|plexus|nerve|root|ramus|rami|ventricle|choroid|dura|pia|arachnoid|falx|tentorium|tract|pons|medulla|midbrain|brainstem|cerebell/i,
                  material: makeRealOrganMaterial(0xf59e0b, {
                    emissive: 0xb45309,
                    opacity: 0.3,
                    shininess: 52,
                  }),
                }
              );
              const { pivot: cortexPivot } = wrapInCenterPivot(
                realCortex,
                BODY_LANDMARKS.HEAD_BRAIN
              );
              const realBrainstem = pickAnatomyParts(
                nervSys,
                /pons|medulla oblongata|midbrain|brainstem|hypothalamus/i,
                {
                  exclude: /artery|vein|sinus|nerve|ventricle|peduncle|tract/i,
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x881337,
                    opacity: 0.72,
                    shininess: 58,
                  }),
                }
              );
              const { pivot: brainstemPivot, center: brainstemCenter } = wrapInCenterPivot(
                realBrainstem,
                new THREE.Vector3(0, 1.56, 0.0)
              );
              const nasalNerves = pickAnatomyParts(
                nervSys,
                /olfactory|trigeminal|pterygopalatine|maxillary nerve|ophthalmic nerve/i,
                {
                  exclude: /artery|vein|sinus|bone|muscle/i,
                  material: makeRealOrganMaterial(0xfacc15, {
                    emissive: 0xca8a04,
                    opacity: 0.85,
                    shininess: 78,
                  }),
                }
              );
              root.add(cortexPivot, brainstemPivot, nasalNerves);

              // 4. Real Nasal & Facial Blood Vessels (cardiovascular.glb)
              const nasalVessels = pickAnatomyParts(
                cardioSys,
                /sphenopalatine|facial artery|angular artery|maxillary artery|internal carotid artery|cavernous sinus|facial vein/i,
                {
                  exclude: /cerebral|coronary|femoral|tibial|iliac|renal|pulmonary|aorta/i,
                  material: makeRealOrganMaterial(0xef4444, {
                    emissive: 0x991b1b,
                    opacity: 0.62,
                    shininess: 78,
                  }),
                }
              );
              root.add(nasalVessels);

              // Anchors computed directly from real Z-Anatomy nasal conchae
              const nasalMid = new THREE.Vector3()
                .addVectors(conchaLCenter, conchaRCenter)
                .multiplyScalar(0.5);
              const olfactoryFocus = new THREE.Vector3(
                nasalMid.x,
                nasalMid.y + 0.036,
                nasalMid.z + 0.005
              );
              const brainNasalMid = new THREE.Vector3()
                .lerpVectors(nasalMid, brainstemCenter, 0.38);

              // 5. Micro-physics particle streams in real meter coordinates
              const makeNasalAirCurve = (cx: number, cy: number, cz: number, swirl: number) =>
                new THREE.CatmullRomCurve3([
                  new THREE.Vector3(cx, cy - 0.032, cz + 0.055),
                  new THREE.Vector3(cx + swirl * 0.004, cy - 0.008, cz + 0.025),
                  new THREE.Vector3(cx - swirl * 0.005, cy + 0.016, cz - 0.005),
                  new THREE.Vector3(cx, cy + 0.012, cz - 0.042),
                  new THREE.Vector3(cx * 0.4, cy - 0.035, cz - 0.072),
                ]);

              const airCurveL = makeNasalAirCurve(conchaLCenter.x, conchaLCenter.y, conchaLCenter.z, 1);
              const airCurveR = makeNasalAirCurve(conchaRCenter.x, conchaRCenter.y, conchaRCenter.z, -1);

              const airFlowL = createCurveFlowParticles(airCurveL, 46, {
                color: 0xa855f7,
                emissive: 0x9333ea,
                radius: 0.0024,
                jitter: 0.005,
              });
              const airFlowR = createCurveFlowParticles(airCurveR, 56, {
                color: 0x22d3ee,
                emissive: 0x06b6d4,
                radius: 0.0024,
                jitter: 0.003,
              });

              const bloodCurveL = new THREE.CatmullRomCurve3([
                new THREE.Vector3(conchaLCenter.x + 0.026, conchaLCenter.y - 0.02, conchaLCenter.z - 0.035),
                new THREE.Vector3(conchaLCenter.x + 0.012, conchaLCenter.y - 0.005, conchaLCenter.z - 0.012),
                new THREE.Vector3(conchaLCenter.x, conchaLCenter.y + 0.003, conchaLCenter.z + 0.006),
              ]);
              const bloodCurveR = new THREE.CatmullRomCurve3([
                new THREE.Vector3(conchaRCenter.x - 0.026, conchaRCenter.y - 0.02, conchaRCenter.z - 0.035),
                new THREE.Vector3(conchaRCenter.x - 0.012, conchaRCenter.y - 0.005, conchaRCenter.z - 0.012),
                new THREE.Vector3(conchaRCenter.x, conchaRCenter.y + 0.003, conchaRCenter.z + 0.006),
              ]);
              const bloodFlowL = createCurveFlowParticles(bloodCurveL, 38, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0022,
                discShape: true,
                jitter: 0.0035,
              });
              const bloodFlowR = createCurveFlowParticles(bloodCurveR, 38, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0022,
                discShape: true,
                jitter: 0.0035,
              });

              const nerveCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(brainstemCenter.x, brainstemCenter.y + 0.015, brainstemCenter.z + 0.01),
                new THREE.Vector3(nasalMid.x + 0.01, nasalMid.y + 0.045, nasalMid.z - 0.015),
                new THREE.Vector3(conchaLCenter.x, conchaLCenter.y + 0.012, conchaLCenter.z),
              ]);
              const nerveSparks = createCurveFlowParticles(nerveCurve, 28, {
                color: 0xfacc15,
                emissive: 0xeab308,
                radius: 0.0024,
                jitter: 0.0025,
              });

              const scentCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(conchaLCenter.x, conchaLCenter.y - 0.012, conchaLCenter.z + 0.032),
                new THREE.Vector3(conchaLCenter.x * 0.85, conchaLCenter.y + 0.018, conchaLCenter.z + 0.008),
                new THREE.Vector3(conchaLCenter.x * 0.55, conchaLCenter.y + 0.036, conchaLCenter.z - 0.002),
              ]);
              const scentParticles = createCurveFlowParticles(scentCurve, 32, {
                color: 0x34d399,
                emissive: 0x10b981,
                radius: 0.0023,
                jitter: 0.0045,
              });

              root.add(
                airFlowL.mesh,
                airFlowR.mesh,
                bloodFlowL.mesh,
                bloodFlowR.mesh,
                nerveSparks.mesh,
                scentParticles.mesh
              );

              const loopTarget = new THREE.Vector3(nasalMid.x, nasalMid.y + 0.006, nasalMid.z);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Turbinate engorgement state: Left starts swollen (0..5), swaps to Right on Line 6, loops smoothly
                  const swapU = li === 6 ? smoothstep(ramp(scT, 0.25, 1.85)) : 0;
                  const loopBack = li === 6 ? smoothstep(ramp(scT, 3.2, 2.0)) : 0;

                  let swellL = 0.92;
                  let swellR = 0.12;
                  if (li === 0) {
                    // Immediate kinetic slam shut on Frame 1
                    swellL = lerp(0.45, 0.95, smoothstep(ramp(scT, 0.0, 0.9)));
                    swellR = 0.1;
                  } else if (li === 1) {
                    swellL = 0.92 + 0.14 * Math.pow(Math.max(0, Math.sin(t * 6.5)), 4);
                    swellR = 0.1;
                  } else if (li === 6) {
                    const swappedL = lerp(0.92, 0.12, swapU);
                    const swappedR = lerp(0.12, 0.92, swapU);
                    swellL = lerp(swappedL, 0.45, loopBack);
                    swellR = lerp(swappedR, 0.1, loopBack);
                  }

                  const pulse = 0.06 * Math.sin(t * 7.2);
                  conchaLPivot.scale.set(
                    1 + swellL * 0.68 + pulse * swellL,
                    1 + swellL * 0.34,
                    1 + swellL * 0.24
                  );
                  conchaRPivot.scale.set(
                    1 + swellR * 0.68 + pulse * swellR,
                    1 + swellR * 0.34,
                    1 + swellR * 0.24
                  );

                  setGroupPhongState(conchaL, {
                    color: swellL > 0.5 ? 0xe11d48 : 0xfda4af,
                    emissive: swellL > 0.5 ? 0x9f1239 : 0x4c0519,
                    emissiveIntensity: 0.2 + swellL * 0.48 + Math.max(0, pulse) * 1.4,
                  });
                  setGroupPhongState(conchaR, {
                    color: swellR > 0.5 ? 0xe11d48 : 0xfda4af,
                    emissive: swellR > 0.5 ? 0x9f1239 : 0x4c0519,
                    emissiveIntensity: 0.2 + swellR * 0.48 + Math.max(0, pulse) * 1.4,
                  });

                  // Airflow speed contrast: fast cyan blast vs slow swirling linger
                  const fastSpeed = li === 3 || li === 4 ? 0.72 : 0.48;
                  const slowSpeed = li === 3 || li === 5 ? 0.11 : 0.15;
                  if (li === 6 && swapU > 0.5) {
                    airFlowL.update(t, lerp(slowSpeed, fastSpeed, swapU), false, 0.6);
                    airFlowR.update(t, lerp(fastSpeed, slowSpeed, swapU), false, 1.4);
                  } else {
                    airFlowL.update(t, slowSpeed, false, 1.5);
                    airFlowR.update(t, fastSpeed, false, 0.55);
                  }

                  // Blood inflow vs drainage on swap
                  const drainReverse = li === 6 && swapU < 0.75;
                  bloodFlowL.update(t, li === 1 ? 0.45 : drainReverse ? 0.42 : 0.18, drainReverse, 1);
                  bloodFlowR.update(t, li === 6 ? 0.42 * swapU + 0.08 : 0.08, false, 0.8);

                  // Brainstem / autonomic nerve signal highlight on Line 2
                  const nerveActive = li === 2 || li === 4 || li === 6;
                  nerveSparks.mesh.visible = nerveActive;
                  if (nerveActive) {
                    nerveSparks.update(t, li === 2 ? 0.58 : 0.34, false, 1);
                  }
                  setGroupPhongState(brainstemPivot, {
                    emissiveIntensity: li === 2 ? 0.55 + 0.25 * Math.sin(t * 8) : 0.22,
                  });
                  setGroupPhongState(nasalNerves, {
                    emissiveIntensity: li === 2 || li === 4 ? 0.55 : 0.24,
                  });

                  // Faint scent molecules trapped in slow-air olfactory zone on Lines 4-5
                  const showScent = li === 4 || li === 5;
                  scentParticles.mesh.visible = showScent;
                  if (showScent) {
                    scentParticles.update(t, li === 5 ? 0.14 : 0.22, false, 1.2);
                  }

                  lights.accent.color.setHex(
                    li === 2 ? 0xfacc15 : li === 5 ? 0x34d399 : li === 1 ? 0xef4444 : 0x22d3ee
                  );
                  lights.accent.intensity = li === 1 || li === 3 ? 2.6 : 1.9;

                  // Smooth camera choreography in meter scale, looping back to Frame 0 on Line 6
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, loopTarget, {
                      azimuth: -0.34 + scT * 0.11,
                      elevation: 0.08,
                      distance: 0.34,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(camera, conchaLCenter, {
                      azimuth: lerp(0.14, 0.42, scT / 5.2),
                      elevation: 0.06,
                      distance: lerp(0.34, 0.22, u),
                      shakeAmp: 0.0012,
                      t,
                    });
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(conchaLCenter, brainNasalMid, u),
                      {
                        azimuth: lerp(0.42, -0.48, scT / 5.0),
                        elevation: lerp(0.06, 0.16, u),
                        distance: lerp(0.24, 0.42, u),
                      }
                    );
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, loopTarget, {
                      azimuth: -0.22 + scT * 0.09,
                      elevation: 0.04,
                      distance: 0.27,
                    });
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(loopTarget, olfactoryFocus, u),
                      {
                        azimuth: 0.24 - scT * 0.08,
                        elevation: 0.15,
                        distance: 0.25,
                      }
                    );
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, olfactoryFocus, {
                      azimuth: -0.14 + Math.sin(scT * 1.4) * 0.18,
                      elevation: 0.12,
                      distance: 0.21,
                    });
                  } else {
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(olfactoryFocus, loopTarget, loopBack),
                      {
                        azimuth: lerp(0.12, -0.34, loopBack),
                        elevation: lerp(0.11, 0.08, loopBack),
                        distance: lerp(0.24, 0.34, loopBack),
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
  id: "e132",
  component: EpisodeE132,
  flags: {},
};

export default def;
