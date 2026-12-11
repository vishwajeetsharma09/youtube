import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const PALETTE = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  violet: "#a78bfa",
  euv: "#c084fc",
  gold: "#fde047",
  amber: "#f59e0b",
  tinSilver: "#cbd5e1",
  copper: "#d97742",
  copperLight: "#f6ad7b",
  emerald: "#4ade80",
  crimson: "#f43f5e",
  laserRed: "#fb7185",
  cream: "#f8fafc",
  muted: "#94a3b8",
};

/** Smooth 0..1 ramp over duration starting at `start` seconds. */
function ramp(t: number, start: number, dur = 0.3): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

/** Crisp spring pop settled cleanly after `triggerSec`. */
function pop(fps: number, sceneTime: number, triggerSec: number, damping = 14, stiffness = 190): number {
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
    <linearGradient id="e08WoodBase" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#5a3821" />
      <stop offset="50%" stopColor="#3f2414" />
      <stop offset="100%" stopColor="#231209" />
    </linearGradient>
    <radialGradient id="e08DeskSpot" cx="0.5" cy="0.34" r="0.64">
      <stop offset="0%" stopColor="#ffcf96" stopOpacity={0.22} />
      <stop offset="55%" stopColor="#c97f43" stopOpacity={0.07} />
      <stop offset="100%" stopColor="#090503" stopOpacity={0.62} />
    </radialGradient>

    {/* Matte Green PCB */}
    <linearGradient id="e08PcbGreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0e452f" />
      <stop offset="55%" stopColor="#093020" />
      <stop offset="100%" stopColor="#041911" />
    </linearGradient>
    <linearGradient id="e08PcbGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#b88628" />
      <stop offset="50%" stopColor="#facc15" />
      <stop offset="100%" stopColor="#a16207" />
    </linearGradient>

    {/* Vacuum Chamber Cleanroom Gunmetal */}
    <linearGradient id="e08ChamberBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1c2536" />
      <stop offset="45%" stopColor="#0d1422" />
      <stop offset="100%" stopColor="#050811" />
    </linearGradient>
    <linearGradient id="e08ChamberWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="35%" stopColor="#334155" />
      <stop offset="68%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>

    {/* Brushed Titanium / Aluminum */}
    <linearGradient id="e08BrushedAlu" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#cbd5e1" />
      <stop offset="26%" stopColor="#f8fafc" />
      <stop offset="55%" stopColor="#94a3b8" />
      <stop offset="85%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e08BrushedAluH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="22%" stopColor="#cbd5e1" />
      <stop offset="50%" stopColor="#f8fafc" />
      <stop offset="78%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e08DarkTitanium" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="50%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>

    {/* Copper & Nozzle Heating */}
    <linearGradient id="e08CopperV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="24%" stopColor="#f6ad7b" />
      <stop offset="52%" stopColor="#d97742" />
      <stop offset="82%" stopColor="#9a3412" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <radialGradient id="e08CrucibleHeat" cx="0.5" cy="0.65" r="0.6">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="35%" stopColor="#f97316" />
      <stop offset="75%" stopColor="#b91c1c" />
      <stop offset="100%" stopColor="#450a0a" />
    </radialGradient>

    {/* 3D Liquid Tin Bead & Pancake */}
    <radialGradient id="e08TinBead" cx="0.34" cy="0.28" r="0.68">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="26%" stopColor="#e2e8f0" />
      <stop offset="65%" stopColor="#64748b" />
      <stop offset="88%" stopColor="#f97316" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#1e293b" />
    </radialGradient>
    <radialGradient id="e08TinPancake" cx="0.45" cy="0.38" r="0.62">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="28%" stopColor="#fde047" />
      <stop offset="65%" stopColor="#fb923c" />
      <stop offset="100%" stopColor="#9a3412" />
    </radialGradient>

    {/* Polished Silicon Wafer & Die */}
    <linearGradient id="e08SiliconWafer" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#1e3a5f" />
      <stop offset="32%" stopColor="#312e81" />
      <stop offset="58%" stopColor="#0f172a" />
      <stop offset="82%" stopColor="#0e7490" />
      <stop offset="100%" stopColor="#09111f" />
    </linearGradient>
    <linearGradient id="e08GlassStreak" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.34} />
      <stop offset="45%" stopColor="#ffffff" stopOpacity={0.05} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
    </linearGradient>

    {/* Bragg Multi-layer Mirror Surface */}
    <linearGradient id="e08BraggMirror" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e0e7ff" />
      <stop offset="38%" stopColor="#818cf8" />
      <stop offset="72%" stopColor="#22d3ee" />
      <stop offset="100%" stopColor="#1e1b4b" />
    </linearGradient>

    {/* Optical Glass Block (absorbs EUV) */}
    <linearGradient id="e08GlassBlock" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#bae6fd" stopOpacity={0.42} />
      <stop offset="55%" stopColor="#38bdf8" stopOpacity={0.18} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.36} />
    </linearGradient>

    {/* EUV Plasma & Light Cones */}
    <radialGradient id="e08PlasmaCore" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
      <stop offset="22%" stopColor="#e0f2fe" stopOpacity={0.96} />
      <stop offset="46%" stopColor="#c084fc" stopOpacity={0.78} />
      <stop offset="76%" stopColor="#22d3ee" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e08EuvCone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e879f9" stopOpacity={0.78} />
      <stop offset="55%" stopColor="#818cf8" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.65} />
    </linearGradient>

    {/* Glow Radial Halos */}
    <radialGradient id="e08CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="48%" stopColor="#06b6d4" stopOpacity={0.3} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e08VioletHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e879f9" stopOpacity={0.85} />
      <stop offset="48%" stopColor="#a855f7" stopOpacity={0.34} />
      <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e08AmberHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.9} />
      <stop offset="48%" stopColor="#f97316" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e08RedHeatHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.88} />
      <stop offset="50%" stopColor="#ef4444" stopOpacity={0.34} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>

    {/* Virus Sphere */}
    <radialGradient id="e08VirusGrad" cx="0.35" cy="0.3" r="0.68">
      <stop offset="0%" stopColor="#fda4af" />
      <stop offset="40%" stopColor="#be123c" />
      <stop offset="85%" stopColor="#581c87" />
      <stop offset="100%" stopColor="#2e1065" />
    </radialGradient>

    {/* Soft Vignette behind caption band y=1180..1540 */}
    <linearGradient id="e08CaptionCalmBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050810" stopOpacity={0} />
      <stop offset="28%" stopColor="#050810" stopOpacity={0.62} />
      <stop offset="72%" stopColor="#050810" stopOpacity={0.62} />
      <stop offset="100%" stopColor="#050810" stopOpacity={0.2} />
    </linearGradient>

    <filter id="e08DropShadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#000000" floodOpacity="0.62" />
    </filter>
    <filter id="e08SoftGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="10" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <clipPath id="e08ShutterBounds">
      <rect x={54} y={230} width={972} height={780} />
    </clipPath>
  </defs>
);

/** Full-bleed matte green circuit board (PCB) with gold copper traces, vias, & SMD chips. */
const GreenPcbBg: React.FC<{ dim?: number }> = ({ dim = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e08PcbGreen)" />
    {[
      "M -20 115 L 200 115 L 265 180 L 420 180",
      "M -20 165 L 175 165 L 240 230 L 355 230",
      "M 1100 120 L 840 120 L 775 185 L 635 185",
      "M 1100 175 L 870 175 L 800 245 L 680 245",
      "M -20 1055 L 180 1055 L 255 1130 L 470 1130",
      "M 1100 1065 L 860 1065 L 790 1135 L 580 1135",
      "M 120 1940 L 120 1685 L 195 1610 L 415 1610",
      "M 960 1940 L 960 1680 L 885 1605 L 650 1605",
    ].map((d, idx) => (
      <path key={idx} d={d} fill="none" stroke="url(#e08PcbGold)" strokeWidth={6} strokeLinecap="round" opacity={0.42} />
    ))}
    {[
      [420, 180],
      [355, 230],
      [635, 185],
      [680, 245],
      [470, 1130],
      [580, 1135],
      [415, 1610],
      [650, 1605],
      [110, 340],
      [970, 340],
      [110, 910],
      [970, 910],
    ].map(([vx, vy], i) => (
      <g key={i} opacity={0.72}>
        <circle cx={vx} cy={vy} r={11} fill="#eab308" />
        <circle cx={vx} cy={vy} r={5} fill="#041911" />
      </g>
    ))}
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
    {dim > 0 ? <rect x={0} y={0} width={1080} height={1920} fill="#020617" opacity={dim} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e08CaptionCalmBand)" />
  </g>
);

/** Full-bleed EUV cleanroom vacuum chamber interior spanning 0..1080 x 0..1920. */
const BrushedChamberBg: React.FC<{ violetGlow?: number }> = ({ violetGlow = 0.16 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e08ChamberBg)" />
    {/* Machined steel chamber ribs */}
    <rect x={0} y={0} width={54} height={1920} fill="url(#e08ChamberWall)" opacity={0.85} />
    <rect x={1026} y={0} width={54} height={1920} fill="url(#e08ChamberWall)" opacity={0.85} />
    {[140, 380, 620, 860, 1100, 1620, 1820].map((ry) => (
      <g key={ry}>
        <line x1={54} y1={ry} x2={1026} y2={ry} stroke="#475569" strokeWidth={1.5} opacity={0.14} />
        <circle cx={27} cy={ry} r={8} fill="#64748b" opacity={0.65} />
        <circle cx={1053} cy={ry} r={8} fill="#64748b" opacity={0.65} />
      </g>
    ))}
    <rect x={0} y={0} width={1080} height={22} fill="url(#e08CopperV)" opacity={0.55} />
    <rect x={0} y={1898} width={1080} height={22} fill="url(#e08CopperV)" opacity={0.55} />
    {violetGlow > 0 ? <ellipse cx={540} cy={560} rx={440} ry={390} fill="url(#e08VioletHalo)" opacity={violetGlow} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e08CaptionCalmBand)" />
  </g>
);

