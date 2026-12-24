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
  { label: "TINY PLUG STRANGLES EXIT", color: "#fb7185" },
  { label: "2 MM EXIT BLOCKED · SWELLING", color: "#f97316" },
  { label: "BACTERIA MULTIPLY · GAS PRESSURE", color: "#a3e635" },
  { label: "VESSELS KINK · BLOOD CLAMPED", color: "#ef4444" },
  { label: "SAFEHOUSE FOR GOOD BACTERIA", color: "#34d399" },
  { label: "OXYGEN STARVED · DARK PURPLE", color: "#a855f7" },
  { label: "WALL TEAR · BACTERIA BLAST", color: "#ef4444" },
  { label: "KEEP BUNKER OR REMOVE IT?", color: "#38bdf8" },
];

function wrapInCenterPivot(obj: THREE.Object3D, fallback: THREE.Vector3) {
  const { box, center, size } = measureAnatomyGroup(obj);
  const c = center.lengthSq() > 0.01 ? center : fallback.clone();
  const pivot = new THREE.Group();
  pivot.position.copy(c);
  obj.position.sub(c);
  pivot.add(obj);
  return { pivot, center: c, box, size };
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
    a: (i * 2.39996) % (Math.PI * 2),
    r: 0.25 + ((i * 0.37) % 0.75),
    y: ((i * 0.618) % 1) * 2 - 1,
    spd: 0.8 + ((i * 0.29) % 1.4),
  }));
  return { mesh, dummy, seeds, mat };
}

