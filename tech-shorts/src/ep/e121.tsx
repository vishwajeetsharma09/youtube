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

const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

const HUD_BEATS: Array<{ label: string; color: string; sub: string; subColor: string }> = [
  { label: "AIRWAY SLAM", color: "#fb7185", sub: "CHEST SUCTION", subColor: "#22d3ee" },
  { label: "PISTON DROP", color: "#22d3ee", sub: "NEGATIVE PRESSURE", subColor: "#38bdf8" },
  { label: "TRAPDOOR SNAP", color: "#ef4444", sub: "AIR SHOCKWAVE", subColor: "#f59e0b" },
  { label: "35 ms", color: "#f59e0b", sub: "PHRENIC NERVE", subColor: "#22d3ee" },
  { label: "STOMACH IDLE", color: "#94a3b8", sub: "FETAL REFLEX", subColor: "#f59e0b" },
  { label: "MUSCLE TRAINING", color: "#22d3ee", sub: "DIAPHRAGM MAP", subColor: "#f59e0b" },
  { label: "WAIT OR HOLD?", color: "#f59e0b", sub: "BREATH OVERRIDE", subColor: "#10b981" },
];

/** Builds 3D torso cutaway, lungs, beating heart, larynx trapdoor vocal cords, diaphragm piston & airflow. */
function buildAirwayTorsoAssembly(root: THREE.Group) {
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.25, 0);
  root.add(bodyGroup);

  const torso = createHumanTorsoShell({ opacity: 0.14, showRibs: true });
  bodyGroup.add(torso.group);

  const heart = createBeatingHeart(0.4);
  heart.group.position.set(0.2, 0.56, 0.22);
  bodyGroup.add(heart.group);

  const lungs = createLungPair(0.92);
  lungs.group.position.set(0, 0.86, 0.04);
  bodyGroup.add(lungs.group);

  // 1. 3D Larynx & Trapdoor Vocal Cords at top of trachea (y ~ 2.78)
  const larynxGroup = new THREE.Group();
  larynxGroup.position.set(0, 2.78, 0.05);
  bodyGroup.add(larynxGroup);

  const larynxMat = makeVesselMaterial(0xbae6fd, 0.38);
  const larynxShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.48, 22, 1, true),
    larynxMat
  );
  const cartilageRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.032, 10, 24),
    makeBoneMaterial()
  );
  cartilageRing.rotation.x = Math.PI / 2;
  cartilageRing.position.y = 0.08;
  larynxGroup.add(larynxShell, cartilageRing);

  const cordMat = makeTissueMaterial(0xfb7185, {
    emissive: 0xbe123c,
    emissiveIntensity: 0.36,
    roughness: 0.22,
  });
  const cordHinges: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 0.23, 0.02, 0);
    const flapGeo = new THREE.SphereGeometry(0.16, 18, 14);
    flapGeo.scale(1.42, 0.34, 0.92);
    const flap = new THREE.Mesh(flapGeo, cordMat);
    flap.position.set(-side * 0.11, 0, 0);
    hinge.add(flap);
    larynxGroup.add(hinge);
    cordHinges.push(hinge);
  }

  // Slam flash ring + 3 expanding 3D acoustic shockwave rings
  const slamRingMat = makeGlowMaterial(0xff2a55, 1.5);
  const slamRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 10, 32), slamRingMat);
  slamRing.rotation.x = Math.PI / 2;
  larynxGroup.add(slamRing);

  const shockRings = Array.from({ length: 3 }, () => {
    const mat = makeGlowMaterial(0xf59e0b, 1.35);
    mat.transparent = true;
    mat.opacity = 0;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 10, 36), mat);
    ring.rotation.x = Math.PI / 2;
    larynxGroup.add(ring);
    return { ring, mat };
  });

  // 2. 3D Muscular Dome Diaphragm Piston below lungs
  const diaphragmGroup = new THREE.Group();
  diaphragmGroup.position.set(0, 0.16, 0.04);
  bodyGroup.add(diaphragmGroup);

  const diaphragmMat = makeTissueMaterial(0xe11d48, {
    emissive: 0x9f1239,
    emissiveIntensity: 0.3,
    roughness: 0.28,
    opacity: 0.9,
  });
  const domeGeo = new THREE.SphereGeometry(1.16, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.48);
  domeGeo.scale(1.04, 0.48, 0.68);
  const domeMesh = new THREE.Mesh(domeGeo, diaphragmMat);
  const pistonRingMat = makeGlowMaterial(0x22d3ee, 1.15);
  const pistonRing = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.028, 10, 42), pistonRingMat);
  pistonRing.rotation.x = Math.PI / 2;
  pistonRing.scale.set(1, 0.66, 1);
  diaphragmGroup.add(domeMesh, pistonRing);

  // Mapping rings on diaphragm for fetal training beat (Line 5)
  const mapRings = [0.45, 0.78].map((r) => {
    const mat = makeGlowMaterial(0x38bdf8, 1.2);
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 32), mat);
    m.rotation.x = Math.PI / 2;
    m.position.y = r < 0.6 ? 0.36 : 0.18;
    m.scale.set(1, 0.66, 1);
    diaphragmGroup.add(m);
    return m;
  });

  // 3. Instanced 3D Airflow Streams (mouth/larynx -> trachea -> left & right bronchi)
  const airFlows = [-1, 1].map((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.35, 0.12),
      new THREE.Vector3(0, 2.75, 0.05),
      new THREE.Vector3(0, 1.65, 0.04),
      new THREE.Vector3(side * 0.42, 0.98, 0.04),
      new THREE.Vector3(side * 0.85, 0.62, 0.06),
    ]);
    const flow = createCurveFlowParticles(curve, 24, {
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      radius: 0.042,
      jitter: 0.065,
    });
    bodyGroup.add(flow.mesh);
    return flow;
  });

  return {
    bodyGroup,
    heart,
    lungs,
    larynxGroup,
    cordHinges,
    cordMat,
    slamRing,
    shockRings,
    diaphragmGroup,
    diaphragmMat,
    pistonRing,
    pistonRingMat,
    mapRings,
    airFlows,
  };
}

