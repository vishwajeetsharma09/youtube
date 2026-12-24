import React, { useEffect, useLayoutEffect, useRef } from "react";
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

export interface ThreeUpdateCtx {
  t: number;
  globalTime: number;
  lineIndex: number;
  sceneTime: number;
  sceneDuration: number;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  lights: {
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    fill: THREE.PointLight;
    accent: THREE.PointLight;
  };
}

export interface ThreeSetupResult {
  update: (ctx: ThreeUpdateCtx) => void;
  dispose?: () => void;
}

export type ThreeSetupFn = (
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
) => ThreeSetupResult | Promise<ThreeSetupResult>;

interface ThreeStageProps {
  lineIndex: number;
  sceneTime: number;
  sceneDuration: number;
  globalTime: number;
  fov?: number;
  bgTop?: string;
  bgBottom?: string;
  setup: ThreeSetupFn;
  overlay?: React.ReactNode;
}

/**
 * Frame-accurate Three.js WebGL 3D stage synchronized deterministically to Remotion's useCurrentFrame().
 * Supports both synchronous and async setup (e.g. Z-Anatomy GLB loading) via Remotion delayRender().
 */
export const ThreeStage: React.FC<ThreeStageProps> = ({
  lineIndex,
  sceneTime,
  sceneDuration,
  globalTime,
  fov = 38,
  bgTop = "#050914",
  bgBottom = "#0c1326",
  setup,
  overlay,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    lights: ThreeUpdateCtx["lights"];
    update: (ctx: ThreeUpdateCtx) => void;
    dispose?: () => void;
  } | null>(null);

  const timingRef = useRef({ frame, lineIndex, sceneTime, sceneDuration, globalTime, fps });
  timingRef.current = { frame, lineIndex, sceneTime, sceneDuration, globalTime, fps };

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const renderHandle = delayRender("Initializing 3D anatomy stage");

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(540, 960, false);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060b18, 0.016);

    const camera = new THREE.PerspectiveCamera(fov, 540 / 960, 0.05, 150);
    camera.position.set(0, 1.4, 9.5);
    camera.lookAt(0, 0.6, 0);

    // Studio medical rim + key + subsurface bounce lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e1028, 1.0);
    const key = new THREE.DirectionalLight(0xfff7ed, 2.2);
    key.position.set(4, 7, 7);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.85);
    rim.position.set(-6, 4, -5);
    const fill = new THREE.PointLight(0xfb7185, 2.0, 28, 1.3);
    fill.position.set(3.2, -1.0, 4.5);
    const accent = new THREE.PointLight(0x38bdf8, 1.8, 24, 1.3);
    accent.position.set(-3, 2, 4);

    scene.add(hemi, key, rim, fill, accent);

    Promise.resolve(setup(scene, camera))
      .then((built) => {
        if (cancelled) {
          built.dispose?.();
          renderer.dispose();
          continueRender(renderHandle);
          return;
        }
        stateRef.current = {
          renderer,
          scene,
          camera,
          lights: { hemi, key, rim, fill, accent },
          update: built.update,
          dispose: built.dispose,
        };
        const cur = timingRef.current;
        const t = cur.frame / Math.max(1, cur.fps);
        built.update({
          t,
          globalTime: cur.globalTime || t,
          lineIndex: cur.lineIndex,
          sceneTime: cur.sceneTime,
          sceneDuration: cur.sceneDuration,
          camera,
          scene,
          lights: { hemi, key, rim, fill, accent },
        });
        renderer.render(scene, camera);
        continueRender(renderHandle);
      })
      .catch((err) => {
        if (!cancelled) cancelRender(err);
      });

    return () => {
      cancelled = true;
      const st = stateRef.current;
      stateRef.current = null;
      if (st) {
        try {
          st.dispose?.();
        } catch {}
        st.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose?.();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) mat?.dispose?.();
          }
        });
        st.renderer.dispose();
      } else {
        renderer.dispose();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    const { lineIndex: li, sceneTime: scT, sceneDuration: scD, globalTime: gT, fps: f } = timingRef.current;
    const t = frame / Math.max(1, f);
    st.update({
      t,
      globalTime: gT || t,
      lineIndex: li,
      sceneTime: scT,
      sceneDuration: scD,
      camera: st.camera,
      scene: st.scene,
      lights: st.lights,
    });
    st.renderer.render(st.scene, st.camera);
  }, [frame, lineIndex, sceneTime, sceneDuration, globalTime]);

  useEffect(() => () => {}, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(circle at 50% 36%, ${bgBottom} 0%, ${bgTop} 72%, #03060d 100%)`,
        overflow: "hidden",
      }}
    >
      <canvas
        ref={canvasRef}
        width={540}
        height={960}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
        }}
      />
      {overlay ? (
        <svg
          viewBox="0 0 1080 1920"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
        >
          {overlay}
        </svg>
      ) : null}
    </div>
  );
};

/** Clean, compact 2D HUD telemetry pill to pair above/beside 3D organs inside y=140..1150. */
export const HudTag3D: React.FC<{
  x: number;
  y: number;
  label: string;
  color?: string;
  scale?: number;
}> = ({ x, y, label, color = "#22d3ee", scale = 1 }) => {
  const w = Math.max(250, label.length * 14 + 68);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-25}
        width={w}
        height={50}
        rx={25}
        fill="rgba(5, 10, 22, 0.86)"
        stroke={color}
        strokeWidth={2.8}
      />
      <circle cx={-w / 2 + 23} cy={0} r={6} fill={color} />
      <text
        x={8}
        y={8}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={22}
        fontWeight={800}
        fontFamily='"Segoe UI", Inter, system-ui, sans-serif'
        letterSpacing={0.9}
      >
        {label}
      </text>
    </g>
  );
};