const EpisodeE131: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#16081a"
            setup={async (scene) => {
              const [skelSys, muscSys, viscSys, cardioSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Pelvis, Lumbar Spine & Lower Ribs Context (skeletal.glb, lean selection)
              const pelvisAndSpine = pickAnatomyParts(
                skelSys,
                /^(Hip bone\.[lr]|Sacrum|Lumbar vertebra)/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealBoneMaterial(0.84),
                }
              );
              const lowerRibsXRay = pickAnatomyParts(
                skelSys,
                /^(Ninth|Tenth|Eleventh|Twelfth) rib\.[lr]$/i,
                { material: makeRealXRayMaterial(0xcbd5e1, 0.2) }
              );
              root.add(pelvisAndSpine, lowerRibsXRay);

              // 2. Real Right Iliac Fossa Muscle Context (muscular.glb)
              const iliacMuscles = pickAnatomyParts(
                muscSys,
                /^(Iliacus|Psoas major)\.r$/i,
                { material: makeRealMuscleMaterial(0x9f1239, 0.24) }
              );
              const absXRay = pickAnatomyParts(
                muscSys,
                /^(Rectus abdominis|External oblique)\.r$/i,
                { material: makeRealXRayMaterial(0xfb7185, 0.1) }
              );
              root.add(iliacMuscles, absXRay);

              // 3. Real Vascular Context (cardiovascular.glb)
              const majorVessels = pickAnatomyParts(
                cardioSys,
                /^(Abdominal aorta|Inferior vena cava|Superior mesenteric artery|Superior mesenteric vein|Ileocolic artery|Ileocolic vein|Appendicular artery|Appendicular vein)/i,
                {
                  exclude: /capillary|plexus/i,
                  material: makeRealOrganMaterial(0xbe123c, {
                    emissive: 0x4c0519,
                    opacity: 0.45,
                    shininess: 68,
                  }),
                }
              );
              root.add(majorVessels);

              // 4. Real Human GI Target (visceral.glb): Appendix, Cecum, Colon & Ileum
              const appendix = pickAnatomyParts(viscSys, /appendix/i, {
                exclude: /artery|vein|nerve|lymph|mesoappendix|epiploic|testis|epididymis/i,
                material: makeRealOrganMaterial(0xf43f5e, {
                  emissive: 0x9f1239,
                  opacity: 0.92,
                  shininess: 76,
                }),
              });

              const cecum = pickAnatomyParts(viscSys, /^Cecum/i, {
                exclude: /artery|vein|nerve|lymph|ligament|fold/i,
                material: makeRealOrganMaterial(0xfb7185, {
                  emissive: 0x881337,
                  opacity: 0.56,
                  shininess: 64,
                }),
              });

              const colonContext = pickAnatomyParts(
                viscSys,
                /^(Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Ileum)/i,
                {
                  exclude: /artery|vein|nerve|lymph|ligament|mesocolon|appendix|recess|fold/i,
                  material: makeRealOrganMaterial(0x94a3b8, {
                    emissive: 0x334155,
                    opacity: 0.24,
                    shininess: 48,
                  }),
                }
              );

              const defaultFocus = BODY_LANDMARKS.STOMACH.clone().add(new THREE.Vector3(-0.08, -0.16, 0.01));
              const { pivot: appendixPivot, center: ac, box: appBox } = wrapInCenterPivot(
                appendix,
                defaultFocus
              );
              const { pivot: cecumPivot, center: cc } = wrapInCenterPivot(
                cecum,
                defaultFocus.clone().add(new THREE.Vector3(0.01, 0.05, 0))
              );
              root.add(colonContext, cecumPivot, appendixPivot);

              // Anchor micro-physics directly to measured real appendix & cecum centers
              const orificePos = new THREE.Vector3().lerpVectors(ac, cc, 0.45);
              orificePos.y = Math.min(cc.y - 0.01, appBox.max.y - 0.004);
              const tipPos = new THREE.Vector3(
                ac.x - (cc.x - ac.x) * 0.35,
                appBox.min.y + 0.006,
                ac.z + 0.006
              );
              const midPos = new THREE.Vector3().lerpVectors(orificePos, tipPos, 0.5);

              // 5. Fecalith Plug at the 2mm appendiceal exit + glowing constriction ring
              const plugGroup = new THREE.Group();
              const plugCore = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.0075, 1),
                makeTissueMaterial(0xd97706, { emissive: 0x92400e, emissiveIntensity: 0.55, roughness: 0.65 })
              );
              const plugRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.011, 0.0018, 10, 24),
                makeGlowMaterial(0xfbbf24, 1.4)
              );
              plugRing.rotation.x = Math.PI / 2;
              plugGroup.add(plugCore, plugRing);
              plugGroup.position.copy(orificePos);
              root.add(plugGroup);

              // 6. Outer Appendicular Artery (Red) & Vein (Blue) + Kink Clamp Rings
              const arteryCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(orificePos.x + 0.014, orificePos.y + 0.025, orificePos.z + 0.008),
                new THREE.Vector3(orificePos.x + 0.012, orificePos.y, orificePos.z + 0.01),
                new THREE.Vector3(midPos.x + 0.011, midPos.y, midPos.z + 0.011),
                new THREE.Vector3(tipPos.x + 0.008, tipPos.y, tipPos.z + 0.008),
              ]);
              const veinCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(tipPos.x - 0.006, tipPos.y, tipPos.z + 0.01),
                new THREE.Vector3(midPos.x - 0.009, midPos.y, midPos.z + 0.012),
                new THREE.Vector3(orificePos.x - 0.009, orificePos.y, orificePos.z + 0.01),
                new THREE.Vector3(orificePos.x - 0.008, orificePos.y + 0.025, orificePos.z + 0.008),
              ]);

              const arterialFlow = createCurveFlowParticles(arteryCurve, 34, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.003,
                jitter: 0.002,
              });
              const venousFlow = createCurveFlowParticles(veinCurve, 34, {
                color: 0x3b82f6,
                emissive: 0x1d4ed8,
                radius: 0.003,
                jitter: 0.002,
              });
              root.add(arterialFlow.mesh, venousFlow.mesh);

              // Vascular kink clamp rings on the outer wall
              const clampMat = makeGlowMaterial(0xef4444, 1.5);
              const makeClampRing = (pos: THREE.Vector3) => {
                const m = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0018, 10, 24), clampMat);
                m.position.copy(pos);
                m.rotation.x = Math.PI / 2;
                root.add(m);
                return m;
              };
              const clampUpper = makeClampRing(orificePos.clone().add(new THREE.Vector3(0.002, -0.006, 0.008)));
              const clampLower = makeClampRing(midPos.clone().add(new THREE.Vector3(0.002, 0, 0.009)));

              // 7. Internal Trapped Fluid + Bacteria Swarm + Gas Bubbles + Rupture Blast
              const lumenCurve = new THREE.CatmullRomCurve3([
                cc.clone().add(new THREE.Vector3(0, 0.02, 0)),
                orificePos,
                midPos,
                tipPos,
              ]);
              const fluidFlow = createCurveFlowParticles(lumenCurve, 36, {
                color: 0xf97316,
                emissive: 0xea580c,
                radius: 0.0034,
                jitter: 0.003,
              });
              root.add(fluidFlow.mesh);

              const bacteriaSwarm = createSwarmInstances(48, 0.0034, 0xa3e635, 0x65a30d);
              const gasSwarm = createSwarmInstances(26, 0.0046, 0x22d3ee, 0x0891b2);
              const ruptureBurst = createSwarmInstances(56, 0.0042, 0xef4444, 0x84cc16);
              root.add(bacteriaSwarm.mesh, gasSwarm.mesh, ruptureBurst.mesh);

              // Rupture tear fissure ring
              const tearRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.014, 0.0028, 12, 26),
                makeGlowMaterial(0xef4444, 1.9)
              );
              tearRing.position.copy(midPos).add(new THREE.Vector3(0, 0, 0.015));
              tearRing.visible = false;
              root.add(tearRing);

              const macroTarget = ac.clone().lerp(cc, 0.35);
              const wideTarget = cc.clone().add(new THREE.Vector3(0.04, 0.02, 0));

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Smooth loop-back factor on final line
                  const loopOut = li === 7 ? smoothstep(ramp(scT, 0.15, 2.2)) : 0;

                  // Plug motion: wedges tightly into 2mm orifice on line 0, releases on line 7 loop
                  const plugIn =
                    li === 0
                      ? smoothstep(ramp(scT, 0.15, 0.85))
                      : li === 7
                        ? 1 - loopOut
                        : 1;
                  plugGroup.position.lerpVectors(
                    cc.clone().add(new THREE.Vector3(0.005, 0.032, 0.006)),
                    orificePos,
                    plugIn
                  );
                  const plugPulse = 1 + 0.12 * Math.sin(t * 7.5);
                  plugGroup.scale.setScalar(plugPulse);

                  // Appendix swelling & color progression
                  let swell = 0;
                  if (li === 0) swell = 0.08 * plugIn + 0.04 * Math.sin(t * 5);
                  else if (li === 1) swell = lerp(0.1, 0.42, smoothstep(ramp(scT, 0.1, 1.8)));
                  else if (li === 2) swell = 0.42 + 0.1 * Math.sin(t * 10);
                  else if (li === 3) swell = 0.46 + 0.04 * Math.sin(t * 6);
                  else if (li === 4) swell = 0.28 + 0.05 * Math.sin(t * 4);
                  else if (li === 5) swell = lerp(0.46, 0.58, smoothstep(ramp(scT, 0.1, 1.6)));
                  else if (li === 6) swell = lerp(0.58, 0.22, ramp(scT, 0.1, 0.6));
                  else swell = lerp(0.22, 0.08, loopOut);

                  appendixPivot.scale.set(1 + swell, 1 + swell * 0.28, 1 + swell);
                  cecumPivot.scale.setScalar(1 + 0.025 * Math.sin(t * 2.5));

                  // Color & X-ray state of real appendix mesh
                  if (li === 2) {
                    setGroupPhongState(appendix, {
                      color: 0xf43f5e,
                      emissive: 0xbe123c,
                      emissiveIntensity: 0.34,
                      opacity: 0.44,
                    });
                  } else if (li === 4) {
                    setGroupPhongState(appendix, {
                      color: 0x10b981,
                      emissive: 0x047857,
                      emissiveIntensity: 0.36,
                      opacity: 0.58,
                    });
                  } else if (li === 5 || li === 6) {
                    const pAmt = li === 5 ? smoothstep(ramp(scT, 0.15, 1.8)) : 1;
                    setGroupPhongState(appendix, {
                      color: pAmt > 0.4 ? 0x581c87 : 0xbe123c,
                      emissive: pAmt > 0.4 ? 0x3b0764 : 0x881337,
                      emissiveIntensity: 0.42,
                      opacity: li === 6 ? 0.82 : 0.92,
                    });
                  } else {
                    setGroupPhongState(appendix, {
                      color: 0xf43f5e,
                      emissive: 0x9f1239,
                      emissiveIntensity: 0.22 + swell * 0.3,
                      opacity: 0.92,
                    });
                  }

                  // Blood flow clamping on lines 3, 5, 6
                  const clampAmt =
                    li === 3
                      ? smoothstep(ramp(scT, 0.2, 1.3))
                      : li === 4
                        ? 0.25
                        : li === 5 || li === 6
                          ? 0.95
                          : li === 7
                            ? lerp(0.9, 0.0, loopOut)
                            : 0.08;

                  const bloodSpeed = lerp(0.38, 0.015, clampAmt);
                  arterialFlow.update(t, bloodSpeed, false, 1.0);
                  venousFlow.update(t, bloodSpeed, false, 1.0);

                  clampUpper.visible = clampAmt > 0.2;
                  clampLower.visible = clampAmt > 0.2;
                  const clampScale = lerp(1.35, 0.65, clampAmt);
                  clampUpper.scale.setScalar(clampScale);
                  clampLower.scale.setScalar(clampScale);

                  // Internal trapped fluid surge (rebounds at plug on line 1)
                  fluidFlow.mesh.visible = li <= 2 || li === 7;
                  fluidFlow.update(t, li === 1 ? 0.32 : 0.14, li === 1 && Math.sin(t * 6) < 0, 1.0);

                  // Bacteria swarm inside appendix (lines 1..5, plus healthy bunker glow on line 4)
                  const showSwarm = li >= 1 && li <= 5;
                  bacteriaSwarm.mesh.visible = showSwarm;
                  if (showSwarm) {
                    const isGood = li === 4;
                    bacteriaSwarm.mat.color.setHex(isGood ? 0x34d399 : 0xa3e635);
                    bacteriaSwarm.mat.emissive.setHex(isGood ? 0x059669 : 0x65a30d);
                    const activeCount = li === 1 ? 16 : li === 2 ? 48 : 36;
                    for (let i = 0; i < bacteriaSwarm.seeds.length; i++) {
                      const s = bacteriaSwarm.seeds[i];
                      const visible = i < activeCount;
                      const rad = visible ? (0.008 + swell * 0.006) * s.r : 0;
                      const ang = s.a + t * s.spd * (li === 2 ? 3.2 : 1.4);
                      bacteriaSwarm.dummy.position.set(
                        midPos.x + Math.cos(ang) * rad,
                        midPos.y + s.y * 0.022,
                        midPos.z + Math.sin(ang) * rad
                      );
                      bacteriaSwarm.dummy.scale.setScalar(visible ? 0.9 + 0.25 * Math.sin(t * 9 + i) : 0.0001);
                      bacteriaSwarm.dummy.updateMatrix();
                      bacteriaSwarm.mesh.setMatrixAt(i, bacteriaSwarm.dummy.matrix);
                    }
                    bacteriaSwarm.mesh.instanceMatrix.needsUpdate = true;
                  }

                  // Expanding gas bubbles on line 2
                  gasSwarm.mesh.visible = li === 2;
                  if (li === 2) {
                    for (let i = 0; i < gasSwarm.seeds.length; i++) {
                      const s = gasSwarm.seeds[i];
                      const u = ((t * 0.7 * s.spd + i * 0.13) % 1);
                      const rad = lerp(0.002, 0.015, u);
                      const ang = s.a + t * 1.5;
                      gasSwarm.dummy.position.set(
                        midPos.x + Math.cos(ang) * rad,
                        midPos.y + s.y * 0.02,
                        midPos.z + Math.sin(ang) * rad
                      );
                      gasSwarm.dummy.scale.setScalar(0.5 + u * 0.9);
                      gasSwarm.dummy.updateMatrix();
                      gasSwarm.mesh.setMatrixAt(i, gasSwarm.dummy.matrix);
                    }
                    gasSwarm.mesh.instanceMatrix.needsUpdate = true;
                  }

                  // Rupture tear & blast eruption on line 6
                  const tearAmt = li === 6 ? smoothstep(ramp(scT, 0.1, 0.55)) : li === 7 ? 1 - loopOut : 0;
                  tearRing.visible = tearAmt > 0.05;
                  tearRing.scale.setScalar(0.5 + tearAmt * 1.1);

                  ruptureBurst.mesh.visible = li === 6 || (li === 7 && loopOut < 0.45);
                  if (ruptureBurst.mesh.visible) {
                    const blastT = li === 6 ? ramp(scT, 0.15, 2.2) : 1;
                    const fade = li === 7 ? 1 - loopOut / 0.45 : 1;
                    for (let i = 0; i < ruptureBurst.seeds.length; i++) {
                      const s = ruptureBurst.seeds[i];
                      const dist = blastT * (0.04 + s.r * 0.14);
                      const ang = s.a + i * 0.2;
                      ruptureBurst.dummy.position.set(
                        tearRing.position.x + Math.cos(ang) * dist,
                        tearRing.position.y + s.y * dist * 0.85,
                        tearRing.position.z + Math.abs(Math.sin(ang)) * dist * 0.9
                      );
                      ruptureBurst.dummy.scale.setScalar(fade * (0.8 + 0.4 * Math.sin(t * 14 + i)));
                      ruptureBurst.dummy.updateMatrix();
                      ruptureBurst.mesh.setMatrixAt(i, ruptureBurst.dummy.matrix);
                    }
                    ruptureBurst.mesh.instanceMatrix.needsUpdate = true;
                  }

                  // Studio accent light color
                  lights.accent.color.setHex(
                    li === 4 ? 0x34d399 : li === 5 ? 0xa855f7 : li === 6 ? 0xef4444 : 0x22d3ee
                  );
                  lights.accent.intensity = li === 6 || li === 2 ? 2.9 : 1.9;

                  // Smooth camera choreography in real human meter scale (loops back to Frame 0 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, macroTarget, {
                      azimuth: -0.45 + scT * 0.08,
                      elevation: 0.12,
                      distance: lerp(0.46, 0.36, smoothstep(ramp(scT, 0.2, 2.5))),
                    });
                  } else if (li === 1) {
                    aimCameraAtAnatomy(camera, macroTarget, {
                      azimuth: -0.05 + scT * 0.07,
                      elevation: 0.1,
                      distance: 0.32,
                    });
                  } else if (li === 2) {
                    aimCameraAtAnatomy(camera, midPos, {
                      azimuth: 0.28 - scT * 0.06,
                      elevation: 0.08,
                      distance: 0.29,
                      shakeAmp: 0.0012,
                      t,
                    });
                  } else if (li === 3) {
                    aimCameraAtAnatomy(camera, midPos, {
                      azimuth: -0.35 + scT * 0.1,
                      elevation: 0.12,
                      distance: 0.31,
                    });
                  } else if (li === 4) {
                    aimCameraAtAnatomy(camera, wideTarget, {
                      azimuth: 0.15 - scT * 0.06,
                      elevation: 0.14,
                      distance: 0.48,
                    });
                  } else if (li === 5) {
                    aimCameraAtAnatomy(camera, macroTarget, {
                      azimuth: -0.15 + scT * 0.08,
                      elevation: 0.1,
                      distance: 0.33,
                    });
                  } else if (li === 6) {
                    aimCameraAtAnatomy(camera, midPos, {
                      azimuth: 0.22 + scT * 0.08,
                      elevation: 0.09,
                      distance: 0.36,
                      shakeAmp: 0.005,
                      t,
                    });
                  } else {
                    aimCameraAtAnatomy(camera, new THREE.Vector3().lerpVectors(midPos, macroTarget, loopOut), {
                      azimuth: lerp(0.4, -0.45, loopOut),
                      elevation: lerp(0.09, 0.12, loopOut),
                      distance: lerp(0.36, 0.46, loopOut),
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
  id: "e131",
  component: EpisodeE131,
  flags: { neon: true },
};

export default def;
