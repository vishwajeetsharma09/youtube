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
  { label: "MOUTH FLOODS WITH NO FOOD", color: "#38bdf8" },
  { label: "GREEN ACID SURGES UP ESOPHAGUS", color: "#22c55e" },
  { label: "BRAINSTEM FIRES NERVE SPARK", color: "#facc15" },
  { label: "GLANDS SPRAY FLUID OVER TEETH", color: "#38bdf8" },
  { label: "BUILDING AN ALKALINE SHIELD", color: "#22d3ee" },
  { label: "pH 1.5 ACID STRIPS ENAMEL", color: "#ef4444" },
  { label: "BICARBONATE DILUTES THE BURN", color: "#38bdf8" },
  { label: "SWALLOW OR SPIT IT OUT?", color: "#38bdf8" },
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

const EpisodeE141: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#0d1324"
            setup={async (scene) => {
              const [skelSys, viscSys, nervSys, cardioSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("cardiovascular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull, Jaw, Chest Context & Teeth (lean selection for 60fps WebGL)
              const skullContext = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Sphenoid bone|Zygomatic bone\.[lr]|Maxilla\.[lr]|Mandible|Nasal bone\.[lr])$/i,
                {
                  exclude: /tooth|molar|incisor|canine|premolar|cartilage/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.16),
                }
              );
              const chestContext = pickAnatomyParts(
                skelSys,
                /^(Manubrium|Sternum|Clavicle\.[lr]|First rib\.[lr]|Third rib\.[lr]|Fifth rib\.[lr]|Seventh rib\.[lr]|Ninth rib\.[lr])$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0x94a3b8, 0.15),
                }
              );
              const realTeeth = pickAnatomyParts(
                skelSys,
                /(tooth|incisor|canine|premolar|molar)/i,
                {
                  exclude: /socket|alveol|gum|gingiv/i,
                  material: makeRealBoneMaterial(0.96),
                }
              );
              const { pivot: teethPivot, center: teethCenter } = wrapInCenterPivot(
                realTeeth,
                new THREE.Vector3(0, 1.51, 0.065)
              );
              root.add(skullContext, chestContext, teethPivot);

              // 2. Real Salivary Glands, Tongue, Esophagus & Stomach
              const salivaryGlands = pickAnatomyParts(
                viscSys,
                /(parotid|submandibular|sublingual) gland/i,
                {
                  exclude: /lymph|node/i,
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0284c7,
                    opacity: 0.9,
                    shininess: 82,
                  }),
                }
              );
              const { pivot: glandsPivot, center: glandsCenter } = wrapInCenterPivot(
                salivaryGlands,
                new THREE.Vector3(0, 1.50, 0.035)
              );

              const realTongue = pickAnatomyParts(viscSys, /^Tongue$/i, {
                material: makeRealOrganMaterial(0xf43f5e, {
                  emissive: 0x9f1239,
                  opacity: 0.42,
                  shininess: 58,
                }),
              });

              const realEsophagus = pickAnatomyParts(
                viscSys,
                /^(Esophagus|Oesophagus|Pharynx|Oropharynx)$/i,
                { material: makeRealXRayMaterial(0x4ade80, 0.28) }
              );

              const realStomach = pickAnatomyParts(viscSys, /^Stomach$/i, {
                material: makeRealOrganMaterial(0x22c55e, {
                  emissive: 0x15803d,
                  opacity: 0.86,
                  shininess: 76,
                }),
              });
              const { pivot: stomachPivot, center: stomachCenter } = wrapInCenterPivot(
                realStomach,
                BODY_LANDMARKS.STOMACH
              );
              root.add(glandsPivot, realTongue, realEsophagus, stomachPivot);

              // 3. Real Brainstem & Jaw/Vagus Nerves + Heart Context
              const brainstemCore = pickAnatomyParts(
                nervSys,
                /^(Medulla oblongata|Pons|Cerebellum)$/i,
                {
                  exclude: /artery|vein|nerve|ventricle|meninges/i,
                  material: makeRealOrganMaterial(0x6366f1, {
                    emissive: 0x312e81,
                    opacity: 0.56,
                    shininess: 72,
                  }),
                }
              );
              const { pivot: brainstemPivot, center: brainstemCenter } = wrapInCenterPivot(
                brainstemCore,
                new THREE.Vector3(0, 1.56, -0.025)
              );

              const jawNerves = pickAnatomyParts(
                nervSys,
                /(vagus|facial|glossopharyngeal|trigeminal) nerve/i,
                {
                  material: makeRealOrganMaterial(0xfacc15, {
                    emissive: 0xca8a04,
                    opacity: 0.72,
                    shininess: 84,
                  }),
                }
              );

              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|aortic|pulmonary trunk/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x881337,
                    opacity: 0.52,
                    shininess: 70,
                  }),
                }
              );
              const { pivot: heartPivot } = wrapInCenterPivot(realHeart, BODY_LANDMARKS.CHEST_HEART);
              root.add(brainstemPivot, jawNerves, heartPivot);

              // 4. Micro-Physics Particle Flows in Real Meter Coordinates
              // Green stomach acid surging up the esophagus toward the mouth
              const acidCurve = new THREE.CatmullRomCurve3([
                stomachCenter.clone(),
                new THREE.Vector3(0.01, 1.22, 0.01),
                BODY_LANDMARKS.THROAT_AIRWAY.clone().add(new THREE.Vector3(0, -0.02, 0.005)),
                teethCenter.clone().add(new THREE.Vector3(0, -0.012, -0.012)),
              ]);
              const acidFlow = createCurveFlowParticles(acidCurve, 76, {
                color: 0x22c55e,
                emissive: 0x4ade80,
                radius: 0.0055,
                jitter: 0.0065,
              });
              root.add(acidFlow.mesh);

              // Yellow nerve spark firing from brainstem into jaw salivary glands
              const nerveCurve = new THREE.CatmullRomCurve3([
                brainstemCenter.clone(),
                brainstemCenter.clone().lerp(glandsCenter, 0.45).add(new THREE.Vector3(0.018, 0.006, 0.005)),
                glandsCenter.clone().add(new THREE.Vector3(0.025, 0.004, 0.005)),
                glandsCenter.clone(),
              ]);
              const nerveFlow = createCurveFlowParticles(nerveCurve, 34, {
                color: 0xfacc15,
                emissive: 0xfde047,
                radius: 0.0034,
                jitter: 0.0025,
              });
              root.add(nerveFlow.mesh);

              // Blue bicarbonate saliva spraying from salivary glands over the teeth
              const salivaCurveLeft = new THREE.CatmullRomCurve3([
                glandsCenter.clone().add(new THREE.Vector3(0.042, 0.008, -0.006)),
                teethCenter.clone().add(new THREE.Vector3(0.022, 0.004, 0.004)),
                teethCenter.clone().add(new THREE.Vector3(0, -0.002, 0.012)),
                teethCenter.clone().add(new THREE.Vector3(-0.018, -0.006, 0.002)),
              ]);
              const salivaCurveRight = new THREE.CatmullRomCurve3([
                glandsCenter.clone().add(new THREE.Vector3(-0.042, 0.008, -0.006)),
                teethCenter.clone().add(new THREE.Vector3(-0.022, 0.004, 0.004)),
                teethCenter.clone().add(new THREE.Vector3(0, -0.002, 0.012)),
                teethCenter.clone().add(new THREE.Vector3(0.018, -0.006, 0.002)),
              ]);
              const salivaLeftFlow = createCurveFlowParticles(salivaCurveLeft, 48, {
                color: 0x38bdf8,
                emissive: 0x0ea5e9,
                radius: 0.0032,
                jitter: 0.0045,
              });
              const salivaRightFlow = createCurveFlowParticles(salivaCurveRight, 48, {
                color: 0x38bdf8,
                emissive: 0x0ea5e9,
                radius: 0.0032,
                jitter: 0.0045,
              });
              root.add(salivaLeftFlow.mesh, salivaRightFlow.mesh);

              // Glowing alkaline shield rings around the teeth (Lines 4 & 6)
              const shieldRings = [0, 1].map((i) => {
                const mat = makeGlowMaterial(0x22d3ee, 1.35);
                mat.transparent = true;
                mat.opacity = 0;
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.028 + i * 0.007, 0.0014, 10, 32),
                  mat
                );
                ring.position.copy(teethCenter);
                ring.rotation.x = Math.PI / 2;
                root.add(ring);
                return { ring, mat };
              });

              const mouthFocus = teethCenter.clone().lerp(glandsCenter, 0.35);
              const torsoFocus = stomachCenter.clone().lerp(BODY_LANDMARKS.THROAT_AIRWAY, 0.42);
              const brainJawFocus = brainstemCenter.clone().lerp(glandsCenter, 0.45);
              const jawFocus = glandsCenter.clone().lerp(teethCenter, 0.45);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat & stomach heave
                  const lub = Math.pow(Math.max(0, Math.sin(t * 5.6)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * 5.6 - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.09 * (lub + dub));

                  const stomachHeave =
                    li === 1
                      ? 0.14 * Math.max(0, Math.sin(scT * 5.2))
                      : 0.06 * Math.max(0, Math.sin(t * 3.2));
                  stomachPivot.scale.set(
                    1 + stomachHeave,
                    1 - stomachHeave * 0.5,
                    1 + stomachHeave
                  );

                  // Salivary gland squeeze pulse (active on Line 0 hook, peaks on Line 3 & 6)
                  const squeezeAmt =
                    li === 3
                      ? 0.14 * Math.max(0, Math.sin(scT * 6.4))
                      : li === 0 || li === 6
                        ? 0.08 * Math.max(0, Math.sin(t * 4.8))
                        : 0.03 * Math.sin(t * 3.0);
                  glandsPivot.scale.set(
                    1 - squeezeAmt * 0.6,
                    1 + squeezeAmt,
                    1 - squeezeAmt * 0.6
                  );
                  setGroupPhongState(glandsPivot, {
                    emissiveIntensity: li === 3 || li === 4 || li === 6 ? 0.52 : 0.28,
                  });

                  // Brainstem & nerve spark activation on Line 2
                  const nerveFlare =
                    li === 2
                      ? smoothstep(ramp(scT, 0, 0.5))
                      : li === 3
                        ? lerp(1, 0.2, ramp(scT, 0, 0.7))
                        : 0.12;
                  setGroupPhongState(brainstemPivot, {
                    color: nerveFlare > 0.4 ? 0xfacc15 : 0x6366f1,
                    emissive: nerveFlare > 0.4 ? 0xca8a04 : 0x312e81,
                    emissiveIntensity: 0.22 + nerveFlare * 0.65,
                  });
                  setGroupPhongState(jawNerves, {
                    emissiveIntensity: 0.2 + nerveFlare * 0.75,
                    opacity: 0.35 + nerveFlare * 0.55,
                  });
                  nerveFlow.mesh.visible = li === 2 || (li === 3 && scT < 1.2);
                  if (nerveFlow.mesh.visible) {
                    nerveFlow.update(t, 0.82, false, 0.9);
                  }

                  // Stomach acid flow (surges up on Line 1, threatens teeth on Line 5, dilutes on Line 6)
                  acidFlow.mesh.visible = li <= 1 || li >= 4;
                  const acidCol = new THREE.Color(0x22c55e);
                  const dilutedCol = new THREE.Color(0x38bdf8);
                  const diluteAmt = li === 6 ? smoothstep(ramp(scT, 0.2, 1.5)) : li === 7 ? lerp(1, 0, ramp(scT, 0, 1.8)) : 0;
                  const curAcidCol = acidCol.clone().lerp(dilutedCol, diluteAmt);
                  acidFlow.mat.color.copy(curAcidCol);
                  acidFlow.mat.emissive.copy(curAcidCol);
                  if (acidFlow.mesh.visible) {
                    const acidSpeed = li === 1 ? 0.52 : li === 5 ? 0.38 : 0.24;
                    acidFlow.update(t, acidSpeed, false, li === 1 ? 1.35 : 0.95);
                  }

                  // Saliva spray over teeth (kinetic on Line 0, intense on Lines 3, 4, 6, loops on 7)
                  const salivaActive = li === 0 || li >= 3;
                  salivaLeftFlow.mesh.visible = salivaActive;
                  salivaRightFlow.mesh.visible = salivaActive;
                  if (salivaActive) {
                    const spraySpeed = li === 3 || li === 6 ? 0.58 : li === 0 ? 0.42 : 0.34;
                    salivaLeftFlow.update(t, spraySpeed, false, li === 3 ? 1.3 : 1.0);
                    salivaRightFlow.update(t, spraySpeed, false, li === 3 ? 1.3 : 1.0);
                  }

                  // Teeth enamel reaction: pH 1.5 acid warning on Line 5 vs cool cyan bicarbonate coat on Lines 4 & 6
                  const acidBurn = li === 5 ? 0.5 + 0.5 * Math.sin(t * 9.0) : 0;
                  const coatGlow = li === 4 || li === 6 ? 0.42 : li === 0 ? 0.22 : 0.14;
                  setGroupPhongState(teethPivot, {
                    color: li === 5 ? 0xfef08a : 0xf8fafc,
                    emissive: li === 5 ? 0xef4444 : 0x38bdf8,
                    emissiveIntensity: li === 5 ? 0.25 + acidBurn * 0.45 : coatGlow,
                  });

                  // Alkaline shield rings on Lines 4 & 6
                  const shieldActive = li === 4 || li === 6;
                  shieldRings.forEach(({ ring, mat }, idx) => {
                    ring.visible = shieldActive;
                    if (!shieldActive) return;
                    const phase = (t * 0.85 + idx * 0.5) % 1;
                    ring.scale.setScalar(0.85 + phase * 0.65);
                    mat.opacity = (1 - phase) * 0.62;
                  });

                  // Accent lighting mood
                  lights.accent.color.setHex(
                    li === 1 ? 0x22c55e : li === 2 ? 0xfacc15 : li === 5 ? 0xef4444 : 0x38bdf8
                  );
                  lights.accent.intensity = li === 1 || li === 2 || li === 5 ? 2.6 : 2.0;

                  // Smooth 3D camera choreography (loops seamlessly back to Frame 1 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, mouthFocus, {
                      azimuth: lerp(-0.52, -0.34, scT / 4.35),
                      elevation: 0.06,
                      distance: lerp(0.36, 0.42, scT / 4.35),
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.3));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(mouthFocus, torsoFocus, u),
                      {
                        azimuth: lerp(-0.34, -0.18, scT / 4.7),
                        elevation: 0.08,
                        distance: lerp(0.42, 0.78, u),
                      }
                    );
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(torsoFocus, brainJawFocus, u),
                      {
                        azimuth: lerp(-0.18, -1.05, u),
                        elevation: 0.09,
                        distance: lerp(0.78, 0.42, u),
                      }
                    );
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(brainJawFocus, jawFocus, u),
                      {
                        azimuth: lerp(-1.05, -0.45, scT / 4.8),
                        elevation: 0.06,
                        distance: lerp(0.42, 0.34, u),
                      }
                    );
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, teethCenter, {
                      azimuth: lerp(-0.45, 0.22, scT / 4.3),
                      elevation: 0.05,
                      distance: 0.30,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, teethCenter, {
                      azimuth: lerp(0.22, -0.12, scT / 4.3),
                      elevation: 0.04,
                      distance: 0.27,
                      shakeAmp: 0.0016,
                      t,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, teethCenter, {
                      azimuth: lerp(-0.12, -0.35, scT / 4.6),
                      elevation: 0.06,
                      distance: lerp(0.27, 0.33, scT / 4.6),
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(teethCenter, mouthFocus, u),
                      {
                        azimuth: lerp(-0.35, -0.52, u),
                        elevation: 0.06,
                        distance: lerp(0.33, 0.36, u),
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
  id: "e141",
  component: EpisodeE141,
  flags: { progress: true, chapters: true },
};

export default def;
