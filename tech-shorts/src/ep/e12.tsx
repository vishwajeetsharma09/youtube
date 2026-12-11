import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  ice: "#a5f3fc",
  gold: "#fde047",
  amber: "#f59e0b",
  orange: "#f97316",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  cream: "#f8fafc",
  copper: "#fdba74",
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

/* ------------------------------------------------------------------ */
/* Defs                                                                */
/* ------------------------------------------------------------------ */

const Defs: React.FC = () => (
  <defs>
    <radialGradient id="e12Wall" cx="0.5" cy="0.12" r="0.9">
      <stop offset="0%" stopColor="#3b2818" />
      <stop offset="50%" stopColor="#1a1009" />
      <stop offset="100%" stopColor="#080503" />
    </radialGradient>
    <linearGradient id="e12Wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5a3519" />
      <stop offset="10%" stopColor="#8a5a30" />
      <stop offset="45%" stopColor="#6b4222" />
      <stop offset="100%" stopColor="#2a160a" />
    </linearGradient>

    {/* Ice */}
    <linearGradient id="e12IceFront" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f0fbff" stopOpacity={0.72} />
      <stop offset="35%" stopColor="#bae6fd" stopOpacity={0.42} />
      <stop offset="70%" stopColor="#7dd3fc" stopOpacity={0.36} />
      <stop offset="100%" stopColor="#e0f2fe" stopOpacity={0.62} />
    </linearGradient>
    <linearGradient id="e12IceTop" x1="0" y1="1" x2="0.3" y2="0">
      <stop offset="0%" stopColor="#f8fdff" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#cbeefe" stopOpacity={0.6} />
    </linearGradient>
    <linearGradient id="e12IceSide" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#7dd3fc" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#0c4a6e" stopOpacity={0.55} />
    </linearGradient>
    <radialGradient id="e12Water" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#bae6fd" stopOpacity={0.55} />
      <stop offset="70%" stopColor="#7dd3fc" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#7dd3fc" stopOpacity={0} />
    </radialGradient>

    {/* Plates */}
    <linearGradient id="e12Diamond" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.92} />
      <stop offset="22%" stopColor="#cffafe" stopOpacity={0.5} />
      <stop offset="48%" stopColor="#67e8f9" stopOpacity={0.28} />
      <stop offset="66%" stopColor="#ffffff" stopOpacity={0.7} />
      <stop offset="84%" stopColor="#a5f3fc" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#e0f2fe" stopOpacity={0.8} />
    </linearGradient>
    <linearGradient id="e12Plastic" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5f1ea" />
      <stop offset="55%" stopColor="#e4ddd1" />
      <stop offset="100%" stopColor="#bfb6a8" />
    </linearGradient>

    {/* Skin */}
    <linearGradient id="e12Skin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#9a5d3f" />
      <stop offset="22%" stopColor="#d99a72" />
      <stop offset="50%" stopColor="#f0c09c" />
      <stop offset="78%" stopColor="#d08c66" />
      <stop offset="100%" stopColor="#8a5236" />
    </linearGradient>
    <linearGradient id="e12Nail" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fbe4dc" />
      <stop offset="100%" stopColor="#e2aa9c" />
    </linearGradient>

    {/* Metals */}
    <linearGradient id="e12MetalV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="18%" stopColor="#f1f5f9" />
      <stop offset="45%" stopColor="#a8b3c4" />
      <stop offset="80%" stopColor="#4b5563" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e12CopperRod" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3b1a0c" />
      <stop offset="22%" stopColor="#c08060" />
      <stop offset="45%" stopColor="#8a4a2a" />
      <stop offset="80%" stopColor="#5a2a14" />
      <stop offset="100%" stopColor="#24100a" />
    </linearGradient>
    <linearGradient id="e12DiamondRod" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.6} />
      <stop offset="22%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="50%" stopColor="#a5f3fc" stopOpacity={0.4} />
      <stop offset="80%" stopColor="#cffafe" stopOpacity={0.7} />
      <stop offset="100%" stopColor="#0e7490" stopOpacity={0.6} />
    </linearGradient>
    <linearGradient id="e12HeatFront" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9} />
      <stop offset="55%" stopColor="#fb923c" stopOpacity={0.95} />
      <stop offset="90%" stopColor="#fef08a" stopOpacity={1} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={1} />
    </linearGradient>
    <linearGradient id="e12Lcd" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#d9f2cf" />
      <stop offset="100%" stopColor="#a3cc95" />
    </linearGradient>

    {/* Halos */}
    <radialGradient id="e12CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ecfeff" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e12FrostHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.9} />
      <stop offset="40%" stopColor="#bae6fd" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e12AmberHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e12HotHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
      <stop offset="18%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.75} />
      <stop offset="75%" stopColor="#dc2626" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#7f1d1d" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e12CrimsonHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fda4af" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#ef4444" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>

    {/* Atoms */}
    <radialGradient id="e12Carbon" cx="0.35" cy="0.3" r="0.72">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="30%" stopColor="#cbd5e1" />
      <stop offset="75%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </radialGradient>
    <radialGradient id="e12CarbonHot" cx="0.35" cy="0.3" r="0.72">
      <stop offset="0%" stopColor="#fffbeb" />
      <stop offset="30%" stopColor="#fdba74" />
      <stop offset="75%" stopColor="#c2410c" />
      <stop offset="100%" stopColor="#431407" />
    </radialGradient>
    <radialGradient id="e12Electron" cx="0.35" cy="0.3" r="0.7">
      <stop offset="0%" stopColor="#eff6ff" />
      <stop offset="40%" stopColor="#60a5fa" />
      <stop offset="100%" stopColor="#1e3a8a" />
    </radialGradient>
    <radialGradient id="e12Crystal" cx="0.5" cy="0.38" r="0.75">
      <stop offset="0%" stopColor="#1b2a55" />
      <stop offset="45%" stopColor="#0b1430" />
      <stop offset="100%" stopColor="#02040c" />
    </radialGradient>

    {/* PCB + chip */}
    <linearGradient id="e12Pcb" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stopColor="#0d3b28" />
      <stop offset="55%" stopColor="#0a2e1f" />
      <stop offset="100%" stopColor="#041a10" />
    </linearGradient>
    <linearGradient id="e12Substrate" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#24443a" />
      <stop offset="100%" stopColor="#0f241c" />
    </linearGradient>
    <linearGradient id="e12DieTop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#cbd5e1" />
      <stop offset="35%" stopColor="#64748b" />
      <stop offset="60%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e12Hbm" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0b1220" />
    </linearGradient>
    <linearGradient id="e12SiSide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e12DiaLayer" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
      <stop offset="30%" stopColor="#a5f3fc" stopOpacity={0.18} />
      <stop offset="60%" stopColor="#ffffff" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#67e8f9" stopOpacity={0.2} />
    </linearGradient>

    <linearGradient id="e12CaptionBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#02040a" stopOpacity={0} />
      <stop offset="28%" stopColor="#02040a" stopOpacity={0.62} />
      <stop offset="72%" stopColor="#02040a" stopOpacity={0.62} />
      <stop offset="100%" stopColor="#02040a" stopOpacity={0.15} />
    </linearGradient>

    <filter id="e12Shadow" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#000000" floodOpacity="0.6" />
    </filter>
    <filter id="e12Glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="e12Blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="12" />
    </filter>
  </defs>
);

