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
  { label: "HOT BLOOD FLOODS NASAL CAVITY", color: "#fb7185" },
  { label: "TURBINATES SPIN ICY AIR", color: "#22d3ee" },
  { label: "VESSELS HEAT AIR TO ORANGE", color: "#f97316" },
  { label: "GLANDS FLOOD MOISTURE MIST", color: "#38bdf8" },
  { label: "BRAIN TRIGGERS FLASH-HEATER", color: "#a855f7" },
  { label: "0.5s -> 98.6°F FLASH HEAT", color: "#fb923c" },
  { label: "EXHALED VAPOR CONDENSES -> DRIPS", color: "#22d3ee" },
  { label: "BLOW DRY OR LET HEATER RUN?", color: "#38bdf8" },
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

const EpisodeE139: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgTop="#040915"
            bgBottom="#13081a"
            setup={async (scene) => {
              const [skelSys, viscSys, cardioSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull, Nasal Bones & Chest Context (lean selection for 60fps WebGL)
              const skullContext = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Sphenoid bone|Zygomatic bone\.[lr]|Maxilla\.r|Mandible)$/i,
                {
                  exclude: /tooth|molar|incisor|canine|premolar|cartilage/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.14),
                }
              );
              const chestContext = pickAnatomyParts(
                skelSys,
                /^(Manubrium|Sternum|Clavicle\.[lr]|First rib\.[lr]|Third rib\.[lr]|Fifth rib\.[lr])$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0x94a3b8, 0.13),
                }
              );
              const nasalFrame = pickAnatomyParts(
                skelSys,
                /^(Nasal bone\.[lr]|Vomer|Ethmoid bone)$/i,
                { material: makeRealBoneMaterial(0.42) }
              );
              const realTurbinates = pickAnatomyParts(
                skelSys,
                /nasal concha/i,
                {
                  material: makeRealOrganMaterial(0xf43f5e, {
                    emissive: 0xbe123c,
                    opacity: 0.92,
                    shininess: 76,
                  }),
                }
              );
              const { pivot: turbinatesPivot, center: noseCenter } = wrapInCenterPivot(
                realTurbinates,
                new THREE.Vector3(0, 1.575, 0.075)
              );
              root.add(skullContext, chestContext, nasalFrame, turbinatesPivot);

              // 2. Real Human Airway (Pharynx, Larynx, Trachea) & Lungs
              const airway = pickAnatomyParts(
                viscSys,
                /^(Pharynx|Nasopharynx|Oropharynx|Larynx|Trachea)$/i,
                { material: makeRealXRayMaterial(0x7dd3fc, 0.34) }
              );
              const leftLung = pickAnatomyParts(
                viscSys,
                /^(Superior|Inferior) lobe of left lung$/i,
                {
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0369a1,
                    opacity: 0.44,
                    shininess: 70,
                  }),
                }
              );
              const rightLung = pickAnatomyParts(
                viscSys,
                /^(Superior|Middle|Inferior) lobe of right lung$/i,
                {
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0369a1,
                    opacity: 0.44,
                    shininess: 70,
                  }),
                }
              );
              const { pivot: leftLungPivot } = wrapInCenterPivot(
                leftLung,
                new THREE.Vector3(0.08, 1.31, 0)
              );
              const { pivot: rightLungPivot } = wrapInCenterPivot(
                rightLung,
                new THREE.Vector3(-0.08, 1.31, 0)
              );
              root.add(airway, leftLungPivot, rightLungPivot);

              // 3. Real Nasal / Facial / Carotid Vessels & Heart
              const nasalVessels = pickAnatomyParts(
                cardioSys,
                /(carotid|facial artery|maxillary artery|ophthalmic artery|sphenopalatine|nasal|jugular)/i,
                {
                  exclude: /lobar|segmental|apical|capillary/i,
                  material: makeRealOrganMaterial(0xe11d48, {
                    emissive: 0x9f1239,
                    opacity: 0.85,
                    shininess: 85,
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
                    opacity: 0.72,
                    shininess: 72,
                  }),
                }
              );
              const { pivot: heartPivot } = wrapInCenterPivot(realHeart, BODY_LANDMARKS.CHEST_HEART);
              root.add(nasalVessels, heartPivot);

              // 4. Real Human Brain & Trigeminal Nerve (Emergency Flash-Heater Controller)
              const brainParts = pickAnatomyParts(
                nervSys,
                /^(Frontal lobe\.[lr]|Parietal lobe\.[lr]|Pons|Medulla oblongata|Cerebellum|Trigeminal nerve\.[lr])$/i,
                {
                  exclude: /artery|vein|ventricle|meninges|dura|pia|arachnoid|gyrus|sulcus/i,
                  material: makeRealOrganMaterial(0x6366f1, {
                    emissive: 0x312e81,
                    opacity: 0.28,
                    shininess: 70,
                  }),
                }
              );
              const { pivot: brainPivot } = wrapInCenterPivot(brainParts, BODY_LANDMARKS.HEAD_BRAIN);
              root.add(brainPivot);

              // 5. Micro-Physics Particle Flows in Real Meter Coordinates
              const nostrilTip = noseCenter.clone().add(new THREE.Vector3(0, -0.012, 0.042));
              const airwayTarget = BODY_LANDMARKS.THROAT_AIRWAY.clone();

              // Swirling air path through the nasal turbinate ridges down into the trachea
              const airCurve = new THREE.CatmullRomCurve3([
                nostrilTip.clone(),
                noseCenter.clone().add(new THREE.Vector3(0.008, 0.004, 0.018)),
                noseCenter.clone().add(new THREE.Vector3(-0.007, 0.014, 0.0)),
                noseCenter.clone().add(new THREE.Vector3(0.006, 0.006, -0.016)),
                noseCenter.clone().add(new THREE.Vector3(0, -0.018, -0.036)),
                airwayTarget.clone().add(new THREE.Vector3(0, 0.02, 0)),
                BODY_LANDMARKS.LUNGS_CENTER.clone().add(new THREE.Vector3(0, 0.04, 0.01)),
              ]);
              const airFlow = createCurveFlowParticles(airCurve, 85, {
                color: 0x38bdf8,
                emissive: 0x0284c7,
                radius: 0.0036,
                jitter: 0.0055,
              });
              root.add(airFlow.mesh);

              // Hot arterial blood surging from carotid/facial vessels into nasal turbinates
              const bloodCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.028, 1.44, 0.015),
                new THREE.Vector3(0.022, 1.50, 0.042),
                noseCenter.clone().add(new THREE.Vector3(0.012, -0.008, 0.015)),
                noseCenter.clone().add(new THREE.Vector3(0.002, 0.006, 0.002)),
              ]);
              const bloodFlow = createCurveFlowParticles(bloodCurve, 52, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0034,
                discShape: true,
                jitter: 0.0035,
              });
              root.add(bloodFlow.mesh);

              // Clear glandular fluid mist flooding the nasal chamber
              const mistCurve = new THREE.CatmullRomCurve3([
                noseCenter.clone().add(new THREE.Vector3(0.004, 0.016, 0.008)),
                noseCenter.clone().add(new THREE.Vector3(-0.004, 0.004, 0.004)),
                noseCenter.clone().add(new THREE.Vector3(0.002, -0.008, 0.012)),
              ]);
              const mistFlow = createCurveFlowParticles(mistCurve, 44, {
                color: 0xe0f2fe,
                emissive: 0x38bdf8,
                radius: 0.0028,
                jitter: 0.0085,
              });
              root.add(mistFlow.mesh);

              // Brain-to-nose emergency flash-heater nerve signals
              const nerveCurve = new THREE.CatmullRomCurve3([
                BODY_LANDMARKS.HEAD_BRAIN.clone().add(new THREE.Vector3(0.012, -0.01, 0.01)),
                noseCenter.clone().add(new THREE.Vector3(0.014, 0.028, -0.012)),
                noseCenter.clone().add(new THREE.Vector3(0.005, 0.008, 0.002)),
              ]);
              const nerveFlow = createCurveFlowParticles(nerveCurve, 28, {
                color: 0xa855f7,
                emissive: 0xc084fc,
                radius: 0.0032,
                jitter: 0.0025,
              });
              root.add(nerveFlow.mesh);

              // Exhaled vapor condensation drips falling from the nostril tip
              const dripCurve = new THREE.CatmullRomCurve3([
                nostrilTip.clone().add(new THREE.Vector3(0, 0.006, -0.006)),
                nostrilTip.clone().add(new THREE.Vector3(0, -0.008, 0.004)),
                nostrilTip.clone().add(new THREE.Vector3(0, -0.036, 0.008)),
              ]);
              const dripFlow = createCurveFlowParticles(dripCurve, 18, {
                color: 0xbae6fd,
                emissive: 0x38bdf8,
                radius: 0.0035,
                jitter: 0.002,
              });
              root.add(dripFlow.mesh);

              // Radiating thermal heat rings around nasal turbinates
              const heatRings = [0, 1, 2].map((i) => {
                const mat = makeGlowMaterial(0xf97316, 1.35);
                mat.transparent = true;
                mat.opacity = 0.0;
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.016 + i * 0.005, 0.0014, 10, 28),
                  mat
                );
                ring.position.copy(noseCenter);
                ring.rotation.y = Math.PI / 2;
                root.add(ring);
                return { ring, mat };
              });

              const noseFocus = noseCenter.clone().add(new THREE.Vector3(0, -0.005, 0.008));
              const brainNoseFocus = noseCenter.clone().lerp(BODY_LANDMARKS.HEAD_BRAIN, 0.42);
              const airwayFocus = BODY_LANDMARKS.THROAT_AIRWAY.clone().add(new THREE.Vector3(0, -0.02, 0.02));

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat & lung breathing
                  const lub = Math.pow(Math.max(0, Math.sin(t * 5.8)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * 5.8 - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.09 * (lub + dub));

                  const breath = 0.5 + 0.5 * Math.sin(t * 2.4);
                  const lungScale = 1 + 0.045 * breath + (li === 6 ? 0.03 : 0);
                  leftLungPivot.scale.setScalar(lungScale);
                  rightLungPivot.scale.setScalar(lungScale);

                  // Turbinate swelling & thermal glow (peaks on heat/flash lines 1-5, loops back on 7)
                  const swellAmt =
                    li === 0
                      ? 0.35 + 0.35 * ramp(scT, 0, 1.8)
                      : li >= 1 && li <= 5
                        ? 0.85 + 0.12 * Math.sin(t * 4.5)
                        : li === 6
                          ? 0.65
                          : lerp(0.65, 0.35, smoothstep(ramp(scT, 0, 2.2)));
                  turbinatesPivot.scale.set(
                    1 + swellAmt * 0.18,
                    1 + swellAmt * 0.12,
                    1 + swellAmt * 0.16
                  );
                  const warmGlow = li >= 2 && li <= 5 ? 0.55 : li === 0 ? 0.38 : 0.28;
                  setGroupPhongState(turbinatesPivot, {
                    color: li >= 2 && li <= 5 ? 0xfb7185 : 0xf43f5e,
                    emissive: li >= 2 && li <= 5 ? 0xea580c : 0xbe123c,
                    emissiveIntensity: warmGlow + 0.15 * Math.sin(t * 5),
                  });

                  // Nasal vessels pulse with hot blood
                  setGroupPhongState(nasalVessels, {
                    emissiveIntensity: li === 0 || li === 2 || li === 5 ? 0.58 : 0.32,
                  });

                  // Brain flash-heater activation on Line 4
                  const brainFlare =
                    li === 4
                      ? smoothstep(ramp(scT, 0, 0.6))
                      : li === 5
                        ? lerp(1, 0.25, ramp(scT, 0, 0.8))
                        : 0;
                  setGroupPhongState(brainPivot, {
                    color: brainFlare > 0.3 ? 0xa855f7 : 0x6366f1,
                    emissive: brainFlare > 0.3 ? 0x7e22ce : 0x312e81,
                    emissiveIntensity: 0.22 + brainFlare * 0.65,
                    opacity: 0.28 + brainFlare * 0.34,
                  });

                  // Air stream color transition: icy blue (0-1) -> fiery 98.6F orange (2-6) -> icy blue loop (7)
                  const heatColorAmt =
                    li <= 1
                      ? 0
                      : li === 2
                        ? smoothstep(ramp(scT, 0.3, 1.4))
                        : li <= 6
                          ? 1
                          : lerp(1, 0, smoothstep(ramp(scT, 0.2, 2.2)));
                  const icyCol = new THREE.Color(0x38bdf8);
                  const hotCol = new THREE.Color(0xf97316);
                  const airCol = icyCol.clone().lerp(hotCol, heatColorAmt);
                  airFlow.mat.color.copy(airCol);
                  airFlow.mat.emissive.copy(airCol);

                  const airSpeed = li === 5 ? 0.68 : li === 1 ? 0.44 : 0.36;
                  airFlow.update(t, airSpeed, false, li === 1 ? 1.35 : 0.9);
                  bloodFlow.update(t, li === 0 || li === 2 ? 0.48 : 0.3, false, 1);

                  // Gland moisture mist on Lines 3-6
                  mistFlow.mesh.visible = li >= 3 && li <= 6;
                  if (mistFlow.mesh.visible) {
                    mistFlow.update(t, li === 3 ? 0.48 : 0.32, false, 1.1);
                  }

                  // Nerve impulse on Lines 4-5
                  nerveFlow.mesh.visible = li === 4 || li === 5;
                  if (nerveFlow.mesh.visible) {
                    nerveFlow.update(t, 0.72, false, 0.8);
                  }

                  // Exhaled condensation drips on Lines 6-7
                  dripFlow.mesh.visible = li === 6 || (li === 7 && scT < 2.0);
                  if (dripFlow.mesh.visible) {
                    dripFlow.update(t, 0.45, false, 0.85);
                  }

                  // Radiating thermal rings on Lines 2, 4, 5
                  const ringActive = li === 2 || li === 4 || li === 5;
                  heatRings.forEach(({ ring, mat }, idx) => {
                    ring.visible = ringActive;
                    if (!ringActive) return;
                    const phase = (t * 0.9 + idx * 0.33) % 1;
                    ring.scale.setScalar(0.75 + phase * 1.1);
                    mat.opacity = (1 - phase) * 0.65;
                  });

                  // Accent lighting mood
                  lights.accent.color.setHex(
                    li === 4 ? 0xa855f7 : heatColorAmt > 0.5 ? 0xf97316 : 0x38bdf8
                  );
                  lights.accent.intensity = li === 2 || li === 4 || li === 5 ? 2.6 : 1.9;

                  // Smooth 3D camera choreography (loops cleanly back to Frame 1 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, noseFocus, {
                      azimuth: lerp(-0.68, -0.44, scT / 4.3),
                      elevation: 0.08,
                      distance: lerp(0.46, 0.52, scT / 4.3),
                    });
                  } else if (li === 1) {
                    aimCameraAtAnatomy(camera, noseFocus, {
                      azimuth: lerp(-0.44, -1.05, ramp(scT, 0, 1.4)),
                      elevation: 0.06,
                      distance: lerp(0.52, 0.36, ramp(scT, 0, 1.2)),
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, noseFocus, {
                      azimuth: -1.05 + scT * 0.09,
                      elevation: 0.09,
                      distance: 0.38,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, noseFocus, {
                      azimuth: -0.62 - scT * 0.06,
                      elevation: 0.05,
                      distance: 0.39,
                    });
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(noseFocus, brainNoseFocus, u),
                      {
                        azimuth: lerp(-0.88, -0.52, scT / 4.4),
                        elevation: lerp(0.06, 0.16, u),
                        distance: lerp(0.39, 0.5, u),
                      }
                    );
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, noseFocus, {
                      azimuth: -0.52 - scT * 0.08,
                      elevation: 0.1,
                      distance: 0.42,
                      shakeAmp: 0.0018,
                      t,
                    });
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(noseFocus, airwayFocus, u),
                      {
                        azimuth: lerp(-0.85, -0.35, scT / 5.1),
                        elevation: 0.08,
                        distance: lerp(0.42, 0.78, u),
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(airwayFocus, noseFocus, u),
                      {
                        azimuth: lerp(-0.35, -0.68, u),
                        elevation: 0.08,
                        distance: lerp(0.78, 0.46, u),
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
  id: "e139",
  component: EpisodeE139,
  flags: { neon: true },
};

export default def;
