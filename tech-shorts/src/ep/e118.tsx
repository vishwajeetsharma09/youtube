import React from "react";
import * as THREE from "three";
import { SceneShell } from "../lib/SceneShell.tsx";
import { ThreeStage, HudTag3D } from "../lib/ThreeStage.tsx";
import {
  clamp01,
  lerp,
  smoothstep,
  makeTissueMaterial,
  makeBoneMaterial,
  makeGlassBodyMaterial,
  makeVesselMaterial,
  makeGlowMaterial,
  createHumanTorsoShell,
  createBeatingHeart,
  createLungPair,
  createBrainModel,
  createCurveFlowParticles,
  setCameraOrbit,
} from "../lib/Body3DKit.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const ramp = (t: number, start: number, dur = 0.45) => clamp01((t - start) / Math.max(0.05, dur));

const HUD_BEATS: Array<{ label: string; color: string; sub: string; subColor: string }> = [
  { label: "CHEST: HYPOXIA", color: "#a855f7", sub: "DIAPHRAGM SPASM", subColor: "#fb7185" },
  { label: "NECK ARTERY: CO2", color: "#f59e0b", sub: "BLOOD TURNS ACIDIC", subColor: "#fbbf24" },
  { label: "BLOOD pH < 7.35", color: "#ef4444", sub: "BRAINSTEM SENSOR", subColor: "#22d3ee" },
  { label: "PANIC PULSES", color: "#ef4444", sub: "RIBCAGE SEIZED", subColor: "#fb7185" },
  { label: "LOW O2: IGNORED", color: "#38bdf8", sub: "ACID DRIVES GASP", subColor: "#f59e0b" },
  { label: "ACID FLOOD", color: "#f59e0b", sub: "ALARM OVERDRIVE", subColor: "#ef4444" },
  { label: "ACID DRAINED", color: "#34d399", sub: "O2 PLUMMETING", subColor: "#38bdf8" },
  { label: "ALARM SILENCED", color: "#94a3b8", sub: "BLACKOUT RISK", subColor: "#ef4444" },
];