const CaptionBand: React.FC = () => <rect x={0} y={1170} width={1080} height={420} fill="url(#e12CaptionBand)" />;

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
          <line x1={pinX} y1={pinY} x2={pinTo.x} y2={pinTo.y} stroke={accent} strokeWidth={2.5} strokeDasharray="5 5" opacity={0.85} />
          <circle cx={pinTo.x} cy={pinTo.y} r={5.5} fill={accent} />
        </g>
      ) : null}
      <rect x={sx - w / 2} y={sy - h / 2} width={w} height={h} rx={26} fill="rgba(7, 13, 28, 0.88)" stroke={accent} strokeWidth={2.5} filter="url(#e12Shadow)" />
      <text x={sx} y={sy + 9} textAnchor="middle" fill={accent} fontSize={24} fontWeight={900} letterSpacing="0.04em" fontFamily={SVG_FONT}>
        {label}
      </text>
      {strike > 0.01 ? (
        <line
          x1={sx - w / 2 + 10}
          y1={sy + 2}
          x2={sx - w / 2 + 10 + (w - 20) * clamp01(strike)}
          y2={sy - 2}
          stroke={C.crimson}
          strokeWidth={6}
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
};

/** Big physical on-screen number (°C, W, W/m·K). */
const BigNum: React.FC<{ x: number; y: number; value: string; unit?: string; color: string; size?: number; k?: number }> = ({
  x,
  y,
  value,
  unit,
  color,
  size = 110,
  k = 1,
}) => {
  if (k <= 0.01) return null;
  return (
    <g opacity={clamp01(k * 1.5)} transform={`translate(${x}, ${y}) scale(${0.7 + 0.3 * k}) translate(${-x}, ${-y})`}>
      <text
        x={x}
        y={y}
        textAnchor="middle"
        fontSize={size}
        fontWeight={900}
        fill={color}
        stroke="#020617"
        strokeWidth={8}
        paintOrder="stroke fill"
        fontFamily={SVG_FONT}
        letterSpacing="-0.01em"
      >
        {value}
        {unit ? (
          <tspan fontSize={size * 0.34} dx={14} fontWeight={800} fill="#e2e8f0">
            {unit}
          </tspan>
        ) : null}
      </text>
    </g>
  );
};

const Sparkle: React.FC<{ x: number; y: number; s: number; op?: number }> = ({ x, y, s, op = 1 }) =>
  op > 0.02 ? (
    <polygon
      transform={`translate(${x}, ${y})`}
      points={`0,${-s} ${s * 0.16},${-s * 0.16} ${s},0 ${s * 0.16},${s * 0.16} 0,${s} ${-s * 0.16},${s * 0.16} ${-s},0 ${-s * 0.16},${-s * 0.16}`}
      fill="#ffffff"
      opacity={op}
    />
  ) : null;

/* ------------------------------------------------------------------ */
/* Desk environment                                                    */
/* ------------------------------------------------------------------ */

const GRAIN = Array.from({ length: 28 }, (_, i) => {
  const f = i / 27;
  const y = 488 + Math.pow(f, 1.45) * 1430;
  const a = (hash(i + 3) - 0.5) * 26;
  const b = (hash(i + 40) - 0.5) * 20;
  return {
    d: `M -20 ${y} C 260 ${y + a} 520 ${y - b} 760 ${y + b * 0.6} S 1040 ${y - a * 0.5} 1100 ${y}`,
    w: 1 + f * 2.6,
    o: 0.2 + hash(i + 70) * 0.3,
  };
});
const PLANKS = [-420, 40, 390, 700, 1050, 1500];

const DeskBg: React.FC<{ lamp?: number }> = ({ lamp = 1 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e12Wall)" />
    <ellipse cx={540} cy={250} rx={600} ry={330} fill="url(#e12AmberHalo)" opacity={0.2 * lamp} />
    <rect x={0} y={470} width={1080} height={1450} fill="url(#e12Wood)" />
    {PLANKS.map((x) => (
      <line key={x} x1={x} y1={470} x2={540 + (x - 540) * 2.6} y2={1920} stroke="#1a0c05" strokeWidth={4} opacity={0.55} />
    ))}
    {GRAIN.map((g, i) => (
      <path key={i} d={g.d} fill="none" stroke="#2b1509" strokeWidth={g.w} opacity={g.o} />
    ))}
    <ellipse cx={170} cy={1430} rx={60} ry={14} fill="none" stroke="#2b1509" strokeWidth={3} opacity={0.45} />
    <ellipse cx={170} cy={1430} rx={30} ry={7} fill="#2b1509" opacity={0.35} />
    <rect x={0} y={466} width={1080} height={7} fill="#d4a373" opacity={0.45} />
    <ellipse cx={540} cy={760} rx={620} ry={360} fill="url(#e12AmberHalo)" opacity={0.08 * lamp} />
    <CaptionBand />
  </g>
);

/* ------------------------------------------------------------------ */
/* Ice cube + upright plate rig                                        */
/* ------------------------------------------------------------------ */

const CUBE_W = 330;
const TOP_Y = 650;
const MID_Y = 615;
const BACK_Y = 580;
const BOT_Y = 980;
const PLATE_W = 240;
const PLATE_H = 380;

function plateGeom(cx: number, depth: number) {
  const pcx = cx + 25;
  const pbot = MID_Y + depth * (BOT_Y - 35 - MID_Y);
  return { pcx, pbot, ptop: pbot - PLATE_H, px0: pcx - PLATE_W / 2, px1: pcx + PLATE_W / 2 };
}

const BUBBLES = Array.from({ length: 9 }, (_, i) => ({ u: 0.1 + hash(i + 5) * 0.8, v: 0.15 + hash(i + 25) * 0.75, r: 2 + hash(i + 45) * 4 }));

const UprightPlate: React.FC<{ kind: "diamond" | "plastic"; px0: number; ptop: number; gt: number }> = ({ kind, px0, ptop, gt }) => {
  const px1 = px0 + PLATE_W;
  const pbot = ptop + PLATE_H;
  if (kind === "plastic") {
    return (
      <g>
        <polygon points={`${px1},${ptop} ${px1 + 10},${ptop - 8} ${px1 + 10},${pbot - 8} ${px1},${pbot}`} fill="#a8a29e" />
        <polygon points={`${px0},${ptop} ${px0 + 10},${ptop - 8} ${px1 + 10},${ptop - 8} ${px1},${ptop}`} fill="#fafaf9" />
        <rect x={px0} y={ptop} width={PLATE_W} height={PLATE_H} rx={4} fill="url(#e12Plastic)" stroke="#a8a29e" strokeWidth={3} />
        <rect x={px0 + 14} y={ptop + 14} width={PLATE_W - 28} height={PLATE_H - 28} rx={3} fill="none" stroke="#ffffff" strokeOpacity={0.4} strokeWidth={2} />
        <circle cx={px0 + 40} cy={pbot - 40} r={9} fill="none" stroke="#a8a29e" strokeWidth={2} />
      </g>
    );
  }
  return (
    <g>
      <polygon points={`${px1},${ptop} ${px1 + 10},${ptop - 8} ${px1 + 10},${pbot - 8} ${px1},${pbot}`} fill="#cffafe" opacity={0.6} />
      <polygon points={`${px0},${ptop} ${px0 + 10},${ptop - 8} ${px1 + 10},${ptop - 8} ${px1},${ptop}`} fill="#ffffff" opacity={0.85} />
      <rect x={px0} y={ptop} width={PLATE_W} height={PLATE_H} rx={4} fill="url(#e12Diamond)" stroke="#f0fdff" strokeWidth={3} />
      <rect x={px0 + 16} y={ptop + 16} width={PLATE_W - 32} height={PLATE_H - 32} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} />
      {[
        [px0, ptop, px0 + 16, ptop + 16],
        [px1, ptop, px1 - 16, ptop + 16],
        [px0, pbot, px0 + 16, pbot - 16],
        [px1, pbot, px1 - 16, pbot - 16],
      ].map(([a, b, c2, d], i) => (
        <line key={i} x1={a} y1={b} x2={c2} y2={d} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
      ))}
      <polygon points={`${px0 + 40},${ptop + 4} ${px0 + 104},${ptop + 4} ${px0 + 4},${ptop + 170} ${px0 + 4},${ptop + 104}`} fill="#ffffff" opacity={0.3} />
      {["#f472b6", "#a78bfa", "#22d3ee"].map((col, i) => (
        <line key={col} x1={px1 - 30 - i * 7} y1={ptop + 60} x2={px1 - 70 - i * 7} y2={ptop + 220} stroke={col} strokeWidth={3} opacity={0.45} />
      ))}
      <Sparkle x={px0 + 24} y={ptop + 22} s={22} op={0.4 + 0.6 * Math.abs(Math.sin(gt * 2.3))} />
      <Sparkle x={px1 - 30} y={ptop + 150} s={16} op={0.3 + 0.7 * Math.abs(Math.sin(gt * 1.7 + 1))} />
    </g>
  );
};

/** Room-heat particles drifting from the air into a plate. Diamond: they race down to the melt line. Plastic: they stall. */
const HeatParticles: React.FC<{ cx: number; depth: number; gt: number; n: number; stall?: boolean; boost?: number; op?: number }> = ({
  cx,
  depth,
  gt,
  n,
  stall = false,
  boost = 1,
  op = 1,
}) => {
  const g = plateGeom(cx, depth);
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const u = (gt * (stall ? 0.35 : 0.55) * boost + i / n) % 1;
        const sx = g.pcx + (hash(i + 11) - 0.5) * 620;
        const sy = 150 + hash(i + 31) * 360;
        const ex = Math.max(g.px0 + 14, Math.min(g.px1 - 14, sx));
        const ey = Math.max(g.ptop + 24, Math.min(MID_Y - 20, sy + 80));
        let x: number;
        let y: number;
        let a: number;
        if (u < 0.55) {
          const k = easeInOut(u / 0.55);
          x = lerp(sx, ex, k);
          y = lerp(sy, ey, k);
          a = clamp01(u * 6);
        } else if (stall) {
          x = ex + Math.sin(gt * 9 + i) * 3;
          y = ey;
          a = clamp01((1 - u) * 2.4) * 0.8;
        } else {
          const k = (u - 0.55) / 0.45;
          x = ex;
          y = lerp(ey, g.pbot - 6, k * k);
          a = 1 - clamp01((k - 0.85) * 6);
        }
        return (
          <g key={i} opacity={a * op}>
            <circle cx={x} cy={y} r={13} fill="url(#e12AmberHalo)" />
            <circle cx={x} cy={y} r={4.5} fill="#fff7ed" />
          </g>
        );
      })}
    </g>
  );
};

