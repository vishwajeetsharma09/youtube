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
  { label: "COLD LOCKS BLOOD OUT", color: "#38bdf8" },
  { label: "ARTERIOLE RINGS CLAMP", color: "#f59e0b" },
  { label: "O2 STARVED: FLUID LEAKS", color: "#a855f7" },
  { label: "28°F ICE CRYSTALS", color: "#67e8f9" },
  { label: "BRAIN SAVES 98.6°F CORE", color: "#fb7185" },
  { label: "SLOW THAW SHREDS WALLS", color: "#f97316" },
  { label: "RUBBING DRIVES ICE", color: "#ef4444" },
  { label: "THAW SLOWLY OR RUB?", color: "#38bdf8" },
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

const EpisodeE124: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#0d172a"
            setup={async (scene) => {
              const [skelSys, muscSys, cardioSys, viscSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skeleton: Left arm/hand bones + light X-ray upper torso/skull
              const armBones = pickAnatomyParts(
                skelSys,
                /^(Humerus|Radius|Ulna)\.l$/i,
                { material: makeRealBoneMaterial(0.92) }
              );
              const handBones = pickAnatomyParts(
                skelSys,
                /(metacarpal|phalanx.*(index|second|middle|third)).*\.l$/i,
                { exclude: /foot|toe|hallux/i, material: makeRealBoneMaterial(0.95) }
              );
              const upperTorsoBones = pickAnatomyParts(
                skelSys,
                /^(First|Third|Fifth|Seventh) rib\.[lr]$|^Sternum$|^Clavicle\.l$|^Frontal bone$|^Parietal bone\.[lr]$|^Occipital bone$|^Mandible$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.2) }
              );
              root.add(armBones, handBones, upperTorsoBones);

              // 2. Lean Translucent Left Arm Muscles
              const armMuscles = pickAnatomyParts(
                muscSys,
                /^(Biceps brachii|Brachioradialis|Flexor carpi radialis|Extensor digitorum muscle)\.l$/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.14) }
              );
              root.add(armMuscles);

              // 3. Real Heart & Lungs (centered pivots for beating & breathing)
              const heartMat = makeRealOrganMaterial(0xe11d48, {
                emissive: 0x881337,
                shininess: 72,
              });
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|coronary|aortic|pulmonary trunk/i,
                { exclude: /lobar|segmental|apical/i, material: heartMat }
              );
              const { pivot: heartPivot, center: heartCenter } = wrapInCenterPivot(
                realHeart,
                BODY_LANDMARKS.CHEST_HEART
              );
              root.add(heartPivot);

              const lungMat = makeRealOrganMaterial(0xfb7185, {
                emissive: 0x9f1239,
                opacity: 0.42,
                shininess: 48,
              });
              const realLungs = pickAnatomyParts(viscSys, /lung|lobe of.*lung/i, {
                exclude: /bronch|artery|vein|lymph|nerve/i,
                material: lungMat,
              });
              const { pivot: lungsPivot } = wrapInCenterPivot(
                realLungs,
                BODY_LANDMARKS.LUNGS_CENTER
              );
              root.add(lungsPivot);

              // Real Arm Arteries & Veins
              const armArteries = pickAnatomyParts(
                cardioSys,
                /(subclavian|axillary|brachial|radial|ulnar).*artery.*\.l$|^Aorta$/i,
                {
                  exclude: /muscular|perforating|recurrent/i,
                  material: makeRealOrganMaterial(0xef4444, {
                    emissive: 0x991b1b,
                    opacity: 0.68,
                  }),
                }
              );
              const armVeins = pickAnatomyParts(
                cardioSys,
                /(cephalic|basilic|brachial|radial|ulnar).*vein.*\.l$/i,
                {
                  exclude: /muscular|perforating|recurrent/i,
                  material: makeRealOrganMaterial(0x3b82f6, {
                    emissive: 0x1e3a8a,
                    opacity: 0.52,
                  }),
                }
              );
              root.add(armArteries, armVeins);

              // 4. Real Brain & Spinal Cord (nervous.glb)
              const brainMat = makeRealOrganMaterial(0xf472b6, {
                emissive: 0x9d174d,
                shininess: 58,
              });
              const realBrain = pickAnatomyParts(
                nervSys,
                /gyrus|gyri|lobe|cerebell|pons|medulla|brainstem|cerebr/i,
                {
                  exclude:
                    /artery|vein|sinus|ganglion|plexus|nerve|root|ramus|rami|ventricle|dura|pia|arachnoid|tract/i,
                  material: brainMat,
                }
              );
              const { pivot: brainPivot, center: brainCenter } = wrapInCenterPivot(
                realBrain,
                BODY_LANDMARKS.HEAD_BRAIN
              );
              root.add(brainPivot);

              const spinalCord = pickAnatomyParts(nervSys, /spinal cord|medulla spinalis/i, {
                material: makeRealOrganMaterial(0xfbbf24, {
                  emissive: 0xd97706,
                  opacity: 0.68,
                }),
              });
              root.add(spinalCord);

              // 5. Measure Real Hand & Wrist Coordinates for Micro-Cutaway Capillary & Ice
              const { box: handBox, center: measuredHandCenter } = measureAnatomyGroup(handBones);
              const hasHand = handBox.min.y < handBox.max.y;
              const wristPos = hasHand
                ? new THREE.Vector3(measuredHandCenter.x - 0.01, handBox.max.y + 0.01, measuredHandCenter.z)
                : new THREE.Vector3(0.32, 0.85, 0.02);
              const fingerTipPos = hasHand
                ? new THREE.Vector3(measuredHandCenter.x + 0.015, handBox.min.y + 0.018, measuredHandCenter.z + 0.01)
                : new THREE.Vector3(0.35, 0.71, 0.03);
              const sphincterPos = new THREE.Vector3().lerpVectors(wristPos, fingerTipPos, 0.68);

              // Translucent capillary cutaway vessel from wrist to fingertip
              const vesselCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.22, 1.38, 0.0),
                new THREE.Vector3(0.28, 1.12, 0.01),
                wristPos,
                sphincterPos,
                fingerTipPos,
              ]);
              const capillaryCutawayCurve = new THREE.CatmullRomCurve3([
                wristPos.clone(),
                sphincterPos.clone(),
                fingerTipPos.clone(),
              ]);
              const vesselWallMat = makeRealXRayMaterial(0x38bdf8, 0.34);
              const vesselWall = new THREE.Mesh(
                new THREE.TubeGeometry(capillaryCutawayCurve, 28, 0.0085, 14, false),
                vesselWallMat
              );
              root.add(vesselWall);

              // 6. Smooth Muscle Sphincter Rings clamping shut just before fingertip capillary
              const sphincterMat = makeTissueMaterial(0xf59e0b, {
                emissive: 0xd97706,
                emissiveIntensity: 0.42,
              });
              const sphincterGroup = new THREE.Group();
              sphincterGroup.position.copy(sphincterPos);
              sphincterGroup.lookAt(fingerTipPos);
              const sphRings: THREE.Mesh[] = [];
              for (const zOff of [-0.007, 0.007]) {
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.011, 0.0032, 12, 24),
                  sphincterMat
                );
                ring.position.z = zOff;
                sphincterGroup.add(ring);
                sphRings.push(ring);
              }
              root.add(sphincterGroup);

              // 7. Blood Flow Particles (warm-to-cold retreating down wrist) & Sympathetic Nerve Sparks
              const rbcFlow = createCurveFlowParticles(vesselCurve, 85, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0046,
                discShape: true,
                jitter: 0.004,
              });
              root.add(rbcFlow.mesh);

              const nerveCurve = new THREE.CatmullRomCurve3([
                brainCenter.clone(),
                new THREE.Vector3(0.02, 1.44, -0.02),
                new THREE.Vector3(0.18, 1.38, 0.0),
                wristPos.clone(),
                sphincterPos.clone(),
              ]);
              const nerveSparks = createCurveFlowParticles(nerveCurve, 42, {
                color: 0xfacc15,
                emissive: 0xf59e0b,
                radius: 0.0055,
                jitter: 0.005,
              });
              root.add(nerveSparks.mesh);

              // 8. Fingertip Cells (turn purple when oxygen-starved) & Leaking Fluid Droplets
              const cellGroup = new THREE.Group();
              cellGroup.position.copy(fingerTipPos);
              root.add(cellGroup);

              const cellMat = makeTissueMaterial(0xfda4af, {
                emissive: 0x9f1239,
                emissiveIntensity: 0.25,
                opacity: 0.9,
              });
              const cells: Array<{ mesh: THREE.Mesh; base: THREE.Vector3 }> = [];
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * Math.PI * 2;
                const r = 0.015 + (i % 3) * 0.006;
                const yOff = ((i % 5) - 2) * 0.008;
                const base = new THREE.Vector3(Math.cos(a) * r, yOff, Math.sin(a) * r);
                const cell = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 12, 10), cellMat);
                cell.position.copy(base);
                cellGroup.add(cell);
                cells.push({ mesh: cell, base });
              }

              const leakMat = makeGlowMaterial(0x818cf8, 1.1);
              const leakDrops: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; phase: number }> = [];
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * Math.PI * 2 + 0.3;
                const dir = new THREE.Vector3(Math.cos(a), ((i % 3) - 1) * 0.4, Math.sin(a)).normalize();
                const drop = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 8), leakMat);
                drop.visible = false;
                cellGroup.add(drop);
                leakDrops.push({ mesh: drop, dir, phase: i / 14 });
              }

              // 9. Razor Ice Crystals sprouting between cells & shredding membranes
              const iceMat = makeTissueMaterial(0xe0f2fe, {
                emissive: 0x38bdf8,
                emissiveIntensity: 0.65,
                roughness: 0.1,
                opacity: 0.88,
              });
              const iceCrystals: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; base: THREE.Vector3 }> = [];
              for (let i = 0; i < 18; i++) {
                const a = (i / 18) * Math.PI * 2;
                const dir = new THREE.Vector3(Math.cos(a), ((i % 4) - 1.5) * 0.35, Math.sin(a)).normalize();
                const base = dir.clone().multiplyScalar(0.011);
                const shardGeo = new THREE.OctahedronGeometry(0.0055, 0);
                shardGeo.scale(0.32, 2.2, 0.32);
                const shard = new THREE.Mesh(shardGeo, iceMat);
                shard.position.copy(base);
                shard.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
                shard.visible = false;
                cellGroup.add(shard);
                iceCrystals.push({ mesh: shard, dir, base });
              }

              // 10. Core 98.6°F Heat Aura in Chest (Line 4)
              const coreHeatMat = makeRealXRayMaterial(0xfb7185, 0.0);
              const coreHeatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), coreHeatMat);
              coreHeatGlow.position.copy(heartCenter);
              root.add(coreHeatGlow);

              // Camera landmarks
              const hookTarget = new THREE.Vector3(0.22, 1.02, 0.02);
              const brainChestTarget = new THREE.Vector3(0.12, 1.32, 0.02);
              const warmColor = new THREE.Color(0xf43f5e);
              const coldColor = new THREE.Color(0x38bdf8);
              const healthyCellCol = new THREE.Color(0xfda4af);
              const hypoxicCellCol = new THREE.Color(0x7c3aed);
              const dangerCellCol = new THREE.Color(0xef4444);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat & Lung Expansion (active from Frame 1)
                  const hr = li === 4 ? 7.4 : li === 0 || li === 7 ? 5.6 : 4.4;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.55;
                  heartPivot.scale.setScalar(1 + 0.11 * (lub + dub));

                  const breath = 1 + 0.045 * Math.sin(t * 2.6);
                  lungsPivot.scale.set(breath, 1 + (breath - 1) * 0.6, breath);

                  // Sphincter clamp intensity
                  let clampAmt = 0.25;
                  if (li === 0) clampAmt = 0.25 + 0.15 * Math.sin(t * 3.5);
                  else if (li === 1) clampAmt = lerp(0.25, 0.95, smoothstep(ramp(scT, 0.2, 1.1)));
                  else if (li >= 2 && li <= 6) clampAmt = 0.95;
                  else if (li === 7) clampAmt = lerp(0.95, 0.25, smoothstep(ramp(scT, 0.4, 1.8)));

                  const ringScale = lerp(1.15, 0.42, clampAmt);
                  for (const r of sphRings) r.scale.setScalar(ringScale);
                  sphincterMat.color.setHex(clampAmt > 0.7 ? 0xef4444 : 0xf59e0b);

                  // Blood flow: forced backward down wrist on Line 0, blocked on Lines 1-6, loops on Line 7
                  const reverseBlood = li === 0 || li === 7;
                  const bloodSpeed = li === 0 || li === 7 ? 0.24 : li === 4 ? 0.08 : 0.035;
                  rbcFlow.update(t, bloodSpeed, reverseBlood, 1.0);
                  const coldMix = li === 0 ? 0.45 : li >= 1 && li <= 6 ? 0.85 : lerp(0.85, 0.45, ramp(scT, 0.4, 1.8));
                  rbcFlow.mat.color.copy(warmColor).lerp(coldColor, coldMix);
                  rbcFlow.mat.emissive.copy(warmColor).lerp(coldColor, coldMix);

                  // Hypoxic purple shift (Line 2+) & mechanical rub damage (Line 6)
                  const hypoxia = li === 2 ? smoothstep(ramp(scT, 0.15, 1.2)) : li >= 3 && li <= 6 ? 1 : li === 7 ? lerp(1, 0, ramp(scT, 0, 1.2)) : 0;
                  const rubAmt = li === 6 ? smoothstep(ramp(scT, 0.15, 0.9)) : 0;
                  cellMat.color.copy(healthyCellCol).lerp(hypoxicCellCol, hypoxia);
                  if (rubAmt > 0.02) {
                    const flash = 0.5 + 0.5 * Math.sin(t * 22);
                    cellMat.color.lerp(dangerCellCol, rubAmt * flash);
                  }
                  for (let i = 0; i < cells.length; i++) {
                    const c = cells[i];
                    const jitter = rubAmt * Math.sin(t * 28 + i) * 0.0028;
                    c.mesh.position.set(c.base.x + jitter, c.base.y, c.base.z - jitter);
                    c.mesh.scale.setScalar(1 - hypoxia * 0.16);
                  }

                  // Fluid leak droplets (Line 2 & Line 3)
                  const leakActive = li === 2 || li === 3;
                  for (const d of leakDrops) {
                    d.mesh.visible = leakActive;
                    if (leakActive) {
                      const u = (t * 0.65 + d.phase) % 1;
                      d.mesh.position.copy(d.dir).multiplyScalar(0.007 + u * 0.022);
                      d.mesh.scale.setScalar(1 - u * 0.5);
                    }
                  }

                  // Ice crystals: sprout on Line 3, grow on Line 5, saw through cells on Line 6
                  let iceScale = 0;
                  if (li === 3) iceScale = smoothstep(ramp(scT, 0.2, 1.4));
                  else if (li === 4) iceScale = 0.9;
                  else if (li === 5) iceScale = lerp(0.9, 1.65, smoothstep(ramp(scT, 0.15, 1.4)));
                  else if (li === 6) iceScale = 1.65;
                  else if (li === 7) iceScale = lerp(1.4, 0, ramp(scT, 0, 1.1));

                  for (let i = 0; i < iceCrystals.length; i++) {
                    const ic = iceCrystals[i];
                    ic.mesh.visible = iceScale > 0.02;
                    if (ic.mesh.visible) {
                      const saw = rubAmt * Math.sin(t * 24 + i * 0.7) * 0.006;
                      ic.mesh.position.copy(ic.base).addScaledVector(ic.dir, saw);
                      ic.mesh.scale.setScalar(iceScale);
                    }
                  }

                  // Vessel wall shred flash on Lines 5-6
                  const shred = li === 5 || li === 6 ? 0.5 + 0.5 * Math.sin(t * 16) : 0;
                  vesselWallMat.color.setHex(shred > 0.35 ? 0xef4444 : 0x38bdf8);
                  vesselWallMat.emissive.setHex(shred > 0.35 ? 0xdc2626 : 0x0284c7);

                  // Brain & Sympathetic Nerve Sparks + Core 98.6°F Glow (Line 4)
                  const brainActive = li === 4;
                  nerveSparks.mesh.visible = brainActive;
                  if (brainActive) nerveSparks.update(t, 0.55, false, 1.0);
                  brainPivot.scale.setScalar(1 + (brainActive ? 0.04 * Math.sin(t * 8) : 0));
                  coreHeatMat.opacity = brainActive ? 0.24 + 0.08 * Math.sin(t * 5) : 0;
                  coreHeatGlow.visible = brainActive;

                  // Accent lighting
                  lights.accent.color.setHex(
                    li === 6 ? 0xef4444 : li === 4 ? 0xfb7185 : li === 2 ? 0xa855f7 : 0x38bdf8
                  );
                  lights.accent.intensity = li === 4 || li === 6 ? 2.8 : 2.0;

                  // Camera choreography with seamless Frame-1 loop on Line 7
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, hookTarget, {
                      azimuth: -0.38 + scT * 0.1,
                      elevation: 0.12,
                      distance: 1.35,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.3));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(hookTarget, sphincterPos, u), {
                      azimuth: lerp(-0.1, 0.25, u),
                      elevation: lerp(0.12, 0.08, u),
                      distance: lerp(1.35, 0.24, u),
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, fingerTipPos, {
                      azimuth: 0.25 + scT * 0.14,
                      elevation: 0.08,
                      distance: 0.22,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, fingerTipPos, {
                      azimuth: 0.85 - scT * 0.12,
                      elevation: 0.1,
                      distance: 0.2,
                    });
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(fingerTipPos, brainChestTarget, u),
                      {
                        azimuth: lerp(0.35, -0.25 + scT * 0.08, u),
                        elevation: 0.11,
                        distance: lerp(0.24, 1.15, u),
                      }
                    );
                  } else if (li === 5) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(brainChestTarget, fingerTipPos, u),
                      {
                        azimuth: lerp(-0.1, 0.4 + scT * 0.1, u),
                        elevation: 0.08,
                        distance: lerp(1.15, 0.22, u),
                      }
                    );
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, fingerTipPos, {
                      azimuth: 0.65 + Math.sin(scT * 2.5) * 0.18,
                      elevation: 0.09,
                      distance: 0.21,
                      shakeAmp: 0.0035,
                      t,
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.2));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(fingerTipPos, hookTarget, u), {
                      azimuth: lerp(0.5, -0.38, u),
                      elevation: lerp(0.09, 0.12, u),
                      distance: lerp(0.24, 1.35, u),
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
  id: "e124",
  component: EpisodeE124,
  flags: { progress: true, chapters: true },
};

export default def;
