import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  violet: "#c084fc",
  magenta: "#e879f9",
  gold: "#fde047",
  amber: "#f59e0b",
  orange: "#f97316",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  cream: "#f8fafc",
};

/** Smooth 0..1 ramp over duration starting at `start` seconds. */
function ramp(t: number, start: number, dur = 0.32): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

function easeOut(u: number): number {
  const c = clamp01(u);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

/** Crisp spring pop settled cleanly after `triggerSec`. */
function pop(fps: number, sceneTime: number, triggerSec: number, damping = 13, stiffness = 195): number {
  if (sceneTime < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((sceneTime - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/** Deterministic 0..1 hash. */
function hash(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Triangle wave -1..1 (wall-to-wall bouncing). */
function tri(v: number): number {
  const f = v - Math.floor(v);
  return f < 0.5 ? 4 * f - 1 : 3 - 4 * f;
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/* ------------------------------------------------------------------ */
/* Shared defs                                                         */
/* ------------------------------------------------------------------ */

const MacroDefs: React.FC = () => (
  <defs>
    <linearGradient id="e11Space" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stopColor="#01030a" />
      <stop offset="45%" stopColor="#050b1d" />
      <stop offset="100%" stopColor="#0a1733" />
    </linearGradient>
    <radialGradient id="e11Nebula" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.16} />
      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e11Earth" x1="0" y1="1030" x2="0" y2="1920" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#3b82f6" />
      <stop offset="12%" stopColor="#1d4ed8" />
      <stop offset="45%" stopColor="#0c2a66" />
      <stop offset="100%" stopColor="#030b1f" />
    </linearGradient>
    <clipPath id="e11EarthClip">
      <circle cx={540} cy={2930} r={1900} />
    </clipPath>
    <clipPath id="e11LabClip">
      <polygon points="0,0 600,0 480,1920 0,1920" />
    </clipPath>

    {/* Satellite + hardware metals */}
    <linearGradient id="e11MetalV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="16%" stopColor="#f1f5f9" />
      <stop offset="42%" stopColor="#a8b3c4" />
      <stop offset="78%" stopColor="#4b5563" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e11MetalH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="40%" stopColor="#e2e8f0" />
      <stop offset="70%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e11Gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#92400e" />
      <stop offset="25%" stopColor="#fbbf24" />
      <stop offset="45%" stopColor="#b45309" />
      <stop offset="70%" stopColor="#fde68a" />
      <stop offset="100%" stopColor="#78350f" />
    </linearGradient>
    <pattern id="e11Solar" width="34" height="34" patternUnits="userSpaceOnUse">
      <rect width="34" height="34" fill="#0f1f4d" />
      <rect x="1.5" y="1.5" width="31" height="31" fill="#1d3fa8" />
      <rect x="1.5" y="1.5" width="31" height="9" fill="#60a5fa" opacity={0.3} />
    </pattern>
    <linearGradient id="e11FunnelInner" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="55%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>
    <linearGradient id="e11Copper" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="35%" stopColor="#fdba74" />
      <stop offset="65%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>

    {/* Plume + plasma */}
    <linearGradient id="e11Plume" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="30%" stopColor="#22d3ee" stopOpacity={0.7} />
      <stop offset="70%" stopColor="#818cf8" stopOpacity={0.3} />
      <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e11PlumeCore" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
      <stop offset="100%" stopColor="#a5f3fc" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e11FireTrail" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#fff7ed" stopOpacity={1} />
      <stop offset="25%" stopColor="#fb923c" stopOpacity={0.9} />
      <stop offset="70%" stopColor="#ef4444" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#7f1d1d" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="e11PlasmaHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fdf4ff" stopOpacity={0.95} />
      <stop offset="30%" stopColor="#e879f9" stopOpacity={0.7} />
      <stop offset="70%" stopColor="#a855f7" stopOpacity={0.3} />
      <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e11CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e11CrimsonHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fda4af" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#ef4444" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e11AmberHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e11VioletHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#f5d0fe" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#c084fc" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
    </radialGradient>

    {/* Molecule balls */}
    <radialGradient id="e11NBall" cx="0.35" cy="0.32" r="0.7">
      <stop offset="0%" stopColor="#eff6ff" />
      <stop offset="35%" stopColor="#60a5fa" />
      <stop offset="100%" stopColor="#1e3a8a" />
    </radialGradient>
    <radialGradient id="e11OBall" cx="0.35" cy="0.32" r="0.7">
      <stop offset="0%" stopColor="#fff1f2" />
      <stop offset="35%" stopColor="#f87171" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </radialGradient>

    {/* Cutaway engine */}
    <linearGradient id="e11ChannelInner" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#030712" />
      <stop offset="50%" stopColor="#0f1d3a" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e11WallCut" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="40%" stopColor="#e2e8f0" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <pattern id="e11Hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="14" stroke="#334155" strokeWidth="3" opacity={0.55} />
    </pattern>

    {/* Lab desk + glass */}
    <radialGradient id="e11LabWall" cx="0.45" cy="0.2" r="0.8">
      <stop offset="0%" stopColor="#3a2a1c" />
      <stop offset="55%" stopColor="#1c140e" />
      <stop offset="100%" stopColor="#0b0806" />
    </radialGradient>
    <linearGradient id="e11Wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#8a5a32" />
      <stop offset="18%" stopColor="#6b4222" />
      <stop offset="60%" stopColor="#4a2c15" />
      <stop offset="100%" stopColor="#24130a" />
    </linearGradient>
    <linearGradient id="e11Glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.28} />
      <stop offset="14%" stopColor="#ffffff" stopOpacity={0.07} />
      <stop offset="72%" stopColor="#ffffff" stopOpacity={0.03} />
      <stop offset="90%" stopColor="#ffffff" stopOpacity={0.16} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={0.3} />
    </linearGradient>

    {/* Sky / sea-level panel */}
    <linearGradient id="e11Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0c4a6e" />
      <stop offset="45%" stopColor="#0ea5e9" />
      <stop offset="100%" stopColor="#bae6fd" />
    </linearGradient>
    <linearGradient id="e11Ocean" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0369a1" />
      <stop offset="100%" stopColor="#04192b" />
    </linearGradient>

    {/* Hangar */}
    <linearGradient id="e11HangarWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0d1320" />
      <stop offset="55%" stopColor="#1a2233" />
      <stop offset="100%" stopColor="#111827" />
    </linearGradient>
    <linearGradient id="e11Floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4b5563" />
      <stop offset="30%" stopColor="#2b3341" />
      <stop offset="100%" stopColor="#0b0f17" />
    </linearGradient>
    <radialGradient id="e11LampCone" cx="0.5" cy="0" r="1">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#fef3c7" stopOpacity={0} />
    </radialGradient>

    <linearGradient id="e11CaptionBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#02040a" stopOpacity={0} />
      <stop offset="28%" stopColor="#02040a" stopOpacity={0.66} />
      <stop offset="72%" stopColor="#02040a" stopOpacity={0.66} />
      <stop offset="100%" stopColor="#02040a" stopOpacity={0.2} />
    </linearGradient>

    <filter id="e11Shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#000000" floodOpacity="0.6" />
    </filter>
    <filter id="e11Glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="e11Blur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="14" />
    </filter>
  </defs>
);

/* ------------------------------------------------------------------ */
/* Backdrops                                                           */
/* ------------------------------------------------------------------ */

const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: hash(i + 1) * 1080,
  y: hash(i + 77) * 1080,
  r: 0.9 + hash(i + 191) * 2.1,
  ph: hash(i + 333) * 6.28,
}));

const AIR_DOTS = Array.from({ length: 46 }, (_, i) => ({
  x: hash(i + 900) * 1080,
  y: 120 + hash(i + 950) * 940,
  k: i % 3 === 0 ? "O" : "N2",
}));

const CLOUDS = Array.from({ length: 14 }, (_, i) => ({
  x: hash(i + 600) * 1500,
  y: 1060 + hash(i + 640) * 700,
  rx: 70 + hash(i + 680) * 150,
  ry: 12 + hash(i + 720) * 22,
  land: i % 4 === 0,
}));

const CaptionBand: React.FC = () => <rect x={0} y={1170} width={1080} height={410} fill="url(#e11CaptionBand)" />;

/** Full-bleed orbit: starfield, faint air molecules, curved Earth limb with scrolling clouds. */
const SpaceBg: React.FC<{ t: number; scroll?: number; air?: number; redAlert?: number }> = ({
  t,
  scroll = 0,
  air = 0,
  redAlert = 0,
}) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e11Space)" />
    <ellipse cx={760} cy={330} rx={520} ry={360} fill="url(#e11Nebula)" />
    {STARS.map((s, i) => (
      <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e2e8f0" opacity={0.35 + 0.45 * Math.abs(Math.sin(t * 1.6 + s.ph))} />
    ))}
    {air > 0.01
      ? AIR_DOTS.map((d, i) => (
          <circle
            key={i}
            cx={((d.x - t * 30 * (1 + (i % 3))) % 1080 + 1080) % 1080}
            cy={d.y + Math.sin(t * 2 + i) * 6}
            r={d.k === "O" ? 4.5 : 3.6}
            fill={d.k === "O" ? "#fca5a5" : "#93c5fd"}
            opacity={air * 0.8}
          />
        ))
      : null}
    <circle cx={540} cy={2930} r={1900} fill="url(#e11Earth)" />
    <g clipPath="url(#e11EarthClip)">
      {CLOUDS.map((c, i) => {
        const cx = (((c.x - scroll) % 1500) + 1500) % 1500 - 210;
        return (
          <ellipse
            key={i}
            cx={cx}
            cy={c.y}
            rx={c.rx}
            ry={c.ry}
            fill={c.land ? "#3f6212" : "#f8fafc"}
            opacity={c.land ? 0.5 : 0.32}
          />
        );
      })}
    </g>
    <circle cx={540} cy={2930} r={1906} fill="none" stroke="#38bdf8" strokeWidth={40} opacity={0.32} filter="url(#e11Blur)" />
    <circle cx={540} cy={2930} r={1901} fill="none" stroke="#7dd3fc" strokeWidth={5} opacity={0.9} />
    {redAlert > 0.01 ? <ellipse cx={700} cy={600} rx={520} ry={420} fill="url(#e11CrimsonHalo)" opacity={redAlert} /> : null}
    <CaptionBand />
  </g>
);

/** Industrial hangar wall + polished concrete floor. */
const HangarBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e11HangarWall)" />
    {[180, 360, 540, 720, 900].map((x) => (
      <line key={x} x1={x} y1={0} x2={x} y2={1100} stroke="#0a0f1a" strokeWidth={5} opacity={0.8} />
    ))}
    {[300, 720].map((y) => (
      <line key={y} x1={0} y1={y} x2={1080} y2={y} stroke="#0a0f1a" strokeWidth={4} opacity={0.6} />
    ))}
    {[270, 810].map((x) => (
      <g key={x}>
        <rect x={x - 60} y={0} width={120} height={18} rx={4} fill="#fef3c7" opacity={0.85} />
        <polygon points={`${x - 60},18 ${x + 60},18 ${x + 300},1100 ${x - 300},1100`} fill="url(#e11LampCone)" />
      </g>
    ))}
    <rect x={0} y={1100} width={1080} height={820} fill="url(#e11Floor)" />
    <line x1={0} y1={1100} x2={1080} y2={1100} stroke="#94a3b8" strokeWidth={3} opacity={0.5} />
    <rect x={0} y={1128} width={1080} height={10} fill="#eab308" opacity={0.55} />
    <CaptionBand />
  </g>
);

