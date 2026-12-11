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

/** Piecewise-linear keyframes [[t, v], ...]. */
function keys(t: number, k: [number, number][]): number {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const u = (t - k[i - 1][0]) / Math.max(0.001, k[i][0] - k[i - 1][0]);
      return lerp(k[i - 1][1], k[i][1], easeInOut(u));
    }
  }
  return k[k.length - 1][1];
}

/* ------------------------------------------------------------------ */
/* Defs                                                                */
/* ------------------------------------------------------------------ */

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="e13Sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="960">
      <stop offset="0%" stopColor="#0b1d36" />
      <stop offset="40%" stopColor="#2f5a85" />
      <stop offset="78%" stopColor="#d98f55" />
      <stop offset="100%" stopColor="#f5cf94" />
    </linearGradient>
    <linearGradient id="e13Dirt" gradientUnits="userSpaceOnUse" x1="0" y1="860" x2="0" y2="1920">
      <stop offset="0%" stopColor="#8a6a45" />
      <stop offset="35%" stopColor="#5e4329" />
      <stop offset="100%" stopColor="#241810" />
    </linearGradient>
    <linearGradient id="e13Grass" gradientUnits="userSpaceOnUse" x1="0" y1="1180" x2="0" y2="1920">
      <stop offset="0%" stopColor="#56702e" />
      <stop offset="100%" stopColor="#1c2a10" />
    </linearGradient>
    <linearGradient id="e13Asphalt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2c2f33" />
      <stop offset="100%" stopColor="#3f4348" />
    </linearGradient>
    <linearGradient id="e13AsphaltDeep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3a3d42" />
      <stop offset="40%" stopColor="#232528" />
      <stop offset="100%" stopColor="#0c0d0e" />
    </linearGradient>
    <linearGradient id="e13SteelLight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f4f6f8" />
      <stop offset="45%" stopColor="#cfd5db" />
      <stop offset="100%" stopColor="#8b949d" />
    </linearGradient>
    <linearGradient id="e13SteelDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#77808a" />
      <stop offset="100%" stopColor="#353b42" />
    </linearGradient>
    <linearGradient id="e13Bucket" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fb923c" />
      <stop offset="55%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#7c2d12" />
    </linearGradient>
    <linearGradient id="e13CarRed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fca5a5" />
      <stop offset="22%" stopColor="#ef4444" />
      <stop offset="70%" stopColor="#b91c1c" />
      <stop offset="100%" stopColor="#5f1111" />
    </linearGradient>
    <linearGradient id="e13Glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="55%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <radialGradient id="e13Tyre" cx="0.5" cy="0.45" r="0.55">
      <stop offset="0%" stopColor="#3a3a3c" />
      <stop offset="80%" stopColor="#1a1a1b" />
      <stop offset="100%" stopColor="#0a0a0b" />
    </radialGradient>
    <linearGradient id="e13Rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="45%" stopColor="#a3adb9" />
      <stop offset="100%" stopColor="#3f4753" />
    </linearGradient>
    <linearGradient id="e13Concrete" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ddd7cb" />
      <stop offset="100%" stopColor="#938c80" />
    </linearGradient>
    <radialGradient id="e13GaugeFace" cx="0.5" cy="0.4" r="0.65">
      <stop offset="0%" stopColor="#fffdf6" />
      <stop offset="80%" stopColor="#e9e3d3" />
      <stop offset="100%" stopColor="#c9c1ad" />
    </radialGradient>
    <linearGradient id="e13Bezel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f1f5f9" />
      <stop offset="40%" stopColor="#8d97a3" />
      <stop offset="100%" stopColor="#2d333b" />
    </linearGradient>
    <linearGradient id="e13PlanDirt" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stopColor="#6e5234" />
      <stop offset="60%" stopColor="#57402a" />
      <stop offset="100%" stopColor="#2c2016" />
    </linearGradient>
    <linearGradient id="e13Soil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7a5634" />
      <stop offset="100%" stopColor="#2e1f12" />
    </linearGradient>
    <linearGradient id="e13Gravel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7d7569" />
      <stop offset="100%" stopColor="#4d473f" />
    </linearGradient>

    <radialGradient id="e13Sun" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fffbe8" stopOpacity={1} />
      <stop offset="25%" stopColor="#fde68a" stopOpacity={0.75} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e13AmberHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e13RedHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecaca" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#ef4444" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e13GreenHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#dcfce7" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#22c55e" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e13CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ecfeff" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e13DustPuff" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e8cfa4" stopOpacity={0.8} />
      <stop offset="60%" stopColor="#b8946a" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#b8946a" stopOpacity={0} />
    </radialGradient>

    <linearGradient id="e13CaptionBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#02040a" stopOpacity={0} />
      <stop offset="28%" stopColor="#02040a" stopOpacity={0.6} />
      <stop offset="72%" stopColor="#02040a" stopOpacity={0.6} />
      <stop offset="100%" stopColor="#02040a" stopOpacity={0.15} />
    </linearGradient>

    <filter id="e13Shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#000000" floodOpacity="0.55" />
    </filter>
    <filter id="e13Glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="e13Blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
  </defs>
);

const CaptionBand: React.FC = () => <rect x={0} y={1170} width={1080} height={420} fill="url(#e13CaptionBand)" />;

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
      <rect x={sx - w / 2} y={sy - h / 2} width={w} height={h} rx={26} fill="rgba(7, 13, 28, 0.88)" stroke={accent} strokeWidth={2.5} filter="url(#e13Shadow)" />
      <text x={sx} y={sy + 9} textAnchor="middle" fill={accent} fontSize={24} fontWeight={900} letterSpacing="0.04em" fontFamily={SVG_FONT}>
        {label}
      </text>
      {strike > 0.01 ? (
        <line x1={sx - w / 2 + 10} y1={sy + 2} x2={sx - w / 2 + 10 + (w - 20) * clamp01(strike)} y2={sy - 2} stroke={C.crimson} strokeWidth={6} strokeLinecap="round" />
      ) : null}
    </g>
  );
};

/** Analog ground-pressure gauge, 0..3 kg/cm². */
function gaugeAng(v: number) {
  return -135 + (Math.max(0, Math.min(3, v)) / 3) * 270;
}
function polar(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return { x: cx + Math.sin(a) * r, y: cy - Math.cos(a) * r };
}

const Gauge: React.FC<{
  cx: number;
  cy: number;
  r: number;
  val: number;
  label: string;
  accent: string;
  halo: string;
  t: number;
  glow?: number;
  op?: number;
}> = ({ cx, cy, r, val, label, accent, halo, t, glow = 0, op = 1 }) => {
  if (op <= 0.01) return null;
  const needle = gaugeAng(val) + (val > 0.05 ? Math.sin(t * 23) * 0.9 : 0);
  const a0 = polar(cx, cy, r * 0.93, -135);
  const a1 = polar(cx, cy, r * 0.93, needle);
  const large = needle + 135 > 180 ? 1 : 0;
  const lw = Math.max(150, label.length * 16 + 50);
  return (
    <g opacity={op}>
      {glow > 0.01 ? <circle cx={cx} cy={cy} r={r * 1.75} fill={`url(#${halo})`} opacity={glow} /> : null}
      <circle cx={cx} cy={cy} r={r + 15} fill="url(#e13Bezel)" filter="url(#e13Shadow)" />
      <circle cx={cx} cy={cy} r={r} fill="url(#e13GaugeFace)" stroke="#475569" strokeWidth={3} />
      {val > 0.03 ? (
        <path d={`M ${a0.x} ${a0.y} A ${r * 0.93} ${r * 0.93} 0 ${large} 1 ${a1.x} ${a1.y}`} fill="none" stroke={accent} strokeWidth={r * 0.08} strokeLinecap="round" opacity={0.9} />
      ) : null}
      {Array.from({ length: 13 }).map((_, k) => {
        const v = k * 0.25;
        const major = k % 4 === 0;
        const p0 = polar(cx, cy, r * (major ? 0.68 : 0.77), gaugeAng(v));
        const p1 = polar(cx, cy, r * 0.86, gaugeAng(v));
        const pl = polar(cx, cy, r * 0.52, gaugeAng(v));
        return (
          <g key={k}>
            <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="#1f2937" strokeWidth={major ? 5 : 2.5} />
            {major ? (
              <text x={pl.x} y={pl.y + r * 0.07} textAnchor="middle" fontSize={r * 0.2} fontWeight={800} fill="#1f2937" fontFamily={SVG_FONT}>
                {v}
              </text>
            ) : null}
          </g>
        );
      })}
      <text x={cx} y={cy - r * 0.2} textAnchor="middle" fontSize={r * 0.13} fontWeight={700} fill="#475569" fontFamily={SVG_FONT}>
        kg/cm²
      </text>
      <g transform={`rotate(${needle}, ${cx}, ${cy})`}>
        <polygon points={`${cx - 7},${cy + 14} ${cx + 7},${cy + 14} ${cx + 2},${cy - r * 0.8} ${cx - 2},${cy - r * 0.8}`} fill="#b91c1c" />
      </g>
      <circle cx={cx} cy={cy} r={r * 0.11} fill="#1f2937" stroke="#94a3b8" strokeWidth={2} />
      <rect x={cx - r * 0.42} y={cy + r * 0.3} width={r * 0.84} height={r * 0.34} rx={7} fill="#0b1220" stroke="#334155" strokeWidth={2} />
      <text x={cx} y={cy + r * 0.56} textAnchor="middle" fontSize={r * 0.27} fontWeight={900} fill={accent} fontFamily='"Consolas", "Segoe UI", monospace'>
        {val.toFixed(1)}
      </text>
      <rect x={cx - lw / 2} y={cy + r + 24} width={lw} height={40} rx={20} fill="rgba(7, 13, 28, 0.88)" stroke={accent} strokeWidth={2.5} />
      <text x={cx} y={cy + r + 51} textAnchor="middle" fontSize={21} fontWeight={900} letterSpacing="0.05em" fill={accent} fontFamily={SVG_FONT}>
        {label}
      </text>
    </g>
  );
};

const DownArrow: React.FC<{ x: number; y: number; len: number; w: number; color: string; op?: number }> = ({ x, y, len, w, color, op = 1 }) => {
  if (op <= 0.01 || len < 4) return null;
  const head = Math.min(len, w * 1.3);
  return (
    <g opacity={op} filter="url(#e13Glow)">
      <rect x={x - w / 2} y={y - len} width={w} height={Math.max(0, len - head)} rx={w * 0.2} fill={color} />
      <polygon points={`${x - w * 1.15},${y - head} ${x + w * 1.15},${y - head} ${x},${y}`} fill={color} />
    </g>
  );
};

const PressureBulb: React.FC<{ cx: number; gy: number; rx: number; ry: number; halo: string; op: number }> = ({ cx, gy, rx, ry, halo, op }) =>
  op > 0.01 ? <ellipse cx={cx} cy={gy + ry * 0.35} rx={rx} ry={ry} fill={`url(#${halo})`} opacity={op} /> : null;

/* ------------------------------------------------------------------ */
/* Environments                                                        */
/* ------------------------------------------------------------------ */

const CLOUDS = Array.from({ length: 5 }, (_, i) => ({ x: hash(i + 10) * 1080, y: 170 + hash(i + 20) * 420, rx: 140 + hash(i + 30) * 160, ry: 26 + hash(i + 40) * 22 }));