/** Builds 3D Brain + Phrenic Nerve spark highway, calm 3D Stomach, and Fetal Womb reflex aura. */
function buildNeuralAndStomachSystem(root: THREE.Group) {
  const sysGroup = new THREE.Group();
  sysGroup.position.set(0, 0.25, 0);
  root.add(sysGroup);

  const brain = createBrainModel(0.52);
  brain.group.position.set(0, 3.68, -0.05);
  sysGroup.add(brain.group);

  // Phrenic nerve pathway: brainstem -> cervical neck -> right chest -> diaphragm dome
  const phrenicCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 3.25, -0.14),
    new THREE.Vector3(0.24, 2.55, -0.06),
    new THREE.Vector3(0.38, 1.78, 0.08),
    new THREE.Vector3(0.46, 0.92, 0.14),
    new THREE.Vector3(0.32, 0.24, 0.1),
  ]);
  const phrenicMat = makeGlowMaterial(0x22d3ee, 0.85);
  const phrenicMesh = new THREE.Mesh(
    new THREE.TubeGeometry(phrenicCurve, 36, 0.026, 8, false),
    phrenicMat
  );
  sysGroup.add(phrenicMesh);

  // Laryngeal branch from brainstem to vocal cords
  const larynxNerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 3.25, -0.14),
    new THREE.Vector3(-0.22, 2.88, -0.04),
    new THREE.Vector3(-0.2, 2.78, 0.05),
  ]);
  const larynxNerveMesh = new THREE.Mesh(
    new THREE.TubeGeometry(larynxNerveCurve, 18, 0.022, 8, false),
    phrenicMat
  );
  sysGroup.add(larynxNerveMesh);

  const sparkFlow = createCurveFlowParticles(phrenicCurve, 34, {
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    radius: 0.048,
    jitter: 0.015,
  });
  sysGroup.add(sparkFlow.mesh);

  // 3D J-shaped Stomach below the diaphragm (shown calm/idle on Line 4)
  const stomachGroup = new THREE.Group();
  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.05, -0.05),
    new THREE.Vector3(0.48, -0.22, 0.12),
    new THREE.Vector3(0.54, -0.58, 0.18),
    new THREE.Vector3(0.18, -0.68, 0.14),
    new THREE.Vector3(-0.14, -0.46, 0.06),
  ]);
  const stomachMat = makeTissueMaterial(0xfb923c, {
    emissive: 0x7c2d12,
    emissiveIntensity: 0.2,
    opacity: 0.72,
  });
  const stomachMesh = new THREE.Mesh(
    new THREE.TubeGeometry(stomachCurve, 26, 0.24, 14, false),
    stomachMat
  );
  const idleRingMat = makeGlowMaterial(0x94a3b8, 0.8);
  const idleRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 10, 32), idleRingMat);
  idleRing.position.set(0.32, -0.42, 0.24);
  stomachGroup.add(stomachMesh, idleRing);
  sysGroup.add(stomachGroup);

  // Translucent 3D Womb / Amniotic Reflex Aura (Lines 4-5)
  const wombGroup = new THREE.Group();
  wombGroup.position.set(0, 0.65, 0);
  const wombMat = makeGlassBodyMaterial(0xf59e0b, 0.14);
  const wombSphere = new THREE.Mesh(new THREE.SphereGeometry(2.15, 32, 24), wombMat);
  wombSphere.scale.set(0.95, 1.25, 0.85);
  const wombRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.95, 0.028, 10, 48),
    makeGlowMaterial(0xfbbf24, 0.9)
  );
  wombRing.rotation.x = Math.PI / 2.3;
  wombGroup.add(wombSphere, wombRing);
  sysGroup.add(wombGroup);

  return {
    brain,
    phrenicMat,
    sparkFlow,
    stomachGroup,
    stomachMat,
    idleRing,
    wombGroup,
    wombMat,
    wombRing,
  };
}

