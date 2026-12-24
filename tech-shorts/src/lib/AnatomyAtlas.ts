import * as THREE from "three";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

export type AnatomySystem = "skeletal" | "visceral" | "cardiovascular" | "nervous" | "muscular";

/**
 * World-space reference landmarks (in meters, upright human 0..1.72m) for Z-Anatomy models.
 * Use these to aim cameras and place glowing particle curves directly inside real organs.
 */
export const BODY_LANDMARKS = {
  FULL_BODY_CENTER: new THREE.Vector3(0, 0.88, 0),
  HEAD_BRAIN: new THREE.Vector3(0, 1.62, 0.01),
  THROAT_AIRWAY: new THREE.Vector3(0, 1.47, 0.02),
  CHEST_HEART: new THREE.Vector3(0.01, 1.28, 0.03),
  LUNGS_CENTER: new THREE.Vector3(0, 1.31, 0),
  STOMACH: new THREE.Vector3(0.05, 1.07, 0.04),
  LEFT_CALF: new THREE.Vector3(0.08, 0.31, -0.04),
  LEFT_LEG_FULL: new THREE.Vector3(0.08, 0.45, -0.02),
};

const systemCache = new Map<AnatomySystem, Promise<THREE.Group>>();
let sharedLoader: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;
  const draco = new DRACOLoader();
  draco.setDecoderPath(staticFile("draco/"));
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  sharedLoader = loader;
  return loader;
}

/**
 * Load a Z-Anatomy / BodyParts3D GLB system once per browser tab, flattening nested nodes
 * while preserving world transforms and exact `userData.zaName`.
 */
export async function loadAnatomySystem(system: AnatomySystem): Promise<THREE.Group> {
  if (!systemCache.has(system)) {
    const p = new Promise<THREE.Group>((resolve, reject) => {
      getLoader().load(
        staticFile(`models/${system}.glb`),
        (gltf) => {
          const root = new THREE.Group();
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const src = obj as THREE.Mesh;
              let cur: THREE.Object3D | null = src;
              let zaName = "";
              while (cur) {
                if (cur.userData?.za_name) {
                  zaName = String(cur.userData.za_name).trim();
                  break;
                }
                cur = cur.parent;
              }
              const name = zaName || String(src.name || "").trim();
              if (/\.(?:j|g)$/i.test(name)) return;
              const clone = new THREE.Mesh(src.geometry, src.material);
              clone.applyMatrix4(src.matrixWorld);
              // Record negative determinant (mirrored left-side Z-Anatomy meshes) so only they need DoubleSide
              clone.userData.isMirrored = clone.scale.x * clone.scale.y * clone.scale.z < 0;
              clone.name = name;
              clone.userData.zaName = name;
              root.add(clone);
            }
          });
          resolve(root);
        },
        undefined,
        (err) => reject(err)
      );
    });
    systemCache.set(system, p);
  }

  const master = await systemCache.get(system)!;
  const copy = new THREE.Group();
  for (const child of master.children) {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      const c = new THREE.Mesh(m.geometry, m.material);
      c.position.copy(m.position);
      c.quaternion.copy(m.quaternion);
      c.scale.copy(m.scale);
      c.name = m.name;
      c.userData.zaName = m.userData.zaName;
      c.userData.isMirrored = m.userData.isMirrored;
      copy.add(c);
    }
  }
  return copy;
}

export function makeRealBoneMaterial(opacity = 1): THREE.MeshPhongMaterial {
  const transparent = opacity < 1;
  return new THREE.MeshPhongMaterial({
    color: 0xeae0cc,
    emissive: 0x262018,
    emissiveIntensity: 0.14,
    specular: 0xfef3c7,
    shininess: 38,
    transparent,
    opacity,
    depthWrite: !transparent,
    side: THREE.FrontSide,
  });
}

export function makeRealMuscleMaterial(color = 0xb91c1c, opacity = 0.92): THREE.MeshPhongMaterial {
  const transparent = opacity < 1;
  return new THREE.MeshPhongMaterial({
    color,
    emissive: 0x5c0b16,
    emissiveIntensity: 0.22,
    specular: 0xfecdd3,
    shininess: 46,
    transparent,
    opacity,
    depthWrite: !transparent,
    side: THREE.FrontSide,
  });
}