const EpisodeE118: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, sceneTime, sceneDuration, globalTime }) => {
        const hud = HUD_BEATS[Math.min(lineIndex, HUD_BEATS.length - 1)];

        return (
          <ThreeStage
            lineIndex={lineIndex}
            sceneTime={sceneTime}
            sceneDuration={sceneDuration}
            globalTime={globalTime}
            fov={38}
            bgTop="#050814"
            bgBottom="#130a1e"
            setup={(scene) => {
              const root = new THREE.Group();
              scene.add(root);

              // 1. Translucent X-Ray Human Upper-Body Silhouette (head, neck, shoulders, chest)
              const torso = createHumanTorsoShell({ opacity: 0.14, showRibs: false });
              torso.group.scale.setScalar(0.78);
              torso.group.position.set(0, 0.25, 0);
              root.add(torso.group);

              // 2. Dynamic 3D Spine + Seizing Ribcage (ribs flex & contract on Line 3 seizure)
              const boneMat = makeBoneMaterial();
              const ribcageGroup = new THREE.Group();
              root.add(ribcageGroup);

              for (let i = 0; i < 11; i++) {
                const y = 1.78 - i * 0.265;
                const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.19, 14), boneMat);
                vert.position.set(0, y, -0.45);
                ribcageGroup.add(vert);
              }

              const ribPairs: Array<{ left: THREE.Mesh; right: THREE.Mesh; baseY: number }> = [];
              for (let i = 0; i < 6; i++) {
                const y = 1.42 - i * 0.245;
                const w = 0.68 + Math.sin((i / 5) * Math.PI) * 0.3;
                const makeRib = (side: number) => {
                  const ribCurve = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(side * 0.11, y + 0.04, -0.4),
                    new THREE.Vector3(side * w, y - 0.02, -0.02),
                    new THREE.Vector3(side * (w * 0.74), y - 0.09, 0.44),
                    new THREE.Vector3(side * 0.09, y - 0.12, 0.51),
                  ]);
                  const m = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 20, 0.036, 8, false), boneMat);
                  ribcageGroup.add(m);
                  return m;
                };
                ribPairs.push({ left: makeRib(-1), right: makeRib(1), baseY: y });
              }

              // 3. 3D Cerebral Brain + Brainstem + Chemoreceptor Sensors
              const brain = createBrainModel(0.56);
              brain.group.position.set(0, 2.86, 0.02);
              root.add(brain.group);

              const sensorMat = makeGlowMaterial(0x22d3ee, 1.1);
              const sensorGroup = new THREE.Group();
              sensorGroup.position.set(0, 2.34, -0.08);
              const sensorCore = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 16), sensorMat);
              const sensorRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 10, 24), sensorMat);
              sensorRing.rotation.x = Math.PI / 2;
              sensorGroup.add(sensorCore, sensorRing);
              root.add(sensorGroup);

              // O2 Sensor indicator (stays calm/dim on Line 4 to contrast with acid alarm)
              const o2SensorMat = makeGlowMaterial(0x38bdf8, 0.7);
              const o2Sensor = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), o2SensorMat);
              o2Sensor.position.set(-0.24, 2.02, 0.08);
              root.add(o2Sensor);

              // 4. 3D Neck Carotid Artery (Heart -> Neck -> Brainstem)
              const carotidCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.08, 1.05, 0.14),
                new THREE.Vector3(0.22, 1.55, 0.12),
                new THREE.Vector3(0.24, 2.05, 0.06),
                new THREE.Vector3(0.14, 2.48, -0.04),
                new THREE.Vector3(0.04, 2.82, -0.04),
              ]);
              const carotidMat = makeVesselMaterial(0xe11d48, 0.45);
              const carotidTube = new THREE.Mesh(new THREE.TubeGeometry(carotidCurve, 36, 0.135, 16, false), carotidMat);
              root.add(carotidTube);

              // Secondary contralateral carotid branch for anatomical depth
              const carotidLeftCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.04, 1.1, 0.1),
                new THREE.Vector3(-0.22, 1.65, 0.08),
                new THREE.Vector3(-0.2, 2.25, 0.02),
                new THREE.Vector3(-0.06, 2.75, -0.04),
              ]);
              const carotidLeft = new THREE.Mesh(
                new THREE.TubeGeometry(carotidLeftCurve, 26, 0.085, 12, false),
                makeVesselMaterial(0xe11d48, 0.28)
              );
              root.add(carotidLeft);

              // 5. 3D Twin Lungs + Trachea + Beating Heart
              const lungs = createLungPair(0.68);
              lungs.group.position.set(0, 0.92, 0.04);
              root.add(lungs.group);
              const lungLobeMat = lungs.lobes[0].material as THREE.MeshPhongMaterial;

              const heart = createBeatingHeart(0.4);
              heart.group.position.set(0.14, 0.8, 0.22);
              root.add(heart.group);

              // 6. 3D Muscular Diaphragm Dome beneath the Lungs
              const diaphragmMat = makeTissueMaterial(0xbe123c, {
                emissive: 0x881337,
                emissiveIntensity: 0.28,
                roughness: 0.32,
                opacity: 0.9,
              });
              const diaphragmGeo = new THREE.SphereGeometry(0.86, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
              diaphragmGeo.scale(1.12, 0.36, 0.68);
              const diaphragmMesh = new THREE.Mesh(diaphragmGeo, diaphragmMat);
              diaphragmMesh.position.set(0, 0.06, 0.04);
              root.add(diaphragmMesh);

              // 7. 3D Phrenic Nerve & Spinal Panic Pathway (Brainstem -> Spine -> Diaphragm)
              const nerveCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 2.38, -0.1),
                new THREE.Vector3(0, 1.85, -0.26),
                new THREE.Vector3(-0.08, 1.25, -0.22),
                new THREE.Vector3(-0.14, 0.68, -0.06),
                new THREE.Vector3(0, 0.16, 0.06),
              ]);
              const nerveMat = makeGlowMaterial(0xfb7185, 0.65);
              const nerveTube = new THREE.Mesh(new THREE.TubeGeometry(nerveCurve, 34, 0.028, 8, false), nerveMat);
              root.add(nerveTube);

              const nerveSparkFlow = createCurveFlowParticles(nerveCurve, 26, {
                color: 0xff2a55,
                emissive: 0xff1e42,
                radius: 0.052,
                jitter: 0.05,
              });
              root.add(nerveSparkFlow.mesh);

              // 8. Instanced 3D Blood Cells, Acid (CO2/H+), and Oxygen (O2) Streams
              const rbcFlow = createCurveFlowParticles(carotidCurve, 44, {
                color: 0xf43f5e,
                emissive: 0x9f1239,
                radius: 0.052,
                discShape: true,
                jitter: 0.085,
              });
              root.add(rbcFlow.mesh);

              const acidFlow = createCurveFlowParticles(carotidCurve, 36, {
                color: 0xfbbf24,
                emissive: 0xf59e0b,
                radius: 0.046,
                jitter: 0.095,
              });
              root.add(acidFlow.mesh);

              const o2Curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.45, 0.85, 0.06),
                new THREE.Vector3(-0.1, 1.12, 0.1),
                new THREE.Vector3(0.18, 1.75, 0.08),
                new THREE.Vector3(0.08, 2.55, 0.0),
              ]);
              const o2Flow = createCurveFlowParticles(o2Curve, 28, {
                color: 0x38bdf8,
                emissive: 0x0284c7,
                radius: 0.044,
                jitter: 0.11,
              });
              root.add(o2Flow.mesh);

              // Color scratch helpers
              const cPink = new THREE.Color(0xf472b6);
              const cPurple = new THREE.Color(0x6b21a8);
              const cDim = new THREE.Color(0x1e1b4b);
              const cCrimson = new THREE.Color(0xe11d48);
              const cAcid = new THREE.Color(0xf59e0b);
              const cCyan = new THREE.Color(0x22d3ee);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  const loopBlend = li === 7 ? smoothstep(ramp(scT, 2.4, 2.5)) : 0;

                  // Heartbeat accelerates under panic/acid flood, slows during blackout
                  const heartRate = li === 3 || li === 5 ? 7.8 : li === 6 ? 8.6 : li === 7 ? lerp(3.4, 5.4, loopBlend) : 5.4;
                  heart.pulse(t * heartRate, li === 3 || li === 5 ? 0.18 : 0.12);

                  // Lung inflation & color (purple hypoxia on 0, hyperventilation flush on 6, blackout dim on 7)
                  let lungDrive = 0.35 + 0.25 * Math.sin(t * 2.4);
                  if (li === 0) lungDrive = 0.22 + 0.16 * Math.sin(t * 3.8);
                  else if (li === 3) lungDrive = 0.15 + 0.1 * Math.sin(t * 16); // seized!
                  else if (li === 6) lungDrive = 0.5 + 0.48 * Math.sin(scT * 10.5); // hyperventilating!
                  else if (li === 7) lungDrive = lerp(0.08, 0.22 + 0.16 * Math.sin(t * 3.8), loopBlend);
                  lungs.inflate(lungDrive);

                  const purpleAmt =
                    li === 0
                      ? smoothstep(ramp(scT, 0.15, 1.4))
                      : li === 1 || li === 2
                        ? 0.72
                        : li === 6
                          ? lerp(0.6, 0.05, ramp(scT, 0.2, 1.8))
                          : li === 7
                            ? lerp(0.2, 0.65, loopBlend)
                            : 0.45;
                  lungLobeMat.color.copy(cPink).lerp(cPurple, purpleAmt);
                  lungLobeMat.emissive.copy(cCrimson).lerp(cDim, purpleAmt * 0.85);

                  // Diaphragm spasm jerk (Line 0 red sparks, Line 3 ribcage seizure)
                  const jerk0 = li === 0 ? Math.pow(Math.max(0, Math.sin(t * 11.5)), 6) * 0.14 : 0;
                  const jerk3 = li === 3 ? Math.sin(t * 24) * 0.12 * ramp(scT, 0.2, 0.5) : 0;
                  const breathY = (lungDrive - 0.35) * -0.16;
                  diaphragmMesh.position.y = 0.06 + breathY + jerk0 + jerk3;
                  diaphragmMesh.scale.set(1 + (jerk0 + jerk3) * 0.4, 1 - (jerk0 + jerk3) * 1.4, 1);

                  // Ribcage seizure contraction on Line 3
                  const seize = li === 3 ? smoothstep(ramp(scT, 0.2, 0.9)) * (0.8 + 0.2 * Math.sin(t * 22)) : 0;
                  for (const rp of ribPairs) {
                    const sq = 1 - seize * 0.14;
                    rp.left.scale.set(sq, 1, sq);
                    rp.right.scale.set(sq, 1, sq);
                  }

                  // Carotid artery shifts from crimson to toxic amber-acidic on Lines 1, 2, 5, clears on 6
                  const acidAmt =
                    li === 1
                      ? smoothstep(ramp(scT, 0.4, 1.6))
                      : li === 2 || li === 3 || li === 4
                        ? 0.85
                        : li === 5
                          ? 1.0
                          : li === 6
                            ? lerp(0.95, 0.05, ramp(scT, 0.3, 2.2))
                            : lerp(0.08, 0.45, loopBlend);
                  carotidMat.color.copy(cCrimson).lerp(cAcid, acidAmt * 0.72);
                  carotidMat.emissive.copy(cCrimson).lerp(cAcid, acidAmt * 0.65);

                  // Brainstem chemoreceptor sensor flare (pH < 7.35 on Line 2, overdrive on Line 5, silenced on Line 7)
                  const alarmActive = li === 2 || li === 3 || li === 5;
                  const silenced = li === 7 && scT < 2.4;
                  const sensorPulse = alarmActive ? 1.0 + 0.35 * Math.sin(t * 14) : 1.0;
                  sensorGroup.scale.setScalar(silenced ? 0.65 : sensorPulse);
                  sensorMat.color.copy(silenced ? cDim : alarmActive ? cAcid : cCyan);
                  sensorMat.emissive.copy(silenced ? cDim : alarmActive ? cCrimson : cCyan);
                  sensorMat.emissiveIntensity = silenced ? 0.15 : alarmActive ? 2.2 : 1.1;

                  // O2 sensor stays dim/calm on Line 4
                  o2SensorMat.emissiveIntensity = li === 4 ? 0.35 : li === 6 ? 0.2 : 0.75;

                  // Instanced particle flows
                  const sparkActive = li === 0 || li === 3 || li === 5 || (li === 7 && loopBlend > 0.5);
                  nerveSparkFlow.mesh.visible = sparkActive;
                  nerveMat.emissiveIntensity = sparkActive ? 1.35 : 0.25;
                  if (sparkActive) {
                    nerveSparkFlow.update(t, li === 3 ? 0.72 : 0.48, false, 1);
                  }

                  rbcFlow.update(t, li === 6 ? 0.42 : 0.24, false, 1);

                  acidFlow.mesh.visible = acidAmt > 0.08;
                  acidFlow.update(t, li === 5 ? 0.46 : li === 6 ? 0.55 : 0.22, false, lerp(0.5, 1.3, acidAmt));

                  const o2Visible = li === 4 || li === 6 || li === 7;
                  o2Flow.mesh.visible = o2Visible;
                  if (o2Visible) {
                    const o2Spread = li === 6 ? lerp(1.0, 0.25, ramp(scT, 0.2, 2.2)) : 0.6;
                    o2Flow.update(t, 0.2, false, o2Spread);
                  }

                  // Blackout dim on first half of Line 7, then smooth re-ignition to Frame 0
                  const blackout = li === 7 ? Math.sin(clamp01(scT / 2.6) * Math.PI) * 0.72 : 0;
                  torso.glass.opacity = lerp(0.14, 0.04, blackout);
                  lights.key.intensity = lerp(2.35, 0.65, blackout);
                  lights.accent.color.setHex(
                    li === 1 || li === 5 ? 0xf59e0b : li === 3 ? 0xef4444 : li === 6 ? 0x38bdf8 : 0xa855f7
                  );
                  lights.accent.intensity = lerp(li === 3 || li === 5 ? 3.2 : 2.1, 0.4, blackout);

                  // Continuous 3D Zack-D-style camera choreography (y=160..1180 safe framing + Frame-0 loop)
                  const camConfigs = [
                    { az: -0.32 + scT * 0.09, el: 0.12, dist: 11.2 - scT * 0.18, ty: 0.48 }, // 0: full head-neck-chest cutaway
                    { az: 0.34 - scT * 0.08, el: 0.08, dist: 5.4, ty: 1.85 },               // 1: tight on neck carotid artery
                    { az: -0.24 + scT * 0.1, el: 0.14, dist: 4.9, ty: 2.48 },               // 2: brainstem pH < 7.35 sensors
                    { az: 0.28 - scT * 0.12, el: 0.1, dist: 7.4, ty: 0.95 },                // 3: panic pulses down spine & ribcage
                    { az: -0.4 + scT * 0.1, el: 0.12, dist: 6.8, ty: 1.75 },                // 4: brain vs O2 sensor contrast
                    { az: 0.18 + Math.sin(scT * 1.8) * 0.15, el: 0.1, dist: 5.6, ty: 2.05 },// 5: rising acid flood to brainstem
                    { az: -0.25 + scT * 0.12, el: 0.08, dist: 7.6, ty: 1.25 },              // 6: hyperventilating lungs + acid drain
                    {
                      az: lerp(0.22, -0.32, loopBlend),
                      el: lerp(0.1, 0.12, loopBlend),
                      dist: lerp(6.8, 11.2, loopBlend),
                      ty: lerp(1.55, 0.48, loopBlend),
                    },                                                                       // 7: blackout -> smooth Frame-0 loop!
                  ];
                  const cc = camConfigs[Math.min(li, camConfigs.length - 1)];
                  setCameraOrbit(camera, {
                    azimuth: cc.az,
                    elevation: cc.el,
                    distance: cc.dist,
                    targetY: cc.ty,
                    shakeAmp: li === 3 ? 0.038 : li === 0 && jerk0 > 0.06 ? 0.025 : 0,
                    t,
                  });
                },
              };
            }}
            overlay={
              <>
                <HudTag3D x={540} y={180} label={hud.label} color={hud.color} />
                <HudTag3D x={540} y={1140} label={hud.sub} color={hud.subColor} scale={0.9} />
              </>
            }
          />
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e118",
  component: EpisodeE118,
  flags: { progress: true, chapters: true },
};

export default def;