const IceCube: React.FC<{
  cx: number;
  depth: number;
  kind: "diamond" | "plastic";
  gt: number;
  split?: number;
  glow?: number;
  heat?: number;
  heatBoost?: number;
}> = ({ cx, depth, kind, gt, split = 0, glow = 0, heat = 1, heatBoost = 1 }) => {
  const x0 = cx - CUBE_W / 2;
  const x1 = cx + CUBE_W / 2;
  const g = plateGeom(cx, depth);
  const melt = kind === "diamond" ? clamp01(depth * 2.2) : 0;
  const cutBot = BOT_Y - 35;
  return (
    <g>
      <ellipse cx={cx + 30} cy={BOT_Y + 14} rx={220} ry={28} fill="#000000" opacity={0.45} />
      {melt > 0.01 ? (
        <ellipse cx={cx + 6} cy={BOT_Y + 16} rx={180 + 90 * depth + 30 * split} ry={30 + 10 * depth} fill="url(#e12Water)" opacity={0.5 + 0.5 * melt} />
      ) : null}
      {/* Back half of the ice */}
      <g transform={`translate(0, ${-18 * split})`}>
        <polygon points={`${x0 + 25},${MID_Y} ${x1 + 25},${MID_Y} ${x1 + 50},${BACK_Y} ${x0 + 50},${BACK_Y}`} fill="url(#e12IceTop)" stroke="#f0fbff" strokeOpacity={0.6} strokeWidth={2} />
        <polygon points={`${x1 + 25},${MID_Y} ${x1 + 50},${BACK_Y} ${x1 + 50},${BOT_Y - 70} ${x1 + 25},${cutBot}`} fill="url(#e12IceSide)" />
        <rect x={x0 + 25} y={MID_Y} width={CUBE_W} height={cutBot - MID_Y} fill="url(#e12IceFront)" opacity={0.5} />
      </g>
      {kind === "diamond" && depth > 0.01 ? (
        <rect x={g.px0 - 6} y={MID_Y} width={PLATE_W + 12} height={g.pbot - MID_Y} fill="#7dd3fc" opacity={0.25} />
      ) : null}
      <UprightPlate kind={kind} px0={g.px0} ptop={g.ptop} gt={gt} />
      {/* Front half of the ice (translucent, plate shows through) */}
      <g transform={`translate(0, ${34 * split})`}>
        <polygon points={`${x0},${TOP_Y} ${x1},${TOP_Y} ${x1 + 25},${MID_Y} ${x0 + 25},${MID_Y}`} fill="url(#e12IceTop)" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} />
        <polygon points={`${x1},${TOP_Y} ${x1 + 25},${MID_Y} ${x1 + 25},${cutBot} ${x1},${BOT_Y}`} fill="url(#e12IceSide)" />
        <rect x={x0} y={TOP_Y} width={CUBE_W} height={BOT_Y - TOP_Y} rx={10} fill="url(#e12IceFront)" stroke="#f0fbff" strokeOpacity={0.75} strokeWidth={3} />
        <rect x={x0 + 18} y={TOP_Y + 20} width={14} height={BOT_Y - TOP_Y - 60} rx={7} fill="#ffffff" opacity={0.35} />
        <rect x={x0 + 44} y={TOP_Y + 30} width={6} height={BOT_Y - TOP_Y - 120} rx={3} fill="#ffffff" opacity={0.22} />
        {BUBBLES.map((b, i) => (
          <circle key={i} cx={x0 + b.u * CUBE_W} cy={TOP_Y + b.v * (BOT_Y - TOP_Y)} r={b.r} fill="#ffffff" opacity={0.45} />
        ))}
        {kind === "diamond" && melt > 0.01
          ? Array.from({ length: 5 }).map((_, k) => {
              const dx = g.px0 + 10 + k * 50;
              const dy = TOP_Y + ((gt * 95 + hash(k + 3) * 330) % (BOT_Y - TOP_Y));
              return (
                <g key={k} opacity={melt * 0.85}>
                  <line x1={dx} y1={TOP_Y} x2={dx} y2={dy} stroke="#e0f7ff" strokeWidth={3} opacity={0.35} />
                  <ellipse cx={dx} cy={dy} rx={5} ry={9} fill="#f0fbff" />
                </g>
              );
            })
          : null}
      </g>
      {kind === "diamond" && glow > 0.01 ? (
        <ellipse cx={g.pcx} cy={g.pbot + 34 * split * 0} rx={PLATE_W * 0.62} ry={20} fill="url(#e12CyanHalo)" opacity={glow * (0.7 + 0.3 * Math.sin(gt * 9))} />
      ) : null}
      {heat > 0.01 ? <HeatParticles cx={cx} depth={depth} gt={gt} n={kind === "diamond" ? 18 : 9} stall={kind === "plastic"} op={heat} boost={heatBoost} /> : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Flat plate (perspective) + finger                                   */
/* ------------------------------------------------------------------ */

function flatPt(cx: number, cy: number, w: number, h: number, u: number, v: number) {
  const half = lerp(w * 0.4, w * 0.5, (v + 1) / 2);
  return { x: cx + u * half, y: cy + (v * h) / 2 };
}

const FlatPlate: React.FC<{ cx: number; cy: number; w: number; h: number; kind: "diamond" | "plastic"; gt: number; frost?: number; warm?: number }> = ({
  cx,
  cy,
  w,
  h,
  kind,
  gt,
  frost = 0,
  warm = 0,
}) => {
  const tl = flatPt(cx, cy, w, h, -1, -1);
  const tr = flatPt(cx, cy, w, h, 1, -1);
  const br = flatPt(cx, cy, w, h, 1, 1);
  const bl = flatPt(cx, cy, w, h, -1, 1);
  const pts = `${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}`;
  const i0 = flatPt(cx, cy, w, h, -0.86, -0.78);
  const i1 = flatPt(cx, cy, w, h, 0.86, -0.78);
  const i2 = flatPt(cx, cy, w, h, 0.86, 0.78);
  const i3 = flatPt(cx, cy, w, h, -0.86, 0.78);
  const dia = kind === "diamond";
  return (
    <g>
      <ellipse cx={cx + 20} cy={cy + h / 2 + 30} rx={w * 0.56} ry={30} fill="#000000" opacity={0.45} />
      <polygon points={`${bl.x},${bl.y} ${br.x},${br.y} ${br.x},${br.y + 18} ${bl.x},${bl.y + 18}`} fill={dia ? "#67e8f9" : "#a8a29e"} opacity={dia ? 0.55 : 1} />
      <polygon points={pts} fill={dia ? "url(#e12Diamond)" : "url(#e12Plastic)"} stroke={dia ? "#f0fdff" : "#a8a29e"} strokeWidth={3} />
      {dia ? (
        <g>
          <polygon points={`${i0.x},${i0.y} ${i1.x},${i1.y} ${i2.x},${i2.y} ${i3.x},${i3.y}`} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} />
          {[
            [tl, i0],
            [tr, i1],
            [br, i2],
            [bl, i3],
          ].map(([a, b], i) => (
            <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
          ))}
          <polygon
            points={`${tl.x + w * 0.12},${tl.y + 3} ${tl.x + w * 0.26},${tl.y + 3} ${bl.x + w * 0.2},${bl.y - 3} ${bl.x + w * 0.06},${bl.y - 3}`}
            fill="#ffffff"
            opacity={0.26}
          />
          {["#f472b6", "#a78bfa", "#22d3ee"].map((col, i) => (
            <line key={col} x1={tr.x - 40 - i * 8} y1={tr.y + 12} x2={br.x - 90 - i * 8} y2={br.y - 12} stroke={col} strokeWidth={3} opacity={0.4} />
          ))}
          <Sparkle x={tl.x + 20} y={tl.y + 12} s={24} op={0.4 + 0.6 * Math.abs(Math.sin(gt * 2.1))} />
          <Sparkle x={br.x - 50} y={br.y - 30} s={18} op={0.3 + 0.7 * Math.abs(Math.sin(gt * 1.6 + 2))} />
        </g>
      ) : (
        <polygon points={`${i0.x},${i0.y} ${i1.x},${i1.y} ${i2.x},${i2.y} ${i3.x},${i3.y}`} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
      )}
      {frost > 0.01 ? <ellipse cx={cx} cy={cy} rx={w * 0.5} ry={h * 0.62} fill="url(#e12FrostHalo)" opacity={frost * 0.55} /> : null}
      {warm > 0.01 ? <ellipse cx={cx} cy={cy} rx={w * 0.5} ry={h * 0.62} fill="url(#e12AmberHalo)" opacity={warm * 0.3} /> : null}
    </g>
  );
};

const FINGER_ROT = 25;
const FA = { x: Math.sin((FINGER_ROT * Math.PI) / 180), y: -Math.cos((FINGER_ROT * Math.PI) / 180) }; // tip -> knuckle axis

const Finger: React.FC<{ x: number; y: number; chill?: number }> = ({ x, y, chill = 0 }) => (
  <g transform={`translate(${x}, ${y}) rotate(${FINGER_ROT})`} filter="url(#e12Shadow)">
    <path d="M -86 -1100 L -86 -92 Q -86 0 0 0 Q 86 0 86 -92 L 86 -1100 Z" fill="url(#e12Skin)" />
    <path d="M -56 -78 Q -60 -222 0 -230 Q 60 -222 56 -78 Q 0 -46 -56 -78 Z" fill="url(#e12Nail)" stroke="#c4867a" strokeWidth={2} />
    <path d="M -52 -86 Q 0 -60 52 -86" fill="none" stroke="#ffffff" strokeWidth={6} opacity={0.6} />
    <path d="M -46 -200 Q 0 -214 46 -200" fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.4} />
    {[-430, -455, -480].map((yy) => (
      <path key={yy} d={`M -54 ${yy} Q 0 ${yy - 14} 54 ${yy}`} fill="none" stroke="#7c4128" strokeWidth={3} opacity={0.45} />
    ))}
    <rect x={-64} y={-1000} width={16} height={880} rx={8} fill="#ffffff" opacity={0.12} />
    {chill > 0.01 ? <ellipse cx={0} cy={-40} rx={110} ry={90} fill="url(#e12FrostHalo)" opacity={chill * 0.7} /> : null}
  </g>
);

const FROST_STARS = Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2 + hash(i) * 0.4, r: 0.75 + hash(i + 8) * 0.5, s: 10 + hash(i + 16) * 10 }));

/* ------------------------------------------------------------------ */
/* Diamond lattice (true diamond-cubic geometry, projected in 3D)      */
/* ------------------------------------------------------------------ */

type V3 = [number, number, number];
const LN = 2;
const BASIS: V3[] = [
  [0, 0, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [0.5, 0.5, 0],
  [0.25, 0.25, 0.25],
  [0.25, 0.75, 0.75],
  [0.75, 0.25, 0.75],
  [0.75, 0.75, 0.25],
];
const RAW_ATOMS: V3[] = (() => {
  const seen = new Set<string>();
  const out: V3[] = [];
  for (let i = -1; i <= LN; i++)
    for (let j = -1; j <= LN; j++)
      for (let k = -1; k <= LN; k++)
        for (const b of BASIS) {
          const p: V3 = [i + b[0], j + b[1], k + b[2]];
          if (p.every((c) => c >= -1e-6 && c <= LN + 1e-6)) {
            const key = p.map((c) => c.toFixed(3)).join(",");
            if (!seen.has(key)) {
              seen.add(key);
              out.push(p);
            }
          }
        }
  return out;
})();
const BOND_LEN = Math.sqrt(3) / 4;
const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const RAW_BONDS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < RAW_ATOMS.length; i++)
    for (let j = i + 1; j < RAW_ATOMS.length; j++) if (Math.abs(dist3(RAW_ATOMS[i], RAW_ATOMS[j]) - BOND_LEN) < 0.02) out.push([i, j]);
  return out;
})();
// Keep only bonded atoms, remap indices.
const KEEP = RAW_ATOMS.map((_, i) => RAW_BONDS.some((b) => b[0] === i || b[1] === i));
const REMAP: number[] = [];
const ATOMS: V3[] = [];
RAW_ATOMS.forEach((p, i) => {
  if (KEEP[i]) {
    REMAP[i] = ATOMS.length;
    ATOMS.push(p);
  }
});
const BONDS: [number, number][] = RAW_BONDS.map(([a, b]) => [REMAP[a], REMAP[b]]);
const ADJ: number[][] = ATOMS.map(() => []);
BONDS.forEach(([a, b]) => {
  ADJ[a].push(b);
  ADJ[b].push(a);
});
const MID: V3 = [LN / 2, LN / 2, LN / 2];
const CENTER_ATOM = ATOMS.reduce((best, p, i) => (ADJ[i].length === 4 && dist3(p, MID) < dist3(ATOMS[best], MID) ? i : best), ADJ.findIndex((a) => a.length === 4));
const SOURCE_ATOM = ATOMS.reduce(
  (best, p, i) => (ADJ[i].length === 4 && p[0] + p[1] - p[2] < ATOMS[best][0] + ATOMS[best][1] - ATOMS[best][2] ? i : best),
  CENTER_ATOM,
);
const SRC_DIST = ATOMS.map((p) => dist3(p, ATOMS[SOURCE_ATOM]));
const HEAT_PATH: number[] = (() => {
  const prev = ATOMS.map(() => -1);
  const seen = ATOMS.map(() => false);
  const q = [SOURCE_ATOM];
  seen[SOURCE_ATOM] = true;
  while (q.length) {
    const c = q.shift() as number;
    for (const n of ADJ[c])
      if (!seen[n]) {
        seen[n] = true;
        prev[n] = c;
        q.push(n);
      }
  }
  let far = SOURCE_ATOM;
  ATOMS.forEach((_, i) => {
    if (seen[i] && ADJ[i].length >= 2 && SRC_DIST[i] > SRC_DIST[far]) far = i;
  });
  const path: number[] = [];
  for (let c = far; c !== -1; c = prev[c]) path.unshift(c);
  return path;
})();
const PATH_INDEX = new Map(HEAT_PATH.map((a, i) => [a, i] as [number, number]));

const L_CX = 540;
const L_CY = 650;
const L_S = 285;

function project(p: V3, yaw: number, pitch: number) {
  const x = p[0] - LN / 2;
  const y = p[1] - LN / 2;
  const z = p[2] - LN / 2;
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  const k = 1 / (1 + z2 * 0.2);
  return { x: L_CX + x1 * L_S * k, y: L_CY + y2 * L_S * k, z: z2, k };
}

interface AtomFx {
  dx?: number;
  dy?: number;
  hot?: number;
  hi?: number;
}
interface BondFx {
  hot?: number;
  hi?: number;
}