const Landscape: React.FC<{ t: number; horizon: number }> = ({ t, horizon }) => {
  const h = horizon;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e13Sky)" />
      <circle cx={880} cy={h - 190} r={330} fill="url(#e13Sun)" opacity={0.55} />
      <circle cx={880} cy={h - 190} r={52} fill="#fff7df" opacity={0.95} />
      {CLOUDS.map((c, i) => (
        <ellipse key={i} cx={((c.x + t * (6 + i * 2)) % 1400) - 160} cy={c.y} rx={c.rx} ry={c.ry} fill="#f8d9b0" opacity={0.18} filter="url(#e13Blur)" />
      ))}
      {/* distant open-pit benches */}
      <polygon points={`0,${h - 44} 160,${h - 44} 190,${h - 30} 470,${h - 30} 500,${h - 16} 1080,${h - 16} 1080,${h + 4} 0,${h + 4}`} fill="#a98a66" opacity={0.75} />
      <polygon points={`0,${h - 22} 300,${h - 22} 330,${h - 10} 760,${h - 10} 800,${h - 26} 1080,${h - 26} 1080,${h + 4} 0,${h + 4}`} fill="#8c6e4c" opacity={0.8} />
      <rect x={0} y={h} width={1080} height={1920 - h} fill="url(#e13Dirt)" />
      <rect x={0} y={h - 70} width={1080} height={110} fill="#f5cf94" opacity={0.18} filter="url(#e13Blur)" />
    </g>
  );
};

const SPECKS = Array.from({ length: 150 }, (_, i) => ({ u: hash(i + 900), v: hash(i + 1300), r: 1.2 + hash(i + 1700) * 2.6, light: hash(i + 2100) > 0.55 }));

const RoadSide: React.FC<{ y0: number; y1: number; rail?: boolean; tint?: string; tintOp?: number }> = ({ y0, y1, rail = true, tint, tintOp = 0 }) => {
  const H = y1 - y0;
  const laneA = y0 + H * 0.36;
  const laneB = y0 + H * 0.68;
  return (
    <g>
      <rect x={0} y={y0 - 24} width={1080} height={26} fill="#6f6858" />
      {rail ? (
        <g>
          {Array.from({ length: 17 }).map((_, i) => (
            <rect key={i} x={i * 68 + 10} y={y0 - 40} width={7} height={36} fill="#5b6168" />
          ))}
          <rect x={0} y={y0 - 38} width={1080} height={11} fill="url(#e13SteelLight)" />
        </g>
      ) : null}
      <rect x={0} y={y0} width={1080} height={H} fill="url(#e13Asphalt)" />
      {SPECKS.map((s, i) => (
        <circle key={i} cx={s.u * 1080} cy={y0 + 4 + s.v * (H - 8)} r={s.r * (0.6 + 0.5 * s.v)} fill={s.light ? "#6b7076" : "#191b1e"} opacity={0.7} />
      ))}
      <rect x={0} y={y0 + 8} width={1080} height={5} fill="#f1f5f9" opacity={0.8} />
      <rect x={0} y={y1 - 15} width={1080} height={8} fill="#f1f5f9" opacity={0.85} />
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <rect x={i * 200 - 40} y={laneA} width={110} height={6} fill="#f1f5f9" opacity={0.8} />
          <rect x={i * 200 + 30} y={laneB} width={130} height={9} fill="#f1f5f9" opacity={0.85} />
        </g>
      ))}
      {tint && tintOp > 0.01 ? <rect x={0} y={y0} width={1080} height={H} fill={tint} opacity={tintOp} /> : null}
      <rect x={0} y={y1} width={1080} height={30} fill="#6f6858" />
      <rect x={0} y={y1 + 30} width={1080} height={1920 - y1 - 30} fill="url(#e13Grass)" />
    </g>
  );
};

const BOKEH = Array.from({ length: 14 }, (_, i) => ({ x: hash(i + 3000) * 1080, y: 160 + hash(i + 3100) * 560, r: 18 + hash(i + 3200) * 46, c: hash(i + 3300) > 0.5 ? "#fcd34d" : "#fb923c" }));

/** Shallow depth-of-field backdrop for macro shots (blurred Bagger in the distance). */
const MacroSky: React.FC<{ t: number; gy: number; ghost?: boolean }> = ({ t, gy, ghost = true }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e13Sky)" />
    <circle cx={880} cy={gy - 330} r={360} fill="url(#e13Sun)" opacity={0.45} />
    <rect x={0} y={gy - 120} width={1080} height={200} fill="#5e4329" opacity={0.9} filter="url(#e13Blur)" />
    {ghost ? (
      <g filter="url(#e13Blur)" opacity={0.38}>
        <Bagger x={640} y={gy - 70} s={0.62} wheel={t * 20} scroll={0} />
      </g>
    ) : null}
    {BOKEH.map((b, i) => (
      <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={b.c} opacity={0.1 + 0.08 * Math.sin(t * 1.3 + i)} />
    ))}
  </g>
);

const AsphaltSlab: React.FC<{ gy: number; x0?: number; x1?: number }> = ({ gy, x0 = 0, x1 = 1080 }) => (
  <g>
    <rect x={x0} y={gy} width={x1 - x0} height={1920 - gy} fill="url(#e13AsphaltDeep)" />
    <rect x={x0} y={gy} width={x1 - x0} height={24} fill="#4a4e54" />
    <rect x={x0} y={gy} width={x1 - x0} height={3} fill="#a3a9b1" opacity={0.6} />
    {SPECKS.map((s, i) => (
      <circle key={i} cx={x0 + s.u * (x1 - x0)} cy={gy + 30 + s.v * 340} r={s.r * 1.6} fill={s.light ? "#5d6268" : "#101113"} opacity={0.75} />
    ))}
  </g>
);

/* ------------------------------------------------------------------ */
/* Bagger 288 (side view)                                              */
/* ------------------------------------------------------------------ */

const Truss: React.FC<{ x1: number; y1: number; x2: number; y2: number; h: number; n: number }> = ({ x1, y1, x2, y2, h, n }) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const nx = (-dy / L) * (h / 2);
  const ny = (dx / L) * (h / 2);
  const zig: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const sg = i % 2 === 0 ? 1 : -1;
    zig.push(`${x1 + dx * u + nx * sg},${y1 + dy * u + ny * sg}`);
  }
  return (
    <g>
      <polygon points={`${x1 + nx},${y1 + ny} ${x2 + nx},${y2 + ny} ${x2 - nx},${y2 - ny} ${x1 - nx},${y1 - ny}`} fill="#9aa3ad" opacity={0.22} />
      <polyline points={zig.join(" ")} fill="none" stroke="#7d8690" strokeWidth={4} />
      <line x1={x1 + nx} y1={y1 + ny} x2={x2 + nx} y2={y2 + ny} stroke="#c3cad1" strokeWidth={8} strokeLinecap="round" />
      <line x1={x1 - nx} y1={y1 - ny} x2={x2 - nx} y2={y2 - ny} stroke="#8b949d" strokeWidth={8} strokeLinecap="round" />
    </g>
  );
};

const BucketWheel: React.FC<{ cx: number; cy: number; r: number; angle: number }> = ({ cx, cy, r, angle }) => (
  <g transform={`translate(${cx}, ${cy})`}>
    <g transform={`rotate(${angle})`}>
      {Array.from({ length: 18 }).map((_, i) => (
        <g key={i} transform={`rotate(${i * 20})`}>
          <polygon points={`${-r * 0.15},${-r * 0.9} ${r * 0.15},${-r * 0.9} ${r * 0.21},${-r * 1.17} ${-r * 0.21},${-r * 1.17}`} fill="url(#e13Bucket)" stroke="#431407" strokeWidth={2} />
          {[-1, 0, 1].map((k) => (
            <polygon key={k} points={`${k * r * 0.13 - r * 0.045},${-r * 1.17} ${k * r * 0.13 + r * 0.045},${-r * 1.17} ${k * r * 0.13},${-r * 1.26}`} fill="#d6d9dd" />
          ))}
        </g>
      ))}
      <circle r={r} fill="none" stroke="#8d96a0" strokeWidth={r * 0.09} />
      <circle r={r * 0.8} fill="none" stroke="#5f6770" strokeWidth={r * 0.04} />
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={i} x1={0} y1={0} x2={Math.sin((i * 40 * Math.PI) / 180) * r * 0.8} y2={-Math.cos((i * 40 * Math.PI) / 180) * r * 0.8} stroke="#9aa3ad" strokeWidth={r * 0.05} />
      ))}
    </g>
    <circle r={r * 0.22} fill="url(#e13SteelLight)" stroke="#374151" strokeWidth={3} />
    <circle r={r * 0.09} fill="#1f2937" />
  </g>
);

const CrawlerSide: React.FC<{ cx: number; by: number; w: number; h: number; scroll: number; dim?: boolean }> = ({ cx, by, w, h, scroll, dim }) => {
  const x0 = cx - w / 2;
  const n = Math.max(2, Math.floor((w - h) / (h * 0.45)) + 1);
  return (
    <g opacity={dim ? 0.72 : 1}>
      <rect x={x0} y={by - h} width={w} height={h} rx={h / 2} fill="#141619" />
      <rect
        x={x0 + h * 0.06}
        y={by - h + h * 0.06}
        width={w - h * 0.12}
        height={h * 0.88}
        rx={h * 0.44}
        fill="none"
        stroke="#525860"
        strokeWidth={h * 0.11}
        strokeDasharray={`${h * 0.13} ${h * 0.06}`}
        strokeDashoffset={-scroll}
      />
      <rect x={x0 + h * 0.42} y={by - h * 0.74} width={w - h * 0.84} height={h * 0.46} rx={h * 0.08} fill="url(#e13SteelDark)" />
      {Array.from({ length: n }).map((_, k) => (
        <circle key={k} cx={x0 + h / 2 + (k * (w - h)) / (n - 1)} cy={by - h * 0.27} r={h * 0.15} fill="#8b939c" stroke="#2a2f35" strokeWidth={2} />
      ))}
      {[x0 + h / 2, x0 + w - h / 2].map((sx, i) => (
        <g key={i}>
          <circle cx={sx} cy={by - h / 2} r={h * 0.31} fill="#3a4047" stroke="#8b939c" strokeWidth={Math.max(2, h * 0.03)} />
          <g transform={`rotate(${scroll * 2}, ${sx}, ${by - h / 2})`}>
            {Array.from({ length: 6 }).map((_, j) => (
              <line key={j} x1={sx} y1={by - h / 2} x2={sx + Math.sin(j * 1.047) * h * 0.26} y2={by - h / 2 - Math.cos(j * 1.047) * h * 0.26} stroke="#6b737c" strokeWidth={Math.max(2, h * 0.035)} />
            ))}
          </g>
          <circle cx={sx} cy={by - h / 2} r={h * 0.08} fill="#c3cad1" />
        </g>
      ))}
    </g>
  );
};

