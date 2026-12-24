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
  { label: "SOFT PLAQUE RIPS BEFORE CLOG", color: "#f59e0b" },
  { label: "PLATELETS SWARM MICRO-TEAR", color: "#22d3ee" },
  { label: "DARK RED CLOT SEALS FLOW", color: "#ef4444" },
  { label: "70%+ STRIKE <50% BLOCKED", color: "#facc15" },
  { label: "STARVED MUSCLE TURNS PURPLE", color: "#a855f7" },
  { label: "PAIN CROSS-FIRES TO LEFT ARM", color: "#facc15" },
  { label: "CLEAN SCAN OR TINY BULGE?", color: "#38bdf8" },
];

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

function createSwarmInstances(
  count: number,
  radius: number,
  color: number,
  emissive: number
) {
  const geom = new THREE.SphereGeometry(radius, 10, 8);
  const mat = makeGlowMaterial(color, 1.15);
  mat.emissive.setHex(emissive);
  const mesh = new THREE.InstancedMesh(geom, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const seeds = Array.from({ length: count }, (_, i) => ({
    angle: (i * 2.39996) % (Math.PI * 2),
    elev: ((i * 0.618) % 1) * Math.PI - Math.PI * 0.5,
    dist: 0.004 + ((i * 0.37) % 1) * 0.018,
    spd: 1.4 + ((i * 0.29) % 1.4),
    phase: (i * 0.43) % 1,
  }));
  return { mesh, dummy, seeds, mat };
}

const EpisodeE135: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgTop="#050814"
            bgBottom="#140818"
            setup={async (scene) => {
              const [skelSys, viscSys, cardioSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Chest & Left Arm Skeletal Context (lean selection for 60fps WebGL)
              const chestBones = pickAnatomyParts(
                skelSys,
                /^(Sternum|Manubrium|Body of sternum|Clavicle\.[lr]|First rib\.[lr]|Third rib\.[lr]|Fifth rib\.[lr]|Seventh rib\.[lr]|Thoracic vertebra|Cervical vertebra)$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.2),
                }
              );
              const leftArmBones = pickAnatomyParts(
                skelSys,
                /^(Humerus|Radius|Ulna|Scapula)\.l$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.22) }
              );
              root.add(chestBones, leftArmBones);

              // 2. Real Translucent Lung Lobes framing the heart
              const lungLobes = pickAnatomyParts(
                viscSys,
                /^(Superior|Middle|Inferior) lobe of (left|right) lung$/i,
                { material: makeRealXRayMaterial(0x38bdf8, 0.13) }
              );
              const { center: lungsCenter } = measureAnatomyGroup(lungLobes);
              const lungsCenterValid = lungsCenter.lengthSq() > 0.01 ? lungsCenter : BODY_LANDMARKS.LUNGS_CENTER.clone();
              const lungsPivot = new THREE.Group();
              lungsPivot.position.copy(lungsCenterValid);
              lungLobes.position.sub(lungsCenterValid);
              lungsPivot.add(lungLobes);
              root.add(lungsPivot);

              // 3. Real Heart (upper chambers + great vessels, ventricles separated for hypoxic purple shift, coronary arteries)
              const heartUpper = pickAnatomyParts(
                cardioSys,
                /atrium|auricle|aortic|pulmonary trunk|superior vena cava/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, shininess: 72 }),
                }
              );
              const heartVentricles = pickAnatomyParts(
                cardioSys,
                /ventricle/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, shininess: 74 }),
                }
              );
              const coronaryVessels = pickAnatomyParts(
                cardioSys,
                /coronary/i,
                {
                  material: makeRealOrganMaterial(0xf43f5e, { emissive: 0xbe123c, shininess: 88 }),
                }
              );

              const heartGroup = new THREE.Group();
              heartGroup.add(heartUpper, heartVentricles, coronaryVessels);
              const { center: measuredHeartCenter } = measureAnatomyGroup(heartGroup);
              const heartCenter =
                measuredHeartCenter.lengthSq() > 0.01
                  ? measuredHeartCenter
                  : BODY_LANDMARKS.CHEST_HEART.clone();

              const heartPivot = new THREE.Group();
              heartPivot.position.copy(heartCenter);
              heartGroup.position.sub(heartCenter);
              heartPivot.add(heartGroup);
              root.add(heartPivot);

              // 4. Real Nervous System: Spinal Cord + Left Brachial Plexus & Arm Nerves
              const spineAndArmNerves = pickAnatomyParts(
                nervSys,
                /^(Spinal cord|Brachial plexus\.l|Median nerve\.l|Ulnar nerve\.l|Radial nerve\.l)$/i,
                {
                  exclude: /branch|twig|rootlet|cutaneous/i,
                  material: makeRealOrganMaterial(0x38bdf8, {
                    emissive: 0x0284c7,
                    opacity: 0.45,
                    shininess: 88,
                  }),
                }
              );
              root.add(spineAndArmNerves);

              // 5. Micro-Cutaway Coronary Artery Window on the anterior left heart surface (meters)
              // Local offsets relative to heartCenter so it moves with the beating heart!
              const plaqueLocalPos = new THREE.Vector3(0.022, 0.008, 0.056);
              const coronaryCurveLocal = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.005, 0.048, 0.044),
                new THREE.Vector3(0.012, 0.028, 0.054),
                plaqueLocalPos.clone(),
                new THREE.Vector3(0.031, -0.016, 0.052),
                new THREE.Vector3(0.036, -0.044, 0.042),
              ]);
              const coronaryWorldCurve = new THREE.CatmullRomCurve3(
                coronaryCurveLocal.points.map((p) => p.clone().add(heartCenter))
              );

              // Translucent coronary cutaway sleeve
              const arterySleeve = new THREE.Mesh(
                new THREE.TubeGeometry(coronaryCurveLocal, 32, 0.0085, 16, false),
                makeRealXRayMaterial(0xfb7185, 0.36)
              );
              heartGroup.add(arterySleeve);

              // Soft Lipid Plaque Bulge (<50% lumen narrowing tucked into the inner wall)
              const plaqueMat = makeTissueMaterial(0xfacc15, {
                emissive: 0xd97706,
                emissiveIntensity: 0.55,
                opacity: 0.94,
              });
              const plaqueBulge = new THREE.Mesh(
                new THREE.SphereGeometry(0.0055, 18, 14),
                plaqueMat
              );
              plaqueBulge.scale.set(0.75, 1.45, 0.72);
              plaqueBulge.position.copy(plaqueLocalPos).add(new THREE.Vector3(-0.0042, 0, 0.002));
              heartGroup.add(plaqueBulge);

              // Glowing microscopic tear fissure on the plaque cap
              const tearMat = makeGlowMaterial(0xf97316, 1.6);
              const tearRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.0036, 0.0009, 8, 20),
                tearMat
              );
              tearRing.position.copy(plaqueLocalPos).add(new THREE.Vector3(-0.001, 0, 0.0045));
              tearRing.rotation.y = 0.45;
              heartGroup.add(tearRing);

              // Stenosis <50% reference ring around the coronary sleeve
              const stenosisMat = makeGlowMaterial(0x22d3ee, 1.2);
              const stenosisRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.0115, 0.0008, 8, 24),
                stenosisMat
              );
              stenosisRing.position.copy(plaqueLocalPos);
              stenosisRing.rotation.x = Math.PI / 2 - 0.35;
              heartGroup.add(stenosisRing);

              // Platelet Swarm (Line 1 -> Line 2) + Dark Red Clot Cluster (Line 2 -> Line 4)
              const platelets = createSwarmInstances(32, 0.0015, 0x67e8f9, 0x06b6d4);
              platelets.mesh.position.copy(plaqueLocalPos);
              heartGroup.add(platelets.mesh);

              const clotCluster = new THREE.Group();
              clotCluster.position.copy(plaqueLocalPos);
              const clotMat = makeTissueMaterial(0x7f1d1d, {
                emissive: 0x991b1b,
                emissiveIntensity: 0.45,
                roughness: 0.4,
              });
              for (let i = 0; i < 14; i++) {
                const a = i * 2.39996;
                const r = 0.0018 + (i % 3) * 0.0016;
                const b = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 10, 8), clotMat);
                b.position.set(
                  Math.cos(a) * r,
                  (((i % 5) - 2) / 2) * 0.0038,
                  Math.sin(a) * r
                );
                clotCluster.add(b);
              }
              clotCluster.scale.setScalar(0.001);
              heartGroup.add(clotCluster);

              // 6. Blood Cell Flow along the Coronary Artery + Distress Sparks up Spine & Left Arm
              const rbcFlow = createCurveFlowParticles(coronaryWorldCurve, 65, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0024,
                discShape: true,
                jitter: 0.0028,
              });
              root.add(rbcFlow.mesh);

              const distressCurve = new THREE.CatmullRomCurve3([
                heartCenter.clone().add(new THREE.Vector3(0.01, -0.01, 0.03)),
                new THREE.Vector3(-0.01, heartCenter.y + 0.03, -0.06),
                new THREE.Vector3(0.0, heartCenter.y + 0.14, -0.065),
                new THREE.Vector3(0.11, heartCenter.y + 0.14, -0.03),
                new THREE.Vector3(0.2, heartCenter.y + 0.04, -0.015),
                new THREE.Vector3(0.24, heartCenter.y - 0.18, 0.01),
                new THREE.Vector3(0.26, heartCenter.y - 0.38, 0.02),
              ]);
              const distressSparks = createCurveFlowParticles(distressCurve, 56, {
                color: 0xfacc15,
                emissive: 0xf59e0b,
                radius: 0.0065,
                discShape: false,
                jitter: 0.008,
              });
              distressSparks.mesh.visible = false;
              root.add(distressSparks.mesh);

              // Camera Focus Landmarks
              const plaqueWorld = heartCenter.clone().add(plaqueLocalPos);
              const chestTarget = heartCenter.clone().add(new THREE.Vector3(0.01, 0.0, 0.02));
              const armCrossFireTarget = new THREE.Vector3(0.09, heartCenter.y - 0.02, 0.0);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat slows & weakens when downstream muscle starves on Line 4
                  const ischemia =
                    li === 4
                      ? smoothstep(ramp(scT, 0.25, 1.4))
                      : li === 5
                        ? 0.85
                        : li === 6
                          ? lerp(0.85, 0, ramp(scT, 0, 1.2))
                          : 0;

                  const hr = lerp(6.0, 3.2, ischemia);
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.85)), 8) * 0.55;
                  const beatAmp = lerp(0.095, 0.028, ischemia);
                  heartPivot.scale.setScalar(1 + beatAmp * (lub + dub));

                  // Subtle lung breathing
                  const breath = 1 + 0.024 * Math.sin(t * 2.2);
                  lungsPivot.scale.set(breath, 1 + (breath - 1) * 0.5, breath);

                  // Ventricle turns hypoxic purple when starved of oxygen (Line 4-5)
                  const ventricleColor = new THREE.Color(0xe11d48).lerp(
                    new THREE.Color(0x5b21b6),
                    ischemia
                  );
                  const ventricleEmissive = new THREE.Color(0x881337).lerp(
                    new THREE.Color(0x3b0764),
                    ischemia
                  );
                  setGroupPhongState(heartVentricles, {
                    color: ventricleColor.getHex(),
                    emissive: ventricleEmissive.getHex(),
                    emissiveIntensity: lerp(0.18, 0.34, ischemia),
                  });

                  // Soft plaque rip (Line 0 -> 1)
                  const ripAmt =
                    li === 0
                      ? smoothstep(ramp(scT, 1.4, 1.2))
                      : li >= 1 && li <= 5
                        ? 1
                        : lerp(1, 0.25, ramp(scT, 0, 1.4));
                  tearRing.visible = ripAmt > 0.05;
                  tearRing.scale.setScalar(0.35 + ripAmt * 0.95 + Math.sin(t * 12) * 0.08 * ripAmt);
                  plaqueBulge.scale.set(
                    0.75 + ripAmt * 0.12,
                    1.45,
                    0.72 + ripAmt * 0.18
                  );

                  // Platelets swarm the tear on Line 1, then lock into clot on Line 2
                  const swarmAmt =
                    li === 1
                      ? smoothstep(ramp(scT, 0.1, 1.2))
                      : li === 2
                        ? lerp(1, 0.2, ramp(scT, 0.2, 1.0))
                        : 0;
                  platelets.mesh.visible = swarmAmt > 0.02;
                  if (platelets.mesh.visible) {
                    for (let i = 0; i < platelets.seeds.length; i++) {
                      const s = platelets.seeds[i];
                      const r = lerp(s.dist * 1.8, 0.0022, swarmAmt * 0.88);
                      const a = s.angle + t * s.spd;
                      platelets.dummy.position.set(
                        Math.cos(a) * Math.cos(s.elev) * r,
                        Math.sin(s.elev) * r * 1.2,
                        Math.sin(a) * Math.cos(s.elev) * r
                      );
                      platelets.dummy.scale.setScalar(0.65 + swarmAmt * 0.55);
                      platelets.dummy.updateMatrix();
                      platelets.mesh.setMatrixAt(i, platelets.dummy.matrix);
                    }
                    platelets.mesh.instanceMatrix.needsUpdate = true;
                  }

                  // Dark red clot seals flow shut (Line 2 -> Line 5, clears on Line 6 loop)
                  const clotAmt =
                    li === 2
                      ? smoothstep(ramp(scT, 0.15, 1.3))
                      : li >= 3 && li <= 5
                        ? 1
                        : lerp(1, 0, ramp(scT, 0, 1.4));
                  clotCluster.visible = clotAmt > 0.02;
                  clotCluster.scale.setScalar(0.05 + clotAmt * (1.05 + 0.06 * Math.sin(t * 7)));

                  // Stenosis <50% highlight ring on Line 3
                  stenosisRing.visible = li === 3 || li === 6;
                  stenosisMat.color.setHex(li === 3 ? 0xfacc15 : 0x38bdf8);
                  stenosisMat.emissive.setHex(li === 3 ? 0xf59e0b : 0x0284c7);

                  // Blood flow speed stalls when clot seals the artery
                  const flowSpeed =
                    li === 0
                      ? 0.42
                      : li === 1
                        ? 0.34
                        : li === 2
                          ? lerp(0.28, 0.02, clotAmt)
                          : li >= 3 && li <= 5
                            ? 0.015
                            : lerp(0.02, 0.42, ramp(scT, 0.3, 1.6));
                  rbcFlow.mat.color.setHex(ischemia > 0.5 ? 0x6366f1 : 0xf43f5e);
                  rbcFlow.update(t, flowSpeed, false, 1);

                  // Spine & Left Arm nerve cross-fire on Line 5
                  const nerveActive = li === 5 ? smoothstep(ramp(scT, 0.1, 0.7)) : 0;
                  distressSparks.mesh.visible = nerveActive > 0.05;
                  if (distressSparks.mesh.visible) {
                    distressSparks.update(t, 0.58, false, 1);
                  }
                  setGroupPhongState(spineAndArmNerves, {
                    color: nerveActive > 0.2 ? 0xfacc15 : 0x38bdf8,
                    emissive: nerveActive > 0.2 ? 0xeab308 : 0x0284c7,
                    emissiveIntensity: lerp(0.22, 0.85, nerveActive),
                    opacity: lerp(0.35, 0.96, nerveActive),
                  });

                  // Accent studio light shifts with story beat
                  lights.accent.color.setHex(
                    li === 2 ? 0xef4444 : li === 4 ? 0xa855f7 : li === 5 ? 0xfacc15 : 0x22d3ee
                  );
                  lights.accent.intensity = li === 2 || li === 5 ? 2.8 : 1.9;

                  // Smooth camera choreography (loops seamlessly back to Frame 1 on Line 6)
                  if (li === 0) {
                    const u = smoothstep(ramp(scT, 1.0, 2.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(chestTarget, plaqueWorld, u),
                      {
                        azimuth: lerp(-0.32, 0.18, scT / 4.7),
                        elevation: lerp(0.12, 0.06, u),
                        distance: lerp(0.68, 0.24, u),
                      }
                    );
                  } else if (li === 1) {
                    aimCameraAtAnatomy(camera, plaqueWorld, {
                      azimuth: 0.18 + scT * 0.06,
                      elevation: 0.05,
                      distance: lerp(0.24, 0.16, ramp(scT, 0, 1.4)),
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, plaqueWorld, {
                      azimuth: 0.42 - scT * 0.07,
                      elevation: 0.04,
                      distance: 0.15,
                      shakeAmp: 0.0012 * clotAmt,
                      t,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, plaqueWorld, {
                      azimuth: 0.15 - scT * 0.08,
                      elevation: 0.08,
                      distance: lerp(0.16, 0.21, ramp(scT, 0, 1.5)),
                    });
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(plaqueWorld, chestTarget, u),
                      {
                        azimuth: lerp(-0.15, -0.28, u),
                        elevation: 0.06,
                        distance: lerp(0.21, 0.36, u),
                      }
                    );
                  } else if (li === 5) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(chestTarget, armCrossFireTarget, u),
                      {
                        azimuth: lerp(-0.28, 0.18, scT / 4.7),
                        elevation: 0.1,
                        distance: lerp(0.36, 0.92, u),
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(armCrossFireTarget, chestTarget, u),
                      {
                        azimuth: lerp(0.18, -0.32, u),
                        elevation: lerp(0.1, 0.12, u),
                        distance: lerp(0.92, 0.68, u),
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
  id: "e135",
  component: EpisodeE135,
  flags: { neon: true },
};

export default def;