const Lattice: React.FC<{
  yaw: number;
  pitch: number;
  atomFx?: (i: number) => AtomFx;
  bondFx?: (a: number, b: number) => BondFx;
  flash?: number;
}> = ({ yaw, pitch, atomFx, bondFx, flash = 0 }) => {
  const P = ATOMS.map((p, i) => {
    const pr = project(p, yaw, pitch);
    const fx = atomFx ? atomFx(i) : {};
    return { ...pr, x: pr.x + (fx.dx ?? 0), y: pr.y + (fx.dy ?? 0), hot: fx.hot ?? 0, hi: fx.hi ?? 0 };
  });
  type Item = { z: number; el: React.ReactNode };
  const items: Item[] = [];
  BONDS.forEach(([a, b], bi) => {
    const A = P[a];
    const B = P[b];
    const fx = bondFx ? bondFx(a, b) : {};
    const k = (A.k + B.k) / 2;
    const fog = clamp01(0.35 + (k - 0.82) * 1.9);
    items.push({
      z: (A.z + B.z) / 2 + 0.001,
      el: (
        <g key={`b${bi}`} opacity={fog}>
          <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#64748b" strokeWidth={9 * k} strokeLinecap="round" />
          <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#cbd5e1" strokeWidth={2.5 * k} strokeLinecap="round" opacity={0.6} />
          {flash > 0.01 ? <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#e0f2fe" strokeWidth={6 * k} opacity={flash} strokeLinecap="round" /> : null}
          {(fx.hi ?? 0) > 0.01 ? <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={C.cyan} strokeWidth={11 * k} opacity={fx.hi} strokeLinecap="round" /> : null}
          {(fx.hot ?? 0) > 0.01 ? <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={C.orange} strokeWidth={10 * k} opacity={fx.hot} strokeLinecap="round" /> : null}
        </g>
      ),
    });
  });
  P.forEach((a, i) => {
    const r = 20 * a.k;
    const fog = clamp01(0.4 + (a.k - 0.82) * 1.9);
    items.push({
      z: a.z,
      el: (
        <g key={`a${i}`} opacity={fog}>
          {a.hot > 0.05 ? <circle cx={a.x} cy={a.y} r={r * 2.6} fill="url(#e12AmberHalo)" opacity={a.hot} /> : null}
          {a.hi > 0.05 ? <circle cx={a.x} cy={a.y} r={r * 2.8} fill="url(#e12CyanHalo)" opacity={a.hi} /> : null}
          <circle cx={a.x} cy={a.y} r={r} fill={a.hot > 0.45 ? "url(#e12CarbonHot)" : "url(#e12Carbon)"} />
        </g>
      ),
    });
  });
  items.sort((p, q) => q.z - p.z);
  return <g>{items.map((it) => it.el)}</g>;
};

function atomScreen(i: number, yaw: number, pitch: number) {
  return project(ATOMS[i], yaw, pitch);
}

const DUST = Array.from({ length: 60 }, (_, i) => ({ x: hash(i + 500) * 1080, y: hash(i + 560) * 1180, r: 1 + hash(i + 620) * 2.2, ph: hash(i + 680) * 6.28 }));

const CrystalBg: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e12Crystal)" />
    {[
      "0,0 380,0 1080,900 1080,1240",
      "640,0 900,0 1080,320 1080,520",
      "0,700 0,980 700,1920 420,1920",
    ].map((pts, i) => (
      <polygon key={i} points={pts} fill="#a5f3fc" opacity={0.035 + 0.015 * Math.sin(t * 0.8 + i)} />
    ))}
    {DUST.map((d, i) => (
      <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#e0f2fe" opacity={0.15 + 0.35 * Math.abs(Math.sin(t * 1.3 + d.ph))} />
    ))}
    <CaptionBand />
  </g>
);

/* ------------------------------------------------------------------ */
/* Rods test (copper vs diamond)                                       */
/* ------------------------------------------------------------------ */

const ROD_X0 = 210;
const ROD_X1 = 900;

const Heater: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <ellipse cx={130} cy={640} rx={230} ry={420} fill="url(#e12AmberHalo)" opacity={0.35 + 0.05 * Math.sin(t * 7)} />
    <rect x={40} y={340} width={175} height={600} rx={18} fill="url(#e12MetalV)" stroke="#334155" strokeWidth={3} filter="url(#e12Shadow)" />
    <rect x={70} y={380} width={115} height={520} rx={10} fill="#1c0a05" />
    <polyline
      points={Array.from({ length: 16 }, (_, i) => `${i % 2 ? 160 : 95},${395 + i * 32}`).join(" ")}
      fill="none"
      stroke="#fb923c"
      strokeWidth={9}
      strokeLinejoin="round"
      filter="url(#e12Glow)"
      opacity={0.85 + 0.15 * Math.sin(t * 11)}
    />
    {[0, 1, 2].map((i) => {
      const u = (t * 0.6 + i / 3) % 1;
      return (
        <path
          key={i}
          d={`M ${100 + i * 25} ${340 - u * 160} q 12 -20 0 -40 t 0 -40`}
          fill="none"
          stroke="#fed7aa"
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.4 * (1 - u)}
        />
      );
    })}
  </g>
);

