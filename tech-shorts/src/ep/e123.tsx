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
  { label: "DOUBLE BRAIN SLAM", color: "#fb7185" },
  { label: "COUP: FRONT IMPACT", color: "#38bdf8" },
  { label: "50 MS REBOUND SLAM", color: "#f59e0b" },
  { label: "BONY RIDGE BRUISING", color: "#ef4444" },
  { label: "AXON WIRES STRETCH", color: "#facc15" },
  { label: "K+ & CA2+ ION LEAK", color: "#a855f7" },
  { label: "SIGNAL SHUTDOWN", color: "#ef4444" },
  { label: "SECOND HIT RISK?", color: "#38bdf8" },
];

const EpisodeE123: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#13091a"
            setup={async (scene) => {
              const [skelSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skull & Cervical Spine (skeletal.glb)
              const skullGroup = new THREE.Group();
              root.add(skullGroup);

              const skullXRayMat = makeRealXRayMaterial(0xcbd5e1, 0.24);
              const skullVault = pickAnatomyParts(
                skelSys,
                /^(Parietal bone\.[lr]|Occipital bone|Temporal bone\.[lr]|Zygomatic bone\.[lr]|Maxilla\.[lr]|Nasal bone\.[lr]|Mandible)$/i,
                { material: skullXRayMat }
              );

              const ridgeMat = makeRealBoneMaterial(0.32);
              ridgeMat.transparent = true;
              ridgeMat.depthWrite = false;
              const frontRidges = pickAnatomyParts(
                skelSys,
                /^(Frontal bone|Sphenoid bone|Ethmoid bone)$/i,
                { material: ridgeMat }
              );

              const neckBones = pickAnatomyParts(
                skelSys,
                /^(Atlas|Axis|Cervical vertebra.*|First rib\.[lr]|Clavicle\.[lr])$/i,
                { material: makeRealBoneMaterial(0.62) }
              );
              skullGroup.add(skullVault, frontRidges);
              root.add(neckBones);

              // 2. Real Human Brain & Spinal Cord (nervous.glb) wrapped in Box3 center pivot
              const brainMat = makeRealOrganMaterial(0xf472b6, {
                emissive: 0x9d174d,
                shininess: 58,
              });
              const realBrain = pickAnatomyParts(
                nervSys,
                /gyrus|gyri|lobe|cerebell|pons|medulla|midbrain|brainstem|corpus callosum|thalamus|hippocampus|insula|cuneus|precuneus|operculum|cerebr/i,
                {
                  exclude:
                    /artery|vein|sinus|ganglion|plexus|spinal nerve|cranial nerve|root|ramus|rami|cauda|ventricle|choroid|dura|pia|arachnoid|falx|tentorium|tract|fasciculus|peduncle|nucleus|nuclei/i,
                  material: brainMat,
                }
              );

              const { center: measuredCenter } = measureAnatomyGroup(realBrain);
              const brainCenter =
                measuredCenter.lengthSq() > 0.01
                  ? measuredCenter
                  : BODY_LANDMARKS.HEAD_BRAIN.clone();

              const brainPivot = new THREE.Group();
              brainPivot.position.copy(brainCenter);
              realBrain.position.sub(brainCenter);
              brainPivot.add(realBrain);
              root.add(brainPivot);

              const spinalCord = pickAnatomyParts(nervSys, /spinal cord|medulla spinalis/i, {
                material: makeRealOrganMaterial(0xfbbf24, {
                  emissive: 0xd97706,
                  opacity: 0.72,
                }),
              });
              root.add(spinalCord);

              // 3. Blue CSF Fluid Cushion Halo around Brain
              const csfMat = makeRealXRayMaterial(0x38bdf8, 0.16);
              const csfShell = new THREE.Mesh(new THREE.SphereGeometry(0.088, 28, 22), csfMat);
              csfShell.scale.set(0.88, 0.82, 1.06);
              csfShell.position.copy(brainCenter);
              root.add(csfShell);

              // 4. Impact Shockwave Rings & Contusion Bruises (Coup & Contrecoup)
              const frontImpactMat = makeGlowMaterial(0x38bdf8, 1.5);
              const frontImpactRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.042, 0.0032, 10, 28),
                frontImpactMat
              );
              frontImpactRing.position.set(brainCenter.x, brainCenter.y + 0.01, brainCenter.z + 0.082);
              frontImpactRing.visible = false;
              root.add(frontImpactRing);

              const backImpactMat = makeGlowMaterial(0xf59e0b, 1.5);
              const backImpactRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.042, 0.0032, 10, 28),
                backImpactMat
              );
              backImpactRing.position.set(brainCenter.x, brainCenter.y + 0.005, brainCenter.z - 0.082);
              backImpactRing.visible = false;
              root.add(backImpactRing);

              const bruiseMat = makeTissueMaterial(0xbe123c, {
                emissive: 0x9f1239,
                emissiveIntensity: 0.7,
                opacity: 0.82,
              });
              const frontBruise = new THREE.Mesh(new THREE.SphereGeometry(0.022, 18, 14), bruiseMat);
              frontBruise.scale.set(1.2, 0.8, 0.55);
              frontBruise.position.set(0, 0.005, 0.072);
              frontBruise.visible = false;

              const backBruise = new THREE.Mesh(new THREE.SphereGeometry(0.024, 18, 14), bruiseMat);
              backBruise.scale.set(1.2, 0.85, 0.55);
              backBruise.position.set(0, 0.0, -0.075);
              backBruise.visible = false;
              brainPivot.add(frontBruise, backBruise);

              // 5. Macro Yellow Nerve Wires (Axons) + Ion Leak + Electrical Signals inside Brain Core
              const axonGroup = new THREE.Group();
              axonGroup.position.copy(brainCenter);
              root.add(axonGroup);

              const axonMat = makeGlowMaterial(0xfacc15, 0.9);
              const axonPaths = [
                new THREE.CatmullRomCurve3([
                  new THREE.Vector3(-0.048, 0.012, -0.01),
                  new THREE.Vector3(-0.016, 0.015, 0.006),
                  new THREE.Vector3(0.018, 0.011, -0.004),
                  new THREE.Vector3(0.048, 0.013, 0.008),
                ]),
                new THREE.CatmullRomCurve3([
                  new THREE.Vector3(-0.046, -0.008, 0.008),
                  new THREE.Vector3(-0.012, -0.004, -0.006),
                  new THREE.Vector3(0.016, -0.009, 0.005),
                  new THREE.Vector3(0.046, -0.006, -0.007),
                ]),
              ];
              const axonMeshes = axonPaths.map((curve) => {
                const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0026, 10, false), axonMat);
                axonGroup.add(m);
                return m;
              });

              const tearRingMat = makeGlowMaterial(0xef4444, 1.4);
              const tearRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.0065, 0.0014, 10, 22),
                tearRingMat
              );
              tearRing.rotation.y = Math.PI / 2;
              tearRing.position.set(0.0, 0.013, 0.0);
              tearRing.visible = false;
              axonGroup.add(tearRing);

              // Electrical signal sparks along main axon
              const signalFlow = createCurveFlowParticles(axonPaths[0], 34, {
                color: 0x22d3ee,
                emissive: 0x06b6d4,
                radius: 0.0024,
                jitter: 0.0015,
              });
              axonGroup.add(signalFlow.mesh);

              // Red potassium (K+) and purple calcium (Ca2+) ion leaks from torn membrane
              const kLeakCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.0, 0.013, 0.0),
                new THREE.Vector3(0.014, 0.028, 0.016),
                new THREE.Vector3(0.032, 0.042, 0.026),
              ]);
              const caLeakCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.0, 0.013, 0.0),
                new THREE.Vector3(-0.016, -0.008, 0.02),
                new THREE.Vector3(-0.032, -0.028, 0.03),
              ]);
              const potassiumFlow = createCurveFlowParticles(kLeakCurve, 44, {
                color: 0xef4444,
                emissive: 0xdc2626,
                radius: 0.0024,
                jitter: 0.009,
              });
              const calciumFlow = createCurveFlowParticles(caLeakCurve, 44, {
                color: 0xa855f7,
                emissive: 0x9333ea,
                radius: 0.0024,
                jitter: 0.009,
              });
              axonGroup.add(potassiumFlow.mesh, calciumFlow.mesh);

              const setBrainOpacity = (opacity: number, emissiveInt: number) => {
                realBrain.traverse((o) => {
                  const mat = (o as THREE.Mesh).material as THREE.MeshPhongMaterial;
                  if (mat) {
                    mat.opacity = opacity;
                    mat.transparent = opacity < 1;
                    mat.depthWrite = opacity >= 1;
                    mat.emissiveIntensity = emissiveInt;
                  }
                });
              };

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // A. Brain Coup-Contrecoup Kinematics (Z-axis slam inside skull)
                  let slamZ = 0;
                  let skullKickZ = 0;
                  let shakeAmp = 0;

                  if (li === 0) {
                    // Immediate 0-2s kinetic hook: double slam!
                    const hit1 = Math.sin(clamp01(scT / 1.45) * Math.PI * 2);
                    const hit2 = Math.sin(clamp01((scT - 1.55) / 1.5) * Math.PI * 2);
                    slamZ = (hit1 * 0.022 + hit2 * 0.02) * (scT < 3.2 ? 1 : 0.3);
                    skullKickZ = Math.sin(clamp01(scT / 0.7) * Math.PI) * 0.012;
                    shakeAmp = scT < 2.2 ? 0.003 : 0;
                  } else if (li === 1) {
                    // Rockets forward into front skull wall
                    const u = smoothstep(ramp(scT, 0.25, 1.3));
                    slamZ = Math.sin(u * Math.PI * 0.55) * 0.024;
                    shakeAmp = u > 0.7 && u < 0.98 ? 0.003 : 0;
                  } else if (li === 2) {
                    // Rebounds backward into occipital wall
                    const u = smoothstep(ramp(scT, 0.15, 0.9));
                    slamZ = lerp(0.022, -0.024, u);
                    shakeAmp = u > 0.75 && u < 0.98 ? 0.0035 : 0;
                  } else if (li === 3) {
                    // Oscillates across sharp front ridges
                    slamZ = Math.sin(scT * 4.5) * 0.014;
                  } else if (li === 7) {
                    // Second-hit warning pulse, then smooth return to Frame 1
                    const pulse = Math.sin(clamp01(scT / 1.4) * Math.PI * 2) * 0.018;
                    const settle = 1 - smoothstep(ramp(scT, 1.8, 1.6));
                    slamZ = pulse * settle;
                  }

                  skullGroup.position.set(0, 0, skullKickZ);
                  brainPivot.position.set(brainCenter.x, brainCenter.y, brainCenter.z + slamZ);
                  const squash = 1 - Math.abs(slamZ) * 2.2;
                  brainPivot.scale.set(1 + Math.abs(slamZ) * 1.4, 1 + Math.abs(slamZ) * 1.1, squash);

                  // B. CSF Blue Fluid Glow & Front Bony Ridge Highlight
                  csfMat.opacity = li === 1 ? 0.34 : li === 0 || li === 2 ? 0.24 : 0.14;
                  csfShell.scale.set(0.88, 0.82, 1.06 + Math.abs(slamZ) * 1.5);

                  const ridgeGlow = li === 3 ? 0.72 + 0.25 * Math.sin(t * 9) : 0.14;
                  frontRidges.traverse((o) => {
                    const mat = (o as THREE.Mesh).material as THREE.MeshPhongMaterial;
                    if (mat) {
                      mat.color.setHex(li === 3 ? 0xf59e0b : 0xeae0cc);
                      mat.emissive.setHex(li === 3 ? 0xd97706 : 0x262018);
                      mat.emissiveIntensity = ridgeGlow;
                      mat.opacity = li === 3 ? 0.82 : 0.32;
                    }
                  });

                  // C. Impact Rings & Contusion Bruises
                  frontImpactRing.visible = (li === 0 && scT < 1.2) || li === 1 || li === 3;
                  backImpactRing.visible = (li === 0 && scT > 0.7 && scT < 2.2) || li === 2 || li === 3;
                  if (frontImpactRing.visible) {
                    const s = 0.7 + ((t * 2.4) % 1) * 0.9;
                    frontImpactRing.scale.setScalar(s);
                  }
                  if (backImpactRing.visible) {
                    const s = 0.7 + ((t * 2.4 + 0.5) % 1) * 0.9;
                    backImpactRing.scale.setScalar(s);
                  }

                  const bruiseAmt =
                    li === 3
                      ? smoothstep(ramp(scT, 0.3, 1.1))
                      : li >= 4 && li <= 6
                        ? 0.55
                        : li === 7
                          ? lerp(0.55, 0, ramp(scT, 1.2, 1.4))
                          : 0;
                  frontBruise.visible = bruiseAmt > 0.05;
                  backBruise.visible = bruiseAmt > 0.05;
                  frontBruise.scale.setScalar(0.5 + bruiseAmt * 0.85);
                  backBruise.scale.setScalar(0.5 + bruiseAmt * 0.85);

                  // D. Brain X-Ray Fade for Macro Nerve Wire View (Lines 4-6)
                  const inAxonMacro = li >= 4 && li <= 6;
                  const brainOpacity = inAxonMacro ? 0.2 : li === 7 ? lerp(0.22, 1.0, ramp(scT, 0.2, 1.2)) : 1.0;
                  const shutdownDim = li === 6 ? lerp(0.22, 0.04, smoothstep(ramp(scT, 0.6, 1.4))) : 0.22;
                  setBrainOpacity(brainOpacity, shutdownDim);

                  // E. Yellow Nerve Wire Stretch, Membrane Tear & Ion Flood
                  axonGroup.visible = li >= 4 || (li === 0 && scT > 0);
                  const stretchAmt =
                    li === 4
                      ? smoothstep(ramp(scT, 0.2, 1.0)) * (0.65 + 0.35 * Math.sin(scT * 4.5))
                      : li === 5
                        ? 0.75
                        : li === 6
                          ? 0.4
                          : 0;
                  axonMeshes.forEach((m, idx) => {
                    m.scale.set(1 + stretchAmt * 0.42, 1 - stretchAmt * 0.22, 1 + idx * 0.05);
                  });
                  axonMat.emissiveIntensity = li === 6 ? lerp(0.9, 0.15, ramp(scT, 0.5, 1.2)) : 0.9;

                  const leakAmt = li === 5 ? smoothstep(ramp(scT, 0.2, 0.9)) : li === 6 ? 1.0 : 0;
                  tearRing.visible = leakAmt > 0.05;
                  tearRing.scale.setScalar(0.6 + leakAmt * 0.75);

                  potassiumFlow.mesh.visible = leakAmt > 0.05;
                  calciumFlow.mesh.visible = leakAmt > 0.05;
                  if (leakAmt > 0.05) {
                    const leakSpeed = li === 5 ? 0.38 : 0.16;
                    potassiumFlow.update(t, leakSpeed, false, 0.8 + leakAmt * 0.7);
                    calciumFlow.update(t, leakSpeed * 0.92, false, 0.8 + leakAmt * 0.7);
                  }

                  // Electrical signals zip smoothly until Line 6 chemical jam shuts them down
                  const sigSpeed =
                    li === 6
                      ? lerp(0.35, 0.01, smoothstep(ramp(scT, 0.3, 1.1)))
                      : li === 7
                        ? lerp(0.05, 0.45, ramp(scT, 1.0, 1.5))
                        : 0.45;
                  signalFlow.update(t, sigSpeed, false, 1);

                  // F. Studio Accent Lighting
                  lights.accent.color.setHex(
                    li === 5 ? 0xa855f7 : li === 3 || li === 6 ? 0xef4444 : li === 4 ? 0xfacc15 : 0x38bdf8
                  );
                  lights.accent.intensity = li === 6 ? lerp(2.6, 0.7, ramp(scT, 0.6, 1.2)) : 2.2;

                  // G. Camera Choreography (0-2s side-3/4 head slam -> macro axon -> seamless Frame 1 loop)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: -0.55 + scT * 0.08,
                      elevation: 0.1,
                      distance: 0.56,
                      shakeAmp,
                      t,
                    });
                  } else if (li === 1) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: -0.35 - scT * 0.06,
                      elevation: 0.12,
                      distance: lerp(0.56, 0.48, ramp(scT, 0, 1.2)),
                      shakeAmp,
                      t,
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: -1.15 + scT * 0.08,
                      elevation: 0.1,
                      distance: 0.5,
                      shakeAmp,
                      t,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: 0.45 + scT * 0.1,
                      elevation: 0.16,
                      distance: 0.46,
                    });
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: lerp(0.85, 0.18, u),
                      elevation: lerp(0.16, 0.08, u),
                      distance: lerp(0.46, 0.3, u),
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: 0.18 + Math.sin(scT * 1.4) * 0.15,
                      elevation: 0.08,
                      distance: 0.28,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: 0.25 + scT * 0.07,
                      elevation: 0.1,
                      distance: lerp(0.28, 0.36, ramp(scT, 0.3, 1.5)),
                    });
                  } else {
                    // Seamless loop back to Frame 1 camera pose
                    const u = smoothstep(ramp(scT, 0.3, 2.4));
                    aimCameraAtAnatomy(camera, brainCenter, {
                      azimuth: lerp(0.55, -0.55, u),
                      elevation: 0.1,
                      distance: lerp(0.36, 0.56, u),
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
  id: "e123",
  component: EpisodeE123,
  flags: { neon: true },
};

export default def;
