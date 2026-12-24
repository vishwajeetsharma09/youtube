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
  { label: "GUT BLOW FREEZES BREATHING", color: "#fb7185" },
  { label: "SHOCKWAVE HITS CELIAC PLEXUS", color: "#f59e0b" },
  { label: "NERVE HUB SHORT-CIRCUITS", color: "#facc15" },
  { label: "DIAPHRAGM LOCKS FLAT (0 CM)", color: "#ef4444" },
  { label: "SPASM KILLS CHEST VACUUM", color: "#f43f5e" },
  { label: "AIRWAY OPEN · CO2 SPIKES", color: "#a855f7" },
  { label: "CRAMP RELEASES · AIR RUSHES IN", color: "#22d3ee" },
  { label: "FORCE BREATH OR WAIT IT OUT?", color: "#38bdf8" },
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

const EpisodeE137: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#13081a"
            setup={async (scene) => {
              const [skelSys, viscSys, cardioSys, muscSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Ribcage, Sternum & Spine Context (lean selection for 60fps WebGL)
              const ribcage = pickAnatomyParts(
                skelSys,
                /^(Sternum|Manubrium|Body of sternum|Xiphoid process|First rib\.[lr]|Third rib\.[lr]|Fifth rib\.[lr]|Seventh rib\.[lr]|Ninth rib\.[lr]|Eleventh rib\.[lr])$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealBoneMaterial(0.32),
                }
              );
              const spine = pickAnatomyParts(
                skelSys,
                /^(Thoracic vertebra|Lumbar vertebra)/i,
                {
                  exclude: /disc|ligament/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.18),
                }
              );
              root.add(ribcage, spine);

              // 2. Real Human Heart (centered pivot for lub-dub pulse)
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|aortic|pulmonary trunk/i,
                {
                  exclude: /lobar|segmental|apical/i,
                  material: makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, shininess: 72 }),
                }
              );
              const { pivot: heartPivot } = wrapInCenterPivot(realHeart, BODY_LANDMARKS.CHEST_HEART);
              root.add(heartPivot);

              // 3. Real Human Lung Lobes & Trachea
              const leftLung = pickAnatomyParts(
                viscSys,
                /^(Superior|Inferior) lobe of left lung$/i,
                { material: makeRealOrganMaterial(0x38bdf8, { emissive: 0x0369a1, opacity: 0.42, shininess: 70 }) }
              );
              const rightLung = pickAnatomyParts(
                viscSys,
                /^(Superior|Middle|Inferior) lobe of right lung$/i,
                { material: makeRealOrganMaterial(0x38bdf8, { emissive: 0x0369a1, opacity: 0.42, shininess: 70 }) }
              );
              const { pivot: leftLungPivot, center: leftLungCenter } = wrapInCenterPivot(
                leftLung,
                new THREE.Vector3(0.08, 1.31, 0)
              );
              const { pivot: rightLungPivot, center: rightLungCenter } = wrapInCenterPivot(
                rightLung,
                new THREE.Vector3(-0.08, 1.31, 0)
              );
              const trachea = pickAnatomyParts(
                viscSys,
                /^Trachea$|main bronchus/i,
                { material: makeRealXRayMaterial(0x7dd3fc, 0.45) }
              );
              root.add(leftLungPivot, rightLungPivot, trachea);

              // 4. Real Human Stomach (translucent so celiac plexus behind it is visible)
              const realStomach = pickAnatomyParts(
                viscSys,
                /^Stomach$/i,
                {
                  exclude: /artery|vein|nerve|ligament/i,
                  material: makeRealOrganMaterial(0xfb923c, { emissive: 0x9a3412, opacity: 0.28, shininess: 65 }),
                }
              );
              const { pivot: stomachPivot, center: stomachCenter } = wrapInCenterPivot(
                realStomach,
                BODY_LANDMARKS.STOMACH
              );
              root.add(stomachPivot);

              // 5. Real Thoracic Diaphragm Muscle (centered pivot for 2cm drop vs flat spasm)
              const realDiaphragm = pickAnatomyParts(
                muscSys,
                /diaphragm/i,
                {
                  exclude: /pelvic|urogenital|ligament/i,
                  material: makeRealMuscleMaterial(0xdc2626, 0.88),
                }
              );
              const { pivot: diaphragmPivot, center: diaphragmCenter } = wrapInCenterPivot(
                realDiaphragm,
                new THREE.Vector3(0, 1.18, 0.01)
              );
              root.add(diaphragmPivot);

              // 6. Real Nervous System (Celiac, Phrenic, Vagus) + Glowing Celiac Plexus Hub
              const realNerves = pickAnatomyParts(
                nervSys,
                /celiac|phrenic|vagus/i,
                {
                  exclude: /artery|vein|lymph/i,
                  material: makeRealOrganMaterial(0xfacc15, { emissive: 0xca8a04, opacity: 0.85, shininess: 85 }),
                }
              );
              root.add(realNerves);

              const celiacHubPos = new THREE.Vector3(0.01, stomachCenter.y - 0.01, -0.015);
              const celiacHubMat = makeGlowMaterial(0xfacc15, 1.2);
              const celiacHub = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), celiacHubMat);
              celiacHub.scale.set(1.3, 0.85, 0.7);
              celiacHub.position.copy(celiacHubPos);
              root.add(celiacHub);

              // 7. Kinetic Micro-Physics Overlays: Impact Shockwave, Nerve Sparks, Air/CO2 Flow
              const shockwaveMat = makeGlowMaterial(0xf59e0b, 1.5);
              shockwaveMat.transparent = true;
              shockwaveMat.opacity = 0;
              const shockwaveRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.045, 0.004, 12, 32),
                shockwaveMat
              );
              shockwaveRing.position.set(0.01, 1.09, 0.09);
              root.add(shockwaveRing);

              const vacuumRingMat = makeGlowMaterial(0x22d3ee, 1.3);
              vacuumRingMat.transparent = true;
              vacuumRingMat.opacity = 0;
              const vacuumRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.11, 0.0035, 10, 36),
                vacuumRingMat
              );
              vacuumRing.rotation.x = Math.PI / 2;
              vacuumRing.position.set(0, 1.26, 0.01);
              root.add(vacuumRing);

              // Nerve spark curves: Celiac Plexus -> Left & Right Diaphragm
              const nerveLeftCurve = new THREE.CatmullRomCurve3([
                celiacHubPos.clone(),
                new THREE.Vector3(0.045, 1.11, 0.0),
                new THREE.Vector3(0.07, 1.16, 0.01),
                new THREE.Vector3(0.08, diaphragmCenter.y + 0.02, 0.01),
              ]);
              const nerveRightCurve = new THREE.CatmullRomCurve3([
                celiacHubPos.clone(),
                new THREE.Vector3(-0.045, 1.11, 0.0),
                new THREE.Vector3(-0.07, 1.16, 0.01),
                new THREE.Vector3(-0.08, diaphragmCenter.y + 0.02, 0.01),
              ]);
              const nerveSparksL = createCurveFlowParticles(nerveLeftCurve, 36, {
                color: 0xfef08a,
                emissive: 0xf59e0b,
                radius: 0.0042,
                jitter: 0.005,
              });
              const nerveSparksR = createCurveFlowParticles(nerveRightCurve, 36, {
                color: 0xfef08a,
                emissive: 0xf59e0b,
                radius: 0.0042,
                jitter: 0.005,
              });
              root.add(nerveSparksL.mesh, nerveSparksR.mesh);

              // Air / O2 / CO2 particles flowing through trachea into left & right lungs
              const airLeftCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 1.54, 0.015),
                new THREE.Vector3(0, 1.42, 0.015),
                new THREE.Vector3(0.04, 1.36, 0.01),
                leftLungCenter.clone(),
              ]);
              const airRightCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 1.54, 0.015),
                new THREE.Vector3(0, 1.42, 0.015),
                new THREE.Vector3(-0.04, 1.36, 0.01),
                rightLungCenter.clone(),
              ]);
              const airFlowL = createCurveFlowParticles(airLeftCurve, 44, {
                color: 0x38bdf8,
                emissive: 0x0284c7,
                radius: 0.0048,
                jitter: 0.008,
              });
              const airFlowR = createCurveFlowParticles(airRightCurve, 44, {
                color: 0x38bdf8,
                emissive: 0x0284c7,
                radius: 0.0048,
                jitter: 0.008,
              });
              root.add(airFlowL.mesh, airFlowR.mesh);

              const torsoTarget = new THREE.Vector3(0, 1.22, 0.01);
              const stomachTarget = new THREE.Vector3(0.01, 1.09, 0.01);
              const diaphragmTarget = new THREE.Vector3(0, 1.17, 0.01);
              const chestTarget = new THREE.Vector3(0, 1.31, 0.01);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat (accelerates during hypoxic CO2 spike on lines 4-5)
                  const hr = li === 5 ? 7.6 : li === 4 ? 6.4 : 4.8;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.095 * (lub + dub));

                  // Breathing cycle & Diaphragm Spasm state
                  const blowFreeze = li === 0 ? smoothstep(ramp(scT, 1.4, 0.5)) : 0;
                  const releaseAmt = li === 6 ? smoothstep(ramp(scT, 0.6, 0.8)) : li === 7 ? 1 : 0;
                  const isLocked = (li === 0 && blowFreeze > 0.5) || (li >= 1 && li <= 5) || (li === 6 && releaseAmt < 0.5);

                  const breathWave = Math.sin(t * 3.0);
                  let diaphDrop = 0;
                  let diaphFlat = 0;
                  let lungExpand = 0;

                  if (li === 0) {
                    diaphDrop = lerp(breathWave * 0.016, 0.004, blowFreeze);
                    diaphFlat = blowFreeze * 0.6;
                    lungExpand = lerp(0.045 * (0.5 + 0.5 * breathWave), 0.01, blowFreeze);
                  } else if (li >= 1 && li <= 5) {
                    const tremor = Math.sin(t * 44) * 0.0025;
                    diaphDrop = 0.008 + tremor;
                    diaphFlat = 0.9;
                    lungExpand = 0.005;
                  } else if (li === 6) {
                    const deepInhale = releaseAmt * 0.07;
                    diaphDrop = lerp(0.008, -0.026, releaseAmt);
                    diaphFlat = lerp(0.9, 0.0, releaseAmt);
                    lungExpand = lerp(0.005, deepInhale, releaseAmt);
                  } else {
                    const loopU = smoothstep(ramp(scT, 0, 1.5));
                    diaphDrop = lerp(-0.022, breathWave * 0.016, loopU);
                    diaphFlat = 0;
                    lungExpand = lerp(0.06, 0.045 * (0.5 + 0.5 * breathWave), loopU);
                  }

                  diaphragmPivot.position.y = diaphragmCenter.y + diaphDrop;
                  diaphragmPivot.scale.set(1 + diaphFlat * 0.06, 1 - diaphFlat * 0.35, 1 + diaphFlat * 0.06);
                  leftLungPivot.scale.setScalar(1 + lungExpand);
                  rightLungPivot.scale.setScalar(1 + lungExpand);

                  // Color states: Diaphragm spasm crimson vs healthy; Lungs hypoxic purple vs oxygenated cyan
                  const diaphCol = isLocked ? 0xef4444 : 0xdc2626;
                  const diaphEm = isLocked ? 0x991b1b : 0x5c0b16;
                  setGroupPhongState(realDiaphragm, {
                    color: diaphCol,
                    emissive: diaphEm,
                    emissiveIntensity: isLocked ? 0.45 + 0.2 * Math.sin(t * 28) : 0.22,
                  });

                  const hypoxiaAmt = li === 5 ? smoothstep(ramp(scT, 0.2, 1.2)) : li === 6 ? 1 - releaseAmt : 0;
                  const lungCol = hypoxiaAmt > 0.3 ? 0xa855f7 : 0x38bdf8;
                  const lungEm = hypoxiaAmt > 0.3 ? 0x6b21a8 : 0x0369a1;
                  setGroupPhongState(leftLung, { color: lungCol, emissive: lungEm, opacity: 0.42 + hypoxiaAmt * 0.14 });
                  setGroupPhongState(rightLung, { color: lungCol, emissive: lungEm, opacity: 0.42 + hypoxiaAmt * 0.14 });

                  // Impact shockwave ring (Line 0 blow & Line 1 slam into celiac plexus)
                  if (li === 0 && scT > 1.1 && scT < 2.8) {
                    const u = (scT - 1.1) / 1.7;
                    shockwaveRing.visible = true;
                    shockwaveRing.position.set(0.01, 1.09, lerp(0.16, -0.01, u));
                    shockwaveRing.scale.setScalar(0.6 + u * 2.2);
                    shockwaveMat.opacity = (1 - u) * 0.9;
                  } else if (li === 1) {
                    const u = (scT * 0.85) % 1;
                    shockwaveRing.visible = true;
                    shockwaveRing.position.set(0.01, stomachCenter.y, lerp(0.12, -0.015, u));
                    shockwaveRing.scale.setScalar(0.5 + u * 1.9);
                    shockwaveMat.opacity = (1 - u) * 0.85;
                  } else {
                    shockwaveRing.visible = false;
                  }

                  // Celiac Plexus flare & upward nerve sparks (Lines 1-3)
                  const nerveActive = li >= 1 && li <= 3;
                  celiacHub.scale.setScalar(nerveActive ? 1.2 + 0.35 * Math.sin(t * 18) : 0.75);
                  celiacHubMat.emissiveIntensity = nerveActive ? 1.8 : 0.5;
                  nerveSparksL.mesh.visible = nerveActive;
                  nerveSparksR.mesh.visible = nerveActive;
                  if (nerveActive) {
                    const sparkSpeed = li === 2 ? 0.85 : 0.42;
                    nerveSparksL.update(t, sparkSpeed, false, 1);
                    nerveSparksR.update(t, sparkSpeed, false, 1);
                  }

                  // Chest vacuum ring (Lines 4 & 6)
                  vacuumRing.visible = li === 4 || li === 6;
                  if (vacuumRing.visible) {
                    const vacCol = li === 4 ? 0xf43f5e : 0x22d3ee;
                    vacuumRingMat.color.setHex(vacCol);
                    vacuumRingMat.emissive.setHex(vacCol);
                    vacuumRingMat.opacity = li === 4 ? 0.55 * (1 - ramp(scT, 0.5, 1.5)) : 0.7 * releaseAmt;
                    vacuumRing.scale.setScalar(li === 4 ? lerp(1.1, 0.65, ramp(scT, 0.3, 1.4)) : lerp(0.7, 1.2, releaseAmt));
                  }

                  // Air / CO2 particle flow
                  const airSpeed =
                    li === 0 ? lerp(0.45, 0.02, blowFreeze) :
                    li >= 1 && li <= 4 ? 0.015 :
                    li === 5 ? 0.06 :
                    li === 6 ? lerp(0.02, 0.75, releaseAmt) :
                    0.45;
                  const airColor = hypoxiaAmt > 0.3 ? 0xc084fc : 0x38bdf8;
                  airFlowL.mat.color.setHex(airColor);
                  airFlowR.mat.color.setHex(airColor);
                  airFlowL.update(t, airSpeed, li === 5, 1);
                  airFlowR.update(t, airSpeed, li === 5, 1);

                  // Dynamic medical accent lighting
                  lights.accent.color.setHex(
                    li === 1 || li === 2 ? 0xfacc15 :
                    li === 3 || li === 4 ? 0xef4444 :
                    li === 5 ? 0xa855f7 :
                    0x22d3ee
                  );
                  lights.accent.intensity = li === 2 || li === 6 ? 2.6 : 1.8;

                  // Smooth camera choreography (loops seamlessly back to Frame 1 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, torsoTarget, {
                      azimuth: -0.28 + scT * 0.09,
                      elevation: 0.12,
                      distance: 0.92,
                      shakeAmp: blowFreeze > 0.1 && blowFreeze < 0.9 ? 0.004 : 0,
                      t,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(torsoTarget, stomachTarget, u), {
                      azimuth: lerp(0.12, -0.35, u) + scT * 0.06,
                      elevation: lerp(0.12, 0.06, u),
                      distance: lerp(0.92, 0.56, u),
                    });
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(stomachTarget, diaphragmTarget, u), {
                      azimuth: lerp(-0.1, 0.25, u),
                      elevation: lerp(0.06, 0.14, u),
                      distance: lerp(0.56, 0.66, u),
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, diaphragmTarget, {
                      azimuth: 0.25 - scT * 0.08,
                      elevation: 0.08,
                      distance: 0.6,
                      shakeAmp: 0.002,
                      t,
                    });
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, chestTarget, {
                      azimuth: -0.15 + scT * 0.08,
                      elevation: 0.14,
                      distance: 0.72,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, chestTarget, {
                      azimuth: 0.2 - scT * 0.08,
                      elevation: 0.16,
                      distance: 0.58,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, torsoTarget, {
                      azimuth: -0.18 + scT * 0.08,
                      elevation: 0.1,
                      distance: lerp(0.58, 0.78, releaseAmt),
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(camera, torsoTarget, {
                      azimuth: lerp(0.14, -0.28, u),
                      elevation: lerp(0.1, 0.12, u),
                      distance: lerp(0.78, 0.92, u),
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
  id: "e137",
  component: EpisodeE137,
  flags: { progress: true, chapters: true },
};

export default def;
