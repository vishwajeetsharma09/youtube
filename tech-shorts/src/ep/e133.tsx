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
  { label: "KNEE FLARES · CAPSULE DROPS BLIND", color: "#fb7185" },
  { label: "20 MIN: ACID FREES BLUE PARTICLES", color: "#22d3ee" },
  { label: "60S: HEART FLOODS ENTIRE BODY", color: "#38bdf8" },
  { label: "INJURED KNEE PUMPS YELLOW ALARMS", color: "#facc15" },
  { label: "ZERO STEERING · HEALTHY TISSUE QUIET", color: "#34d399" },
  { label: "MOLECULES JAM ENZYME RECEPTORS", color: "#22d3ee" },
  { label: "SPINE PAIN SPIKE QUIETS DOWN", color: "#a855f7" },
  { label: "KNEE CALMS · SWALLOW A BLIND FLOOD?", color: "#38bdf8" },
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

function createBurstInstances(
  count: number,
  radius: number,
  color: number,
  emissive: number
) {
  const geom = new THREE.SphereGeometry(radius, 10, 8);
  const mat = makeGlowMaterial(color, 1.25);
  mat.emissive.setHex(emissive);
  const mesh = new THREE.InstancedMesh(geom, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const seeds = Array.from({ length: count }, (_, i) => ({
    a: (i * 2.39996) % (Math.PI * 2),
    b: ((i * 0.618) % 1) * Math.PI - Math.PI * 0.5,
    r: 0.3 + ((i * 0.37) % 0.7),
    spd: 0.75 + ((i * 0.29) % 1.15),
    phase: (i * 0.43) % 1,
  }));
  return { mesh, dummy, seeds, mat };
}

const EpisodeE133: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgBottom="#14091b"
            setup={async (scene) => {
              const [skelSys, muscSys, viscSys, cardioSys, nervSys] = await Promise.all([
                loadAnatomySystem("skeletal"),
                loadAnatomySystem("muscular"),
                loadAnatomySystem("visceral"),
                loadAnatomySystem("cardiovascular"),
                loadAnatomySystem("nervous"),
              ]);

              const root = new THREE.Group();
              scene.add(root);

              // 1. Real Human Skeleton (lean focal + context selection for fast 60fps rendering)
              const kneeBones = pickAnatomyParts(
                skelSys,
                /^(Femur|Patella|Tibia|Fibula)\.l$/i,
                { material: makeRealBoneMaterial(0.95) }
              );
              const contextBones = pickAnatomyParts(
                skelSys,
                /^(Femur|Patella|Tibia)\.r$|^Hip bone\.[lr]$|^Sacrum$|^(Lumbar|Thoracic) vertebra|^Sternum$|^(First|Third|Fifth|Seventh|Ninth) rib\.[lr]$|^Frontal bone$|^Mandible$/i,
                {
                  exclude: /cartilage|ligament|membrane/i,
                  material: makeRealXRayMaterial(0xcbd5e1, 0.2),
                }
              );
              root.add(kneeBones, contextBones);

              const patellaOnly = pickAnatomyParts(skelSys, /^Patella\.l$/i, {
                material: makeRealBoneMaterial(0.96),
              });
              const { center: kneeCenter } = measureAnatomyGroup(patellaOnly);
              const kC = kneeCenter.lengthSq() > 0.01 ? kneeCenter : new THREE.Vector3(0.088, 0.49, 0.02);

              // 2. Real Knee & Thigh Muscle Context (translucent cutaway)
              const kneeMuscles = pickAnatomyParts(
                muscSys,
                /^(Rectus femoris|Vastus lateralis|Vastus medialis|Gastrocnemius)\.l$/i,
                { material: makeRealMuscleMaterial(0xbe123c, 0.26) }
              );
              root.add(kneeMuscles);

              // 3. Real Digestive Organs: Esophagus + Stomach (centered in pivot)
              const esophagus = pickAnatomyParts(viscSys, /esophagus|oesophagus/i, {
                exclude: /artery|vein|nerve|lymph|plexus|ligament/i,
                material: makeRealOrganMaterial(0xf43f5e, {
                  emissive: 0x881337,
                  opacity: 0.48,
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
                    opacity: 0.5,
                    shininess: 78,
                  }),
                }
              );
              const { pivot: stomachPivot, center: stomachCenter } = wrapInCenterPivot(
                stomach,
                BODY_LANDMARKS.STOMACH
              );
              root.add(esophagus, stomachPivot);

              // 4. Real Heart & Major Systemic Vessels (cardiovascular.glb)
              const heartMat = makeRealOrganMaterial(0xe11d48, { emissive: 0x881337, shininess: 74 });
              const realHeart = pickAnatomyParts(
                cardioSys,
                /ventricle|atrium|coronary|aortic|pulmonary trunk/i,
                { exclude: /lobar|segmental|apical/i, material: heartMat }
              );
              const { pivot: heartPivot, center: heartCenter } = wrapInCenterPivot(
                realHeart,
                BODY_LANDMARKS.CHEST_HEART
              );
              const systemicArteries = pickAnatomyParts(
                cardioSys,
                /^(Aorta|Thoracic aorta|Abdominal aorta|Common carotid artery\.[lr]|Subclavian artery\.[lr]|Common iliac artery\.[lr]|Femoral artery\.[lr]|Popliteal artery\.[lr])$/i,
                {
                  material: makeRealOrganMaterial(0xdc2626, {
                    emissive: 0x7f1d1d,
                    opacity: 0.48,
                    shininess: 72,
                  }),
                }
              );
              root.add(heartPivot, systemicArteries);

              // 5. Real Spinal Cord & Left Leg Pain Nerve Pathway (nervous.glb)
              const painNerves = pickAnatomyParts(
                nervSys,
                /^(Spinal cord|Sciatic nerve\.l|Femoral nerve\.l|Tibial nerve\.l)$/i,
                {
                  exclude: /branch|twig|rootlet/i,
                  material: makeRealOrganMaterial(0xfacc15, {
                    emissive: 0xca8a04,
                    opacity: 0.72,
                    shininess: 86,
                  }),
                }
              );
              root.add(painNerves);

              // 6. Micro-Physics Overlays anchored in real meter coordinates

              // Swallowed blue-and-white painkiller capsule dropping down esophagus into stomach
              const capsuleGroup = new THREE.Group();
              const capMatBlue = makeTissueMaterial(0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.45 });
              const capMatWhite = makeTissueMaterial(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 0.25 });
              const capTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.016, 8, 16), capMatBlue);
              capTop.position.y = 0.007;
              const capBot = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.016, 8, 16), capMatWhite);
              capBot.position.y = -0.007;
              capsuleGroup.add(capTop, capBot);
              root.add(capsuleGroup);

              const capsuleCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.0, 1.48, 0.02),
                new THREE.Vector3(0.01, 1.32, 0.015),
                new THREE.Vector3(0.03, 1.18, 0.025),
                stomachCenter.clone(),
              ]);

              // Stomach acid pool glow inside real stomach
              const acidPool = new THREE.Mesh(
                new THREE.SphereGeometry(0.036, 20, 16),
                makeGlowMaterial(0xa3e635, 1.2)
              );
              acidPool.position.copy(stomachCenter).add(new THREE.Vector3(0, -0.012, 0));
              acidPool.scale.set(1.3, 0.75, 0.9);
              root.add(acidPool);

              // Blue drug particles bursting from dissolved capsule in stomach
              const stomachDrugBurst = createBurstInstances(55, 0.0046, 0x22d3ee, 0x0284c7);
              root.add(stomachDrugBurst.mesh);

              // Systemic arterial blood + drug flow curves (head, chest/arms, and left/right legs to toes)
              const headCurve = new THREE.CatmullRomCurve3([
                heartCenter.clone(),
                new THREE.Vector3(0.0, 1.42, 0.01),
                new THREE.Vector3(0.0, 1.63, 0.01),
              ]);
              const chestCurve = new THREE.CatmullRomCurve3([
                heartCenter.clone(),
                new THREE.Vector3(0.11, 1.35, 0.0),
                new THREE.Vector3(0.2, 1.18, 0.0),
              ]);
              const legCurve = new THREE.CatmullRomCurve3([
                heartCenter.clone(),
                new THREE.Vector3(0.01, 1.02, 0.01),
                new THREE.Vector3(0.075, 0.75, 0.01),
                kC.clone().add(new THREE.Vector3(0, 0, -0.015)),
                new THREE.Vector3(0.085, 0.24, -0.02),
                new THREE.Vector3(0.085, 0.04, 0.04),
              ]);
              const rightLegCurve = new THREE.CatmullRomCurve3([
                heartCenter.clone(),
                new THREE.Vector3(-0.01, 1.02, 0.01),
                new THREE.Vector3(-0.075, 0.75, 0.01),
                new THREE.Vector3(-0.085, 0.49, 0.0),
                new THREE.Vector3(-0.085, 0.04, 0.04),
              ]);

              const rbcLegFlow = createCurveFlowParticles(legCurve, 65, {
                color: 0xf43f5e,
                emissive: 0xe11d48,
                radius: 0.0044,
                discShape: true,
                jitter: 0.006,
              });
              const drugHeadFlow = createCurveFlowParticles(headCurve, 35, {
                color: 0x22d3ee,
                emissive: 0x0ea5e9,
                radius: 0.0046,
                jitter: 0.008,
              });
              const drugChestFlow = createCurveFlowParticles(chestCurve, 30, {
                color: 0x22d3ee,
                emissive: 0x0ea5e9,
                radius: 0.0044,
                jitter: 0.008,
              });
              const drugLegFlow = createCurveFlowParticles(legCurve, 70, {
                color: 0x22d3ee,
                emissive: 0x0ea5e9,
                radius: 0.0048,
                jitter: 0.009,
              });
              const drugRightLegFlow = createCurveFlowParticles(rightLegCurve, 40, {
                color: 0x22d3ee,
                emissive: 0x0ea5e9,
                radius: 0.0044,
                jitter: 0.008,
              });
              root.add(
                rbcLegFlow.mesh,
                drugHeadFlow.mesh,
                drugChestFlow.mesh,
                drugLegFlow.mesh,
                drugRightLegFlow.mesh
              );

              // Injured knee inflammation aura & yellow prostaglandin alarms
              const kneeFlareAura = new THREE.Mesh(
                new THREE.SphereGeometry(0.056, 22, 18),
                makeTissueMaterial(0xef4444, { emissive: 0xdc2626, emissiveIntensity: 0.9, opacity: 0.38 })
              );
              kneeFlareAura.position.copy(kC);
              root.add(kneeFlareAura);

              const prostaglandinBurst = createBurstInstances(48, 0.0045, 0xfacc15, 0xeab308);
              root.add(prostaglandinBurst.mesh);

              // Enzyme receptor dock rings at the injured knee (line 5)
              const receptorGroup = new THREE.Group();
              receptorGroup.position.copy(kC);
              const receptorSpecs = [
                { pos: new THREE.Vector3(-0.022, 0.014, 0.024), rot: [0.3, 0.4, 0] },
                { pos: new THREE.Vector3(0.024, 0.012, 0.022), rot: [-0.2, -0.5, 0.2] },
                { pos: new THREE.Vector3(0.0, -0.022, 0.028), rot: [0.5, 0.1, -0.2] },
                { pos: new THREE.Vector3(0.018, -0.016, -0.018), rot: [-0.4, 0.3, 0.1] },
              ];
              const receptorRings = receptorSpecs.map((spec) => {
                const holder = new THREE.Group();
                holder.position.copy(spec.pos);
                holder.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
                const ringMat = makeGlowMaterial(0xfacc15, 1.35);
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0022, 10, 22), ringMat);
                const capMat = makeGlowMaterial(0x22d3ee, 1.4);
                const blocker = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 12), capMat);
                holder.add(ring, blocker);
                receptorGroup.add(holder);
                return { holder, ringMat, blocker };
              });
              root.add(receptorGroup);

              // Red nerve pain spike climbing from left knee up sciatic nerve & spinal cord to brain
              const spineNerveCurve = new THREE.CatmullRomCurve3([
                kC.clone().add(new THREE.Vector3(0, 0, -0.02)),
                new THREE.Vector3(0.075, 0.72, -0.025),
                new THREE.Vector3(0.03, 0.94, -0.055),
                new THREE.Vector3(0.0, 1.18, -0.06),
                new THREE.Vector3(0.0, 1.44, -0.04),
                new THREE.Vector3(0.0, 1.61, 0.0),
              ]);
              const nerveSpikeFlow = createCurveFlowParticles(spineNerveCurve, 50, {
                color: 0xef4444,
                emissive: 0xdc2626,
                radius: 0.0055,
                jitter: 0.004,
              });
              root.add(nerveSpikeFlow.mesh);

              const fullBodyTarget = new THREE.Vector3(0.03, 0.88, 0.0);
              const spineTarget = new THREE.Vector3(0.02, 1.08, -0.02);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  // Heartbeat rhythm
                  const hr = li === 2 ? 7.6 : li === 6 || li === 7 ? 4.4 : 5.4;
                  const lub = Math.pow(Math.max(0, Math.sin(t * hr)), 6);
                  const dub = Math.pow(Math.max(0, Math.sin(t * hr - 0.9)), 8) * 0.6;
                  heartPivot.scale.setScalar(1 + 0.11 * (lub + dub));

                  // Capsule drop (Line 0) & dissolution in stomach (Line 1)
                  if (li === 0) {
                    capsuleGroup.visible = true;
                    const dropU = smoothstep((scT % 3.2) / 2.6);
                    capsuleGroup.position.copy(capsuleCurve.getPointAt(dropU));
                    capsuleGroup.rotation.set(dropU * 2.2, t * 2.4, dropU * 1.4);
                    capsuleGroup.scale.setScalar(1);
                  } else if (li === 1) {
                    const dissolveU = smoothstep(ramp(scT, 0.2, 2.2));
                    capsuleGroup.visible = dissolveU < 0.95;
                    capsuleGroup.position.copy(stomachCenter);
                    capsuleGroup.rotation.set(t * 2.5, t * 3.2, t * 1.7);
                    capsuleGroup.scale.setScalar(Math.max(0.05, 1 - dissolveU));
                  } else {
                    capsuleGroup.visible = false;
                  }

                  // Stomach acid pool & blue drug burst
                  const acidVisible = li === 0 || li === 1;
                  acidPool.visible = acidVisible;
                  if (acidVisible) {
                    const pulse = 1 + 0.14 * Math.sin(t * 5.2);
                    acidPool.scale.set(1.3 * pulse, 0.75 * pulse, 0.9 * pulse);
                  }
                  stomachPivot.scale.setScalar(li === 1 ? 1 + 0.04 * Math.sin(t * 4.5) : 1);

                  const burstAmt = li === 1 ? smoothstep(ramp(scT, 0.4, 1.4)) : 0;
                  stomachDrugBurst.mesh.visible = burstAmt > 0.02;
                  if (stomachDrugBurst.mesh.visible) {
                    for (let i = 0; i < stomachDrugBurst.seeds.length; i++) {
                      const s = stomachDrugBurst.seeds[i];
                      const u = (t * 0.45 * s.spd + s.phase) % 1;
                      const rad = lerp(0.008, 0.085, u) * burstAmt * s.r;
                      stomachDrugBurst.dummy.position.set(
                        stomachCenter.x + Math.cos(s.a + t) * Math.cos(s.b) * rad,
                        stomachCenter.y + Math.sin(s.b) * rad,
                        stomachCenter.z + Math.sin(s.a + t) * Math.cos(s.b) * rad
                      );
                      stomachDrugBurst.dummy.scale.setScalar(0.5 + 0.7 * (1 - u));
                      stomachDrugBurst.dummy.updateMatrix();
                      stomachDrugBurst.mesh.setMatrixAt(i, stomachDrugBurst.dummy.matrix);
                    }
                    stomachDrugBurst.mesh.instanceMatrix.needsUpdate = true;
                  }

                  // Systemic blood & drug particle flows
                  const drugActive = li >= 2;
                  drugHeadFlow.mesh.visible = drugActive;
                  drugChestFlow.mesh.visible = drugActive;
                  drugLegFlow.mesh.visible = drugActive;
                  drugRightLegFlow.mesh.visible = drugActive;

                  const flowSpeed = li === 2 ? 0.58 : li === 4 ? 0.42 : li === 7 ? 0.25 : 0.34;
                  rbcLegFlow.update(t, flowSpeed * 0.75, false, 1);
                  if (drugActive) {
                    drugHeadFlow.update(t, flowSpeed, false, 1.1);
                    drugChestFlow.update(t, flowSpeed, false, 1.1);
                    drugLegFlow.update(t, flowSpeed, false, 1.1);
                    drugRightLegFlow.update(t, flowSpeed * 0.9, false, 1.0);
                  }

                  // Knee inflammation flare & prostaglandin alarms
                  const jamU = li === 5 ? smoothstep(ramp(scT, 0.35, 2.2)) : li >= 6 ? 1 : 0;
                  const calmLoop = li === 7 ? smoothstep(ramp(scT, 2.0, 1.6)) : 0;
                  const flareIntensity =
                    li === 0
                      ? 0.95
                      : li <= 4
                        ? 0.85
                        : li === 5
                          ? lerp(0.95, 0.2, jamU)
                          : li === 6
                            ? 0.12
                            : lerp(0.08, 0.85, calmLoop);

                  kneeFlareAura.visible = flareIntensity > 0.08;
                  const flarePulse = 1 + 0.18 * Math.sin(t * 6.5);
                  kneeFlareAura.scale.setScalar((0.65 + 0.5 * flareIntensity) * flarePulse);
                  (kneeFlareAura.material as THREE.MeshPhongMaterial).opacity = 0.42 * flareIntensity;

                  setGroupPhongState(kneeMuscles, {
                    color: flareIntensity > 0.4 ? 0xef4444 : 0x38bdf8,
                    emissive: flareIntensity > 0.4 ? 0x991b1b : 0x075985,
                    emissiveIntensity: 0.18 + 0.45 * flareIntensity,
                    opacity: li === 3 || li === 5 ? 0.18 : 0.26,
                  });

                  // Yellow prostaglandin alarms pumping from injured knee (Lines 3-5, fading as receptors jam)
                  const alarmAmt =
                    li === 3 || li === 4
                      ? 1
                      : li === 5
                        ? lerp(1, 0.05, jamU)
                        : li === 0
                          ? 0.55
                          : 0;
                  prostaglandinBurst.mesh.visible = alarmAmt > 0.04;
                  if (prostaglandinBurst.mesh.visible) {
                    for (let i = 0; i < prostaglandinBurst.seeds.length; i++) {
                      const s = prostaglandinBurst.seeds[i];
                      const u = (t * 0.55 * s.spd + s.phase) % 1;
                      const rad = lerp(0.01, 0.085, u) * s.r;
                      prostaglandinBurst.dummy.position.set(
                        kC.x + Math.cos(s.a + t * 0.8) * Math.cos(s.b) * rad,
                        kC.y + Math.sin(s.b) * rad,
                        kC.z + Math.sin(s.a + t * 0.8) * Math.cos(s.b) * rad
                      );
                      prostaglandinBurst.dummy.scale.setScalar(alarmAmt * (1.1 - u * 0.6));
                      prostaglandinBurst.dummy.updateMatrix();
                      prostaglandinBurst.mesh.setMatrixAt(i, prostaglandinBurst.dummy.matrix);
                    }
                    prostaglandinBurst.mesh.instanceMatrix.needsUpdate = true;
                  }

                  // Enzyme receptor jamming (Line 5)
                  receptorGroup.visible = li === 5 || (li === 6 && scT < 1.2);
                  if (receptorGroup.visible) {
                    const snapU = li === 5 ? smoothstep(ramp(scT, 0.25, 1.8)) : 1;
                    for (let i = 0; i < receptorRings.length; i++) {
                      const rec = receptorRings[i];
                      const localU = clamp01(snapU * 1.3 - i * 0.12);
                      rec.ringMat.color.setHex(localU > 0.7 ? 0x22d3ee : 0xfacc15);
                      rec.ringMat.emissive.setHex(localU > 0.7 ? 0x0284c7 : 0xca8a04);
                      rec.blocker.position.set(0, 0, lerp(0.045, 0.0, localU));
                      rec.blocker.scale.setScalar(0.75 + 0.35 * localU);
                    }
                  }

                  // Nerve spike climbing spine (loud on 0,3,4; quiets down on 6; resets gently on 7)
                  const nerveActive = li === 0 || li === 3 || li === 4 || li === 6 || li === 7;
                  nerveSpikeFlow.mesh.visible = nerveActive;
                  const nerveQuiet = li === 6 ? smoothstep(ramp(scT, 0.3, 3.2)) : li === 7 ? 1 - calmLoop : 0;
                  const nerveSpeed = lerp(0.55, 0.08, nerveQuiet);
                  if (nerveActive) {
                    nerveSpikeFlow.update(t, nerveSpeed, false, 1 - nerveQuiet * 0.4);
                    const nColor = nerveQuiet > 0.55 ? 0x38bdf8 : 0xef4444;
                    setGroupPhongState(painNerves, {
                      color: nColor,
                      emissive: nerveQuiet > 0.55 ? 0x0284c7 : 0xb91c1c,
                      emissiveIntensity: lerp(0.75, 0.2, nerveQuiet),
                    });
                  }

                  // Dynamic medical accent light
                  lights.accent.color.setHex(
                    li === 3 ? 0xfacc15 : li === 5 || li === 2 ? 0x22d3ee : li === 6 ? 0xa855f7 : 0xfb7185
                  );
                  lights.accent.intensity = li === 3 || li === 5 ? 2.6 : 1.9;

                  // Smooth camera choreography in real human meter scale (loops back to Frame 1 on Line 7)
                  if (li === 0) {
                    aimCameraAtAnatomy(camera, fullBodyTarget, {
                      azimuth: -0.32 + scT * 0.09,
                      elevation: 0.08,
                      distance: 2.65,
                    });
                  } else if (li === 1) {
                    const u = smoothstep(ramp(scT, 0, 1.1));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(fullBodyTarget, stomachCenter, u),
                      {
                        azimuth: lerp(0.12, 0.32, scT / 4.6),
                        elevation: 0.08,
                        distance: lerp(2.65, 0.62, u),
                      }
                    );
                  } else if (li === 2) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(stomachCenter, fullBodyTarget, u),
                      {
                        azimuth: lerp(0.32, -0.18, scT / 4.2),
                        elevation: 0.1,
                        distance: lerp(0.62, 2.55, u),
                      }
                    );
                  } else if (li === 3) {
                    const u = smoothstep(ramp(scT, 0, 1.0));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(fullBodyTarget, kC, u),
                      {
                        azimuth: lerp(-0.18, 0.38, scT / 5.2),
                        elevation: 0.09,
                        distance: lerp(2.55, 0.46, u),
                      }
                    );
                  } else if (li === 4) {
                    const u = smoothstep(ramp(scT, 0, 1.2));
                    const midLegs = new THREE.Vector3(0.0, 0.54, 0.01);
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(kC, midLegs, u),
                      {
                        azimuth: 0.38 - scT * 0.14,
                        elevation: 0.1,
                        distance: lerp(0.46, 0.92, u),
                      }
                    );
                  } else if (li === 5) {
                    const u = smoothstep(ramp(scT, 0, 0.9));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(new THREE.Vector3(0.0, 0.54, 0.01), kC, u),
                      {
                        azimuth: -0.25 + scT * 0.12,
                        elevation: 0.06,
                        distance: lerp(0.92, 0.34, u),
                      }
                    );
                  } else if (li === 6) {
                    const u = smoothstep(ramp(scT, 0, 2.4));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(kC, spineTarget, u),
                      {
                        azimuth: lerp(0.4, 2.45, u),
                        elevation: 0.11,
                        distance: lerp(0.42, 1.35, u),
                      }
                    );
                  } else {
                    const u = smoothstep(ramp(scT, 0, 2.6));
                    aimCameraAtAnatomy(
                      camera,
                      new THREE.Vector3().lerpVectors(spineTarget, fullBodyTarget, u),
                      {
                        azimuth: lerp(2.45, -0.32, u),
                        elevation: lerp(0.11, 0.08, u),
                        distance: lerp(1.35, 2.65, u),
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
  id: "e133",
  component: EpisodeE133,
  flags: { progress: true, chapters: true },
};

export default def;
