import * as THREE from "three";

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
export const smoothstep = (u: number) => {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
};

/* ------------------------------------------------------------------ */
/* PBR Medical & Anatomical Materials                                 */
/* ------------------------------------------------------------------ */

export function makeTissueMaterial(
  color: number,
  opts: { emissive?: number; emissiveIntensity?: number; roughness?: number; opacity?: number } = {}
): THREE.MeshPhongMaterial {
  const transparent = (opts.opacity ?? 1) < 1;
  const shininess = Math.round(lerp(110, 28, opts.roughness ?? 0.3));
  return new THREE.MeshPhongMaterial({
    color,
    emissive: opts.emissive ?? color,
    emissiveIntensity: opts.emissiveIntensity ?? 0.16,
    specular: 0xffe4e6,
    shininess,
    transparent,
    opacity: opts.opacity ?? 1,
    ...(transparent ? { depthWrite: false, side: THREE.FrontSide } : {}),
  });
}

export function makeBoneMaterial(): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color: 0xf1e8d6,
    emissive: 0x292524,
    emissiveIntensity: 0.18,
    specular: 0xfef3c7,
    shininess: 42,
  });
}

export function makeGlassBodyMaterial(color = 0x38bdf8, opacity = 0.17): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.22,
    specular: 0xe0f2fe,
    shininess: 120,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export function makeVesselMaterial(color = 0xe11d48, opacity = 0.42): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.2,
    specular: 0xfecdd3,
    shininess: 95,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export function makeGlowMaterial(color = 0x22d3ee, emissiveIntensity = 1.35): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    shininess: 30,
  });
}

/* ------------------------------------------------------------------ */
/* Procedural 3D Anatomical Building Blocks                           */
/* ------------------------------------------------------------------ */

/**
 * Translucent 3D human upper-body X-ray shell (head, neck, shoulders, ribcage & spine)
 * so Frame 1 immediately establishes recognizable human scale.
 */
export function createHumanTorsoShell(opts: { opacity?: number; showRibs?: boolean } = {}) {
  const group = new THREE.Group();
  const glass = makeGlassBodyMaterial(0x38bdf8, opts.opacity ?? 0.15);
  const bone = makeBoneMaterial();

  // Head + neck + torso silhouette via LatheGeometry
  const profile = [
    new THREE.Vector2(0.01, 4.15),
    new THREE.Vector2(0.62, 4.02),
    new THREE.Vector2(0.78, 3.45),
    new THREE.Vector2(0.56, 2.75),
    new THREE.Vector2(0.36, 2.55), // neck
    new THREE.Vector2(0.42, 2.08),
    new THREE.Vector2(1.52, 1.75), // shoulders
    new THREE.Vector2(1.48, 0.75), // chest
    new THREE.Vector2(1.18, -0.55), // waist
    new THREE.Vector2(1.32, -1.65), // hips
    new THREE.Vector2(0.01, -1.8),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 36);
  bodyGeo.scale(1.12, 1.0, 0.72);
  const bodyMesh = new THREE.Mesh(bodyGeo, glass);
  group.add(bodyMesh);

  if (opts.showRibs !== false) {
    // Spine column
    for (let i = 0; i < 11; i++) {
      const y = 1.95 - i * 0.34;
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.24, 14), bone);
      vert.position.set(0, y, -0.58);
      group.add(vert);
    }
    // 6 pairs of curved 3D ribs
    for (let i = 0; i < 6; i++) {
      const y = 1.5 - i * 0.32;
      const w = 0.88 + Math.sin((i / 5) * Math.PI) * 0.38;
      for (const side of [-1, 1]) {
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.14, y + 0.06, -0.52),
          new THREE.Vector3(side * w, y - 0.02, -0.04),
          new THREE.Vector3(side * (w * 0.74), y - 0.12, 0.56),
          new THREE.Vector3(side * 0.12, y - 0.15, 0.66),
        ]);
        const ribGeo = new THREE.TubeGeometry(ribCurve, 20, 0.048, 8, false);
        group.add(new THREE.Mesh(ribGeo, bone));
      }
    }
  }

  return { group, glass, bone };
}

/**
 * Multi-chambered 3D beating heart with aortic arch, pulmonary trunk, and coronary glow.
 */
