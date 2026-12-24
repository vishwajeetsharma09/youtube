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
  makeTissueMaterial,
  makeGlowMaterial,
  createCurveFlowParticles,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_TAGS: Array<{ label: string; color: string }> = [
  { label: "HOLLOW GUT · VIOLENT RUMBLE", color: "#f59e0b" },
  { label: "PACKED FOOD CUSHIONS WAVES", color: "#34d399" },
  { label: "EMPTY CAVITY = VIBRATING DRUM", color: "#fb7185" },
  { label: "NONSTOP GUT CHURNING", color: "#38bdf8" },
  { label: "2 HRS EMPTY · NERVE CLEANING WAVE", color: "#facc15" },
  { label: "SWEEPING PH 2 ACID · 20 FT GUT", color: "#a3e635" },
  { label: "GAS BUBBLES POP & ECHO", color: "#22d3ee" },
  { label: "REAL HUNGER OR GUT CLEANUP?", color: "#38bdf8" },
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

function setGroupMaterialState(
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

const EpisodeE130: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#14091c"
            setup={async (scene) => {
              const [skelSys, muscSys, viscSys, nervSys, cardioSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("nervous"),
                loadAnatomySystem("cardiovascular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Ribcage, Spine & Pelvis Context (skeletal.glb, lean selection for 60fps)
              const spineAndPelvis = pickAnatomyParts(
                skelSys,
                /^(Thoracic vertebra|Lumbar vertebra|Sacrum|Hip bone)/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealBoneMaterial(0.82),
                }
              );
              const ribcageXRay = pickAnatomyParts(
                skelSys,
                /^(Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib\.[lr]$|^Sternum$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.2) }
              );
              root.add(spineAndPelvis, ribcageXRay);

              // 2. Real Translucent Abdominal & Diaphragm Muscle Context (muscular.glb)
              const diaphragmMuscle = pickAnatomyParts(
                muscSys,
                /diaphragm/i,
                {
                  exclude: /crus|ligament|tendon/i,
                  material: makeRealMuscleMaterial(0x9f1239, 0.28),
                }
              );
              const abdominalWallXRay = pickAnatomyParts(
                muscSys,
                /^(Rectus abdominis|External oblique)\.[lr]$/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.11) }
              );
              root.add(diaphragmMuscle, abdominalWallXRay);

              // 3. Real Vascular Context (cardiovascular.glb)
              const gutVessels = pickAnatomyParts(
                cardioSys,
                /^(Abdominal aorta|Inferior vena cava|Celiac trunk|Superior mesenteric artery)$/i,
                {
                  material: makeRealOrganMaterial(0xbe123c, {
                    emissive: 0x4c0519,
                    opacity: 0.32,
                    shininess: 65,
                  }),
                }
              );
              root.add(gutVessels);

              // 4. Real Human GI Tract (visceral.glb): Esophagus, Stomach, Small Intestine, Colon
              const esophagus = pickAnatomyParts(viscSys, /esophagus|oesophagus/i, {
                exclude: /artery|vein|nerve|lymph|plexus|ligament/i,
                material: makeRealOrganMaterial(0xf43f5e, {
                  emissive: 0x881337,
                  opacity: 0.62,
                  shininess: 68,
                }),
              });

              const stomach = pickAnatomyParts(
                viscSys,
                /stomach|cardia|fundus of stomach|pylor/i,
                {
                  exclude: /artery|vein|nerve|lymph|ligament|omentum|peritoneum|bursa|impression/i,
                  material: makeRealOrganMaterial(0xf59e0b, {
                    emissive: 0xb45309,
                    opacity: 0.52,
                    shininess: 78,
                  }),
                }
              );

              const smallIntestine = pickAnatomyParts(
                viscSys,
                /duodenum|jejunum|ileum|small intestine/i,
                {
                  exclude: /artery|vein|nerve|lymph|ligament|mesentery|recess|fold|papilla/i,
                  material: makeRealOrganMaterial(0xfb7185, {
                    emissive: 0x9f1239,
                    opacity: 0.72,
                    shininess: 64,
                  }),
                }
              );

              const colon = pickAnatomyParts(
                viscSys,
                /^(Cecum|Ascending colon|Transverse colon|Descending colon|Sigmoid colon)/i,
                {
                  exclude: /artery|vein|nerve|lymph|ligament|mesocolon|appendix/i,
                  material: makeRealOrganMaterial(0x94a3b8, {
                    emissive: 0x334155,
                    opacity: 0.28,
                    shininess: 48,
                  }),
                }
              );

              const { pivot: stomachPivot, center: stomachCenter } = wrapInCenterPivot(
                stomach,
                BODY_LANDMARKS.STOMACH
              );
              const { pivot: intestinePivot, center: intestineCenter } = wrapInCenterPivot(
                smallIntestine,
                new THREE.Vector3(0.0, 0.94, 0.04)
              );

              root.add(esophagus, stomachPivot, intestinePivot, colon);

              // 5. Real Vagus & Gastric Nerves (nervous.glb)
              const vagusNerves = pickAnatomyParts(
                nervSys,
                /(vagus nerve|gastric.*plexus|celiac ganglion|celiac plexus)/i,
                {
                  material: makeRealOrganMaterial(0xfacc15, {
                    emissive: 0xca8a04,
                    opacity: 0.45,
                    shininess: 85,
                  }),
                }
              );
              root.add(vagusNerves);

              // 6. Micro-Physics Overlays anchored to measured real stomach & intestine centers
              const sc = stomachCenter;
              const ic = intestineCenter;

              // Vagus nerve impulse curve descending from esophagus to stomach wall
              const nerveCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(sc.x - 0.03, sc.y + 0.34, sc.z - 0.02),
                new THREE.Vector3(sc.x - 0.02, sc.y + 0.20, sc.z - 0.01),
                new THREE.Vector3(sc.x - 0.01, sc.y + 0.08, sc.z + 0.01),
                new THREE.Vector3(sc.x + 0.01, sc.y + 0.01, sc.z + 0.02),
                new THREE.Vector3(sc.x - 0.03, sc.y - 0.05, sc.z + 0.01),
              ]);
              const nerveSparks = createCurveFlowParticles(nerveCurve, 44, {
                color: 0xfacc15,
                emissive: 0xfde047,
                radius: 0.0045,
                jitter: 0.005,
              });
              root.add(nerveSparks.mesh);

              // 20-ft sweeping curve from stomach pylorus through winding small intestine
              const gutSweepCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(sc.x + 0.02, sc.y + 0.03, sc.z + 0.01),
                new THREE.Vector3(sc.x - 0.02, sc.y - 0.04, sc.z + 0.02),
                new THREE.Vector3(ic.x - 0.05, ic.y + 0.05, ic.z + 0.02),
                new THREE.Vector3(ic.x + 0.05, ic.y + 0.01, ic.z + 0.03),
                new THREE.Vector3(ic.x - 0.04, ic.y - 0.03, ic.z + 0.02),
                new THREE.Vector3(ic.x + 0.04, ic.y - 0.07, ic.z + 0.01),
                new THREE.Vector3(ic.x - 0.02, ic.y - 0.10, ic.z),
              ]);

              // pH 2 acid & bacteria cleaning stream
              const acidFlow = createCurveFlowParticles(gutSweepCurve, 85, {
                color: 0xa3e635,
                emissive: 0x65a30d,
                radius: 0.0055,
                jitter: 0.012,
              });
              root.add(acidFlow.mesh);

              // Food bolus cushion cluster inside stomach lumen (visible on Line 1)
              const foodBolusGroup = new THREE.Group();
              const foodMat = makeTissueMaterial(0xd97706, {
                emissive: 0x78350f,
                emissiveIntensity: 0.22,
                roughness: 0.65,
              });
              const foodOffsets = [
                [-0.02, 0.02, 0.01],
                [0.01, 0.03, 0.0],
                [-0.01, -0.01, 0.015],
                [0.02, -0.02, 0.005],
                [0.0, 0.01, -0.015],
                [-0.025, 0.0, -0.005],
                [0.015, 0.015, 0.015],
                [-0.005, -0.03, 0.0],
              ];
              const foodBoluses = foodOffsets.map(([ox, oy, oz], idx) => {
                const r = 0.014 + (idx % 3) * 0.003;
                const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), foodMat);
                m.position.set(sc.x + ox, sc.y + oy, sc.z + oz);
                foodBolusGroup.add(m);
                return m;
              });
              root.add(foodBolusGroup);

              // Trapped gas bubbles inside stomach & upper intestine lumen
              const gasBubbleMat = makeGlowMaterial(0x22d3ee, 1.15);
              const gasBubbleSeeds = [
                { pos: new THREE.Vector3(sc.x - 0.015, sc.y + 0.025, sc.z + 0.01), phase: 0.0 },
                { pos: new THREE.Vector3(sc.x + 0.015, sc.y - 0.01, sc.z + 0.02), phase: 1.4 },
                { pos: new THREE.Vector3(sc.x - 0.02, sc.y - 0.03, sc.z + 0.005), phase: 2.7 },
                { pos: new THREE.Vector3(ic.x + 0.02, ic.y + 0.03, ic.z + 0.025), phase: 3.9 },
                { pos: new THREE.Vector3(ic.x - 0.03, ic.y - 0.01, ic.z + 0.02), phase: 5.1 },
              ];
              const gasBubbles = gasBubbleSeeds.map((seed) => {
                const m = new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 12), gasBubbleMat);
                m.position.copy(seed.pos);
                root.add(m);
                return { mesh: m, seed };
              });

              // Acoustic echo / vibration rings radiating from hollow stomach
              const echoRingMats = [0, 1, 2].map(() => makeGlowMaterial(0xf59e0b, 1.35));
              const echoRings = echoRingMats.map((mat) => {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.0028, 10, 32), mat);
                ring.position.copy(sc);
                root.add(ring);
                return { ring, mat };
              });

              // Peristaltic squeeze collar ring sweeping down the gut
              const squeezeRingMat = makeGlowMaterial(0xfacc15, 1.4);
              const squeezeRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.042, 0.0035, 10, 28),
                squeezeRingMat
              );
              root.add(squeezeRing);

              const fullGutTarget = new THREE.Vector3(
                (sc.x + ic.x) * 0.5,
                (sc.y + ic.y) * 0.5 + 0.02,
                (sc.z + ic.z) * 0.5
              );

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // 1. Stomach peristaltic squeeze & drum vibration
                  const isCushioned = li === 1;
                  const isDrum = li === 0 || li === 2 || li === 7;
                  const isWave = li === 4 || li === 5;
                  const squeezeFreq = isCushioned ? 3.2 : isDrum ? 6.4 : 4.8;
                  const squeezeAmp = isCushioned ? 0.04 : isDrum ? 0.12 : 0.08;
                  const pulse = Math.sin(t * squeezeFreq);
                  const vib = isDrum || li === 6 ? Math.sin(t * 28) * 0.018 : 0;

                  stomachPivot.scale.set(
                    1 + pulse * squeezeAmp + vib,
                    1 - pulse * squeezeAmp * 0.45,
                    1 + pulse * squeezeAmp * 1.15 - vib
                  );

                  // Small intestine continuous peristalsis
                  const gutWave = Math.sin(t * (li === 5 ? 7.5 : 4.2));
                  intestinePivot.scale.set(
                    1 + gutWave * (li === 5 ? 0.065 : 0.03),
                    1 - gutWave * 0.02,
                    1 + gutWave * (li === 5 ? 0.075 : 0.03)
                  );

                  // Stomach material highlight by beat
                  setGroupMaterialState(stomach, {
                    color: isCushioned ? 0x34d399 : li === 6 ? 0x22d3ee : 0xf59e0b,
                    emissive: isCushioned ? 0x065f46 : li === 6 ? 0x0e7490 : 0xb45309,
                    emissiveIntensity: isDrum ? 0.34 + 0.2 * Math.max(0, pulse) : 0.2,
                    opacity: isCushioned ? 0.44 : 0.54,
                  });

                  // 2. Food bolus cushion (Line 1)
                  const foodVis =
                    li === 1
                      ? ramp(scT, 0.05, 0.4)
                      : li === 2
                        ? 1 - ramp(scT, 0.0, 0.45)
                        : 0;
                  foodBolusGroup.visible = foodVis > 0.02;
                  for (let i = 0; i < foodBoluses.length; i++) {
                    const b = foodBoluses[i];
                    const s = foodVis * (0.92 + 0.08 * Math.sin(t * 3 + i));
                    b.scale.setScalar(Math.max(0.001, s));
                  }

                  // 3. Echo / drum vibration rings (Lines 0, 2, 6, 7)
                  const showEcho = li === 0 || li === 2 || li === 6 || li === 7;
                  for (let i = 0; i < echoRings.length; i++) {
                    const { ring, mat } = echoRings[i];
                    ring.visible = showEcho;
                    if (!showEcho) continue;
                    const phase = ((t * (li === 2 || li === 6 ? 1.15 : 0.85) + i / 3) % 1);
                    const ringScale = 0.55 + phase * (isCushioned ? 0.45 : 1.55);
                    ring.scale.setScalar(ringScale);
                    ring.rotation.x = Math.sin(t * 1.3 + i) * 0.35;
                    ring.rotation.y = Math.cos(t * 1.1 + i) * 0.35;
                    const echoCol = li === 6 ? 0x22d3ee : li === 2 ? 0xfb7185 : 0xf59e0b;
                    mat.color.setHex(echoCol);
                    mat.emissive.setHex(echoCol);
                    mat.opacity = (1 - phase) * 0.85;
                    mat.transparent = true;
                  }

                  // 4. Vagus nerve sparks (Line 4 cleaning wave trigger, subtle otherwise)
                  const nerveActive = li === 4;
                  nerveSparks.mesh.visible = nerveActive || li === 3;
                  nerveSparks.update(t, nerveActive ? 0.55 : 0.22, false, nerveActive ? 1.1 : 0.6);
                  setGroupMaterialState(vagusNerves, {
                    emissiveIntensity: nerveActive ? 0.75 + 0.35 * Math.sin(t * 10) : 0.16,
                    opacity: nerveActive ? 0.92 : 0.32,
                  });

                  // 5. Sweeping pH 2 acid & peristaltic ring down 20 ft intestine (Lines 4, 5, 6)
                  acidFlow.mesh.visible = li >= 3 && li <= 6;
                  acidFlow.update(
                    t,
                    li === 5 ? 0.48 : li === 4 ? 0.28 : 0.16,
                    false,
                    li === 5 ? 1.25 : 0.85
                  );

                  squeezeRing.visible = isWave;
                  if (isWave) {
                    const u = (t * (li === 5 ? 0.55 : 0.38)) % 1;
                    const pt = gutSweepCurve.getPointAt(u);
                    const tan = gutSweepCurve.getTangentAt(u);
                    squeezeRing.position.copy(pt);
                    squeezeRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
                    squeezeRingMat.color.setHex(li === 5 ? 0xa3e635 : 0xfacc15);
                    squeezeRingMat.emissive.setHex(li === 5 ? 0x84cc16 : 0xfacc15);
                  }

                  // 6. Trapped gas bubbles popping & echoing (Lines 0, 2, 6, 7)
                  const showBubbles = li === 0 || li === 2 || li === 6 || li === 7;
                  for (const { mesh, seed } of gasBubbles) {
                    mesh.visible = showBubbles;
                    if (!showBubbles) continue;
                    const cycle = ((t * (li === 6 ? 1.35 : 0.75) + seed.phase) % 1);
                    // Swell then pop sharply at cycle > 0.85
                    const popScale = cycle < 0.85 ? 0.4 + cycle * 1.1 : lerp(1.35, 0.05, (cycle - 0.85) / 0.15);
                    mesh.scale.setScalar(popScale);
                    mesh.position.y = seed.pos.y + Math.sin(t * 4 + seed.phase) * 0.008;
                  }

                  // Studio accent lighting per beat
                  lights.accent.color.setHex(
                    li === 1 ? 0x34d399 : li === 4 ? 0xfacc15 : li === 5 ? 0xa3e635 : li === 6 ? 0x22d3ee : 0xf59e0b
                  );
                  lights.accent.intensity = li === 2 || li === 4 || li === 6 ? 2.6 : 1.9;

                  // 7. Smooth Z-Anatomy camera choreography (loops seamlessly back to Frame 1 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, sc, {
                      azimuth: -0.35 + scT * 0.14,
                      elevation: 0.1,
                      distance: lerp(0.72, 0.56, ramp(scT, 0, 3.2)),
                    });
                  } else if (li === 1) {
                    aimCameraAtAnatomy(camera, sc, {
                      azimuth: 0.32 - scT * 0.11,
                      elevation: 0.12,
                      distance: 0.54,
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, sc, {
                      azimuth: -0.15 + scT * 0.12,
                      elevation: 0.08,
                      distance: 0.5,
                      shakeAmp: 0.0022,
                      t,
                    });
                  } else if (li === 3) {
                    const u = ramp(scT, 0, 1.1);
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(sc, fullGutTarget, u), {
                      azimuth: 0.35 - scT * 0.12,
                      elevation: 0.12,
                      distance: lerp(0.54, 0.86, u),
                    });
                  } else if (li === 4) {
                    const nerveFocus = new THREE.Vector3(sc.x, sc.y + 0.08, sc.z);
                    aimCameraAtAnatomy(camera, nerveFocus, {
                      azimuth: -0.25 + scT * 0.13,
                      elevation: 0.14,
                      distance: 0.62,
                    });
                  } else if (li === 5) {
                    const u = ramp(scT, 0, 1.2);
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(sc, ic, u), {
                      azimuth: 0.28 - scT * 0.12,
                      elevation: 0.08,
                      distance: 0.58,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, sc, {
                      azimuth: -0.18 + Math.sin(scT * 1.8) * 0.2,
                      elevation: 0.09,
                      distance: 0.48,
                      shakeAmp: 0.0032,
                      t,
                    });
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(camera, sc, {
                      azimuth: lerp(0.18, -0.35, u),
                      elevation: lerp(0.09, 0.1, u),
                      distance: lerp(0.5, 0.72, u),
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
  id: "e130",
  component: EpisodeE130,
  flags: { progress: true, chapters: true },
};

export default def;
