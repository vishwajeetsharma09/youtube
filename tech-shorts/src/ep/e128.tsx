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
  { label: "KNUCKLE CAPSULE · GAS CAVITY", color: "#22d3ee" },
  { label: "SEALED SAC STRETCHES FLUID", color: "#38bdf8" },
  { label: "PRESSURE PLUNGES IN MILLISECONDS", color: "#a855f7" },
  { label: "NITROGEN RIPS OUT OF LIQUID", color: "#67e8f9" },
  { label: "NO BONE GRIND · BUBBLE POPS", color: "#fbbf24" },
  { label: "20-MIN GAS LOCK · CANNOT RE-CRACK", color: "#f59e0b" },
  { label: "GAS DISSOLVES · CAPSULE RESETS", color: "#38bdf8" },
  { label: "KEEP CRACKING OR STOP?", color: "#22d3ee" },
];

/** Wrap an anatomical group around a specific world-space pivot point. */
function wrapInPivot(obj: THREE.Object3D, pivotPoint: THREE.Vector3): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.copy(pivotPoint);
  obj.position.sub(pivotPoint);
  pivot.add(obj);
  return pivot;
}

const EpisodeE128: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
              const [skelSys, muscSys, cardioSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Hand & Forearm Skeleton (lean selection for 60fps WebGL)
              const indexMetacarpal = pickAnatomyParts(
                skelSys,
                /second metacarpal.*\.r$/i,
                { material: makeRealBoneMaterial(0.98) }
              );
              const indexPhalanges = pickAnatomyParts(
                skelSys,
                /phalanx.*index.*\.r$/i,
                { material: makeRealBoneMaterial(0.98) }
              );
              const handContextBones = pickAnatomyParts(
                skelSys,
                /^(Radius|Ulna)\.r$|((first|third|fourth|fifth) metacarpal|scaphoid|lunate|capitate|hamate|trapezium|trapezoid|triquetrum|pisiform).*\.r$/i,
                { material: makeRealBoneMaterial(0.9) }
              );
              const otherFingers = pickAnatomyParts(
                skelSys,
                /phalanx.*(thumb|middle finger|ring finger|little finger).*\.r$/i,
                { material: makeRealBoneMaterial(0.86) }
              );
              const upperArmContext = pickAnatomyParts(
                skelSys,
                /^(Humerus|Clavicle)\.r$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.2) }
              );
              root.add(indexMetacarpal, handContextBones, otherFingers, upperArmContext);

              // 2. Real Translucent Forearm & Hand Muscles + Nerves + Vessels
              const handMuscles = pickAnatomyParts(
                muscSys,
                /^(Flexor digitorum superficialis|Extensor digitorum|Brachioradialis|First dorsal interosseous).*\.r$/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.16) }
              );
              const handNerves = pickAnatomyParts(
                nervSys,
                /(Median nerve|Digital.*index|Palmar digital).*\.r$/i,
                { material: makeRealOrganMaterial(0xfacc15, { emissive: 0xca8a04, opacity: 0.65, shininess: 75 }) }
              );
              const handVessels = pickAnatomyParts(
                cardioSys,
                /(Radial artery|Ulnar artery|Superficial palmar arch).*\.r$/i,
                { material: makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, opacity: 0.5, shininess: 70 }) }
              );
              root.add(handMuscles, handNerves, handVessels);

              // 3. Measure exact real-world MCP knuckle joint center & finger pull axis
              const metaInfo = measureAnatomyGroup(indexMetacarpal);
              const phalInfo = measureAnatomyGroup(indexPhalanges);
              const handInfo = measureAnatomyGroup(handContextBones);

              const hasJointMeshes =
                indexMetacarpal.children.length > 0 && indexPhalanges.children.length > 0;
              const knuckleCenter = hasJointMeshes
                ? new THREE.Vector3(
                    (metaInfo.center.x + phalInfo.center.x) * 0.5,
                    (metaInfo.box.min.y + phalInfo.box.max.y) * 0.5,
                    (metaInfo.center.z + phalInfo.center.z) * 0.5
                  )
                : handInfo.center.clone().add(new THREE.Vector3(0, -0.06, 0));

              const pullDir = hasJointMeshes
                ? new THREE.Vector3().subVectors(phalInfo.center, metaInfo.center).normalize()
                : new THREE.Vector3(0, -1, 0);

              // Pivot the real index finger phalanges around the MCP joint so pulling translates cleanly along pullDir
              const indexFingerPivot = wrapInPivot(indexPhalanges, knuckleCenter);
              root.add(indexFingerPivot);

              // 4. Real-Scale 3D Synovial Joint Cutaway & Cavitation Physics at MCP Knuckle
              const knuckleGroup = new THREE.Group();
              knuckleGroup.position.copy(knuckleCenter);
              knuckleGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pullDir);
              root.add(knuckleGroup);

              // Smooth pearlescent articular cartilage caps (proving bones never grind!)
              const cartilageMat = makeTissueMaterial(0xe0f2fe, {
                emissive: 0x38bdf8,
                emissiveIntensity: 0.25,
                roughness: 0.15,
              });
              const metaCartilage = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 20, 16), cartilageMat);
              metaCartilage.scale.set(1, 0.55, 0.9);
              metaCartilage.position.set(0, -0.0045, 0);

              const phalCartilage = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 20, 16), cartilageMat);
              phalCartilage.scale.set(1, 0.5, 0.9);
              phalCartilage.position.set(0, 0.0045, 0);
              knuckleGroup.add(metaCartilage, phalCartilage);

              // Translucent sealed synovial capsule collar + glowing rim seals
              const capsuleMat = makeRealXRayMaterial(0x38bdf8, 0.34);
              const capsuleMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0125, 0.0125, 0.02, 26, 1, true),
                capsuleMat
              );
              const sealMat = makeGlowMaterial(0x38bdf8, 1.25);
              const makeSealRing = (y: number) => {
                const r = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.001, 10, 28), sealMat);
                r.rotation.x = Math.PI / 2;
                r.position.y = y;
                return r;
              };
              const capsuleGroup = new THREE.Group();
              capsuleGroup.add(capsuleMesh, makeSealRing(-0.01), makeSealRing(0.01));
              knuckleGroup.add(capsuleGroup);

              // Opposing glowing blue synovial fluid fronts pulling apart
              const fluidMat = makeRealOrganMaterial(0x0ea5e9, {
                emissive: 0x0284c7,
                opacity: 0.7,
                shininess: 95,
              });
              const fluidTop = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 18, 14), fluidMat);
              fluidTop.scale.set(1.1, 0.45, 1.0);
              const fluidBot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 18, 14), fluidMat);
              fluidBot.scale.set(1.1, 0.45, 1.0);
              knuckleGroup.add(fluidTop, fluidBot);

              // Swirling glowing blue synovial fluid particles inside the capsule
              const fluidCurve = new THREE.CatmullRomCurve3(
                [
                  new THREE.Vector3(0.006, -0.007, 0.002),
                  new THREE.Vector3(-0.006, -0.003, 0.006),
                  new THREE.Vector3(-0.005, 0.004, -0.005),
                  new THREE.Vector3(0.006, 0.007, -0.002),
                ],
                true
              );
              const synovialFluidFlow = createCurveFlowParticles(fluidCurve, 44, {
                color: 0x38bdf8,
                emissive: 0x0284c7,
                radius: 0.0012,
                jitter: 0.0025,
              });
              knuckleGroup.add(synovialFluidFlow.mesh);

              // Dissolved nitrogen gas micro-bubbles ripping out of the liquid
              const gasCurve = new THREE.CatmullRomCurve3(
                [
                  new THREE.Vector3(0.007, -0.005, 0),
                  new THREE.Vector3(0.002, -0.001, 0.003),
                  new THREE.Vector3(-0.002, 0.001, -0.003),
                  new THREE.Vector3(-0.007, 0.005, 0),
                ],
                true
              );
              const nitrogenMicroFlow = createCurveFlowParticles(gasCurve, 32, {
                color: 0xe0f2fe,
                emissive: 0x22d3ee,
                radius: 0.001,
                jitter: 0.0022,
              });
              knuckleGroup.add(nitrogenMicroFlow.mesh);

              // Central cavitation nitrogen gas bubble + bright core
              const bubbleMat = makeRealOrganMaterial(0x67e8f9, {
                emissive: 0x22d3ee,
                opacity: 0.88,
                shininess: 110,
              });
              const bubbleCoreMat = makeGlowMaterial(0xf0f9ff, 1.8);
              const cavitationBubble = new THREE.Group();
              const bubbleShell = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 24, 20), bubbleMat);
              const bubbleCore = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 18, 14), bubbleCoreMat);
              cavitationBubble.add(bubbleShell, bubbleCore);
              knuckleGroup.add(cavitationBubble);

              // Negative-pressure vacuum ring (Line 2) + Acoustic shockwave ring (Line 0/4) + Lock ring (Line 5)
              const vacuumMat = makeGlowMaterial(0xa855f7, 1.5);
              const vacuumRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0011, 10, 28), vacuumMat);
              vacuumRing.rotation.x = Math.PI / 2;

              const shockMat = makeGlowMaterial(0xfbbf24, 1.7);
              const shockwaveRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0012, 10, 32), shockMat);
              shockwaveRing.rotation.x = Math.PI / 2;

              const lockMat = makeGlowMaterial(0xf59e0b, 1.4);
              const lockRing = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0009, 10, 28), lockMat);
              lockRing.rotation.x = Math.PI / 2;

              knuckleGroup.add(vacuumRing, shockwaveRing, lockRing);

              const handFocusTarget = knuckleCenter.clone().add(new THREE.Vector3(0, 0.03, 0));
              const knuckleTarget = knuckleCenter.clone();

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Finger pull tension (in meters): Frame 1 starts mid-pull for immediate kinetic hook!
                  let pullDist = 0.005;
                  if (li === 0) {
                    pullDist = 0.0045 + 0.0045 * (0.5 + 0.5 * Math.sin(t * 2.8));
                  } else if (li === 1) {
                    pullDist = lerp(0.004, 0.0125, smoothstep(ramp(scT, 0.1, 1.6)));
                  } else if (li === 2) {
                    pullDist = 0.0125 + 0.001 * Math.sin(scT * 5);
                  } else if (li === 3) {
                    pullDist = 0.013;
                  } else if (li === 4) {
                    const snap = smoothstep(ramp(scT, 0.45, 0.25));
                    pullDist = lerp(0.013, 0.0145, snap);
                  } else if (li === 5) {
                    // Subtle test-pull shows joint is locked for 20 min
                    pullDist = 0.009 + 0.002 * Math.max(0, Math.sin(scT * 3.5));
                  } else if (li === 6) {
                    pullDist = lerp(0.009, 0.002, smoothstep(ramp(scT, 0.2, 2.4)));
                  } else {
                    const loopU = smoothstep(ramp(scT, 0.1, 2.2));
                    pullDist = lerp(0.002, 0.0045 + 0.0045 * (0.5 + 0.5 * Math.sin(t * 2.8)), loopU);
                  }

                  // Translate real index finger phalanges & upper cartilage cleanly along pullDir
                  indexFingerPivot.position.copy(knuckleCenter).addScaledVector(pullDir, pullDist);
                  phalCartilage.position.y = 0.0045 + pullDist * 0.55;
                  metaCartilage.position.y = -0.0045 - pullDist * 0.2;

                  // Stretch & neck the sealed synovial capsule
                  const stretchNorm = clamp01(pullDist / 0.014);
                  const vacuumAmt = li === 2 ? smoothstep(ramp(scT, 0.1, 0.9)) : li === 3 ? 0.85 : 0.2 * stretchNorm;
                  capsuleGroup.position.y = pullDist * 0.25;
                  capsuleGroup.scale.set(1 - vacuumAmt * 0.18, 1 + stretchNorm * 0.72, 1 - vacuumAmt * 0.18);
                  capsuleMat.opacity = li >= 1 && li <= 4 ? 0.38 : 0.28;

                  // Pull glowing blue synovial fluid fronts apart
                  const fluidSep = 0.0035 + stretchNorm * 0.0065;
                  fluidTop.position.y = fluidSep + pullDist * 0.22;
                  fluidBot.position.y = -fluidSep + pullDist * 0.12;
                  fluidTop.scale.setScalar(1 - stretchNorm * 0.18);
                  fluidBot.scale.setScalar(1 - stretchNorm * 0.18);

                  // Swirling fluid & dissolved nitrogen micro-bubbles
                  const fluidSpeed = li === 1 ? 0.35 : li === 3 ? 0.45 : 0.22;
                  synovialFluidFlow.update(t, fluidSpeed, false, 1 + stretchNorm * 0.5);

                  const gasActive = li === 0 || li === 3 || li === 4 || li === 6;
                  nitrogenMicroFlow.mesh.visible = gasActive;
                  if (gasActive) {
                    const gSpeed = li === 3 ? 0.55 : li === 6 ? 0.32 : 0.28;
                    nitrogenMicroFlow.update(t, gSpeed, li === 6, li === 3 ? 1.3 : 0.85);
                  }

                  // Central cavitation gas bubble scale & snap-open pop
                  let bubbleScale = 0.7;
                  if (li === 0) {
                    bubbleScale = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.6), 2);
                  } else if (li === 1) {
                    bubbleScale = lerp(0.55, 0.22, smoothstep(ramp(scT, 0, 1.2)));
                  } else if (li === 2) {
                    bubbleScale = 0.22 + 0.12 * Math.sin(scT * 9);
                  } else if (li === 3) {
                    bubbleScale = lerp(0.25, 0.92, smoothstep(ramp(scT, 0.2, 1.8)));
                  } else if (li === 4) {
                    const popU = smoothstep(ramp(scT, 0.45, 0.22));
                    bubbleScale = lerp(0.92, 1.38, popU) + 0.08 * Math.sin(scT * 12) * (1 - popU);
                  } else if (li === 5) {
                    bubbleScale = 1.18 + 0.06 * Math.sin(t * 4);
                  } else if (li === 6) {
                    bubbleScale = lerp(1.18, 0.12, smoothstep(ramp(scT, 0.15, 2.6)));
                  } else {
                    const loopU = smoothstep(ramp(scT, 0.1, 2.2));
                    bubbleScale = lerp(0.12, 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.6), 2), loopU);
                  }
                  cavitationBubble.position.y = pullDist * 0.22;
                  cavitationBubble.scale.setScalar(Math.max(0.05, bubbleScale));

                  // Negative-pressure vacuum ring on Line 2
                  vacuumRing.visible = li === 2 || li === 3;
                  if (vacuumRing.visible) {
                    const vPhase = (t * 1.4) % 1;
                    vacuumRing.position.y = pullDist * 0.22;
                    vacuumRing.scale.setScalar(lerp(1.45, 0.45, vPhase));
                  }

                  // Acoustic shockwave ring on Line 0 (hook) and Line 4 (pop)
                  const showShock = li === 0 || li === 4;
                  shockwaveRing.visible = showShock;
                  let popShake = 0;
                  if (showShock) {
                    const sPhase = li === 4 ? clamp01((scT - 0.5) / 0.85) : (t * 0.9) % 1;
                    shockwaveRing.position.y = pullDist * 0.22;
                    shockwaveRing.scale.setScalar(0.5 + sPhase * 2.1);
                    shockMat.opacity = 1 - sPhase;
                    shockMat.transparent = true;
                    if (li === 4 && scT >= 0.45 && scT <= 1.05) popShake = 0.0022;
                  }

                  // 20-minute refractory gas lock ring on Line 5
                  lockRing.visible = li === 5;
                  if (lockRing.visible) {
                    lockRing.position.y = pullDist * 0.22;
                    lockRing.scale.setScalar(1.0 + 0.08 * Math.sin(t * 5));
                  }

                  // Accent lighting feedback
                  lights.accent.color.setHex(
                    li === 2 ? 0xa855f7 : li === 4 || li === 5 ? 0xfbbf24 : 0x22d3ee
                  );
                  lights.accent.intensity = li === 4 ? 3.0 : 2.1;

                  // Smooth camera choreography in real human meter scale (loops to Frame 0 on Line 7)
                  if (li === 0) {
                    const u = ramp(scT, 0, 3.8);
                    aimCameraAtAnatomy(camera, handFocusTarget, {
                      azimuth: lerp(0.45, 0.65, u),
                      elevation: lerp(0.18, 0.14, u),
                      distance: lerp(0.36, 0.27, u),
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 2.2));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(handFocusTarget, knuckleTarget, u), {
                      azimuth: lerp(0.65, 0.82, u),
                      elevation: 0.13,
                      distance: lerp(0.27, 0.20, u),
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, knuckleTarget, {
                      azimuth: lerp(0.82, 1.02, ramp(scT, 0, 3.5)),
                      elevation: 0.11,
                      distance: 0.185,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, knuckleTarget, {
                      azimuth: 1.02 + Math.sin(scT * 1.1) * 0.12,
                      elevation: 0.1,
                      distance: 0.175,
                    });
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, knuckleTarget, {
                      azimuth: 1.12,
                      elevation: 0.08,
                      distance: 0.185,
                      shakeAmp: popShake,
                      t,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, knuckleTarget, {
                      azimuth: lerp(1.12, 0.88, ramp(scT, 0, 3.0)),
                      elevation: 0.12,
                      distance: 0.215,
                    });
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 3.2));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(knuckleTarget, handFocusTarget, u), {
                      azimuth: lerp(0.88, 0.65, u),
                      elevation: lerp(0.12, 0.15, u),
                      distance: lerp(0.215, 0.28, u),
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.5));
                    aimCameraAtAnatomy(camera, handFocusTarget, {
                      azimuth: lerp(0.65, 0.45, u),
                      elevation: lerp(0.15, 0.18, u),
                      distance: lerp(0.28, 0.36, u),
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
  id: "e128",
  component: EpisodeE128,
  flags: { progress: true, chapters: true },
};

export default def;