/* ------------------------------------------------------------------ */
/* Objects                                                             */
/* ------------------------------------------------------------------ */

const HudPill: React.FC<{
  cx: number;
  cy: number;
  label: string;
  accent?: string;
  pinTo?: { x: number; y: number };
  scale?: number;
  opacity?: number;
}> = ({ cx, cy, label, accent = C.cyan, pinTo, scale = 1, opacity = 1 }) => {
  const w = Math.max(150, Math.round(label.length * 17.5 + 54));
  const h = 52;
  const safeCx = Math.max(w / 2 + 28, Math.min(1080 - w / 2 - 28, cx));
  const safeCy = Math.max(106, Math.min(1132, cy));
  let pinX = safeCx;
  let pinY = safeCy + (pinTo && pinTo.y > safeCy ? h / 2 : -h / 2);
  if (pinTo && Math.abs(pinTo.y - safeCy) <= h / 2 + 40) {
    if (pinTo.x < safeCx - w / 2 - 12) {
      pinX = safeCx - w / 2;
      pinY = safeCy;
    } else if (pinTo.x > safeCx + w / 2 + 12) {
      pinX = safeCx + w / 2;
      pinY = safeCy;
    }
  }
  return (
    <g
      opacity={opacity}
      transform={`translate(${safeCx}, ${safeCy}) scale(${scale}) translate(${-safeCx}, ${-safeCy})`}
    >
      {pinTo ? (
        <g>
          <line x1={pinX} y1={pinY} x2={pinTo.x} y2={pinTo.y} stroke={accent} strokeWidth={2.5} strokeDasharray="5 5" opacity={0.85} />
          <circle cx={pinTo.x} cy={pinTo.y} r={5.5} fill={accent} />
        </g>
      ) : null}
      <rect
        x={safeCx - w / 2}
        y={safeCy - h / 2}
        width={w}
        height={h}
        rx={26}
        fill="rgba(7, 13, 28, 0.88)"
        stroke={accent}
        strokeWidth={2.5}
        filter="url(#e11Shadow)"
      />
      <text
        x={safeCx}
        y={safeCy + 9}
        textAnchor="middle"
        fill={accent}
        fontSize={24}
        fontWeight={900}
        letterSpacing="0.04em"
        fontFamily={SVG_FONT}
      >
        {label}
      </text>
    </g>
  );
};

/** Glossy N2 (two blue atoms) or atomic O (red) — optionally stripped into a glowing + ion. */
const Molecule: React.FC<{
  x: number;
  y: number;
  kind: "N2" | "O";
  ion?: number;
  s?: number;
  op?: number;
  red?: number;
  cyan?: number;
}> = ({ x, y, kind, ion = 0, s = 1, op = 1, red = 0, cyan = 0 }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={op}>
    {red > 0.01 ? <circle r={30} fill="url(#e11CrimsonHalo)" opacity={red} /> : null}
    {cyan > 0.01 ? <circle r={30} fill="url(#e11CyanHalo)" opacity={cyan} /> : null}
    {ion > 0.01 ? <circle r={32} fill="url(#e11VioletHalo)" opacity={ion} /> : null}
    {kind === "N2" ? (
      <g>
        <circle cx={-8.5} cy={0} r={11} fill="url(#e11NBall)" />
        <circle cx={8.5} cy={0} r={11} fill="url(#e11NBall)" />
      </g>
    ) : (
      <circle cx={0} cy={0} r={12.5} fill="url(#e11OBall)" />
    )}
    {ion > 0.5 ? (
      <text x={14} y={-12} fontSize={20} fontWeight={900} fill="#f5d0fe" fontFamily={SVG_FONT}>
        +
      </text>
    ) : null}
  </g>
);

/** Air-breathing satellite (side view, flying toward +x). Local length ≈ -366..420. */
const Satellite: React.FC<{
  x: number;
  y: number;
  s?: number;
  rot?: number;
  plume?: number;
  inhale?: number;
  heat?: number;
  xray?: number;
  noTank?: number;
  xrayGlow?: number;
  t?: number;
}> = ({ x, y, s = 1, rot = 0, plume = 0, inhale = 0, heat = 0, xray = 0, noTank = 0, xrayGlow = 0, t = 0 }) => {
  const flick = 0.88 + 0.12 * Math.sin(t * 37);
  const L = (70 + 290 * plume) * flick;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${s})`}>
      {plume > 0.01 ? (
        <g opacity={clamp01(plume * 1.4)}>
          <polygon points={`-366,-46 ${-366 - L},-98 ${-366 - L},98 -366,46`} fill="url(#e11Plume)" />
          <polygon points={`-366,-22 ${-366 - L * 0.6},-36 ${-366 - L * 0.6},36 -366,22`} fill="url(#e11PlumeCore)" />
          <ellipse cx={-376} cy={0} rx={54} ry={74} fill="url(#e11CyanHalo)" />
        </g>
      ) : null}
      <g filter="url(#e11Shadow)">
        {/* Solar fins */}
        {[-1, 1].map((sg) => (
          <g key={sg}>
            <polygon
              points={`-250,${66 * sg} -50,${66 * sg} -120,${205 * sg} -300,${205 * sg}`}
              fill="url(#e11Solar)"
              stroke="#cbd5e1"
              strokeWidth={3}
            />
            {[0.33, 0.66].map((f) => (
              <line
                key={f}
                x1={-250 - 50 * f}
                y1={(66 + 139 * f) * sg}
                x2={-50 - 70 * f}
                y2={(66 + 139 * f) * sg}
                stroke="#93c5fd"
                strokeWidth={2}
                opacity={0.5}
              />
            ))}
          </g>
        ))}
        {/* Body */}
        <rect x={-330} y={-74} width={510} height={148} rx={36} fill="url(#e11MetalV)" stroke="#64748b" strokeWidth={3} />
        <rect x={-210} y={-72} width={150} height={144} fill="url(#e11Gold)" opacity={0.95} />
        {[-40, -5, 30].map((cy) => (
          <path
            key={cy}
            d={`M -206 ${cy} q 20 -10 36 4 t 40 -2 t 36 6 t 30 -4`}
            fill="none"
            stroke="#fef3c7"
            strokeWidth={2}
            opacity={0.45}
          />
        ))}
        <line x1={60} y1={-72} x2={60} y2={72} stroke="#334155" strokeWidth={3} opacity={0.7} />
        <rect x={-316} y={-62} width={480} height={12} rx={6} fill="#ffffff" opacity={0.32} />
        {/* Rear ion nozzle */}
        <rect x={-366} y={-54} width={44} height={108} rx={12} fill="url(#e11MetalV)" stroke="#475569" strokeWidth={3} />
        <ellipse cx={-366} cy={0} rx={10} ry={46} fill="#0b1224" stroke={plume > 0.05 ? C.cyan : "#64748b"} strokeWidth={3} />
        {/* Funnel intake */}
        <polygon points="170,-74 390,-156 390,156 170,74" fill="url(#e11MetalH)" stroke="#94a3b8" strokeWidth={3} />
        {[0.3, 0.62].map((f) => (
          <line
            key={f}
            x1={170 + 220 * f}
            y1={-(74 + 82 * f)}
            x2={170 + 220 * f}
            y2={74 + 82 * f}
            stroke="#334155"
            strokeWidth={3}
            opacity={0.55}
          />
        ))}
        <ellipse cx={390} cy={0} rx={30} ry={156} fill="url(#e11FunnelInner)" stroke="#e2e8f0" strokeWidth={5} />
        {[-110, -66, -22, 22, 66, 110].map((yy) => {
          const half = 26 * Math.sqrt(Math.max(0, 1 - (yy / 150) ** 2));
          return <line key={yy} x1={390 - half} y1={yy} x2={390 + half} y2={yy} stroke="#334155" strokeWidth={2} />;
        })}
        {inhale > 0.01 ? <ellipse cx={394} cy={0} rx={72} ry={190} fill="url(#e11CyanHalo)" opacity={inhale} /> : null}
        {heat > 0.01 ? <ellipse cx={396} cy={0} rx={100} ry={220} fill="url(#e11CrimsonHalo)" opacity={heat} /> : null}
      </g>
      {xray > 0.01 ? (
        <g opacity={xray}>
          <rect x={-322} y={-56} width={496} height={112} rx={28} fill="rgba(2,6,23,0.86)" stroke={C.cyan} strokeWidth={2.5} strokeDasharray="9 6" />
          <polygon points="170,-46 -130,-30 -130,30 170,46" fill="#0f1d3a" stroke="#38bdf8" strokeWidth={1.5} opacity={0.8} />
          <rect x={-250} y={-30} width={120} height={60} rx={10} fill="#1e1b4b" stroke={C.violet} strokeWidth={2} />
          {xrayGlow > 0.01 ? <ellipse cx={-190} cy={0} rx={90} ry={46} fill="url(#e11PlasmaHalo)" opacity={xrayGlow} /> : null}
          <rect x={-300} y={-34} width={8} height={68} fill={C.crimson} opacity={0.85} />
          <rect x={-284} y={-34} width={8} height={68} fill={C.sky} opacity={0.85} />
        </g>
      ) : null}
      {noTank > 0.01 ? (
        <g opacity={noTank}>
          <rect x={-120} y={-40} width={250} height={80} rx={40} fill="none" stroke={C.crimson} strokeWidth={5} strokeDasharray="12 8" />
          <line x1={-70} y1={-30} x2={80} y2={30} stroke={C.crimson} strokeWidth={8} strokeLinecap="round" />
          <line x1={80} y1={-30} x2={-70} y2={30} stroke={C.crimson} strokeWidth={8} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
};

/** Turbofan jet engine side profile (intake toward +x). */
const JetEngine: React.FC<{ x: number; y: number; s?: number; spin: number; glow?: number }> = ({ x, y, s = 1, spin, glow = 0 }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <g filter="url(#e11Shadow)">
      <polygon points="-190,-250 150,-250 90,-150 -130,-142" fill="url(#e11MetalH)" stroke="#475569" strokeWidth={3} />
      <rect x={-260} y={-282} width={480} height={34} rx={8} fill="url(#e11MetalV)" stroke="#475569" strokeWidth={3} />
      <path
        d="M 340 -152 Q 300 -174 180 -168 L -250 -114 L -250 114 L 180 168 Q 300 174 340 152 Z"
        fill="url(#e11MetalV)"
        stroke="#94a3b8"
        strokeWidth={3}
      />
      {[110, -60].map((lx) => (
        <line key={lx} x1={lx} y1={-150 + (110 - lx) * 0.1} x2={lx} y2={150 - (110 - lx) * 0.1} stroke="#334155" strokeWidth={3} opacity={0.6} />
      ))}
      <rect x={-200} y={-108} width={240} height={10} rx={5} fill="#ffffff" opacity={0.25} />
      <polygon points="-250,-114 -300,-94 -300,94 -250,114" fill="#374151" stroke="#1f2937" strokeWidth={3} />
      <polygon points="-300,-62 -410,0 -300,62" fill="url(#e11MetalV)" stroke="#475569" strokeWidth={3} />
      <ellipse cx={340} cy={0} rx={36} ry={152} fill="#0b1220" stroke="#e2e8f0" strokeWidth={7} />
      {Array.from({ length: 16 }).map((_, i) => {
        const a = ((i * 22.5 + spin) * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={340}
            y1={0}
            x2={340 + 30 * Math.cos(a)}
            y2={140 * Math.sin(a)}
            stroke="#94a3b8"
            strokeWidth={6}
            opacity={0.35 + 0.5 * Math.abs(Math.cos(a))}
          />
        );
      })}
      <ellipse cx={346} cy={0} rx={12} ry={34} fill="url(#e11MetalH)" />
      {glow > 0.01 ? <ellipse cx={-360} cy={0} rx={80} ry={90} fill="url(#e11AmberHalo)" opacity={glow * 0.6} /> : null}
    </g>
  </g>
);

/** Classic box satellite with wide solar wings. */
const ClassicSat: React.FC<{ x: number; y: number; s?: number; rot?: number; burn?: number }> = ({ x, y, s = 1, rot = 0, burn = 0 }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${s})`}>
    {burn > 0.01 ? <circle r={150} fill="url(#e11AmberHalo)" opacity={burn} /> : null}
    <g filter="url(#e11Shadow)">
      <rect x={-270} y={-36} width={200} height={72} fill="url(#e11Solar)" stroke="#cbd5e1" strokeWidth={3} />
      <rect x={70} y={-36} width={200} height={72} fill="url(#e11Solar)" stroke="#cbd5e1" strokeWidth={3} />
      <rect x={-72} y={-5} width={16} height={10} fill="#94a3b8" />
      <rect x={56} y={-5} width={16} height={10} fill="#94a3b8" />
      <rect x={-58} y={-62} width={116} height={124} rx={8} fill="url(#e11Gold)" stroke="#78350f" strokeWidth={3} />
      <ellipse cx={0} cy={-84} rx={44} ry={16} fill="url(#e11MetalH)" stroke="#475569" strokeWidth={2} />
      <line x1={0} y1={-62} x2={0} y2={-80} stroke="#94a3b8" strokeWidth={4} />
    </g>
    {burn > 0.01 ? <rect x={-58} y={-62} width={116} height={124} rx={8} fill="#f97316" opacity={burn * 0.55} /> : null}
  </g>
);

