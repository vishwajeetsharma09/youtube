import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  gold: "#fde047",
  amber: "#f59e0b",
  orange: "#f97316",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  cream: "#f8fafc",
};

/* ------------------------------------------------------------------ */
/* Math helpers                                                        */
/* ------------------------------------------------------------------ */

function ramp(t: number, start: number, dur = 0.32): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}
function easeOut(u: number): number {
  const c = clamp01(u);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}
function easeIn(u: number): number {
  const c = clamp01(u);
  return c * c * c;
}
function easeInOut(u: number): number {
  const c = clamp01(u);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
function pop(fps: number, t: number, trigger: number, damping = 13, stiffness = 190): number {
  if (t < trigger) return 0;
  return spring({ frame: Math.max(0, Math.round((t - trigger) * fps)), fps, config: { damping, stiffness } });
}
function hash(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const fmtNum = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/* ------------------------------------------------------------------ */
/* Defs                                                                */
/* ------------------------------------------------------------------ */

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="e14Space" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1100">
      <stop offset="0%" stopColor="#01020a" />
      <stop offset="60%" stopColor="#061127" />
      <stop offset="100%" stopColor="#0d2547" />
    </linearGradient>
    <linearGradient id="e14NightGround" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#13221d" />
      <stop offset="35%" stopColor="#0b1512" />
      <stop offset="100%" stopColor="#040807" />
    </linearGradient>
    <linearGradient id="e14Dusk" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1010">
      <stop offset="0%" stopColor="#08132b" />
      <stop offset="45%" stopColor="#24386a" />
      <stop offset="80%" stopColor="#b75d3a" />
      <stop offset="100%" stopColor="#f3a75c" />
    </linearGradient>
    <linearGradient id="e14Foil" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="22%" stopColor="#c7d0db" />
      <stop offset="45%" stopColor="#8794a6" />
      <stop offset="62%" stopColor="#e6ebf1" />
      <stop offset="82%" stopColor="#9aa6b6" />
      <stop offset="100%" stopColor="#5b6778" />
    </linearGradient>
    <linearGradient id="e14FoilSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0} />
      <stop offset="50%" stopColor="#fffdf0" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e14Gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fde68a" />
      <stop offset="35%" stopColor="#d4a017" />
      <stop offset="60%" stopColor="#f5d061" />
      <stop offset="100%" stopColor="#7a4b00" />
    </linearGradient>
    <linearGradient id="e14Cell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e3a8a" />
      <stop offset="100%" stopColor="#0a1a40" />
    </linearGradient>
    <linearGradient id="e14SteelLight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f4f6f8" />
      <stop offset="45%" stopColor="#cfd5db" />
      <stop offset="100%" stopColor="#8b949d" />
    </linearGradient>
    <linearGradient id="e14SteelDark" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2b3138" />
      <stop offset="35%" stopColor="#7b858f" />
      <stop offset="60%" stopColor="#4b535c" />
      <stop offset="100%" stopColor="#1c2126" />
    </linearGradient>
    <linearGradient id="e14Beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fffbe0" stopOpacity={0.8} />
      <stop offset="55%" stopColor="#fde68a" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.22} />
    </linearGradient>
    <linearGradient id="e14Laser" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#fecaca" />
      <stop offset="100%" stopColor="#ef4444" />
    </linearGradient>
    <linearGradient id="e14EarthSide" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1080" y2="0">
      <stop offset="0%" stopColor="#4a8ad0" />
      <stop offset="20%" stopColor="#3471ad" />
      <stop offset="31%" stopColor="#1a3d66" />
      <stop offset="40%" stopColor="#081428" />
      <stop offset="100%" stopColor="#040a15" />
    </linearGradient>
    <linearGradient id="e14SunBand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#fde68a" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#fde68a" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e14Wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#c9d3de" />
      <stop offset="100%" stopColor="#9eabb9" />
    </linearGradient>
    <linearGradient id="e14Floor" gradientUnits="userSpaceOnUse" x1="0" y1="860" x2="0" y2="1920">
      <stop offset="0%" stopColor="#d7dee6" />
      <stop offset="100%" stopColor="#7d8894" />
    </linearGradient>
    <linearGradient id="e14Skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f1c7a3" />
      <stop offset="100%" stopColor="#b97a52" />
    </linearGradient>
    <linearGradient id="e14Dome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="40%" stopColor="#e2e8f0" />
      <stop offset="100%" stopColor="#94a3b8" />
    </linearGradient>
    <linearGradient id="e14Hill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#111a17" />
      <stop offset="100%" stopColor="#030605" />
    </linearGradient>
    <linearGradient id="e14Field" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0e1a12" />
      <stop offset="100%" stopColor="#070d09" />
    </linearGradient>
    <radialGradient id="e14Globe" cx="0.3" cy="0.35" r="0.75">
      <stop offset="0%" stopColor="#2f6aa8" />
      <stop offset="35%" stopColor="#143559" />
      <stop offset="70%" stopColor="#071a31" />
      <stop offset="100%" stopColor="#020812" />
    </radialGradient>
    <radialGradient id="e14Sun" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fffbe8" stopOpacity={1} />
      <stop offset="22%" stopColor="#fde68a" stopOpacity={0.75} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e14SunCore" cx="0.45" cy="0.42" r="0.6">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="60%" stopColor="#fff3c4" />
      <stop offset="100%" stopColor="#fcd34d" />
    </radialGradient>
    <radialGradient id="e14SpotGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fffbe6" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#fde047" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e14AmberHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e14RedHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecaca" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#ef4444" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e14CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ecfeff" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e14Smoke" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#64748b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e14MilkyWay" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#c7d2fe" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
    </radialGradient>

    <linearGradient id="e14CaptionBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#02040a" stopOpacity={0} />
      <stop offset="28%" stopColor="#02040a" stopOpacity={0.6} />
      <stop offset="72%" stopColor="#02040a" stopOpacity={0.6} />
      <stop offset="100%" stopColor="#02040a" stopOpacity={0.15} />
    </linearGradient>

    <clipPath id="e14MirrorClip">
      <rect x={-200} y={-200} width={400} height={400} />
    </clipPath>

    <filter id="e14Shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#000000" floodOpacity="0.55" />
    </filter>
    <filter id="e14Glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="e14Blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
    <filter id="e14SoftBlur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3" />
    </filter>
  </defs>
);

const CaptionBand: React.FC = () => <rect x={0} y={1170} width={1080} height={420} fill="url(#e14CaptionBand)" />;

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */

const HudPill: React.FC<{
  cx: number;
  cy: number;
  label: string;
  accent?: string;
  pinTo?: { x: number; y: number };
  scale?: number;
  opacity?: number;
  strike?: number;
}> = ({ cx, cy, label, accent = C.cyan, pinTo, scale = 1, opacity = 1, strike = 0 }) => {
  if (opacity <= 0.01) return null;
  const w = Math.max(150, Math.round(label.length * 17.5 + 54));
  const h = 52;
  const sx = Math.max(w / 2 + 28, Math.min(1080 - w / 2 - 28, cx));
  const sy = Math.max(106, Math.min(1132, cy));
  let pinX = sx;
  let pinY = sy + (pinTo && pinTo.y > sy ? h / 2 : -h / 2);
  if (pinTo && Math.abs(pinTo.y - sy) <= h / 2 + 40) {
    if (pinTo.x < sx - w / 2 - 12) {
      pinX = sx - w / 2;
      pinY = sy;
    } else if (pinTo.x > sx + w / 2 + 12) {
      pinX = sx + w / 2;
      pinY = sy;
    }
  }
  return (
    <g opacity={opacity} transform={`translate(${sx}, ${sy}) scale(${scale}) translate(${-sx}, ${-sy})`}>
      {pinTo ? (
        <g>
          <line x1={pinX} y1={pinY} x2={pinTo.x} y2={pinTo.y} stroke={accent} strokeWidth={2.5} strokeDasharray="5 5" opacity={0.9} />
          <circle cx={pinTo.x} cy={pinTo.y} r={6} fill={accent} />
        </g>
      ) : null}
      <rect x={sx - w / 2} y={sy - h / 2} width={w} height={h} rx={26} fill="rgba(7, 13, 28, 0.88)" stroke={accent} strokeWidth={2.5} filter="url(#e14Shadow)" />
      <text x={sx} y={sy + 9} textAnchor="middle" fill={accent} fontSize={24} fontWeight={900} letterSpacing="0.04em" fontFamily={SVG_FONT}>
        {label}
      </text>
      {strike > 0.01 ? (
        <line x1={sx - w / 2 + 10} y1={sy + 2} x2={sx - w / 2 + 10 + (w - 20) * clamp01(strike)} y2={sy - 2} stroke={C.crimson} strokeWidth={6} strokeLinecap="round" />
      ) : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Light, sky, particles                                               */
/* ------------------------------------------------------------------ */

const STARS = Array.from({ length: 170 }, (_, i) => ({
  x: hash(i + 11) * 1080,
  y: hash(i + 211) * 1100,
  r: 0.8 + hash(i + 411) * 2.2,
  p: hash(i + 611) * 6.28,
}));

const Starfield: React.FC<{ t: number; ymax?: number; op?: number; hazeX?: number; hazeY?: number; haze?: number }> = ({
  t,
  ymax = 1000,
  op = 1,
  hazeX = 0,
  hazeY = 0,
  haze = 0,
}) => {
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      {STARS.map((s, i) => {
        if (s.y > ymax) return null;
        const wash = haze > 0 ? haze * clamp01(1.15 - Math.hypot(s.x - hazeX, s.y - hazeY) / 760) : 0;
        const o = (0.45 + 0.55 * Math.abs(Math.sin(t * 1.7 + s.p))) * (1 - wash);
        return o > 0.02 ? <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e0e7ff" opacity={o} /> : null;
      })}
    </g>
  );
};

const Sun: React.FC<{ x: number; y: number; r: number; t: number; op?: number; flare?: number }> = ({ x, y, r, t, op = 1, flare = 0 }) => (
  <g opacity={op}>
    <circle cx={x} cy={y} r={r * (4.6 + 0.6 * flare)} fill="url(#e14Sun)" opacity={0.7 + 0.3 * flare} />
    <g transform={`rotate(${t * 8}, ${x}, ${y})`} opacity={0.5}>
      {Array.from({ length: 12 }).map((_, k) => (
        <line
          key={k}
          x1={x}
          y1={y}
          x2={x + Math.sin((k * Math.PI) / 6) * r * (2.4 + 0.4 * Math.sin(t * 3 + k))}
          y2={y - Math.cos((k * Math.PI) / 6) * r * (2.4 + 0.4 * Math.sin(t * 3 + k))}
          stroke="#fff7d6"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
    </g>
    <circle cx={x} cy={y} r={r} fill="url(#e14SunCore)" filter="url(#e14Glow)" />
  </g>
);

/** Glowing particles streaming from (x1,y1) to (x2,y2), spreading from width w0 to w1. */
const Photons: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  t: number;
  n?: number;
  speed?: number;
  w0?: number;
  w1?: number;
  color?: string;
  r?: number;
  op?: number;
  seed?: number;
  reach?: number;
}> = ({ x1, y1, x2, y2, t, n = 14, speed = 0.9, w0 = 10, w1 = 10, color = "#fef08a", r = 5, op = 1, seed = 0, reach = 1 }) => {
  if (op <= 0.01) return null;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  return (
    <g opacity={op} filter="url(#e14Glow)">
      {Array.from({ length: n }).map((_, i) => {
        const u = (t * speed + i / n + hash(i + seed) * 0.3) % 1;
        if (u > reach) return null;
        const off = (hash(i * 7 + seed + 3) - 0.5) * lerp(w0, w1, u);
        const px = x1 + dx * u + nx * off;
        const py = y1 + dy * u + ny * off;
        return (
          <g key={i}>
            <line x1={px - (dx / L) * r * 3} y1={py - (dy / L) * r * 3} x2={px} y2={py} stroke={color} strokeWidth={r * 0.9} strokeLinecap="round" opacity={0.55} />
            <circle cx={px} cy={py} r={r * (0.7 + 0.3 * Math.sin(u * Math.PI))} fill={color} />
          </g>
        );
      })}
    </g>
  );
};

/** Light cone from a source down to an elliptical ground patch. */
const Beam: React.FC<{ x: number; y: number; w0: number; cx: number; cy: number; rx: number; op: number; spot?: number }> = ({
  x,
  y,
  w0,
  cx,
  cy,
  rx,
  op,
  spot = 1,
}) => {
  if (op <= 0.01) return null;
  return (
    <g>
      <polygon
        points={`${x - w0 / 2 - 14},${y} ${x + w0 / 2 + 14},${y} ${cx + rx * 1.12},${cy} ${cx - rx * 1.12},${cy}`}
        fill="url(#e14Beam)"
        opacity={op * 0.45}
        filter="url(#e14Blur)"
      />
      <polygon points={`${x - w0 / 2},${y} ${x + w0 / 2},${y} ${cx + rx},${cy} ${cx - rx},${cy}`} fill="url(#e14Beam)" opacity={op * 0.75} />
      <ellipse cx={cx} cy={cy} rx={rx * 1.35} ry={rx * 0.42} fill="url(#e14SpotGlow)" opacity={op * spot} />
    </g>
  );
};

const Flare: React.FC<{ x: number; y: number; r: number; op: number }> = ({ x, y, r, op }) =>
  op > 0.01 ? (
    <g opacity={op} filter="url(#e14Glow)">
      <circle cx={x} cy={y} r={r * 0.9} fill="url(#e14SpotGlow)" />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.06} fill="#fffbe6" />
      <ellipse cx={x} cy={y} rx={r * 0.06} ry={r} fill="#fffbe6" />
      <circle cx={x} cy={y} r={r * 0.12} fill="#ffffff" />
    </g>
  ) : null;

const Smoke: React.FC<{ x: number; y: number; t: number; op: number }> = ({ x, y, t, op }) =>
  op > 0.01 ? (
    <g>
      {Array.from({ length: 6 }).map((_, i) => {
        const u = (t * 0.45 + i / 6) % 1;
        return (
          <circle
            key={i}
            cx={x + Math.sin(u * 5 + i) * 18 + u * 20}
            cy={y - u * 150}
            r={12 + u * 34}
            fill="url(#e14Smoke)"
            opacity={op * Math.sin(Math.PI * u)}
          />
        );
      })}
    </g>
  ) : null;

/* ------------------------------------------------------------------ */
/* Ground: night horizon + solar farm                                  */
/* ------------------------------------------------------------------ */

const HORIZON_LIGHTS = Array.from({ length: 40 }, (_, i) => ({ x: hash(i + 1500) * 1080, dy: hash(i + 1600) * 14, r: 1.4 + hash(i + 1700) * 1.8 }));

const NightGround: React.FC<{ y: number; t: number }> = ({ y, t }) => (
  <g>
    <rect x={0} y={y} width={1080} height={1920 - y} fill="url(#e14NightGround)" />
    <rect x={0} y={y - 26} width={1080} height={44} fill="#2b4a78" opacity={0.35} filter="url(#e14Blur)" />
    <rect x={0} y={y - 1} width={1080} height={2} fill="#5b7fb5" opacity={0.5} />
    {HORIZON_LIGHTS.map((l, i) => (
      <circle key={i} cx={l.x} cy={y + 4 + l.dy} r={l.r} fill="#fcd34d" opacity={0.35 + 0.3 * Math.sin(t * 2 + i)} />
    ))}
  </g>
);

type Light = { x: number; y: number; r: number; k: number };

const FARM_ROWS = 8;

const SolarFarm: React.FC<{ y0: number; y1: number; lights?: Light[]; dim?: number }> = ({ y0, y1, lights = [], dim = 0 }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < FARM_ROWS; i++) {
    const u = i / (FARM_ROWS - 1);
    const y = lerp(y0, y1, Math.pow(u, 1.25));
    const ph = lerp(14, 72, u);
    const pw = lerp(50, 165, u);
    const step = pw * 1.13;
    const n = Math.ceil(1080 / step / 2) + 1;
    for (let m = -n; m <= n; m++) {
      const x = 540 + m * step - pw / 2 + (i % 2 ? step * 0.25 : 0);
      if (x > 1100 || x + pw < -20) continue;
      const cx = x + pw / 2;
      const cy = y + ph / 2;
      let I = 0;
      for (const L of lights) {
        if (L.k <= 0.001) continue;
        const d = Math.pow((cx - L.x) / L.r, 2) + Math.pow((cy - L.y) / (L.r * 0.42), 2);
        I += L.k * clamp01(1 - d);
      }
      I = clamp01(I);
      const pts = `${x + pw * 0.07},${y} ${x + pw * 0.93},${y} ${x + pw},${y + ph} ${x},${y + ph}`;
      out.push(
        <g key={`${i}-${m}`}>
          <rect x={x + pw / 2 - 2} y={y + ph} width={4} height={ph * 0.4} fill="#1f2937" />
          <polygon points={pts} fill="url(#e14Cell)" stroke="#3b4d72" strokeWidth={1.5} />
          {[1 / 3, 2 / 3].map((f) => (
            <line key={f} x1={x + pw * (0.07 + 0.86 * f)} y1={y} x2={x + pw * f} y2={y + ph} stroke="#3b5694" strokeWidth={1.2} opacity={0.7} />
          ))}
          <line x1={x + pw * 0.035} y1={y + ph / 2} x2={x + pw * 0.965} y2={y + ph / 2} stroke="#3b5694" strokeWidth={1.2} opacity={0.7} />
          {I > 0.01 ? (
            <g>
              <polygon points={pts} fill="#7dd3fc" opacity={0.72 * I} />
              <line x1={x + pw * 0.1} y1={y + 2} x2={x + pw * 0.9} y2={y + 2} stroke="#ffffff" strokeWidth={2.5} opacity={I} />
            </g>
          ) : null}
        </g>,
      );
    }
  }
  return (
    <g>
      {out}
      {dim > 0.01 ? <rect x={0} y={y0 - 10} width={1080} height={y1 - y0 + 120} fill="#000000" opacity={dim} /> : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Hero: the mirror satellite                                          */
/* ------------------------------------------------------------------ */

const CRINKLES = Array.from({ length: 12 }, (_, j) => {
  const y0 = -186 + j * 34;
  const pts: string[] = [];
  for (let k = 0; k <= 8; k++) pts.push(`${-200 + k * 50},${(y0 + (hash(j * 20 + k) - 0.5) * 24).toFixed(1)}`);
  return `M ${pts.join(" L ")}`;
});
const GOLD_CRINKLES = Array.from({ length: 6 }, (_, j) => {
  const pts: string[] = [];
  for (let k = 0; k <= 5; k++) pts.push(`${-50 + k * 20},${(-28 + j * 13 + (hash(j * 9 + k + 77) - 0.5) * 9).toFixed(1)}`);
  return `M ${pts.join(" L ")}`;
});

const Court: React.FC<{ p: number }> = ({ p }) => {
  if (p <= 0.01) return null;
  // Doubles court 23.77 x 10.97 m drawn at the mirror's scale (400 units ≈ 18 m).
  const L = 264;
  const W = 122;
  const S = W * (8.23 / 10.97);
  const sv = L * (6.4 / 11.885);
  const paths = [
    `M ${-L} ${-W} L ${L} ${-W} L ${L} ${W} L ${-L} ${W} Z`,
    `M ${-L} ${-S} L ${L} ${-S}`,
    `M ${-L} ${S} L ${L} ${S}`,
    `M ${-sv} ${-S} L ${-sv} ${S}`,
    `M ${sv} ${-S} L ${sv} ${S}`,
    `M ${-sv} 0 L ${sv} 0`,
    `M 0 ${-W - 14} L 0 ${W + 14}`,
  ];
  return (
    <g>
      <rect x={-L} y={-W} width={2 * L} height={2 * W} fill="#22c55e" opacity={0.18 * clamp01(p * 2)} />
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          fill="none"
          stroke={i === 6 ? "#fef08a" : "#bbf7d0"}
          strokeWidth={4}
          vectorEffect="non-scaling-stroke"
          strokeDasharray="1 1"
          strokeDashoffset={1 - clamp01(p * 1.4 - i * 0.06)}
        />
      ))}
    </g>
  );
};

const MirrorSat: React.FC<{
  x: number;
  y: number;
  s: number;
  t: number;
  spin?: number;
  squash?: number;
  deploy?: number;
  mscale?: number;
  my?: number;
  glint?: number;
  court?: number;
  name?: string;
  plate?: number;
  roll?: number;
}> = ({ x, y, s, t, spin = 0, squash = 0.5, deploy = 1, mscale = 1, my = 0, glint = 0, court = 0, name, plate = 0, roll = 0 }) => {
  const d = clamp01(deploy);
  const sweep = ((t * 170) % 900) - 450;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`}>
      {d > 0.01 ? (
        <g transform={`translate(0, ${my}) rotate(${spin}) scale(1, ${squash}) rotate(45) scale(${d * mscale})`}>
          <rect x={-206} y={-206} width={412} height={412} fill="#0f172a" opacity={0.5} />
          <rect x={-200} y={-200} width={400} height={400} fill="url(#e14Foil)" />
          {CRINKLES.map((p, j) => (
            <path key={j} d={p} fill="none" stroke={j % 2 ? "#ffffff" : "#334155"} strokeWidth={3} opacity={j % 2 ? 0.35 : 0.22} />
          ))}
          <g clipPath="url(#e14MirrorClip)">
            <rect x={sweep - 70} y={-320} width={140} height={640} fill="url(#e14FoilSheen)" transform="rotate(-30)" />
          </g>
          {glint > 0.01 ? <rect x={-200} y={-200} width={400} height={400} fill="#fffbe6" opacity={glint * 0.6} /> : null}
          <Court p={court} />
          {[
            [-200, -200],
            [200, -200],
            [200, 200],
            [-200, 200],
          ].map(([bx, by], k) => (
            <g key={k}>
              <line x1={0} y1={0} x2={bx} y2={by} stroke="#1e293b" strokeWidth={9} vectorEffect="non-scaling-stroke" />
              <line x1={0} y1={0} x2={bx} y2={by} stroke="#e2e8f0" strokeWidth={4} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          <rect x={-200} y={-200} width={400} height={400} fill="none" stroke="#f1f5f9" strokeWidth={3} vectorEffect="non-scaling-stroke" />
        </g>
      ) : null}
      {/* bus */}
      <g>
        <line x1={-170} y1={2} x2={170} y2={2} stroke="#94a3b8" strokeWidth={5} />
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <rect x={sd < 0 ? -172 : 72} y={-16} width={100} height={36} rx={3} fill="url(#e14Cell)" stroke="#94a3b8" strokeWidth={2} />
            {[1, 2, 3].map((k) => (
              <line key={k} x1={(sd < 0 ? -172 : 72) + k * 25} y1={-16} x2={(sd < 0 ? -172 : 72) + k * 25} y2={20} stroke="#4f6fb0" strokeWidth={1.5} />
            ))}
            <line x1={sd < 0 ? -172 : 72} y1={2} x2={sd < 0 ? -72 : 172} y2={2} stroke="#4f6fb0" strokeWidth={1.5} />
          </g>
        ))}
        {roll > 0.01 ? (
          <g opacity={roll}>
            <rect x={-46} y={-66} width={92} height={30} rx={14} fill="url(#e14SteelLight)" stroke="#64748b" strokeWidth={2} />
            <line x1={-40} y1={-51} x2={40} y2={-51} stroke="#ffffff" strokeWidth={2} opacity={0.6} />
          </g>
        ) : null}
        <rect x={-52} y={-38} width={104} height={80} rx={5} fill="url(#e14Gold)" stroke="#7a4b00" strokeWidth={2.5} />
        {GOLD_CRINKLES.map((p, j) => (
          <path key={j} d={p} fill="none" stroke={j % 2 ? "#fff7c2" : "#8a5a00"} strokeWidth={1.6} opacity={0.55} />
        ))}
        {name ? (
          <g>
            {plate > 0.01 ? <rect x={-50} y={-4} width={100} height={24} rx={4} fill="url(#e14AmberHalo)" opacity={plate} /> : null}
            <rect x={-44} y={0} width={88} height={16} rx={3} fill="#0f172a" stroke={plate > 0.01 ? C.amber : "#475569"} strokeWidth={1.2} />
            <text x={0} y={12.5} textAnchor="middle" fontSize={11.5} fontWeight={900} letterSpacing="0.04em" fill={plate > 0.01 ? C.gold : "#cbd5e1"} fontFamily={SVG_FONT}>
              {name}
            </text>
          </g>
        ) : null}
        <path d="M -16 42 Q 0 62 16 42 Z" fill="url(#e14SteelLight)" stroke="#475569" strokeWidth={1.5} />
        <line x1={0} y1={52} x2={0} y2={62} stroke="#cbd5e1" strokeWidth={2} />
      </g>
    </g>
  );
};

/** The false mental picture: a satellite carrying a searchlight with a bulb. */
const SpotlightSat: React.FC<{ x: number; y: number; s: number; on: number; crack: number; flash?: number }> = ({ x, y, s, on, crack, flash = 0 }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    {[-1, 1].map((sd) => (
      <g key={sd}>
        <line x1={sd * 80} y1={-40} x2={sd * 108} y2={-40} stroke="#94a3b8" strokeWidth={6} />
        <rect x={sd < 0 ? -228 : 108} y={-70} width={120} height={58} rx={3} fill="url(#e14Cell)" stroke="#94a3b8" strokeWidth={2.5} />
        {[1, 2, 3].map((k) => (
          <line key={k} x1={(sd < 0 ? -228 : 108) + k * 30} y1={-70} x2={(sd < 0 ? -228 : 108) + k * 30} y2={-12} stroke="#4f6fb0" strokeWidth={1.8} />
        ))}
      </g>
    ))}
    {/* yoke */}
    <path d="M -98 -10 L -98 -96 Q -98 -132 -60 -132 L 60 -132 Q 98 -132 98 -96 L 98 -10" fill="none" stroke="#4b5563" strokeWidth={14} strokeLinecap="round" />
    <circle cx={-98} cy={-40} r={13} fill="#9ca3af" stroke="#374151" strokeWidth={3} />
    <circle cx={98} cy={-40} r={13} fill="#9ca3af" stroke="#374151" strokeWidth={3} />
    {/* drum */}
    <path d="M -80 -112 L 80 -112 L 86 30 L -86 30 Z" fill="url(#e14SteelDark)" stroke="#111827" strokeWidth={3} />
    {[-86, -60, -34, -8].map((yy) => (
      <line key={yy} x1={-82} y1={yy} x2={82} y2={yy} stroke="#111827" strokeWidth={3} opacity={0.6} />
    ))}
    <ellipse cx={0} cy={-112} rx={80} ry={16} fill="#6b7280" stroke="#111827" strokeWidth={3} />
    {/* bezel + lens */}
    <ellipse cx={0} cy={32} rx={96} ry={30} fill="url(#e14SteelLight)" stroke="#334155" strokeWidth={3} />
    <ellipse cx={0} cy={34} rx={80} ry={22} fill="#1f2937" />
    {on > 0.01 ? (
      <g opacity={on}>
        <circle cx={0} cy={40} r={170} fill="url(#e14AmberHalo)" />
        <ellipse cx={0} cy={34} rx={80} ry={22} fill="#fff7d1" />
        <ellipse cx={0} cy={34} rx={34} ry={10} fill="#ffffff" filter="url(#e14Glow)" />
      </g>
    ) : null}
    {crack > 0.01 ? (
      <g opacity={crack} stroke="#e2e8f0" strokeWidth={2.2} fill="none">
        <path d="M -8 30 L -30 22 L -52 30 M -8 30 L 6 18 L 30 24 L 58 20 M -8 30 L 4 46 L 26 50 M -8 30 L -26 44" />
        <circle cx={-8} cy={30} r={5} fill="#e2e8f0" />
      </g>
    ) : null}
    {flash > 0.01 ? <circle cx={0} cy={34} r={140} fill="url(#e14SpotGlow)" opacity={flash} /> : null}
  </g>
);

/* ------------------------------------------------------------------ */
/* People, hand, houses                                                */
/* ------------------------------------------------------------------ */

const Person: React.FC<{ x: number; y: number; s: number; suit?: string; legs?: string; hood?: boolean; hat?: string; armUp?: number }> = ({
  x,
  y,
  s,
  suit = "#334155",
  legs = "#1e293b",
  hood = false,
  hat,
  armUp = 0,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx={4} cy={2} rx={34} ry={7} fill="#000000" opacity={0.45} />
    <rect x={-17} y={-96} width={15} height={92} rx={4} fill={legs} />
    <rect x={2} y={-96} width={15} height={92} rx={4} fill={legs} />
    <rect x={-20} y={-8} width={19} height={9} rx={3} fill={hood ? "#cbd5e1" : "#111827"} />
    <rect x={1} y={-8} width={19} height={9} rx={3} fill={hood ? "#cbd5e1" : "#111827"} />
    <rect x={-36} y={-160} width={13} height={64} rx={6} fill={suit} />
    <g transform={`rotate(${-150 * armUp}, 29, -156)`}>
      <rect x={23} y={-160} width={13} height={64} rx={6} fill={suit} />
    </g>
    <rect x={-25} y={-168} width={50} height={78} rx={10} fill={suit} />
    {hood ? (
      <g>
        <circle cx={0} cy={-186} r={19} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={2} />
        <rect x={-12} y={-194} width={24} height={11} rx={4} fill="#1e3a8a" />
        <rect x={-9} y={-180} width={18} height={9} rx={3} fill="#e0f2fe" />
        <rect x={-25} y={-150} width={50} height={4} fill="#94a3b8" opacity={0.6} />
      </g>
    ) : (
      <g>
        <circle cx={0} cy={-184} r={17} fill="#c68a62" />
        {hat ? <path d="M -21 -190 Q -20 -212 0 -213 Q 20 -212 21 -190 Z" fill={hat} /> : null}
      </g>
    )}
  </g>
);

const LaserHand: React.FC<{ ox: number; oy: number; ang: number; slide: number }> = ({ ox, oy, ang, slide }) => {
  const back = (1 - slide) * 260;
  return (
    <g transform={`translate(${ox}, ${oy}) rotate(${ang}) translate(${-back}, 0)`}>
      <rect x={-420} y={-44} width={330} height={88} rx={30} fill="#1e3a5f" />
      <rect x={-110} y={-40} width={60} height={80} rx={24} fill="url(#e14Skin)" />
      {/* pointer */}
      <rect x={-20} y={-11} width={190} height={22} rx={10} fill="url(#e14SteelLight)" stroke="#475569" strokeWidth={2} />
      <rect x={160} y={-9} width={14} height={18} rx={4} fill="#1f2937" />
      <circle cx={176} cy={0} r={5} fill="#ef4444" />
      {/* fist */}
      <rect x={-62} y={-40} width={98} height={86} rx={30} fill="url(#e14Skin)" stroke="#a16846" strokeWidth={2} />
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={`M ${-44 + k * 22} 12 q 10 26 20 0`} fill="none" stroke="#a16846" strokeWidth={2.5} />
      ))}
      <path d="M -20 -34 Q 10 -46 44 -20" fill="none" stroke="url(#e14Skin)" strokeWidth={20} strokeLinecap="round" />
      <path d="M -20 -34 Q 10 -46 44 -20" fill="none" stroke="#a16846" strokeWidth={2} opacity={0.6} />
      <ellipse cx={46} cy={-18} rx={10} ry={8} fill="#f8d3b8" />
    </g>
  );
};

type HouseSpec = { x: number; y: number; w: number; h: number; c: number };

function buildRows(y0: number, y1: number, rows: number, wMin: number, wMax: number): HouseSpec[] {
  const out: HouseSpec[] = [];
  for (let i = 0; i < rows; i++) {
    const u = rows === 1 ? 0 : i / (rows - 1);
    const y = lerp(y0, y1, u);
    const w = lerp(wMin, wMax, u);
    const h = w * 0.72;
    const sp = w * 1.6;
    const off = i % 2 ? sp / 2 : 0;
    const n = Math.ceil(540 / sp) + 1;
    for (let m = -n; m <= n; m++) {
      const x = 540 + m * sp + off;
      if (x < -w || x > 1080 + w) continue;
      out.push({ x, y, w, h, c: Math.floor(hash(i * 31 + m * 7 + 5) * 4) });
    }
  }
  return out;
}

const ROOFS: [string, string][] = [
  ["#8a5444", "#5c3328"],
  ["#5b6472", "#3b4250"],
  ["#76634f", "#4e4134"],
  ["#4a6178", "#304356"],
];

const NEIGH = buildRows(600, 1120, 5, 92, 150);
const NEIGH_TARGET = { x: 540, y: 860 - lerp(92, 150, 0.5) * 0.72 * 0.5 };
const FAR_TOWN = buildRows(990, 1150, 4, 40, 70);

const OHouse: React.FC<{ h: HouseSpec; lit: number }> = ({ h, lit }) => {
  const { x, y, w } = h;
  const hh = h.h;
  const [ra, rb] = ROOFS[h.c];
  return (
    <g>
      <rect x={x - w / 2 + 10} y={y - hh + 12} width={w} height={hh * 1.4} fill="#000000" opacity={0.35} />
      <rect x={x - w / 2 + 3} y={y} width={w - 6} height={hh * 0.4} fill="#2a2730" />
      {[-0.25, 0.25].map((f) => (
        <g key={f}>
          <rect x={x + f * w - w * 0.08} y={y + hh * 0.1} width={w * 0.16} height={hh * 0.18} fill="#111827" />
          {lit > 0.01 ? <rect x={x + f * w - w * 0.08} y={y + hh * 0.1} width={w * 0.16} height={hh * 0.18} fill="#fde68a" opacity={lit} /> : null}
        </g>
      ))}
      <polygon points={`${x - w / 2},${y - hh} ${x + w / 2},${y - hh} ${x + w / 2 + 4},${y - hh / 2} ${x - w / 2 - 4},${y - hh / 2}`} fill={ra} />
      <polygon points={`${x - w / 2 - 4},${y - hh / 2} ${x + w / 2 + 4},${y - hh / 2} ${x + w / 2 + 7},${y} ${x - w / 2 - 7},${y}`} fill={rb} />
      <line x1={x - w / 2 - 4} y1={y - hh / 2} x2={x + w / 2 + 4} y2={y - hh / 2} stroke="#1f1a17" strokeWidth={2} />
    </g>
  );
};

const NEIGH_TREES = Array.from({ length: 22 }, (_, i) => ({ x: hash(i + 2400) * 1080, y: 560 + hash(i + 2500) * 620, r: 14 + hash(i + 2600) * 16 }));

const Neighborhood: React.FC<{
  houses: HouseSpec[];
  y0: number;
  lightX?: number;
  lightY?: number;
  lightR?: number;
  lightK?: number;
  trees?: boolean;
  ground?: boolean;
}> = ({ houses, y0, lightX = 0, lightY = 0, lightR = 1, lightK = 0, trees = true, ground = true }) => (
  <g>
    {ground ? <rect x={0} y={y0} width={1080} height={1920 - y0} fill="url(#e14NightGround)" /> : null}
    {Array.from(new Set(houses.map((h) => h.y))).map((ry) => {
      const hh = houses.find((h) => h.y === ry)!;
      return <rect key={ry} x={0} y={ry + hh.h * 0.46} width={1080} height={hh.h * 0.32} fill="#1c2126" />;
    })}
    {trees
      ? NEIGH_TREES.filter((tr) => tr.y > y0 + 20).map((tr, i) => (
          <g key={i}>
            <circle cx={tr.x + 6} cy={tr.y + 6} r={tr.r} fill="#000000" opacity={0.35} />
            <circle cx={tr.x} cy={tr.y} r={tr.r} fill="#14301f" />
            <circle cx={tr.x - tr.r * 0.3} cy={tr.y - tr.r * 0.3} r={tr.r * 0.45} fill="#1f4a30" />
          </g>
        ))
      : null}
    {houses.map((h, i) => {
      const d = Math.hypot((h.x - lightX) / lightR, (h.y - lightY) / (lightR * 0.5));
      return <OHouse key={i} h={h} lit={lightK * clamp01(1.2 - d)} />;
    })}
  </g>
);

/* Top-down town for the "whole town" reveal */
type TopHouse = { x: number; y: number; w: number; h: number; c: number; rot: number };
const TOWN: TopHouse[] = (() => {
  const out: TopHouse[] = [];
  for (let r = 0; r < 17; r++) {
    for (let c = 0; c < 10; c++) {
      if (c % 4 === 3 || r % 5 === 4) continue;
      out.push({
        x: 60 + c * 110 + (hash(r * 13 + c) - 0.5) * 10,
        y: 70 + r * 116 + (hash(r * 17 + c + 3) - 0.5) * 10,
        w: 66 + hash(r * 5 + c + 9) * 14,
        h: 52 + hash(r * 3 + c + 11) * 10,
        c: Math.floor(hash(r * 7 + c * 3 + 1) * 4),
        rot: (hash(r * 11 + c + 2) - 0.5) * 6,
      });
    }
  }
  return out;
})();
const TOWN_CENTER = { x: 500, y: 650 };
const TOWN_TARGET = TOWN.reduce((best, h) => (Math.hypot(h.x - TOWN_CENTER.x, h.y - TOWN_CENTER.y) < Math.hypot(best.x - TOWN_CENTER.x, best.y - TOWN_CENTER.y) ? h : best), TOWN[0]);

const TopTown: React.FC<{ cx: number; cy: number; r: number; k: number; t: number }> = ({ cx, cy, r, k, t }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Field)" />
    {Array.from({ length: 4 }).map((_, i) => (
      <rect key={`v${i}`} x={60 + (i * 4 + 3) * 110 - 30} y={0} width={60} height={1920} fill="#191d21" />
    ))}
    {Array.from({ length: 4 }).map((_, i) => (
      <rect key={`h${i}`} x={0} y={70 + (i * 5 + 4) * 116 - 34} width={1080} height={68} fill="#191d21" />
    ))}
    {Array.from({ length: 4 }).map((_, i) => (
      <line key={`vd${i}`} x1={60 + (i * 4 + 3) * 110} y1={0} x2={60 + (i * 4 + 3) * 110} y2={1920} stroke="#f8fafc" strokeWidth={3} strokeDasharray="22 22" opacity={0.35} />
    ))}
    {TOWN.map((h, i) => {
      const [ra, rb] = ROOFS[h.c];
      const d = Math.hypot(h.x - cx, h.y - cy);
      const lit = k * clamp01((r - d) / 120);
      return (
        <g key={i} transform={`rotate(${h.rot}, ${h.x}, ${h.y})`}>
          <rect x={h.x - h.w / 2 + 8} y={h.y - h.h / 2 + 8} width={h.w} height={h.h} fill="#000000" opacity={0.45} />
          <rect x={h.x - h.w / 2} y={h.y - h.h / 2} width={h.w} height={h.h / 2} fill={ra} />
          <rect x={h.x - h.w / 2} y={h.y} width={h.w} height={h.h / 2} fill={rb} />
          <line x1={h.x - h.w / 2} y1={h.y} x2={h.x + h.w / 2} y2={h.y} stroke="#111" strokeWidth={2} />
          {lit > 0.01 ? <rect x={h.x - h.w / 2} y={h.y - h.h / 2} width={h.w} height={h.h} fill="#fde68a" opacity={0.45 * lit} /> : null}
        </g>
      );
    })}
    {k > 0.01 ? (
      <g>
        <circle cx={cx} cy={cy} r={r * 1.15} fill="url(#e14SpotGlow)" opacity={0.75 * k} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#fde68a" strokeWidth={3} strokeDasharray="10 12" opacity={0.6 * k} transform={`rotate(${t * 6}, ${cx}, ${cy})`} />
      </g>
    ) : null}
  </g>
);

/* ------------------------------------------------------------------ */
/* Earth side view, observatory, globe                                 */
/* ------------------------------------------------------------------ */

const EC = { x: 540, y: 2560, r: 1610 };
const surfaceY = (x: number) => EC.y - Math.sqrt(EC.r * EC.r - (x - EC.x) * (x - EC.x));
const CITY = Array.from({ length: 90 }, (_, i) => {
  const x = 380 + hash(i + 3300) * 720;
  return { x, y: surfaceY(x) + 8 + hash(i + 3400) * 240, r: 1.4 + hash(i + 3500) * 2.2 };
});

const Observatory: React.FC<{ x: number; y: number; slit: number; scope: number }> = ({ x, y, slit, scope }) => (
  <g>
    <ellipse cx={x + 10} cy={y + 6} rx={170} ry={16} fill="#000000" opacity={0.55} />
    {/* telescope tube behind the shutter */}
    <g transform={`rotate(${-38}, ${x}, ${y - 150})`} opacity={scope}>
      <rect x={x - 22} y={y - 150 - 170 * scope} width={44} height={180 * scope} rx={6} fill="#cbd5e1" stroke="#334155" strokeWidth={3} />
      <rect x={x - 26} y={y - 156 - 170 * scope} width={52} height={18} rx={4} fill="#1f2937" />
    </g>
    <rect x={x - 140} y={y - 150} width={280} height={150} fill="url(#e14Dome)" stroke="#334155" strokeWidth={3} />
    <rect x={x - 26} y={y - 80} width={52} height={80} rx={4} fill="#1e293b" />
    <path d={`M ${x - 150} ${y - 150} A 150 150 0 0 1 ${x + 150} ${y - 150} Z`} fill="url(#e14Dome)" stroke="#334155" strokeWidth={3} />
    <path d={`M ${x - 26 * slit} ${y - 296} L ${x + 26 * slit} ${y - 296} L ${x + 26 * slit} ${y - 150} L ${x - 26 * slit} ${y - 150} Z`} fill="#0b1220" />
    <line x1={x - 150} y1={y - 150} x2={x + 150} y2={y - 150} stroke="#475569" strokeWidth={5} />
  </g>
);

type Orbit = { rx: number; ry: number; rot: number; n: number; speed: number; ph: number };
const ORBITS: Orbit[] = [
  { rx: 470, ry: 130, rot: -18, n: 60, speed: 0.11, ph: 0 },
  { rx: 480, ry: 170, rot: 22, n: 60, speed: 0.09, ph: 1.3 },
  { rx: 455, ry: 95, rot: 4, n: 60, speed: 0.13, ph: 2.1 },
  { rx: 490, ry: 210, rot: -42, n: 60, speed: 0.08, ph: 0.6 },
];
const GLOBE = { x: 540, y: 640, r: 340 };
const GLOBE_CITIES = Array.from({ length: 120 }, (_, i) => {
  const a = hash(i + 5100) * Math.PI * 2;
  const rr = Math.sqrt(hash(i + 5200)) * GLOBE.r * 0.94;
  return { x: GLOBE.x + Math.cos(a) * rr, y: GLOBE.y + Math.sin(a) * rr, r: 1.3 + hash(i + 5300) * 2 };
}).filter((c) => c.x > GLOBE.x - 80);

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

function hookScene(line: LineTiming, st: number, gt: number, fps: number, final: boolean): React.ReactNode {
  const tBulb = at(line, "bulb", final ? 0.19 : 4.215);
  const tNight = at(line, "night", 6.61);
  const tSun = at(line, "sun", 2.145);
  const tBack = at(line, "bounced", 2.424);
  const intro = final ? 1 : easeOut(ramp(st, 0, 0.7));
  const dead = final ? 1 : ramp(st, tBulb + 0.08, 0.2);
  const flash = final ? 0 : Math.max(0, 1 - Math.abs(st - (tBulb + 0.04)) / 0.12);
  const on = 1 - dead;
  const sweepL = Math.sin(gt * 1.7) * 46;
  const sweepR = Math.sin(gt * 1.3 + 1) * 34;
  const farmK = final ? 1 : 0.55 + 0.45 * ramp(st, tNight - 1.0, 0.6);
  const sunFlare = final ? Math.max(0, 1 - Math.abs(st - tSun - 0.15) / 0.5) : 0;
  const bounce = final ? Math.max(0, 1 - Math.abs(st - tBack - 0.25) / 0.6) : 0;
  const bobL = Math.sin(gt * 2.1) * 8;
  const bobR = Math.sin(gt * 1.8 + 0.7) * 9;
  const mX = 790;
  const mY = 300 + bobR;
  const sL = 0.82 + 0.1 * intro;
  const noBulb = final ? 1 : pop(fps, st, tBulb + 0.3);
  const beamR = { cx: mX - 30 + sweepR, cy: 1030 };
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
      <Starfield t={gt} ymax={760} />
      <Sun x={1070} y={70} r={62} t={gt} flare={sunFlare} />
      <NightGround y={790} t={gt} />
      <SolarFarm
        y0={830}
        y1={1210}
        lights={[
          { x: 270 + sweepL, y: 1010, r: 230, k: on * 0.9 },
          { x: beamR.cx, y: beamR.cy, r: 270, k: farmK },
        ]}
      />
      <Person x={970} y={1062} s={0.5} suit="#f97316" legs="#1e3a8a" hat="#fde047" />
      <Beam x={270} y={378 + bobL} w0={150} cx={270 + sweepL} cy={1010} rx={200} op={on * 0.9} />
      <Beam x={mX} y={mY + 40} w0={230} cx={beamR.cx} cy={beamR.cy} rx={240} op={0.55 + 0.4 * farmK} />
      <Photons x1={1040} y1={95} x2={mX + 10} y2={mY} t={gt} n={16} speed={0.85} w0={30} w1={60} op={0.9} seed={3} />
      <Photons x1={mX} y1={mY + 40} x2={beamR.cx} y2={beamR.cy - 20} t={gt} n={14} speed={0.7} w0={40} w1={360} op={0.85 + 0.15 * bounce} seed={9} r={4.5} />
      <SpotlightSat x={270} y={330 + bobL} s={sL} on={on} crack={dead} flash={flash} />
      <Smoke x={270} y={330 + bobL - 10} t={gt} op={dead * 0.9} />
      <MirrorSat x={mX} y={mY} s={0.78 + 0.08 * intro} t={gt} spin={-6 + Math.sin(gt * 0.8) * 5} squash={0.48} glint={0.25 * sunFlare} />
      <Flare x={mX + 40} y={mY - 30} r={90} op={0.55 + 0.35 * Math.sin(gt * 3) * 0.5 + bounce * 0.4} />
      <HudPill cx={270} cy={140} label="BULB" accent={C.amber} pinTo={{ x: 270, y: 225 + bobL }} strike={dead} />
      <HudPill cx={820} cy={560} label="NO BULB" accent={C.emerald} opacity={noBulb} scale={0.9 + 0.1 * noBulb} pinTo={{ x: mX, y: mY + 30 }} />
    </g>
  );
}

function renderSceneVisual(lineIndex: number, line: LineTiming, st: number, gt: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: You picture this satellite as a giant spotlight, but it has no bulb...
    case 0:
      return hookScene(line, st, gt, fps, false);

    // 1: A tennis-court-sized foil mirror hangs over this dark solar farm.
    case 1: {
      const tTennis = at(line, "tennis", 0.19);
      const tFoil = at(line, "foil", 1.675);
      const tHangs = at(line, "hangs", 2.606);
      const tDark = at(line, "dark", 3.815);
      const court = easeInOut(ramp(st, tTennis, 1.1)) * (1 - 0.6 * ramp(st, tHangs + 0.4, 0.6));
      const courtPill = pop(fps, st, tTennis + 0.2) * (1 - ramp(st, tDark - 0.3, 0.3));
      const sheen = Math.max(0, 1 - Math.abs(st - tFoil - 0.2) / 0.35);
      const hang = easeOut(ramp(st, tHangs - 0.2, 0.9));
      const y = lerp(380, 410, hang) + Math.sin(gt * 1.6) * 7;
      const dark = ramp(st, tDark - 0.1, 0.5);
      const farmPill = pop(fps, st, tDark);
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={820} />
          <NightGround y={820} t={gt} />
          <SolarFarm y0={860} y1={1220} lights={[{ x: 540, y: 1000, r: 520, k: 0.12 * (1 - dark) }]} dim={0.25 * dark} />
          <Person x={880} y={1090} s={0.55} suit="#f97316" legs="#1e3a8a" hat="#fde047" />
          {/* hanging cable hint: dashed altitude line */}
          <line x1={540} y1={y + 150} x2={540} y2={830} stroke="#93c5fd" strokeWidth={2} strokeDasharray="6 10" opacity={0.35 * hang} />
          <MirrorSat x={540} y={y} s={1.45} t={gt} spin={Math.sin(gt * 0.6) * 3} squash={0.55} glint={sheen} court={court} />
          <Flare x={420} y={y - 60} r={110} op={sheen} />
          <HudPill cx={250} cy={150} label="TENNIS COURT" accent={C.emerald} opacity={courtPill} pinTo={{ x: 400, y: y - 90 }} />
          <HudPill cx={250} cy={760} label="FARM: 0 W" accent={C.crimson} opacity={farmPill} scale={0.9 + 0.1 * farmPill} pinTo={{ x: 330, y: 940 }} />
        </g>
      );
    }

    // 2: Swing sideways: 600 km up, sunlight still blazes, but the ground below is dark.
    case 2: {
      const t600 = at(line, "600 km", 1.24);
      const tBlaze = at(line, "blazes", 4.58);
      const tDark = at(line, "dark", 6.97);
      const swing = easeOut(ramp(st, 0, 1.0));
      const rot = lerp(-24, 0, swing);
      const shift = lerp(260, 0, swing);
      const alt = easeOut(ramp(st, t600 - 0.1, 0.8));
      const blaze = ramp(st, tBlaze - 0.3, 0.6);
      const dark = ramp(st, tDark - 0.2, 0.4);
      const satX = 720;
      const satY = 470 + Math.sin(gt * 1.5) * 6;
      const gY = surfaceY(satX);
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={1100} />
          <g transform={`translate(${shift}, 0) rotate(${rot}, 540, 900)`}>
            <rect x={-200} y={250} width={1400} height={360} fill="url(#e14SunBand)" opacity={0.35 + 0.45 * blaze} />
            <Sun x={-30} y={430} r={86} t={gt} flare={blaze} />
            {[290, 360, 430, 500, 570].map((yy, i) => (
              <Photons key={yy} x1={20} y1={yy} x2={1120} y2={yy + (i - 2) * 6} t={gt} n={9} speed={0.55 + i * 0.05} w0={16} w1={16} op={0.55 + 0.45 * blaze} seed={i * 13} r={4} />
            ))}
            <circle cx={EC.x} cy={EC.y} r={EC.r + 22} fill="none" stroke="#38bdf8" strokeWidth={26} opacity={0.35} filter="url(#e14Blur)" />
            <circle cx={EC.x} cy={EC.y} r={EC.r} fill="url(#e14EarthSide)" />
            {CITY.map((c, i) => (
              <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#fcd34d" opacity={0.45 + 0.3 * Math.sin(gt * 2 + i)} />
            ))}
            {dark > 0.01 ? <ellipse cx={satX} cy={gY + 60} rx={260} ry={90} fill="#000000" opacity={0.45 * dark} filter="url(#e14Blur)" /> : null}
            <line x1={satX} y1={satY + 60} x2={satX} y2={lerp(satY + 60, gY, alt)} stroke={C.cyan} strokeWidth={3} strokeDasharray="10 8" opacity={alt} />
            {alt > 0.01 ? <circle cx={satX} cy={lerp(satY + 60, gY, alt)} r={7} fill={C.cyan} opacity={alt} /> : null}
            <MirrorSat x={satX} y={satY} s={0.55} t={gt} spin={-20} squash={0.42} glint={0.5 * blaze} />
            <Flare x={satX - 30} y={satY - 10} r={70 + 40 * blaze} op={0.3 + 0.6 * blaze} />
          </g>
          <HudPill cx={890} cy={760} label="600 km" accent={C.cyan} opacity={alt} pinTo={{ x: satX + 4, y: 760 }} />
          <HudPill cx={760} cy={220} label="SUNLIT" accent={C.amber} opacity={pop(fps, st, tBlaze) * (1 - dark)} pinTo={{ x: satX, y: satY - 80 }} />
          <HudPill cx={860} cy={1090} label="NIGHT" accent={C.crimson} opacity={pop(fps, st, tDark)} pinTo={{ x: satX, y: gY + 40 }} />
        </g>
      );
    }

    // 3: So where does daylight go once your day is finished? Onto this mirror.
    case 3: {
      const tFin = at(line, "finished", 2.914);
      const tMirror = at(line, "mirror", 4.286);
      const set = easeInOut(ramp(st, 0, tFin + 0.3));
      const sunY = lerp(905, 1065, set);
      const night = set;
      const ray = ramp(st, tFin - 0.4, 0.6);
      const mPop = pop(fps, st, tMirror - 0.1, 12, 170);
      const flare = Math.max(0, 1 - Math.abs(st - tMirror - 0.1) / 0.4);
      const MX = 800;
      const MY = 290;
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1010} fill="url(#e14Dusk)" />
          <rect x={0} y={0} width={1080} height={1010} fill="#030712" opacity={0.72 * night} />
          <Starfield t={gt} ymax={900} op={night} />
          <Sun x={260} y={sunY} r={58} t={gt} op={1 - 0.3 * night} />
          {ray > 0.01 ? (
            <g>
              <line x1={300} y1={985} x2={MX} y2={MY} stroke="#fde68a" strokeWidth={10} opacity={0.25 * ray} filter="url(#e14Blur)" />
              <line x1={300} y1={985} x2={lerp(300, MX, ray)} y2={lerp(985, MY, ray)} stroke="#fef3c7" strokeWidth={3} opacity={0.8 * ray} />
              <Photons x1={300} y1={985} x2={MX} y2={MY} t={gt} n={10} speed={0.8} w0={8} w1={8} op={ray} seed={21} r={5} reach={ray} />
            </g>
          ) : null}
          <circle cx={MX} cy={MY} r={6 + 4 * Math.sin(gt * 6)} fill="#fffbe6" opacity={ray * (1 - mPop)} filter="url(#e14Glow)" />
          {mPop > 0.01 ? <MirrorSat x={MX} y={MY} s={0.6 * mPop} t={gt} spin={-14} squash={0.48} glint={flare * 0.6} /> : null}
          <Flare x={MX - 20} y={MY - 10} r={120} op={flare} />
          {/* ground */}
          <rect x={0} y={1000} width={1080} height={920} fill="#0d1410" />
          <rect x={0} y={996} width={1080} height={10} fill="#f3a75c" opacity={0.35 * (1 - night)} filter="url(#e14SoftBlur)" />
          <path d="M 0 1010 Q 200 990 420 1004 T 1080 998 L 1080 1920 L 0 1920 Z" fill="#101a14" />
          {/* house with rooftop panels */}
          <g>
            <rect x={600} y={880} width={400} height={240} fill="#2b2a33" />
            <polygon points="570,884 1030,884 930,740 670,740" fill="#4a3b33" stroke="#1f1a17" strokeWidth={3} />
            {[0, 1, 2, 3].map((k) => (
              <polygon key={k} points={`${700 + k * 54},${760} ${748 + k * 54},${760} ${758 + k * 56},${860} ${698 + k * 56},${860}`} fill="url(#e14Cell)" stroke="#475569" strokeWidth={2} />
            ))}
            {[650, 900].map((wx) => (
              <g key={wx}>
                <rect x={wx} y={940} width={60} height={70} fill="#111827" />
                <rect x={wx} y={940} width={60} height={70} fill="#fbbf24" opacity={0.85 * night} />
              </g>
            ))}
            <rect x={775} y={980} width={56} height={140} fill="#3f2d22" />
          </g>
          <Person x={470} y={1110} s={0.62} suit="#475569" legs="#1e293b" />
          <HudPill cx={260} cy={830} label="DAY OVER" accent={C.crimson} opacity={pop(fps, st, tFin)} pinTo={{ x: 260, y: 990 }} />
          <HudPill cx={760} cy={130} label="STILL SUNLIT" accent={C.amber} opacity={mPop} pinTo={{ x: MX, y: MY - 70 }} />
        </g>
      );
    }

    // 4: It tilts and flings that beam back down onto the panels.
    case 4: {
      const tTilt = at(line, "tilts", 0.184);
      const tFling = at(line, "flings", 0.922);
      const tPanels = at(line, "panels", 3.597);
      const tilt = easeInOut(ramp(st, tTilt, 0.7));
      const spin = lerp(-30, 8, tilt);
      const squash = lerp(0.28, 0.55, tilt);
      const beam = easeOut(ramp(st, tFling, 0.7));
      const lit = easeOut(ramp(st, tFling + 0.5, 1.0));
      const panelsK = pop(fps, st, tPanels - 0.2);
      const MX = 560;
      const MY = 330 + Math.sin(gt * 1.5) * 6;
      const gx = 420;
      const gy = 1000;
      const cy = lerp(MY + 40, gy, beam);
      const cx = lerp(MX, gx, beam);
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={700} />
          <Sun x={1060} y={100} r={58} t={gt} />
          <Photons x1={1030} y1={120} x2={MX + 10} y2={MY} t={gt} n={14} speed={0.9} w0={24} w1={60} op={1} seed={31} />
          <NightGround y={700} t={gt} />
          <SolarFarm y0={740} y1={1220} lights={[{ x: gx, y: gy, r: 330, k: lit }]} />
          {/* inverter + cable with electron flow */}
          <rect x={860} y={700} width={120} height={150} rx={8} fill="url(#e14SteelLight)" stroke="#334155" strokeWidth={3} filter="url(#e14Shadow)" />
          <rect x={880} y={720} width={80} height={20} rx={4} fill="#0f172a" />
          <rect x={883} y={723} width={74 * lit} height={14} rx={3} fill={C.emerald} />
          <path d="M 600 930 Q 760 900 920 850" fill="none" stroke="#111827" strokeWidth={10} />
          {lit > 0.05
            ? Array.from({ length: 8 }).map((_, i) => {
                const u = (gt * 0.8 + i / 8) % 1;
                const px = (1 - u) * (1 - u) * 600 + 2 * (1 - u) * u * 760 + u * u * 920;
                const py = (1 - u) * (1 - u) * 930 + 2 * (1 - u) * u * 900 + u * u * 850;
                return <circle key={i} cx={px} cy={py} r={6} fill={C.cyan} opacity={lit} filter="url(#e14Glow)" />;
              })
            : null}
          <Beam x={MX} y={MY + 40} w0={200} cx={cx} cy={cy} rx={lerp(60, 280, beam)} op={beam * 0.95} spot={beam} />
          {beam > 0.05 ? <Photons x1={MX} y1={MY + 40} x2={gx} y2={gy - 20} t={gt} n={14} speed={0.9} w0={60} w1={420} op={beam} seed={41} reach={beam} /> : null}
          <MirrorSat x={MX} y={MY} s={1.05} t={gt} spin={spin} squash={squash} glint={0.4 * Math.max(0, 1 - Math.abs(st - tFling - 0.1) / 0.3)} />
          <Flare x={MX + 30} y={MY - 20} r={100} op={0.4 + 0.5 * beam} />
          <HudPill cx={200} cy={180} label="TILT" accent={C.cyan} opacity={pop(fps, st, tTilt)} pinTo={{ x: MX - 190, y: MY - 20 }} />
          <HudPill cx={860} cy={620} label="POWER ON" accent={C.emerald} opacity={panelsK} scale={0.9 + 0.1 * panelsK} pinTo={{ x: 920, y: 700 }} />
        </g>
      );
    }

    // 5: The first test craft, EARENDIL-1, is built to carry it.
    case 5: {
      const tEar = at(line, "earendil", 1.534);
      const tCarry = at(line, "carry", 3.518);
      const plate = pop(fps, st, tEar - 0.1);
      const dep = easeOut(ramp(st, tCarry - 0.35, 0.9));
      const BX = 560;
      const BY = 800;
      return (
        <g>
          <rect x={0} y={0} width={1080} height={870} fill="url(#e14Wall)" />
          {[150, 450, 750].map((lx) => (
            <g key={lx}>
              <rect x={lx} y={40} width={200} height={34} rx={6} fill="#f8fafc" />
              <rect x={lx - 40} y={20} width={280} height={90} fill="#ffffff" opacity={0.25} filter="url(#e14Blur)" />
            </g>
          ))}
          <rect x={0} y={760} width={1080} height={16} fill="#2563eb" opacity={0.7} />
          {Array.from({ length: 12 }).map((_, k) => (
            <rect key={k} x={k * 92 + 12} y={190} width={6} height={560} fill="#8d9aa8" opacity={0.35} />
          ))}
          <rect x={0} y={870} width={1080} height={1050} fill="url(#e14Floor)" />
          {Array.from({ length: 13 }).map((_, k) => (
            <line key={k} x1={540 + (k - 6) * 60} y1={870} x2={540 + (k - 6) * 300} y2={1920} stroke="#9aa5b1" strokeWidth={2} opacity={0.6} />
          ))}
          {[900, 950, 1020, 1110, 1230].map((yy) => (
            <line key={yy} x1={0} y1={yy} x2={1080} y2={yy} stroke="#9aa5b1" strokeWidth={2} opacity={0.6} />
          ))}
          {/* integration stand */}
          <ellipse cx={BX} cy={1060} rx={260} ry={26} fill="#000000" opacity={0.3} />
          <polygon points={`${BX - 90},${BY + 90} ${BX + 90},${BY + 90} ${BX + 130},1050 ${BX - 130},1050`} fill="url(#e14SteelDark)" stroke="#1f2937" strokeWidth={3} />
          <rect x={BX - 150} y={1030} width={300} height={28} rx={6} fill="#475569" />
          <MirrorSat
            x={BX}
            y={BY}
            s={2.0}
            t={gt}
            spin={0}
            squash={0.45}
            deploy={dep}
            mscale={0.72}
            my={-200 * dep}
            name="EARENDIL-1"
            plate={plate}
            roll={1 - dep}
            glint={0.3 * Math.max(0, 1 - Math.abs(st - tCarry - 0.6) / 0.3)}
          />
          {dep > 0.01 && dep < 0.999 ? (
            <g opacity={1 - dep}>
              {Array.from({ length: 8 }).map((_, i) => (
                <circle key={i} cx={BX + (hash(i + 70) - 0.5) * 600 * dep} cy={BY - 400 * dep + (hash(i + 80) - 0.5) * 200} r={4} fill="#fffbe6" filter="url(#e14Glow)" />
              ))}
            </g>
          ) : null}
          <Person x={130} y={1130} s={1.75} suit="#f1f5f9" legs="#e2e8f0" hood armUp={0.25 * dep} />
          <HudPill cx={860} cy={1090} label="TEST CRAFT" accent={C.amber} opacity={plate} pinTo={{ x: BX + 90, y: BY + 30 }} />
        </g>
      );
    }

    // 6: So you'd aim it at one rooftop, like a laser pointer.
    // 7: But here's the twist.
    case 6:
    case 7: {
      const twist = lineIndex === 7;
      const tRoof = at(line, "rooftop", 1.6);
      const tLaser = at(line, "laser", 2.9);
      const tTwist = at(line, "twist", 1.323);
      const T = NEIGH_TARGET;
      const roofK = twist ? 1 : pop(fps, st, tRoof - 0.1);
      const slide = twist ? 1 : easeOut(ramp(st, tLaser - 0.6, 0.6));
      const laser = twist ? 1 : ramp(st, tLaser, 0.2);
      const bloom = twist ? easeOut(ramp(st, tTwist - 0.15, 0.7)) : 0;
      const shakeK = twist ? (st > tTwist - 0.1 ? 1 - ramp(st, tTwist, 0.6) : 0) : 0;
      const shake = shakeK * Math.sin(gt * 70) * 12;
      const wob = twist ? Math.sin(gt * 9) * 6 * (1 - bloom) : 0;
      const spotR = lerp(46, 300, bloom);
      const MX = 830;
      const MY = 210 + Math.sin(gt * 1.4) * 5;
      const ox = 140;
      const oy = 1110;
      const ang = (Math.atan2(T.y - oy, T.x - ox) * 180) / Math.PI;
      const tip = { x: ox + Math.cos((ang * Math.PI) / 180) * 176, y: oy + Math.sin((ang * Math.PI) / 180) * 176 };
      const flash = twist ? Math.max(0, 1 - Math.abs(st - tTwist) / 0.18) : 0;
      return (
        <g transform={`translate(${shake}, ${shake * 0.4})`}>
          <rect x={-40} y={-40} width={1160} height={2000} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={540} />
          <Neighborhood houses={NEIGH} y0={540} lightX={T.x} lightY={T.y + 40} lightR={spotR * 1.4} lightK={0.4 + 0.6 * bloom} />
          <Beam x={MX} y={MY + 30} w0={30} cx={T.x + wob} cy={T.y} rx={spotR * 0.6} op={0.85} spot={0} />
          <ellipse cx={T.x + wob} cy={T.y} rx={spotR} ry={spotR * 0.55} fill="url(#e14SpotGlow)" opacity={0.95} />
          <MirrorSat x={MX} y={MY} s={0.42} t={gt} spin={-24} squash={0.45} />
          <Flare x={MX - 10} y={MY} r={60} op={0.7} />
          {laser > 0.01 ? (
            <g opacity={laser}>
              <line x1={tip.x} y1={tip.y} x2={T.x} y2={T.y} stroke="#ef4444" strokeWidth={10} opacity={0.3} filter="url(#e14Blur)" />
              <line x1={tip.x} y1={tip.y} x2={T.x} y2={T.y} stroke="url(#e14Laser)" strokeWidth={3.5} />
              <circle cx={T.x} cy={T.y} r={9} fill="#fee2e2" filter="url(#e14Glow)" />
              <circle cx={T.x} cy={T.y} r={28} fill="url(#e14RedHalo)" />
            </g>
          ) : null}
          <LaserHand ox={ox} oy={oy} ang={ang} slide={slide} />
          {flash > 0.01 ? <rect x={-40} y={-40} width={1160} height={2000} fill="#fffbe6" opacity={0.35 * flash} /> : null}
          <HudPill
            cx={780}
            cy={560}
            label="1 ROOF"
            accent={twist ? (bloom > 0.3 ? C.crimson : C.emerald) : C.emerald}
            opacity={roofK}
            scale={0.9 + 0.1 * roofK + (twist ? 0.08 * Math.abs(Math.sin(gt * 8)) * bloom : 0)}
            pinTo={{ x: T.x + 20, y: T.y - 30 }}
          />
          {twist ? <HudPill cx={300} cy={180} label="SPREADING" accent={C.amber} opacity={pop(fps, st, tTwist + 0.1)} pinTo={{ x: T.x - spotR * 0.7, y: T.y - spotR * 0.3 }} /> : null}
        </g>
      );
    }

    // 8: The sun is a disc 0.5° wide, so every bounced ray fans out.
    case 8: {
      const tDisc = at(line, "disc", 0.986);
      const tBounce = at(line, "bounced", 3.549);
      const tFans = at(line, "fans", 4.535);
      const disc = pop(fps, st, tDisc - 0.1);
      const bounce = easeOut(ramp(st, tBounce - 0.2, 0.6));
      const fan = easeOut(ramp(st, tFans - 0.25, 0.9));
      const S = { x: 230, y: 280, r: 150 };
      const M = { x: 730, y: 640 };
      const dx = M.x - S.x;
      const dy = M.y - S.y;
      const L = Math.hypot(dx, dy);
      const px = -dy / L;
      const py = dx / L;
      const G = 1150;
      const w = lerp(30, 640, fan);
      const baseX = 600;
      const rays = [-1, -0.5, 0, 0.5, 1];
      const cols = ["#fde047", "#fcd34d", "#fef3c7", "#fbbf24", "#fb923c"];
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={1080} op={0.6} />
          <NightGround y={1100} t={gt} />
          <Sun x={S.x} y={S.y} r={S.r} t={gt} flare={0.3 * disc} />
          {disc > 0.01 ? (
            <circle cx={S.x} cy={S.y} r={S.r + 12} fill="none" stroke={C.amber} strokeWidth={5} strokeDasharray="14 10" opacity={disc} transform={`rotate(${gt * 20}, ${S.x}, ${S.y})`} />
          ) : null}
          {rays.map((v, i) => {
            const sx = S.x + px * v * S.r * 0.92;
            const sy = S.y + py * v * S.r * 0.92;
            return (
              <g key={i}>
                <line x1={sx} y1={sy} x2={M.x} y2={M.y} stroke={cols[i]} strokeWidth={3} opacity={0.75} />
                <Photons x1={sx} y1={sy} x2={M.x} y2={M.y} t={gt} n={4} speed={0.7} w0={0} w1={0} color={cols[i]} r={5} seed={i * 17} />
              </g>
            );
          })}
          {fan > 0.01 ? (
            <polygon points={`${M.x - 8},${M.y + 10} ${M.x + 8},${M.y + 10} ${baseX + w / 2},${G} ${baseX - w / 2},${G}`} fill="url(#e14Beam)" opacity={0.5 * fan} />
          ) : null}
          {rays.map((v, i) => {
            const ex = baseX + (-v * w) / 2;
            const x2 = lerp(M.x, ex, bounce);
            const y2 = lerp(M.y, G, bounce);
            return bounce > 0.01 ? (
              <g key={`r${i}`}>
                <line x1={M.x} y1={M.y} x2={x2} y2={y2} stroke={cols[i]} strokeWidth={3} opacity={0.9} />
                <Photons x1={M.x} y1={M.y} x2={ex} y2={G} t={gt} n={4} speed={0.7} w0={0} w1={0} color={cols[i]} r={5} seed={i * 23 + 5} reach={bounce} />
              </g>
            ) : null;
          })}
          <ellipse cx={baseX} cy={G} rx={Math.max(20, w / 2)} ry={Math.max(8, w / 7)} fill="url(#e14SpotGlow)" opacity={0.4 + 0.5 * bounce} />
          <MirrorSat x={M.x} y={M.y} s={0.62} t={gt} spin={-24} squash={0.4} glint={0.4 * Math.max(0, 1 - Math.abs(st - tBounce) / 0.3)} />
          <HudPill cx={S.x + 20} cy={S.y + S.r + 70} label="0.5° WIDE" accent={C.amber} opacity={disc} scale={0.9 + 0.1 * disc} pinTo={{ x: S.x, y: S.y + S.r + 8 }} />
          <HudPill cx={900} cy={1030} label="FANS OUT" accent={C.gold} opacity={pop(fps, st, tFans)} pinTo={{ x: baseX + w / 2 - 20, y: G - 10 }} />
        </g>
      );
    }

    // 9: From 600 km, that cone lands at least 5 km across.
    case 9: {
      const t600 = at(line, "600 km", 0.335);
      const tCone = at(line, "cone", 2.511);
      const tFive = at(line, "5 km", 4.2);
      const tAcross = at(line, "across", 5.023);
      const dimV = easeOut(ramp(st, t600 - 0.1, 0.8));
      const cone = easeOut(ramp(st, tCone - 0.3, Math.max(0.6, tFive - tCone + 0.3)));
      const final = ramp(st, tAcross - 0.2, 0.3);
      const MX = 540;
      const MY = 200 + Math.sin(gt * 1.3) * 5;
      const GY = 1060;
      const rx = lerp(24, 380, cone);
      const km = 5 * cone;
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={980} />
          <NightGround y={960} t={gt} />
          <Neighborhood houses={FAR_TOWN} y0={960} ground={false} lightX={MX} lightY={GY + 20} lightR={rx * 1.1} lightK={0.3 + 0.7 * cone} trees={false} />
          <Photons x1={1060} y1={60} x2={MX} y2={MY} t={gt} n={10} speed={0.9} w0={20} w1={30} seed={61} />
          <Beam x={MX} y={MY + 20} w0={24} cx={MX} cy={GY} rx={rx} op={0.9} />
          <Photons x1={MX} y1={MY + 20} x2={MX} y2={GY} t={gt} n={16} speed={0.8} w0={10} w1={rx * 1.8} seed={71} r={4} />
          <MirrorSat x={MX} y={MY} s={0.38} t={gt} spin={-10} squash={0.45} />
          <Flare x={MX} y={MY} r={60} op={0.7} />
          {/* vertical dimension */}
          <g opacity={dimV}>
            <line x1={150} y1={MY} x2={150} y2={lerp(MY, GY, dimV)} stroke={C.cyan} strokeWidth={3} />
            <line x1={130} y1={MY} x2={170} y2={MY} stroke={C.cyan} strokeWidth={3} />
            <line x1={130} y1={GY} x2={170} y2={GY} stroke={C.cyan} strokeWidth={3} opacity={dimV > 0.95 ? 1 : 0} />
            <line x1={170} y1={MY} x2={MX - 70} y2={MY} stroke={C.cyan} strokeWidth={1.5} strokeDasharray="4 8" opacity={0.6} />
          </g>
          {/* horizontal dimension */}
          {cone > 0.05 ? (
            <g opacity={cone}>
              <line x1={MX - rx} y1={GY + 70} x2={MX + rx} y2={GY + 70} stroke={C.amber} strokeWidth={3} />
              <line x1={MX - rx} y1={GY + 52} x2={MX - rx} y2={GY + 88} stroke={C.amber} strokeWidth={3} />
              <line x1={MX + rx} y1={GY + 52} x2={MX + rx} y2={GY + 88} stroke={C.amber} strokeWidth={3} />
            </g>
          ) : null}
          <HudPill cx={150} cy={620} label="600 km" accent={C.cyan} opacity={dimV} />
          <HudPill
            cx={MX}
            cy={GY + 70}
            label={final > 0.5 ? "5+ km" : `${km.toFixed(1)} km`}
            accent={C.amber}
            opacity={cone > 0.05 ? 1 : 0}
            scale={1 + 0.1 * Math.max(0, 1 - Math.abs(st - tAcross) / 0.25)}
          />
        </g>
      );
    }

    // 10: You just lit a whole town, not one roof.
    case 10: {
      const tTown = at(line, "town", 1.769);
      const tRoof = at(line, "roof", 2.809);
      const spread = easeOut(ramp(st, 0, Math.max(0.6, tTown)));
      const r = lerp(140, 470, spread);
      const strike = ramp(st, tRoof, 0.35);
      const T = TOWN_TARGET;
      return (
        <g>
          <TopTown cx={TOWN_CENTER.x} cy={TOWN_CENTER.y} r={r} k={1} t={gt} />
          <rect x={T.x - T.w / 2 - 10} y={T.y - T.h / 2 - 10} width={T.w + 20} height={T.h + 20} rx={8} fill="none" stroke={C.emerald} strokeWidth={5} filter="url(#e14Glow)" opacity={1 - 0.5 * strike} />
          <HudPill cx={820} cy={180} label="1 ROOF" accent={C.emerald} strike={strike} pinTo={{ x: T.x + T.w / 2 + 6, y: T.y - T.h / 2 }} />
          <HudPill cx={540} cy={1110} label="WHOLE TOWN" accent={C.amber} opacity={pop(fps, st, tTown)} pinTo={{ x: TOWN_CENTER.x, y: TOWN_CENTER.y + r * 0.9 }} />
        </g>
      );
    }

    // 11: That glow spills into the night sky — why astronomers are pushing back.
    case 11: {
      const tGlow = at(line, "glow", 0.353);
      const tAstro = at(line, "astronomers", 2.997);
      const tPush = at(line, "pushing", 4.231);
      const glow = easeOut(ramp(st, tGlow, 1.8));
      const push = easeInOut(ramp(st, tPush - 0.1, 0.7));
      const astro = pop(fps, st, tAstro - 0.1);
      const streakX = lerp(-100, 1200, ((st * 0.18) % 1));
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <ellipse cx={420} cy={480} rx={700} ry={130} fill="url(#e14MilkyWay)" transform="rotate(-32, 420, 480)" />
          <Starfield t={gt} ymax={1000} hazeX={880} hazeY={820} haze={glow} />
          <ellipse cx={880} cy={900} rx={780 * glow + 10} ry={560 * glow + 10} fill="url(#e14AmberHalo)" opacity={0.85 * glow} />
          <line x1={streakX - 220} y1={300 + streakX * 0.12} x2={streakX} y2={300 + streakX * 0.12 - 26} stroke="#fffbe6" strokeWidth={4} opacity={0.7} strokeLinecap="round" filter="url(#e14Glow)" />
          <path d="M 0 990 Q 260 900 520 960 T 1080 940 L 1080 1920 L 0 1920 Z" fill="url(#e14Hill)" />
          <Observatory x={330} y={985} slit={1 - push} scope={1 - push} />
          <Person x={620} y={1000} s={0.72} suit="#1e293b" legs="#0f172a" armUp={astro * (1 - push * 0.6)} />
          {Array.from({ length: 10 }).map((_, i) => (
            <circle key={i} cx={760 + hash(i + 7000) * 320} cy={950 + hash(i + 7100) * 40} r={3} fill="#fcd34d" opacity={0.6 + 0.4 * glow} />
          ))}
          <HudPill cx={820} cy={560} label="SKY GLOW" accent={C.amber} opacity={pop(fps, st, tGlow + 0.2)} pinTo={{ x: 880, y: 760 }} />
          <HudPill cx={300} cy={560} label="PUSHBACK" accent={C.crimson} opacity={pop(fps, st, tPush)} pinTo={{ x: 330, y: 690 }} />
        </g>
      );
    }

    // 12: Each mirror also streaks overhead in minutes, dragging its patch away.
    case 12: {
      const tStreak = at(line, "streaks", 1.213);
      const tDrag = at(line, "dragging", 3.292);
      const move = easeIn(ramp(st, tStreak - 0.4, 3.8));
      const satX = lerp(540, 1240, move);
      const satY = 300;
      const patchX = satX;
      const patchY = 780;
      const speed = move > 0 && move < 1 ? 1 : 0;
      const farm: React.ReactNode[] = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 4; c++) {
          const x = 380 + c * 82;
          const y = 650 + r * 30;
          const I = clamp01(1 - Math.hypot((x + 36 - patchX) / 230, (y - patchY) / 150));
          farm.push(
            <g key={`${r}-${c}`}>
              <rect x={x} y={y} width={72} height={20} fill="url(#e14Cell)" stroke="#3b4d72" strokeWidth={1.2} />
              {I > 0.01 ? <rect x={x} y={y} width={72} height={20} fill="#7dd3fc" opacity={0.75 * I} /> : null}
            </g>,
          );
        }
      }
      const farmDark = ramp(st, tDrag, 0.4);
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Field)" />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={hash(i + 8000) * 900} y={hash(i + 8100) * 1100} width={140 + hash(i + 8200) * 200} height={90 + hash(i + 8300) * 160} fill={i % 2 ? "#13261a" : "#1a2414"} opacity={0.8} />
          ))}
          <rect x={0} y={560} width={1080} height={36} fill="#1a1e22" />
          <rect x={330} y={0} width={30} height={1920} fill="#1a1e22" />
          <rect x={360} y={636} width={366} height={290} fill="#0b1020" stroke="#334155" strokeWidth={2} />
          {farm}
          <ellipse cx={patchX} cy={patchY} rx={250} ry={160} fill="url(#e14SpotGlow)" opacity={0.85} />
          <line x1={satX} y1={satY + 30} x2={patchX} y2={patchY} stroke="#fde68a" strokeWidth={14} opacity={0.18} filter="url(#e14Blur)" />
          {speed ? (
            <line x1={satX - 380} y1={satY} x2={satX - 40} y2={satY} stroke="#e0f2fe" strokeWidth={10} opacity={0.4} strokeLinecap="round" filter="url(#e14Blur)" />
          ) : null}
          {speed ? (
            <ellipse cx={patchX - 260} cy={patchY} rx={260} ry={150} fill="url(#e14SpotGlow)" opacity={0.25} />
          ) : null}
          <MirrorSat x={satX} y={satY} s={0.48} t={gt} spin={0} squash={0.9} />
          <HudPill cx={420} cy={160} label="7.6 km/s" accent={C.cyan} opacity={pop(fps, st, tStreak)} pinTo={{ x: Math.min(1040, satX), y: satY - 60 }} />
          <HudPill cx={540} cy={1040} label="FARM: DARK" accent={C.crimson} opacity={pop(fps, st, tDrag + 0.2) * farmDark} pinTo={{ x: 540, y: 930 }} />
        </g>
      );
    }

    // 13: So for steady light, the company wants about 4,000 mirrors.
    case 13: {
      const tSteady = at(line, "steady", 0.443);
      const tK = at(line, "4,000", 3.191);
      const cK = easeOut(ramp(st, tK - 0.35, 1.3));
      const count = Math.max(1, Math.round(lerp(1, 4000, cK)));
      const totalDots = ORBITS.reduce((a, o) => a + o.n, 0);
      const visible = Math.max(1, Math.round((totalDots * count) / 4000));
      const steady = pop(fps, st, tSteady);
      const back: React.ReactNode[] = [];
      const front: React.ReactNode[] = [];
      let idx = 0;
      ORBITS.forEach((o, j) => {
        const rot = (o.rot * Math.PI) / 180;
        for (let k = 0; k < o.n; k++) {
          const order = j + k * ORBITS.length;
          const a = o.ph + (k / o.n) * Math.PI * 2 + gt * o.speed * 2;
          const lx = Math.cos(a) * o.rx;
          const ly = Math.sin(a) * o.ry;
          const x = GLOBE.x + lx * Math.cos(rot) - ly * Math.sin(rot);
          const y = GLOBE.y + lx * Math.sin(rot) + ly * Math.cos(rot);
          if (order >= visible) continue;
          const isFront = visible === 1 ? true : Math.sin(a) > 0;
          const big = visible === 1 ? 2.6 : 1;
          const el = (
            <g key={`${j}-${k}`}>
              {visible === 1 ? <circle cx={x} cy={y} r={46} fill="url(#e14SpotGlow)" opacity={0.6 + 0.3 * Math.sin(gt * 5)} /> : null}
              <rect x={x - 7 * big} y={y - 7 * big} width={14 * big} height={14 * big} fill="url(#e14Foil)" transform={`rotate(45, ${x}, ${y})`} opacity={isFront ? 1 : 0.4} />
              {isFront ? <circle cx={x} cy={y} r={10 * big} fill="url(#e14SpotGlow)" /> : null}
            </g>
          );
          (isFront ? front : back).push(el);
          idx++;
        }
      });
      void idx;
      return (
        <g>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#e14Space)" />
          <Starfield t={gt} ymax={1200} />
          <Sun x={-20} y={300} r={60} t={gt} />
          {ORBITS.map((o, j) => (
            <ellipse key={j} cx={GLOBE.x} cy={GLOBE.y} rx={o.rx} ry={o.ry} fill="none" stroke="#93c5fd" strokeWidth={1.5} opacity={0.25} transform={`rotate(${o.rot}, ${GLOBE.x}, ${GLOBE.y})`} />
          ))}
          {back}
          <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r + 18} fill="none" stroke="#38bdf8" strokeWidth={22} opacity={0.35} filter="url(#e14Blur)" />
          <circle cx={GLOBE.x} cy={GLOBE.y} r={GLOBE.r} fill="url(#e14Globe)" />
          {GLOBE_CITIES.map((c, i) => (
            <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#fcd34d" opacity={0.5 + 0.3 * Math.sin(gt * 2 + i)} />
          ))}
          {Array.from({ length: Math.min(10, Math.floor(1 + 9 * cK)) }).map((_, i) => (
            <circle key={i} cx={GLOBE.x + 40 + hash(i + 9000) * 200} cy={GLOBE.y - 120 + hash(i + 9100) * 260} r={18} fill="url(#e14SpotGlow)" opacity={i === 0 ? 0.4 + 0.5 * Math.abs(Math.sin(gt * 4)) * (1 - cK) + 0.5 * cK : cK} />
          ))}
          {front}
          <HudPill cx={540} cy={1100} label={count <= 1 ? "1 MIRROR" : `MIRRORS: ${fmtNum(count)}`} accent={C.amber} opacity={Math.max(steady, cK)} scale={1 + 0.08 * Math.max(0, 1 - Math.abs(st - tK) / 0.3)} />
        </g>
      );
    }

    // 14: No bulb anywhere — just the sun, bounced back.
    default:
      return hookScene(line, st, gt, fps, true);
  }
}

export const EpisodeE14: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();
  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const enter = spring({ frame: Math.max(0, Math.round(sceneTime * fps)), fps, config: { damping: 16, stiffness: 180 } });
        const scale = 0.985 + 0.015 * enter;
        return (
          <svg
            viewBox="0 0 1080 1920"
            width={1080}
            height={1920}
            preserveAspectRatio="xMidYMid slice"
            style={{ width: "100%", height: "100%", display: "block", transform: `scale(${scale.toFixed(4)})`, transformOrigin: "center 45%" }}
          >
            <Defs />
            {renderSceneVisual(lineIndex, line, sceneTime, globalTime, fps)}
            <CaptionBand />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e14",
  component: EpisodeE14,
  flags: { progress: true, chapters: true },
};

export default def;