export function createBeatingHeart(scale = 1) {
  const group = new THREE.Group();
  const muscleMat = makeTissueMaterial(0xe11d48, { emissive: 0x881337, emissiveIntensity: 0.28, roughness: 0.28 });
  const veinMat = makeTissueMaterial(0x2563eb, { emissive: 0x1e3a8a, emissiveIntensity: 0.25 });
  const aortaMat = makeTissueMaterial(0xf43f5e, { emissive: 0x9f1239, emissiveIntensity: 0.32 });

  // Main ventricular cone (angled left)
  const ventGeo = new THREE.SphereGeometry(0.85, 28, 24);
  ventGeo.scale(0.92, 1.24, 0.84);
  const ventricle = new THREE.Mesh(ventGeo, muscleMat);
  ventricle.rotation.z = 0.28;
  group.add(ventricle);

  // Left & Right Atria
  const atriumL = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 18), muscleMat);
  atriumL.position.set(0.46, 0.66, -0.08);
  const atriumR = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 18), veinMat);
  atriumR.position.set(-0.52, 0.58, 0.06);
  group.add(atriumL, atriumR);

  // Aortic arch
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 0.6, 0.1),
    new THREE.Vector3(0.25, 1.38, 0.04),
    new THREE.Vector3(-0.1, 1.56, -0.18),
    new THREE.Vector3(-0.26, 0.95, -0.38),
    new THREE.Vector3(-0.24, -0.6, -0.42),
  ]);
  const aorta = new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 32, 0.19, 14, false), aortaMat);
  group.add(aorta);

  // Superior Vena Cava
  const svcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.7, 0.05),
    new THREE.Vector3(-0.62, 1.55, 0.02),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(svcCurve, 14, 0.16, 12, false), veinMat));

  // Coronary arteries wrapping surface
  const corCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 0.55, 0.62),
    new THREE.Vector3(0.28, 0.08, 0.74),
    new THREE.Vector3(-0.08, -0.58, 0.56),
    new THREE.Vector3(-0.34, -0.88, 0.25),
  ]);
  const coronary = new THREE.Mesh(
    new THREE.TubeGeometry(corCurve, 24, 0.045, 8, false),
    makeGlowMaterial(0xfb7185, 0.95)
  );
  group.add(coronary);

  group.scale.setScalar(scale);

  return {
    group,
    ventricle,
    atriumL,
    atriumR,
    pulse(phaseRad: number, intensity = 0.12) {
      const lub = Math.pow(Math.max(0, Math.sin(phaseRad)), 6);
      const dub = Math.pow(Math.max(0, Math.sin(phaseRad - 0.95)), 8) * 0.6;
      const beat = 1 + intensity * (lub + dub);
      ventricle.scale.set(beat, 1 + (beat - 1) * 0.65, beat);
      atriumL.scale.setScalar(1 + intensity * 0.7 * dub);
      atriumR.scale.setScalar(1 + intensity * 0.7 * dub);
    },
  };
}

/**
 * 3D trachea with cartilage rings, bronchial fork, and twin inflating lungs.
 */
export function createLungPair(scale = 1) {
  const group = new THREE.Group();
  const tracheaMat = makeVesselMaterial(0xbae6fd, 0.55);
  const ringMat = makeBoneMaterial();
  const lungMat = makeTissueMaterial(0xf472b6, { emissive: 0x9d174d, emissiveIntensity: 0.25, opacity: 0.88 });

  // Trachea tube
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 18, 1, true), tracheaMat);
  trachea.position.set(0, 1.25, 0);
  group.add(trachea);

  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 18), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 2.0 - i * 0.2, 0);
    group.add(ring);
  }

  const lobes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const bronchus = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0),
      new THREE.Vector3(side * 0.45, 0.16, 0),
      new THREE.Vector3(side * 0.85, -0.1, 0.04),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(bronchus, 16, 0.11, 10, false), tracheaMat));

    const lobeGeo = new THREE.SphereGeometry(0.82, 26, 22);
    lobeGeo.scale(0.82, 1.48, 0.72);
    const lobe = new THREE.Mesh(lobeGeo, lungMat);
    lobe.position.set(side * 0.96, -0.25, 0);
    lobe.rotation.z = side * -0.14;
    group.add(lobe);
    lobes.push(lobe);
  }

  group.scale.setScalar(scale);
  return {
    group,
    lobes,
    inflate(u: number) {
      const s = 0.84 + 0.26 * clamp01(u);
      for (const l of lobes) l.scale.set(s, s * 0.96 + 0.04, s);
    },
  };
}