const Bagger: React.FC<{
  x: number;
  y: number;
  s: number;
  wheel: number;
  scroll: number;
  lift?: number;
  upperOp?: number;
  lowerGlow?: number;
}> = ({ x, y, s, wheel, scroll, lift = 0, upperOp = 1, lowerGlow = 0 }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={560} ry={26} fill="#000000" opacity={0.42} />
    <CrawlerSide cx={0} by={-8} w={220} h={70} scroll={scroll} dim />
    <CrawlerSide cx={-290} by={0} w={240} h={80} scroll={scroll} />
    <CrawlerSide cx={290} by={0} w={240} h={80} scroll={scroll} />
    <polygon points="-400,-80 400,-80 340,-152 -340,-152" fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
    {[-260, -130, 0, 130, 260].map((bx) => (
      <line key={bx} x1={bx} y1={-86} x2={bx * 0.86} y2={-148} stroke="#2a2f35" strokeWidth={6} />
    ))}
    <rect x={-400} y={-96} width={800} height={10} fill="#f59e0b" opacity={0.9} />
    {lowerGlow > 0.01 ? (
      <g opacity={lowerGlow} filter="url(#e13Glow)">
        <polygon points="-400,-80 400,-80 340,-152 -340,-152" fill="none" stroke={C.cyan} strokeWidth={6} />
        {[-290, 290].map((cx) => (
          <rect key={cx} x={cx - 120} y={-80} width={240} height={80} rx={40} fill="none" stroke={C.cyan} strokeWidth={6} />
        ))}
      </g>
    ) : null}
    <g transform={`translate(0, ${-lift})`} opacity={upperOp}>
      <g stroke="#2b3036" strokeWidth={3.5} fill="none">
        <line x1={-42} y1={-770} x2={-470} y2={-330} />
        <line x1={-42} y1={-770} x2={-310} y2={-350} />
        <line x1={-42} y1={-770} x2={200} y2={-650} />
        <line x1={200} y1={-650} x2={600} y2={-500} />
        <line x1={200} y1={-650} x2={420} y2={-462} />
      </g>
      <polygon points="-150,-440 -112,-440 -36,-772 -50,-772" fill="url(#e13SteelLight)" stroke="#3a4047" strokeWidth={2} />
      <polygon points="62,-440 100,-440 -34,-772 -48,-772" fill="url(#e13SteelLight)" stroke="#3a4047" strokeWidth={2} />
      {[-520, -600, -680].map((yy) => {
        const u = (yy + 440) / (-772 + 440);
        return <line key={yy} x1={lerp(-131, -43, u)} y1={yy} x2={lerp(81, -41, u)} y2={yy} stroke="#7d8690" strokeWidth={5} />;
      })}
      <polygon points="128,-440 158,-440 206,-652 194,-652" fill="url(#e13SteelLight)" stroke="#3a4047" strokeWidth={2} />
      <polygon points="248,-440 278,-440 206,-652 194,-652" fill="url(#e13SteelLight)" stroke="#3a4047" strokeWidth={2} />
      <Truss x1={180} y1={-400} x2={560} y2={-482} h={56} n={9} />
      <rect x={520} y={-560} width={140} height={112} rx={6} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
      {[0, 1, 2, 3].map((k) => (
        <polygon key={k} points={`${530 + k * 34},-462 ${552 + k * 34},-462 ${540 + k * 34},-448 ${518 + k * 34},-448`} fill="#f59e0b" />
      ))}
      <Truss x1={-200} y1={-362} x2={-505} y2={-305} h={66} n={8} />
      <rect x={-252} y={-182} width={500} height={32} rx={6} fill="#2f353c" />
      <rect x={-240} y={-374} width={472} height={196} rx={8} fill="url(#e13SteelLight)" stroke="#59616a" strokeWidth={3} />
      {Array.from({ length: 11 }).map((_, i) => (
        <line key={i} x1={-200 + i * 40} y1={-370} x2={-200 + i * 40} y2={-182} stroke="#9aa3ad" strokeWidth={2} opacity={0.6} />
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={i}>
          <rect x={-212 + i * 56} y={-354} width={38} height={24} rx={3} fill="#1e3a5f" />
          <rect x={-209 + i * 56} y={-351} width={12} height={18} fill="#ffffff" opacity={0.25} />
        </g>
      ))}
      <text x={-4} y={-232} textAnchor="middle" fontSize={50} fontWeight={900} letterSpacing="0.02em" fill="#252b32" fontFamily={SVG_FONT}>
        BAGGER 288
      </text>
      <rect x={-240} y={-208} width={472} height={13} fill="#f59e0b" />
      <rect x={-172} y={-444} width={312} height={72} rx={6} fill="url(#e13SteelLight)" stroke="#59616a" strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((k) => (
        <rect key={k} x={-150 + k * 56} y={-430} width={36} height={10} rx={3} fill="#4b5563" />
      ))}
      <BucketWheel cx={-520} cy={-300} r={150} angle={wheel} />
    </g>
  </g>
);

/* ------------------------------------------------------------------ */
/* Car, worker, dust, cracks                                           */
/* ------------------------------------------------------------------ */

const CarWheel: React.FC<{ cx: number; cy: number }> = ({ cx, cy }) => (
  <g>
    <circle cx={cx} cy={cy} r={44} fill="#111113" />
    <circle cx={cx} cy={cy} r={28} fill="url(#e13Rim)" stroke="#334155" strokeWidth={2} />
    {[0, 1, 2, 3, 4].map((k) => (
      <line key={k} x1={cx} y1={cy} x2={cx + Math.sin(k * 1.2566) * 24} y2={cy - Math.cos(k * 1.2566) * 24} stroke="#64748b" strokeWidth={6} strokeLinecap="round" />
    ))}
    <circle cx={cx} cy={cy} r={7} fill="#1f2937" />
  </g>
);

const Hatchback: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={238} ry={16} fill="#000000" opacity={0.55} />
    <path
      d="M -218 -52 L -214 -92 Q -210 -114 -180 -120 L -118 -128 L -62 -180 Q -48 -192 -18 -192 L 118 -192 Q 150 -192 168 -168 L 204 -116 Q 216 -96 216 -64 L 214 -44 Q 212 -30 196 -30 L -204 -30 Q -218 -30 -218 -52 Z"
      fill="url(#e13CarRed)"
      stroke="#450a0a"
      strokeWidth={3}
    />
    <path d="M -104 -130 L -58 -176 Q -48 -184 -28 -184 L 28 -184 L 28 -130 Z" fill="url(#e13Glass)" />
    <path d="M 40 -184 L 114 -184 Q 140 -184 154 -164 L 178 -130 L 40 -130 Z" fill="url(#e13Glass)" />
    <polygon points="-88,-134 -60,-166 -44,-166 -72,-134" fill="#ffffff" opacity={0.25} />
    <polygon points="60,-178 80,-178 64,-136 44,-136" fill="#ffffff" opacity={0.18} />
    <path d="M -206 -100 L 204 -100" stroke="#fecaca" strokeWidth={3} opacity={0.45} />
    <line x1={34} y1={-130} x2={30} y2={-46} stroke="#7f1d1d" strokeWidth={3} />
    <line x1={-108} y1={-128} x2={-104} y2={-46} stroke="#7f1d1d" strokeWidth={3} />
    <rect x={-2} y={-116} width={22} height={6} rx={3} fill="#7f1d1d" />
    <polygon points="-70,-142 -54,-142 -52,-128 -72,-128" fill="#1f2937" />
    <ellipse cx={-206} cy={-96} rx={10} ry={12} fill="#fef9c3" />
    <rect x={204} y={-120} width={11} height={28} rx={3} fill="#ef4444" />
    <path d="M -182 -36 A 54 54 0 0 1 -74 -36 Z" fill="#0b0b0c" />
    <path d="M 78 -36 A 54 54 0 0 1 186 -36 Z" fill="#0b0b0c" />
    <CarWheel cx={-128} cy={-44} />
    <CarWheel cx={132} cy={-44} />
  </g>
);

const Worker: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx={4} cy={2} rx={34} ry={7} fill="#000000" opacity={0.45} />
    <rect x={-17} y={-96} width={15} height={92} rx={4} fill="#1e3a8a" />
    <rect x={2} y={-96} width={15} height={92} rx={4} fill="#1e3a8a" />
    <rect x={-20} y={-8} width={19} height={9} rx={3} fill="#111827" />
    <rect x={1} y={-8} width={19} height={9} rx={3} fill="#111827" />
    <rect x={-36} y={-160} width={13} height={64} rx={6} fill="#ea580c" />
    <rect x={23} y={-160} width={13} height={64} rx={6} fill="#ea580c" />
    <rect x={-25} y={-168} width={50} height={78} rx={10} fill="#f97316" />
    <rect x={-25} y={-136} width={50} height={6} fill="#e5e7eb" />
    <rect x={-25} y={-116} width={50} height={6} fill="#e5e7eb" />
    <circle cx={0} cy={-184} r={17} fill="#c68a62" />
    <path d="M -21 -190 Q -20 -212 0 -213 Q 20 -212 21 -190 Z" fill="#fde047" stroke="#a16207" strokeWidth={2} />
    <rect x={-25} y={-192} width={50} height={5} rx={2} fill="#facc15" />
  </g>
);

const Dust: React.FC<{ x: number; y: number; w: number; t: number; n?: number; op?: number }> = ({ x, y, w, t, n = 8, op = 1 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const u = (t * 0.35 + i / n) % 1;
      return (
        <circle
          key={i}
          cx={x + (hash(i + 40) - 0.5) * w + u * 30}
          cy={y - u * 70}
          r={18 + u * 46}
          fill="url(#e13DustPuff)"
          opacity={op * 0.55 * Math.sin(Math.PI * u)}
        />
      );
    })}
  </g>
);