/* --- Cutaway engine geometry (axis y = 620) --- */
const AX = 620;
function chanHalf(x: number): number {
  if (x >= 700) return 120 + Math.min(1, (x - 700) / 360) * 220;
  if (x >= 260) return 120;
  return 120 + Math.min(1, (260 - x) / 80) * 30;
}
function funnelPath(u: number, seed: number): { x: number; y: number } {
  const x = 1140 - u * 870;
  const h = Math.max(18, chanHalf(Math.min(1060, x)) - 28);
  return { x, y: AX + h * tri(seed + x / 210) };
}
const mirrorPts = (pts: string) =>
  pts
    .split(" ")
    .map((p) => {
      const [px, py] = p.split(",").map(Number);
      return `${px},${2 * AX - py}`;
    })
    .join(" ");

const TOP_WALL = "1060,280 700,500 260,500 180,470 180,430 260,460 700,460 1060,240";
const INNER = "1060,280 700,500 260,500 180,470 180,770 260,740 700,740 1060,960";
const OUTER = "1060,240 700,460 260,460 180,430 180,810 260,780 700,780 1060,1000";
const COIL_XS = [400, 455, 510, 565, 620];

/** Large 3D cutaway of the air-breathing engine: funnel → ionization chamber → grids → exhaust. */
const CutawayEngine: React.FC<{
  coil?: number;
  plasma?: number;
  grid?: number;
  cover?: number;
  t: number;
  children?: React.ReactNode;
}> = ({ coil = 0, plasma = 0, grid = 0, cover = 0, t, children }) => (
  <g>
    <polygon points={INNER} fill="url(#e11ChannelInner)" />
    {[1010, 880, 760, 640, 520, 400, 300].map((x) => (
      <ellipse key={x} cx={x} cy={AX} rx={16 + chanHalf(x) * 0.08} ry={chanHalf(x)} fill="none" stroke="#38bdf8" strokeOpacity={0.13} strokeWidth={2} />
    ))}
    {COIL_XS.map((x) => (
      <line key={x} x1={x} y1={500} x2={x} y2={740} stroke={coil > 0.1 ? "#fdba74" : "#9a3412"} strokeWidth={4} opacity={0.15 + 0.3 * coil} />
    ))}
    {plasma > 0.01 ? (
      <ellipse cx={480} cy={AX} rx={230} ry={118} fill="url(#e11PlasmaHalo)" opacity={plasma * (0.86 + 0.14 * Math.sin(t * 21))} />
    ) : null}
    {children}
    {/* Accelerator grids */}
    {[
      { x: 300, col: C.crimson, sign: "+" },
      { x: 250, col: C.sky, sign: "−" },
    ].map((g) => (
      <g key={g.x}>
        {grid > 0.01 ? <rect x={g.x - 22} y={500} width={44} height={240} fill={g.col} opacity={0.18 * grid} filter="url(#e11Blur)" /> : null}
        <rect x={g.x - 6} y={500} width={12} height={240} fill="#475569" stroke={grid > 0.1 ? g.col : "#94a3b8"} strokeWidth={2.5} />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={g.x - 6} y={510 + i * 29} width={12} height={13} fill="#020617" />
        ))}
      </g>
    ))}
    {/* Cut walls */}
    {[TOP_WALL, mirrorPts(TOP_WALL)].map((pts, i) => (
      <g key={i}>
        <polygon points={pts} fill="url(#e11WallCut)" stroke="#cbd5e1" strokeWidth={2.5} />
        <polygon points={pts} fill="url(#e11Hatch)" />
      </g>
    ))}
    <polyline points="1060,240 700,460 260,460 180,430" fill="none" stroke={C.orange} strokeWidth={4} opacity={0.85} />
    <polyline points="1060,1000 700,780 260,780 180,810" fill="none" stroke={C.orange} strokeWidth={4} opacity={0.85} />
    {/* Copper ionizer coil bands */}
    {COIL_XS.map((x) => (
      <g key={x}>
        {coil > 0.05 ? (
          <g opacity={coil}>
            <ellipse cx={x} cy={480} rx={22} ry={38} fill="url(#e11AmberHalo)" />
            <ellipse cx={x} cy={760} rx={22} ry={38} fill="url(#e11AmberHalo)" />
          </g>
        ) : null}
        <rect x={x - 8} y={452} width={16} height={56} rx={4} fill="url(#e11Copper)" stroke="#431407" strokeWidth={1.5} />
        <rect x={x - 8} y={732} width={16} height={56} rx={4} fill="url(#e11Copper)" stroke="#431407" strokeWidth={1.5} />
      </g>
    ))}
    {/* Grid polarity badges on wall */}
    {[
      { x: 300, col: C.crimson, sign: "+" },
      { x: 250, col: C.sky, sign: "−" },
    ].map((g) => (
      <g key={g.x} opacity={0.35 + 0.65 * grid}>
        <circle cx={g.x} cy={410} r={20} fill="#0b1224" stroke={g.col} strokeWidth={3} />
        <text x={g.x} y={419} textAnchor="middle" fontSize={28} fontWeight={900} fill={g.col} fontFamily={SVG_FONT}>
          {g.sign}
        </text>
      </g>
    ))}
    <ellipse cx={1060} cy={AX} rx={44} ry={340} fill="none" stroke="#e2e8f0" strokeWidth={8} opacity={0.85} />
    {/* Exterior shell cover that peels away */}
    {cover > 0.01 ? (
      <g transform={`translate(0, ${-(1 - cover) * 560})`} opacity={cover}>
        <polygon points={OUTER} fill="url(#e11MetalV)" stroke="#94a3b8" strokeWidth={3} filter="url(#e11Shadow)" />
        <polygon points="560,540 700,540 700,700 560,700" fill="url(#e11Gold)" opacity={0.9} />
        {[420, 840].map((x) => (
          <line key={x} x1={x} y1={460} x2={x} y2={780} stroke="#334155" strokeWidth={4} opacity={0.6} />
        ))}
        <ellipse cx={1060} cy={AX} rx={44} ry={340} fill="url(#e11FunnelInner)" stroke="#e2e8f0" strokeWidth={8} />
      </g>
    ) : null}
  </g>
);