/**
 * 3D Cerebral Brain + glowing neural impulse pathway.
 */
export function createBrainModel(scale = 1) {
  const group = new THREE.Group();
  const brainMat = makeTissueMaterial(0xfda4af, { emissive: 0x881337, emissiveIntensity: 0.24, roughness: 0.36 });

  const makeHemisphere = (side: number) => {
    const geo = new THREE.SphereGeometry(0.82, 32, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      // Organic cortical folds (gyri/sulci)
      const fold = 1 + 0.055 * Math.sin(x * 11 + y * 7) * Math.cos(z * 9);
      pos.setXYZ(i, x * 0.74 * fold, y * 0.92 * fold, z * 1.18 * fold);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, brainMat);
    mesh.position.set(side * 0.44, 0.12, 0);
    return mesh;
  };

  group.add(makeHemisphere(-1), makeHemisphere(1));

  // Brainstem
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, -0.1),
    new THREE.Vector3(0, -0.88, -0.22),
    new THREE.Vector3(0, -1.42, -0.26),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 16, 0.19, 12, false), brainMat));

  group.scale.setScalar(scale);
  return { group, brainMat };
}

/**
 * Instanced 3D stream of biological particles (red blood cells, O2 spheres, electric sparks, acid bubbles)
 * flowing smoothly along any 3D CatmullRomCurve3.
 */
export function createCurveFlowParticles(
  curve: THREE.CatmullRomCurve3,
  count: number,
  opts: {
    color?: number;
    emissive?: number;
    radius?: number;
    discShape?: boolean;
    jitter?: number;
  } = {}
) {
  const r = opts.radius ?? 0.085;
  const geo = opts.discShape
    ? new THREE.CylinderGeometry(r, r, r * 0.48, 14)
    : new THREE.SphereGeometry(r, 12, 10);
  const mat = makeTissueMaterial(opts.color ?? 0xef4444, {
    emissive: opts.emissive ?? opts.color ?? 0xef4444,
    emissiveIntensity: 0.48,
    roughness: 0.22,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const seeds = Array.from({ length: count }, (_, i) => ({
    offset: i / count,
    radial: ((i * 73) % 100) / 100,
    angle: (i * 2.39996) % (Math.PI * 2),
    spin: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 5) * 0.35),
  }));
  const jitter = opts.jitter ?? 0.16;

  return {
    mesh,
    mat,
    update(t: number, speed = 0.28, reverse = false, spreadScale = 1) {
      const dir = reverse ? -1 : 1;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        let u = (s.offset + dir * t * speed) % 1;
        if (u < 0) u += 1;
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u);
        const rad = s.radial * jitter * spreadScale;
        dummy.position.set(
          pt.x + Math.cos(s.angle + t * 0.8) * rad,
          pt.y + Math.sin(s.angle + t * 0.8) * rad * 0.5,
          pt.z + Math.sin(s.angle + t * 0.8) * rad
        );
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        dummy.rotateX(t * s.spin);
        dummy.rotateZ(t * s.spin * 0.6);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * Smooth Zack-D-style 3D camera orbit + dolly choreography.
 */
export function setCameraOrbit(
  camera: THREE.PerspectiveCamera,
  opts: {
    azimuth: number;
    elevation?: number;
    distance?: number;
    targetX?: number;
    targetY?: number;
    targetZ?: number;
    shakeAmp?: number;
    t?: number;
  }
) {
  const dist = opts.distance ?? 9.0;
  const el = opts.elevation ?? 0.14;
  const tx = opts.targetX ?? 0;
  const ty = opts.targetY ?? 0.4;
  const tz = opts.targetZ ?? 0;
  const shake = opts.shakeAmp && opts.t != null
    ? {
        x: Math.sin(opts.t * 47) * opts.shakeAmp,
        y: Math.cos(opts.t * 53) * opts.shakeAmp * 0.7,
      }
    : { x: 0, y: 0 };

  camera.position.set(
    tx + Math.sin(opts.azimuth) * Math.cos(el) * dist + shake.x,
    ty + Math.sin(el) * dist + shake.y,
    tz + Math.cos(opts.azimuth) * Math.cos(el) * dist
  );
  camera.lookAt(tx, ty, tz);
}