const Rod: React.FC<{ y: number; kind: "copper" | "diamond"; p: number; t: number }> = ({ y, kind, p, t }) => {
  const fx = ROD_X0 + (ROD_X1 - ROD_X0) * clamp01(p);
  const reached = p >= 1;
  const melt = reached ? clamp01((p - 1) * 2) : 0;
  return (
    <g>
      <ellipse cx={560} cy={y + 70} rx={420} ry={20} fill="#000000" opacity={0.4} />
      <rect x={ROD_X0} y={y - 40} width={ROD_X1 - ROD_X0} height={80} rx={10} fill={kind === "copper" ? "url(#e12CopperRod)" : "url(#e12DiamondRod)"} stroke={kind === "copper" ? "#7c2d12" : "#e0f2fe"} strokeWidth={2.5} />
      {kind === "diamond" ? (
        <g>
          {[0.2, 0.45, 0.7].map((f) => (
            <line key={f} x1={ROD_X0 + (ROD_X1 - ROD_X0) * f} y1={y - 38} x2={ROD_X0 + (ROD_X1 - ROD_X0) * f + 40} y2={y + 38} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
          ))}
          <Sparkle x={ROD_X0 + 520} y={y - 22} s={18} op={0.4 + 0.6 * Math.abs(Math.sin(t * 2))} />
        </g>
      ) : null}
      {p > 0.005 ? (
        <g>
          <rect x={ROD_X0} y={y - 40} width={Math.max(1, fx - ROD_X0)} height={80} rx={10} fill="url(#e12HeatFront)" opacity={0.95} />
          <ellipse cx={fx} cy={y} rx={110} ry={90} fill="url(#e12AmberHalo)" opacity={reached ? 0.5 : 0.9 + 0.1 * Math.sin(t * 12)} />
          {!reached ? <ellipse cx={fx} cy={y} rx={12} ry={36} fill="#ffffff" filter="url(#e12Glow)" /> : null}
        </g>
      ) : null}
      <ellipse cx={ROD_X1} cy={y} rx={14} ry={40} fill={kind === "copper" ? "#fdba74" : "#ecfeff"} stroke={kind === "copper" ? "#7c2d12" : "#a5f3fc"} strokeWidth={2} />
      {/* Ice cube waiting at the cold end */}
      <g transform={`translate(0, ${melt * 18})`}>
        <polygon points={`914,${y - 62} 1030,${y - 62} 1050,${y - 82} 934,${y - 82}`} fill="url(#e12IceTop)" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} />
        <polygon points={`1030,${y - 62} 1050,${y - 82} 1050,${y + 42 - melt * 18} 1030,${y + 62 - melt * 18}`} fill="url(#e12IceSide)" />
        <rect x={914} y={y - 62} width={116} height={124 - melt * 18} rx={6} fill="url(#e12IceFront)" stroke="#f0fbff" strokeOpacity={0.8} strokeWidth={2.5} />
        <rect x={924} y={y - 52} width={8} height={90} rx={4} fill="#ffffff" opacity={0.35} />
      </g>
      {melt > 0.01 ? (
        <g>
          <ellipse cx={975} cy={y + 76} rx={70 + 40 * melt} ry={12} fill="url(#e12Water)" opacity={0.9} />
          {[0, 1, 2].map((k) => {
            const dy = ((t * 120 + k * 33) % 70) | 0;
            return <ellipse key={k} cx={935 + k * 34} cy={y + 2 + dy} rx={4} ry={8} fill="#f0fbff" opacity={0.85 * melt} />;
          })}
          <circle cx={918} cy={y} r={40} fill="url(#e12CyanHalo)" opacity={0.6 * melt} />
        </g>
      ) : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Thermometer                                                         */
/* ------------------------------------------------------------------ */

const Thermo: React.FC<{ cx: number; top: number; tipY: number; reading: string; ok?: number }> = ({ cx, top, tipY, reading, ok = 0 }) => (
  <g>
    <rect x={cx - 6} y={top + 150} width={12} height={tipY - top - 170} fill="url(#e12MetalV)" />
    <polygon points={`${cx - 6},${tipY - 20} ${cx + 6},${tipY - 20} ${cx},${tipY}`} fill="#cbd5e1" />
    <path d={`M ${cx + 90} ${top + 40} Q ${cx + 150} ${top - 40} ${cx + 210} ${top - 10}`} fill="none" stroke="#111827" strokeWidth={8} strokeLinecap="round" />
    <rect x={cx - 112} y={top} width={224} height={150} rx={28} fill="#1f2937" stroke="#4b5563" strokeWidth={3} filter="url(#e12Shadow)" />
    <rect x={cx - 94} y={top + 20} width={188} height={84} rx={10} fill="url(#e12Lcd)" stroke={ok > 0.5 ? C.emerald : "#0f172a"} strokeWidth={ok > 0.5 ? 4 : 2} />
    <text x={cx} y={top + 80} textAnchor="middle" fontSize={50} fontWeight={800} fill="#14301a" fontFamily='"Consolas", "Segoe UI", monospace'>
      {reading}
    </text>
    <circle cx={cx - 40} cy={top + 128} r={9} fill="#374151" stroke="#6b7280" strokeWidth={2} />
    <circle cx={cx + 40} cy={top + 128} r={9} fill="#b91c1c" stroke="#6b7280" strokeWidth={2} />
  </g>
);

/* ------------------------------------------------------------------ */
/* PCB / GPU                                                           */
/* ------------------------------------------------------------------ */

const TRACE_GROUPS = Array.from({ length: 9 }, (_, g) => ({
  y0: 120 + g * 210,
  jog: 120 + hash(g + 200) * 760,
  dir: hash(g + 230) > 0.5 ? 1 : -1,
}));
const SMDS = Array.from({ length: 46 }, (_, i) => ({
  x: 30 + hash(i + 300) * 1020,
  y: 60 + hash(i + 340) * 1820,
  rot: hash(i + 380) > 0.5 ? 0 : 90,
  cap: hash(i + 420) > 0.55,
}));
const VIAS = Array.from({ length: 40 }, (_, i) => ({ x: hash(i + 460) * 1080, y: hash(i + 520) * 1920 }));

const PcbBg: React.FC<{ dim?: number }> = ({ dim = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e12Pcb)" />
    {TRACE_GROUPS.map((g, gi) => (
      <g key={gi} opacity={0.55}>
        {[0, 1, 2, 3, 4].map((k) => {
          const y = g.y0 + k * 15;
          return (
            <path
              key={k}
              d={`M -10 ${y} H ${g.jog + k * 6} L ${g.jog + k * 6 + 48} ${y + g.dir * 48} H 1090`}
              fill="none"
              stroke="#b87333"
              strokeWidth={4}
            />
          );
        })}
      </g>
    ))}
    {VIAS.map((v, i) => (
      <g key={i}>
        <circle cx={v.x} cy={v.y} r={9} fill="#c08a3e" opacity={0.7} />
        <circle cx={v.x} cy={v.y} r={4} fill="#06140d" />
      </g>
    ))}
    {SMDS.map((s, i) => (
      <g key={i} transform={`translate(${s.x}, ${s.y}) rotate(${s.rot})`}>
        <rect x={-15} y={-7} width={30} height={14} rx={2} fill={s.cap ? "#a16207" : "#111827"} />
        <rect x={-15} y={-7} width={7} height={14} fill="#d1d5db" />
        <rect x={8} y={-7} width={7} height={14} fill="#d1d5db" />
      </g>
    ))}
    {["C12", "R7", "U3", "L2"].map((s, i) => (
      <text key={s} x={80 + i * 270} y={1150 - (i % 2) * 40} fontSize={20} fill="#e5e7eb" opacity={0.35} fontFamily={SVG_FONT} fontWeight={700}>
        {s}
      </text>
    ))}
    {dim > 0.01 ? <rect x={0} y={0} width={1080} height={1920} fill="#020617" opacity={dim} /> : null}
    <CaptionBand />
  </g>
);

const GpuPackage: React.FC<{ heat: number; red: number; t: number }> = ({ heat, red, t }) => (
  <g>
    <g filter="url(#e12Shadow)">
      <rect x={200} y={380} width={680} height={580} rx={14} fill="url(#e12Substrate)" stroke="#0b3b2a" strokeWidth={3} />
    </g>
    {Array.from({ length: 20 }).map((_, i) => (
      <g key={i}>
        <rect x={218 + i * 33} y={388} width={14} height={6} fill="#d4a017" opacity={0.8} />
        <rect x={218 + i * 33} y={946} width={14} height={6} fill="#d4a017" opacity={0.8} />
      </g>
    ))}
    {Array.from({ length: 10 }).map((_, i) => (
      <g key={i}>
        <rect x={384} y={420 + i * 52} width={12} height={22} rx={2} fill="#a16207" />
        <rect x={684} y={420 + i * 52} width={12} height={22} rx={2} fill="#a16207" />
      </g>
    ))}
    {[
      [236, 430],
      [236, 700],
      [714, 430],
      [714, 700],
    ].map(([x, y], i) => (
      <g key={i}>
        <rect x={x} y={y} width={130} height={220} rx={8} fill="url(#e12Hbm)" stroke="#475569" strokeWidth={2.5} />
        {[1, 2, 3, 4].map((k) => (
          <line key={k} x1={x + 8} y1={y + k * 44} x2={x + 122} y2={y + k * 44} stroke="#1e293b" strokeWidth={2} />
        ))}
        <text x={x + 65} y={y + 120} textAnchor="middle" fontSize={20} fontWeight={800} fill="#94a3b8" fontFamily={SVG_FONT}>
          HBM
        </text>
      </g>
    ))}
    <rect x={404} y={440} width={272} height={460} rx={8} fill="url(#e12DieTop)" stroke="#e2e8f0" strokeWidth={3} />
    {Array.from({ length: 6 }).map((_, i) => (
      <line key={`v${i}`} x1={404 + (i + 1) * 39} y1={448} x2={404 + (i + 1) * 39} y2={892} stroke="#1e293b" strokeWidth={1.5} opacity={0.4} />
    ))}
    {Array.from({ length: 10 }).map((_, i) => (
      <line key={`h${i}`} x1={412} y1={440 + (i + 1) * 42} x2={668} y2={440 + (i + 1) * 42} stroke="#1e293b" strokeWidth={1.5} opacity={0.4} />
    ))}
    <polygon points="420,446 500,446 420,560" fill="#ffffff" opacity={0.22} />
    {heat > 0.01 ? <ellipse cx={540} cy={670} rx={230} ry={300} fill="url(#e12HotHalo)" opacity={heat * 0.75} /> : null}
    {red > 0.01 ? <rect x={404} y={440} width={272} height={460} rx={8} fill="#ef4444" opacity={red * (0.25 + 0.2 * Math.sin(t * 10))} /> : null}
    {heat > 0.05
      ? [0, 1, 2, 3].map((i) => {
          const u = (t * 0.7 + i / 4) % 1;
          return (
            <path
              key={i}
              d={`M ${450 + i * 60} ${430 - u * 220} q 14 -22 0 -44 t 0 -44`}
              fill="none"
              stroke="#fed7aa"
              strokeWidth={4}
              strokeLinecap="round"
              opacity={heat * 0.5 * (1 - u)}
            />
          );
        })
      : null}
  </g>
);

const PowerConnector: React.FC = () => (
  <g>
    {Array.from({ length: 12 }).map((_, i) => (
      <path
        key={i}
        d={`M ${398 + i * 24} 150 C ${398 + i * 24} 90 ${380 + i * 30} 40 ${360 + i * 34} -10`}
        fill="none"
        stroke={i % 2 ? "#facc15" : "#111827"}
        strokeWidth={13}
      />
    ))}
    <rect x={380} y={140} width={320} height={100} rx={10} fill="#111827" stroke="#374151" strokeWidth={3} filter="url(#e12Shadow)" />
    {Array.from({ length: 12 }).map((_, i) => (
      <rect key={i} x={394 + (i % 6) * 50} y={160 + Math.floor(i / 6) * 40} width={30} height={26} rx={4} fill="#030712" stroke="#4b5563" strokeWidth={2} />
    ))}
  </g>
);

const TRACE_XS = [420, 480, 540, 600, 660];

/* ------------------------------------------------------------------ */
/* Die cutaway slab                                                    */
/* ------------------------------------------------------------------ */

function dieUV(u: number, v: number) {
  return { x: lerp(lerp(220, 860, u), lerp(100, 980, u), v), y: lerp(440, 900, v), s: lerp(0.78, 1.1, v) };
}
const HOTSPOTS = [
  { u: 0.3, v: 0.35, r: 70 },
  { u: 0.7, v: 0.3, r: 52 },
  { u: 0.56, v: 0.74, r: 60 },
];

const Gauge: React.FC<{ cx: number; cy: number; val: number; t: number }> = ({ cx, cy, val, t }) => {
  const a = lerp(-120, 120, clamp01(val)) + Math.sin(t * 30) * 1.2;
  const ar = (a * Math.PI) / 180;
  const r = 100;
  const arc = (from: number, to: number) => {
    const p0 = ((from - 90) * Math.PI) / 180;
    const p1 = ((to - 90) * Math.PI) / 180;
    const rr = r - 18;
    return `M ${cx + rr * Math.cos(p0)} ${cy + rr * Math.sin(p0)} A ${rr} ${rr} 0 0 1 ${cx + rr * Math.cos(p1)} ${cy + rr * Math.sin(p1)}`;
  };
  return (
    <g filter="url(#e12Shadow)">
      <circle cx={cx} cy={cy} r={r + 12} fill="url(#e12MetalV)" />
      <circle cx={cx} cy={cy} r={r} fill="#0b1220" />
      <path d={arc(-120, -40)} stroke={C.crimson} strokeWidth={10} fill="none" />
      <path d={arc(-40, 40)} stroke={C.amber} strokeWidth={10} fill="none" />
      <path d={arc(40, 120)} stroke={C.emerald} strokeWidth={10} fill="none" />
      <line x1={cx} y1={cy} x2={cx + Math.sin(ar) * (r - 26)} y2={cy - Math.cos(ar) * (r - 26)} stroke="#f8fafc" strokeWidth={6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={10} fill="url(#e12MetalV)" />
      <text x={cx} y={cy + 52} textAnchor="middle" fontSize={24} fontWeight={900} fill="#e2e8f0" fontFamily={SVG_FONT}>
        {Math.round(lerp(40, 100, clamp01(val)))}%
      </text>
    </g>
  );
};

const DieSlab: React.FC<{
  hot: number;
  spread?: number;
  fade?: number;
  diamond?: number;
  dropY?: number;
  flash?: number;
  stuck?: number;
  t: number;
}> = ({ hot, spread = 0, fade = 0, diamond = 0, dropY = 0, flash = 0, stuck = 0, t }) => {
  const TL = dieUV(0, 0);
  const TR = dieUV(1, 0);
  const BR = dieUV(1, 1);
  const BL = dieUV(0, 1);
  const top = `${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`;
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 6; j++) {
      const a = dieUV(i / 8 + 0.012, j / 6 + 0.015);
      const b = dieUV((i + 1) / 8 - 0.012, j / 6 + 0.015);
      const c2 = dieUV((i + 1) / 8 - 0.012, (j + 1) / 6 - 0.015);
      const d = dieUV(i / 8 + 0.012, (j + 1) / 6 - 0.015);
      cells.push(
        <polygon
          key={`${i}-${j}`}
          points={`${a.x},${a.y} ${b.x},${b.y} ${c2.x},${c2.y} ${d.x},${d.y}`}
          fill={(i + j) % 3 === 0 ? "#3b4a63" : (i * j) % 4 === 1 ? "#4b5a72" : "#334155"}
          stroke="#94a3b8"
          strokeOpacity={0.25}
          strokeWidth={1.2}
        />,
      );
    }
  const glowK = hot * (1 - fade);
  const layerOff = 16;
  const dl = (p: { x: number; y: number }, dx: number) => `${p.x + dx},${p.y - layerOff + dropY}`;
  return (
    <g>
      {/* Substrate + bumps */}
      <rect x={60} y={990} width={960} height={60} rx={8} fill="url(#e12Substrate)" stroke="#0b3b2a" strokeWidth={2} />
      {Array.from({ length: 22 }).map((_, i) => (
        <circle key={i} cx={95 + i * 42} cy={1066} r={11} fill="url(#e12MetalV)" />
      ))}
      {/* Die body */}
      <polygon points={`${BL.x},${BL.y} ${BR.x},${BR.y} ${BR.x},${BR.y + 86} ${BL.x},${BL.y + 86}`} fill="url(#e12SiSide)" stroke="#94a3b8" strokeWidth={2} />
      {[6, 13, 20].map((o) => (
        <line key={o} x1={BL.x} y1={BL.y + o} x2={BR.x} y2={BR.y + o} stroke="#b87333" strokeWidth={3} opacity={0.75} />
      ))}
      <polygon points={top} fill="url(#e12DieTop)" stroke="#e2e8f0" strokeWidth={3} />
      {cells}
      {hot > 0.01 ? <polygon points={top} fill="#f97316" opacity={0.1 * hot * (1 - fade * 0.7)} /> : null}
      {/* Diamond layer */}
      {diamond > 0.01 ? (
        <g opacity={diamond}>
          <polygon
            points={`${dl(BL, -14)} ${dl(BR, 14)} ${BR.x + 14},${BR.y - layerOff + dropY + 20} ${BL.x - 14},${BL.y - layerOff + dropY + 20}`}
            fill="#a5f3fc"
            opacity={0.55}
          />
          <polygon
            points={`${dl(TL, -10)} ${dl(TR, 10)} ${dl(BR, 14)} ${dl(BL, -14)}`}
            fill="url(#e12DiaLayer)"
            stroke="#ecfeff"
            strokeWidth={3}
          />
          {[0.25, 0.5, 0.75].map((f) => {
            const a = dieUV(f, 0);
            const b = dieUV(f - 0.12, 1);
            return <line key={f} x1={a.x} y1={a.y - layerOff + dropY} x2={b.x} y2={b.y - layerOff + dropY} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2} />;
          })}
          <Sparkle x={TL.x + 40} y={TL.y - layerOff + dropY + 14} s={22} op={0.5 + 0.5 * Math.abs(Math.sin(t * 2.2))} />
          <Sparkle x={BR.x - 80} y={BR.y - layerOff + dropY - 30} s={18} op={0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + 1))} />
        </g>
      ) : null}
      {/* Hot spots */}
      {glowK > 0.01
        ? HOTSPOTS.map((h, i) => {
            const p = dieUV(h.u, h.v);
            const flick = 0.88 + 0.12 * Math.sin(t * 13 + i * 2);
            const rx = h.r * p.s * (1 + spread * (diamond > 0.5 ? 1 : 0.15)) * (1 + 0.06 * stuck * Math.sin(t * 8 + i));
            const intensity = glowK * flick / (1 + spread * 0.6);
            return (
              <g key={i}>
                <ellipse cx={p.x} cy={p.y} rx={rx * 1.9} ry={rx * 1.1} fill="url(#e12HotHalo)" opacity={clamp01(intensity)} />
                <ellipse cx={p.x} cy={p.y} rx={rx * 0.35} ry={rx * 0.2} fill="#ffffff" opacity={clamp01(intensity * (1 - spread * 0.3))} />
                {[0, 1].map((k) => {
                  const u = (t * 0.9 + k * 0.5 + i * 0.3) % 1;
                  return (
                    <path
                      key={k}
                      d={`M ${p.x - 14 + k * 28} ${p.y - 30 - u * 120} q 10 -16 0 -32 t 0 -32`}
                      fill="none"
                      stroke="#fed7aa"
                      strokeWidth={3.5}
                      strokeLinecap="round"
                      opacity={intensity * 0.6 * (1 - u)}
                    />
                  );
                })}
              </g>
            );
          })
        : null}
      {flash > 0.01 ? <ellipse cx={540} cy={670} rx={200 + 420 * (1 - flash)} ry={120 + 230 * (1 - flash)} fill="url(#e12CyanHalo)" opacity={flash} /> : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

const REVEAL_C = { x: 540, y: 660 };

const ZoomReveal: React.FC<{ k: number; behind: React.ReactNode; children: React.ReactNode }> = ({ k, behind, children }) => {
  if (k >= 0.999) return <g>{children}</g>;
  const r = lerp(50, 1250, k);
  return (
    <g>
      <g transform={`translate(${REVEAL_C.x}, ${REVEAL_C.y}) scale(${1 + 1.4 * k}) translate(${-REVEAL_C.x}, ${-REVEAL_C.y})`}>{behind}</g>
      <clipPath id="e12RevealClip">
        <circle cx={REVEAL_C.x} cy={REVEAL_C.y} r={r} />
      </clipPath>
      <g clipPath="url(#e12RevealClip)">{children}</g>
      <circle cx={REVEAL_C.x} cy={REVEAL_C.y} r={r} fill="none" stroke={C.cyan} strokeWidth={8} opacity={0.9 * (1 - k)} filter="url(#e12Glow)" />
    </g>
  );
};

const latticeYaw = (gt: number) => 0.55 + gt * 0.11;
const L_PITCH = -0.42;

function renderSceneVisual(lineIndex: number, line: LineTiming, st: number, gt: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: This diamond slices through an ice cube using only room heat.
    case 0: {
      const tRoom = at(line, "room", 4.01);
      const depth = 0.06 + 0.26 * easeOut(clamp01(st / 4.8));
      const g = plateGeom(290, depth);
      const roomPop = pop(fps, st, tRoom - 0.25);
      return (
        <g>
          <DeskBg />
          <ellipse cx={315} cy={620} rx={330} ry={440} fill="url(#e12AmberHalo)" opacity={0.14} />
          <IceCube cx={290} depth={depth} kind="diamond" gt={gt} glow={1} heatBoost={1 + roomPop * 0.6} />
          <IceCube cx={790} depth={0} kind="plastic" gt={gt} heat={0.7} />
          <HudPill cx={300} cy={1090} label={`CUT ${Math.round(depth * 30)} mm`} accent={C.cyan} pinTo={{ x: g.pcx, y: g.pbot + 8 }} />
          <HudPill cx={540} cy={160} label="ROOM 22°C" accent={C.amber} scale={1 + 0.12 * roomPop * Math.max(0, 1 - (st - tRoom))} />
        </g>
      );
    }

    // 1: Beside it, a plastic plate the same size just sits there.
    case 1: {
      const tPl = at(line, "plastic", 0.92);
      const tSame = at(line, "same", 2.31);
      const tSits = at(line, "sits", 3.42);
      const depth = 0.32 + 0.12 * clamp01(st / 4.3);
      const gd = plateGeom(290, depth);
      const gp = plateGeom(790, 0);
      const spot = ramp(st, tPl - 0.2, 0.4);
      const dims = easeOut(ramp(st, tSame - 0.15, 0.5));
      const sits = pop(fps, st, tSits - 0.15);
      const dimLine = (px0: number, y: number) => (
        <g opacity={dims}>
          <line x1={px0} y1={y} x2={px0 + PLATE_W * dims} y2={y} stroke="#f8fafc" strokeWidth={3} />
          <line x1={px0} y1={y - 12} x2={px0} y2={y + 12} stroke="#f8fafc" strokeWidth={3} />
          <line x1={px0 + PLATE_W * dims} y1={y - 12} x2={px0 + PLATE_W * dims} y2={y + 12} stroke="#f8fafc" strokeWidth={3} />
        </g>
      );
      return (
        <g>
          <DeskBg />
          <ellipse cx={815} cy={560} rx={330} ry={440} fill="url(#e12FrostHalo)" opacity={0.12 * spot} />
          <IceCube cx={290} depth={depth} kind="diamond" gt={gt} glow={1} />
          <IceCube cx={790} depth={0} kind="plastic" gt={gt} heat={0.8} />
          {dimLine(gd.px0, gd.ptop - 36)}
          {dimLine(gp.px0, gp.ptop - 36)}
          <HudPill cx={300} cy={1090} label={`CUT ${Math.round(depth * 30)} mm`} accent={C.cyan} pinTo={{ x: gd.pcx, y: gd.pbot + 8 }} />
          <HudPill
            cx={800}
            cy={1090}
            label="PLASTIC: 0 mm"
            accent={C.crimson}
            pinTo={{ x: gp.pcx, y: MID_Y + 4 }}
            opacity={spot}
            scale={1 + 0.1 * sits * Math.max(0, 1 - (st - tSits))}
          />
        </g>
      );
    }

    // 2: Press your fingertip on the diamond, and it feels like ice.
    case 2: {
      const tTip = at(line, "fingertip", 0.82);
      const tDia = at(line, "diamond", 2.1);
      const tIce = at(line, "ice", 4.03);
      const press = easeOut(ramp(st, 0, tTip + 0.4));
      const contact = { x: 560, y: 800 };
      const off = (1 - press) * 300;
      const fx = contact.x + FA.x * off;
      const fy = contact.y + FA.y * off;
      const cold = ramp(st, tDia - 0.3, 0.8);
      const icePop = pop(fps, st, tIce - 0.25, 11, 170);
      return (
        <g>
          <DeskBg />
          <FlatPlate cx={540} cy={800} w={820} h={300} kind="diamond" gt={gt} frost={cold * 0.6} />
          <ellipse cx={contact.x - 40} cy={contact.y + 30} rx={150 * press} ry={40 * press} fill="#000000" opacity={0.3 * press} filter="url(#e12Blur)" />
          {cold > 0.01 ? (
            <g>
              <ellipse cx={contact.x} cy={contact.y} rx={120 + 140 * cold + 40 * icePop} ry={50 + 50 * cold + 16 * icePop} fill="url(#e12FrostHalo)" opacity={0.85 * cold} />
              {FROST_STARS.map((s, i) => (
                <Sparkle
                  key={i}
                  x={contact.x + Math.cos(s.a) * (150 + 70 * icePop) * s.r}
                  y={contact.y + Math.sin(s.a) * (60 + 26 * icePop) * s.r}
                  s={s.s * (0.6 + 0.6 * icePop)}
                  op={cold * (0.5 + 0.5 * Math.abs(Math.sin(gt * 3 + i)))}
                />
              ))}
            </g>
          ) : null}
          <Finger x={fx} y={fy} chill={cold} />
          <HudPill cx={240} cy={540} label="DIAMOND" accent={C.ice} pinTo={{ x: 270, y: 680 }} />
          <HudPill cx={330} cy={1090} label="FEELS ICE-COLD" accent={C.ice} pinTo={{ x: contact.x - 20, y: contact.y + 40 }} opacity={icePop} scale={0.9 + 0.1 * icePop} />
        </g>
      );
    }

    // 3: Zoom inside: every carbon atom is locked to four neighbors in a stiff lattice.
    case 3: {
      const tCarbon = at(line, "carbon", 1.38);
      const tLocked = at(line, "locked", 2.48);
      const tFour = at(line, "four", 3.21);
      const tStiff = at(line, "stiff", 4.77);
      const reveal = easeInOut(ramp(st, 0, 0.9));
      const yaw = latticeYaw(gt);
      const hi = ramp(st, tCarbon - 0.15, 0.35);
      const lock = pop(fps, st, tLocked - 0.1);
      const four = ramp(st, tFour - 0.1, 0.5);
      const flash = ramp(st, tStiff - 0.1, 0.15) * (1 - ramp(st, tStiff + 0.25, 0.6));
      const cp = atomScreen(CENTER_ATOM, yaw, L_PITCH);
      const nb = atomScreen(ADJ[CENTER_ATOM][0], yaw, L_PITCH);
      const isN = (i: number) => ADJ[CENTER_ATOM].includes(i);
      const behind = (
        <g>
          <DeskBg />
          <FlatPlate cx={540} cy={760} w={820} h={300} kind="diamond" gt={gt} />
        </g>
      );
      return (
        <ZoomReveal k={reveal} behind={behind}>
          <CrystalBg t={gt} />
          <Lattice
            yaw={yaw}
            pitch={L_PITCH}
            flash={flash * 0.8}
            atomFx={(i) =>
              i === CENTER_ATOM
                ? { hi, dx: lock > 0 ? Math.sin(st * 50) * 2 * (1 - lock) : 0 }
                : isN(i)
                ? { hi: four * (0.55 + 0.45 * Math.sin(gt * 6)) }
                : {}
            }
            bondFx={(a, b) => (a === CENTER_ATOM || b === CENTER_ATOM ? { hi: Math.max(four, lock * 0.6) } : {})}
          />
          {lock > 0.01 ? <circle cx={cp.x} cy={cp.y} r={40 + 50 * lock} fill="none" stroke={C.cyan} strokeWidth={4} opacity={1 - lock * 0.7} /> : null}
          <HudPill cx={cp.x < 540 ? cp.x + 230 : cp.x - 230} cy={210} label="CARBON" accent={C.cream} pinTo={{ x: cp.x, y: cp.y - 22 }} opacity={hi} />
          <HudPill cx={540} cy={1110} label="4 BONDS EACH" accent={C.cyan} pinTo={{ x: nb.x, y: nb.y + 20 }} opacity={four} scale={0.9 + 0.1 * four} />
        </ZoomReveal>
      );
    }

    // 4: Shake one atom, and the vibration races through the grid like a struck bell.
    case 4: {
      const tVib = at(line, "vibration", 1.57);
      const tRaces = at(line, "races", 2.35);
      const tBell = at(line, "bell", 5.05);
      const yaw = latticeYaw(gt);
      const shake = ramp(st, 0, 0.15) * (1 - 0.6 * ramp(st, tVib + 0.6, 1));
      const r = Math.max(0, st - (tVib - 0.25)) * 1.25;
      const ringK = st > tBell - 0.2 ? Math.exp(-(st - tBell + 0.2) * 1.8) : 0;
      const sp = atomScreen(SOURCE_ATOM, yaw, L_PITCH);
      return (
        <g>
          <CrystalBg t={gt} />
          {r > 0
            ? [0, 0.5, 1].map((o) => {
                const rr = (r - o) * L_S;
                if (rr <= 0) return null;
                return <ellipse key={o} cx={sp.x} cy={sp.y} rx={rr} ry={rr * 0.82} fill="none" stroke={C.orange} strokeWidth={5} opacity={clamp01(0.55 - rr / 1800)} />;
              })
            : null}
          <Lattice
            yaw={yaw}
            pitch={L_PITCH}
            atomFx={(i) => {
              if (i === SOURCE_ATOM) return { dx: Math.sin(st * 46) * 14 * shake, dy: Math.cos(st * 39) * 8 * shake, hot: 0.4 + 0.6 * shake };
              const d = SRC_DIST[i];
              const front = r > 0 ? Math.exp(-((d - r) * (d - r)) / 0.05) : 0;
              const amp = 10 * front + 5 * ringK;
              return { dx: Math.sin(st * 34 + d * 9) * amp, dy: Math.cos(st * 29 + d * 7) * amp * 0.6, hot: clamp01(front * 0.95 + ringK * 0.35) };
            }}
            bondFx={(a, b) => {
              const d = (SRC_DIST[a] + SRC_DIST[b]) / 2;
              const front = r > 0 ? Math.exp(-((d - r) * (d - r)) / 0.05) : 0;
              return { hot: clamp01(front * 0.8 + ringK * 0.25) };
            }}
          />
          <HudPill cx={sp.x < 540 ? sp.x + 220 : sp.x - 220} cy={sp.y > 650 ? sp.y + 160 : sp.y - 160} label="SHAKE 1 ATOM" accent={C.orange} pinTo={{ x: sp.x, y: sp.y }} />
          <HudPill cx={540} cy={1110} label="WAVE ~18 km/s" accent={C.gold} opacity={ramp(st, tRaces - 0.2, 0.3)} />
        </g>
      );
    }

    // 5: No free electrons needed — the heat rides the atoms themselves.
    case 5: {
      const tElec = at(line, "electrons", 0.56);
      const tNeeded = at(line, "needed", 1.41);
      const tHeat = at(line, "heat", 2.44);
      const yaw = latticeYaw(gt);
      const cross = easeOut(ramp(st, tElec - 0.1, 0.35));
      const eFade = 1 - ramp(st, tNeeded + 0.3, 0.6);
      const head = Math.max(0, (st - tHeat + 0.25) * 4.2);
      const ELECS = [
        { x: 270, y: 420 },
        { x: 800, y: 470 },
        { x: 360, y: 900 },
        { x: 790, y: 860 },
      ];
      const hp = head > 0 ? Math.min(HEAT_PATH.length - 1, head) : -1;
      const segI = Math.floor(Math.max(0, hp));
      const segF = hp - segI;
      const A = atomScreen(HEAT_PATH[segI], yaw, L_PITCH);
      const B = atomScreen(HEAT_PATH[Math.min(HEAT_PATH.length - 1, segI + 1)], yaw, L_PITCH);
      const pkt = { x: lerp(A.x, B.x, segF), y: lerp(A.y, B.y, segF) };
      const heatHot = (i: number) => {
        const idx = PATH_INDEX.get(i);
        if (idx === undefined || head <= 0) return 0;
        const dd = head - idx;
        if (dd < -0.2) return 0;
        return clamp01(1 - Math.max(0, dd) * 0.12);
      };
      return (
        <g>
          <CrystalBg t={gt} />
          <Lattice
            yaw={yaw}
            pitch={L_PITCH}
            atomFx={(i) => {
              const h = heatHot(i);
              return { hot: h, dx: Math.sin(st * 40 + i) * 5 * h, dy: Math.cos(st * 33 + i) * 3 * h };
            }}
            bondFx={(a, b) => {
              const ia = PATH_INDEX.get(a);
              const ib = PATH_INDEX.get(b);
              if (ia === undefined || ib === undefined || Math.abs(ia - ib) !== 1) return {};
              return { hot: Math.min(heatHot(a), heatHot(b)) * 0.9 };
            }}
          />
          {head > 0 ? (
            <g>
              <circle cx={pkt.x} cy={pkt.y} r={46} fill="url(#e12AmberHalo)" />
              <circle cx={pkt.x} cy={pkt.y} r={11} fill="#fff7ed" filter="url(#e12Glow)" />
            </g>
          ) : null}
          {eFade > 0.01
            ? ELECS.map((e, i) => {
                const x = e.x + Math.sin(gt * 2 + i) * 16;
                const y = e.y + Math.cos(gt * 1.7 + i) * 12;
                return (
                  <g key={i} opacity={eFade}>
                    <circle cx={x} cy={y} r={30} fill="url(#e12CyanHalo)" opacity={0.5} />
                    <circle cx={x} cy={y} r={14} fill="url(#e12Electron)" />
                    <text x={x} y={y - 22} textAnchor="middle" fontSize={22} fontWeight={900} fill="#bfdbfe" fontFamily={SVG_FONT}>
                      e⁻
                    </text>
                    {cross > 0.01 ? (
                      <g stroke={C.crimson} strokeWidth={7} strokeLinecap="round">
                        <line x1={x - 24} y1={y - 24} x2={x - 24 + 48 * cross} y2={y - 24 + 48 * cross} />
                        <line x1={x + 24} y1={y - 24} x2={x + 24 - 48 * cross} y2={y - 24 + 48 * cross} />
                      </g>
                    ) : null}
                  </g>
                );
              })
            : null}
          <HudPill cx={540} cy={170} label="FREE e⁻: 0" accent={C.crimson} opacity={cross} />
          <HudPill
            cx={540}
            cy={1110}
            label="ATOM → ATOM"
            accent={C.orange}
            opacity={head > 0 ? clamp01(head) : 0}
            pinTo={head > 0 ? { x: pkt.x, y: pkt.y + 14 } : undefined}
          />
        </g>
      );
    }

    // 6: Copper scores 400. Diamond scores 2,000.
    case 6: {
      const tCu = at(line, "400", 1.05);
      const tDia = at(line, "diamond", 2.19);
      const tDiaN = at(line, "2000", 3.33);
      const pCu = Math.max(0, st - 0.1) * 0.12;
      const pDia = Math.max(0, st - (tDia - 0.3)) * 0.6;
      return (
        <g>
          <DeskBg lamp={0.8} />
          <Heater t={gt} />
          <Rod y={470} kind="copper" p={pCu} t={gt} />
          <Rod y={810} kind="diamond" p={pDia} t={gt} />
          <BigNum x={560} y={395} value="400" unit="W/m·K" color={C.copper} size={104} k={pop(fps, st, tCu - 0.15)} />
          <BigNum x={560} y={735} value="2,000" unit="W/m·K" color="#ecfeff" size={130} k={pop(fps, st, tDiaN - 0.15)} />
          <HudPill cx={340} cy={580} label="COPPER" accent={C.copper} pinTo={{ x: 340, y: 512 }} />
          <HudPill cx={340} cy={920} label="DIAMOND" accent={C.ice} pinTo={{ x: 340, y: 852 }} opacity={ramp(st, tDia - 0.3, 0.3)} />
        </g>
      );
    }

    // 7: But here's the twist: that diamond was never cold.
    case 7: {
      const tNever = at(line, "never", 3.1);
      const tCold = at(line, "cold", 3.61);
      const strike = easeOut(ramp(st, tNever - 0.1, 0.35));
      const settled = st >= tCold - 0.1;
      const okPop = pop(fps, st, tCold - 0.1);
      const blink = Math.floor(gt * 4) % 2 === 0;
      const frost = 1 - ramp(st, tNever, 0.6);
      return (
        <g>
          <DeskBg />
          <FlatPlate cx={290} cy={860} w={430} h={190} kind="diamond" gt={gt} frost={frost} warm={okPop} />
          <FlatPlate cx={800} cy={860} w={430} h={190} kind="plastic" gt={gt} />
          <Thermo cx={290} top={380} tipY={850} reading={settled ? "22.0°C" : blink ? "--.-" : "-- -"} ok={okPop} />
          <Thermo cx={800} top={380} tipY={850} reading="22.0°C" ok={okPop} />
          {okPop > 0.01 ? <ellipse cx={290} cy={440} rx={160 * okPop} ry={110 * okPop} fill="url(#e12CyanHalo)" opacity={0.35 * (1 - ramp(st, tCold + 0.2, 0.6))} /> : null}
          <HudPill
            cx={290}
            cy={1090}
            label={settled ? "ROOM TEMP" : "ICE-COLD?"}
            accent={settled ? C.emerald : C.ice}
            pinTo={{ x: 290, y: 935 }}
            strike={settled ? 0 : strike}
            scale={settled ? 0.9 + 0.1 * okPop : 1}
          />
          <HudPill cx={800} cy={1090} label="SAME 22°C" accent={C.emerald} pinTo={{ x: 800, y: 935 }} opacity={okPop} />
        </g>
      );
    }

    // 8: It's room temperature — it just yanks heat from your skin.
    case 8: {
      const tYanks = at(line, "yanks", 2.24);
      const tSkin = at(line, "skin", 3.7);
      const contact = { x: 560, y: 800 };
      const yank = ramp(st, tYanks - 0.1, 0.3);
      const phase = st < tYanks - 0.1 ? st * 0.45 : (tYanks - 0.1) * 0.45 + (st - tYanks + 0.1) * 1.5;
      const N = 22;
      const cr = Math.cos((FINGER_ROT * Math.PI) / 180);
      const sr = Math.sin((FINGER_ROT * Math.PI) / 180);
      const parts = Array.from({ length: N }).map((_, i) => {
        const u = (phase + i / N) % 1;
        if (u < 0.45) {
          const k = u / 0.45;
          const lane = (hash(i + 90) - 0.5) * 80;
          const d = (1 - k) * 460;
          return { inFinger: true, x: contact.x + FA.x * d + lane * cr, y: contact.y + FA.y * d + lane * sr, a: clamp01(k * 5) };
        }
        const k = (u - 0.45) / 0.55;
        const ang = hash(i + 140) * Math.PI * 2;
        return { inFinger: false, x: contact.x + Math.cos(ang) * 360 * k, y: contact.y + Math.sin(ang) * 130 * k, a: 1 - k * k };
      });
      const dot = (p: { x: number; y: number; a: number }, i: number) => (
        <g key={i} opacity={p.a * (0.5 + 0.5 * yank)}>
          <circle cx={p.x} cy={p.y} r={18} fill="url(#e12AmberHalo)" />
          <circle cx={p.x} cy={p.y} r={5.5} fill="#fff7ed" />
        </g>
      );
      return (
        <g>
          <DeskBg />
          <FlatPlate cx={540} cy={800} w={820} h={300} kind="diamond" gt={gt} warm={0.4 + 0.6 * yank} />
          {parts.map((p, i) => (p.inFinger ? null : dot(p, i)))}
          <Finger x={contact.x} y={contact.y} chill={0.4 + 0.4 * yank} />
          {parts.map((p, i) => (p.inFinger ? dot(p, i) : null))}
          <HudPill cx={250} cy={1090} label="DIAMOND 22°C" accent={C.ice} pinTo={{ x: 290, y: 880 }} />
          <HudPill cx={760} cy={170} label="SKIN 33°C" accent={C.orange} pinTo={{ x: contact.x + FA.x * 420, y: contact.y + FA.y * 420 }} opacity={ramp(st, Math.min(tYanks, tSkin) - 0.2, 0.3)} />
        </g>
      );
    }

    // 9: Now someone finally built an AI GPU that pulls 1,000 W — except there's one massive problem.
    case 9: {
      const tGpu = at(line, "gpu", 2.41);
      const tPulls = at(line, "pulls", 3.31);
      const tW = at(line, "1000", 3.81);
      const tProb = at(line, "problem", 7.62);
      const land = pop(fps, st, tGpu - 0.4, 14, 150);
      const flow = ramp(st, tPulls - 0.2, 0.4);
      const heat = ramp(st, tW, 2.2);
      const red = ramp(st, tProb - 0.4, 0.4);
      const thud = land > 0 && st - (tGpu - 0.4) < 0.4 ? Math.sin((st - tGpu) * 60) * 6 * (1 - (st - tGpu + 0.4) / 0.4) : 0;
      return (
        <g transform={`translate(0, ${thud})`}>
          <PcbBg />
          <PowerConnector />
          {TRACE_XS.map((x) => (
            <path key={x} d={`M ${x} 240 V 300 L ${x + (x < 540 ? -10 : 10)} 330 V 380`} fill="none" stroke="#d08a3e" strokeWidth={14} strokeLinecap="round" />
          ))}
          {/* Empty socket pads */}
          <rect x={200} y={380} width={680} height={580} rx={14} fill="#06140d" stroke={C.cyan} strokeWidth={3} strokeDasharray="14 10" opacity={0.9} />
          {Array.from({ length: 14 * 12 }).map((_, i) => (
            <circle key={i} cx={240 + (i % 14) * 46} cy={420 + Math.floor(i / 14) * 46} r={6} fill="#d4a017" opacity={0.7} />
          ))}
          <g transform={`translate(0, ${-(1 - land) * 900})`} opacity={land > 0 ? 1 : 0}>
            <GpuPackage heat={heat} red={red} t={gt} />
          </g>
          {flow > 0.01
            ? TRACE_XS.flatMap((x, ti) =>
                [0, 1, 2, 3].map((k) => {
                  const u = (gt * 1.6 + k / 4 + ti * 0.13) % 1;
                  const y = lerp(150, 470, u);
                  return (
                    <g key={`${ti}-${k}`} opacity={flow * clamp01((1 - u) * 5)}>
                      <circle cx={x + (y > 300 ? (x < 540 ? -10 : 10) : 0)} cy={y} r={16} fill="url(#e12CyanHalo)" />
                      <circle cx={x + (y > 300 ? (x < 540 ? -10 : 10) : 0)} cy={y} r={5} fill="#ecfeff" />
                    </g>
                  );
                }),
              )
            : null}
          <BigNum x={540} y={1110} value="1,000 W" color={C.gold} size={120} k={pop(fps, st, tW - 0.15)} />
          <HudPill
            cx={880}
            cy={310}
            label={red > 0.3 ? "OVERHEATING" : "AI GPU"}
            accent={red > 0.3 ? C.crimson : C.cyan}
            pinTo={{ x: 676, y: 452 }}
            opacity={land}
          />
        </g>
      );
    }

    // 10: That heat piles into tiny hot spots glowing hotter than the silicon around them.
    case 10: {
      const tSpots = at(line, "spots", 2.08);
      const tHotter = at(line, "hotter", 3.12);
      const tSil = at(line, "silicon", 4.25);
      const reveal = easeInOut(ramp(st, 0, 0.9));
      const hot = 0.35 + 0.65 * easeOut(ramp(st, tSpots - 0.6, 0.8));
      const p1 = dieUV(HOTSPOTS[0].u, HOTSPOTS[0].v);
      const cool = dieUV(0.16, 0.86);
      const behind = (
        <g>
          <PcbBg />
          <GpuPackage heat={1} red={0.6} t={gt} />
        </g>
      );
      return (
        <ZoomReveal k={reveal} behind={behind}>
          <PcbBg dim={0.6} />
          <DieSlab hot={hot} t={gt} />
          <Gauge cx={880} cy={250} val={1} t={gt} />
          <HudPill cx={300} cy={330} label="HOTSPOT 105°C" accent={C.crimson} pinTo={{ x: p1.x, y: p1.y - 10 }} opacity={ramp(st, tHotter - 0.3, 0.3)} />
          <HudPill cx={300} cy={1120} label="SILICON 80°C" accent={C.amber} pinTo={{ x: cool.x, y: cool.y }} opacity={ramp(st, tSil - 0.25, 0.3)} />
        </ZoomReveal>
      );
    }

    // 11: Silicon can't spread it fast enough, so the chip throttles itself.
    case 11: {
      const tSpread = at(line, "spread", 0.93);
      const tThr = at(line, "throttles", 3.23);
      const attempt = ramp(st, tSpread - 0.1, 0.5) * (1 - ramp(st, tSpread + 0.9, 0.8));
      const thr = easeOut(ramp(st, tThr - 0.2, 0.6));
      const p1 = dieUV(HOTSPOTS[0].u, HOTSPOTS[0].v);
      return (
        <g>
          <PcbBg dim={0.6} />
          <DieSlab hot={1} spread={attempt * 0.6} stuck={1} t={gt} />
          {attempt > 0.01
            ? [-1, 1].map((dir) =>
                [0, 1].map((k) => {
                  const u = (gt * 1.2 + k * 0.5) % 1;
                  const x = p1.x + dir * (90 + u * 70);
                  return (
                    <polyline
                      key={`${dir}-${k}`}
                      points={`${x - dir * 14},${p1.y - 18} ${x},${p1.y} ${x - dir * 14},${p1.y + 18}`}
                      fill="none"
                      stroke={C.orange}
                      strokeWidth={6}
                      strokeLinecap="round"
                      opacity={attempt * (1 - u)}
                    />
                  );
                }),
              )
            : null}
          <Gauge cx={880} cy={250} val={lerp(1, 0.35, thr)} t={gt} />
          <HudPill cx={300} cy={1120} label="SILICON 150 W/m·K" accent={C.amber} pinTo={{ x: 300, y: 955 }} />
          <HudPill cx={600} cy={250} label="THROTTLED" accent={C.crimson} pinTo={{ x: 770, y: 250 }} opacity={thr} scale={0.9 + 0.1 * thr} />
        </g>
      );
    }

    // 12: So engineers bond a thin diamond layer straight onto the chip.
    case 12: {
      const tBond = at(line, "bond", 0.98);
      const tDia = at(line, "diamond", 1.87);
      const tChip = at(line, "chip", 4.27);
      const hover = easeOut(ramp(st, 0, Math.max(0.5, tDia - 0.2)));
      const snap = pop(fps, st, tDia + 0.25, 12, 220);
      const dropY = lerp(-430, -150, hover) * (1 - snap);
      const flash = snap > 0 ? clamp01(1 - (st - tDia - 0.25) / 0.6) : 0;
      void tBond;
      const corner = dieUV(0, 1);
      return (
        <g>
          <PcbBg dim={0.6} />
          <Gauge cx={880} cy={250} val={0.35} t={gt} />
          <DieSlab hot={1} diamond={1} dropY={dropY} flash={flash} stuck={1} t={gt} />
          <HudPill
            cx={250}
            cy={1120}
            label={st > tChip - 0.2 ? "BONDED TO DIE" : "DIAMOND LAYER"}
            accent={st > tChip - 0.2 ? C.emerald : C.ice}
            pinTo={{ x: corner.x + 10, y: corner.y - 8 + dropY }}
          />
        </g>
      );
    }

    // 13: Watch the glowing spot bleed out sideways and fade.
    case 13: {
      const tBleed = at(line, "bleed", 1.76);
      const tSide = at(line, "sideways", 2.51);
      const tFade = at(line, "fade", 3.53);
      const spread = 2.4 * easeOut(ramp(st, tBleed - 0.3, 1.6));
      const fade = 0.9 * easeOut(ramp(st, tSide, 1.4));
      const recover = easeOut(ramp(st, tFade - 0.3, 0.6));
      const temp = Math.round(lerp(105, 72, easeOut(ramp(st, tBleed - 0.3, 2.2))));
      const p1 = dieUV(HOTSPOTS[0].u, HOTSPOTS[0].v);
      const arrows = ramp(st, tBleed - 0.2, 0.4) * (1 - ramp(st, tFade + 0.2, 0.5));
      return (
        <g>
          <PcbBg dim={0.6} />
          <DieSlab hot={1} diamond={1} spread={spread} fade={fade} t={gt} />
          {arrows > 0.01
            ? [-1, 1].map((dir) =>
                [0, 1, 2].map((k) => {
                  const u = (gt * 0.9 + k / 3) % 1;
                  const x = p1.x + dir * (80 + u * 300);
                  return (
                    <polyline
                      key={`${dir}-${k}`}
                      points={`${x - dir * 16},${p1.y - 20} ${x},${p1.y} ${x - dir * 16},${p1.y + 20}`}
                      fill="none"
                      stroke={C.gold}
                      strokeWidth={6}
                      strokeLinecap="round"
                      opacity={arrows * (1 - u)}
                    />
                  );
                }),
              )
            : null}
          <Gauge cx={880} cy={250} val={lerp(0.35, 1, recover)} t={gt} />
          <HudPill cx={300} cy={330} label={`HOTSPOT ${temp}°C`} accent={temp > 90 ? C.crimson : C.emerald} pinTo={{ x: p1.x, y: p1.y - 10 }} />
          <HudPill cx={600} cy={250} label="FULL SPEED" accent={C.emerald} pinTo={{ x: 770, y: 250 }} opacity={recover} />
        </g>
      );
    }

    // 14: Meanwhile, that diamond is already through the ice.
    default: {
      const tThrough = at(line, "through", 2.62);
      const depth = 0.62 + 0.38 * easeInOut(ramp(st, 0, tThrough));
      const split = pop(fps, st, tThrough + 0.05, 10, 160);
      const g = plateGeom(290, depth);
      const gp = plateGeom(790, 0);
      const done = depth >= 0.999;
      return (
        <g>
          <DeskBg />
          <ellipse cx={315} cy={620} rx={330} ry={440} fill="url(#e12AmberHalo)" opacity={0.14} />
          <IceCube cx={290} depth={depth} kind="diamond" gt={gt} glow={done ? 0.5 : 1} split={split} />
          <IceCube cx={790} depth={0} kind="plastic" gt={gt} heat={0.7} />
          {split > 0.01
            ? Array.from({ length: 10 }).map((_, i) => {
                const k = clamp01(st - tThrough - 0.05) * 1.6;
                const a = Math.PI + (i / 9) * Math.PI;
                return (
                  <ellipse
                    key={i}
                    cx={g.pcx + Math.cos(a) * 200 * k}
                    cy={BOT_Y - 10 + Math.sin(a) * 90 * k + 140 * k * k}
                    rx={5}
                    ry={8}
                    fill="#e0f7ff"
                    opacity={clamp01(1 - k)}
                  />
                );
              })
            : null}
          <HudPill
            cx={300}
            cy={1090}
            label={done ? "THROUGH: 30 mm" : `CUT ${Math.round(depth * 30)} mm`}
            accent={done ? C.emerald : C.cyan}
            pinTo={{ x: g.pcx, y: g.pbot + 8 }}
            scale={1 + 0.1 * split * Math.max(0, 1 - (st - tThrough))}
          />
          <HudPill cx={800} cy={1090} label="PLASTIC: 0 mm" accent={C.crimson} pinTo={{ x: gp.pcx, y: MID_Y + 4 }} />
        </g>
      );
    }
  }
}

export const EpisodeE12: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e12",
  component: EpisodeE12,
  flags: { neon: true },
};

export default def;