/* --- Lab bell jar (false mental picture: a perfect vacuum) --- */
const JAR_MOLS = Array.from({ length: 28 }, (_, i) => ({
  x: 155 + hash(i + 11) * 230,
  y: 570 + hash(i + 51) * 290,
  k: (hash(i + 91) > 0.32 ? "N2" : "O") as "N2" | "O",
  th: 0.04 + hash(i + 131) * 0.9,
}));
const JAR_STRAGGLERS = [
  { x: 210, y: 640, k: "N2" as const },
  { x: 330, y: 720, k: "O" as const },
  { x: 250, y: 820, k: "N2" as const },
  { x: 300, y: 590, k: "O" as const },
];

const LabPanel: React.FC<{ t: number; evac: number; reveal?: number }> = ({ t, evac, reveal = 0 }) => {
  const needleDeg = lerp(68, -68, evac);
  const nr = (needleDeg * Math.PI) / 180;
  const pumpStroke = evac < 1 ? Math.sin(t * 16) * 16 : 0;
  return (
    <g clipPath="url(#e11LabClip)">
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e11LabWall)" />
      <ellipse cx={270} cy={240} rx={300} ry={260} fill="url(#e11AmberHalo)" opacity={0.18} />
      {/* Wooden desk */}
      <rect x={0} y={900} width={1080} height={1020} fill="url(#e11Wood)" />
      {[950, 1010, 1085, 1170, 1290, 1420].map((gy, i) => (
        <path
          key={gy}
          d={`M -10 ${gy} Q 180 ${gy + (i % 2 ? 10 : -8)} 360 ${gy + 4} T 700 ${gy}`}
          fill="none"
          stroke="#2b170a"
          strokeWidth={i % 2 ? 2 : 3}
          opacity={0.5}
        />
      ))}
      <line x1={0} y1={900} x2={700} y2={900} stroke="#c08552" strokeWidth={3} opacity={0.6} />
      <ellipse cx={270} cy={930} rx={210} ry={26} fill="#000000" opacity={0.45} />
      {/* Hose + pump + gauge */}
      <path d="M 300 918 Q 320 990 380 1000" fill="none" stroke="#1f2937" strokeWidth={14} strokeLinecap="round" />
      <rect x={350} y={980} width={130} height={86} rx={12} fill="url(#e11MetalV)" stroke="#334155" strokeWidth={3} filter="url(#e11Shadow)" />
      <rect x={404} y={940 + pumpStroke} width={22} height={50} rx={4} fill="url(#e11MetalH)" />
      <rect x={390} y={930 + pumpStroke} width={50} height={12} rx={4} fill="#475569" />
      <line x1={225} y1={1040} x2={350} y2={1030} stroke="#475569" strokeWidth={10} />
      <circle cx={160} cy={1040} r={66} fill="#f1f5f9" stroke="url(#e11MetalH)" strokeWidth={10} filter="url(#e11Shadow)" />
      {[-68, -34, 0, 34, 68].map((d) => {
        const a = (d * Math.PI) / 180;
        return (
          <line
            key={d}
            x1={160 + Math.sin(a) * 44}
            y1={1040 - Math.cos(a) * 44}
            x2={160 + Math.sin(a) * 54}
            y2={1040 - Math.cos(a) * 54}
            stroke={d === -68 ? C.crimson : "#334155"}
            strokeWidth={4}
          />
        );
      })}
      <line x1={160} y1={1040} x2={160 + Math.sin(nr) * 48} y2={1040 - Math.cos(nr) * 48} stroke={C.crimson} strokeWidth={5} strokeLinecap="round" />
      <circle cx={160} cy={1040} r={7} fill="#1f2937" />
      {/* Base plate */}
      <ellipse cx={270} cy={905} rx={190} ry={24} fill="url(#e11MetalH)" stroke="#334155" strokeWidth={3} />
      {/* Molecules being pumped out */}
      {JAR_MOLS.map((m, i) => {
        const k = clamp01((evac - m.th) * 5);
        if (k >= 1) return null;
        const mx = lerp(m.x + Math.sin(t * 6 + i) * 6, 300, k);
        const my = lerp(m.y + Math.cos(t * 5 + i * 2) * 6, 895, k);
        return <Molecule key={i} x={mx} y={my} kind={m.k} s={0.9} op={1 - k} />;
      })}
      {reveal > 0.01
        ? JAR_STRAGGLERS.map((m, i) => (
            <Molecule
              key={i}
              x={m.x + Math.sin(t * 1.8 + i * 2) * 18}
              y={m.y + Math.cos(t * 1.5 + i) * 14}
              kind={m.k}
              cyan={reveal}
              op={reveal}
            />
          ))
        : null}
      {/* Glass bell dome */}
      <path
        d="M 120 900 L 120 600 Q 120 430 270 430 Q 420 430 420 600 L 420 900 Z"
        fill="url(#e11Glass)"
        stroke="#e2e8f0"
        strokeOpacity={0.55}
        strokeWidth={3}
      />
      <path d="M 148 860 L 148 610 Q 150 486 230 458" fill="none" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" opacity={0.35} />
      <rect x={250} y={404} width={40} height={30} rx={8} fill="url(#e11MetalH)" stroke="#334155" strokeWidth={2} />
      {/* Seam glow */}
      <line x1={600} y1={0} x2={480} y2={1920} stroke="#7dd3fc" strokeWidth={4} opacity={0.6} />
    </g>
  );
};

/** Streams molecules toward an intake mouth along a rotated axis. */
function streamPoint(mx: number, my: number, angDeg: number, u: number, lane: number, reach = 420) {
  const a = (angDeg * Math.PI) / 180;
  const d = (1 - u) * reach;
  const off = lane * (30 + (1 - u) * 90);
  return {
    x: mx + Math.cos(a) * d - Math.sin(a) * off,
    y: my + Math.sin(a) * d + Math.cos(a) * off,
  };
}

/** Starburst impact flash. */
const ImpactFlash: React.FC<{ x: number; y: number; k: number; color?: string }> = ({ x, y, k, color = C.orange }) => (
  <g opacity={clamp01(1 - k)}>
    <circle cx={x} cy={y} r={10 + 30 * k} fill="url(#e11AmberHalo)" />
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      return (
        <line
          key={i}
          x1={x + Math.cos(a) * (8 + 14 * k)}
          y1={y + Math.sin(a) * (8 + 14 * k)}
          x2={x + Math.cos(a) * (18 + 34 * k)}
          y2={y + Math.sin(a) * (18 + 34 * k)}
          stroke={i % 2 ? C.gold : color}
          strokeWidth={4}
          strokeLinecap="round"
        />
      );
    })}
  </g>
);

/** 3D glass sample cube (front face, top + side bevels, specular streak). */
const GlassCube: React.FC<{ cx: number; cy: number; glow: string; children?: React.ReactNode; pulse?: number }> = ({
  cx,
  cy,
  glow,
  children,
  pulse = 0,
}) => {
  const h = 150;
  const d = 50;
  return (
    <g>
      <ellipse cx={cx + 20} cy={cy + h + 30} rx={190} ry={22} fill="#000000" opacity={0.35} />
      <polygon
        points={`${cx - h + d},${cy - h - d} ${cx + h + d},${cy - h - d} ${cx + h + d},${cy + h - d} ${cx + h},${cy + h} ${cx - h},${cy + h} ${cx - h},${cy - h}`}
        fill="rgba(186,230,253,0.06)"
      />
      {children}
      <rect x={cx - h} y={cy - h} width={2 * h} height={2 * h} fill="rgba(186,230,253,0.07)" stroke={glow} strokeOpacity={0.7 + 0.3 * pulse} strokeWidth={3 + 4 * pulse} />
      <polygon points={`${cx - h},${cy - h} ${cx - h + d},${cy - h - d} ${cx + h + d},${cy - h - d} ${cx + h},${cy - h}`} fill="rgba(255,255,255,0.1)" stroke={glow} strokeOpacity={0.6} strokeWidth={2.5} />
      <polygon points={`${cx + h},${cy - h} ${cx + h + d},${cy - h - d} ${cx + h + d},${cy + h - d} ${cx + h},${cy + h}`} fill="rgba(255,255,255,0.05)" stroke={glow} strokeOpacity={0.6} strokeWidth={2.5} />
      <line x1={cx - h + 14} y1={cy - h + 18} x2={cx - h + 14} y2={cy + h - 30} stroke="#ffffff" strokeWidth={6} opacity={0.3} strokeLinecap="round" />
    </g>
  );
};