/** Full-bleed warm wooden workbench spanning 0..1080 x 0..1920. */
const WoodDeskBg: React.FC<{ dim?: number }> = ({ dim = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e08WoodBase)" />
    {[340, 720, 1140, 1560].map((py) => (
      <g key={py}>
        <line x1={0} y1={py} x2={1080} y2={py} stroke="#1b0d06" strokeWidth={4} opacity={0.7} />
        <line x1={0} y1={py + 3} x2={1080} y2={py + 3} stroke="#8c5a37" strokeWidth={2} opacity={0.22} />
      </g>
    ))}
    {[120, 240, 460, 590, 860, 1000, 1280, 1430, 1690, 1820].map((gy, idx) => (
      <path
        key={gy}
        d={`M -20 ${gy} Q 340 ${gy + (idx % 2 === 0 ? 18 : -16)} 700 ${gy + (idx % 2 === 0 ? -12 : 14)} T 1100 ${gy}`}
        fill="none"
        stroke="#221007"
        strokeWidth={idx % 3 === 0 ? 4 : 2.5}
        opacity={0.34}
      />
    ))}
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e08DeskSpot)" />
    {dim > 0 ? <rect x={0} y={0} width={1080} height={1920} fill="#04070e" opacity={dim} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e08CaptionCalmBand)" />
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
  const w = Math.max(170, Math.round(label.length * 17.5 + 52));
  const h = 52;
  const safeCx = Math.max(w / 2 + 28, Math.min(1080 - w / 2 - 28, cx));
  const safeCy = Math.max(96, Math.min(1135, cy));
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
    <g transform={`translate(${safeCx}, ${safeCy}) scale(${scale}) translate(${-safeCx}, ${-safeCy})`}>
      {pinTo ? (
        <g>
          <line
            x1={pinX}
            y1={pinY}
            x2={pinTo.x}
            y2={pinTo.y}
            stroke={accent}
            strokeWidth={2.5}
            strokeDasharray="5 5"
            opacity={0.85}
          />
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
        filter="url(#e08DropShadow)"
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

/** 3D glossy liquid tin bead (metallic silver-blue sphere with hot orange rim). */
const LiquidTinBead: React.FC<{
  cx: number;
  cy: number;
  r?: number;
  glow?: number;
}> = ({ cx, cy, r = 28, glow = 0.45 }) => (
  <g>
    {glow > 0 ? <circle cx={cx} cy={cy} r={r * 1.9} fill="url(#e08AmberHalo)" opacity={glow} /> : null}
    <circle cx={cx} cy={cy} r={r} fill="url(#e08TinBead)" stroke="#f8fafc" strokeWidth={1.5} />
    <ellipse
      cx={cx - r * 0.32}
      cy={cy - r * 0.34}
      rx={Math.max(2, r * 0.28)}
      ry={Math.max(1.5, r * 0.16)}
      fill="#ffffff"
      opacity={0.85}
      transform={`rotate(-28, ${cx - r * 0.32}, ${cy - r * 0.34})`}
    />
  </g>
);

/** Flattened glowing molten tin pancake target disc. */
const TinPancake: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  heat?: number;
}> = ({ cx, cy, rx, ry, heat = 0.8 }) => (
  <g>
    <ellipse cx={cx} cy={cy} rx={rx * 1.6} ry={ry * 2.8} fill="url(#e08AmberHalo)" opacity={heat * 0.65} />
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#e08TinPancake)" stroke="#fef08a" strokeWidth={2.5} />
    <ellipse cx={cx - rx * 0.25} cy={cy - ry * 0.22} rx={rx * 0.4} ry={ry * 0.35} fill="#ffffff" opacity={0.55} />
  </g>
);

/** Blinding multi-layered EUV plasma ball with radiating ionized sparks. */
const PlasmaFireball: React.FC<{
  cx: number;
  cy: number;
  r: number;
  intensity?: number;
  t?: number;
}> = ({ cx, cy, r, intensity = 1, t = 0 }) => {
  const safeR = Math.max(8, r);
  const pulse = 1 + 0.06 * Math.sin(t * 28);
  return (
    <g opacity={clamp01(intensity)}>
      <circle cx={cx} cy={cy} r={safeR * 2.5 * pulse} fill="url(#e08PlasmaCore)" />
      <circle cx={cx} cy={cy} r={safeR * 1.45} fill="none" stroke={PALETTE.cyan} strokeWidth={4} opacity={0.65} />
      <circle cx={cx} cy={cy} r={safeR * 1.15} fill="none" stroke={PALETTE.euv} strokeWidth={5} opacity={0.78} />
      {/* Radiating ionized plasma rays */}
      {Array.from({ length: 12 }).map((_, i) => {
        const ang = (i * Math.PI) / 6 + t * 1.2;
        const r1 = safeR * 0.72;
        const r2 = safeR * (i % 2 === 0 ? 2.05 : 1.55);
        return (
          <line
            key={i}
            x1={cx + Math.cos(ang) * r1}
            y1={cy + Math.sin(ang) * r1}
            x2={cx + Math.cos(ang) * r2}
            y2={cy + Math.sin(ang) * r2}
            stroke={i % 2 === 0 ? PALETTE.cyan : "#f0abfc"}
            strokeWidth={i % 2 === 0 ? 4.5 : 3}
            strokeLinecap="round"
            opacity={0.78}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={safeR * 0.56} fill="#ffffff" filter="url(#e08SoftGlow)" />
    </g>
  );
};

/** Brushed titanium/copper CO2 laser cannon pointing right (angleDeg=0) or left (180). */
const LaserCannon: React.FC<{
  cx: number;
  cy: number;
  angleDeg?: number;
  scale?: number;
  active?: boolean;
}> = ({ cx, cy, angleDeg = 0, scale = 1, active = false }) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg}) scale(${scale})`} filter="url(#e08DropShadow)">
    {/* Housing body */}
    <rect x={-110} y={-52} width={150} height={104} rx={16} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={3} />
    {/* Cooling fins */}
    {[-85, -62, -39, -16].map((fx) => (
      <rect key={fx} x={fx} y={-62} width={11} height={124} rx={4} fill="url(#e08BrushedAlu)" stroke="#334155" strokeWidth={1.5} />
    ))}
    {/* Copper collar + focusing barrel */}
    <rect x={40} y={-34} width={44} height={68} rx={8} fill="url(#e08CopperV)" stroke="#431407" strokeWidth={2} />
    <rect x={84} y={-24} width={28} height={48} rx={6} fill="url(#e08BrushedAlu)" stroke="#334155" strokeWidth={2} />
    {/* Ruby crystal emitter lens */}
    <ellipse cx={112} cy={0} rx={8} ry={20} fill={active ? "#fda4af" : "#be123c"} stroke="#fecdd3" strokeWidth={2} />
  </g>
);

/** Glowing dual-core laser beam between two points. */
const LaserBeam: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
  opacity?: number;
}> = ({ x1, y1, x2, y2, color = PALETTE.laserRed, width = 16, opacity = 1 }) => (
  <g opacity={clamp01(opacity)}>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width * 2.1} strokeLinecap="round" opacity={0.35} filter="url(#e08SoftGlow)" />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" opacity={0.85} />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth={Math.max(3, width * 0.36)} strokeLinecap="round" />
  </g>
);

/** Brushed steel & diamond-tipped CNC carving needle/stylus. */
const CarvingNeedle: React.FC<{
  tipX: number;
  tipY: number;
  angleDeg?: number;
  scale?: number;
  crossed?: boolean;
}> = ({ tipX, tipY, angleDeg = 0, scale = 1, crossed = false }) => (
  <g transform={`translate(${tipX}, ${tipY}) rotate(${angleDeg}) scale(${scale})`} filter="url(#e08DropShadow)">
    {/* Tapered carbide needle point down to (0, 0) */}
    <polygon points="0,0 -20,-84 20,-84" fill="url(#e08BrushedAluH)" stroke="#475569" strokeWidth={2.5} />
    {/* Machined collar */}
    <rect x={-26} y={-122} width={52} height={38} rx={8} fill="url(#e08CopperV)" stroke="#431407" strokeWidth={2.5} />
    {/* Knurled spindle shaft */}
    <rect x={-34} y={-320} width={68} height={198} rx={12} fill="url(#e08BrushedAluH)" stroke="#334155" strokeWidth={3} />
    {[-290, -255, -220, -185, -150].map((ky) => (
      <line key={ky} x1={-28} y1={ky} x2={28} y2={ky} stroke="#334155" strokeWidth={3} opacity={0.55} />
    ))}
    {crossed ? (
      <g stroke={PALETTE.crimson} strokeWidth={16} strokeLinecap="round">
        <line x1={-66} y1={-165} x2={66} y2={-35} />
        <line x1={66} y1={-165} x2={-66} y2={-35} />
      </g>
    ) : null}
  </g>
);

/** Nvidia-style AI GPU accelerator chip package on substrate. */
const AiGpuChip: React.FC<{
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  litIntensity?: number;
  t?: number;
}> = ({ cx, cy, w = 540, h = 420, litIntensity = 0.7, t = 0 }) => {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const dieW = w * 0.48;
  const dieH = h * 0.56;
  const pulse = 0.7 + 0.3 * Math.sin(t * 5);

  return (
    <g filter="url(#e08DropShadow)">
      {/* Gold contact pin array skirt */}
      {Array.from({ length: 14 }).map((_, i) => {
        const px = x + 32 + i * ((w - 64) / 13);
        return (
          <g key={`p-${i}`}>
            <rect x={px - 6} y={y - 14} width={12} height={18} rx={3} fill="url(#e08PcbGold)" />
            <rect x={px - 6} y={y + h - 4} width={12} height={18} rx={3} fill="url(#e08PcbGold)" />
          </g>
        );
      })}
      {/* Dark green/emerald organic package substrate */}
      <rect x={x} y={y} width={w} height={h} rx={28} fill="#0b3b29" stroke="#34d399" strokeWidth={3} />
      {/* Brushed titanium retention frame */}
      <rect x={x + 22} y={y + 22} width={w - 44} height={h - 44} rx={20} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={3} />
      {/* Perimeter HBM memory stacks & SMD caps */}
      {[-1, 1].map((side) =>
        [-1, 0, 1].map((row) => (
          <rect
            key={`hbm-${side}-${row}`}
            x={cx + side * (dieW * 0.5 + 34) - 24}
            y={cy + row * 78 - 26}
            width={48}
            height={52}
            rx={6}
            fill="#020617"
            stroke="#475569"
            strokeWidth={2}
          />
        ))
      )}
      {/* Glossy central silicon AI die */}
      <rect
        x={cx - dieW / 2}
        y={cy - dieH / 2}
        width={dieW}
        height={dieH}
        rx={16}
        fill="url(#e08SiliconWafer)"
        stroke={PALETTE.cyan}
        strokeWidth={3}
      />
      {/* Illuminated circuit traces inside AI die */}
      <g opacity={clamp01(litIntensity) * pulse}>
        {[-65, -22, 22, 65].map((dy, idx) => (
          <line
            key={`tr-${idx}`}
            x1={cx - dieW * 0.4}
            y1={cy + dy}
            x2={cx + dieW * 0.4}
            y2={cy + dy}
            stroke={idx % 2 === 0 ? PALETTE.cyan : PALETTE.emerald}
            strokeWidth={3}
          />
        ))}
        {[-70, -24, 24, 70].map((dx, idx) => (
          <line
            key={`tc-${idx}`}
            x1={cx + dx}
            y1={cy - dieH * 0.38}
            x2={cx + dx}
            y2={cy + dieH * 0.38}
            stroke={PALETTE.gold}
            strokeWidth={2.5}
            opacity={0.75}
          />
        ))}
        <rect x={cx - 64} y={cy - 34} width={128} height={68} rx={12} fill="rgba(2, 6, 23, 0.84)" stroke={PALETTE.emerald} strokeWidth={3} />
        <text x={cx} y={cy + 14} textAnchor="middle" fill={PALETTE.emerald} fontSize={40} fontWeight={900} fontFamily={SVG_FONT}>
          AI
        </text>
      </g>
      {/* Glass specular shine */}
      <polygon
        points={`${cx - dieW / 2 + 12},${cy - dieH / 2 + 12} ${cx + dieW * 0.28},${cy - dieH / 2 + 12} ${cx - dieW / 2 + 12},${cy + dieH * 0.3}`}
        fill="url(#e08GlassStreak)"
      />
    </g>
  );
};

/** 300mm glossy silicon wafer with lithography die grid. */
const SiliconWafer: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  glow?: number;
}> = ({ cx, cy, rx, ry, glow = 0.3 }) => (
  <g filter="url(#e08DropShadow)">
    {glow > 0 ? <ellipse cx={cx} cy={cy} rx={rx * 1.15} ry={ry * 1.25} fill="url(#e08CyanHalo)" opacity={glow} /> : null}
    {/* Wafer thickness rim */}
    <ellipse cx={cx} cy={cy + 16} rx={rx} ry={ry} fill="#334155" stroke="#0f172a" strokeWidth={3} />
    {/* Polished iridescent top face */}
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#e08SiliconWafer)" stroke="#94a3b8" strokeWidth={3.5} />
    {/* Die grid lines */}
    {[-0.6, -0.3, 0, 0.3, 0.6].map((f, i) => (
      <g key={i} opacity={0.45}>
        <line
          x1={cx + f * rx}
          y1={cy - ry * Math.sqrt(Math.max(0.05, 1 - f * f))}
          x2={cx + f * rx}
          y2={cy + ry * Math.sqrt(Math.max(0.05, 1 - f * f))}
          stroke={PALETTE.cyan}
          strokeWidth={2}
        />
        <line
          x1={cx - rx * Math.sqrt(Math.max(0.05, 1 - f * f))}
          y1={cy + f * ry}
          x2={cx + rx * Math.sqrt(Math.max(0.05, 1 - f * f))}
          y2={cy + f * ry}
          stroke={PALETTE.violet}
          strokeWidth={2}
        />
      </g>
    ))}
    {/* Specular diagonal reflection */}
    <ellipse cx={cx - rx * 0.28} cy={cy - ry * 0.28} rx={rx * 0.36} ry={ry * 0.22} fill="#ffffff" opacity={0.18} transform={`rotate(-14, ${cx - rx * 0.28}, ${cy - ry * 0.28})`} />
  </g>
);

/** Precision Bragg multi-layer curved mirror on brushed metal actuator mount. */
const BraggMirror: React.FC<{
  cx: number;
  cy: number;
  angleDeg: number;
  w?: number;
}> = ({ cx, cy, angleDeg, w = 210 }) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`} filter="url(#e08DropShadow)">
    {/* Actuator stem behind mirror */}
    <rect x={-18} y={18} width={36} height={46} rx={6} fill="url(#e08BrushedAluH)" stroke="#334155" strokeWidth={2} />
    <rect x={-38} y={54} width={76} height={18} rx={5} fill="#1e293b" stroke="#475569" strokeWidth={2} />
    {/* Titanium mirror backing */}
    <rect x={-w / 2} y={-8} width={w} height={28} rx={10} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={2.5} />
    {/* Ultra-smooth Mo/Si Bragg reflective face */}
    <path
      d={`M ${-w / 2 + 8} -8 Q 0 6 ${w / 2 - 8} -8 L ${w / 2 - 8} -16 Q 0 -2 ${-w / 2 + 8} -16 Z`}
      fill="url(#e08BraggMirror)"
      stroke="#e0e7ff"
      strokeWidth={1.5}
    />
  </g>
);

/** Rising translucent smoke wisp above heated collision/vaporization spots. */
const SmokeWisp: React.FC<{ x: number; y: number; progress: number; opacity?: number }> = ({ x, y, progress, opacity = 0.7 }) => {
  const dy = -progress * 90;
  const sway = Math.sin(progress * 6) * 14;
  return (
    <g opacity={opacity * (1 - progress * 0.85)} transform={`translate(${x + sway}, ${y + dy})`}>
      <path d="M 0 0 Q -18 -26 4 -52 T -6 -96" fill="none" stroke="#fca5a5" strokeWidth={6} strokeLinecap="round" opacity={0.55} />
      <circle cx={-6} cy={-96} r={10 + progress * 14} fill="#fecaca" opacity={0.3} />
    </g>
  );
};

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number, globalTime: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: You probably picture a tiny needle carving this Nvidia [A I|AI] chip, until you see the melted tin.
    case 0: {
      const tNeedle = at(line, "needle", 2.29);
      const tCarving = at(line, "carving", 2.86);
      const tUntil = at(line, "until", 5.06);
      const tTin = at(line, "melted", 6.39);
      const descend = ramp(sceneTime, 0.25, 1.55);
      const recoil = ramp(sceneTime, tUntil, 0.75);
      const carveActive = sceneTime >= tCarving - 0.3 && sceneTime < tUntil + 0.2;
      const carveMotion = carveActive ? Math.cos((sceneTime - 2.4) * 3.8) * 65 : 0;
      const needleTipY = interpolate(descend, [0, 1], [470, 708]) - recoil * 165;
      const needleX = 540 + carveMotion;
      const tinDrop = ramp(sceneTime, tUntil + 0.15, 1.15);
      const tinBeadY = interpolate(tinDrop, [0, 1], [342, 455]);
      const crucibleHeat = 0.25 + 0.75 * ramp(sceneTime, tUntil, 0.7);
      const chipLit = 0.55 + 0.38 * ramp(sceneTime, 3.4, 0.75);
      const crossed = sceneTime >= tUntil + 0.85;

      return (
        <g>
          <GreenPcbBg />
          {/* Nvidia-style AI GPU package resting on green PCB */}
          <AiGpuChip cx={540} cy={805} w={580} h={430} litIntensity={chipLit} t={globalTime} />

          {/* Glowing scratch trail left behind while carving before reveal */}
          {sceneTime >= tCarving - 0.1 ? (
            <line
              x1={475}
              y1={708}
              x2={Math.max(480, Math.min(605, needleX))}
              y2={708}
              stroke={PALETTE.gold}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={crossed ? 0.22 : 0.85}
            />
          ) : null}

          {/* Heated glowing molten tin crucible spout on upper right */}
          <g filter="url(#e08DropShadow)">
            <rect x={765} y={140} width={135} height={135} rx={18} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={3} />
            <ellipse cx={832} cy={275} rx={38} ry={15} fill="url(#e08CrucibleHeat)" opacity={0.45 + 0.55 * crucibleHeat} />
            <polygon points="810,275 854,275 838,312 826,312" fill="url(#e08CopperV)" />
          </g>
          {/* Glowing melted tin bead dripping from crucible */}
          <LiquidTinBead cx={832} cy={tinBeadY} r={20 + 6 * tinDrop} glow={0.3 + 0.65 * crucibleHeat} />

          {/* Tiny steel carving needle descending & scratching chip die before tin reveal */}
          <CarvingNeedle tipX={needleX} tipY={needleTipY} angleDeg={-12} scale={0.95} crossed={crossed} />
          {carveActive && !crossed ? (
            <g opacity={0.9}>
              <circle cx={needleX - 18} cy={needleTipY} r={7} fill={PALETTE.gold} />
              <circle cx={needleX + 24} cy={needleTipY - 12} r={5.5} fill={PALETTE.amber} />
              <SmokeWisp x={needleX} y={needleTipY - 10} progress={((sceneTime * 1.4) % 1)} opacity={0.55} />
            </g>
          ) : null}

          <HudPill
            cx={255}
            cy={305}
            label={crossed ? "NOT A NEEDLE" : "CARVING NEEDLE?"}
            accent={crossed ? PALETTE.crimson : PALETTE.gold}
            pinTo={{ x: needleX - 42, y: needleTipY - 210 }}
            scale={0.96 + 0.04 * pop(fps, sceneTime, tNeedle)}
          />
          <HudPill
            cx={825}
            cy={525}
            label={sceneTime >= tTin - 0.3 ? "MELTED TIN (Sn)" : "MOLTEN CRUCIBLE"}
            accent={PALETTE.amber}
            pinTo={{ x: 832, y: tinBeadY + 26 }}
          />
        </g>
      );
    }

    // 1: No blade touches that silicon.
    case 1: {
      const tBlade = at(line, "blade", 0.23);
      const tTouches = at(line, "touches", 0.79);
      const approach = spring({
        frame: Math.max(0, Math.round((sceneTime - tBlade) * fps)),
        fps,
        config: { damping: 14, stiffness: 150 },
      });
      const tipY = interpolate(clamp01(approach), [0, 1], [405, 532]);
      const barrierPulse = 0.75 + 0.25 * Math.sin(globalTime * 14);
      const stopped = sceneTime >= tTouches;

      return (
        <g>
          <BrushedChamberBg violetGlow={0.14} />
          {/* Tilted gleaming silicon wafer on brushed vacuum chuck */}
          <ellipse cx={540} cy={890} rx={360} ry={145} fill="url(#e08DarkTitanium)" stroke="#475569" strokeWidth={4} filter="url(#e08DropShadow)" />
          <SiliconWafer cx={540} cy={795} rx={410} ry={158} glow={0.45} />

          {/* Glowing laser standoff gap barrier preventing blade contact */}
          <ellipse
            cx={540}
            cy={594}
            rx={220}
            ry={26}
            fill="none"
            stroke={PALETTE.crimson}
            strokeWidth={stopped ? 6 : 3}
            strokeDasharray="14 10"
            opacity={barrierPulse}
          />

          {/* Metallic blade / scalpel descending and halting short */}
          <CarvingNeedle tipX={540} tipY={tipY} angleDeg={0} scale={1.18} crossed={stopped} />

          <HudPill
            cx={245}
            cy={520}
            label="0 BLADE CONTACT"
            accent={PALETTE.crimson}
            pinTo={{ x: 515, y: 594 }}
          />
          <HudPill
            cx={805}
            cy={1020}
            label="SILICON WAFER"
            accent={PALETTE.cyan}
            pinTo={{ x: 690, y: 890 }}
          />
        </g>
      );
    }

    // 2: Instead, you step inside a [two hundred million dollar|$200M] vacuum chamber.
    case 2: {
      const tInside = at(line, "inside", 1.2);
      const tPrice = at(line, "$200M", 1.89);
      const tVacuum = at(line, "vacuum", 3.86);
      const doorOpen = spring({
        frame: Math.max(0, Math.round((sceneTime - tInside) * fps)),
        fps,
        config: { damping: 14, stiffness: 140 },
      });
      const slide = 62 + clamp01(doorOpen) * 125;
      const vacRamp = ramp(sceneTime, tVacuum, 0.6);
      const pricePop = pop(fps, sceneTime, tPrice);

      return (
        <g>
          <BrushedChamberBg violetGlow={0.22 + 0.16 * clamp01(doorOpen)} />

          {/* Massive cutaway $200M EUV Vacuum Vessel */}
          <g filter="url(#e08DropShadow)">
            <rect x={125} y={240} width={830} height={820} rx={64} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={5} />
            <rect x={165} y={280} width={750} height={740} rx={44} fill="#040814" stroke="#334155" strokeWidth={3} />

            {/* Internal EUV plasma core + Bragg collector barrel */}
            <circle cx={540} cy={565} r={240} fill="url(#e08VioletHalo)" opacity={0.5 + 0.3 * clamp01(doorOpen)} />
            <BraggMirror cx={540} cy={435} angleDeg={180} w={300} />
            <PlasmaFireball cx={540} cy={595} r={44} intensity={0.9} t={globalTime} />
            <SiliconWafer cx={540} cy={885} rx={250} ry={78} glow={0.35} />

            {/* Sliding armored vacuum hatch doors partially open at t=0, wide open at "inside" */}
            <rect x={165} y={280} width={Math.max(40, 375 - slide)} height={740} rx={24} fill="url(#e08BrushedAlu)" stroke="#475569" strokeWidth={4} opacity={0.92} />
            <rect x={540 + slide} y={280} width={Math.max(40, 375 - slide)} height={740} rx={24} fill="url(#e08BrushedAlu)" stroke="#475569" strokeWidth={4} opacity={0.92} />

            {/* Heavy flange bolts along outer rim */}
            {[310, 460, 610, 760, 910].map((by) => (
              <g key={by}>
                <circle cx={145} cy={by} r={9} fill="#94a3b8" />
                <circle cx={935} cy={by} r={9} fill="#94a3b8" />
              </g>
            ))}
          </g>

          {/* Analog/Digital Vacuum Gauge cleanly docked on lower-right flange */}
          <g transform="translate(885, 950)" filter="url(#e08DropShadow)">
            <circle cx={0} cy={0} r={66} fill="#0b1326" stroke={PALETTE.cyan} strokeWidth={4} />
            <path d="M -42 20 A 46 46 0 1 1 42 20" fill="none" stroke="#334155" strokeWidth={8} strokeLinecap="round" />
            <path d="M -42 20 A 46 46 0 0 1 -15 -42" fill="none" stroke={PALETTE.emerald} strokeWidth={8} strokeLinecap="round" />
            <line
              x1={0}
              y1={0}
              x2={Math.cos(interpolate(vacRamp, [0, 1], [-0.4, -2.55])) * 40}
              y2={Math.sin(interpolate(vacRamp, [0, 1], [-0.4, -2.55])) * 40}
              stroke={PALETTE.gold}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <circle cx={0} cy={0} r={7} fill={PALETTE.gold} />
          </g>

          <HudPill
            cx={325}
            cy={185}
            label="$200M EUV CHAMBER"
            accent={PALETTE.gold}
            pinTo={{ x: 420, y: 270 }}
            scale={0.94 + 0.06 * clamp01(pricePop)}
          />
          <HudPill
            cx={810}
            cy={1095}
            label={vacRamp > 0.3 ? "VACUUM: 0.0001 Pa" : "SEALED CHAMBER"}
            accent={PALETTE.cyan}
            pinTo={{ x: 885, y: 1016 }}
          />
        </g>
      );
    }

    // 3: You drop [fifty thousand|50,000] microscopic beads of liquid tin every single second.
    case 3: {
      const t50k = at(line, "50,000", 0.67);
      const tTin = at(line, "tin", 4.19);
      const dropCount = 9;
      const streamShift = (sceneTime * 1.63) % 1;
      const ejectPulse = (sceneTime * 1.63 * dropCount) % 1;
      const pop50k = pop(fps, sceneTime, t50k);
      const displayCount = Math.round(interpolate(clamp01(sceneTime / 2.2), [0, 1], [12500, 50000]));
      const tinHot = ramp(sceneTime, tTin - 0.5, 0.7);

      return (
        <g>
          <BrushedChamberBg violetGlow={0.12 + 0.1 * tinHot} />
          {/* Precision heated piezo droplet nozzle at top */}
          <g filter="url(#e08DropShadow)">
            <rect x={380} y={120} width={320} height={150} rx={24} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={4} />
            {/* Heated copper coils */}
            {[155, 190, 225].map((cy) => (
              <rect key={cy} x={364} y={cy} width={352} height={18} rx={9} fill="url(#e08CopperV)" stroke="#431407" strokeWidth={2} />
            ))}
            {/* Molten reservoir tip */}
            <polygon points="485,270 595,270 558,348 522,348" fill="url(#e08BrushedAluH)" stroke="#475569" strokeWidth={3} />
            <ellipse cx={540} cy={348} rx={18} ry={8} fill="url(#e08CrucibleHeat)" />
          </g>

          {/* Piezo droplet ejection ring at nozzle tip */}
          <ellipse
            cx={540}
            cy={354}
            rx={22 + ejectPulse * 46}
            ry={8 + ejectPulse * 14}
            fill="none"
            stroke={PALETTE.amber}
            strokeWidth={3}
            opacity={clamp01(1 - ejectPulse)}
          />

          {/* Guide laser crosshairs monitoring droplet spacing */}
          {[560, 820].map((gy) => (
            <line key={gy} x1={160} y1={gy} x2={920} y2={gy} stroke={PALETTE.cyan} strokeWidth={2} strokeDasharray="10 10" opacity={0.35} />
          ))}

          {/* High-speed vertical stream of 3D liquid tin beads */}
          {Array.from({ length: dropCount }).map((_, idx) => {
            const u = (idx / dropCount + streamShift) % 1;
            const by = 365 + u * 735;
            const fade = u < 0.08 ? u / 0.08 : u > 0.9 ? (1 - u) / 0.1 : 1;
            return (
              <g key={idx} opacity={fade}>
                <LiquidTinBead cx={540} cy={by} r={22} glow={(idx % 3 === 0 ? 0.55 : 0.28) + 0.25 * tinHot} />
              </g>
            );
          })}

          <HudPill
            cx={245}
            cy={465}
            label={`${displayCount.toLocaleString("en-US")} / SEC`}
            accent={PALETTE.gold}
            pinTo={{ x: 505, y: 520 }}
            scale={0.94 + 0.06 * clamp01(pop50k)}
          />
          <HudPill
            cx={825}
            cy={765}
            label={sceneTime >= tTin ? "30 μm LIQUID TIN" : "MICRO BEADS"}
            accent={PALETTE.amber}
            pinTo={{ x: 566, y: 740 }}
          />
        </g>
      );
    }

    // 4: As each bead falls, you blast it with a laser to flatten it into a pancake.
    case 4: {
      const tFalls = at(line, "falls", 0.92);
      const tBlast = at(line, "blast", 1.66);
      const tFlatten = at(line, "flatten", 3.5);
      const tPancake = at(line, "pancake", 4.88);

      const fallProg = ramp(sceneTime, 0.05, Math.max(0.8, tBlast));
      const beadY = interpolate(fallProg, [0, 1], [360, 625]);
      const blastOn = sceneTime >= tBlast;
      const blastFade = blastOn ? clamp01(1 - (sceneTime - tBlast) / 2.9) : 0;
      const impactPop = spring({
        frame: Math.max(0, Math.round((sceneTime - tBlast) * fps)),
        fps,
        config: { damping: 12, stiffness: 180 },
      });
      const widen = ramp(sceneTime, tFlatten - 0.35, 1.45);
      const isFlat = clamp01(clamp01(impactPop) * 0.55 + widen * 0.45);
      const rx = interpolate(isFlat, [0, 1], [44, 142]);
      const ry = interpolate(isFlat, [0, 1], [44, 17]);
      const nextBeadFall = ramp(sceneTime, tBlast + 0.9, 2.8);
      const nextBeadY = interpolate(nextBeadFall, [0, 1], [205, 425]);

      return (
        <g>
          <BrushedChamberBg violetGlow={0.14 + 0.1 * widen} />

          {/* Dotted vertical trajectory line */}
          <line x1={590} y1={220} x2={590} y2={980} stroke={PALETTE.muted} strokeWidth={3} strokeDasharray="10 12" opacity={0.4} />
          {/* Next incoming bead descending cleanly down the trajectory */}
          <LiquidTinBead cx={590} cy={nextBeadY} r={19} glow={0.32} />
          {nextBeadFall > 0.35 ? <LiquidTinBead cx={590} cy={225} r={14} glow={0.18} /> : null}

          {/* Left Brushed Titanium Pre-Pulse CO2 Laser Cannon */}
          <LaserCannon cx={175} cy={625} angleDeg={0} scale={1.15} active={blastOn && blastFade > 0.1} />

          {/* Crimson Pre-Pulse Laser Beam firing on "blast" and fading once flattened */}
          {blastOn ? (
            <LaserBeam x1={295} y1={625} x2={590 - rx + 10} y2={625} color={PALETTE.laserRed} width={16} opacity={0.22 + 0.78 * blastFade} />
          ) : (
            <line x1={295} y1={625} x2={590} y2={625} stroke={PALETTE.laserRed} strokeWidth={3} strokeDasharray="8 10" opacity={0.35} />
          )}

          {/* Impact flash & molten edge droplets */}
          {blastOn ? (
            <g>
              <circle cx={590} cy={625} r={80 + isFlat * 80} fill="url(#e08AmberHalo)" opacity={0.28 + 0.55 * blastFade} />
              <circle cx={590 - rx - 18} cy={618} r={7} fill={PALETTE.gold} opacity={0.3 + 0.7 * blastFade} />
              <circle cx={590 + rx + 20} cy={632} r={6} fill={PALETTE.amber} opacity={0.3 + 0.7 * blastFade} />
            </g>
          ) : null}

          {/* Hero tin bead transforming into flattened glowing pancake */}
          {isFlat > 0.15 ? (
            <TinPancake cx={590} cy={beadY} rx={rx} ry={ry} heat={0.7 + 0.3 * isFlat} />
          ) : (
            <LiquidTinBead cx={590} cy={beadY} r={44} glow={0.5} />
          )}

          <HudPill
            cx={240}
            cy={435}
            label="PRE-PULSE LASER"
            accent={PALETTE.crimson}
            pinTo={{ x: 230, y: 555 }}
          />
          <HudPill
            cx={790}
            cy={815}
            label={sceneTime >= tPancake - 0.5 || widen > 0.5 ? "FLATTENED PANCAKE" : blastOn ? "FLATTENING BEAD" : sceneTime >= tFalls ? "FALLING BEAD" : "TIN TARGET"}
            accent={PALETTE.gold}
            pinTo={{ x: 635, y: beadY + ry + 3 }}
          />
        </g>
      );
    }

    // 5: Microseconds later, a second laser vaporizes that tin into a blinding ball of plasma.
    case 5: {
      const tLaser = at(line, "laser", 2.38);
      const tVaporizes = at(line, "vaporizes", 2.85);
      const tBlinding = at(line, "blinding", 4.95);
      const tPlasma = at(line, "plasma", 6.28);

      const laserOn = sceneTime >= tLaser;
      const detonate = spring({
        frame: Math.max(0, Math.round((sceneTime - tVaporizes) * fps)),
        fps,
        config: { damping: 11, stiffness: 170 },
      });
      const det = clamp01(detonate);
      const bloom = ramp(sceneTime, tBlinding - 0.45, 1.3);
      const plasmaR = interpolate(det, [0, 1], [16, 106]) + bloom * 46;
      const shockR = 70 + det * 205;
      const shock2R = 90 + bloom * 275;

      return (
        <g>
          <BrushedChamberBg violetGlow={0.2 + 0.38 * det + 0.2 * bloom} />
          {det > 0.05 ? <circle cx={520} cy={595} r={420 + bloom * 70} fill="url(#e08PlasmaCore)" opacity={0.48 * det + 0.25 * bloom} /> : null}

          {/* Right-side Heavy Main CO2 Laser Cannon */}
          <LaserCannon cx={905} cy={595} angleDeg={180} scale={1.22} active={laserOn} />

          {/* Main high-energy laser firing from right */}
          {laserOn ? (
            <LaserBeam x1={775} y1={595} x2={520} y2={595} color={PALETTE.cyan} width={22} opacity={0.95 - 0.35 * bloom} />
          ) : (
            <line x1={775} y1={595} x2={520} y2={595} stroke={PALETTE.cyan} strokeWidth={3} strokeDasharray="10 10" opacity={0.4} />
          )}

          {/* Flattened tin pancake before/during vaporization */}
          {det < 0.7 ? (
            <g opacity={1 - det}>
              <TinPancake cx={520} cy={595} rx={125} ry={20} heat={1} />
            </g>
          ) : null}

          {/* Blinding Plasma Ball detonation + expanding ionized shockwaves */}
          {sceneTime >= tVaporizes ? (
            <g>
              <circle cx={520} cy={595} r={shockR} fill="none" stroke={PALETTE.euv} strokeWidth={6} opacity={clamp01(1 - det * 0.72) * (1 - bloom * 0.5)} />
              {bloom > 0.05 ? (
                <circle cx={520} cy={595} r={shock2R} fill="none" stroke={PALETTE.cyan} strokeWidth={5} opacity={clamp01(1 - bloom * 0.72)} />
              ) : null}
              <PlasmaFireball cx={520} cy={595} r={plasmaR} intensity={0.45 + 0.55 * det} t={globalTime} />
            </g>
          ) : null}

          <HudPill
            cx={845}
            cy={365}
            label="2ND LASER · 25 kW"
            accent={PALETTE.cyan}
            pinTo={{ x: 865, y: 515 }}
          />
          <HudPill
            cx={295}
            cy={925}
            label={sceneTime >= tPlasma || bloom > 0.35 ? "220,000°C PLASMA" : det > 0.3 ? "VAPORIZING TIN" : "TIN PANCAKE READY"}
            accent={det > 0.3 ? PALETTE.gold : PALETTE.amber}
            pinTo={{ x: 455, y: 715 }}
          />
        </g>
      );
    }

    // 6: [Fifty thousand|50,000] explosions a second.
    case 6: {
      const tExplosions = at(line, "explosions", 1.31);
      const pulsePeriod = 0.24;
      const phase = (sceneTime % pulsePeriod) / pulsePeriod;
      const secondaryPhase = ((sceneTime + pulsePeriod * 0.5) % pulsePeriod) / pulsePeriod;
      const ringR = 55 + phase * 330;
      const ringR2 = 55 + secondaryPhase * 330;
      const flashBoost = sceneTime >= tExplosions ? 1.15 : 0.95;

      return (
        <g>
          <BrushedChamberBg violetGlow={0.48} />

          {/* Collector hemispherical mirror bowl framing the rapid-fire explosions */}
          <path
            d="M 135 450 Q 540 1070 945 450"
            fill="none"
            stroke="url(#e08BraggMirror)"
            strokeWidth={36}
            strokeLinecap="round"
            opacity={0.88}
            filter="url(#e08DropShadow)"
          />
          <path d="M 155 460 Q 540 1030 925 460" fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.45} />

          {/* Incoming tin droplets from top nozzle */}
          <rect x={495} y={130} width={90} height={85} rx={12} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={3} />
          {[0, 1, 2].map((i) => {
            const u = ((sceneTime * 3.8 + i * 0.33) % 1);
            return <LiquidTinBead key={i} cx={540} cy={235 + u * 270} r={14} glow={0.35} />;
          })}

          {/* Wall-mounted dual laser emitter ports + alternating beams firing from left & right */}
          <g>
            <rect x={44} y={492} width={30} height={56} rx={6} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={2} />
            <rect x={74} y={502} width={14} height={36} rx={4} fill="url(#e08CopperV)" />
            <ellipse cx={88} cy={520} rx={5} ry={14} fill="#fda4af" />

            <rect x={1006} y={492} width={30} height={56} rx={6} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={2} />
            <rect x={992} y={502} width={14} height={36} rx={4} fill="url(#e08CopperV)" />
            <ellipse cx={992} cy={520} rx={5} ry={14} fill={PALETTE.cyan} />
          </g>
          <LaserBeam x1={88} y1={520} x2={540} y2={520} color={PALETTE.laserRed} width={14} opacity={0.4 + 0.6 * (1 - phase)} />
          <LaserBeam x1={992} y1={520} x2={540} y2={520} color={PALETTE.cyan} width={18} opacity={0.4 + 0.6 * phase} />

          {/* Overlapping high-frequency shockwave rings */}
          <circle cx={540} cy={520} r={ringR} fill="none" stroke={PALETTE.cyan} strokeWidth={8} opacity={clamp01(1 - phase)} />
          <circle cx={540} cy={520} r={ringR2} fill="none" stroke={PALETTE.euv} strokeWidth={7} opacity={clamp01(1 - secondaryPhase)} />

          {/* Strobe plasma explosion core */}
          <PlasmaFireball cx={540} cy={520} r={(92 + 34 * (1 - phase)) * flashBoost} intensity={1} t={globalTime * 2.2} />

          <HudPill
            cx={540}
            cy={960}
            label="50,000 EXPLOSIONS / SEC"
            accent={PALETTE.gold}
            pinTo={{ x: 540, y: 695 }}
            scale={0.96 + 0.06 * (1 - phase)}
          />
        </g>
      );
    }

    // 7: That plasma flashes with ultraviolet light just [thirteen point five|13.5] nanometers wide.
    case 7: {
      const tFlashes = at(line, "flashes", 0.91);
      const t135 = at(line, "13.5", 3.74);
      const flashPop = pop(fps, sceneTime, tFlashes);
      const scalePop = pop(fps, sceneTime, t135);

      // Build crisp 13.5nm EUV short-wavelength sine path from plasma core (x=275..980)
      const euvPoints: string[] = [];
      for (let i = 0; i <= 70; i++) {
        const x = 275 + i * 10;
        const y = 555 + Math.sin(i * 0.62 - globalTime * 16) * 58;
        euvPoints.push(`${x},${y.toFixed(1)}`);
      }
      // Faint long visible-light red wave underneath (y=835) for instant visual contrast
      const redPoints: string[] = [];
      for (let i = 0; i <= 70; i++) {
        const x = 275 + i * 10;
        const y = 835 + Math.sin(i * 0.14 - globalTime * 5) * 34;
        redPoints.push(`${x},${y.toFixed(1)}`);
      }

      // Track real traveling crests of the 13.5 nm wave so the caliper always locks onto two peaks
      const wavelengthPx = (2 * Math.PI * 10) / 0.62;
      const phaseShiftPx = (((globalTime * 16) % (2 * Math.PI)) / 0.62) * 10;
      const rawPeak = 275 + ((Math.PI * 1.5) / 0.62) * 10 + phaseShiftPx;
      const k = Math.round((560 - rawPeak) / wavelengthPx);
      const caliperX1 = rawPeak + k * wavelengthPx;
      const caliperX2 = caliperX1 + wavelengthPx;

      return (
        <g>
          <BrushedChamberBg violetGlow={0.34} />

          {/* Glowing EUV Plasma Ball on left */}
          <PlasmaFireball cx={210} cy={555} r={85 + 22 * clamp01(flashPop)} intensity={1} t={globalTime} />

          {/* High-frequency 13.5 nm Ultraviolet Wave */}
          <polyline points={euvPoints.join(" ")} fill="none" stroke={PALETTE.euv} strokeWidth={12} strokeLinecap="round" opacity={0.32} filter="url(#e08SoftGlow)" />
          <polyline points={euvPoints.join(" ")} fill="none" stroke={PALETTE.cyan} strokeWidth={5.5} strokeLinecap="round" />

          {/* Precision Nanometer Caliper Bracket locking onto two adjacent wave peaks */}
          <g>
            <line x1={caliperX1} y1={432} x2={caliperX2} y2={432} stroke={PALETTE.gold} strokeWidth={5} />
            <line x1={caliperX1} y1={415} x2={caliperX1} y2={495} stroke={PALETTE.gold} strokeWidth={4} />
            <line x1={caliperX2} y1={415} x2={caliperX2} y2={495} stroke={PALETTE.gold} strokeWidth={4} />
          </g>

          {/* Visible red reference wave below for wavelength contrast */}
          <polyline points={redPoints.join(" ")} fill="none" stroke={PALETTE.crimson} strokeWidth={4} strokeDasharray="8 6" opacity={0.52} />

          <HudPill
            cx={(caliperX1 + caliperX2) / 2}
            cy={310}
            label="EUV: 13.5 nm"
            accent={PALETTE.gold}
            pinTo={{ x: (caliperX1 + caliperX2) / 2, y: 428 }}
            scale={0.94 + 0.06 * clamp01(scalePop)}
          />
          <HudPill
            cx={650}
            cy={965}
            label="VISIBLE RED: 700 nm"
            accent={PALETTE.crimson}
            pinTo={{ x: 650, y: 870 }}
          />
        </g>
      );
    }

    // 8: Normal glass swallows this light whole, so you bounce it off mirrors inside a vacuum.
    case 8: {
      const tSwallows = at(line, "swallows", 0.97);
      const tBounce = at(line, "bounce", 3.35);
      const swallowHeat = ramp(sceneTime, tSwallows, 0.4);
      const beamTravel = ((sceneTime * 0.95) % 1);
      const bounceReveal = ramp(sceneTime, tBounce - 0.65, 1.8);
      const bounceActive = sceneTime >= tBounce;

      // Zig-zag EUV beam points inside vacuum chamber:
      // Source (155, 930) -> Mirror 1 (395, 650) -> Mirror 2 (665, 895) -> Mirror 3 (895, 605) -> Chip Target (895, 1000)
      const segs = [
        { x1: 155, y1: 930, x2: 395, y2: 650 },
        { x1: 395, y1: 650, x2: 665, y2: 895 },
        { x1: 665, y1: 895, x2: 895, y2: 605 },
        { x1: 895, y1: 605, x2: 895, y2: 990 },
      ];
      const segIdx = Math.min(3, Math.floor(beamTravel * 4));
      const segU = (beamTravel * 4) % 1;
      const curSeg = segs[segIdx];
      const pulseX = interpolate(segU, [0, 1], [curSeg.x1, curSeg.x2]);
      const pulseY = interpolate(segU, [0, 1], [curSeg.y1, curSeg.y2]);

      return (
        <g>
          <BrushedChamberBg violetGlow={0.22 + 0.14 * bounceReveal} />

          {/* TOP BAND (y=190..450): Normal Optical Glass Lens Swallowing EUV Light */}
          <g>
            <line x1={80} y1={325} x2={380} y2={325} stroke={PALETTE.euv} strokeWidth={10} opacity={0.85} />
            {/* Thick biconvex optical glass lens */}
            <path
              d="M 380 205 Q 465 325 380 445 Q 295 325 380 205 Z"
              fill="url(#e08GlassBlock)"
              stroke="#7dd3fc"
              strokeWidth={4}
              filter="url(#e08DropShadow)"
            />
            {swallowHeat > 0.05 ? (
              <g>
                <circle cx={380} cy={325} r={55} fill="url(#e08RedHeatHalo)" opacity={swallowHeat * 0.9} />
                <SmokeWisp x={380} y={225} progress={((sceneTime * 0.9) % 1)} opacity={0.65 * swallowHeat} />
              </g>
            ) : null}
            {/* Blocked dead path beyond glass */}
            <line x1={445} y1={325} x2={610} y2={325} stroke="#475569" strokeWidth={4} strokeDasharray="10 10" opacity={0.45} />
            <g stroke={PALETTE.crimson} strokeWidth={8} strokeLinecap="round">
              <line x1={475} y1={303} x2={519} y2={347} />
              <line x1={519} y1={303} x2={475} y2={347} />
            </g>
            <HudPill cx={755} cy={235} label="GLASS: ABSORBS EUV" accent={PALETTE.crimson} pinTo={{ x: 420, y: 285 }} />
          </g>

          {/* Divider hairline */}
          <line x1={70} y1={490} x2={1010} y2={490} stroke="#334155" strokeWidth={2} opacity={0.45} />

          {/* BOTTOM BAND (y=520..1080): 3 Bragg Mirrors Bouncing EUV in Vacuum */}
          {segs.map((s, idx) => {
            const segProg = clamp01(bounceReveal * 4 - idx);
            const curX2 = interpolate(segProg, [0, 1], [s.x1, s.x2]);
            const curY2 = interpolate(segProg, [0, 1], [s.y1, s.y2]);
            return (
              <g key={idx}>
                <line
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  stroke={PALETTE.euv}
                  strokeWidth={3}
                  strokeDasharray="8 10"
                  opacity={0.28}
                />
                {segProg > 0.02 ? (
                  <LaserBeam
                    x1={s.x1}
                    y1={s.y1}
                    x2={curX2}
                    y2={curY2}
                    color={PALETTE.euv}
                    width={bounceActive ? 11 : 8}
                    opacity={0.9}
                  />
                ) : null}
              </g>
            );
          })}

          {/* Moving EUV photon pulse */}
          {bounceReveal > 0.15 ? <circle cx={pulseX} cy={pulseY} r={16} fill="#ffffff" filter="url(#e08SoftGlow)" /> : null}

          {/* Source plasma dot */}
          <PlasmaFireball cx={155} cy={930} r={34} intensity={0.9} t={globalTime} />

          {/* 3 Curved Bragg Mirrors aligned to exact reflection bisectors */}
          <BraggMirror cx={395} cy={643} angleDeg={176} w={175} />
          <BraggMirror cx={665} cy={903} angleDeg={-5} w={175} />
          <BraggMirror cx={897} cy={599} angleDeg={-161} w={175} />

          {/* Silicon wafer target on bottom right */}
          <SiliconWafer cx={895} cy={1010} rx={120} ry={34} glow={0.28 + 0.52 * clamp01(bounceReveal * 4 - 3)} />

          <HudPill cx={190} cy={565} label="BRAGG MIRRORS" accent={PALETTE.cyan} pinTo={{ x: 342, y: 635 }} />
          <HudPill cx={465} cy={1035} label="VACUUM BOUNCE" accent={PALETTE.gold} pinTo={{ x: 665, y: 940 }} />
        </g>
      );
    }

    // 9: Wait — here's the twist.
    case 9: {
      const tHeres = at(line, "here's", 0.65);
      const tTwist = at(line, "twist", 1.53);
      const split = spring({
        frame: Math.max(0, Math.round((sceneTime - tHeres) * fps)),
        fps,
        config: { damping: 14, stiffness: 130 },
      });
      const twistPop = pop(fps, sceneTime, tTwist);
      const openOffset = 25 + clamp01(split) * 215;
      const pulse = 1 + 0.08 * Math.sin(globalTime * 10);

      return (
        <g>
          <BrushedChamberBg violetGlow={0.35 + 0.35 * clamp01(split)} />
          <ellipse cx={540} cy={610} rx={520} ry={480} fill="url(#e08RedHeatHalo)" opacity={0.18 + 0.16 * clamp01(split)} />

          {/* Glowing EUV photo-printing reveal behind shutters */}
          <g transform={`translate(540, 620) scale(${pulse}) translate(-540, -620)`}>
            <polygon points="540,340 325,840 755,840" fill="url(#e08EuvCone)" opacity={0.82} />
            <PlasmaFireball cx={540} cy={340} r={54} intensity={0.95} t={globalTime} />
            <SiliconWafer cx={540} cy={860} rx={235} ry={68} glow={0.68} />
          </g>

          {/* Horizontal machined door guide tracks */}
          <rect x={54} y={238} width={972} height={14} rx={4} fill="#1e293b" stroke="#475569" strokeWidth={2} />
          <rect x={54} y={988} width={972} height={14} rx={4} fill="#1e293b" stroke="#475569" strokeWidth={2} />

          {/* Heavy armored vacuum blast shutters retracting cleanly inside chamber bounds */}
          <g clipPath="url(#e08ShutterBounds)" filter="url(#e08DropShadow)">
            <g transform={`translate(${-openOffset}, 0)`}>
              <rect x={100} y={252} width={435} height={736} rx={18} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={4} />
              <rect x={125} y={282} width={385} height={676} rx={12} fill="#0f172a" stroke="#334155" strokeWidth={2} />
              <rect x={519} y={252} width={16} height={736} rx={4} fill="url(#e08BrushedAlu)" />
              {/* Left shutter holds rejected carving needle silhouette */}
              <CarvingNeedle tipX={415} tipY={685} angleDeg={-10} scale={0.66} crossed />
            </g>
            <g transform={`translate(${openOffset}, 0)`}>
              <rect x={545} y={252} width={435} height={736} rx={18} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={4} />
              <rect x={570} y={282} width={385} height={676} rx={12} fill="#0f172a" stroke="#334155" strokeWidth={2} />
              <rect x={545} y={252} width={16} height={736} rx={4} fill="url(#e08BrushedAlu)" />
              {[340, 480, 620, 760, 900].map((ry) => (
                <g key={ry} opacity={0.65}>
                  <line x1={585} y1={ry} x2={750} y2={ry} stroke="#334155" strokeWidth={3} />
                  <circle cx={602} cy={ry - 24} r={6} fill="#64748b" />
                </g>
              ))}
            </g>
          </g>

          <HudPill
            cx={540}
            cy={185}
            label={sceneTime >= tTwist ? "NOT CARVED · PHOTO-PRINTED" : "WAIT... THE TWIST"}
            accent={PALETTE.gold}
            pinTo={{ x: 540, y: 270 }}
            scale={0.95 + 0.06 * clamp01(twistPop)}
          />
        </g>
      );
    }

    // 10: You aren't carving the chip; you are photo-printing circuits onto it with liquid-metal plasma.
    case 10: {
      const tPhoto = at(line, "photo-printing", 2.29);
      const tCircuits = at(line, "circuits", 3.36);
      const printProg = ramp(sceneTime, tPhoto, 0.5);
      const circuitGlow = 0.25 + 0.75 * ramp(sceneTime, tCircuits, 0.45);
      const beamAlpha = 0.45 + 0.55 * printProg;

      return (
        <g>
          <GreenPcbBg dim={0.3} />

          {/* Top: Liquid-metal plasma light source inside Bragg collector */}
          <BraggMirror cx={540} cy={195} angleDeg={180} w={270} />
          <PlasmaFireball cx={540} cy={275} r={44} intensity={0.95} t={globalTime} />

          {/* Upper EUV projection cone into circuit reticle photomask */}
          <polygon points="540,295 310,490 770,490" fill="url(#e08EuvCone)" opacity={beamAlpha * 0.7} />

          {/* Precision Quartz-Chrome Photomask Reticle Stencil at y=490 */}
          <g filter="url(#e08DropShadow)">
            <rect x={240} y={482} width={600} height={46} rx={10} fill="url(#e08DarkTitanium)" stroke={PALETTE.cyan} strokeWidth={3} />
            {/* Slotted glowing stencil apertures */}
            {[310, 385, 460, 540, 620, 695, 765].map((sx) => (
              <rect key={sx} x={sx - 12} y={488} width={24} height={34} rx={4} fill={PALETTE.euv} opacity={0.9} />
            ))}
          </g>

          {/* Lower Focused EUV Projection Cone projecting patterned circuit lines onto silicon wafer */}
          <polygon points="315,528 765,528 690,895 390,895" fill="url(#e08EuvCone)" opacity={beamAlpha * 0.82} />
          {[390, 450, 510, 570, 630, 690].map((lx, idx) => (
            <line
              key={idx}
              x1={350 + idx * 74}
              y1={528}
              x2={lx}
              y2={895}
              stroke="#f0abfc"
              strokeWidth={3}
              opacity={0.45 + 0.45 * printProg}
            />
          ))}

          {/* Silicon Wafer on Brushed Steel Chuck at bottom */}
          <ellipse cx={540} cy={965} rx={360} ry={105} fill="url(#e08DarkTitanium)" stroke="#64748b" strokeWidth={4} filter="url(#e08DropShadow)" />
          <SiliconWafer cx={540} cy={900} rx={390} ry={115} glow={circuitGlow * 0.8} />

          {/* Brightly glowing printed gold/cyan micro-circuits lighting up on wafer */}
          <g opacity={circuitGlow}>
            {[-120, -60, 0, 60, 120].map((dx) => (
              <line key={dx} x1={540 + dx} y1={830} x2={540 + dx} y2={970} stroke={PALETTE.gold} strokeWidth={4} />
            ))}
            {[-36, 0, 36].map((dy) => (
              <line key={dy} x1={380} y1={900 + dy} x2={700} y2={900 + dy} stroke={PALETTE.cyan} strokeWidth={4} />
            ))}
          </g>

          <HudPill cx={875} cy={400} label="CIRCUIT PHOTOMASK" accent={PALETTE.cyan} pinTo={{ x: 790, y: 492 }} />
          <HudPill cx={240} cy={765} label="PLASMA PHOTO-PRINT" accent={PALETTE.gold} pinTo={{ x: 435, y: 840 }} />
        </g>
      );
    }

    // 11: Every flash stamps wires thinner than a virus across the silicon.
    case 11: {
      const tFlash = at(line, "flash", 0.45);
      const tWires = at(line, "wires", 1.43);
      const tVirus = at(line, "virus", 3.03);
      const flashPulse = ((Math.max(0, sceneTime - tFlash) * 1.35) % 1);
      const stampProgress = ramp(sceneTime, tWires, 0.9);
      const virusPop = pop(fps, sceneTime, tVirus);

      return (
        <g>
          <GreenPcbBg dim={0.35} />

          {/* Extreme macro dark silicon wafer deck across bottom */}
          <g filter="url(#e08DropShadow)">
            <rect x={45} y={615} width={990} height={430} rx={36} fill="url(#e08SiliconWafer)" stroke="#64748b" strokeWidth={4} />
            {/* Stamped nanoscale copper/gold circuit wire rows */}
            {Array.from({ length: 7 }).map((_, row) => {
              const wy = 678 + row * 50;
              const locked = stampProgress > row / 7;
              return (
                <g key={row} opacity={locked ? 0.95 : 0.2}>
                  <path
                    d={`M 95 ${wy} L 320 ${wy} L 365 ${wy + 16} L 690 ${wy + 16} L 735 ${wy} L 985 ${wy}`}
                    fill="none"
                    stroke={row % 2 === 0 ? PALETTE.cyan : PALETTE.gold}
                    strokeWidth={row === 3 ? 8 : 5}
                    strokeLinecap="round"
                  />
                  <circle cx={95} cy={wy} r={6} fill={PALETTE.gold} />
                  <circle cx={985} cy={wy} r={6} fill={PALETTE.gold} />
                </g>
              );
            })}
          </g>

          {/* EUV Stamping Flash Cone from upper left landing on lit exposure stamp field */}
          <polygon points="275,160 110,660 450,660" fill="url(#e08EuvCone)" opacity={0.28 + 0.55 * (1 - flashPulse)} />
          <rect
            x={108}
            y={648}
            width={344}
            height={22}
            rx={6}
            fill="none"
            stroke={PALETTE.cyan}
            strokeWidth={3}
            opacity={0.45 + 0.5 * (1 - flashPulse)}
          />
          <PlasmaFireball cx={275} cy={175} r={40} intensity={0.9} t={globalTime} />

          {/* Macro Scale Comparison Loupe on upper-right: 100nm Virus vs 3nm Wire */}
          <g transform={`translate(795, 410) scale(${0.92 + 0.08 * clamp01(virusPop)})`} filter="url(#e08DropShadow)">
            <circle cx={0} cy={0} r={175} fill="#091124" stroke={PALETTE.euv} strokeWidth={8} />
            {/* 3D Virus Particle (~100 nm) */}
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i * Math.PI) / 6 + globalTime * 0.4;
              return (
                <g key={i}>
                  <line x1={Math.cos(a) * 60} y1={Math.sin(a) * 60 - 18} x2={Math.cos(a) * 90} y2={Math.sin(a) * 90 - 18} stroke="#fb7185" strokeWidth={6} strokeLinecap="round" />
                  <circle cx={Math.cos(a) * 92} cy={Math.sin(a) * 92 - 18} r={8} fill="#fda4af" />
                </g>
              );
            })}
            <circle cx={0} cy={-18} r={62} fill="url(#e08VirusGrad)" stroke="#fb7185" strokeWidth={3} />
            <text x={0} y={-9} textAnchor="middle" fill="#fff1f2" fontSize={24} fontWeight={900} fontFamily={SVG_FONT}>
              ~100 nm
            </text>
            {/* Tiny 3 nm wire line directly below virus inside loupe */}
            <line x1={-100} y1={102} x2={100} y2={102} stroke={PALETTE.cyan} strokeWidth={4} filter="url(#e08SoftGlow)" />
            <text x={0} y={134} textAnchor="middle" fill={PALETTE.cyan} fontSize={22} fontWeight={900} fontFamily={SVG_FONT}>
              WIRE: 3 nm
            </text>
          </g>

          <HudPill cx={475} cy={295} label="VIRUS: 100 nm" accent={PALETTE.crimson} pinTo={{ x: 625, y: 365 }} />
          <HudPill cx={280} cy={1115} label="WIRE: 3 nm (33x THINNER)" accent={PALETTE.cyan} pinTo={{ x: 350, y: 985 }} />
        </g>
      );
    }

    // 12: Billions of switches lock into place.
    case 12: {
      const tSwitches = at(line, "switches", 0.99);
      const tLock = at(line, "lock", 1.79);
      const countVal = Math.round(interpolate(clamp01(sceneTime / 1.8), [0, 1], [12, 100]));

      return (
        <g>
          <GreenPcbBg dim={0.25} />

          {/* Macro 3D silicon fin floor */}
          <rect x={75} y={320} width={930} height={680} rx={36} fill="#081326" stroke="#334155" strokeWidth={4} filter="url(#e08DropShadow)" />

          {/* 3x3 array of FinFET / GAA transistor gate switches locking cleanly into place */}
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => {
              const idx = row * 3 + col;
              const trigger = tLock - 0.35 + idx * 0.11;
              const lockAnim = spring({
                frame: Math.max(0, Math.round((sceneTime - trigger) * fps)),
                fps,
                config: { damping: 12, stiffness: 200 },
              });
              const clampedLock = clamp01(lockAnim);
              const dropOffset = interpolate(clampedLock, [0, 1], [-58, 0]);
              const isLocked = clampedLock > 0.72;
              const gx = 245 + col * 295;
              const gy = 480 + row * 195;

              return (
                <g key={idx}>
                  {/* Silicon fin base channel */}
                  <rect x={gx - 95} y={gy - 12} width={190} height={24} rx={8} fill={isLocked ? PALETTE.cyan : "#1e3a5f"} opacity={0.85} />
                  {/* Left & right copper source/drain pillars */}
                  <rect x={gx - 95} y={gy - 42} width={34} height={84} rx={8} fill="url(#e08CopperV)" stroke="#431407" strokeWidth={2} />
                  <rect x={gx + 61} y={gy - 42} width={34} height={84} rx={8} fill="url(#e08CopperV)" stroke="#431407" strokeWidth={2} />
                  {/* Moving metallic gate bridge snapping down into socket */}
                  <g transform={`translate(0, ${dropOffset})`}>
                    <rect
                      x={gx - 38}
                      y={gy - 58}
                      width={76}
                      height={116}
                      rx={14}
                      fill="url(#e08BrushedAlu)"
                      stroke={isLocked ? PALETTE.emerald : PALETTE.gold}
                      strokeWidth={3.5}
                    />
                    <circle cx={gx} cy={gy} r={11} fill={isLocked ? PALETTE.emerald : PALETTE.amber} />
                  </g>
                </g>
              );
            })
          )}

          <HudPill
            cx={315}
            cy={215}
            label={`${countVal}B+ SWITCHES`}
            accent={PALETTE.gold}
            pinTo={{ x: 315, y: 325 }}
            scale={0.95 + 0.05 * clamp01(pop(fps, sceneTime, tSwitches))}
          />
          <HudPill
            cx={760}
            cy={1075}
            label={sceneTime >= tLock ? "LOCKED IN PLACE" : "ALIGNING GATES"}
            accent={PALETTE.emerald}
            pinTo={{ x: 760, y: 940 }}
          />
        </g>
      );
    }

    // 13: Your [A I|AI] isn't carved by a needle.
    case 13: {
      const tCarved = at(line, "carved", 1.1);
      const tNeedle = at(line, "needle", 2.19);
      const reject = spring({
        frame: Math.max(0, Math.round((sceneTime - tCarved) * fps)),
        fps,
        config: { damping: 13, stiffness: 180 },
      });
      const pullBackY = interpolate(clamp01(reject), [0, 1], [0, -70]);
      const crossed = sceneTime >= tCarved;

      return (
        <g>
          <WoodDeskBg dim={0.22} />

          {/* Flagship AI GPU package untouched and radiant on wooden bench */}
          <AiGpuChip cx={540} cy={800} w={570} h={420} litIntensity={0.92} t={globalTime} />

          {/* Protective cyan barrier arc over AI silicon die */}
          <path
            d="M 285 575 Q 540 500 795 575"
            fill="none"
            stroke={PALETTE.cyan}
            strokeWidth={6}
            strokeDasharray="14 10"
            opacity={0.75}
          />

          {/* Rejected steel needle pulled back & crossed out */}
          <CarvingNeedle tipX={540} tipY={500 + pullBackY} angleDeg={0} scale={1.08} crossed={crossed} />

          <HudPill
            cx={245}
            cy={275}
            label={sceneTime >= tNeedle || crossed ? "NO NEEDLE CARVING" : "NO BLADES"}
            accent={PALETTE.crimson}
            pinTo={{ x: 515, y: 390 + pullBackY }}
          />
          <HudPill
            cx={815}
            cy={1070}
            label="AI PROCESSOR DIE"
            accent={PALETTE.emerald}
            pinTo={{ x: 720, y: 940 }}
          />
        </g>
      );
    }

    // 14: It's printed by exploding tin.
    default: {
      const tPrinted = at(line, "printed", 0.33);
      const tExploding = at(line, "exploding", 1.34);
      const burst = spring({
        frame: Math.max(0, Math.round((sceneTime - tExploding) * fps)),
        fps,
        config: { damping: 11, stiffness: 190 },
      });
      const b = clamp01(burst);
      const beadDrop = ramp(sceneTime, 0.05, Math.max(0.4, tExploding - 0.1));
      const tinY = interpolate(beadDrop, [0, 1], [145, 285]);
      const coneAlpha = 0.55 + 0.45 * b;

      return (
        <g>
          <BrushedChamberBg violetGlow={0.42 + 0.18 * b} />

          {/* Dual lasers converging at top plasma explosion (x=540, y=285) */}
          <LaserCannon cx={172} cy={285} angleDeg={0} scale={0.92} active />
          <LaserCannon cx={908} cy={285} angleDeg={180} scale={0.92} active />
          <LaserBeam x1={272} y1={285} x2={540} y2={285} color={PALETTE.laserRed} width={14} opacity={0.9} />
          <LaserBeam x1={808} y1={285} x2={540} y2={285} color={PALETTE.cyan} width={16} opacity={0.95} />

          {/* Falling molten tin bead dropping into laser crossfire and vaporizing */}
          {b < 0.45 ? (
            <g opacity={clamp01(1 - b * 2.2)}>
              <LiquidTinBead cx={540} cy={tinY} r={18} glow={0.55} />
            </g>
          ) : null}
          <circle cx={540} cy={285} r={68 + b * 125} fill="none" stroke={PALETTE.euv} strokeWidth={7} opacity={clamp01(1 - b * 0.65)} />
          <PlasmaFireball cx={540} cy={285} r={48 + b * 44} intensity={1} t={globalTime} />

          {/* Upper EUV cone illuminating all photomask slots -> Lower cone focusing onto central AI silicon die */}
          <polygon points="540,305 365,495 715,495" fill="url(#e08EuvCone)" opacity={coneAlpha * 0.72} />
          {/* Mid-air photomask frame */}
          <rect x={355} y={495} width={370} height={36} rx={8} fill="url(#e08DarkTitanium)" stroke={PALETTE.cyan} strokeWidth={3} />
          {[400, 456, 512, 568, 624, 680].map((mx) => (
            <rect key={mx} x={mx - 10} y={502} width={20} height={22} rx={3} fill={PALETTE.euv} />
          ))}

          {/* Flagship AI Processor Chip igniting below */}
          <AiGpuChip cx={540} cy={865} w={550} h={375} litIntensity={0.6 + 0.4 * Math.max(b, ramp(sceneTime, tPrinted, 0.4))} t={globalTime} />

          {/* Lower focused EUV projection cone landing cleanly onto the central AI silicon die */}
          <polygon points="375,531 705,531 665,772 415,772" fill="url(#e08EuvCone)" opacity={coneAlpha * 0.85} />
          {[420, 468, 516, 564, 612, 660].map((lx, idx) => (
            <line
              key={idx}
              x1={400 + idx * 56}
              y1={531}
              x2={lx}
              y2={772}
              stroke="#f0abfc"
              strokeWidth={2.5}
              opacity={0.4 + 0.45 * coneAlpha}
            />
          ))}
          <rect x={415} y={765} width={250} height={14} rx={5} fill={PALETTE.cyan} opacity={0.45 + 0.4 * coneAlpha} filter="url(#e08SoftGlow)" />

          <HudPill
            cx={229}
            cy={415}
            label="TIN PLASMA · 13.5 nm"
            accent={PALETTE.gold}
            pinTo={{ x: 480, y: 312 }}
            scale={0.95 + 0.06 * b}
          />
          <HudPill
            cx={815}
            cy={1120}
            label="AI CHIP PRINTED"
            accent={PALETTE.emerald}
            pinTo={{ x: 750, y: 1005 }}
          />
        </g>
      );
    }
  }
}

export const EpisodeE08: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
  id: "e08",
  component: EpisodeE08,
  flags: { neon: true },
};

export default def;
