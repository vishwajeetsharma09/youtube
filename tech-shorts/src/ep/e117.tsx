import React from "react";
import * as THREE from "three";
import { SceneShell } from "../lib/SceneShell.tsx";
import { ThreeStage, HudTag3D } from "../lib/ThreeStage.tsx";
import {
  loadAnatomySystem,
  pickAnatomyParts,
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
  makeTissueMaterial,
  makeGlowMaterial,
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) => clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "HEART PULL: TOO WEAK", color: "#fb7185" },
  { label: "4 FT BLOOD COLUMN", color: "#f59e0b" },
  { label: "PRESSURE DROPS 90%", color: "#f43f5e" },
  { label: "CALF HYDRAULIC PRESS", color: "#22d3ee" },
  { label: "UPWARD VEIN SURGE", color: "#34d399" },
  { label: "VALVES LOCK IN <5 MS", color: "#22d3ee" },
  { label: "VALVE TEAR: BACKFLOW", color: "#ef4444" },
  { label: "BOOST HEART OR VALVES?", color: "#38bdf8" },
];

const EpisodeE117: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
              const [skelSys, muscSys, cardioSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("cardiovascular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skeleton (Lean selection for fast 60fps WebGL rendering!)
              const legBones = pickAnatomyParts(
                skelSys,
                /^(Femur|Patella|Tibia|Fibula|Calcaneus|Talus)\.l$|^Hip bone\.l$|^Sacrum$/i,
                { material: makeRealBoneMaterial(0.96) }
              );
              const upperSkeleton = pickAnatomyParts(
                skelSys,
                /^(First|Third|Fifth|Seventh|Ninth) rib\.[lr]$|sternum|clavicle|frontal bone|mandible/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.22) }
              );
              root.add(legBones, upperSkeleton);

              // 2. Real Translucent Outer Leg Muscles (Key silhouette muscles only, no 30-layer overdraw!)
              const outerLegMuscles = pickAnatomyParts(
                muscSys,
                /^(Rectus femoris|Vastus lateralis|Biceps femoris|Tibialis anterior muscle|Fibularis longus muscle)\.l$/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.16) }
              );
              root.add(outerLegMuscles);

              // 3. Real Calf Pump Muscles (Gastrocnemius + Soleus) centered in a pivot
              const calfCenter = new THREE.Vector3(0.084, 0.31, -0.045);
              const calfPumpMat = makeRealMuscleMaterial(0xc81e3a, 0.9);
              const calfMuscles = pickAnatomyParts(
                muscSys,
                /^(Lateral head of gastrocnemius|Medial head of gastrocnemius|Soleus muscle|Calcaneal tendon)\.l$/i,
                { material: calfPumpMat }
              );
              const calfPivot = new THREE.Group();
              calfPivot.position.copy(calfCenter);
              calfMuscles.position.sub(calfCenter);
              calfPivot.add(calfMuscles);
              root.add(calfPivot);

              // 4. Real Heart & Major Vessels + Real Leg Deep Veins
              const heartMat = makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, shininess: 72 });
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|coronary|aortic|pulmonary trunk/i,
                { exclude: /lobar|segmental|apical/i, material: heartMat }
              );
              // Compute heart center so pulse scales around the heart's own center
              const heartBox = new THREE.Box3().setFromObject(realHeart);
              const heartCenter = new THREE.Vector3();
              heartBox.getCenter(heartCenter);
              const heartPivot = new THREE.Group();
              heartPivot.position.copy(heartCenter);
              realHeart.position.sub(heartCenter);
              heartPivot.add(realHeart);
              root.add(heartPivot);

              const veinMat = makeRealOrganMaterial(0x2563eb, { emissive: 0x1e3a8a, opacity: 0.72, shininess: 85 });
              const legVeins = pickAnatomyParts(
                cardioSys,
                /(saphenous|popliteal|femoral vein|tibial vein|fibular vein).*\.l$|inferior vena cava/i,
                { material: veinMat }
              );
              const arteries = pickAnatomyParts(
                cardioSys,
                /(aorta|iliac artery|femoral artery|popliteal artery|tibial artery).*\.l$/i,
                { material: makeRealOrganMaterial(0xdc2626, { emissive: 0x7f1d1d, opacity: 0.45 }) }
              );
              root.add(legVeins, arteries);

              // 5. Real-scale Micro Cutaway Vein Window + Animated 3D Bicuspid Valves + Red Blood Cells
              // Positioned directly along the left posterior tibial / popliteal vein path (meters!)
              const veinPath = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.085, 0.08, -0.055),
                new THREE.Vector3(0.082, 0.25, -0.058),
                new THREE.Vector3(0.084, 0.42, -0.055),
                new THREE.Vector3(0.088, 0.68, -0.03),
                new THREE.Vector3(0.05, 0.98, 0.0),
                new THREE.Vector3(0.01, 1.26, 0.02),
              ]);

              // Glowing translucent vein sleeve at the calf valve zone
              const calfVeinSleeve = new THREE.Mesh(
                new THREE.TubeGeometry(
                  new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0.085, 0.14, -0.056),
                    new THREE.Vector3(0.083, 0.29, -0.058),
                    new THREE.Vector3(0.085, 0.44, -0.055),
                  ]),
                  28,
                  0.014,
                  16,
                  false
                ),
                makeRealXRayMaterial(0x38bdf8, 0.36)
              );
              root.add(calfVeinSleeve);

              // Varicose bulge sphere on the calf vein (visible on Line 6 tear)
              const bulgeMesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.018, 22, 18),
                makeTissueMaterial(0xef4444, { emissive: 0xbe123c, emissiveIntensity: 0.65, opacity: 0.82 })
              );
              bulgeMesh.position.set(0.084, 0.27, -0.058);
              bulgeMesh.visible = false;
              root.add(bulgeMesh);

              // Two real-scale 3D bicuspid valves inside the calf vein
              const valveMat = makeTissueMaterial(0xe0f2fe, { emissive: 0x0ea5e9, emissiveIntensity: 0.45 });
              const sealGlowMat = makeGlowMaterial(0x22d3ee, 1.3);
              const makeValve = (yPos: number) => {
                const vg = new THREE.Group();
                vg.position.set(0.083, yPos, -0.057);
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0018, 10, 24), sealGlowMat);
                ring.rotation.x = Math.PI / 2;
                vg.add(ring);

                const makeLeaf = (side: number) => {
                  const piv = new THREE.Group();
                  piv.position.set(side * 0.013, -0.001, 0);
                  const lg = new THREE.BoxGeometry(0.0135, 0.0022, 0.018);
                  lg.translate(-side * 0.0065, 0.001, 0);
                  piv.add(new THREE.Mesh(lg, valveMat));
                  vg.add(piv);
                  return piv;
                };
                const left = makeLeaf(-1);
                const right = makeLeaf(1);
                root.add(vg);
                return { vg, left, right };
              };
              const upperValve = makeValve(0.355);
              const lowerValve = makeValve(0.255);

              // Instanced 3D Red Blood Cells streaming up the real human vein from foot to heart
              const rbcFlow = createCurveFlowParticles(veinPath, 90, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0048,
                discShape: true,
                jitter: 0.006,
              });
              root.add(rbcFlow.mesh);

              // Gravity pressure indicator ring
              const pressureRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.042, 0.0032, 10, 28),
                makeGlowMaterial(0xf59e0b, 1.4)
              );
              pressureRing.rotation.x = Math.PI / 2;
              root.add(pressureRing);

              const fullBodyTarget = new THREE.Vector3(0.03, 0.82, -0.01);
              const calfFocusTarget = new THREE.Vector3(0.084, 0.30, -0.05);
              const valveFocusTarget = new THREE.Vector3(0.083, 0.305, -0.056);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat
                  const hr = li === 7 ? 7.2 : li === 2 ? 3.8 : 5.2;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.1 * (lub + dub));

                  // Calf muscle pump squeeze (gastrocnemius & soleus contract radially around calfCenter!)
                  let squeeze = 0;
                  if (li === 3) squeeze = Math.max(0, Math.sin(scT * 5.2)) * ramp(scT, 0.15, 0.45);
                  else if (li === 4) squeeze = 0.55 + 0.45 * Math.sin(scT * 7.0);
                  else if (li === 5) squeeze = lerp(0.8, 0.1, ramp(scT, 0.1, 0.5));
                  else if (li === 7) squeeze = 0.45 * Math.max(0, Math.sin(scT * 5.5));

                  calfPivot.scale.set(1 + squeeze * 0.12, 1 - squeeze * 0.03, 1 + squeeze * 0.14);
                  // Synchronize mirrored material opacity when calf muscles fade to X-ray translucent
                  const targetOpacity = li >= 4 && li <= 6 ? 0.38 : 0.9;
                  calfMuscles.traverse((o) => {
                    const mat = (o as THREE.Mesh).material as THREE.MeshPhongMaterial;
                    if (mat) {
                      mat.emissiveIntensity = 0.22 + squeeze * 0.42;
                      mat.opacity = targetOpacity;
                      mat.transparent = targetOpacity < 1;
                      mat.depthWrite = targetOpacity >= 1;
                    }
                  });

                  // Valve tear & varicose bulge on line 6
                  const tearAmt = li === 6 ? smoothstep(ramp(scT, 0.2, 1.0)) : li === 7 ? lerp(1, 0, ramp(scT, 0, 0.6)) : 0;
                  bulgeMesh.visible = tearAmt > 0.02;
                  const bScale = 0.6 + tearAmt * (1.25 + 0.22 * Math.sin(t * 14));
                  bulgeMesh.scale.set(bScale, bScale * 1.45, bScale);

                  // Valve hinge mechanics
                  let valveOpen = 0.12;
                  if (li <= 2) valveOpen = 0.1 + 0.08 * Math.sin(t * 4);
                  else if (li === 3) valveOpen = squeeze * 0.72;
                  else if (li === 4) valveOpen = 0.9;
                  else if (li === 5) valveOpen = lerp(0.85, 0.0, ramp(scT, 0.05, 0.25));
                  else if (li === 6) valveOpen = lerp(0, -0.85, tearAmt);
                  else if (li === 7) valveOpen = lerp(-0.25, 0.5 * Math.max(0, Math.sin(t * 5.5)), ramp(scT, 0, 0.8));

                  const ang = valveOpen * 0.85;
                  upperValve.left.rotation.z = ang;
                  upperValve.right.rotation.z = -ang;
                  lowerValve.left.rotation.z = li === 6 ? -ang * 1.1 : ang;
                  lowerValve.right.rotation.z = li === 6 ? ang * 1.1 : -ang;

                  const ringCol = li === 6 ? 0xef4444 : li === 5 ? 0x22d3ee : 0x38bdf8;
                  sealGlowMat.color.setHex(ringCol);
                  sealGlowMat.emissive.setHex(ringCol);

                  // Blood cell direction (veinPath goes bottom -> top, so moveUp = !reverse)
                  let speed = 0.04;
                  let reverse = false;
                  if (li === 0) speed = 0.045;
                  else if (li === 1) { reverse = true; speed = 0.04; }
                  else if (li === 2) speed = 0.025;
                  else if (li === 3) speed = 0.16 + squeeze * 0.22;
                  else if (li === 4) speed = 0.45;
                  else if (li === 5) speed = lerp(0.32, 0.01, ramp(scT, 0.08, 0.3));
                  else if (li === 6) { reverse = true; speed = 0.36 * tearAmt + 0.05; }
                  else if (li === 7) speed = 0.25;
                  rbcFlow.update(t, speed, reverse, 1 + tearAmt * 0.9);

                  // Hydrostatic column pressure sweep on lines 1-2
                  pressureRing.visible = li === 1 || li === 2;
                  if (pressureRing.visible) {
                    const u = (t * 0.45) % 1;
                    pressureRing.position.set(0.06, lerp(1.22, 0.12, u), -0.02);
                  }

                  lights.accent.color.setHex(li === 6 ? 0xef4444 : li === 4 ? 0x34d399 : 0x22d3ee);
                  lights.accent.intensity = li === 4 || li === 6 ? 2.8 : 1.8;

                  // Smooth camera choreography in real human meter scale (loops seamlessly back to Frame 0 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, fullBodyTarget, { azimuth: -0.42 + scT * 0.12, elevation: 0.1, distance: 2.75 });
                  } else if (li === 1) {
                    const u = ramp(scT, 0, 1.2);
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(fullBodyTarget, calfFocusTarget, u), {
                      azimuth: lerp(-0.05, 0.35, scT / 4.4),
                      elevation: 0.11,
                      distance: lerp(2.75, 0.95, u),
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, new THREE.Vector3(0.08, 0.2, -0.04), { azimuth: 0.45 - scT * 0.08, elevation: 0.1, distance: 0.72 });
                  } else if (li === 3) {
                    // Orbit behind-side to show real calf gastrocnemius muscles flexing!
                    aimCameraAtAnatomy(camera, calfFocusTarget, { azimuth: 2.35 + scT * 0.15, elevation: 0.14, distance: 0.68 });
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, valveFocusTarget, { azimuth: 2.65 + Math.sin(scT * 2) * 0.22, elevation: 0.08, distance: 0.46 });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, valveFocusTarget, { azimuth: 0.35 + scT * 0.15, elevation: 0.06, distance: 0.36 });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, valveFocusTarget, { azimuth: -0.25 + scT * 0.12, elevation: 0.09, distance: 0.42, shakeAmp: 0.004, t });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.2));
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(valveFocusTarget, fullBodyTarget, u), {
                      azimuth: lerp(0.1, -0.42, u),
                      elevation: lerp(0.09, 0.12, u),
                      distance: lerp(0.45, 2.75, u),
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
  id: "e117",
  component: EpisodeE117,
  flags: { progress: true, chapters: true },
};

export default def;