/** Thick physical force arrow. dir = 1 points right, -1 points left. */
const ForceArrow: React.FC<{ x: number; y: number; len: number; dir: 1 | -1; color: string; w?: number }> = ({ x, y, len, dir, color, w = 26 }) => {
  const head = 40;
  const tip = x + dir * len;
  const base = tip - dir * head;
  return (
    <g filter="url(#e11Glow)">
      <rect x={Math.min(x, base)} y={y - w / 2} width={Math.abs(base - x)} height={w} rx={6} fill={color} opacity={0.9} />
      <polygon points={`${tip},${y} ${base},${y - w * 1.15} ${base},${y + w * 1.15}`} fill={color} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number, globalTime: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: You picture space as a perfect vacuum. Then this satellite takes a breath.
    case 0: {
      const tThen = at(line, "then", 2.71);
      const tSat = at(line, "satellite", 3.39);
      const tBreath = at(line, "breath", 4.74);
      const evac = easeOut(ramp(sceneTime, 0, 1.3));
      const glint = ramp(sceneTime, tThen - 0.1, 0.35) * (1 - ramp(sceneTime, tThen + 0.5, 0.4));
      const inhale = ramp(sceneTime, tBreath - 0.4, 0.4);
      const bob = Math.sin(globalTime * 1.6) * 8;
      const mouth = { x: 1025, y: 565 + bob };
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 40} air={inhale * 0.5} />
          <LabPanel t={globalTime} evac={evac} />
          <Satellite x={820} y={640 + bob} s={0.56} rot={-20} inhale={inhale * (0.75 + 0.25 * Math.sin(globalTime * 8))} t={globalTime} />
          {glint > 0.01 ? (
            <g opacity={glint} transform={`translate(${mouth.x - 20}, ${mouth.y - 80})`}>
              <polygon points="0,-46 7,-7 46,0 7,7 0,46 -7,7 -46,0 -7,-7" fill="#ffffff" filter="url(#e11Glow)" />
            </g>
          ) : null}
          {inhale > 0.01
            ? Array.from({ length: 12 }).map((_, i) => {
                const u = (globalTime * 0.9 + i / 12) % 1;
                const p = streamPoint(mouth.x, mouth.y, -20, u, (hash(i + 5) - 0.5) * 2, 380);
                return <Molecule key={i} x={p.x} y={p.y} kind={i % 3 === 0 ? "O" : "N2"} s={0.8} op={inhale * clamp01(u * 4) * clamp01((1 - u) * 6)} cyan={0.6} />;
              })
            : null}
          <HudPill
            cx={270}
            cy={330}
            label={evac >= 0.98 ? "PERFECT VACUUM" : "PUMPING OUT AIR"}
            accent={evac >= 0.98 ? C.cream : C.amber}
            pinTo={{ x: 270, y: 436 }}
          />
          <HudPill
            cx={830}
            cy={400}
            label={sceneTime >= tBreath - 0.4 ? "INHALING AIR" : sceneTime >= tSat - 0.2 ? "SATELLITE" : "LOW ORBIT"}
            accent={C.cyan}
            pinTo={{ x: mouth.x - 10, y: mouth.y - 60 }}
          />
        </g>
      );
    }

    // 1: Park it next to a jet engine, and its funnel-shaped mouth looks almost identical.
    case 1: {
      const tJet = at(line, "jet", 1.24);
      const tFunnel = at(line, "funnel", 2.56);
      const tIdent = at(line, "identical", 5.03);
      const park = pop(fps, sceneTime, 0, 15, 110);
      const satX = interpolate(park, [0, 1], [1250, 500]);
      const jetGlow = ramp(sceneTime, tJet - 0.2, 0.4);
      const trace = ramp(sceneTime, tFunnel - 0.15, 0.9);
      const match = pop(fps, sceneTime, tIdent - 0.25, 12, 200);
      const dash = -globalTime * 60;
      return (
        <g>
          <HangarBg />
          {/* Jet engine hanging from its pylon */}
          <JetEngine x={520} y={430} spin={globalTime * (200 + 500 * jetGlow)} glow={jetGlow} />
          {/* Satellite on a cradle stand */}
          <g>
            <rect x={satX - 70} y={950} width={20} height={150} fill="#374151" />
            <rect x={satX + 40} y={950} width={20} height={150} fill="#374151" />
            <rect x={satX - 110} y={1090} width={210} height={14} rx={5} fill="#1f2937" />
          </g>
          <ellipse cx={satX} cy={1108} rx={260} ry={18} fill="#000000" opacity={0.4} />
          <Satellite x={satX} y={830} s={0.92} t={globalTime} />
          {/* Matching funnel profile traces */}
          {trace > 0.01 ? (
            <g opacity={trace}>
              <polygon
                points="860,278 710,330 710,530 860,582"
                fill={C.cyan}
                fillOpacity={0.12}
                stroke={C.cyan}
                strokeWidth={4}
                strokeDasharray="14 10"
                strokeDashoffset={dash}
              />
              <polygon
                points={`${satX + 359},${830 - 144} ${satX + 156},${830 - 68} ${satX + 156},${830 + 68} ${satX + 359},${830 + 144}`}
                fill={C.cyan}
                fillOpacity={0.12}
                stroke={C.cyan}
                strokeWidth={4}
                strokeDasharray="14 10"
                strokeDashoffset={dash}
              />
            </g>
          ) : null}
          {match > 0.01 ? (
            <g transform={`translate(965, 634) scale(${0.6 + 0.4 * clamp01(match)})`} opacity={clamp01(match)}>
              <line x1={0} y1={-44} x2={-80} y2={-60} stroke={C.gold} strokeWidth={3} strokeDasharray="5 5" />
              <line x1={0} y1={44} x2={-80} y2={60} stroke={C.gold} strokeWidth={3} strokeDasharray="5 5" />
              <circle r={42} fill="rgba(7,13,28,0.9)" stroke={C.gold} strokeWidth={4} filter="url(#e11Glow)" />
              <text y={18} textAnchor="middle" fontSize={56} fontWeight={900} fill={C.gold} fontFamily={SVG_FONT}>
                ≈
              </text>
            </g>
          ) : null}
          <HudPill cx={860} cy={190} label="JET INTAKE" accent={C.amber} pinTo={{ x: 860, y: 280 }} scale={0.95 + 0.06 * jetGlow} />
          <HudPill cx={800} cy={1060} label="SATELLITE INTAKE" accent={C.cyan} pinTo={{ x: Math.min(1060, satX + 340), y: 970 }} opacity={clamp01(park * 1.5)} />
        </g>
      );
    }

    // 2: Now zoom inside: stray nitrogen and oxygen molecules come rattling down that funnel.
    case 2: {
      const tInside = at(line, "inside", 0.7);
      const tNit = at(line, "nitrogen", 1.79);
      const tOx = at(line, "oxygen", 2.88);
      const tRattle = at(line, "rattling", 4.77);
      const zoom = easeOut(ramp(sceneTime, 0, 0.8));
      const sc = lerp(0.6, 1, zoom);
      const cover = 1 - easeOut(ramp(sceneTime, tInside - 0.15, 0.6));
      const rattle = 1 + 1.5 * ramp(sceneTime, tRattle - 0.2, 0.4);
      const N = 16;
      const mols = Array.from({ length: N }).map((_, i) => {
        const u = (globalTime * 0.14 + i / N) % 1;
        const p = funnelPath(u, hash(i + 7));
        const kind: "N2" | "O" = i % 3 === 0 ? "O" : "N2";
        return {
          x: p.x + Math.sin(globalTime * 31 + i) * 3 * rattle,
          y: p.y + Math.cos(globalTime * 27 + i * 3) * 3 * rattle,
          kind,
          op: clamp01((p.x - 300) / 70),
        };
      });
      const nearest = (k: "N2" | "O") =>
        mols
          .filter((m) => m.kind === k && m.x < 1000 && m.x > 640)
          .sort((a, b) => Math.abs(a.x - 820) - Math.abs(b.x - 820))[0] || { x: 820, y: AX };
      const nP = pop(fps, sceneTime, tNit - 0.2);
      const oP = pop(fps, sceneTime, tOx - 0.2);
      const nTarget = nearest("N2");
      const oTarget = nearest("O");
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 30} air={0.3} />
          <g transform={`translate(540, ${AX}) scale(${sc}) translate(-540, ${-AX})`}>
            <CutawayEngine cover={cover} t={globalTime}>
              {mols.map((m, i) => (
                <Molecule
                  key={i}
                  x={m.x}
                  y={m.y}
                  kind={m.kind}
                  op={m.op}
                  s={m.kind === "N2" ? 1 + 0.25 * nP * (1 - ramp(sceneTime, tNit + 0.6, 0.5)) : 1 + 0.25 * oP * (1 - ramp(sceneTime, tOx + 0.6, 0.5))}
                />
              ))}
            </CutawayEngine>
          </g>
          {sceneTime < tNit - 0.2 ? (
            <HudPill cx={760} cy={180} label="STRAY AIR" accent={C.cream} pinTo={{ x: 1030, y: 300 }} opacity={clamp01(1 - cover)} />
          ) : (
            <HudPill cx={760} cy={180} label="N₂ NITROGEN" accent="#93c5fd" pinTo={nTarget} scale={0.94 + 0.06 * clamp01(nP)} />
          )}
          {oP > 0.01 ? (
            <HudPill cx={760} cy={1080} label="O OXYGEN" accent="#fca5a5" pinTo={oTarget} scale={0.94 + 0.06 * clamp01(oP)} />
          ) : null}
        </g>
      );
    }

    // 3: An electric charge rips electrons off them, turning the trapped air into glowing plasma.
    case 3: {
      const tElectric = at(line, "electric", 0.17);
      const tRips = at(line, "rips", 1.38);
      const tTurning = at(line, "turning", 3.1);
      const tGlowing = at(line, "glowing", 5.18);
      const coil = ramp(sceneTime, tElectric - 0.1, 0.5);
      const plasma = 0.35 * ramp(sceneTime, tTurning - 0.3, 1.6) + 0.65 * ramp(sceneTime, tGlowing - 0.3, 0.6);
      const arcSeed = Math.floor(globalTime * 12);
      const chamber = Array.from({ length: 11 }).map((_, i) => {
        const hx = 360 + hash(i + 300) * 300;
        const hy = AX + (hash(i + 340) - 0.5) * 190;
        const jig = 6 + 10 * plasma;
        return {
          x: hx + Math.sin(globalTime * 7 + i * 1.7) * jig,
          y: hy + Math.cos(globalTime * 6 + i * 2.3) * jig,
          kind: (i % 3 === 0 ? "O" : "N2") as "N2" | "O",
          tRip: tRips + i * 0.11,
        };
      });
      const elec0 = (() => {
        const m = chamber[0];
        const e = Math.max(0, ((sceneTime - m.tRip) * 1.4) % 1);
        const a = hash(400) * Math.PI * 2;
        return { x: m.x + Math.cos(a) * (14 + e * 110), y: m.y + Math.sin(a) * (14 + e * 110) };
      })();
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 30} air={0.3} />
          <CutawayEngine coil={coil} plasma={plasma} t={globalTime}>
            {Array.from({ length: 8 }).map((_, i) => {
              const u = (globalTime * 0.14 + i / 8) % 1;
              const p = funnelPath(u * 0.5, hash(i + 70));
              return <Molecule key={`in${i}`} x={p.x} y={p.y} kind={i % 3 === 0 ? "O" : "N2"} op={clamp01((p.x - 700) / 60)} />;
            })}
            {coil > 0.3
              ? [0, 1, 2].map((k) => {
                  const sd = arcSeed + k * 17;
                  const x0 = 390 + hash(sd) * 250;
                  const pts = Array.from({ length: 7 })
                    .map((_, j) => `${x0 + (hash(sd + j * 3) - 0.5) * 46},${505 + j * 38}`)
                    .join(" ");
                  return (
                    <polyline
                      key={k}
                      points={pts}
                      fill="none"
                      stroke="#f5d0fe"
                      strokeWidth={3.5}
                      opacity={coil * (0.45 + 0.55 * hash(sd + 99))}
                      filter="url(#e11Glow)"
                    />
                  );
                })
              : null}
            {chamber.map((m, i) => {
              const ion = ramp(sceneTime, m.tRip, 0.25);
              const e = sceneTime > m.tRip ? ((sceneTime - m.tRip) * 1.4) % 1 : -1;
              const a = hash(400 + i) * Math.PI * 2;
              return (
                <g key={i}>
                  <Molecule x={m.x} y={m.y} kind={m.kind} ion={ion} />
                  {e >= 0 ? (
                    <circle
                      cx={m.x + Math.cos(a) * (14 + e * 110)}
                      cy={m.y + Math.sin(a) * (14 + e * 110)}
                      r={6}
                      fill={C.gold}
                      opacity={1 - e}
                      filter="url(#e11Glow)"
                    />
                  ) : null}
                </g>
              );
            })}
          </CutawayEngine>
          {sceneTime < tRips - 0.1 ? (
            <HudPill cx={540} cy={320} label="CHARGE ON" accent={C.amber} pinTo={{ x: 510, y: 452 }} scale={0.94 + 0.06 * coil} />
          ) : (
            <HudPill cx={540} cy={320} label="e⁻ RIPPED OFF" accent={C.gold} pinTo={elec0} />
          )}
          {plasma > 0.3 ? (
            <HudPill cx={480} cy={930} label="GLOWING PLASMA" accent={C.magenta} pinTo={{ x: 480, y: 700 }} opacity={clamp01((plasma - 0.3) * 3)} />
          ) : null}
        </g>
      );
    }

    // 4: Then an electric field flings those charged atoms out the back.
    case 4: {
      const tElectric = at(line, "electric", 0.51);
      const tField = at(line, "field", 1.2);
      const tFlings = at(line, "flings", 1.63);
      const tOut = at(line, "out", 3.59);
      const grid = ramp(sceneTime, tElectric, Math.max(0.3, tField - tElectric));
      const fling = ramp(sceneTime, tFlings - 0.1, 0.25);
      const ions = Array.from({ length: 16 }).map((_, i) => {
        const hx = 340 + hash(i + 500) * 330;
        const hy = AX + (hash(i + 540) - 0.5) * 190;
        const tl = tFlings + i * 0.08;
        if (sceneTime < tl) {
          return { x: hx + Math.sin(globalTime * 7 + i) * 12, y: hy + Math.cos(globalTime * 6 + i) * 12, streak: 0, op: 1 };
        }
        const cyc = 1.3;
        const dt = sceneTime - tl;
        const k = Math.floor(dt / cyc);
        const loc = dt - k * cyc;
        const sx = k === 0 ? hx : 690 - hash(i + k * 13) * 80;
        const sy = k === 0 ? hy : AX + (hash(i + k * 29) - 0.5) * 190;
        const dtA = (sx - 300) / 380;
        const inCh = loc < dtA;
        const x = inCh ? sx - 380 * loc : 300 - 1900 * (loc - dtA);
        const y = inCh ? sy : AX + (sy - AX) * 0.55;
        return { x, y, streak: inCh ? 0 : 1, op: clamp01((x + 40) / 120) };
      });
      const exitP = pop(fps, sceneTime, tOut - 0.25);
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 30} air={0.3} />
          {fling > 0.01 ? <ellipse cx={90} cy={AX} rx={200} ry={170} fill="url(#e11CyanHalo)" opacity={fling * 0.7} /> : null}
          <CutawayEngine coil={0.6} plasma={0.75} grid={grid} t={globalTime}>
            {grid > 0.05
              ? [560, 620, 680].map((yy) => (
                  <path
                    key={yy}
                    d={`M 292 ${yy} L 262 ${yy} M 272 ${yy - 8} L 262 ${yy} L 272 ${yy + 8}`}
                    stroke={C.gold}
                    strokeWidth={3}
                    fill="none"
                    opacity={grid}
                  />
                ))
              : null}
            {ions.map((p, i) => (
              <g key={i} opacity={p.op}>
                {p.streak ? <line x1={p.x} y1={p.y} x2={p.x + 90} y2={p.y} stroke={C.cyan} strokeWidth={6} strokeLinecap="round" opacity={0.6} /> : null}
                <Molecule x={p.x} y={p.y} kind={i % 3 === 0 ? "O" : "N2"} ion={1} s={p.streak ? 0.8 : 1} />
              </g>
            ))}
          </CutawayEngine>
          <HudPill cx={300} cy={300} label="ELECTRIC FIELD" accent={C.gold} pinTo={{ x: 275, y: 390 }} scale={0.94 + 0.06 * grid} opacity={0.4 + 0.6 * grid} />
          {fling > 0.01 ? (
            <HudPill cx={260} cy={960} label="OUT THE BACK" accent={C.cyan} pinTo={{ x: 110, y: 700 }} scale={0.94 + 0.06 * clamp01(exitP)} opacity={fling} />
          ) : null}
        </g>
      );
    }

    // 5: Push. A tiny shove, with no fuel tank.
    case 5: {
      const tTiny = at(line, "tiny", 0.7);
      const tNo = at(line, "no", 2.21);
      const tFuel = at(line, "fuel", 2.44);
      const push = pop(fps, sceneTime, 0, 9, 140);
      const satX = 520 + 30 * push;
      const tinyP = pop(fps, sceneTime, tTiny - 0.15);
      const xray = ramp(sceneTime, tNo - 0.3, 0.35);
      const noTank = ramp(sceneTime, tFuel - 0.1, 0.35);
      const flash = 1 - ramp(sceneTime, 0.05, 0.5);
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 60} air={0.25} />
          {flash > 0.01 ? <ellipse cx={satX - 370} cy={600} rx={220} ry={220} fill="url(#e11CyanHalo)" opacity={flash} /> : null}
          <Satellite x={satX} y={600} plume={0.5 + 0.5 * clamp01(push)} xray={xray} noTank={noTank} xrayGlow={0.7} t={globalTime} inhale={0.4} />
          {tinyP > 0.01 ? (
            <g opacity={clamp01(tinyP)}>
              <ForceArrow x={satX + 440} y={600} len={46 * clamp01(tinyP)} dir={1} color={C.cyan} w={10} />
            </g>
          ) : null}
          <HudPill cx={830} cy={330} label="TINY SHOVE" accent={C.cyan} pinTo={{ x: satX + 466, y: 590 }} opacity={clamp01(tinyP)} />
          <HudPill cx={420} cy={890} label="FUEL TANK: NONE" accent={C.crimson} pinTo={{ x: satX - 30, y: 640 }} opacity={noTank} scale={0.94 + 0.06 * noTank} />
        </g>
      );
    }

    // 6: Except there is one massive problem.
    case 6: {
      const tMassive = at(line, "massive", 1.61);
      const alarm = ramp(sceneTime, tMassive - 0.35, 0.4);
      const shake = alarm * Math.sin(globalTime * 55) * 6;
      const sink = easeOut(ramp(sceneTime, tMassive, 1.3)) * 50;
      const satX = 540 + shake;
      const satY = 600 + sink;
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 60} air={0.25 + 0.4 * alarm} redAlert={alarm * 0.45} />
          <Satellite x={satX} y={satY} rot={sink * 0.1} plume={0.7} heat={alarm * 0.85} t={globalTime} />
          {Array.from({ length: 9 }).map((_, i) => {
            const u = (globalTime * 1.3 + i / 9) % 1;
            const ly = satY - 140 + (i / 8) * 280;
            const hitX = satX + 400;
            const x = lerp(1140, hitX, Math.min(1, u / 0.8));
            const k = clamp01((u - 0.8) / 0.2);
            return (
              <g key={i}>
                {u < 0.8 ? <Molecule x={x} y={ly} kind={i % 3 === 0 ? "O" : "N2"} red={alarm} s={0.9} /> : null}
                {u >= 0.8 && alarm > 0.1 ? <ImpactFlash x={hitX} y={ly} k={k} color={C.crimson} /> : null}
              </g>
            );
          })}
          {alarm > 0.01
            ? [-90, 0, 90].map((dy) => (
                <g key={dy} opacity={alarm}>
                  <ForceArrow x={satX + 520} y={satY + dy} len={90 + 10 * Math.sin(globalTime * 20 + dy)} dir={-1} color={C.crimson} w={16} />
                </g>
              ))
            : null}
          <HudPill
            cx={800}
            cy={300}
            label={alarm > 0.3 ? "DRAG" : "CRUISING"}
            accent={alarm > 0.3 ? C.crimson : C.cyan}
            pinTo={{ x: satX + 420, y: satY - 140 }}
            scale={0.94 + 0.08 * alarm}
          />
          <HudPill
            cx={330}
            cy={930}
            label={`ALT ${(200 - sink * 0.06).toFixed(1)} KM`}
            accent={alarm > 0.3 ? C.crimson : C.cream}
            pinTo={{ x: satX - 150, y: satY + 200 }}
          />
        </g>
      );
    }

    // 7: At 200 km, the air is roughly 5 billion times thinner than at sea level.
    case 7: {
      const t200 = at(line, "200", 0.17);
      const tBillion = at(line, "billion", 3.23);
      const tSea = at(line, "sea", 5.64);
      const p200 = pop(fps, sceneTime, t200 - 0.1);
      const pB = pop(fps, sceneTime, tBillion - 0.25, 12, 180);
      const countU = ramp(sceneTime, tBillion - 0.25, 0.9);
      const count = countU >= 1 ? 5_000_000_000 : Math.round(Math.pow(10, Math.log10(5e9) * easeOut(countU)));
      const seaPulse = ramp(sceneTime, tSea - 0.2, 0.3) * (1 - ramp(sceneTime, tSea + 0.4, 0.4));
      const Cube = GlassCube;
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 30} />
          {/* Sea-level sky panel (left) */}
          <g clipPath="url(#e11LabClip)">
            <rect x={0} y={0} width={1080} height={1000} fill="url(#e11Sky)" />
            <ellipse cx={130} cy={180} rx={160} ry={160} fill="url(#e11AmberHalo)" opacity={0.6} />
            <rect x={0} y={1000} width={1080} height={920} fill="url(#e11Ocean)" />
            {[1030, 1070, 1120, 1190].map((wy, i) => (
              <path
                key={wy}
                d={`M ${-40 + ((globalTime * 30 + i * 50) % 80)} ${wy} q 40 -10 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0`}
                fill="none"
                stroke="#e0f2fe"
                strokeWidth={2}
                opacity={0.35}
              />
            ))}
            <line x1={600} y1={0} x2={480} y2={1920} stroke="#7dd3fc" strokeWidth={4} opacity={0.6} />
          </g>
          <CaptionBand />
          {/* Dense sea-level cube */}
          <Cube cx={265} cy={640} glow="#e0f2fe" pulse={seaPulse}>
            {Array.from({ length: 130 }).map((_, i) => (
              <Molecule
                key={i}
                x={135 + hash(i + 1000) * 260 + Math.sin(globalTime * 18 + i) * 4}
                y={510 + hash(i + 1200) * 260 + Math.cos(globalTime * 16 + i * 2) * 4}
                kind={i % 4 === 0 ? "O" : "N2"}
                s={0.5}
              />
            ))}
          </Cube>
          {/* Nearly-empty 200 km cube */}
          <g transform={`translate(790, 640) scale(${0.85 + 0.15 * clamp01(p200)}) translate(-790, -640)`}>
            <Cube cx={790} cy={640} glow={C.cyan}>
              <Molecule x={790 + Math.sin(globalTime * 0.9) * 90} y={640 + Math.cos(globalTime * 0.7) * 70} kind="O" s={0.9} cyan={0.7} />
            </Cube>
          </g>
          <HudPill cx={265} cy={380} label="SEA LEVEL" accent="#e0f2fe" pinTo={{ x: 265, y: 442 }} scale={0.94 + 0.08 * seaPulse} />
          <HudPill cx={800} cy={380} label="200 KM UP" accent={C.cyan} pinTo={{ x: 800, y: 442 }} opacity={clamp01(p200 * 1.4)} />
          {pB > 0.01 ? (
            <HudPill cx={540} cy={1000} label={`1 : ${count.toLocaleString("en-US")}`} accent={C.gold} scale={0.8 + 0.35 * clamp01(pB)} />
          ) : null}
        </g>
      );
    }

    // 8: But you're slamming through it at nearly 8 km every second.
    case 8: {
      const tSlam = at(line, "slamming", 0.63);
      const t8 = at(line, "8km", 2.62);
      const speed = 7.8 * easeOut(ramp(sceneTime, 0, Math.max(0.6, t8)));
      const slam = ramp(sceneTime, tSlam - 0.2, 0.4);
      const vib = Math.sin(globalTime * 60) * 2.5 * slam;
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * (80 + 520 * slam)} />
          {Array.from({ length: 26 }).map((_, i) => {
            const u = (globalTime * (1.2 + 1.8 * slam) + hash(i + 3)) % 1;
            const x = 1200 - u * 1450;
            const y = 150 + hash(i + 8) * 900;
            const len = 60 + hash(i + 12) * 160 * (0.4 + slam);
            return <line key={i} x1={x} y1={y} x2={x + len} y2={y} stroke="#bae6fd" strokeWidth={3} strokeLinecap="round" opacity={0.25 + 0.4 * slam} />;
          })}
          {slam > 0.01 ? (
            <path
              d="M 1000 340 Q 935 600 1000 860"
              fill="none"
              stroke="#e0f2fe"
              strokeWidth={8}
              opacity={slam * (0.55 + 0.2 * Math.sin(globalTime * 30))}
              filter="url(#e11Glow)"
            />
          ) : null}
          <Satellite x={500 + vib} y={600 + vib * 0.6} s={0.95} plume={0.8} inhale={0.5} heat={0.2 * slam} t={globalTime} />
          <HudPill cx={790} cy={250} label={sceneTime >= t8 ? "≈ 8 KM EVERY SEC" : `${speed.toFixed(1)} KM/S`} accent={C.gold} pinTo={{ x: 880, y: 470 }} />
          <HudPill cx={300} cy={960} label="ALT 200 KM" accent={C.cream} pinTo={{ x: 300, y: 1070 }} />
        </g>
      );
    }

    // 9: Every molecule smacks your front face and bleeds off a little speed.
    case 9: {
      const tSmacks = at(line, "smacks", 1.15);
      const tFront = at(line, "front", 2.03);
      const tBleeds = at(line, "bleeds", 3.09);
      const smack = ramp(sceneTime, tSmacks - 0.2, 0.3);
      const bleed = ramp(sceneTime, tBleeds - 0.2, 0.3);
      const v = 7.8 - 0.0008 * Math.max(0, sceneTime - tSmacks) * 30;
      const faceP = pop(fps, sceneTime, tFront - 0.2);
      const rimX = 260 + 390 * 1.75;
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 500} />
          <Satellite x={260} y={620} s={1.75} plume={0.6} heat={0.45 * smack} t={globalTime} />
          {Array.from({ length: 14 }).map((_, i) => {
            const u = (globalTime * (0.9 + 0.6 * smack) + i / 14) % 1;
            const dy = (hash(i + 21) - 0.5) * 2 * 290;
            const rimHit = Math.abs(dy) > 190;
            const hitX = rimHit ? rimX : rimX + 20;
            const travel = Math.min(1, u / 0.75);
            const x = lerp(1160, hitX, travel);
            const k = clamp01((u - 0.75) / 0.25);
            if (u < 0.75) {
              return (
                <g key={i}>
                  <line x1={x} y1={620 + dy} x2={x + 70} y2={620 + dy} stroke="#e0f2fe" strokeWidth={3} opacity={0.35} />
                  <Molecule x={x} y={620 + dy} kind={i % 3 === 0 ? "O" : "N2"} s={1.2} red={smack * 0.5} />
                </g>
              );
            }
            return rimHit && smack > 0.1 ? (
              <ImpactFlash key={i} x={hitX} y={620 + dy} k={k} />
            ) : (
              <Molecule key={i} x={hitX - k * 120} y={620 + dy * (1 - 0.4 * k)} kind={i % 3 === 0 ? "O" : "N2"} s={1.2 * (1 - 0.5 * k)} op={1 - k} />
            );
          })}
          {bleed > 0.01 ? (
            <g opacity={bleed}>
              <ForceArrow x={640} y={1010} len={170} dir={-1} color={C.crimson} w={20} />
            </g>
          ) : null}
          <HudPill cx={800} cy={200} label="FRONT FACE" accent={C.orange} pinTo={{ x: rimX, y: 360 }} opacity={clamp01(faceP * 1.4)} scale={0.94 + 0.06 * clamp01(faceP)} />
          <HudPill
            cx={790}
            cy={1080}
            label={`${v.toFixed(3)} KM/S`}
            accent={bleed > 0.3 ? C.crimson : C.gold}
            pinTo={{ x: 640, y: 1010 }}
          />
        </g>
      );
    }

    // 10: A normal satellite down here sinks, then burns up within days or weeks.
    case 10: {
      const tSinks = at(line, "sinks", 2.35);
      const tBurns = at(line, "burns", 3.2);
      const tDays = at(line, "days", 4.42);
      const q =
        0.06 * ramp(sceneTime, 0, tSinks) +
        0.39 * easeOut(ramp(sceneTime, tSinks - 0.2, Math.max(0.4, tBurns - tSinks + 0.2))) +
        0.5 * ramp(sceneTime, tBurns, 2.2);
      const P0 = { x: 700, y: 360 };
      const P1 = { x: 880, y: 780 };
      const P2 = { x: 330, y: 1020 };
      const bx = (1 - q) * (1 - q) * P0.x + 2 * (1 - q) * q * P1.x + q * q * P2.x;
      const by = (1 - q) * (1 - q) * P0.y + 2 * (1 - q) * q * P1.y + q * q * P2.y;
      const vx = 2 * (1 - q) * (P1.x - P0.x) + 2 * q * (P2.x - P1.x);
      const vy = 2 * (1 - q) * (P1.y - P0.y) + 2 * q * (P2.y - P1.y);
      const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
      const burn = ramp(sceneTime, tBurns - 0.15, 0.5);
      const daysP = pop(fps, sceneTime, tDays - 0.25);
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 60} air={0.3} redAlert={burn * 0.25} />
          <path
            d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`}
            fill="none"
            stroke={burn > 0.2 ? C.orange : "#94a3b8"}
            strokeWidth={4}
            strokeDasharray="10 12"
            strokeDashoffset={-globalTime * 50}
            opacity={0.55}
          />
          {burn > 0.01 ? (
            <g transform={`translate(${bx}, ${by}) rotate(${ang})`} opacity={burn}>
              <polygon points={`0,-60 ${-340 * burn},-14 ${-340 * burn},14 0,60`} fill="url(#e11FireTrail)" />
              {Array.from({ length: 7 }).map((_, i) => {
                const u = (globalTime * 1.5 + i / 7) % 1;
                return (
                  <rect
                    key={i}
                    x={-60 - u * 280}
                    y={(hash(i + 60) - 0.5) * 90}
                    width={12}
                    height={8}
                    fill={C.gold}
                    opacity={1 - u}
                    transform={`rotate(${u * 300} ${-60 - u * 280} 0)`}
                  />
                );
              })}
            </g>
          ) : null}
          <ClassicSat x={bx} y={by} s={1.2 - 0.62 * q} rot={q * 70 + Math.sin(globalTime * 3) * 3 * (1 - burn)} burn={burn} />
          <HudPill
            cx={330}
            cy={200}
            label={burn > 0.3 ? "BURNING UP" : sceneTime >= tSinks - 0.2 ? "SINKING" : "NORMAL SATELLITE"}
            accent={burn > 0.3 ? C.orange : C.cream}
            pinTo={{ x: bx, y: by - 70 }}
          />
          {daysP > 0.01 ? (
            <HudPill cx={760} cy={1090} label="DAYS – WEEKS" accent={C.crimson} pinTo={{ x: bx + 40, y: by + 20 }} scale={0.9 + 0.1 * clamp01(daysP)} opacity={clamp01(daysP * 1.4)} />
          ) : null}
        </g>
      );
    }

    // 11: But here's the twist.
    case 11: {
      const tTwist = at(line, "twist", 1.32);
      const flip = easeOut(ramp(sceneTime, tTwist - 0.35, 0.4));
      const ring = ramp(sceneTime, tTwist - 0.35, 0.9);
      const mouth = { x: 540 + 390 * 0.95, y: 600 };
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 40} air={0.4} redAlert={(1 - flip) * 0.2} />
          {ring > 0.01 && ring < 1 ? (
            <circle cx={mouth.x} cy={mouth.y} r={40 + ring * 560} fill="none" stroke={C.cyan} strokeWidth={10} opacity={1 - ring} />
          ) : null}
          <Satellite x={540} y={600} s={0.95} rot={-6 * Math.sin(flip * Math.PI)} plume={0.2 + 0.6 * flip} inhale={flip} heat={(1 - flip) * 0.5} t={globalTime} />
          {Array.from({ length: 18 }).map((_, i) => {
            const u = (globalTime * 0.18 + i / 18) % 1;
            const lane = (hash(i + 33) - 0.5) * 2;
            const p = streamPoint(mouth.x, mouth.y, 0, u, lane, 520);
            const spin = flip * 180 * (lane > 0 ? 1 : -1);
            return (
              <g key={i} transform={`rotate(${spin} ${p.x} ${p.y})`}>
                <Molecule x={p.x} y={p.y} kind={i % 3 === 0 ? "O" : "N2"} red={1 - flip} cyan={flip} op={clamp01(u * 5) * clamp01((1 - u) * 8)} />
              </g>
            );
          })}
          <HudPill
            cx={780}
            cy={260}
            label={flip > 0.5 ? "DRAG → FUEL" : "DRAG"}
            accent={flip > 0.5 ? C.cyan : C.crimson}
            pinTo={{ x: mouth.x, y: mouth.y - 150 }}
            scale={0.94 + 0.1 * Math.sin(flip * Math.PI)}
          />
        </g>
      );
    }

    // 12: The same air dragging you down is the only fuel you need.
    case 12: {
      const tDragging = at(line, "dragging", 0.98);
      const tFuel = at(line, "fuel", 3.32);
      const drag = ramp(sceneTime, tDragging - 0.2, 0.4);
      const fuel = ramp(sceneTime, tFuel - 0.25, 0.4);
      const satX = 520;
      const s = 0.95;
      const mouthX = satX + 390 * s;
      const rearX = satX - 366 * s;
      const fuelP = pop(fps, sceneTime, tFuel - 0.25);
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 60} air={0.3} />
          <Satellite x={satX} y={AX} s={s} plume={0.25 + 0.75 * fuel} xray={1} xrayGlow={0.3 + 0.7 * fuel} inhale={0.6} heat={0.4 * drag} t={globalTime} />
          {Array.from({ length: 18 }).map((_, i) => {
            const hit = i % 3 === 0;
            const sg = hash(i + 44) > 0.5 ? 1 : -1;
            const dy = hit ? sg * (152 + hash(i + 77) * 36) : (hash(i + 88) - 0.5) * 2 * 120;
            const u = (globalTime * 0.42 + i / 18) % 1;
            const kind: "N2" | "O" = i % 4 === 0 ? "O" : "N2";
            if (hit) {
              const yy = Math.abs(dy) / s;
              const hitX = satX + s * (-50 - ((yy - 66) / 139) * 70);
              const k = clamp01((u - 0.7) / 0.3);
              const x = lerp(1160, hitX, Math.min(1, u / 0.7));
              return u < 0.7 ? (
                <Molecule key={i} x={x} y={AX + dy} kind={kind} red={drag} s={0.9} />
              ) : (
                <ImpactFlash key={i} x={hitX} y={AX + dy} k={k} color={C.crimson} />
              );
            }
            // Swallowed: outside → mouth → through body (x-ray) → out the nozzle
            let x: number;
            let y: number;
            let inside = false;
            if (u < 0.35) {
              x = lerp(1160, mouthX, u / 0.35);
              y = AX + dy;
            } else if (u < 0.85) {
              const w = (u - 0.35) / 0.5;
              x = lerp(mouthX, rearX, w);
              y = AX + dy * (1 - Math.min(1, w * 2.5)) * 0.35;
              inside = true;
            } else {
              const w = (u - 0.85) / 0.15;
              x = lerp(rearX, rearX - 360, w);
              y = AX + dy * 0.1;
            }
            return (
              <Molecule
                key={i}
                x={x}
                y={y}
                kind={kind}
                s={inside ? 0.7 : 0.9}
                ion={inside ? fuel : 0}
                cyan={u >= 0.85 ? fuel : 0}
                op={u >= 0.85 ? fuel * (1 - (u - 0.85) / 0.15) : 1}
              />
            );
          })}
          {drag > 0.01 ? (
            <g opacity={drag}>
              <ForceArrow x={1050} y={330} len={200} dir={-1} color={C.crimson} w={20} />
            </g>
          ) : null}
          <HudPill cx={760} cy={230} label="DRAGGING YOU DOWN" accent={C.crimson} pinTo={{ x: 940, y: 330 }} opacity={drag} />
          <HudPill
            cx={330}
            cy={930}
            label="FUEL: SAME AIR"
            accent={C.cyan}
            pinTo={{ x: satX - 180, y: AX + 40 }}
            opacity={fuel}
            scale={0.92 + 0.08 * clamp01(fuelP)}
          />
        </g>
      );
    }

    // 13: So the engine has to swallow enough air to out-push its own drag.
    case 13: {
      const tSwallow = at(line, "swallow", 1.43);
      const tOut = at(line, "outpush", 3.05);
      const inhale = ramp(sceneTime, tSwallow - 0.2, 0.4);
      const win = easeOut(ramp(sceneTime, tOut - 0.2, 0.6));
      const adv = 50 * easeOut(ramp(sceneTime, tOut, 1.2));
      const satX = 500 + adv;
      const s = 0.9;
      const mouth = { x: satX + 390 * s, y: 600 };
      const dragLen = 230;
      const thrustLen = 120 + 70 * inhale + 220 * win;
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 80} air={0.35} />
          <Satellite x={satX} y={600 - adv * 0.6} s={s} plume={0.35 + 0.3 * inhale + 0.35 * win} inhale={0.3 + 0.7 * inhale} t={globalTime} />
          {Array.from({ length: 16 }).map((_, i) => {
            const u = (globalTime * (0.5 + 0.9 * inhale) + i / 16) % 1;
            const p = streamPoint(mouth.x, mouth.y - adv * 0.6, 0, u, (hash(i + 17) - 0.5) * 2, 340);
            return <Molecule key={i} x={p.x} y={p.y} kind={i % 3 === 0 ? "O" : "N2"} s={0.8} cyan={inhale * 0.7} op={clamp01(u * 5) * clamp01((1 - u) * 6)} />;
          })}
          <ForceArrow x={1040} y={330} len={dragLen} dir={-1} color={C.crimson} w={24} />
          <ForceArrow x={110} y={880} len={thrustLen} dir={1} color={win > 0.5 ? C.emerald : C.cyan} w={24} />
          <HudPill cx={760} cy={220} label="DRAG" accent={C.crimson} pinTo={{ x: 920, y: 330 }} />
          <HudPill
            cx={330}
            cy={990}
            label={win > 0.5 ? "THRUST > DRAG" : inhale > 0.3 ? "SWALLOWING AIR" : "THRUST"}
            accent={win > 0.5 ? C.emerald : C.cyan}
            pinTo={{ x: 110 + thrustLen * 0.5, y: 880 }}
            scale={0.94 + 0.08 * win}
          />
        </g>
      );
    }

    // 14: Space was never empty. You just needed lungs.
    default: {
      const tNever = at(line, "never", 0.87);
      const tLungs = at(line, "lungs", 3.38);
      const reveal = ramp(sceneTime, tNever - 0.2, 0.5);
      const lungs = ramp(sceneTime, tLungs - 0.3, 0.4);
      const breath = 0.5 + 0.5 * Math.sin(globalTime * 4.2);
      const inhale = 0.3 + 0.4 * breath + 0.4 * lungs;
      const bob = Math.sin(globalTime * 1.6) * 8;
      const mouth = { x: 1025, y: 565 + bob };
      return (
        <g>
          <SpaceBg t={globalTime} scroll={globalTime * 40} air={0.3 + 0.5 * reveal} />
          <LabPanel t={globalTime} evac={1} reveal={reveal} />
          <Satellite x={820} y={640 + bob} s={0.56 * (1 + 0.04 * breath * lungs)} rot={-20} inhale={clamp01(inhale)} plume={0.3 + 0.5 * lungs} t={globalTime} />
          {Array.from({ length: 12 }).map((_, i) => {
            const u = (globalTime * (0.6 + 0.6 * lungs) + i / 12) % 1;
            const p = streamPoint(mouth.x, mouth.y, -20, u, (hash(i + 5) - 0.5) * 2, 380);
            return <Molecule key={i} x={p.x} y={p.y} kind={i % 3 === 0 ? "O" : "N2"} s={0.8} cyan={0.6} op={clamp01(u * 4) * clamp01((1 - u) * 6)} />;
          })}
          <HudPill
            cx={270}
            cy={330}
            label={reveal > 0.4 ? "NEVER EMPTY" : "PERFECT VACUUM?"}
            accent={reveal > 0.4 ? C.cyan : C.cream}
            pinTo={{ x: 270, y: 436 }}
            scale={0.94 + 0.06 * reveal}
          />
          <HudPill
            cx={830}
            cy={400}
            label={lungs > 0.4 ? "AIR-BREATHER" : "BREATHING IN"}
            accent={lungs > 0.4 ? C.emerald : C.cyan}
            pinTo={{ x: mouth.x - 10, y: mouth.y - 60 }}
            scale={0.94 + 0.08 * lungs}
          />
        </g>
      );
    }
  }
}

export const EpisodeE11: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const enter = spring({
          frame: Math.max(0, Math.round(sceneTime * fps)),
          fps,
          config: { damping: 16, stiffness: 180 },
        });
        const scale = 0.985 + 0.015 * enter;

        return (
          <svg
            viewBox="0 0 1080 1920"
            width={1080}
            height={1920}
            preserveAspectRatio="xMidYMid slice"
            style={{
              width: "100%",
              height: "100%",
              display: "block",
              transform: `scale(${scale.toFixed(4)})`,
              transformOrigin: "center 45%",
            }}
          >
            <MacroDefs />
            {renderSceneVisual(lineIndex, line, sceneTime, globalTime, fps)}
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e11",
  component: EpisodeE11,
  flags: {},
};

export default def;
