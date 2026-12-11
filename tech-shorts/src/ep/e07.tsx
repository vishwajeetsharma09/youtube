import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const PALETTE = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  gold: "#fde047",
  amber: "#f59e0b",
  copper: "#d97742",
  copperLight: "#f6ad7b",
  copperDark: "#7c3213",
  emerald: "#4ade80",
  crimson: "#f43f5e",
  violet: "#a78bfa",
  cream: "#f8fafc",
  muted: "#94a3b8",
};

/** Smooth 0..1 ramp over duration starting at `start` seconds. */
function ramp(t: number, start: number, dur = 0.3): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

/** Crisp spring pop settled cleanly after `triggerSec`. */
function pop(fps: number, sceneTime: number, triggerSec: number, damping = 13, stiffness = 200): number {
  if (sceneTime < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((sceneTime - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/** Shared gradients & lightweight filters for tactile macro materials. */
const MacroDefs: React.FC = () => (
  <defs>
    {/* Warm Oak Wooden Desk */}
    <linearGradient id="woodBase" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#5a3821" />
      <stop offset="48%" stopColor="#422716" />
      <stop offset="100%" stopColor="#26140a" />
    </linearGradient>
    <radialGradient id="deskSpot" cx="0.5" cy="0.34" r="0.62">
      <stop offset="0%" stopColor="#ffcf96" stopOpacity={0.22} />
      <stop offset="55%" stopColor="#c97f43" stopOpacity={0.07} />
      <stop offset="100%" stopColor="#090503" stopOpacity={0.62} />
    </radialGradient>

    {/* Warm Plaster Wall + Baseboard */}
    <linearGradient id="wallPlaster" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stopColor="#2b2623" />
      <stop offset="65%" stopColor="#1e1b18" />
      <stop offset="100%" stopColor="#12100e" />
    </linearGradient>
    <radialGradient id="wallLamp" cx="0.48" cy="0.35" r="0.65">
      <stop offset="0%" stopColor="#fde68a" stopOpacity={0.14} />
      <stop offset="100%" stopColor="#090807" stopOpacity={0.55} />
    </radialGradient>

    {/* Matte Green PCB */}
    <linearGradient id="pcbGreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0e452f" />
      <stop offset="55%" stopColor="#093020" />
      <stop offset="100%" stopColor="#041911" />
    </linearGradient>
    <linearGradient id="pcbGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#b88628" />
      <stop offset="50%" stopColor="#facc15" />
      <stop offset="100%" stopColor="#a16207" />
    </linearGradient>

    {/* Brushed Lab Gunmetal */}
    <linearGradient id="labMetal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="45%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#050912" />
    </linearGradient>

    {/* Copper Pipe & Conductor */}
    <linearGradient id="copperPipeV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="22%" stopColor="#f6ad7b" />
      <stop offset="46%" stopColor="#d97742" />
      <stop offset="78%" stopColor="#9a3412" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="copperCoreGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#9a3412" />
      <stop offset="30%" stopColor="#fdba74" />
      <stop offset="55%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#451a03" />
    </linearGradient>
    <linearGradient id="pipeInterior" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#090d16" />
      <stop offset="25%" stopColor="#1a120e" />
      <stop offset="75%" stopColor="#140c09" />
      <stop offset="100%" stopColor="#05070c" />
    </linearGradient>

    {/* Brushed Aluminum & Chrome */}
    <linearGradient id="brushedAlu" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#cbd5e1" />
      <stop offset="25%" stopColor="#f8fafc" />
      <stop offset="55%" stopColor="#94a3b8" />
      <stop offset="85%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="brushedAluH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="24%" stopColor="#e2e8f0" />
      <stop offset="50%" stopColor="#f8fafc" />
      <stop offset="78%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="whitePlastic" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="60%" stopColor="#e2e8f0" />
      <stop offset="100%" stopColor="#94a3b8" />
    </linearGradient>

    {/* Steel Ruler */}
    <linearGradient id="steelRuler" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="35%" stopColor="#cbd5e1" />
      <stop offset="80%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>

    {/* 3D Spheres: Electron Marbles & Copper Atoms */}
    <radialGradient id="electronMarble" cx="0.34" cy="0.3" r="0.68">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="24%" stopColor="#67e8f9" />
      <stop offset="68%" stopColor="#06b6d4" />
      <stop offset="100%" stopColor="#083344" />
    </radialGradient>
    <radialGradient id="electronHero" cx="0.34" cy="0.3" r="0.68">
      <stop offset="0%" stopColor="#fef9c3" />
      <stop offset="28%" stopColor="#fde047" />
      <stop offset="70%" stopColor="#06b6d4" />
      <stop offset="100%" stopColor="#0e7490" />
    </radialGradient>
    <radialGradient id="copperAtomGrad" cx="0.35" cy="0.3" r="0.68">
      <stop offset="0%" stopColor="#fed7aa" />
      <stop offset="30%" stopColor="#ea580c" />
      <stop offset="72%" stopColor="#9a3412" />
      <stop offset="100%" stopColor="#431407" />
    </radialGradient>
    <radialGradient id="copperAtomHot" cx="0.4" cy="0.35" r="0.7">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="35%" stopColor="#ef4444" />
      <stop offset="78%" stopColor="#991b1b" />
      <stop offset="100%" stopColor="#450a0a" />
    </radialGradient>

    {/* Snail Materials */}
    <radialGradient id="snailShell" cx="0.42" cy="0.36" r="0.62">
      <stop offset="0%" stopColor="#fde68a" />
      <stop offset="38%" stopColor="#d97706" />
      <stop offset="78%" stopColor="#78350f" />
      <stop offset="100%" stopColor="#451a03" />
    </radialGradient>
    <linearGradient id="snailBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fcd34d" />
      <stop offset="55%" stopColor="#b45309" />
      <stop offset="100%" stopColor="#78350f" />
    </linearGradient>

    {/* Phone Glass & Battery */}
    <linearGradient id="phoneFrame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="45%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="glassReflection" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.28} />
      <stop offset="45%" stopColor="#ffffff" stopOpacity={0.04} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="oledLit" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stopColor="#0f3d4c" />
      <stop offset="50%" stopColor="#0b2538" />
      <stop offset="100%" stopColor="#071322" />
    </linearGradient>
    <linearGradient id="batteryFoil" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="50%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>

    {/* Soft Vignette behind caption band y=1180..1540 */}
    <linearGradient id="captionCalmBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050810" stopOpacity={0} />
      <stop offset="30%" stopColor="#050810" stopOpacity={0.58} />
      <stop offset="70%" stopColor="#050810" stopOpacity={0.58} />
      <stop offset="100%" stopColor="#050810" stopOpacity={0.18} />
    </linearGradient>

    {/* Glow Radial Halos */}
    <radialGradient id="cyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="45%" stopColor="#06b6d4" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="goldHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="redHeatHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.88} />
      <stop offset="50%" stopColor="#ef4444" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>

    {/* Magnifying Glass Lens */}
    <radialGradient id="lensGlass" cx="0.35" cy="0.3" r="0.68">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.22} />
      <stop offset="70%" stopColor="#38bdf8" stopOpacity={0.07} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.24} />
    </radialGradient>

    <filter id="dropShadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#000000" floodOpacity="0.62" />
    </filter>
    <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="10" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

/** Full-bleed warm wooden workbench spanning 0..1080 x 0..1920. */
const WoodDeskBg: React.FC<{ dim?: number }> = ({ dim = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#woodBase)" />
    {/* Plank seams */}
    {[340, 720, 1140, 1560].map((py) => (
      <g key={py}>
        <line x1={0} y1={py} x2={1080} y2={py} stroke="#1b0d06" strokeWidth={4} opacity={0.7} />
        <line x1={0} y1={py + 3} x2={1080} y2={py + 3} stroke="#8c5a37" strokeWidth={2} opacity={0.22} />
      </g>
    ))}
    {/* Flowing organic wood grain curves */}
    {[110, 210, 440, 560, 840, 980, 1270, 1410, 1680, 1810].map((gy, idx) => (
      <path
        key={gy}
        d={`M -20 ${gy} Q 340 ${gy + (idx % 2 === 0 ? 18 : -16)} 700 ${gy + (idx % 2 === 0 ? -12 : 14)} T 1100 ${gy}`}
        fill="none"
        stroke="#221007"
        strokeWidth={idx % 3 === 0 ? 4 : 2.5}
        opacity={0.34}
      />
    ))}
    <ellipse cx={820} cy={240} rx={58} ry={16} fill="#211007" opacity={0.38} />
    <ellipse cx={230} cy={960} rx={72} ry={20} fill="#211007" opacity={0.32} />
    <rect x={0} y={0} width={1080} height={1920} fill="url(#deskSpot)" />
    {dim > 0 ? <rect x={0} y={0} width={1080} height={1920} fill="#04070e" opacity={dim} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#captionCalmBand)" />
  </g>
);

/** Full-bleed wall + bedside wooden desk environment. */
const WallAndDeskBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1100} fill="url(#wallPlaster)" />
    {/* Subtle vertical plaster texture */}
    {[180, 420, 690, 910].map((wx) => (
      <line key={wx} x1={wx} y1={0} x2={wx} y2={1060} stroke="#ffffff" strokeWidth={1.5} opacity={0.03} />
    ))}
    <rect x={0} y={0} width={1080} height={1100} fill="url(#wallLamp)" />
    {/* Baseboard trim */}
    <rect x={0} y={1020} width={1080} height={74} fill="#2c2520" stroke="#14110f" strokeWidth={3} />
    <line x1={0} y1={1034} x2={1080} y2={1034} stroke="#574b41" strokeWidth={2} opacity={0.6} />
    {/* Wooden tabletop surface below y=1094 */}
    <rect x={0} y={1094} width={1080} height={826} fill="url(#woodBase)" />
    <line x1={0} y1={1094} x2={1080} y2={1094} stroke="#9c663f" strokeWidth={4} opacity={0.65} />
    {[1240, 1420, 1620, 1790].map((gy, idx) => (
      <path
        key={gy}
        d={`M -20 ${gy} Q 420 ${gy + (idx % 2 === 0 ? 14 : -14)} 1100 ${gy + 6}`}
        fill="none"
        stroke="#221007"
        strokeWidth={3}
        opacity={0.36}
      />
    ))}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#captionCalmBand)" />
  </g>
);

/** Full-bleed matte green circuit board (PCB) with gold copper traces, vias, & SMD chips. */
const GreenPcbBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#pcbGreen)" />
    {/* Corner and peripheral gold copper traces */}
    {[
      "M -20 120 L 210 120 L 270 180 L 420 180",
      "M -20 160 L 180 160 L 245 225 L 360 225",
      "M 1100 130 L 840 130 L 780 190 L 640 190",
      "M 1100 175 L 870 175 L 800 245 L 680 245",
      "M -20 1050 L 180 1050 L 250 1120 L 480 1120",
      "M 1100 1060 L 860 1060 L 790 1130 L 580 1130",
      "M 120 1940 L 120 1690 L 190 1620 L 410 1620",
      "M 960 1940 L 960 1680 L 880 1600 L 650 1600",
    ].map((d, idx) => (
      <path key={idx} d={d} fill="none" stroke="url(#pcbGold)" strokeWidth={6} strokeLinecap="round" opacity={0.42} />
    ))}
    {/* Via holes */}
    {[
      [420, 180],
      [360, 225],
      [640, 190],
      [680, 245],
      [480, 1120],
      [580, 1130],
      [410, 1620],
      [650, 1600],
      [110, 320],
      [970, 320],
      [110, 920],
      [970, 920],
    ].map(([vx, vy], i) => (
      <g key={i} opacity={0.72}>
        <circle cx={vx} cy={vy} r={11} fill="#eab308" />
        <circle cx={vx} cy={vy} r={5} fill="#041911" />
      </g>
    ))}
    {/* Peripheral SMD chips & capacitors */}
    {[
      { x: 64, y: 1580, w: 96, h: 64 },
      { x: 900, y: 1560, w: 112, h: 72 },
      { x: 84, y: 185, w: 72, h: 42 },
      { x: 924, y: 195, w: 72, h: 42 },
    ].map((c, idx) => (
      <g key={idx} opacity={0.78}>
        <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={8} fill="#0f172a" stroke="#475569" strokeWidth={2} />
        <rect x={c.x - 8} y={c.y + 10} width={8} height={14} rx={2} fill="#cbd5e1" />
        <rect x={c.x - 8} y={c.y + c.h - 24} width={8} height={14} rx={2} fill="#cbd5e1" />
        <rect x={c.x + c.w} y={c.y + 10} width={8} height={14} rx={2} fill="#cbd5e1" />
        <rect x={c.x + c.w} y={c.y + c.h - 24} width={8} height={14} rx={2} fill="#cbd5e1" />
      </g>
    ))}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#captionCalmBand)" />
  </g>
);

/** Full-bleed dark brushed gunmetal lab bench with copper trim. */
const BrushedLabBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#labMetal)" />
    {/* Fine metallic grain & technical calibration hairlines */}
    {Array.from({ length: 18 }).map((_, i) => (
      <line
        key={i}
        x1={0}
        y1={90 + i * 102}
        x2={1080}
        y2={90 + i * 102}
        stroke="#94a3b8"
        strokeWidth={1}
        opacity={i % 3 === 0 ? 0.08 : 0.03}
      />
    ))}
    <rect x={0} y={0} width={1080} height={24} fill="url(#copperPipeV)" opacity={0.5} />
    <rect x={0} y={1896} width={1080} height={24} fill="url(#copperPipeV)" opacity={0.5} />
    <rect x={0} y={1170} width={1080} height={410} fill="url(#captionCalmBand)" />
  </g>
);