export function makeRealOrganMaterial(color: number, opts: { emissive?: number; opacity?: number; shininess?: number } = {}): THREE.MeshPhongMaterial {
  const opacity = opts.opacity ?? 1;
  const transparent = opacity < 1;
  return new THREE.MeshPhongMaterial({
    color,
    emissive: opts.emissive ?? color,
    emissiveIntensity: 0.18,
    specular: 0xffe4e6,
    shininess: opts.shininess ?? 62,
    transparent,
    opacity,
    depthWrite: !transparent,
    side: THREE.FrontSide,
  });
}

export function makeRealXRayMaterial(color = 0x7dd3fc, opacity = 0.18): THREE.MeshPhongMaterial {
  return new THREE.MeshPhongMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.24,
    specular: 0xe0f2fe,
    shininess: 95,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Extract meshes matching `pattern` from a loaded anatomy system into a new Group.
 * Automatically switches mirrored left-side Z-Anatomy meshes to DoubleSide while keeping
 * unmirrored meshes FrontSide for fast software-WebGL rendering.
 */
export function pickAnatomyParts(
  systemGroup: THREE.Group,
  pattern: RegExp,
  opts: {
    exclude?: RegExp;
    material?: THREE.Material;
    color?: number;
    emissive?: number;
    emissiveIntensity?: number;
    opacity?: number;
    shininess?: number;
  } = {}
): THREE.Group {
  const out = new THREE.Group();
  const baseMat = opts.material
    ? opts.material
    : opts.color != null
      ? new THREE.MeshPhongMaterial({
          color: opts.color,
          emissive: opts.emissive ?? opts.color,
          emissiveIntensity: opts.emissiveIntensity ?? 0.16,
          specular: 0xfff1f2,
          shininess: opts.shininess ?? 52,
          transparent: (opts.opacity ?? 1) < 1,
          opacity: opts.opacity ?? 1,
          depthWrite: (opts.opacity ?? 1) >= 1,
          side: THREE.FrontSide,
        })
      : null;

  let mirroredMat: THREE.Material | null = null;
  const getMirroredMat = (srcMat: THREE.Material) => {
    if (!mirroredMat) {
      mirroredMat = srcMat.clone();
      mirroredMat.side = THREE.DoubleSide;
    }
    return mirroredMat;
  };

  for (const child of systemGroup.children) {
    if (!(child as THREE.Mesh).isMesh) continue;
    const m = child as THREE.Mesh;
    const za = String(m.userData?.zaName || m.name || "");
    if (!pattern.test(za)) continue;
    if (opts.exclude && opts.exclude.test(za)) continue;

    let mat: THREE.Material;
    if (baseMat) {
      mat = m.userData?.isMirrored ? getMirroredMat(baseMat) : baseMat;
    } else {
      const srcMat = Array.isArray(m.material) ? m.material[0] : m.material;
      const baseColor = (srcMat as THREE.MeshStandardMaterial)?.color?.clone?.() || new THREE.Color(0xd1d5db);
      mat = new THREE.MeshPhongMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.12,
        specular: 0xffe4e6,
        shininess: 48,
        side: m.userData?.isMirrored ? THREE.DoubleSide : THREE.FrontSide,
      });
    }

    const cloned = new THREE.Mesh(m.geometry, mat);
    cloned.position.copy(m.position);
    cloned.quaternion.copy(m.quaternion);
    cloned.scale.copy(m.scale);
    cloned.name = m.name;
    cloned.userData.zaName = za;
    out.add(cloned);
  }
  return out;
}

export function measureAnatomyGroup(group: THREE.Object3D): {
  box: THREE.Box3;
  center: THREE.Vector3;
  size: THREE.Vector3;
} {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  return { box, center, size };
}

/**
 * Aim camera cleanly at an anatomical landmark (in meters, e.g. BODY_LANDMARKS.CHEST_HEART)
 * with smooth orbit angle, elevation, and close-up distance (e.g. 0.45m..1.8m).
 */
export function aimCameraAtAnatomy(
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  opts: { azimuth: number; elevation?: number; distance?: number; shakeAmp?: number; t?: number }
) {
  const dist = opts.distance ?? 0.9;
  const el = opts.elevation ?? 0.1;
  const shakeX = opts.shakeAmp && opts.t != null ? Math.sin(opts.t * 47) * opts.shakeAmp : 0;
  const shakeY = opts.shakeAmp && opts.t != null ? Math.cos(opts.t * 53) * opts.shakeAmp * 0.7 : 0;
  camera.position.set(
    target.x + Math.sin(opts.azimuth) * Math.cos(el) * dist + shakeX,
    target.y + Math.sin(el) * dist + shakeY,
    target.z + Math.cos(opts.azimuth) * Math.cos(el) * dist
  );
  camera.lookAt(target);
}
