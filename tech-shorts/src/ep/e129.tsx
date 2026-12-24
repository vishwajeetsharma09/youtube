import React from "react";
import * as THREE from "three";
import { SceneShell } from "../lib/SceneShell.tsx";
import { ThreeStage, HudTag3D } from "../lib/ThreeStage.tsx";
import {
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
  { label: "BLADDER STRETCH · PRESSURE RISING", color: "#f59e0b" },
  { label: "RED SPHINCTER CLAMPS (>500 ML)", color: "#ef4444" },
  { label: "MUSCLE FIBERS OVERSTRETCH", color: "#f97316" },
  { label: "PRESSURE CLIMBS BOTH URETERS", color: "#fbbf24" },
  { label: "ONE-WAY FLAP VALVES FORCED OPEN", color: "#ef4444" },
  { label: "BACKFLOW SWELLS KIDNEYS RED", color: "#f43f5e" },
  { label: "WEAK BLADDER FAILS TO EMPTY", color: "#f59e0b" },
  { label: "GO AT FIRST URGE OR HOLD IT?", color: "#38bdf8" },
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

const EpisodeE129: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#13091a"
            setup={async (scene) => {
              const [skelSys, viscSys, cardioSys, muscSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("muscular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Pelvis, Sacrum & Lumbar Spine Context (skeletal.glb, lean selection)
              const pelvisAndSpine = pickAnatomyParts(
                skelSys,
                /(hip bone|sacrum|coccyx|lumbar vertebra)/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealBoneMaterial(0.84),
                }
              );
              const lowerRibsXRay = pickAnatomyParts(
                skelSys,
                /^(ninth|tenth|eleventh|twelfth) rib\.[lr]$|^sternum$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.18) }
              );
              root.add(pelvisAndSpine, lowerRibsXRay);

              // Light translucent pelvic floor / psoas muscle context
              const pelvicMuscles = pickAnatomyParts(
                muscSys,
                /^(psoas major|iliacus|levator ani)/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.13) }
              );
              root.add(pelvicMuscles);

              // 2. Real Major Abdominal Vessels (context)
              const renalVessels = pickAnatomyParts(
                cardioSys,
                /(abdominal aorta|inferior vena cava|renal artery|renal vein)/i,
                {
                  exclude: /segmental|interlobar|arcuate|capillary/i,
                  material: makeRealOrganMaterial(0xbe123c, {
                    emissive: 0x4c0519,
                    opacity: 0.34,
                    shininess: 68,
                  }),
                }
              );
              root.add(renalVessels);

              // 3. Real Human Urinary System (visceral.glb): Left/Right Kidneys, Ureters, Bladder & Urethra
              const leftKidney = pickAnatomyParts(
                viscSys,
                /kidney.*\.l$|left kidney/i,
                {
                  exclude: /fascia|fat|capsule|ligament|artery|vein|nerve|calyx|pelvis/i,
                  material: makeRealOrganMaterial(0x9f1239, {
                    emissive: 0x4c0519,
                    shininess: 64,
                  }),
                }
              );
              const rightKidney = pickAnatomyParts(
                viscSys,
                /kidney.*\.r$|right kidney/i,
                {
                  exclude: /fascia|fat|capsule|ligament|artery|vein|nerve|calyx|pelvis/i,
                  material: makeRealOrganMaterial(0x9f1239, {
                    emissive: 0x4c0519,
                    shininess: 64,
                  }),
                }
              );
              const ureters = pickAnatomyParts(viscSys, /ureter/i, {
                exclude: /artery|vein|nerve|orifice/i,
                material: makeRealOrganMaterial(0xfbbf24, {
                  emissive: 0xb45309,
                  opacity: 0.85,
                  shininess: 78,
                }),
              });
              const bladder = pickAnatomyParts(viscSys, /bladder/i, {
                exclude: /gall|ligament|fold|artery|vein|nerve/i,
                material: makeRealOrganMaterial(0xe11d48, {
                  emissive: 0x9f1239,
                  opacity: 0.78,
                  shininess: 72,
                }),
              });
              const urethra = pickAnatomyParts(viscSys, /urethra/i, {
                exclude: /sphincter|artery|vein|nerve|gland/i,
                material: makeRealOrganMaterial(0xfb7185, {
                  emissive: 0x881337,
                  opacity: 0.8,
                  shininess: 65,
                }),
              });

              const { pivot: leftKidneyPivot, center: lKidneyCenter } = wrapInCenterPivot(
                leftKidney,
                new THREE.Vector3(0.06, 1.07, -0.025)
              );
              const { pivot: rightKidneyPivot, center: rKidneyCenter } = wrapInCenterPivot(
                rightKidney,
                new THREE.Vector3(-0.06, 1.06, -0.025)
              );
              const { pivot: bladderPivot, center: bladderCenter } = wrapInCenterPivot(
                bladder,
                new THREE.Vector3(0, 0.84, 0.035)
              );

              root.add(leftKidneyPivot, rightKidneyPivot, ureters, bladderPivot, urethra);

              // Key anatomical landmarks derived from real Z-Anatomy bounding boxes
              const tractCenter = new THREE.Vector3(
                0,
                (bladderCenter.y + lKidneyCenter.y) * 0.5,
                0.01
              );
              const sphincterPos = new THREE.Vector3(
                bladderCenter.x,
                bladderCenter.y - 0.052,
                bladderCenter.z + 0.005
              );
              const uvjCenter = new THREE.Vector3(
                bladderCenter.x,
                bladderCenter.y + 0.01,
                bladderCenter.z - 0.028
              );
              const kidneysCenter = new THREE.Vector3(
                0,
                (lKidneyCenter.y + rKidneyCenter.y) * 0.5,
                (lKidneyCenter.z + rKidneyCenter.z) * 0.5
              );

              // 4. Micro-Physics Overlays (Real Meter Scale)
              // 4a. Internal glowing amber urine core inside the bladder
              const urineCoreMat = makeTissueMaterial(0xf59e0b, {
                emissive: 0xd97706,
                emissiveIntensity: 0.72,
                opacity: 0.78,
              });
              const urineCore = new THREE.Mesh(
                new THREE.SphereGeometry(0.032, 22, 18),
                urineCoreMat
              );
              urineCore.position.copy(bladderCenter);
              root.add(urineCore);

              // 4b. Clamping Red Sphincter Ring at bladder outlet
              const sphincterMat = makeGlowMaterial(0xef4444, 1.25);
              const sphincterRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.016, 0.0042, 12, 28),
                sphincterMat
              );
              sphincterRing.rotation.x = Math.PI / 2;
              sphincterRing.position.copy(sphincterPos);
              root.add(sphincterRing);

              // 4c. Two 3D One-Way Flap Valves at the ureterovesical junctions (UVJ)
              const valveMat = makeTissueMaterial(0xfef08a, {
                emissive: 0xf59e0b,
                emissiveIntensity: 0.5,
              });
              const valveRingMat = makeGlowMaterial(0x22d3ee, 1.2);
              const makeFlapValve = (xSign: number) => {
                const vg = new THREE.Group();
                vg.position.set(
                  bladderCenter.x + xSign * 0.024,
                  bladderCenter.y + 0.012,
                  bladderCenter.z - 0.026
                );
                const ring = new THREE.Mesh(
                  new THREE.TorusGeometry(0.0085, 0.0014, 10, 22),
                  valveRingMat
                );
                ring.rotation.x = Math.PI / 2.6;
                vg.add(ring);

                const flapPivot = new THREE.Group();
                flapPivot.position.set(0, 0.004, 0);
                const flapGeo = new THREE.BoxGeometry(0.012, 0.002, 0.012);
                flapGeo.translate(0, -0.003, 0.003);
                const flap = new THREE.Mesh(flapGeo, valveMat);
                flapPivot.add(flap);
                vg.add(flapPivot);
                root.add(vg);
                return { vg, flapPivot };
              };
              const leftFlapValve = makeFlapValve(1);
              const rightFlapValve = makeFlapValve(-1);

              // 4d. Dual Ureter Curves & Amber Urine Flow Particles (Kidneys <-> Bladder)
              const makeUreterCurve = (kCenter: THREE.Vector3, xSign: number) =>
                new THREE.CatmullRomCurve3([
                  kCenter.clone().add(new THREE.Vector3(-xSign * 0.015, -0.02, 0.005)),
                  new THREE.Vector3(xSign * 0.042, lerp(kCenter.y, bladderCenter.y, 0.38), -0.015),
                  new THREE.Vector3(xSign * 0.036, lerp(kCenter.y, bladderCenter.y, 0.72), -0.012),
                  new THREE.Vector3(
                    bladderCenter.x + xSign * 0.024,
                    bladderCenter.y + 0.012,
                    bladderCenter.z - 0.026
                  ),
                ]);
              const leftUreterCurve = makeUreterCurve(lKidneyCenter, 1);
              const rightUreterCurve = makeUreterCurve(rKidneyCenter, -1);

              const leftUrineFlow = createCurveFlowParticles(leftUreterCurve, 44, {
                color: 0xfbbf24,
                emissive: 0xf59e0b,
                radius: 0.0038,
                jitter: 0.003,
              });
              const rightUrineFlow = createCurveFlowParticles(rightUreterCurve, 44, {
                color: 0xfbbf24,
                emissive: 0xf59e0b,
                radius: 0.0038,
                jitter: 0.003,
              });
              root.add(leftUrineFlow.mesh, rightUrineFlow.mesh);

              // 4e. Rising Pressure Rings climbing both ureters (Line 3)
              const pressureRingMat = makeGlowMaterial(0xf97316, 1.45);
              const pressureRings = [0, 1].map(() => {
                const m = new THREE.Mesh(
                  new THREE.TorusGeometry(0.013, 0.0022, 10, 24),
                  pressureRingMat
                );
                m.rotation.x = Math.PI / 2;
                m.visible = false;
                root.add(m);
                return m;
              });

              // Camera presets
              const frame0Azimuth = -0.35;
              const frame0Elev = 0.12;
              const frame0Dist = 0.88;

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // 1. Bladder distension & overstretch
                  const basePulse = 1 + 0.035 * Math.sin(t * 3.8);
                  let bladderScale = basePulse;
                  if (li === 0) bladderScale = 1.04 + 0.045 * Math.sin(t * 4.2);
                  else if (li === 1) bladderScale = lerp(1.06, 1.24, ramp(scT, 0.1, 1.6));
                  else if (li === 2) bladderScale = 1.26 + 0.03 * Math.sin(t * 14);
                  else if (li >= 3 && li <= 5) bladderScale = 1.28 + 0.025 * Math.sin(t * 9);
                  else if (li === 6) bladderScale = lerp(1.26, 1.12, ramp(scT, 0.2, 1.8));
                  else bladderScale = lerp(1.12, 1.04 + 0.045 * Math.sin(t * 4.2), smoothstep(ramp(scT, 0, 1.6)));

                  bladderPivot.scale.set(
                    bladderScale,
                    bladderScale * (li === 6 ? 0.94 : 1.03),
                    bladderScale
                  );
                  urineCore.scale.setScalar(bladderScale * (li === 6 ? 0.85 : 1.0));

                  // Bladder strain color shift (pink-rose -> stretched amber-orange -> weakened)
                  const strain =
                    li === 2 ? smoothstep(ramp(scT, 0.2, 1.4)) :
                    li >= 3 && li <= 5 ? 1 :
                    li === 6 ? 0.65 :
                    li === 7 ? lerp(0.65, 0, smoothstep(ramp(scT, 0, 1.2))) : 0;
                  setGroupPhongState(bladder, {
                    color: strain > 0.4 ? 0xf97316 : 0xe11d48,
                    emissive: strain > 0.4 ? 0xc2410c : 0x9f1239,
                    emissiveIntensity: 0.22 + strain * 0.28,
                    opacity: lerp(0.78, 0.56, strain),
                  });

                  // 2. Red Sphincter Clamp (clamps tight on Lines 1..5, relaxes partially on Line 6)
                  const clampAmt =
                    li === 0 ? 0.25 :
                    li === 1 ? smoothstep(ramp(scT, 0.15, 0.9)) :
                    li >= 2 && li <= 5 ? 1.0 :
                    li === 6 ? lerp(1.0, 0.2, ramp(scT, 0.1, 1.0)) :
                    lerp(0.2, 0.25, ramp(scT, 0, 0.8));
                  const ringScale = lerp(1.15, 0.58, clampAmt);
                  sphincterRing.scale.set(ringScale, ringScale, 1 + clampAmt * 0.4);
                  sphincterMat.emissiveIntensity = 0.7 + clampAmt * 1.1;

                  // 3. One-way UVJ Flap Valves forced open backward on Lines 4..5
                  const valveForce =
                    li === 4 ? smoothstep(ramp(scT, 0.3, 1.2)) :
                    li === 5 ? 1.0 :
                    li === 6 ? lerp(1.0, 0, ramp(scT, 0, 0.7)) : 0;
                  const flapRot = lerp(0.08, -1.15, valveForce);
                  leftFlapValve.flapPivot.rotation.x = flapRot;
                  rightFlapValve.flapPivot.rotation.x = flapRot;
                  const vColor = valveForce > 0.2 ? 0xef4444 : 0x22d3ee;
                  valveRingMat.color.setHex(vColor);
                  valveRingMat.emissive.setHex(vColor);

                  // 4. Ureter Urine Flow (downward normally, violently reversed upward on Lines 4..5)
                  const reverseFlow = li === 4 || li === 5;
                  const flowSpeed =
                    li === 0 ? 0.28 :
                    li === 1 || li === 2 ? 0.14 :
                    li === 3 ? 0.08 :
                    li === 4 ? 0.22 * valveForce :
                    li === 5 ? 0.52 :
                    li === 6 ? 0.12 : 0.28;
                  leftUrineFlow.update(t, flowSpeed, reverseFlow, 1 + valveForce * 0.8);
                  rightUrineFlow.update(t, flowSpeed, reverseFlow, 1 + valveForce * 0.8);

                  // 5. Rising Pressure Rings climbing both ureters on Line 3
                  const showRings = li === 3;
                  pressureRings.forEach((ring, idx) => {
                    ring.visible = showRings;
                    if (showRings) {
                      const u = 1 - ((scT * 0.55 + idx * 0.5) % 1);
                      const curve = idx === 0 ? leftUreterCurve : rightUreterCurve;
                      ring.position.copy(curve.getPointAt(clamp01(u)));
                    }
                  });

                  // 6. Kidneys swell & flush bright inflamed red on Line 5, loop back on Line 7
                  const kidneySwell =
                    li === 5 ? smoothstep(ramp(scT, 0.2, 1.5)) :
                    li === 6 ? lerp(1, 0.35, ramp(scT, 0, 1.5)) :
                    li === 7 ? lerp(0.35, 0, smoothstep(ramp(scT, 0, 1.2))) : 0;
                  const kScale = 1 + kidneySwell * (0.2 + 0.04 * Math.sin(t * 10));
                  leftKidneyPivot.scale.setScalar(kScale);
                  rightKidneyPivot.scale.setScalar(kScale);
                  const kState = {
                    color: kidneySwell > 0.35 ? 0xef4444 : 0x9f1239,
                    emissive: kidneySwell > 0.35 ? 0xdc2626 : 0x4c0519,
                    emissiveIntensity: 0.18 + kidneySwell * 0.65,
                  };
                  setGroupPhongState(leftKidney, kState);
                  setGroupPhongState(rightKidney, kState);

                  lights.accent.color.setHex(
                    li === 1 || li === 4 || li === 5 ? 0xef4444 : 0xf59e0b
                  );
                  lights.accent.intensity = li === 5 ? 2.8 : 1.9;

                  // 7. Smooth Camera Choreography (loops seamlessly to Frame 0 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, tractCenter, {
                      azimuth: frame0Azimuth + scT * 0.08,
                      elevation: frame0Elev,
                      distance: frame0Dist,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(tractCenter, sphincterPos, u),
                      {
                        azimuth: lerp(-0.03, 0.22, scT / 3.9),
                        elevation: lerp(frame0Elev, 0.06, u),
                        distance: lerp(frame0Dist, 0.5, u),
                      }
                    );
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, bladderCenter, {
                      azimuth: 0.25 - scT * 0.12,
                      elevation: 0.1,
                      distance: 0.48,
                    });
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(bladderCenter, tractCenter, u),
                      {
                        azimuth: lerp(-0.2, 0.15, scT / 4.5),
                        elevation: 0.14,
                        distance: lerp(0.48, 0.78, u),
                      }
                    );
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(tractCenter, uvjCenter, u),
                      {
                        azimuth: lerp(2.75, 3.05, scT / 5.7),
                        elevation: 0.08,
                        distance: lerp(0.76, 0.42, u),
                      }
                    );
                  } else if (li === 5) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(uvjCenter, kidneysCenter, u),
                      {
                        azimuth: lerp(3.05, 0.25, u),
                        elevation: 0.12,
                        distance: lerp(0.42, 0.62, u),
                        shakeAmp: 0.0025 * u,
                        t,
                      }
                    );
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(kidneysCenter, bladderCenter, u),
                      {
                        azimuth: lerp(0.25, -0.22, scT / 4.2),
                        elevation: 0.1,
                        distance: lerp(0.62, 0.56, u),
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(bladderCenter, tractCenter, u),
                      {
                        azimuth: lerp(-0.22, frame0Azimuth, u),
                        elevation: lerp(0.1, frame0Elev, u),
                        distance: lerp(0.56, frame0Dist, u),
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
  id: "e129",
  component: EpisodeE129,
  flags: { progress: true, chapters: true },
};

export default def;