/** Crisp tiny frosted-glass HUD tag pinned directly next to a physical object. */
const HudPill: React.FC<{
  cx: number;
  cy: number;
  label: string;
  accent?: string;
  pinTo?: { x: number; y: number };
  scale?: number;
}> = ({ cx, cy, label, accent = PALETTE.cyan, pinTo, scale = 1 }) => {
  const w = Math.max(150, label.length * 17 + 44);
  const h = 52;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale}) translate(${-cx}, ${-cy})`}>
      {pinTo ? (
        <g>
          <line
            x1={cx}
            y1={cy + (pinTo.y > cy ? h / 2 : -h / 2)}
            x2={pinTo.x}
            y2={pinTo.y}
            stroke={accent}
            strokeWidth={2.5}
            strokeDasharray="5 5"
            opacity={0.82}
          />
          <circle cx={pinTo.x} cy={pinTo.y} r={5.5} fill={accent} />
        </g>
      ) : null}
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx={26}
        fill="rgba(7, 13, 28, 0.86)"
        stroke={accent}
        strokeWidth={2.5}
        filter="url(#dropShadow)"
      />
      <text
        x={cx}
        y={cy + 9}
        textAnchor="middle"
        fill={accent}
        fontSize={25}
        fontWeight={900}
        letterSpacing="0.04em"
        fontFamily={SVG_FONT}
      >
        {label}
      </text>
    </g>
  );
};

/** 3D shaded glossy electron marble sphere. */
const ElectronMarble: React.FC<{
  cx: number;
  cy: number;
  r?: number;
  hero?: boolean;
  glow?: number;
}> = ({ cx, cy, r = 24, hero = false, glow = 0.55 }) => (
  <g>
    {glow > 0 ? (
      <circle cx={cx} cy={cy} r={r * 1.9} fill={hero ? "url(#goldHalo)" : "url(#cyanHalo)"} opacity={glow} />
    ) : null}
    <circle cx={cx} cy={cy} r={r} fill={hero ? "url(#electronHero)" : "url(#electronMarble)"} />
    <ellipse cx={cx - r * 0.3} cy={cy - r * 0.34} rx={r * 0.28} ry={r * 0.16} fill="#ffffff" opacity={0.78} transform={`rotate(-28, ${cx - r * 0.3}, ${cy - r * 0.34})`} />
    <rect x={cx - r * 0.36} y={cy - r * 0.08} width={r * 0.72} height={r * 0.16} rx={r * 0.08} fill="#083344" opacity={0.7} />
  </g>
);

/** 3D metallic copper lattice atom with optional impact heat glow. */
const CopperAtom: React.FC<{
  cx: number;
  cy: number;
  r?: number;
  heat?: number;
}> = ({ cx, cy, r = 34, heat = 0 }) => (
  <g>
    {heat > 0.05 ? <circle cx={cx} cy={cy} r={r * (1.8 + heat * 0.8)} fill="url(#redHeatHalo)" opacity={heat} /> : null}
    <circle cx={cx} cy={cy} r={r} fill={heat > 0.35 ? "url(#copperAtomHot)" : "url(#copperAtomGrad)"} />
    <ellipse cx={cx - r * 0.28} cy={cy - r * 0.3} rx={r * 0.26} ry={r * 0.16} fill="#fff7ed" opacity={0.55} />
    <text x={cx} y={cy + 7} textAnchor="middle" fill="#431407" fontSize={r * 0.55} fontWeight={900} fontFamily={SVG_FONT} opacity={0.75}>
      Cu
    </text>
  </g>
);

/** Rising translucent smoke wisp above heated collision spots. */
const SmokeWisp: React.FC<{ x: number; y: number; progress: number; opacity?: number }> = ({ x, y, progress, opacity = 0.7 }) => {
  const dy = -progress * 90;
  const sway = Math.sin(progress * 6) * 14;
  return (
    <g opacity={opacity * (1 - progress * 0.85)} transform={`translate(${x + sway}, ${y + dy})`}>
      <path
        d="M 0 0 Q -18 -26 4 -52 T -6 -96"
        fill="none"
        stroke="#fca5a5"
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.55}
      />
      <circle cx={-6} cy={-96} r={10 + progress * 14} fill="#fecaca" opacity={0.3} />
    </g>
  );
};

/** Detailed macro garden snail facing right, centered near (x, y) where (x, y) is bottom-center of foot. */
const GardenSnail: React.FC<{ x: number; y: number; scale?: number; t: number }> = ({ x, y, scale = 1, t }) => {
  const ripple = Math.sin(t * 7) * 2.5;
  const feeler = Math.sin(t * 4.5) * 4;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} filter="url(#dropShadow)">
      {/* Glistening slime trail behind */}
      <path d="M -320 -2 Q -210 -6 -105 -2" fill="none" stroke="#bae6fd" strokeWidth={10} strokeLinecap="round" opacity={0.28} />
      {/* Soft contact shadow */}
      <ellipse cx={0} cy={4} rx={115} ry={14} fill="#090503" opacity={0.52} />
      {/* Muscular foot & body */}
      <path
        d={`M -112 -4 Q -65 ${-26 + ripple} -10 -24 Q 45 -22 86 -44 Q 108 -52 114 -36 Q 116 -14 90 -4 Q 20 6 -112 -4 Z`}
        fill="url(#snailBody)"
        stroke="#451a03"
        strokeWidth={3}
      />
      {/* Upper eyestalks */}
      <path d={`M 96 -42 Q 112 -74 ${124 + feeler} -86`} fill="none" stroke="#d97706" strokeWidth={7} strokeLinecap="round" />
      <path d={`M 88 -40 Q 98 -68 ${108 + feeler * 0.7} -78`} fill="none" stroke="#b45309" strokeWidth={6} strokeLinecap="round" />
      <circle cx={125 + feeler} cy={-88} r={6} fill="#0f172a" />
      <circle cx={126 + feeler} cy={-90} r={2} fill="#ffffff" />
      <circle cx={109 + feeler * 0.7} cy={-80} r={5} fill="#0f172a" />
      {/* Spiral shell */}
      <g transform="translate(-14, -64)">
        <circle cx={0} cy={0} r={58} fill="url(#snailShell)" stroke="#451a03" strokeWidth={4} />
        <path
          d="M 10 -46 A 46 46 0 1 1 -36 18 A 32 32 0 1 1 20 -22 A 18 18 0 1 1 -8 10 A 8 8 0 1 1 4 -4"
          fill="none"
          stroke="#451a03"
          strokeWidth={5.5}
          strokeLinecap="round"
          opacity={0.78}
        />
        <ellipse cx={-18} cy={-24} rx={16} ry={9} fill="#fef3c7" opacity={0.55} transform="rotate(-25, -18, -24)" />
      </g>
    </g>
  );
};

/** Precision brushed-steel millimeter ruler. */
const MillimeterRuler: React.FC<{ x: number; y: number; w: number; h?: number }> = ({ x, y, w, h = 110 }) => {
  const ticks = 28;
  const step = (w - 60) / ticks;
  return (
    <g filter="url(#dropShadow)">
      <rect x={x} y={y} width={w} height={h} rx={12} fill="url(#steelRuler)" stroke="#475569" strokeWidth={3} />
      <line x1={x + 12} y1={y + 6} x2={x + w - 12} y2={y + 6} stroke="#ffffff" strokeWidth={2} opacity={0.7} />
      {Array.from({ length: ticks + 1 }).map((_, idx) => {
        const tx = x + 30 + idx * step;
        const major = idx % 5 === 0;
        const th = major ? 34 : 18;
        return (
          <g key={idx}>
            <line x1={tx} y1={y} x2={tx} y2={y + th} stroke="#1e293b" strokeWidth={major ? 3.5 : 2} />
            {major ? (
              <text x={tx} y={y + 62} textAnchor="middle" fill="#0f172a" fontSize={22} fontWeight={900} fontFamily={SVG_FONT}>
                {idx / 5}mm
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
};

/** Tilted/upright 3D smartphone with specular glass reflection and OLED states. */
const GlassPhone: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  rotateDeg?: number;
  lit: boolean;
  litProgress?: number;
  batteryPct?: number;
  xrayBattery?: boolean;
  label?: string;
}> = ({ x, y, w, h, rotateDeg = 0, lit, litProgress = 1, batteryPct = 42, xrayBattery = false, label }) => {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pad = 20;
  const sx = x + pad;
  const sy = y + pad;
  const sw = w - pad * 2;
  const sh = h - pad * 2;

  return (
    <g transform={`rotate(${rotateDeg}, ${cx}, ${cy})`} filter="url(#dropShadow)">
      {/* Side buttons */}
      <rect x={x + w} y={y + h * 0.25} width={7} height={74} rx={3} fill="#64748b" />
      <rect x={x - 7} y={y + h * 0.22} width={7} height={54} rx={3} fill="#64748b" />
      <rect x={x - 7} y={y + h * 0.34} width={7} height={54} rx={3} fill="#64748b" />
      {/* Chassis */}
      <rect x={x} y={y} width={w} height={h} rx={48} fill="url(#phoneFrame)" stroke="#64748b" strokeWidth={4} />
      {/* Bottom USB-C socket port */}
      <rect x={cx - 28} y={y + h - 8} width={56} height={10} rx={4} fill="#020617" stroke="#94a3b8" strokeWidth={1.5} />
      {/* OLED Screen */}
      <rect
        x={sx}
        y={sy}
        width={sw}
        height={sh}
        rx={34}
        fill={lit ? "url(#oledLit)" : "#040812"}
        stroke="#1e293b"
        strokeWidth={2}
      />
      {/* Dynamic Island */}
      <rect x={cx - 54} y={sy + 18} width={108} height={24} rx={12} fill="#020617" />

      {xrayBattery ? (
        <g>
          {/* Exposed internal Li-ion pouch cell */}
          <rect x={sx + 26} y={sy + 68} width={sw - 52} height={sh - 130} rx={22} fill="url(#batteryFoil)" stroke="#475569" strokeWidth={3} />
          <rect x={sx + 44} y={sy + 90} width={sw - 88} height={sh - 180} rx={14} fill="#091526" />
          {/* Charge fill level */}
          <rect
            x={sx + 48}
            y={sy + 94 + (sh - 188) * (1 - clamp01(batteryPct / 100))}
            width={sw - 96}
            height={(sh - 188) * clamp01(batteryPct / 100)}
            rx={10}
            fill={PALETTE.emerald}
            opacity={0.78}
          />
          <polygon
            points={`${cx + 8},${cy - 54} ${cx - 26},${cy + 6} ${cx + 2},${cy + 6} ${cx - 10},${cy + 56} ${cx + 28},${cy - 8} ${cx - 2},${cy - 8}`}
            fill={PALETTE.gold}
            filter="url(#softGlow)"
          />
          <text x={cx} y={sy + sh - 26} textAnchor="middle" fill={PALETTE.emerald} fontSize={26} fontWeight={900} fontFamily={SVG_FONT}>
            {label || `${batteryPct}%`}
          </text>
        </g>
      ) : lit ? (
        <g opacity={litProgress}>
          {/* Screen backlight bloom */}
          <circle cx={cx} cy={cy - 10} r={sw * 0.45} fill="url(#cyanHalo)" opacity={0.48} />
          <circle cx={cx} cy={cy - 20} r={76} fill="none" stroke={PALETTE.emerald} strokeWidth={10} opacity={0.92} />
          <circle cx={cx} cy={cy - 20} r={76} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray="340 160" opacity={0.7} />
          <polygon
            points={`${cx + 8},${cy - 68} ${cx - 26},${cy - 12} ${cx + 2},${cy - 12} ${cx - 12},${cy + 36} ${cx + 28},${cy - 22} ${cx - 2},${cy - 22}`}
            fill={PALETTE.emerald}
          />
          <text x={cx} y={cy + 114} textAnchor="middle" fill="#f8fafc" fontSize={44} fontWeight={900} fontFamily={SVG_FONT}>
            {batteryPct}%
          </text>
          <text x={cx} y={cy + 154} textAnchor="middle" fill={PALETTE.emerald} fontSize={22} fontWeight={800} letterSpacing="0.06em" fontFamily={SVG_FONT}>
            {label || "CHARGING"}
          </text>
        </g>
      ) : (
        <g opacity={0.26}>
          <text x={cx} y={cy} textAnchor="middle" fill="#64748b" fontSize={52} fontWeight={800} fontFamily={SVG_FONT}>
            12:00
          </text>
        </g>
      )}

      {/* Specular diagonal glass streak */}
      <polygon
        points={`${sx + 18},${sy + 18} ${sx + sw * 0.72},${sy + 18} ${sx + 18},${sy + sh * 0.65}`}
        fill="url(#glassReflection)"
      />
    </g>
  );
};

/** Brushed aluminum USB-C connector plug with metallic gold tongue. */
const UsbConnector: React.FC<{
  tipX: number;
  tipY: number;
  angleDeg?: number;
  scale?: number;
}> = ({ tipX, tipY, angleDeg = 0, scale = 1 }) => (
  <g transform={`translate(${tipX}, ${tipY}) rotate(${angleDeg}) scale(${scale})`} filter="url(#dropShadow)">
    {/* Metal tip */}
    <rect x={-38} y={-18} width={40} height={36} rx={7} fill="url(#brushedAlu)" stroke="#475569" strokeWidth={2} />
    <rect x={-30} y={-8} width={22} height={16} rx={3} fill="#eab308" opacity={0.85} />
    {/* Aluminum housing */}
    <rect x={0} y={-28} width={84} height={56} rx={12} fill="url(#brushedAlu)" stroke="#334155" strokeWidth={2.5} />
    {/* Strain relief */}
    <rect x={84} y={-19} width={34} height={38} rx={6} fill="#334155" />
    <line x1={96} y1={-16} x2={96} y2={16} stroke="#1e293b" strokeWidth={3} />
    <line x1={108} y1={-16} x2={108} y2={16} stroke="#1e293b" strokeWidth={3} />
  </g>
);

/** Cutaway metallic copper pipe with flanged rims and glass inspection front. */
const CutawayPipe: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const wall = 34;
  return (
    <g filter="url(#dropShadow)">
      {/* Interior hollow dark cylinder */}
      <rect x={x} y={y + wall - 4} width={w} height={h - wall * 2 + 8} fill="url(#pipeInterior)" />
      {/* Top & bottom thick copper pipe walls */}
      <rect x={x} y={y} width={w} height={wall} rx={8} fill="url(#copperPipeV)" stroke="#431407" strokeWidth={2.5} />
      <rect x={x} y={y + h - wall} width={w} height={wall} rx={8} fill="url(#copperPipeV)" stroke="#431407" strokeWidth={2.5} />
      {/* Flanged end rings */}
      <rect x={x - 14} y={y - 12} width={28} height={h + 24} rx={10} fill="url(#brushedAlu)" stroke="#334155" strokeWidth={2.5} />
      <rect x={x + w - 14} y={y - 12} width={28} height={h + 24} rx={10} fill="url(#brushedAlu)" stroke="#334155" strokeWidth={2.5} />
      {/* Subtle glass window highlight */}
      <rect x={x + 14} y={y + wall + 6} width={w - 28} height={18} rx={9} fill="#ffffff" opacity={0.07} />
    </g>
  );
};

/** 3D electromagnetic wave ring pulsing around a horizontal cable axis. */
const EmWaveRing: React.FC<{ cx: number; cy: number; rx: number; ry: number; color?: string; opacity?: number }> = ({
  cx,
  cy,
  rx,
  ry,
  color = PALETTE.gold,
  opacity = 0.85,
}) => (
  <g opacity={opacity}>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={color} strokeWidth={12} opacity={0.2} />
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={color} strokeWidth={4.5} />
  </g>
);

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number, globalTime: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: A literal snail outruns the electrons in your phone charger — and you picture a lightning bolt sprinting down the wire.
    case 0: {
      const tBolt = at(line, "lightning", 4.76);
      const snailX = interpolate(sceneTime, [0, 6.8], [240, 480], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const eDrift = interpolate(sceneTime, [0, 6.8], [0, 18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const boltPop = pop(fps, sceneTime, tBolt, 11, 240);
      const boltFlash = Math.sin(globalTime * 18) * 0.14 + 0.86;

      return (
        <g>
          <WoodDeskBg />
          {/* Steel millimeter ruler dividing the two physical racers */}
          <MillimeterRuler x={90} y={620} w={900} h={96} />

          {/* Top Track: Actual crawling garden snail outrunning electrons */}
          <GardenSnail x={snailX} y={596} scale={1.16} t={globalTime} />
          <HudPill cx={snailX - 10} cy={412} label="SNAIL: 1.3 mm/s" accent={PALETTE.emerald} pinTo={{ x: snailX + 10, y: 506 }} />

          {/* Bottom Track: Cutaway charger cable with slow drifting electrons */}
          <UsbConnector tipX={954} tipY={898} angleDeg={180} scale={1.15} />
          <g filter="url(#dropShadow)">
            <rect x={80} y={840} width={780} height={116} rx={22} fill="#1e293b" stroke="#475569" strokeWidth={4} />
            <rect x={115} y={858} width={710} height={80} rx={14} fill="url(#pipeInterior)" stroke="#b45309" strokeWidth={4} />
          </g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <ElectronMarble key={i} cx={175 + i * 102 + eDrift} cy={898} r={22} hero={i === 3} />
          ))}
          <HudPill cx={320} cy={1035} label="ELECTRONS: 1 mm/s" accent={PALETTE.cyan} pinTo={{ x: 481 + eDrift, y: 924 }} />

          {/* Fantasy lightning bolt illusion neatly framed in upper-right clear zone */}
          {boltPop > 0.02 ? (
            <g opacity={boltPop * boltFlash} transform={`translate(825, 285) scale(${0.7 + 0.3 * boltPop}) translate(-825, -285)`}>
              <circle cx={835} cy={275} r={165} fill="url(#goldHalo)" opacity={0.55} />
              <polygon
                points="860,155 775,275 830,275 795,385 905,245 848,245"
                fill={PALETTE.gold}
                stroke="#ffffff"
                strokeWidth={5}
                filter="url(#softGlow)"
              />
              <HudPill cx={825} cy={432} label="WHAT YOU PICTURE" accent={PALETTE.gold} />
            </g>
          ) : null}
        </g>
      );
    }

    // 1: Actually, zoom inside that copper cable.
    case 1: {
      const tZoom = at(line, "zoom", 0.7);
      const zProg = ramp(sceneTime, tZoom, 0.55);
      const lensScale = interpolate(zProg, [0, 1], [1.0, 1.16]);
      const lensX = interpolate(zProg, [0, 1], [590, 540]);

      return (
        <g>
          <GreenPcbBg />
          {/* Full-width surgical cable cutaway across center */}
          <g filter="url(#dropShadow)">
            {/* Outer braided black jacket left & right */}
            <rect x={-20} y={535} width={290} height={210} rx={16} fill="#111827" stroke="#334155" strokeWidth={4} />
            <rect x={810} y={535} width={290} height={210} rx={16} fill="#111827" stroke="#334155" strokeWidth={4} />
            {/* Exposed aluminum foil shield */}
            <rect x={240} y={555} width={600} height={170} fill="url(#brushedAlu)" stroke="#475569" strokeWidth={3} />
            {/* Inner colored wire insulation strips */}
            <rect x={300} y={572} width={480} height={24} fill="#ef4444" opacity={0.85} />
            <rect x={300} y={684} width={480} height={24} fill="#0f172a" opacity={0.9} />
            {/* Pure metallic copper conductor core */}
            <rect x={320} y={602} width={440} height={76} fill="url(#copperCoreGlow)" stroke="#7c2d12" strokeWidth={3} />
            {[616, 634, 652, 668].map((sy) => (
              <line key={sy} x1={325} y1={sy} x2={755} y2={sy} stroke="#fed7aa" strokeWidth={2} opacity={0.45} />
            ))}
          </g>

          {/* Magnifying glass zooming into copper atoms & electrons */}
          <g transform={`translate(${lensX}, 640) scale(${lensScale})`}>
            {/* Handle */}
            <rect x={145} y={145} width={36} height={230} rx={18} fill="#78350f" stroke="#451a03" strokeWidth={4} transform="rotate(-42, 163, 163)" />
            <rect x={135} y={135} width={44} height={40} rx={10} fill="url(#brushedAlu)" transform="rotate(-42, 157, 155)" />
            {/* Magnified interior clip */}
            <circle cx={0} cy={0} r={215} fill="#140c09" />
            {[
              [-110, -70],
              [0, -70],
              [110, -70],
              [-110, 70],
              [0, 70],
              [110, 70],
            ].map(([ax, ay], idx) => (
              <CopperAtom key={idx} cx={ax} cy={ay} r={34} />
            ))}
            {[
              [-55, -20],
              [55, 20],
              [0, 0],
              [-125, 12],
              [125, -18],
            ].map(([ex, ey], idx) => (
              <ElectronMarble
                key={idx}
                cx={ex + Math.sin(globalTime * 8 + idx) * 6}
                cy={ey + Math.cos(globalTime * 7 + idx) * 6}
                r={18}
              />
            ))}
            {/* Glass & brass bezel */}
            <circle cx={0} cy={0} r={215} fill="url(#lensGlass)" stroke="url(#copperPipeV)" strokeWidth={24} />
            <path d="M -145 -95 A 170 170 0 0 1 65 -165" fill="none" stroke="#ffffff" strokeWidth={10} strokeLinecap="round" opacity={0.45} />
          </g>

          <HudPill cx={540} cy={275} label="PURE COPPER CORE" accent={PALETTE.copperLight} pinTo={{ x: lensX, y: 425 }} />
        </g>
      );
    }

    // 2: You see trillions of electrons packed shoulder to shoulder like marbles in a tight metal pipe.
    case 2: {
      const tPacked = at(line, "packed", 1.9);
      const packPop = ramp(sceneTime, tPacked, 0.35);
      const jitterAmp = 4 + 3 * packPop;
      const cols = 9;
      const rows = 4;

      return (
        <g>
          <BrushedLabBg />
          <CutawayPipe x={65} y={335} w={950} h={600} />

          {/* Interstitial copper lattice atoms behind marbles */}
          {Array.from({ length: 3 }).map((_, r) =>
            Array.from({ length: 5 }).map((__, c) => (
              <CopperAtom key={`a-${r}-${c}`} cx={195 + c * 172} cy={495 + r * 125} r={28} />
            ))
          )}

          {/* Densely packed shoulder-to-shoulder electron marbles */}
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const cx = 148 + c * 98 + (r % 2 === 1 ? 36 : 0);
              const cy = 445 + r * 114;
              if (cx > 945) return null;
              const jx = Math.sin(globalTime * 11 + r * 3 + c * 2) * jitterAmp;
              const jy = Math.cos(globalTime * 9 + c * 5 + r) * jitterAmp;
              return <ElectronMarble key={`${r}-${c}`} cx={cx + jx} cy={cy + jy} r={33} hero={r === 1 && c === 4} glow={0.38} />;
            })
          )}

          <HudPill cx={295} cy={245} label="10²² e⁻ / cm³" accent={PALETTE.cyan} pinTo={{ x: 340, y: 340 }} />
          <HudPill cx={770} cy={1025} label="PACKED TIGHT" accent={PALETTE.gold} pinTo={{ x: 650, y: 920 }} />
        </g>
      );
    }

    // 3: So you plug your phone into the wall.
    case 3: {
      const tPlug = at(line, "plug", 0.43);
      const insert = spring({
        frame: Math.max(0, Math.round((sceneTime - tPlug) * fps)),
        fps,
        config: { damping: 14, stiffness: 150 },
      });
      const brickX = interpolate(insert, [0, 1], [-95, 0]);
      const usbY = interpolate(insert, [0, 1], [85, 0]);
      const lit = insert > 0.78;

      return (
        <g>
          <WallAndDeskBg />
          {/* Wall outlet plate on left */}
          <g filter="url(#dropShadow)">
            <rect x={85} y={320} width={220} height={350} rx={24} fill="url(#whitePlastic)" stroke="#94a3b8" strokeWidth={4} />
            <circle cx={195} cy={352} r={8} fill="#64748b" />
            <circle cx={195} cy={638} r={8} fill="#64748b" />
            {/* Outlet face */}
            <circle cx={195} cy={495} r={66} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={3} />
            <rect x={165} y={468} width={12} height={32} rx={3} fill="#0f172a" />
            <rect x={213} y={468} width={12} height={32} rx={3} fill="#0f172a" />
            <circle cx={195} cy={526} r={10} fill="#0f172a" />
          </g>

          {/* Animated USB-C wall adapter brick sliding into outlet */}
          <g transform={`translate(${brickX}, 0)`} filter="url(#dropShadow)">
            <rect x={215} y={472} width={52} height={14} rx={4} fill="url(#brushedAlu)" />
            <rect x={215} y={504} width={52} height={14} rx={4} fill="url(#brushedAlu)" />
            <rect x={265} y={415} width={145} height={160} rx={22} fill="url(#whitePlastic)" stroke="#cbd5e1" strokeWidth={3} />
            <circle cx={380} cy={448} r={7} fill={lit ? PALETTE.emerald : "#64748b"} />
          </g>

          {/* Sweeping white/silver charging cable across wooden desk flush into rotated phone port */}
          <path
            d={`M ${410 + brickX} 495 C ${500 + brickX * 0.5} 495, 470 1125, 650 1125 C 745 1125, 738 ${1125 + usbY}, 738 ${1080 + usbY}`}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={18}
            strokeLinecap="round"
            filter="url(#dropShadow)"
          />
          <UsbConnector tipX={738} tipY={999 + usbY} angleDeg={94} scale={0.95} />

          {/* Tilted 3D glass smartphone resting on desk */}
          <GlassPhone
            x={565}
            y={240}
            w={400}
            h={760}
            rotateDeg={4}
            lit={lit}
            litProgress={clamp01((insert - 0.72) * 3.5)}
            batteryPct={44}
            label="5V · 20W"
          />
          {lit ? <HudPill cx={340} cy={235} label="PLUGGED IN · 20W" accent={PALETTE.emerald} pinTo={{ x: 335, y: 415 }} /> : null}
        </g>
      );
    }

    // 4: You expect those electrons to rocket straight into your battery at light speed.
    case 4: {
      const tRocket = at(line, "rocket", 1.8);
      const streak = ((Math.max(0, sceneTime - 0.15)) * 1.35) % 1;
      const chargeRamp = clamp01((sceneTime - 0.4) / 3.8);
      const phoneCharge = Math.round(interpolate(chargeRamp, [0, 1], [35, 92]));

      return (
        <g>
          <GreenPcbBg />
          {/* Left terminal wall connector */}
          <g filter="url(#dropShadow)">
            <rect x={50} y={505} width={165} height={240} rx={26} fill="url(#whitePlastic)" stroke="#64748b" strokeWidth={4} />
            <rect x={215} y={575} width={45} height={100} rx={10} fill="url(#brushedAlu)" />
          </g>

          {/* Translucent copper highway bridge */}
          <rect x={260} y={590} width={405} height={70} rx={12} fill="url(#pipeInterior)" stroke="url(#copperPipeV)" strokeWidth={8} />

          {/* Ghosted rocket/photon fantasy stream */}
          {[0, 1, 2, 3].map((i) => {
            const u = (streak + i * 0.25) % 1;
            const sx = 280 + u * 365;
            const tailLen = sceneTime >= tRocket ? 85 : 42;
            return (
              <g key={i}>
                <line x1={Math.max(265, sx - tailLen)} y1={625} x2={sx} y2={625} stroke={PALETTE.cyan} strokeWidth={10} strokeLinecap="round" opacity={0.85} />
                <ElectronMarble cx={sx} cy={625} r={16} hero glow={0.9} />
              </g>
            );
          })}

          {/* Cutaway Smartphone Battery on right */}
          <GlassPhone x={665} y={240} w={370} h={750} lit xrayBattery batteryPct={phoneCharge} label="EXPECTATION" />
          <HudPill cx={425} cy={445} label="FANTASY: LIGHT SPEED" accent={PALETTE.gold} pinTo={{ x: 455, y: 590 }} />
        </g>
      );
    }

    // 5: Instead, they barely budge.
    case 5: {
      const tBudge = at(line, "budge", 1.15);
      const budge = ramp(sceneTime, tBudge, 0.4);
      const heroX = 430 + budge * 18 + Math.sin(globalTime * 16) * 2.5;

      return (
        <g>
          <GreenPcbBg />
          <CutawayPipe x={70} y={350} w={940} h={570} />

          {/* Dense copper lattice wall blocking easy passage */}
          {[
            [240, 480],
            [240, 770],
            [430, 460],
            [430, 800],
            [595, 555],
            [595, 705],
            [785, 475],
            [785, 785],
          ].map(([ax, ay], i) => (
            <CopperAtom key={i} cx={ax} cy={ay} r={42} heat={i === 4 ? budge * 0.45 : 0} />
          ))}

          {/* Neighbor electrons stuck */}
          {[
            [160, 630],
            [320, 630],
            [695, 630],
            [880, 630],
          ].map(([ex, ey], i) => (
            <ElectronMarble key={i} cx={ex + Math.sin(globalTime * 9 + i) * 2} cy={ey} r={28} glow={0.3} />
          ))}

          {/* Hero electron trying to shove forward and stalling */}
          <ElectronMarble cx={heroX} cy={630} r={38} hero glow={0.85} />
          <line x1={430} y1={540} x2={448} y2={540} stroke={PALETTE.gold} strokeWidth={5} />
          <line x1={430} y1={528} x2={430} y2={552} stroke={PALETTE.gold} strokeWidth={3} />
          <line x1={448} y1={528} x2={448} y2={552} stroke={PALETTE.gold} strokeWidth={3} />

          <HudPill cx={580} cy={245} label="BARELY BUDGES" accent={PALETTE.crimson} pinTo={{ x: heroX + 24, y: 594 }} />
        </g>
      );
    }

    // 6: Each electron slams into copper atoms, bounces backward, and drifts at roughly [one millimeter per second|1 mm/s].
    case 6: {
      const tSlams = at(line, "slams", 0.65);
      const tBounces = at(line, "bounces", 2.0);
      const tDrift = at(line, "1 mm/s", 4.1);

      // Pinball trajectory across lattice
      const seg1 = ramp(sceneTime, 0.1, Math.max(0.3, tSlams - 0.1));
      const seg2 = ramp(sceneTime, tSlams, Math.max(0.35, tBounces - tSlams));
      const seg3 = ramp(sceneTime, tBounces, 0.8);

      const p0 = { x: 200, y: 650 };
      const p1 = { x: 485, y: 525 }; // Slam atom #1
      const p2 = { x: 350, y: 760 }; // Bounce backward
      const p3 = { x: 560, y: 645 }; // Net tiny drift rightward

      let ex = p0.x;
      let ey = p0.y;
      if (sceneTime < tSlams) {
        ex = interpolate(seg1, [0, 1], [p0.x, p1.x]);
        ey = interpolate(seg1, [0, 1], [p0.y, p1.y]);
      } else if (sceneTime < tBounces) {
        ex = interpolate(seg2, [0, 1], [p1.x, p2.x]);
        ey = interpolate(seg2, [0, 1], [p1.y, p2.y]);
      } else {
        ex = interpolate(seg3, [0, 1], [p2.x, p3.x]);
        ey = interpolate(seg3, [0, 1], [p2.y, p3.y]);
      }

      const slamHeat = sceneTime >= tSlams ? Math.max(0.25, 1 - (sceneTime - tSlams) * 0.35) : 0;
      const smokeProg = clamp01((sceneTime - tSlams) / 2.2);

      return (
        <g>
          <BrushedLabBg />
          <CutawayPipe x={70} y={275} w={940} h={690} />

          {/* Copper crystal lattice atoms */}
          {[
            [270, 445],
            [520, 510],
            [790, 445],
            [270, 795],
            [520, 770],
            [790, 795],
          ].map(([ax, ay], i) => {
            const isHit = i === 1;
            const vib = isHit && sceneTime >= tSlams ? Math.sin(globalTime * 42) * 6 * slamHeat : Math.sin(globalTime * 5 + i) * 2;
            return <CopperAtom key={i} cx={ax + vib} cy={ay} r={48} heat={isHit ? slamHeat : 0} />;
          })}

          {/* Impact shockwave + thermal smoke wisp on slam */}
          {sceneTime >= tSlams ? (
            <g>
              <circle
                cx={520}
                cy={510}
                r={52 + clamp01((sceneTime - tSlams) * 2) * 58}
                fill="none"
                stroke={PALETTE.crimson}
                strokeWidth={5}
                opacity={clamp01(1 - (sceneTime - tSlams) * 1.1)}
              />
              <SmokeWisp x={520} y={460} progress={smokeProg} />
            </g>
          ) : null}

          {/* Dotted zigzag pinball trail */}
          <polyline
            points={`${p0.x},${p0.y} ${sceneTime >= tSlams ? `${p1.x},${p1.y}` : `${ex},${ey}`} ${
              sceneTime >= tBounces ? `${p2.x},${p2.y} ${ex},${ey}` : sceneTime >= tSlams ? `${ex},${ey}` : ""
            }`}
            fill="none"
            stroke={PALETTE.gold}
            strokeWidth={5}
            strokeDasharray="10 10"
            opacity={0.8}
          />

          <ElectronMarble cx={ex} cy={ey} r={30} hero glow={0.9} />

          {/* Tiny caliper showing minuscule net rightward progress */}
          {sceneTime >= tDrift ? (
            <HudPill cx={540} cy={1045} label="NET DRIFT: 1 mm/s" accent={PALETTE.cyan} pinTo={{ x: ex, y: 940 }} />
          ) : (
            <HudPill cx={540} cy={200} label="COLLISION SCATTERING" accent={PALETTE.crimson} pinTo={{ x: 520, y: 465 }} />
          )}
        </g>
      );
    }

    // 7: No faster than a crawling garden snail.
    case 7: {
      const tSnail = at(line, "snail", 1.2);
      const crawlX = interpolate(sceneTime, [0, 2.8], [320, 650], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const highlight = pop(fps, sceneTime, tSnail);

      return (
        <g>
          <WoodDeskBg />
          {/* Steel millimeter vernier ruler in center */}
          <MillimeterRuler x={90} y={595} w={900} h={108} />

          {/* Vertical cyan laser alignment guide linking snail underside & electron top */}
          <line x1={crawlX + 95} y1={575} x2={crawlX + 95} y2={827} stroke={PALETTE.cyan} strokeWidth={3.5} strokeDasharray="8 8" opacity={0.85} />

          {/* Garden snail marching along top of ruler */}
          <GardenSnail x={crawlX} y={575} scale={1.25} t={globalTime} />
          <HudPill cx={crawlX - 10} cy={365} label="SNAIL: ~1.3 mm/s" accent={PALETTE.emerald} pinTo={{ x: crawlX + 35, y: 475 }} scale={0.96 + 0.04 * highlight} />

          {/* Exposed copper strand embedded under ruler */}
          <rect x={90} y={810} width={900} height={82} rx={16} fill="#1e293b" stroke="#475569" strokeWidth={3} />
          <rect x={115} y={828} width={850} height={46} rx={10} fill="url(#copperCoreGlow)" />
          <ElectronMarble cx={crawlX + 95} cy={851} r={24} hero glow={0.85} />
          <HudPill cx={crawlX + 95} cy={1005} label="ELECTRON: ~1.0 mm/s" accent={PALETTE.cyan} pinTo={{ x: crawlX + 95, y: 878 }} />
        </g>
      );
    }

    // 8: Wait — then why does your screen light up instantly?
    case 8: {
      const tLight = at(line, "light", 1.99);
      const tInstant = at(line, "instantly", 2.5);
      const litProg = ramp(sceneTime, tLight, 0.22);
      const lit = sceneTime >= tLight;
      const wakePulse = ((sceneTime * 1.5) % 1);
      const cablePt = (u: number) => {
        const m = 1 - u;
        return {
          x: m * m * m * 225 + 3 * m * m * u * 335 + 3 * m * u * u * 315 + u * u * u * 693,
          y: m * m * m * 635 + 3 * m * m * u * 635 + 3 * m * u * u * 1145 + u * u * u * 1145,
        };
      };
      const driftPt = cablePt(clamp01(0.35 + sceneTime * 0.015));
      const pulsePt = cablePt(wakePulse);

      return (
        <g>
          <WoodDeskBg dim={lit ? 0.14 : 0.42} />
          {/* Ambient OLED light bounce on tabletop when screen illuminates */}
          {lit ? <ellipse cx={675} cy={1040} rx={340} ry={95} fill="url(#cyanHalo)" opacity={0.45 * litProg} /> : null}

          {/* Wall brick / power supply on left + cable with flush USB-C plug into tilted phone */}
          <g filter="url(#dropShadow)">
            <rect x={75} y={540} width={150} height={190} rx={22} fill="url(#whitePlastic)" stroke="#94a3b8" strokeWidth={3} />
            <circle cx={190} cy={580} r={8} fill={PALETTE.emerald} />
            <path d="M 225 635 C 335 635, 315 1145, 693 1145 C 693 1145, 692 1125, 691 1110" fill="none" stroke="#e2e8f0" strokeWidth={18} strokeLinecap="round" />
            <ElectronMarble cx={driftPt.x} cy={driftPt.y} r={16} />
          </g>
          <UsbConnector tipX={688} tipY={1039} angleDeg={87} scale={0.95} />

          {/* Travelling energy pulse riding along the wire right before screen wakes */}
          {!lit ? (
            <circle
              cx={pulsePt.x}
              cy={pulsePt.y}
              r={18}
              fill={PALETTE.gold}
              opacity={0.8 * (1 - wakePulse * 0.35)}
              filter="url(#softGlow)"
            />
          ) : null}

          {/* Hero tilted smartphone snapping bright awake at "light" */}
          <GlassPhone
            x={435}
            y={180}
            w={460}
            h={860}
            rotateDeg={-3}
            lit={lit}
            litProgress={litProg}
            batteryPct={68}
            label="INSTANT ON"
          />

          <HudPill
            cx={225}
            cy={315}
            label={sceneTime >= tInstant ? "SCREEN: 0.000001s" : "WHY INSTANT?"}
            accent={lit ? PALETTE.gold : PALETTE.cyan}
            pinTo={{ x: 444, y: 440 }}
          />
        </g>
      );
    }

    // 9: But here's the twist.
    case 9: {
      const tTwist = at(line, "twist", 1.25);
      const split = spring({
        frame: Math.max(0, Math.round((sceneTime - tTwist) * fps)),
        fps,
        config: { damping: 12, stiffness: 170 },
      });
      // Partially cracked open at t=0 so the glowing copper core & EM wave peek out immediately
      const openOffset = 32 + split * 68;
      const pulse = 1 + 0.12 * Math.sin(globalTime * 8);

      return (
        <g>
          <BrushedLabBg />
          <rect x={0} y={0} width={1080} height={1220} fill="#4c0519" opacity={0.14 + 0.2 * split} />

          <g transform="rotate(-8, 540, 620)">
            {/* Electromagnetic field rings surrounding the cable */}
            <g opacity={0.45 + 0.55 * split}>
              <EmWaveRing cx={540} cy={620} rx={75 * pulse} ry={250 * pulse} color={PALETTE.gold} />
              <EmWaveRing cx={540} cy={620} rx={125 * pulse} ry={340 * pulse} color={PALETTE.cyan} opacity={0.55} />
            </g>

            {/* Exposed glowing copper conductor core */}
            <rect x={-120} y={565} width={1320} height={110} fill="url(#copperCoreGlow)" stroke="#7c2d12" strokeWidth={3} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <ElectronMarble key={i} cx={-10 + i * 145 + sceneTime * 5} cy={620} r={22} />
            ))}

            {/* Mechanical split outer cable shutters sliding apart with braided sleeve bands */}
            <g filter="url(#dropShadow)">
              <rect x={140} y={505 - openOffset} width={800} height={115} rx={18} fill="url(#brushedAlu)" stroke="#334155" strokeWidth={4} />
              <rect x={140} y={620 + openOffset} width={800} height={115} rx={18} fill="url(#brushedAlu)" stroke="#334155" strokeWidth={4} />
              {[240, 390, 540, 690, 840].map((rxPos) => (
                <g key={rxPos} opacity={0.55}>
                  <line x1={rxPos} y1={515 - openOffset} x2={rxPos} y2={610 - openOffset} stroke="#334155" strokeWidth={4} />
                  <line x1={rxPos} y1={630 + openOffset} x2={rxPos} y2={725 + openOffset} stroke="#334155" strokeWidth={4} />
                </g>
              ))}
            </g>
          </g>

          <HudPill cx={540} cy={225} label="THE ENERGY FIELD" accent={PALETTE.gold} pinTo={{ x: 540, y: 310 }} scale={0.94 + 0.06 * split} />
        </g>
      );
    }

    // 10: You don't wait for one electron to travel from the wall to your pocket.
    case 10: {
      const tWait = at(line, "wait", 0.54);
      const tPocket = at(line, "pocket", 3.86);
      const crossPop = pop(fps, sceneTime, tWait);
      const pocketGlow = ramp(sceneTime, tPocket, 0.35);

      return (
        <g>
          <WallAndDeskBg />
          {/* Left: Wall Outlet */}
          <g filter="url(#dropShadow)">
            <rect x={75} y={380} width={155} height={260} rx={20} fill="url(#whitePlastic)" stroke="#94a3b8" strokeWidth={3} />
            <rect x={185} y={440} width={105} height={140} rx={18} fill="url(#whitePlastic)" stroke="#cbd5e1" strokeWidth={3} />
          </g>

          {/* Long cable loop routing cleanly into the pocket phone's side/bottom */}
          <path
            d="M 290 510 C 415 510, 415 745, 550 745 C 675 745, 725 690, 845 660"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={22}
            strokeLinecap="round"
            filter="url(#dropShadow)"
          />
          <path
            d="M 290 510 C 415 510, 415 745, 550 745 C 675 745, 725 690, 845 660"
            fill="none"
            stroke="url(#copperCoreGlow)"
            strokeWidth={9}
            strokeLinecap="round"
          />

          {/* Ghosted impossible marathon trip arc + red X */}
          <path d="M 295 470 Q 540 245 785 450" fill="none" stroke={PALETTE.crimson} strokeWidth={5} strokeDasharray="14 12" opacity={0.75} />
          {crossPop > 0.05 ? (
            <g transform={`translate(540, 355) scale(${crossPop})`} stroke={PALETTE.crimson} strokeWidth={14} strokeLinecap="round">
              <line x1={-34} y1={-34} x2={34} y2={34} />
              <line x1={34} y1={-34} x2={-34} y2={34} />
            </g>
          ) : null}

          <ElectronMarble cx={305 + Math.sin(globalTime * 8) * 3} cy={510} r={24} hero />
          <HudPill cx={190} cy={290} label="WALL" accent={PALETTE.cyan} pinTo={{ x: 190, y: 380 }} />

          {/* Right: Phone peeking cleanly out of Stitched Denim Pocket */}
          <GlassPhone x={765} y={225} w={225} h={430} rotateDeg={4} lit litProgress={0.52 + 0.48 * pocketGlow} batteryPct={81} label="POCKET" />
          <g filter="url(#dropShadow)">
            <path d="M 730 465 L 1020 465 L 1020 885 Q 875 945 730 885 Z" fill="#1e3a5f" stroke="#0f172a" strokeWidth={4} />
            <path d="M 744 481 L 1006 481 L 1006 872 Q 875 928 744 872 Z" fill="none" stroke="#f59e0b" strokeWidth={3} strokeDasharray="10 8" opacity={0.7} />
          </g>
          <HudPill cx={875} cy={975} label="YOUR POCKET" accent={PALETTE.emerald} pinTo={{ x: 875, y: 905 }} />
        </g>
      );
    }

    // 11: An invisible electromagnetic wave races around the wire at [two hundred thousand kilometers per second|200,000 km/s].
    case 11: {
      const tWave = at(line, "wave", 1.1);
      const t200k = at(line, "200,000", 3.1);
      const waveU = ((Math.max(0, sceneTime - 0.1) * 0.95) % 1);
      const waveX = 110 + waveU * 860;
      const speedPop = pop(fps, sceneTime, t200k);

      return (
        <g>
          <BrushedLabBg />
          {/* Ambient radial E/B field lines spanning canvas */}
          <ellipse cx={waveX} cy={620} rx={240} ry={420} fill="url(#goldHalo)" opacity={0.35} />

          {/* Central gleaming copper conductor rod */}
          <rect x={0} y={580} width={1080} height={80} fill="url(#copperPipeV)" stroke="#431407" strokeWidth={3} filter="url(#dropShadow)" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <ElectronMarble key={i} cx={95 + i * 130 + sceneTime * 4} cy={620} r={18} glow={0.35} />
          ))}

          {/* Trailing & leading electromagnetic wave rings racing OUTSIDE the wire */}
          {[0, 1, 2].map((ringIdx) => {
            const rxPos = waveX - ringIdx * 120;
            if (rxPos < 40 || rxPos > 1040) return null;
            const scaleFade = 1 - ringIdx * 0.25;
            return (
              <g key={ringIdx}>
                <EmWaveRing cx={rxPos} cy={620} rx={48 * scaleFade} ry={220 * scaleFade} color={PALETTE.gold} opacity={0.92 - ringIdx * 0.28} />
                <EmWaveRing cx={rxPos - 26} cy={620} rx={32 * scaleFade} ry={165 * scaleFade} color={PALETTE.cyan} opacity={0.8 - ringIdx * 0.25} />
              </g>
            );
          })}

          {/* Wavefront speed streaks */}
          <line x1={Math.max(40, waveX - 240)} y1={360} x2={waveX} y2={360} stroke={PALETTE.gold} strokeWidth={5} strokeLinecap="round" opacity={0.75} />
          <line x1={Math.max(40, waveX - 190)} y1={880} x2={waveX} y2={880} stroke={PALETTE.cyan} strokeWidth={5} strokeLinecap="round" opacity={0.75} />

          <HudPill
            cx={540}
            cy={220}
            label={sceneTime >= tWave ? "EM WAVE: 200,000 km/s" : "ELECTROMAGNETIC FIELD"}
            accent={PALETTE.gold}
            pinTo={{ x: waveX, y: 400 }}
            scale={0.94 + 0.06 * speedPop}
          />
        </g>
      );
    }

    // 12: It shoves every marble in that packed pipe forward within billionths of a second.
    case 12: {
      const tShoves = at(line, "shoves", 0.14);
      const tBillionths = at(line, "billionths", 3.45);
      // Continuous repeating electromagnetic pulse sweeps from left to right across the packed pipe
      const cycle = Math.max(0, sceneTime - tShoves) % 2.2;
      const waveU = clamp01(cycle / 1.4);
      const waveX = interpolate(waveU, [0, 1], [105, 860]);
      const marbleCount = 10;

      return (
        <g>
          <GreenPcbBg />
          <CutawayPipe x={60} y={430} w={805} h={340} />

          {/* Sweeping electromagnetic shove ring across pipe */}
          {sceneTime >= tShoves ? <EmWaveRing cx={waveX} cy={600} rx={36} ry={245} color={PALETTE.gold} opacity={0.92} /> : null}

          {/* Packed marble row executing Newton's-cradle chain shove */}
          {Array.from({ length: marbleCount }).map((_, idx) => {
            const baseX = 122 + idx * 72;
            const pushed = clamp01((waveX - baseX + 60) / 130);
            const mx = baseX + pushed * 26;
            return <ElectronMarble key={idx} cx={mx} cy={600} r={28} hero={idx === 0 || idx === marbleCount - 1} glow={0.55} />;
          })}

          {/* Phone terminal smoothly receiving end-of-line marble */}
          <rect x={875} y={405} width={155} height={390} rx={24} fill="url(#phoneFrame)" stroke={PALETTE.emerald} strokeWidth={4} />
          <polygon points="962,540 929,605 955,605 941,660 979,592 953,592" fill={PALETTE.emerald} filter="url(#softGlow)" opacity={0.45 + 0.55 * waveU} />

          <HudPill
            cx={520}
            cy={255}
            label={sceneTime >= tBillionths ? "PROPAGATION: ~3 ns" : "INSTANT CHAIN SHOVE"}
            accent={PALETTE.gold}
            pinTo={{ x: waveX, y: 360 }}
          />
        </g>
      );
    }

    // 13: The first marble barely moves [one millimeter|1 mm] in a second, while electrons at the tip flow through your phone.
    case 13: {
      const t1mm = at(line, "1 mm", 1.75);
      const tTip = at(line, "tip", 4.7);
      const firstNudge = ramp(sceneTime, t1mm, 0.5) * 14;
      const tipFlow = ((sceneTime * 1.4) % 1);

      return (
        <g>
          <WoodDeskBg />
          {/* Left Side: Wall Charger Brick + Cutaway Copper Pipe & 1 mm Caliper */}
          <g filter="url(#dropShadow)">
            <rect x={45} y={455} width={110} height={240} rx={22} fill="url(#whitePlastic)" stroke="#94a3b8" strokeWidth={3} />
            <circle cx={100} cy={510} r={8} fill={PALETTE.emerald} />
          </g>
          <CutawayPipe x={155} y={475} w={370} h={200} />
          {[0, 1, 2, 3].map((i) => (
            <ElectronMarble key={i} cx={210 + i * 76 + firstNudge} cy={575} r={28} hero={i === 0} />
          ))}
          {/* Precision 1 mm caliper mark */}
          <line x1={210} y1={432} x2={224} y2={432} stroke={PALETTE.gold} strokeWidth={5} />
          <line x1={210} y1={418} x2={210} y2={446} stroke={PALETTE.gold} strokeWidth={3} />
          <line x1={224} y1={418} x2={224} y2={446} stroke={PALETTE.gold} strokeWidth={3} />
          <HudPill cx={280} cy={315} label="START: 1 mm" accent={PALETTE.cyan} pinTo={{ x: 217, y: 420 }} />

          {/* Sweeping braided cable cleanly below HUD & into phone USB-C bottom port */}
          <path
            d="M 525 575 C 580 575, 570 1075, 795 1075 C 805 1075, 805 1030, 805 995"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={20}
            strokeLinecap="round"
            filter="url(#dropShadow)"
          />
          <UsbConnector tipX={805} tipY={965} angleDeg={90} scale={0.95} />

          {/* Right Side: Opened 3D Smartphone Chassis with Green PCB & Tip Electron Flow */}
          <g filter="url(#dropShadow)">
            <rect x={600} y={245} width={410} height={720} rx={48} fill="url(#phoneFrame)" stroke="#64748b" strokeWidth={4} />
            <rect x={622} y={268} width={366} height={674} rx={34} fill="url(#pcbGreen)" stroke="#1e293b" strokeWidth={2} />
            {/* Gold PCB traces feeding battery & processor */}
            <path d="M 805 925 L 805 735 L 705 640 L 705 415" fill="none" stroke="url(#pcbGold)" strokeWidth={12} strokeLinecap="round" />
            <path d="M 805 735 L 905 640 L 905 445" fill="none" stroke="url(#pcbGold)" strokeWidth={12} strokeLinecap="round" />
            {/* Internal battery cell + SoC chip */}
            <rect x={655} y={305} width={115} height={175} rx={16} fill="url(#batteryFoil)" stroke={PALETTE.emerald} strokeWidth={3} />
            <rect x={835} y={355} width={120} height={120} rx={16} fill="#0f172a" stroke="#64748b" strokeWidth={3} />
            <polygon points="718,358 696,397 714,397 704,433 732,389 714,389" fill={PALETTE.emerald} filter="url(#softGlow)" />
            {/* Tip electrons streaming briskly upward along the gold PCB traces */}
            {[0, 1, 2].map((k) => {
              const u = (tipFlow + k * 0.33) % 1;
              const dir = k % 2 === 0 ? -1 : 1;
              const endY = k % 2 === 0 ? 480 : 475;
              let tx = 805;
              let ty = 920;
              if (u <= 0.383) {
                ty = interpolate(u / 0.383, [0, 1], [920, 735]);
              } else if (u <= 0.669) {
                const p = (u - 0.383) / (0.669 - 0.383);
                tx = interpolate(p, [0, 1], [805, 805 + dir * 100]);
                ty = interpolate(p, [0, 1], [735, 640]);
              } else {
                const p = (u - 0.669) / (1 - 0.669);
                tx = 805 + dir * 100;
                ty = interpolate(p, [0, 1], [640, endY]);
              }
              return <ElectronMarble key={k} cx={tx} cy={ty} r={19} hero={sceneTime >= tTip} glow={0.8} />;
            })}
          </g>
          <HudPill cx={805} cy={180} label="TIP FLOWS INSTANTLY" accent={PALETTE.emerald} pinTo={{ x: 805, y: 248 }} />
        </g>
      );
    }

    // 14: Your charger never sprints — it shoves.
    default: {
      const tSprints = at(line, "sprints", 1.3);
      const tShoves = at(line, "shoves", 2.2);
      const shovePulse = ramp(sceneTime, tShoves, 0.35);
      const waveX = interpolate(shovePulse, [0, 1], [150, 550]);
      const showShove = sceneTime >= tShoves;

      return (
        <g>
          <WoodDeskBg />
          {/* Cutaway charger pipe leading via cable into glowing smartphone USB-C port */}
          <CutawayPipe x={60} y={460} w={500} h={170} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ElectronMarble key={i} cx={125 + i * 74 + shovePulse * 22} cy={545} r={24} hero={i === 5} />
          ))}

          {/* EM Shove Ring traveling outside cable */}
          {showShove ? <EmWaveRing cx={waveX} cy={545} rx={36} ry={175} color={PALETTE.gold} opacity={0.95} /> : null}

          <path
            d="M 560 545 C 600 545, 565 1065, 795 1065 C 815 1065, 815 1020, 815 965"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={20}
            strokeLinecap="round"
            filter="url(#dropShadow)"
          />
          <UsbConnector tipX={815} tipY={940} angleDeg={90} scale={0.98} />

          {/* Glowing upright smartphone */}
          <GlassPhone
            x={625}
            y={195}
            w={380}
            h={740}
            lit
            litProgress={0.6 + 0.4 * shovePulse}
            batteryPct={100}
            label="PUSHED · CHARGED"
          />

          {/* Tiny garden snail chilling peacefully right beside the slow marbles */}
          <GardenSnail x={285} y={880} scale={1.0} t={globalTime} />

          {showShove ? (
            <HudPill cx={320} cy={340} label="200,000 km/s SHOVE" accent={PALETTE.gold} pinTo={{ x: waveX, y: 380 }} />
          ) : sceneTime >= tSprints ? (
            <HudPill cx={310} cy={340} label="NO SPRINTING" accent={PALETTE.crimson} pinTo={{ x: 310, y: 465 }} />
          ) : (
            <HudPill cx={310} cy={340} label="1 mm/s DRIFT" accent={PALETTE.cyan} pinTo={{ x: 310, y: 465 }} />
          )}
        </g>
      );
    }
  }
}

export const EpisodeE07: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
  id: "e07",
  component: EpisodeE07,
  flags: {},
};

export default def;