const EpisodeE121: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
            bgTop="#040916"
            bgBottom="#0c1b33"
            setup={(scene) => {
              const root = new THREE.Group();
              scene.add(root);

              const airway = buildAirwayTorsoAssembly(root);
              const neural = buildNeuralAndStomachSystem(root);

              const cCyan = new THREE.Color(0x22d3ee);
              const cAmber = new THREE.Color(0xf59e0b);
              const cCrimson = new THREE.Color(0xff2a55);
              const cEmerald = new THREE.Color(0x10b981);
              const cSlate = new THREE.Color(0x64748b);
              const cOrange = new THREE.Color(0xfb923c);

              return {
                update({ t, lineIndex: li, sceneTime: scT, lights, camera }) {
                  const loopBlend = li === 6 ? smoothstep(ramp(scT, 2.7, 1.8)) : 0;

                  // 1. Compute physical diaphragm drop (0..1), vocal cord slam (0..1), lung inflation
                  let dropAmt = 0.2;
                  let cordClose = 0.12;
                  let lungInflate = 0.35;
                  let airSpeed = 0.62;
                  let airReverse = false;

                  if (li === 0) {
                    const suck = smoothstep(ramp(scT, 0.2, 1.6));
                    const slam = smoothstep(ramp(scT, 2.1, 0.7));
                    dropAmt = lerp(0.25, 0.85, suck);
                    lungInflate = lerp(0.3, 0.85, suck);
                    cordClose = lerp(0.1, 0.96, slam);
                    airSpeed = lerp(0.75, 0.18, slam);
                  } else if (li === 1) {
                    const p = smoothstep(ramp(scT, 0.3, 2.4));
                    dropAmt = lerp(0.15, 1.0, p);
                    lungInflate = lerp(0.25, 0.95, p);
                    cordClose = 0.08;
                    airSpeed = lerp(0.45, 0.95, p);
                  } else if (li === 2) {
                    const snap = smoothstep(ramp(scT, 0.9, 0.55));
                    const bounce = smoothstep(ramp(scT, 3.2, 1.2));
                    dropAmt = 0.9;
                    lungInflate = 0.75;
                    cordClose = lerp(0.08, 1.0, snap);
                    airReverse = bounce > 0.25;
                    airSpeed = lerp(0.85, 0.55, bounce);
                  } else if (li === 3) {
                    const hit = smoothstep(ramp(scT, 2.7, 1.1));
                    dropAmt = lerp(0.2, 0.95, hit);
                    cordClose = lerp(0.15, 0.98, smoothstep(ramp(scT, 4.4, 0.7)));
                    lungInflate = lerp(0.3, 0.8, hit);
                    airSpeed = lerp(0.65, 0.25, cordClose);
                  } else if (li === 4) {
                    dropAmt = 0.3 + 0.25 * Math.sin(t * 2.6);
                    cordClose = 0.2 + 0.2 * Math.max(0, Math.sin(t * 2.6));
                    lungInflate = 0.45 + 0.15 * Math.sin(t * 2.6);
                    airSpeed = 0.42;
                  } else if (li === 5) {
                    const train = Math.sin(t * 3.8) * 0.5 + 0.5;
                    dropAmt = lerp(0.15, 0.88, train);
                    cordClose = lerp(0.1, 0.65, train);
                    lungInflate = lerp(0.25, 0.88, train);
                    airSpeed = 0.55;
                  } else if (li === 6) {
                    const hold = smoothstep(ramp(scT, 2.0, 1.1));
                    const misfire = Math.max(0, Math.sin(scT * 5.2)) * (1 - hold);
                    dropAmt = lerp(lerp(0.25, 0.75, misfire), 0.35, loopBlend);
                    cordClose = lerp(lerp(0.15, 0.85, misfire), 0.2, loopBlend);
                    lungInflate = lerp(lerp(0.45, 0.98, hold), 0.35, loopBlend);
                    airSpeed = lerp(0.55 * (1 - hold * 0.75), 0.65, loopBlend);
                  }

                  // 2. Apply organ deformation & motion
                  airway.heart.pulse(t * 4.4, 0.13);
                  airway.lungs.inflate(lungInflate);

                  airway.diaphragmGroup.position.y = lerp(0.2, -0.36, dropAmt);
                  airway.diaphragmGroup.scale.set(1, lerp(1.08, 0.62, dropAmt), 1);
                  airway.pistonRingMat.color.copy(
                    li === 5 ? cAmber : li === 6 && scT > 2.0 ? cEmerald : cCyan
                  );
                  airway.pistonRing.scale.set(
                    1 + dropAmt * 0.08,
                    0.66 * (1 + dropAmt * 0.08),
                    1
                  );

                  // Vocal cord trapdoor hinges
                  const openAngle = lerp(0.52, 0.0, cordClose);
                  airway.cordHinges[0].rotation.z = -openAngle;
                  airway.cordHinges[1].rotation.z = openAngle;
                  airway.cordMat.emissiveIntensity = lerp(0.28, 0.85, cordClose);

                  airway.slamRing.visible = cordClose > 0.78;
                  if (airway.slamRing.visible) {
                    airway.slamRing.scale.setScalar(1 + 0.18 * Math.sin(t * 16));
                  }

                  // Shockwave rings on Line 2 bounce
                  const shockActive = li === 2 && scT > 2.8;
                  airway.shockRings.forEach((sr, idx) => {
                    sr.ring.visible = shockActive;
                    if (shockActive) {
                      const phase = ((scT - 2.8) * 1.15 + idx * 0.33) % 1;
                      sr.ring.scale.setScalar(0.8 + phase * 3.4);
                      sr.ring.position.y = -phase * 0.55;
                      sr.mat.opacity = (1 - phase) * 0.85;
                    }
                  });

                  for (const af of airway.airFlows) {
                    af.update(t, airSpeed, airReverse, 1);
                  }

                  // 3. Neural sparks, Stomach idle, and Womb aura
                  const sparksActive = li === 3 || (li === 0 && scT > 1.8) || (li === 6 && scT < 2.2);
                  neural.sparkFlow.mesh.visible = sparksActive;
                  if (sparksActive) {
                    neural.sparkFlow.update(t, li === 3 ? 0.92 : 0.65, false, 1);
                  }
                  neural.phrenicMat.emissiveIntensity = sparksActive
                    ? 1.15 + 0.35 * Math.sin(t * 12)
                    : 0.45;
                  neural.brain.brainMat.emissiveIntensity =
                    li === 3 ? 0.45 + 0.2 * Math.sin(t * 10) : 0.22;

                  // Mapping rings on diaphragm during fetal training (Line 5)
                  for (const mr of airway.mapRings) {
                    mr.visible = li === 5;
                    if (li === 5) {
                      const p = 0.92 + 0.14 * Math.sin(t * 7);
                      mr.scale.set(p, 0.66 * p, 1);
                    }
                  }

                  // Stomach calm/idle highlight on Line 4
                  const showStomach = li === 4;
                  neural.stomachGroup.visible = showStomach;
                  if (showStomach) {
                    neural.stomachMat.color.copy(cOrange).lerp(cSlate, 0.65);
                    neural.idleRing.scale.setScalar(0.94 + 0.08 * Math.sin(t * 4));
                  }

                  // Womb aura on Line 4 (second half) & Line 5
                  const wombFade =
                    li === 4
                      ? smoothstep(ramp(scT, 2.4, 1.2))
                      : li === 5
                        ? 1 - smoothstep(ramp(scT, 3.6, 0.7)) * 0.25
                        : 0;
                  neural.wombGroup.visible = wombFade > 0.02;
                  if (neural.wombGroup.visible) {
                    neural.wombMat.opacity = wombFade * 0.14;
                    neural.wombRing.rotation.z = t * 0.35;
                  }

                  // 4. Studio accent lighting
                  lights.accent.color.copy(
                    li === 2 ? cCrimson : li === 3 || li === 5 ? cAmber : cCyan
                  );
                  lights.accent.intensity = li === 2 || li === 3 ? 2.75 : 2.2;

                  // 5. Continuous 3D camera choreography + Frame-0 seamless loop
                  const camConfigs = [
                    { az: -0.32 + scT * 0.1, el: 0.14, dist: 7.4 - scT * 0.18, tx: 0, ty: 1.05, tz: 0 }, // 0: Hook
                    { az: 0.15 + scT * 0.08, el: 0.06, dist: 5.2, tx: 0, ty: 0.65, tz: 0.05 }, // 1: Diaphragm piston
                    { az: lerp(-0.35, 0.25, clamp01(scT / 4.5)), el: 0.1, dist: 3.1, tx: 0, ty: 2.95, tz: 0.05 }, // 2: Vocal cords snap
                    { az: 0.42 - scT * 0.07, el: 0.14, dist: 6.4, tx: 0.1, ty: 2.25, tz: 0 }, // 3: Brainstem -> Phrenic
                    { az: -0.45 + scT * 0.1, el: 0.08, dist: 5.6, tx: 0.15, ty: 0.25, tz: 0.1 }, // 4: Stomach idle / fetal
                    { az: 0.32 - scT * 0.12, el: 0.16, dist: 6.6, tx: 0, ty: 0.95, tz: 0 }, // 5: Womb training
                    {
                      az: lerp(-0.22, -0.32, loopBlend),
                      el: lerp(0.12, 0.14, loopBlend),
                      dist: lerp(6.8, 7.4, loopBlend),
                      tx: 0,
                      ty: lerp(1.15, 1.05, loopBlend),
                      tz: 0,
                    }, // 6: Hold breath + Frame-0 loop
                  ];
                  const cc = camConfigs[Math.min(li, camConfigs.length - 1)];
                  setCameraOrbit(camera, {
                    azimuth: cc.az,
                    elevation: cc.el,
                    distance: cc.dist,
                    targetX: cc.tx,
                    targetY: cc.ty,
                    targetZ: cc.tz,
                    shakeAmp:
                      (li === 0 && scT > 2.2 && scT < 2.8) ||
                      (li === 2 && scT > 1.1 && scT < 2.0)
                        ? 0.028
                        : 0,
                    t,
                  });
                },
              };
            }}
            overlay={
              <>
                <HudTag3D x={540} y={185} label={hud.label} color={hud.color} />
                <HudTag3D x={540} y={1135} label={hud.sub} color={hud.subColor} scale={0.9} />
              </>
            }
          />
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e121",
  component: EpisodeE121,
  flags: {
    progress: true,
    chapters: true,
  },
};

export default def;