const CRACK_SETS: string[][] = Array.from({ length: 4 }, (_, s) =>
  Array.from({ length: 6 }, (_, j) => {
    const base = ((-62 + j * 25 + (hash(s * 10 + j) - 0.5) * 16) * Math.PI) / 180;
    let x = 0;
    let y = 0;
    const pts = ["M 0 0"];
    for (let k = 1; k <= 6; k++) {
      const a = base + (hash(s * 100 + j * 10 + k) - 0.5) * 0.9;
      const len = 28 + hash(s * 200 + j * 10 + k) * 26;
      x += Math.sin(a) * len;
      y += Math.cos(a) * len * 0.6;
      pts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  }),
);

const Cracks: React.FC<{ ox: number; oy: number; p: number; set?: number; sc?: number; color?: string; op?: number }> = ({
  ox,
  oy,
  p,
  set = 0,
  sc = 1,
  color = "#ef4444",
  op = 1,
}) =>
  p > 0.01 && op > 0.01 ? (
    <g transform={`translate(${ox}, ${oy}) scale(${sc})`} opacity={op}>
      {CRACK_SETS[set % CRACK_SETS.length].map((d, i) => (
        <g key={i}>
          <path d={d} pathLength={1} fill="none" stroke="#050505" strokeWidth={8} strokeDasharray="1 1" strokeDashoffset={1 - p} strokeLinecap="round" />
          <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={3} strokeDasharray="1 1" strokeDashoffset={1 - p} strokeLinecap="round" filter="url(#e13Glow)" />
        </g>
      ))}
    </g>
  ) : null;

/* ------------------------------------------------------------------ */
/* Macro tyre                                                          */
/* ------------------------------------------------------------------ */

const TyreMacro: React.FC<{ cx: number; gy: number; r: number; squash: number }> = ({ cx, gy, r, squash }) => {
  const cy = gy - r + squash;
  const R = r * 1.14;
  const ay = gy - r;
  const sill = ay + r * 0.15;
  return (
    <g>
      <path
        d={`M ${cx - r * 1.9} ${ay - r * 1.35} L ${cx + r * 1.9} ${ay - r * 1.35} L ${cx + r * 1.9} ${sill} L ${cx + R} ${sill} L ${cx + R} ${ay} A ${R} ${R} 0 0 0 ${cx - R} ${ay} L ${cx - R} ${sill} L ${cx - r * 1.9} ${sill} Z`}
        fill="url(#e13CarRed)"
        stroke="#450a0a"
        strokeWidth={3}
      />
      <line x1={cx - r * 1.9} y1={ay - r * 1.12} x2={cx + r * 1.9} y2={ay - r * 1.12} stroke="#fecaca" strokeWidth={4} opacity={0.4} />
      <path d={`M ${cx - r * 1.9} ${ay - r * 1.28} Q ${cx} ${ay - r * 1.42} ${cx + r * 1.9} ${ay - r * 1.28}`} fill="none" stroke="#fee2e2" strokeWidth={5} opacity={0.5} />
      <rect x={cx - r * 1.9} y={sill - r * 0.08} width={cx - R - (cx - r * 1.9)} height={r * 0.08} fill="#1c1c1e" />
      <rect x={cx + R} y={sill - r * 0.08} width={r * 1.9 - R} height={r * 0.08} fill="#1c1c1e" />
      <line x1={cx + R + r * 0.25} y1={ay - r * 1.33} x2={cx + R + r * 0.25} y2={sill - r * 0.1} stroke="#5f1111" strokeWidth={4} />
      <rect x={cx + R + r * 0.35} y={ay - r * 1.0} width={r * 0.26} height={r * 0.07} rx={r * 0.03} fill="#7f1d1d" stroke="#fca5a5" strokeWidth={1.5} />
      <rect x={cx - R - r * 0.32} y={ay - r * 0.62} width={r * 0.16} height={r * 0.07} rx={r * 0.03} fill="#f59e0b" />
      <path d={`M ${cx + R} ${ay} A ${R} ${R} 0 0 0 ${cx - R} ${ay}`} fill="none" stroke="#0b0b0c" strokeWidth={r * 0.12} />
      <circle cx={cx} cy={cy} r={r} fill="url(#e13Tyre)" />
      {Array.from({ length: 40 }).map((_, i) => (
        <rect key={i} x={cx - r * 0.05} y={cy - r + 3} width={r * 0.1} height={r * 0.07} fill="#2c2c2e" transform={`rotate(${i * 9}, ${cx}, ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.84} fill="none" stroke="#2f2f31" strokeWidth={r * 0.03} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="url(#e13Rim)" stroke="#334155" strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((k) => (
        <polygon
          key={k}
          points={`${cx - r * 0.09},${cy - r * 0.12} ${cx + r * 0.09},${cy - r * 0.12} ${cx + r * 0.15},${cy - r * 0.56} ${cx - r * 0.15},${cy - r * 0.56}`}
          fill="#cbd5e1"
          stroke="#475569"
          strokeWidth={2}
          transform={`rotate(${k * 72}, ${cx}, ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.15} fill="#64748b" stroke="#1f2937" strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((k) => (
        <circle key={k} cx={cx + Math.sin(k * 1.2566 + 0.6) * r * 0.1} cy={cy - Math.cos(k * 1.2566 + 0.6) * r * 0.1} r={r * 0.022} fill="#e2e8f0" />
      ))}
      <ellipse cx={cx} cy={gy - r * 0.05} rx={r * 1.03} ry={r * 0.08} fill="#141416" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Plan view (undercarriage from above)                                */
/* ------------------------------------------------------------------ */

const GROUPS = [
  { x: 300, y: 470 },
  { x: 780, y: 470 },
  { x: 540, y: 905 },
];
const CW = 100;
const CH = 190;
const CRAWLERS = GROUPS.flatMap((g) =>
  [
    [-56, -100],
    [56, -100],
    [-56, 100],
    [56, 100],
  ].map(([dx, dy]) => ({ x: g.x + dx, y: g.y + dy })),
);
const RING = { x: 540, y: 640 };
const PEBBLES = Array.from({ length: 110 }, (_, i) => ({ x: hash(i + 4000) * 1080, y: hash(i + 4100) * 1920, r: 2 + hash(i + 4200) * 5 }));

const PlanGround: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e13PlanDirt)" />
    {[300, 780].map((x) => (
      <rect key={x} x={x - 120} y={0} width={240} height={1920} fill="#3d2b1b" opacity={0.35} />
    ))}
    {[300, 780].map((x) =>
      Array.from({ length: 48 }).map((_, k) => <rect key={`${x}-${k}`} x={x - 112} y={k * 40} width={224} height={8} fill="#2a1d12" opacity={0.35} />),
    )}
    {PEBBLES.map((p, i) => (
      <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={i % 3 ? "#8a6d4c" : "#3a2a1b"} opacity={0.6} />
    ))}
  </g>
);

const PlanCrawler: React.FC<{ x: number; y: number; scroll: number; op?: number; area?: number; sc?: number }> = ({ x, y, scroll, op = 1, area = 0, sc = 1 }) => {
  if (op <= 0.01) return null;
  const off = ((scroll % 16) + 16) % 16;
  return (
    <g opacity={op} transform={`translate(${x}, ${y}) scale(${sc}) translate(${-x}, ${-y})`}>
      <rect x={x - CW / 2 + 8} y={y - CH / 2 + 10} width={CW} height={CH} rx={14} fill="#000000" opacity={0.4} />
      <rect x={x - CW / 2} y={y - CH / 2} width={CW} height={CH} rx={14} fill="#16181b" stroke="#565c64" strokeWidth={3} />
      {Array.from({ length: 12 }).map((_, k) => {
        const yy = y - CH / 2 + 6 + k * 16 + off;
        return yy < y + CH / 2 - 6 ? <line key={k} x1={x - CW / 2 + 5} y1={yy} x2={x + CW / 2 - 5} y2={yy} stroke="#4b5058" strokeWidth={6} /> : null;
      })}
      <rect x={x - CW * 0.2} y={y - CH / 2 + 18} width={CW * 0.4} height={CH - 36} rx={6} fill="url(#e13SteelDark)" />
      {area > 0.01 ? (
        <g>
          <rect x={x - CW / 2} y={y - CH / 2} width={CW} height={CH} rx={14} fill={C.cyan} opacity={0.42 * area} />
          <rect x={x - CW / 2} y={y - CH / 2} width={CW} height={CH} rx={14} fill="none" stroke="#a5f3fc" strokeWidth={4} opacity={area} filter="url(#e13Glow)" />
        </g>
      ) : null}
    </g>
  );
};

const UnderFrame: React.FC<{ op: number }> = ({ op }) =>
  op > 0.01 ? (
    <g opacity={op}>
      {GROUPS.map((g, i) => (
        <g key={i}>
          <line x1={RING.x} y1={RING.y} x2={g.x} y2={g.y} stroke="#2a2f35" strokeWidth={46} strokeLinecap="round" />
          <line x1={RING.x} y1={RING.y} x2={g.x} y2={g.y} stroke="#6b737c" strokeWidth={30} strokeLinecap="round" />
          <rect x={g.x - 92} y={g.y - 16} width={184} height={32} rx={8} fill="#4b5259" stroke="#22272c" strokeWidth={3} />
        </g>
      ))}
      <circle cx={RING.x} cy={RING.y} r={92} fill="#3a4047" stroke="#1f2328" strokeWidth={4} />
      <circle cx={RING.x} cy={RING.y} r={70} fill="none" stroke="#9aa3ad" strokeWidth={8} strokeDasharray="10 8" />
      <circle cx={RING.x} cy={RING.y} r={28} fill="#f59e0b" />
    </g>
  ) : null;

const Court: React.FC<{ cx: number; cy: number; w: number; h: number; op: number }> = ({ cx, cy, w, h, op }) => {
  if (op <= 0.01) return null;
  const sl = w * 0.5 * (8.23 / 10.97);
  const sv = h * (6.4 / 23.77);
  return (
    <g opacity={op}>
      <rect x={cx - w / 2 - 26} y={cy - h / 2 - 40} width={w + 52} height={h + 80} rx={6} fill="#2f5d8a" filter="url(#e13Shadow)" />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="#3f8a63" />
      <g stroke="#ffffff" strokeWidth={4} fill="none">
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} />
        <line x1={cx - sl} y1={cy - h / 2} x2={cx - sl} y2={cy + h / 2} />
        <line x1={cx + sl} y1={cy - h / 2} x2={cx + sl} y2={cy + h / 2} />
        <line x1={cx - sl} y1={cy - sv} x2={cx + sl} y2={cy - sv} />
        <line x1={cx - sl} y1={cy + sv} x2={cx + sl} y2={cy + sv} />
        <line x1={cx} y1={cy - sv} x2={cx} y2={cy + sv} />
      </g>
      <line x1={cx - w / 2 - 14} y1={cy} x2={cx + w / 2 + 14} y2={cy} stroke="#e5e7eb" strokeWidth={7} />
      <line x1={cx - w / 2 - 14} y1={cy} x2={cx + w / 2 + 14} y2={cy} stroke="#1f2937" strokeWidth={3} strokeDasharray="4 4" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Aerial terrain + top-down Bagger                                    */
/* ------------------------------------------------------------------ */

const FIELD_COLS = ["#6b7f3a", "#8a8f45", "#a39150", "#5f7a3c", "#7d6a3e", "#94a05a"];
const FIELDS = Array.from({ length: 10 * 16 }, (_, i) => {
  const c = i % 10;
  const r = Math.floor(i / 10);
  return {
    x: -320 + c * 172,
    y: -360 + r * 168,
    w: 164 - hash(i + 3) * 18,
    h: 160 - hash(i + 9) * 22,
    col: FIELD_COLS[Math.floor(hash(i + 77) * FIELD_COLS.length)],
    rows: hash(i + 99) > 0.45,
  };
});
const TREES = Array.from({ length: 40 }, (_, i) => ({ x: hash(i + 5000) * 1080, y: hash(i + 5100) * 1400, r: 10 + hash(i + 5200) * 16 }));

const Terrain: React.FC<{ zoom?: number }> = ({ zoom = 1 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="#4f5f30" />
    <g transform={`translate(540, 800) scale(${zoom}) rotate(-12) translate(-540, -800)`}>
      {FIELDS.map((f, i) => (
        <g key={i}>
          <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={3} fill={f.col} />
          {f.rows
            ? [0.2, 0.4, 0.6, 0.8].map((u) => (
                <line key={u} x1={f.x + 6} y1={f.y + f.h * u} x2={f.x + f.w - 6} y2={f.y + f.h * u} stroke="#3f4a22" strokeWidth={2} opacity={0.35} />
              ))
            : null}
        </g>
      ))}
    </g>
    {TREES.map((tr, i) => (
      <circle key={i} cx={tr.x} cy={tr.y} r={tr.r * zoom} fill="#2c3d1a" opacity={0.85} />
    ))}
  </g>
);

const PIT_COLS = ["#c9a877", "#ab8a5c", "#937349", "#7c5e3b", "#6a4e31", "#584027", "#47331f"];
const Pit: React.FC<{ cx: number; cy: number; rx: number; ry: number }> = ({ cx, cy, rx, ry }) => (
  <g>
    <ellipse cx={cx + 10} cy={cy + 14} rx={rx + 12} ry={ry + 12} fill="#000000" opacity={0.25} />
    {PIT_COLS.map((col, k) => (
      <ellipse key={k} cx={cx + k * 4} cy={cy + k * 7} rx={rx * (1 - k * 0.13)} ry={ry * (1 - k * 0.13)} fill={col} stroke="#e7cf9f" strokeWidth={2} strokeOpacity={0.35} />
    ))}
    <ellipse cx={cx + 30} cy={cy + 52} rx={rx * 0.14} ry={ry * 0.1} fill="#5b7a8c" opacity={0.85} />
  </g>
);

const TopBagger: React.FC<{ x: number; y: number; s: number; ang: number; wheel: number }> = ({ x, y, s, ang, wheel }) => {
  const groups = [
    [-88, -20],
    [88, -20],
    [0, 130],
  ];
  return (
    <g transform={`translate(${x}, ${y}) rotate(${ang}) scale(${s})`}>
      <g filter="url(#e13Shadow)">
        {groups.map(([gx, gy], i) => (
          <line key={i} x1={0} y1={0} x2={gx} y2={gy} stroke="#3a4047" strokeWidth={26} />
        ))}
        {groups.map(([gx, gy], i) =>
          [
            [-22, -42],
            [22, -42],
            [-22, 42],
            [22, 42],
          ].map(([dx, dy], j) => (
            <g key={`${i}-${j}`}>
              <rect x={gx + dx - 17} y={gy + dy - 36} width={34} height={72} rx={6} fill="#17191c" stroke="#50565e" strokeWidth={2} />
              {[0, 1, 2, 3, 4].map((k) => {
                const yy = gy + dy - 32 + ((((k * 14 + wheel * 0.4) % 64) + 64) % 64);
                return <line key={k} x1={gx + dx - 14} y1={yy} x2={gx + dx + 14} y2={yy} stroke="#4b5058" strokeWidth={3} />;
              })}
            </g>
          )),
        )}
        <rect x={-14} y={60} width={28} height={196} fill="#a3abb4" stroke="#4b5563" strokeWidth={2} />
        <polyline points={Array.from({ length: 9 }, (_, k) => `${k % 2 ? 12 : -12},${64 + k * 24}`).join(" ")} fill="none" stroke="#6b737c" strokeWidth={3} />
        <rect x={-64} y={248} width={128} height={64} rx={6} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={-56 + k * 30} y={300} width={18} height={8} fill="#f59e0b" />
        ))}
        <circle r={86} fill="#2f353c" />
        <rect x={-66} y={-78} width={132} height={152} rx={10} fill="url(#e13SteelLight)" stroke="#59616a" strokeWidth={3} />
        <rect x={-46} y={-42} width={92} height={62} rx={4} fill="#aeb5bd" />
        <rect x={-66} y={50} width={132} height={11} fill="#f59e0b" />
        <rect x={-17} y={-342} width={34} height={268} fill="#b8bfc7" stroke="#4b5563" strokeWidth={2} />
        <polyline points={Array.from({ length: 12 }, (_, k) => `${k % 2 ? 13 : -13},${-78 - k * 23}`).join(" ")} fill="none" stroke="#7d8690" strokeWidth={3} />
        <rect x={12} y={-442} width={32} height={172} rx={14} fill="url(#e13Bucket)" stroke="#431407" strokeWidth={2} />
        {Array.from({ length: 7 }).map((_, k) => {
          const yy = -438 + ((((k * 24 + wheel * 2) % 164) + 164) % 164);
          return <line key={k} x1={14} y1={yy} x2={42} y2={yy} stroke="#7c2d12" strokeWidth={4} />;
        })}
        <circle cx={0} cy={-10} r={12} fill="#e5e7eb" stroke="#475569" strokeWidth={2} />
      </g>
    </g>
  );
};

const ROUTE: [number, number][] = [
  [370, 840],
  [420, 760],
  [470, 660],
  [560, 560],
  [650, 460],
  [770, 340],
];
const ROUTE_SEG = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
const ROUTE_TOTAL = ROUTE_SEG.reduce((a, b) => a + b, 0);
const ROUTE_D = `M ${ROUTE.map((p) => `${p[0]} ${p[1]}`).join(" L ")}`;
function routeAt(u: number) {
  let d = clamp01(u) * ROUTE_TOTAL;
  for (let i = 0; i < ROUTE_SEG.length; i++) {
    if (d <= ROUTE_SEG[i] || i === ROUTE_SEG.length - 1) {
      const k = Math.min(1, d / ROUTE_SEG[i]);
      const a = ROUTE[i];
      const b = ROUTE[i + 1];
      const ang = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;
      return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang };
    }
    d -= ROUTE_SEG[i];
  }
  return { x: ROUTE[ROUTE.length - 1][0], y: ROUTE[ROUTE.length - 1][1], ang: 45 };
}

const MapLabel: React.FC<{ x: number; y: number; text: string }> = ({ x, y, text }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={30} fontWeight={900} letterSpacing="0.08em" fill="#fff7ed" stroke="#1c1208" strokeWidth={6} paintOrder="stroke fill" fontFamily={SVG_FONT}>
    {text}
  </text>
);

/* ------------------------------------------------------------------ */
/* Bridge + pylons                                                     */
/* ------------------------------------------------------------------ */

const PIER_L = 200;
const PIER_R = 880;
const DECK = 600;
function deckTop(x: number, sag: number) {
  if (x <= PIER_L || x >= PIER_R) return DECK;
  return DECK + sag * Math.sin((Math.PI * (x - PIER_L)) / (PIER_R - PIER_L));
}

const Pylon: React.FC<{ x: number; base: number; top: number; dir: 1 | -1 }> = ({ x, base, top, dir }) => {
  const levels = 10;
  const pts: React.ReactNode[] = [];
  for (let i = 0; i < levels; i++) {
    const y0 = lerp(base, top, i / levels);
    const y1 = lerp(base, top, (i + 1) / levels);
    const w0 = lerp(62, 16, i / levels);
    const w1 = lerp(62, 16, (i + 1) / levels);
    pts.push(<line key={`a${i}`} x1={x - w0} y1={y0} x2={x + w1} y2={y1} stroke="#4b5563" strokeWidth={3} />);
    pts.push(<line key={`b${i}`} x1={x + w0} y1={y0} x2={x - w1} y2={y1} stroke="#4b5563" strokeWidth={3} />);
  }
  return (
    <g>
      <line x1={x - 62} y1={base} x2={x - 16} y2={top} stroke="#374151" strokeWidth={7} />
      <line x1={x + 62} y1={base} x2={x + 16} y2={top} stroke="#374151" strokeWidth={7} />
      {pts}
      {[0, 50, 100].map((dy) => (
        <g key={dy}>
          <line x1={x - 80} y1={top + 30 + dy} x2={x + 80} y2={top + 30 + dy} stroke="#374151" strokeWidth={7} />
          <line x1={x + dir * 70} y1={top + 30 + dy} x2={x + dir * 70} y2={top + 50 + dy} stroke="#e5e7eb" strokeWidth={5} />
        </g>
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

function renderSceneVisual(i: number, line: LineTiming, st: number, gt: number, fps: number): React.ReactNode {
  switch (i) {
    // 0: If you stood beside this autobahn, you'd bet the road dies first.
    case 0: {
      const tDies = at(line, "dies", 3.99);
      const crack = easeOut(ramp(st, tDies - 0.1, 0.7));
      const bx = 610 - st * 5;
      const enterCar = easeOut(ramp(st, 0, 0.9));
      return (
        <g>
          <Landscape t={gt} horizon={880} />
          <Bagger x={bx} y={958} s={0.92} wheel={gt * 30} scroll={gt * 40} />
          <Dust x={bx} y={950} w={760} t={gt} n={10} />
          <RoadSide y0={968} y1={1232} tint="#ef4444" tintOp={crack * 0.12} />
          <Cracks ox={bx - 267} oy={976} p={crack} set={0} />
          <Cracks ox={bx + 267} oy={976} p={crack} set={1} />
          <Hatchback x={lerp(800, 770, enterCar)} y={1172} s={0.95} />
          <Worker x={1010} y={1186} s={0.95} />
          <HudPill cx={800} cy={200} label="13,500 t" accent={C.amber} pinTo={{ x: bx + 10, y: 700 }} />
          <HudPill cx={300} cy={1100} label="HATCHBACK" accent={C.cyan} pinTo={{ x: 585, y: 1100 }} />
        </g>
      );
    }

    // 1: You probably picture this 13,500-ton digger crushing it flat — watch the gauges.
    case 1: {
      const t135 = at(line, "13500", 1.85);
      const tCrush = at(line, "crushing", 4.88);
      const tFlat = at(line, "flat", 5.72);
      const tWatch = at(line, "watch", 6.22);
      const arrow = easeOut(ramp(st, t135 - 0.1, 0.6));
      const sinkK = easeInOut(ramp(st, tCrush, tFlat + 0.3 - tCrush));
      const sink = 26 * sinkK;
      const crack = easeOut(ramp(st, tCrush, 1.0));
      const g1 = pop(fps, st, tWatch, 12, 170);
      const g2 = pop(fps, st, tWatch + 0.22, 12, 170);
      const GY = 1080;
      const fly = st - tCrush;
      return (
        <g>
          <Landscape t={gt} horizon={860} />
          <RoadSide y0={900} y1={1240} rail tint="#ef4444" tintOp={crack * 0.16} />
          <ellipse cx={640} cy={GY + 6} rx={560 * sinkK + 1} ry={30 * sinkK + 1} fill="#050505" opacity={0.7 * sinkK} />
          <Bagger x={640} y={GY + sink} s={1.25} wheel={gt * 26} scroll={gt * 40} />
          {sink > 0.5 ? (
            <polygon
              points={`${140},${GY} ${Array.from({ length: 21 }, (_, k) => `${140 + k * 50},${GY + 2 + (k % 2 ? 10 : -6) * sinkK}`).join(" ")} 1140,${GY} 1140,${GY + sink + 12} 140,${GY + sink + 12}`}
              fill="#2d3034"
            />
          ) : null}
          <Cracks ox={278} oy={GY + 4} p={crack} set={2} sc={1.5} />
          <Cracks ox={640} oy={GY + 4} p={crack} set={0} sc={1.4} />
          <Cracks ox={1002} oy={GY + 4} p={crack} set={3} sc={1.5} />
          {fly > 0
            ? Array.from({ length: 16 }).map((_, k) => {
                const f = Math.min(fly, 1.6);
                const vx = (hash(k + 600) - 0.5) * 520;
                const vy = -220 - hash(k + 640) * 260;
                const x0 = 200 + hash(k + 680) * 880;
                const px = x0 + vx * f;
                const py = GY + vy * f + 0.5 * 900 * f * f;
                return py < 1300 ? (
                  <rect key={k} x={px} y={py} width={10 + hash(k + 700) * 14} height={8 + hash(k + 720) * 10} fill="#3b3f44" transform={`rotate(${f * 400 * (hash(k + 740) - 0.5)}, ${px}, ${py})`} />
                ) : null;
              })
            : null}
          <DownArrow x={640} y={GY - 8 + sink} len={185 * arrow} w={56} color={C.amber} op={arrow * 0.92} />
          <HudPill cx={330} cy={470} label="13,500 t" accent={C.amber} opacity={arrow} pinTo={{ x: 600, y: 900 }} scale={0.85 + 0.15 * arrow} />
          <g transform={`translate(210, 250) scale(${g1}) translate(-210, -250)`}>
            <Gauge cx={210} cy={250} r={92} val={0} label="CAR TYRE" accent={C.crimson} halo="e13RedHalo" t={gt} op={g1} />
          </g>
          <g transform={`translate(870, 250) scale(${g2}) translate(-870, -250)`}>
            <Gauge cx={870} cy={250} r={92} val={0} label="BAGGER 288" accent={C.emerald} halo="e13GreenHalo" t={gt} op={g2} />
          </g>
        </g>
      );
    }

    // 2: Your hatchback's tyre presses about 2.2 kilos on every square centimetre.
    case 2: {
      const tPress = at(line, "presses", 1.61);
      const t22 = at(line, "22", 2.69);
      const tSq = at(line, "square", 4.74);
      const needle = 2.2 * easeOut(ramp(st, t22 - 0.15, 0.9));
      const squash = 6 + 10 * easeOut(ramp(st, tPress, 0.4));
      const bulb = easeOut(ramp(st, tPress, 0.8));
      const sq = pop(fps, st, tSq, 12, 200);
      const GY = 1000;
      return (
        <g>
          <MacroSky t={gt} gy={GY} />
          <TyreMacro cx={560} gy={GY} r={250} squash={squash} />
          <AsphaltSlab gy={GY} />
          <rect x={460} y={GY - 2} width={200} height={8} rx={4} fill={C.crimson} opacity={0.85 * bulb} filter="url(#e13Glow)" />
          <PressureBulb cx={560} gy={GY} rx={150} ry={150} halo="e13RedHalo" op={bulb * 0.85} />
          {[-60, 0, 60].map((dx, k) => (
            <DownArrow key={k} x={560 + dx} y={GY + 40 + 110 * bulb} len={110 * bulb} w={20} color="#fb7185" op={bulb} />
          ))}
          {sq > 0.01 ? (
            <g transform={`translate(560, ${GY + 4}) scale(${sq}) translate(-560, ${-(GY + 4)})`}>
              <rect x={548} y={GY - 8} width={24} height={24} fill="none" stroke={C.cyan} strokeWidth={4} filter="url(#e13Glow)" />
            </g>
          ) : null}
          <HudPill cx={300} cy={1110} label="1 cm²" accent={C.cyan} opacity={sq} pinTo={{ x: 548, y: GY + 4 }} />
          <Gauge cx={540} cy={210} r={104} val={needle} label="CAR TYRE" accent={C.crimson} halo="e13RedHalo" t={gt} glow={needle > 2.1 ? 0.6 : 0} />
        </g>
      );
    }

    // 3: Bagger 288's crawler track? Just 1.7.
    case 3: {
      const t17 = at(line, "17", 3.28);
      const tTrack = at(line, "track", 2.5);
      const needle = 1.7 * easeOut(ramp(st, t17 - 0.15, 0.9));
      const bulb = easeOut(ramp(st, tTrack - 0.2, 0.8));
      const flash = pop(fps, st, t17, 12, 200);
      const GY = 1000;
      return (
        <g>
          <MacroSky t={gt} gy={GY - 300} ghost={false} />
          <rect x={-20} y={GY - 370} width={1120} height={74} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
          <rect x={-20} y={GY - 352} width={1120} height={12} fill="#f59e0b" />
          <CrawlerSide cx={540} by={GY} w={1300} h={300} scroll={gt * 22} />
          <AsphaltSlab gy={GY} />
          <PressureBulb cx={540} gy={GY} rx={600} ry={70} halo="e13GreenHalo" op={bulb * 0.8} />
          {Array.from({ length: 9 }).map((_, k) => (
            <DownArrow key={k} x={100 + k * 110} y={GY + 30 + 40 * bulb} len={40 * bulb} w={14} color="#86efac" op={bulb} />
          ))}
          <Gauge cx={220} cy={250} r={86} val={2.2} label="CAR TYRE" accent={C.crimson} halo="e13RedHalo" t={gt} op={0.9} />
          <Gauge cx={790} cy={240} r={112} val={needle} label="BAGGER 288" accent={C.emerald} halo="e13GreenHalo" t={gt} glow={flash * 0.8} />
        </g>
      );
    }

    // 4: Lighter than your car.
    case 4: {
      const tL = at(line, "lighter", 0.05);
      const tCar = at(line, "car", 1.73);
      const glowG = pop(fps, st, tL + 0.05, 12, 180);
      const glowR = easeOut(ramp(st, tCar - 0.15, 0.3));
      const GY = 1000;
      return (
        <g>
          <MacroSky t={gt} gy={GY} ghost={false} />
          <TyreMacro cx={270} gy={GY} r={150} squash={10} />
          <rect x={590} y={GY - 250} width={520} height={60} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
          <CrawlerSide cx={880} by={GY} w={600} h={190} scroll={gt * 18} />
          <AsphaltSlab gy={GY} />
          <PressureBulb cx={270} gy={GY} rx={80} ry={150} halo="e13RedHalo" op={0.9} />
          <PressureBulb cx={860} gy={GY} rx={300} ry={60} halo="e13GreenHalo" op={0.85} />
          <Gauge cx={270} cy={330} r={115} val={2.2} label="CAR TYRE" accent={C.crimson} halo="e13RedHalo" t={gt} glow={glowR * (0.6 + 0.4 * Math.sin(gt * 10))} />
          <Gauge cx={810} cy={330} r={115} val={1.7} label="BAGGER 288" accent={C.emerald} halo="e13GreenHalo" t={gt} glow={glowG * 0.8} />
          <HudPill cx={540} cy={580} label="1.7 < 2.2" accent={C.emerald} opacity={glowG} scale={0.8 + 0.2 * glowG} />
        </g>
      );
    }

    // 5: So you slice the steel open.
    case 5: {
      const tSlice = at(line, "slice", 0.56);
      const tOpen = at(line, "open", 2.0);
      const sweep = ramp(st, tSlice - 0.1, Math.max(0.4, tOpen - tSlice + 0.1));
      const liftK = easeOut(ramp(st, tOpen - 0.05, 0.5));
      const GY = 1000;
      const S = 0.92;
      const cutY = GY - S * 162;
      const headX = lerp(-60, 1140, sweep);
      const cutting = sweep > 0 && sweep < 1;
      return (
        <g>
          <Landscape t={gt} horizon={880} />
          <Bagger x={600} y={GY} s={S} wheel={gt * 20} scroll={0} lift={300 * liftK} upperOp={1 - 0.2 * liftK} lowerGlow={liftK} />
          {sweep > 0 ? (
            <g opacity={1 - 0.75 * liftK}>
              <line x1={-60} y1={cutY} x2={headX} y2={cutY} stroke="#fff7ed" strokeWidth={6} filter="url(#e13Glow)" />
              <line x1={-60} y1={cutY} x2={headX} y2={cutY} stroke={C.orange} strokeWidth={14} opacity={0.4} />
            </g>
          ) : null}
          {cutting ? (
            <g>
              <circle cx={headX} cy={cutY} r={70} fill="url(#e13AmberHalo)" />
              <circle cx={headX} cy={cutY} r={12} fill="#ffffff" />
              {Array.from({ length: 14 }).map((_, k) => {
                const u = (gt * 3 + k / 14) % 1;
                const a = -2.6 + hash(k + 800) * 2.2;
                const d = u * (90 + hash(k + 820) * 80);
                return <circle key={k} cx={headX + Math.cos(a) * d - u * 30} cy={cutY + Math.sin(a) * d + u * u * 120} r={3.5} fill={C.gold} opacity={1 - u} />;
              })}
            </g>
          ) : null}
          <HudPill cx={300} cy={1110} label="UNDERCARRIAGE" accent={C.cyan} opacity={liftK} pinTo={{ x: 420, y: GY - 60 }} />
        </g>
      );
    }

    // 6: Underneath sit 12 crawler units, each 3.8 metres wide, sharing the load.
    case 6: {
      const t12 = at(line, "12", 1.15);
      const t38 = at(line, "38", 3.09);
      const tShare = at(line, "sharing", 5.29);
      const pops = CRAWLERS.map((_, k) => pop(fps, st, 0.08 + (k * Math.max(0.3, t12 - 0.08)) / 12, 12, 220));
      const count = pops.filter((p) => p > 0.4).length;
      const dim = easeOut(ramp(st, t38 - 0.1, 0.4));
      const share = easeOut(ramp(st, tShare - 0.15, 0.4));
      const c0 = CRAWLERS[0];
      return (
        <g>
          <PlanGround />
          <UnderFrame op={clamp01(pops[0] * 1.2)} />
          {CRAWLERS.map((c, k) => (
            <PlanCrawler key={k} x={c.x} y={c.y} scroll={gt * 18} op={clamp01(pops[k] * 1.4)} sc={0.6 + 0.4 * pops[k]} area={share * 0.5} />
          ))}
          {dim > 0.01 ? (
            <g opacity={dim}>
              <line x1={c0.x - CW / 2} y1={c0.y - CH / 2 - 22} x2={c0.x + CW / 2} y2={c0.y - CH / 2 - 22} stroke={C.gold} strokeWidth={4} />
              {[c0.x - CW / 2, c0.x + CW / 2].map((x) => (
                <line key={x} x1={x} y1={c0.y - CH / 2 - 36} x2={x} y2={c0.y - CH / 2 - 6} stroke={C.gold} strokeWidth={4} />
              ))}
            </g>
          ) : null}
          <HudPill cx={c0.x} cy={190} label="3.8 m" accent={C.gold} opacity={dim} pinTo={{ x: c0.x, y: c0.y - CH / 2 - 22 }} />
          {share > 0.01 ? (
            <g opacity={share}>
              <rect x={400} y={128} width={280} height={96} rx={10} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={4} filter="url(#e13Shadow)" />
              <rect x={400} y={128} width={280} height={14} fill="#f59e0b" />
              <text x={540} y={200} textAnchor="middle" fontSize={44} fontWeight={900} fill="#f8fafc" fontFamily={SVG_FONT}>
                13,500 t
              </text>
              {CRAWLERS.map((c, k) =>
                [0, 1, 2].map((j) => {
                  const u = (gt * 0.7 + j / 3 + k * 0.071) % 1;
                  const e = u * u;
                  return (
                    <g key={`${k}-${j}`} opacity={Math.sin(Math.PI * u)}>
                      <circle cx={lerp(540 + (c.x - 540) * 0.25, c.x, e)} cy={lerp(230, c.y, e)} r={16} fill="url(#e13AmberHalo)" />
                      <circle cx={lerp(540 + (c.x - 540) * 0.25, c.x, e)} cy={lerp(230, c.y, e)} r={6} fill="#fff7ed" />
                    </g>
                  );
                }),
              )}
            </g>
          ) : null}
          <HudPill cx={890} cy={760} label={`CRAWLERS: ${count}`} accent={C.cyan} scale={count === 12 ? 1 + 0.08 * Math.max(0, 1 - (st - t12) * 3) : 1} />
        </g>
      );
    }

    // 7: Together they lay roughly 800 m² of track on the ground — three tennis courts.
    case 7: {
      const t800 = at(line, "800", 1.68);
      const tThree = at(line, "three", 5.03);
      const area = easeOut(ramp(st, t800 - 0.2, 0.6));
      const morph = easeInOut(ramp(st, tThree - 0.25, 0.8));
      return (
        <g>
          <PlanGround />
          <UnderFrame op={1 - morph} />
          {CRAWLERS.map((c, k) => (
            <PlanCrawler key={k} x={c.x} y={c.y} scroll={gt * 18} op={1 - morph} area={area} sc={1 - 0.3 * morph} />
          ))}
          {[200, 540, 880].map((cx, k) => {
            const p = easeOut(ramp(st, tThree - 0.2 + k * 0.18, 0.6));
            return <Court key={cx} cx={cx} cy={lerp(760, 650, p)} w={236} h={510} op={p} />;
          })}
          <HudPill cx={540} cy={190} label="800 m²" accent={C.cyan} opacity={area} scale={0.85 + 0.15 * area} />
        </g>
      );
    }

    // 8: In 2001, it crawled 22 km from the Hambach mine to Garzweiler.
    case 8: {
      const t2001 = at(line, "2001", 0.17);
      const tCrawl = at(line, "crawled", 1.68);
      const tGarz = at(line, "garzweiler", 5.56);
      const prog = easeInOut(ramp(st, tCrawl - 0.1, Math.max(1, tGarz + 0.5 - tCrawl)));
      const km = Math.round(22 * prog);
      const head = routeAt(prog);
      const y2001 = pop(fps, st, t2001, 12, 200);
      const zoom = 1 + 0.04 * st / 6;
      return (
        <g>
          <g transform={`translate(540, 700) scale(${zoom}) translate(-540, -700)`}>
            <Terrain />
            <path d="M -20 724 C 200 684, 300 784, 480 704 S 800 644, 1100 664" fill="none" stroke="#6b5a3a" strokeWidth={34} />
            <path d="M -20 724 C 200 684, 300 784, 480 704 S 800 644, 1100 664" fill="none" stroke="#3b82f6" strokeWidth={20} />
            <line x1={-20} y1={606} x2={1100} y2={516} stroke="#8d877d" strokeWidth={22} />
            <line x1={-20} y1={606} x2={1100} y2={516} stroke="#4a3626" strokeWidth={16} strokeDasharray="3 8" />
            <line x1={-20} y1={602} x2={1100} y2={512} stroke="#d1d5db" strokeWidth={2} />
            <line x1={-20} y1={610} x2={1100} y2={520} stroke="#d1d5db" strokeWidth={2} />
            <line x1={-20} y1={480} x2={1100} y2={386} stroke="#2c2f33" strokeWidth={40} />
            <line x1={-20} y1={480} x2={1100} y2={386} stroke="#f1f5f9" strokeWidth={3} strokeDasharray="16 14" />
            <Pit cx={300} cy={990} rx={250} ry={180} />
            <Pit cx={820} cy={220} rx={220} ry={140} />
            <path d={ROUTE_D} fill="none" stroke="#fff7ed" strokeWidth={5} strokeDasharray="10 12" opacity={0.55} />
            <path d={ROUTE_D} pathLength={1} fill="none" stroke={C.amber} strokeWidth={10} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - prog} filter="url(#e13Glow)" />
            <TopBagger x={head.x} y={head.y} s={0.22} ang={head.ang} wheel={gt * 60} />
            <MapLabel x={300} y={1052} text="HAMBACH" />
            <MapLabel x={830} y={214} text="GARZWEILER" />
          </g>
          <HudPill cx={170} cy={850} label="2001" accent={C.gold} opacity={y2001} scale={0.8 + 0.2 * y2001} pinTo={{ x: 330, y: 880 }} />
          <HudPill cx={head.x + 250} cy={head.y + 40} label={`${km} km`} accent={C.amber} opacity={clamp01(prog * 8)} pinTo={{ x: head.x + 18, y: head.y }} />
        </g>
      );
    }

    // 9: It crossed the Erft river, then a railway line, then the A61 autobahn.
    case 9: {
      const tE = at(line, "erft", 1.13);
      const tR = at(line, "railway", 2.54);
      const tA = at(line, "a61", 4.23);
      const yc = keys(st, [
        // TopBagger spans -376..+265 at s=0.85; keep yc <= 935 so it stays above caption band (y>=1210)
        [0, 935],
        [tE + 0.2, 835],
        [tR + 0.2, 590],
        [tA + 0.3, 320],
        [tA + 2.2, 150],
      ]);
      const pE = pop(fps, st, tE, 12, 200);
      const pR = pop(fps, st, tR, 12, 200);
      const pA = pop(fps, st, tA, 12, 200);
      return (
        <g>
          <Terrain zoom={1.8} />
          {/* Erft river */}
          <path d="M -20 840 C 200 800, 400 880, 600 830 S 900 800, 1100 845" fill="none" stroke="#6b5a3a" strokeWidth={118} />
          <path d="M -20 840 C 200 800, 400 880, 600 830 S 900 800, 1100 845" fill="none" stroke="#2f5f9e" strokeWidth={90} />
          <path d="M -20 840 C 200 800, 400 880, 600 830 S 900 800, 1100 845" fill="none" stroke="#7fb2f0" strokeWidth={4} strokeDasharray="30 50" strokeDashoffset={-gt * 40} opacity={0.6} />
          {/* railway */}
          <rect x={0} y={552} width={1080} height={76} fill="#8d877d" />
          {Array.from({ length: 46 }).map((_, k) => (
            <rect key={k} x={k * 24 + 4} y={560} width={11} height={60} fill="#5c4330" />
          ))}
          <rect x={0} y={570} width={1080} height={6} fill="#d1d5db" />
          <rect x={0} y={604} width={1080} height={6} fill="#d1d5db" />
          {/* A61 */}
          <rect x={0} y={218} width={1080} height={204} fill="#9ca3af" />
          <rect x={0} y={230} width={1080} height={180} fill="#2c2f33" />
          <rect x={0} y={238} width={1080} height={4} fill="#f1f5f9" />
          <rect x={0} y={398} width={1080} height={4} fill="#f1f5f9" />
          <rect x={0} y={316} width={1080} height={8} fill="#cbd5e1" />
          {Array.from({ length: 8 }).map((_, k) => (
            <g key={k}>
              <rect x={k * 150} y={277} width={70} height={4} fill="#f1f5f9" />
              <rect x={k * 150 + 60} y={360} width={70} height={4} fill="#f1f5f9" />
            </g>
          ))}
          <TopBagger x={600} y={yc} s={0.85} ang={0} wheel={gt * 60} />
          <Dust x={600} y={yc + 120} w={260} t={gt} n={6} op={0.7} />
          <HudPill cx={170} cy={940} label="ERFT" accent={C.cyan} opacity={pE} scale={0.8 + 0.2 * pE} pinTo={{ x: 170, y: 840 }} />
          <HudPill cx={190} cy={690} label="RAILWAY" accent={C.gold} opacity={pR} scale={0.8 + 0.2 * pR} pinTo={{ x: 190, y: 600 }} />
          <HudPill cx={170} cy={480} label="A61" accent={C.amber} opacity={pA} scale={0.8 + 0.2 * pA} pinTo={{ x: 170, y: 370 }} />
        </g>
      );
    }

    // 10: But here's the twist: the asphalt was never the problem.
    case 10: {
      const tNever = at(line, "never", 2.74);
      const tProb = at(line, "problem", 3.49);
      const crackOp = 1 - easeOut(ramp(st, tNever, 0.6));
      const strike = easeOut(ramp(st, tNever - 0.05, 0.45));
      const ok = easeOut(ramp(st, tProb - 0.1, 0.5));
      const GY = 1000;
      const scan = lerp(-200, 1280, ramp(st, tProb - 0.1, 0.9));
      return (
        <g>
          <MacroSky t={gt} gy={GY - 300} ghost={false} />
          <rect x={-20} y={GY - 370} width={1120} height={74} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
          <rect x={-20} y={GY - 352} width={1120} height={12} fill="#f59e0b" />
          <CrawlerSide cx={540} by={GY} w={1300} h={300} scroll={gt * 22} />
          <AsphaltSlab gy={GY} />
          <Cracks ox={260} oy={GY + 8} p={1} set={2} sc={1.6} op={crackOp} />
          <Cracks ox={780} oy={GY + 8} p={1} set={3} sc={1.6} op={crackOp} />
          {ok > 0.01 ? (
            <g>
              <rect x={0} y={GY} width={1080} height={24} fill={C.emerald} opacity={0.35 * ok} />
              <rect x={scan - 90} y={GY - 4} width={180} height={40} fill="url(#e13GreenHalo)" opacity={0.9} />
            </g>
          ) : null}
          <Gauge cx={800} cy={250} r={110} val={1.7} label="BAGGER 288" accent={C.emerald} halo="e13GreenHalo" t={gt} glow={ok * 0.6} />
          <HudPill cx={270} cy={230} label="CRUSHED ROAD" accent={C.crimson} strike={strike} opacity={1 - 0.6 * ok} />
          <HudPill cx={270} cy={320} label="ASPHALT OK" accent={C.emerald} opacity={ok} scale={0.8 + 0.2 * ok} />
        </g>
      );
    }

    // 11: Bridges were — they feel total weight, and no highway bridge is built to carry 13,500 tonnes.
    case 11: {
      const tTotal = at(line, "total", 1.74);
      const tW = at(line, "weight", 2.16);
      const t135 = at(line, "13500", 5.31);
      const small = easeOut(ramp(st, tTotal - 0.1, 0.35)) * (1 - easeOut(ramp(st, tW + 0.35, 0.4)));
      const big = easeOut(ramp(st, tW + 0.35, 0.5));
      const sagK = easeOut(ramp(st, t135 - 0.1, 0.9));
      const sag = 42 * sagK;
      const stress = ramp(st, t135 - 0.1, 0.4);
      const shake = sagK > 0 && sagK < 1 ? Math.sin(gt * 70) * 4 * (1 - sagK) : 0;
      const bx = lerp(400, 540, easeInOut(ramp(st, 0, Math.max(0.5, tTotal))));
      const S = 0.48;
      const deckXs = Array.from({ length: 58 }, (_, k) => -20 + k * 20);
      const top = deckXs.map((x) => `${x},${deckTop(x, sag)}`).join(" ");
      const bot = [...deckXs].reverse().map((x) => `${x},${deckTop(x, sag) + 70}`).join(" ");
      const midBot = deckTop(540, sag) + 70;
      return (
        <g transform={`translate(${shake}, 0)`}>
          <Landscape t={gt} horizon={780} />
          <rect x={0} y={1110} width={1080} height={74} fill="#2c2f33" />
          {Array.from({ length: 6 }).map((_, k) => (
            <rect key={k} x={k * 200 + ((gt * 120) % 200) - 100} y={1145} width={90} height={5} fill="#f1f5f9" />
          ))}
          <g transform={`translate(${((gt * 160) % 1400) - 200}, 1124)`}>
            <Hatchback x={0} y={0} s={0.12} />
          </g>
          {[PIER_L, PIER_R].map((px) => (
            <g key={px}>
              <rect x={px - 34} y={DECK + 70} width={68} height={1110 - DECK - 70} fill="url(#e13Concrete)" stroke="#6b665c" strokeWidth={3} />
              <rect x={px - 52} y={DECK + 66} width={104} height={26} fill="#bdb6aa" />
              <circle cx={px} cy={DECK + 90} r={90} fill="url(#e13RedHalo)" opacity={stress * 0.8} />
            </g>
          ))}
          <polygon points={`${top} ${bot}`} fill="url(#e13Concrete)" stroke="#6b665c" strokeWidth={3} />
          <polyline points={deckXs.map((x) => `${x},${deckTop(x, sag) - 18}`).join(" ")} fill="none" stroke="#cbd5e1" strokeWidth={6} />
          {deckXs.map((x) => (
            <line key={x} x1={x} y1={deckTop(x, sag) - 18} x2={x} y2={deckTop(x, sag)} stroke="#94a3b8" strokeWidth={3} />
          ))}
          <Bagger x={bx} y={deckTop(bx, sag)} s={S} wheel={gt * 24} scroll={gt * 40} />
          <Cracks ox={540} oy={midBot - 4} p={easeOut(ramp(st, t135, 0.7))} set={1} sc={1.3} />
          {[-139, 0, 139].map((dx, k) => (
            <DownArrow key={k} x={bx + dx} y={deckTop(bx + dx, sag) + 70 + 100 * small} len={100 * small} w={22} color={C.amber} op={small} />
          ))}
          <DownArrow x={540} y={midBot + 300 * big} len={300 * big} w={72} color={C.crimson} op={big} />
          <HudPill cx={260} cy={940} label="13,500 t" accent={C.crimson} opacity={big} pinTo={{ x: 505, y: midBot + 160 }} />
        </g>
      );
    }

    // 12: Power lines were — this machine stands 96 m tall.
    case 12: {
      const tStands = at(line, "stands", 2.6);
      const t96 = at(line, "96m", 3.17);
      const GY = 1090;
      const S = 0.86;
      const mastX = 560 + S * -42;
      const mastY = GY - S * 772;
      const zap = 0.55 + 0.45 * Math.abs(Math.sin(gt * 31));
      const ruler = easeOut(ramp(st, tStands - 0.1, Math.max(0.4, t96 + 0.4 - tStands)));
      const tag = pop(fps, st, t96, 12, 200);
      const anchors = [330, 380, 430];
      const SAG = 130;
      const cableY = (ya: number, x: number) => {
        const u = (x - 150) / 780;
        return ya + SAG * 4 * u * (1 - u);
      };
      const hitY = cableY(anchors[0], mastX);
      const rulerTop = lerp(GY, mastY, ruler);
      return (
        <g>
          <Landscape t={gt} horizon={940} />
          <Pylon x={80} base={GY} top={300} dir={1} />
          <Pylon x={1000} base={GY} top={300} dir={-1} />
          <Bagger x={560} y={GY} s={S} wheel={gt * 24} scroll={gt * 30} />
          {anchors.map((ya, k) => (
            <path
              key={k}
              d={`M 150 ${ya} Q 540 ${ya + 2 * SAG} 930 ${ya}`}
              fill="none"
              stroke={k === 0 ? "#ef4444" : "#1f2937"}
              strokeWidth={k === 0 ? 5 : 3.5}
              filter={k === 0 ? "url(#e13Glow)" : undefined}
              opacity={k === 0 ? 0.6 + 0.4 * zap : 1}
            />
          ))}
          <circle cx={mastX} cy={hitY} r={90} fill="url(#e13AmberHalo)" opacity={zap} />
          <circle cx={mastX} cy={hitY} r={10} fill="#ffffff" />
          {Array.from({ length: 10 }).map((_, k) => {
            const u = (gt * 2.4 + k / 10) % 1;
            const a = hash(k + 900) * Math.PI * 2;
            return <circle key={k} cx={mastX + Math.cos(a) * u * 90} cy={hitY + Math.sin(a) * u * 60 + u * u * 90} r={3.5} fill={C.gold} opacity={1 - u} />;
          })}
          {ruler > 0.01 ? (
            <g>
              <line x1={860} y1={GY} x2={860} y2={rulerTop} stroke={C.cyan} strokeWidth={5} />
              {Array.from({ length: 12 }).map((_, k) => {
                const yy = GY - k * ((GY - mastY) / 11);
                return yy >= rulerTop ? <line key={k} x1={846} y1={yy} x2={874} y2={yy} stroke={C.cyan} strokeWidth={3} /> : null;
              })}
              <line x1={mastX + 20} y1={mastY} x2={860} y2={mastY} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="6 6" opacity={ruler > 0.98 ? 1 : 0} />
            </g>
          ) : null}
          <Worker x={900} y={GY} s={0.07} />
          <HudPill cx={860} cy={mastY - 60} label="96 m" accent={C.cyan} opacity={tag} scale={0.8 + 0.2 * tag} pinTo={{ x: 860, y: mastY }} />
        </g>
      );
    }

    // 13: And soft road edges could crumble under one crawler's corner.
    case 13: {
      const tSoft = at(line, "soft", 0.27);
      const tCr = at(line, "crumble", 1.89);
      const tCorner = at(line, "corner", 3.96);
      const k = easeOut(ramp(st, tCr, 0.6));
      const tilt = 4 * easeOut(ramp(st, tCr + 0.1, 0.8));
      const f = Math.max(0, st - tCr);
      const corner = easeOut(ramp(st, tCorner - 0.6, 0.6));
      const hint = easeOut(ramp(st, tSoft, 0.5));
      const GY = 900;
      const EDGE = 600;
      const soilTop = [
        [EDGE, lerp(902, 906, k)],
        [lerp(790, 640, k), lerp(906, 985, k)],
        [lerp(860, 720, k), lerp(930, 1012, k)],
        [1080, lerp(1010, 1040, k)],
      ];
      return (
        <g>
          <MacroSky t={gt} gy={GY} ghost={false} />
          <rect x={0} y={1040} width={1080} height={880} fill="url(#e13Soil)" />
          <rect x={0} y={GY} width={EDGE} height={46} fill="#2a2d31" />
          <rect x={0} y={GY} width={EDGE} height={4} fill="#9ca3af" opacity={0.6} />
          <rect x={0} y={GY + 46} width={EDGE} height={94} fill="url(#e13Gravel)" />
          {SPECKS.slice(0, 70).map((s, i) => (
            <circle key={i} cx={s.u * EDGE} cy={GY + 52 + s.v * 82} r={s.r * 1.8} fill={s.light ? "#a8a29e" : "#44403c"} />
          ))}
          <polygon points={`${soilTop.map((p) => p.join(",")).join(" ")} 1080,1920 ${EDGE},1920`} fill="url(#e13Soil)" />
          {Array.from({ length: 9 }).map((_, j) => {
            const x = 860 + j * 26;
            const y = 930 + ((x - 860) / 220) * 80 + k * 20;
            return <path key={j} d={`M ${x} ${y} l -6 -18 M ${x} ${y} l 2 -22 M ${x} ${y} l 9 -16`} stroke="#5f7a2e" strokeWidth={3} fill="none" />;
          })}
          {Array.from({ length: 14 }).map((_, j) => {
            const x0 = 612 + (j % 5) * 36 + hash(j + 950) * 10;
            const y0 = 912 + Math.floor(j / 5) * 28;
            const px = x0 + (60 + hash(j + 960) * 120) * f;
            const py = y0 + 0.5 * 1100 * f * f;
            const op = k > 0 ? clamp01(1 - (py - 1000) / 220) : 1;
            if (op <= 0.01) return null;
            return (
              <polygon
                key={j}
                points={`${px},${py} ${px + 28},${py + 3} ${px + 24},${py + 24} ${px + 3},${py + 22}`}
                fill={j % 2 ? "#7a5634" : "#684628"}
                stroke={hint > 0.01 ? "#2e1f12" : "none"}
                strokeWidth={2}
                opacity={op}
                transform={`rotate(${f * 260 * (hash(j + 970) - 0.3)}, ${px + 14}, ${py + 12})`}
              />
            );
          })}
          <g transform={`rotate(${tilt}, ${EDGE}, ${GY})`}>
            <rect x={110} y={GY - 300} width={720} height={70} fill="url(#e13SteelDark)" stroke="#1f2328" strokeWidth={3} />
            <rect x={110} y={GY - 284} width={720} height={12} fill="#f59e0b" />
            <CrawlerSide cx={470} by={GY} w={700} h={230} scroll={0} />
            <circle cx={790} cy={GY - 20} r={110} fill="url(#e13RedHalo)" opacity={Math.max(corner, 0.5 * k) * (0.7 + 0.3 * Math.sin(gt * 9))} />
          </g>
          <HudPill cx={860} cy={1110} label="SOFT EDGE" accent={C.amber} opacity={hint} pinTo={{ x: 680, y: 960 }} />
          <HudPill cx={790} cy={480} label="1 CORNER" accent={C.crimson} opacity={corner} pinTo={{ x: 800, y: GY - 120 }} />
        </g>
      );
    }

    // 14: The autobahn survived. Your car presses it harder.
    default: {
      const tSurv = at(line, "survived", 1.12);
      const tCar = at(line, "car", 2.34);
      const tHard = at(line, "harder", 3.56);
      const scanK = ramp(st, tSurv - 0.2, 1.0);
      const okGlow = Math.sin(Math.PI * scanK);
      const p17 = pop(fps, st, tCar - 0.35, 12, 200);
      const p22 = pop(fps, st, tCar, 12, 200);
      const hard = ramp(st, tHard - 0.1, 0.3);
      const pulse = hard > 0 ? 1 + 0.12 * Math.abs(Math.sin((st - tHard) * 9)) * (1 - ramp(st, tHard + 0.6, 0.4)) : 1;
      const bx = 610 + Math.max(0, 4.2 - st) * 3;
      return (
        <g>
          <Landscape t={gt} horizon={880} />
          <Bagger x={bx} y={958} s={0.92} wheel={gt * 30} scroll={gt * 40} />
          <Dust x={bx} y={950} w={760} t={gt} n={10} />
          <RoadSide y0={968} y1={1232} tint={C.emerald} tintOp={okGlow * 0.16} />
          {scanK > 0 && scanK < 1 ? <rect x={lerp(-240, 1100, scanK)} y={968} width={220} height={264} fill="url(#e13GreenHalo)" opacity={0.8} /> : null}
          <Hatchback x={770} y={1172} s={0.95} />
          {hard > 0.01 ? <ellipse cx={770 - 0.95 * 128} cy={1176} rx={70} ry={16} fill="url(#e13RedHalo)" opacity={hard} /> : null}
          {hard > 0.01 ? <ellipse cx={770 + 0.95 * 132} cy={1176} rx={70} ry={16} fill="url(#e13RedHalo)" opacity={hard} /> : null}
          <Worker x={1010} y={1186} s={0.95} />
          <HudPill cx={800} cy={200} label="13,500 t" accent={C.amber} pinTo={{ x: bx + 10, y: 700 }} />
          <HudPill cx={240} cy={860} label="1.7 kg/cm²" accent={C.emerald} opacity={p17} pinTo={{ x: bx - 267, y: 920 }} />
          <HudPill cx={300} cy={1100} label="2.2 kg/cm²" accent={C.crimson} opacity={p22} scale={pulse} pinTo={{ x: 585, y: 1100 }} />
        </g>
      );
    }
  }
}

export const EpisodeE13: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
  id: "e13",
  component: EpisodeE13,
  flags: { progress: true, chapters: true },
};

export default def;
