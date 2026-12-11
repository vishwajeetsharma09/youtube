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
  orange: "#f97316",
  copper: "#d97742",
  copperLight: "#f6ad7b",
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
function pop(fps: number, sceneTime: number, triggerSec: number, damping = 13, stiffness = 195): number {
  if (sceneTime < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((sceneTime - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/** Shared gradients & lightweight filters for tactile macro hardware. */
const MacroDefs: React.FC = () => (
  <defs>
    {/* Warm Oak Wooden Desk */}
    <linearGradient id="e09WoodBase" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#5b3922" />
      <stop offset="50%" stopColor="#412514" />
      <stop offset="100%" stopColor="#241309" />
    </linearGradient>
    <radialGradient id="e09DeskSpot" cx="0.5" cy="0.34" r="0.64">
      <stop offset="0%" stopColor="#ffcf96" stopOpacity={0.22} />
      <stop offset="55%" stopColor="#c97f43" stopOpacity={0.07} />
      <stop offset="100%" stopColor="#090503" stopOpacity={0.62} />
    </radialGradient>

    {/* Warm Plaster Wall */}
    <linearGradient id="e09WallPlaster" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stopColor="#2b2623" />
      <stop offset="65%" stopColor="#1e1b18" />
      <stop offset="100%" stopColor="#12100e" />
    </linearGradient>
    <radialGradient id="e09WallLamp" cx="0.48" cy="0.35" r="0.65">
      <stop offset="0%" stopColor="#fde68a" stopOpacity={0.14} />
      <stop offset="100%" stopColor="#090807" stopOpacity={0.55} />
    </radialGradient>

    {/* Matte Green PCB */}
    <linearGradient id="e09PcbGreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0e4831" />
      <stop offset="55%" stopColor="#083020" />
      <stop offset="100%" stopColor="#041911" />
    </linearGradient>
    <linearGradient id="e09PcbGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#b88628" />
      <stop offset="50%" stopColor="#facc15" />
      <stop offset="100%" stopColor="#a16207" />
    </linearGradient>

    {/* Brushed Dark Lab Gunmetal */}
    <linearGradient id="e09LabMetal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="48%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#050811" />
    </linearGradient>

    {/* Brushed Aluminum & Chrome */}
    <linearGradient id="e09BrushedAlu" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#cbd5e1" />
      <stop offset="24%" stopColor="#f8fafc" />
      <stop offset="55%" stopColor="#94a3b8" />
      <stop offset="86%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e09BrushedAluH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="22%" stopColor="#cbd5e1" />
      <stop offset="48%" stopColor="#f8fafc" />
      <stop offset="76%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>

    {/* Anodized Obsidian USB Shell & Laptop Unibody */}
    <linearGradient id="e09ObsidianShell" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="32%" stopColor="#1e293b" />
      <stop offset="72%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e09LaptopDeck" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="30%" stopColor="#cbd5e1" />
      <stop offset="75%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>

    {/* Copper Conductor & Coils */}
    <linearGradient id="e09CopperV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="24%" stopColor="#f6ad7b" />
      <stop offset="52%" stopColor="#d97742" />
      <stop offset="82%" stopColor="#9a3412" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="e09CopperH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="30%" stopColor="#f6ad7b" />
      <stop offset="56%" stopColor="#d97742" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>

    {/* Capacitor Body & Voltage Charge Fill */}
    <linearGradient id="e09CapCylinder" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="26%" stopColor="#334155" />
      <stop offset="52%" stopColor="#1e293b" />
      <stop offset="84%" stopColor="#0b1120" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e09CapCharge" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#f59e0b" />
      <stop offset="55%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#f43f5e" />
    </linearGradient>
    <linearGradient id="e09CeramicCap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fde68a" />
      <stop offset="45%" stopColor="#d97706" />
      <stop offset="100%" stopColor="#78350f" />
    </linearGradient>

    {/* Silicon Die & Laptop OLED Screen */}
    <linearGradient id="e09SiliconDie" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#1e3a5f" />
      <stop offset="45%" stopColor="#0f172a" />
      <stop offset="80%" stopColor="#0e7490" />
      <stop offset="100%" stopColor="#09111f" />
    </linearGradient>
    <linearGradient id="e09OledDesktop" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stopColor="#0f3d5e" />
      <stop offset="50%" stopColor="#112442" />
      <stop offset="100%" stopColor="#091326" />
    </linearGradient>
    <linearGradient id="e09GlassStreak" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.3} />
      <stop offset="45%" stopColor="#ffffff" stopOpacity={0.04} />
      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
    </linearGradient>

    {/* HDD / NVMe Storage */}
    <radialGradient id="e09PlatterChrome" cx="0.42" cy="0.36" r="0.65">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="32%" stopColor="#cbd5e1" />
      <stop offset="68%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </radialGradient>

    {/* Glow Radial Halos */}
    <radialGradient id="e09CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="48%" stopColor="#06b6d4" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e09GoldHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.92} />
      <stop offset="48%" stopColor="#f59e0b" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e09RedHeatHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.92} />
      <stop offset="48%" stopColor="#ef4444" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e09EmeraldHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#4ade80" stopOpacity={0.85} />
      <stop offset="48%" stopColor="#10b981" stopOpacity={0.3} />
      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
    </radialGradient>

    {/* Soft Vignette behind caption band y=1180..1540 */}
    <linearGradient id="e09CaptionCalmBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050810" stopOpacity={0} />
      <stop offset="28%" stopColor="#050810" stopOpacity={0.62} />
      <stop offset="72%" stopColor="#050810" stopOpacity={0.62} />
      <stop offset="100%" stopColor="#050810" stopOpacity={0.22} />
    </linearGradient>

    <filter id="e09DropShadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#000000" floodOpacity="0.62" />
    </filter>
    <filter id="e09SoftGlow" x="-30%" y="-30%" width="160%" height="160%">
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
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e09WoodBase)" />
    {[340, 720, 1140, 1560].map((py) => (
      <g key={py}>
        <line x1={0} y1={py} x2={1080} y2={py} stroke="#1b0d06" strokeWidth={4} opacity={0.7} />
        <line x1={0} y1={py + 3} x2={1080} y2={py + 3} stroke="#8c5a37" strokeWidth={2} opacity={0.22} />
      </g>
    ))}
    {[110, 230, 450, 580, 840, 990, 1270, 1420, 1680, 1810].map((gy, idx) => (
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
    <ellipse cx={210} cy={950} rx={72} ry={20} fill="#211007" opacity={0.32} />
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e09DeskSpot)" />
    {dim > 0 ? <rect x={0} y={0} width={1080} height={1920} fill="#04070e" opacity={dim} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e09CaptionCalmBand)" />
  </g>
);

/** Full-bleed matte green circuit board (PCB) with gold copper traces, vias, & SMD chips. */
const GreenPcbBg: React.FC<{ dim?: number }> = ({ dim = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e09PcbGreen)" />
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
      <path key={idx} d={d} fill="none" stroke="url(#e09PcbGold)" strokeWidth={6} strokeLinecap="round" opacity={0.42} />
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
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e09CaptionCalmBand)" />
  </g>
);

/** Full-bleed dark brushed gunmetal lab bench with copper trim. */
const BrushedLabBg: React.FC<{ redGlow?: number }> = ({ redGlow = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e09LabMetal)" />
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
    <rect x={0} y={0} width={1080} height={24} fill="url(#e09CopperV)" opacity={0.5} />
    <rect x={0} y={1896} width={1080} height={24} fill="url(#e09CopperV)" opacity={0.5} />
    {redGlow > 0 ? <ellipse cx={540} cy={580} rx={450} ry={390} fill="url(#e09RedHeatHalo)" opacity={redGlow} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e09CaptionCalmBand)" />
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
  const w = Math.max(168, Math.round(label.length * 17.5 + 50));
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
        filter="url(#e09DropShadow)"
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

/** Tactile 3D USB-A flash drive pointing downward (or rotated). Origin (0, 0) is center of drive body. */
const UsbFlashDrive: React.FC<{
  cx: number;
  cy: number;
  angleDeg?: number;
  scale?: number;
  ledColor?: string;
  dangerGlow?: number;
  safeGlow?: number;
  capOpen?: boolean;
}> = ({
  cx,
  cy,
  angleDeg = 0,
  scale = 1,
  ledColor = "#334155",
  dangerGlow = 0,
  safeGlow = 0,
  capOpen = false,
}) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg}) scale(${scale})`} filter="url(#e09DropShadow)">
    {dangerGlow > 0.05 ? <ellipse cx={0} cy={15} rx={120} ry={215} fill="url(#e09RedHeatHalo)" opacity={dangerGlow} /> : null}
    {safeGlow > 0.05 ? <ellipse cx={0} cy={15} rx={120} ry={215} fill="url(#e09EmeraldHalo)" opacity={safeGlow} /> : null}

    {/* Brushed steel USB-A connector plug extending downward */}
    <rect x={-54} y={96} width={108} height={94} rx={8} fill="url(#e09BrushedAluH)" stroke="#475569" strokeWidth={3} />
    {/* Two authentic rectangular USB-A lock holes */}
    <rect x={-34} y={136} width={20} height={14} rx={3} fill="#0f172a" />
    <rect x={14} y={136} width={20} height={14} rx={3} fill="#0f172a" />
    {/* Visible recessed inner gold pins */}
    {[-30, -10, 10, 30].map((px, i) => (
      <rect key={i} x={px - 4} y={162} width={8} height={24} rx={2} fill="url(#e09PcbGold)" opacity={0.9} />
    ))}

    {/* Brushed titanium chamfered collar */}
    <rect x={-72} y={76} width={144} height={26} rx={6} fill="url(#e09BrushedAlu)" stroke="#334155" strokeWidth={2.5} />

    {/* Main anodized obsidian flash drive casing */}
    <rect
      x={-84}
      y={-158}
      width={168}
      height={240}
      rx={24}
      fill="url(#e09ObsidianShell)"
      stroke={dangerGlow > 0.35 ? PALETTE.crimson : safeGlow > 0.35 ? PALETTE.emerald : "#64748b"}
      strokeWidth={3.5}
    />
    {/* Machined grip grooves & brushed ridge */}
    {[-86, -64, -42].map((gy) => (
      <line key={gy} x1={-56} y1={gy} x2={56} y2={gy} stroke="#475569" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
    ))}
    {/* Subtle vertical specular edge */}
    <rect x={-70} y={-144} width={16} height={210} rx={8} fill="#ffffff" opacity={0.08} />
    {/* Tiny lanyard loop at top */}
    <rect x={-26} y={-182} width={52} height={28} rx={12} fill="none" stroke="url(#e09BrushedAluH)" strokeWidth={8} />
    {/* Status LED */}
    <circle cx={0} cy={22} r={10} fill={ledColor} stroke="#0f172a" strokeWidth={2.5} />
    {ledColor !== "#334155" ? <circle cx={0} cy={22} r={22} fill={ledColor} opacity={0.32} /> : null}

    {capOpen ? <rect x={-80} y={-152} width={160} height={228} rx={20} fill="none" stroke={PALETTE.cyan} strokeWidth={2} strokeDasharray="8 8" opacity={0.45} /> : null}
  </g>
);

/** Glowing cylindrical capacitor with metallic vent cap and dynamic charge fill level. */
const CapacitorUnit: React.FC<{
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  charge?: number; // 0..1
  hot?: boolean;
}> = ({ cx, cy, w = 84, h = 230, charge = 0.7, hot = false }) => {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const fillH = Math.max(8, (h - 56) * clamp01(charge));
  return (
    <g filter="url(#e09DropShadow)">
      {hot || charge > 0.7 ? (
        <ellipse cx={cx} cy={cy} rx={w * 0.9} ry={h * 0.72} fill="url(#e09RedHeatHalo)" opacity={0.28 + 0.45 * charge} />
      ) : null}
      {/* Bottom solder leads */}
      <rect x={cx - w * 0.28} y={y + h - 4} width={10} height={30} rx={3} fill="url(#e09BrushedAluH)" />
      <rect x={cx + w * 0.28 - 10} y={y + h - 4} width={10} height={30} rx={3} fill="url(#e09BrushedAluH)" />
      {/* Dark metallic cylindrical sleeve */}
      <rect
        x={x}
        y={y + 18}
        width={w}
        height={h - 18}
        rx={14}
        fill="url(#e09CapCylinder)"
        stroke={hot ? PALETTE.crimson : "#64748b"}
        strokeWidth={3}
      />
      {/* Polarity stripe */}
      <rect x={x + w - 20} y={y + 22} width={12} height={h - 28} rx={4} fill="#cbd5e1" opacity={0.32} />
      {/* Cutaway glass charge meter window */}
      <rect x={cx - w * 0.24} y={y + 38} width={w * 0.48} height={h - 56} rx={8} fill="#020617" stroke="#334155" strokeWidth={2} />
      <rect
        x={cx - w * 0.24 + 3}
        y={y + 38 + (h - 56) - fillH + 3}
        width={w * 0.48 - 6}
        height={Math.max(4, fillH - 6)}
        rx={5}
        fill="url(#e09CapCharge)"
      />
      {/* Brushed aluminum safety vent cap on top */}
      <ellipse cx={cx} cy={y + 18} rx={w / 2} ry={13} fill="url(#e09BrushedAluH)" stroke="#475569" strokeWidth={2.5} />
      <line x1={cx - w * 0.28} y1={y + 18} x2={cx + w * 0.28} y2={y + 18} stroke="#334155" strokeWidth={2} />
      <line x1={cx} y1={y + 11} x2={cx} y2={y + 25} stroke="#334155" strokeWidth={2} />
    </g>
  );
};

/** Jagged glowing high-voltage lightning arc bolt between two points. */
const LightningArc: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  coreColor?: string;
  width?: number;
  seed?: number;
  opacity?: number;
}> = ({ x1, y1, x2, y2, color = PALETTE.gold, coreColor = "#ffffff", width = 10, seed = 0, opacity = 1 }) => {
  const segs = 6;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const pts: string[] = [`${x1},${y1}`];
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const j = Math.sin(seed * 19 + i * 2.9) * Math.min(38, len * 0.12);
    pts.push(`${(x1 + dx * u + nx * j).toFixed(1)},${(y1 + dy * u + ny * j).toFixed(1)}`);
  }
  pts.push(`${x2},${y2}`);
  const d = `M ${pts.join(" L ")}`;
  return (
    <g opacity={clamp01(opacity)}>
      <path d={d} fill="none" stroke={color} strokeWidth={width * 2.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.34} filter="url(#e09SoftGlow)" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={coreColor} strokeWidth={Math.max(2.5, width * 0.36)} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

/** Rising translucent smoke wisp above shorted/burning silicon or port. */
const SmokeWisp: React.FC<{ x: number; y: number; progress: number; opacity?: number; tint?: string }> = ({
  x,
  y,
  progress,
  opacity = 0.72,
  tint = "#fca5a5",
}) => {
  const p = progress % 1;
  const dy = -p * 115;
  const sway = Math.sin(p * 7) * 18;
  return (
    <g opacity={opacity * (1 - p * 0.85)} transform={`translate(${x + sway}, ${y + dy})`}>
      <path d="M 0 0 Q -22 -28 6 -58 T -8 -108" fill="none" stroke={tint} strokeWidth={7} strokeLinecap="round" opacity={0.62} />
      <circle cx={-8} cy={-108} r={12 + p * 18} fill={tint} opacity={0.32} />
    </g>
  );
};

/** Glowing moving energy droplet along a straight horizontal/vertical segment. */
const EnergyDot: React.FC<{ cx: number; cy: number; r?: number; color?: string }> = ({
  cx,
  cy,
  r = 10,
  color = PALETTE.cyan,
}) => (
  <g>
    <circle cx={cx} cy={cy} r={r * 2.1} fill={color} opacity={0.28} />
    <circle cx={cx} cy={cy} r={r} fill={color} />
    <circle cx={cx - r * 0.25} cy={cy - r * 0.25} r={r * 0.35} fill="#ffffff" opacity={0.85} />
  </g>
);

/** Tactile brushed-aluminum laptop chassis with glass OLED screen (alive, glitching, or snapped black). */
const LaptopMock: React.FC<{
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  screenState: "alive" | "folder" | "glitch" | "dead";
  glitchProg?: number;
  usbPortX?: "left" | "right" | "none";
  usbInserted?: boolean;
  children?: React.ReactNode;
}> = ({
  cx,
  cy,
  w = 680,
  h = 460,
  screenState,
  glitchProg = 0,
  usbPortX = "left",
  usbInserted = false,
  children,
}) => {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const bezel = 22;
  const sw = w - bezel * 2;
  const sh = h - bezel * 2;
  const isDead = screenState === "dead";

  return (
    <g filter="url(#e09DropShadow)">
      {/* Lid / Aluminum Display Housing */}
      <rect x={x} y={y} width={w} height={h} rx={26} fill="#0f172a" stroke="#64748b" strokeWidth={5} />
      {/* Camera dot */}
      <circle cx={cx} cy={y + 12} r={4} fill="#334155" />
      {/* OLED Glass Area */}
      <rect
        x={x + bezel}
        y={y + bezel}
        width={sw}
        height={sh}
        rx={14}
        fill={isDead ? "#03060c" : "url(#e09OledDesktop)"}
        stroke="#1e293b"
        strokeWidth={2}
      />

      {/* Screen Content */}
      {screenState === "alive" || screenState === "folder" ? (
        <g>
          {/* Minimalist macOS/OS dock & wallpaper glow */}
          <circle cx={cx + sw * 0.12} cy={cy - 20} r={sw * 0.32} fill="url(#e09CyanHalo)" opacity={0.28} />
          <rect x={x + bezel + 18} y={y + bezel + 14} width={sw - 36} height={24} rx={6} fill="rgba(255,255,255,0.08)" />
          <circle cx={x + bezel + 36} cy={y + bezel + 26} r={5} fill={PALETTE.crimson} />
          <circle cx={x + bezel + 54} cy={y + bezel + 26} r={5} fill={PALETTE.amber} />
          <circle cx={x + bezel + 72} cy={y + bezel + 26} r={5} fill={PALETTE.emerald} />
          <rect x={cx - 120} y={y + h - bezel - 38} width={240} height={24} rx={10} fill="rgba(255,255,255,0.12)" />
        </g>
      ) : null}

      {screenState === "glitch" ? (
        <g>
          <rect x={x + bezel} y={y + bezel} width={sw} height={sh} rx={14} fill="#091326" />
          <rect x={x + bezel + 10} y={cy - 40 + glitchProg * 30} width={sw - 20} height={22} fill={PALETTE.cyan} opacity={0.8} />
          <rect x={x + bezel + 40} y={cy + 20 - glitchProg * 45} width={sw - 120} height={14} fill={PALETTE.crimson} opacity={0.9} />
          <line x1={x + bezel} y1={cy} x2={x + bezel + sw} y2={cy} stroke="#ffffff" strokeWidth={8} opacity={0.95} />
        </g>
      ) : null}

      {children}

      {/* Specular diagonal glass streak */}
      <polygon
        points={`${x + bezel + 12},${y + bezel + 12} ${x + bezel + sw * 0.58},${y + bezel + 12} ${x + bezel + 12},${y + bezel + sh * 0.65}`}
        fill="url(#e09GlassStreak)"
      />

      {/* Brushed Aluminum Base Deck + USB Port Edge */}
      <polygon
        points={`${x - 28},${y + h} ${x + w + 28},${y + h} ${x + w + 64},${y + h + 66} ${x - 64},${y + h + 66}`}
        fill="url(#e09LaptopDeck)"
        stroke="#475569"
        strokeWidth={3}
      />
      {/* Front thumb notch & keyboard shadow line */}
      <rect x={cx - 72} y={y + h + 18} width={144} height={14} rx={7} fill="#64748b" opacity={0.65} />
      <rect x={x - 64} y={y + h + 64} width={w + 128} height={14} rx={7} fill="#334155" />

      {/* Recessed USB-A Side Port Slot */}
      {usbPortX !== "none" ? (
        <g>
          <rect
            x={usbPortX === "left" ? x - 48 : x + w + 22}
            y={y + h + 26}
            width={26}
            height={22}
            rx={4}
            fill="#020617"
            stroke={usbInserted ? PALETTE.crimson : "#64748b"}
            strokeWidth={2}
          />
        </g>
      ) : null}
    </g>
  );
};

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number, globalTime: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: Both of these [U S B|USB] drives look identical, yet nobody ever pulls this one out of a working laptop — why?
    case 0: {
      const tIdentical = at(line, "identical", 2.349);
      const tNobody = at(line, "nobody", 3.524);
      const tWorking = at(line, "working", 6.363);
      const tWhy = at(line, "why", 7.831);
      const isIdentical = sceneTime >= tIdentical - 0.35;
      const reveal = ramp(sceneTime, tNobody - 0.1, 0.55);
      const hover = Math.sin(globalTime * 2.8) * 6;
      const glintShift = Math.sin(globalTime * 1.9) * 18;
      const dangerPulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(globalTime * 9)) * reveal;

      return (
        <g>
          <WoodDeskBg />
          {/* Sleek brushed-aluminum laptop resting below both identical drives */}
          <LaptopMock cx={540} cy={865} w={610} h={390} screenState="alive" usbPortX="none">
            <text x={540} y={815} textAnchor="middle" fill={PALETTE.cyan} fontSize={30} fontWeight={900} fontFamily={SVG_FONT} opacity={0.85}>
              {sceneTime >= tWorking ? "WORKING LAPTOP" : isIdentical ? "IDENTICAL PAIR" : "USB PORT READY"}
            </text>
            <rect x={385} y={860} width={310} height={18} rx={9} fill="#1e293b" />
            <rect x={385} y={860} width={220} height={18} rx={9} fill={PALETTE.emerald} opacity={0.85} />
          </LaptopMock>

          {/* Left USB Drive: Safe Normal Flash Drive */}
          <UsbFlashDrive
            cx={315}
            cy={420 + hover}
            scale={1.06}
            ledColor={reveal > 0.4 ? PALETTE.emerald : PALETTE.cyan}
            safeGlow={reveal * 0.65}
          />

          {/* Right USB Drive: Identical-looking USB Killer */}
          <UsbFlashDrive
            cx={765}
            cy={420 - hover}
            scale={1.06}
            ledColor={reveal > 0.35 ? PALETTE.crimson : PALETTE.cyan}
            dangerGlow={dangerPulse}
          />

          {/* Subtle matching shell shimmer */}
          <rect x={265 + glintShift} y={310 + hover} width={16} height={140} rx={8} fill="#ffffff" opacity={0.1} />
          <rect x={715 + glintShift} y={310 - hover} width={16} height={140} rx={8} fill="#ffffff" opacity={0.1} />

          {/* Tiny mystery spark glint on right drive once "nobody" hits */}
          {reveal > 0.25 ? (
            <g opacity={reveal}>
              <LightningArc x1={715} y1={618} x2={815} y2={618} color={PALETTE.crimson} width={6} seed={Math.floor(globalTime * 12)} />
            </g>
          ) : null}

          <HudPill
            cx={315}
            cy={182}
            label={reveal > 0.45 ? "NORMAL DRIVE" : isIdentical ? "IDENTICAL SHELL" : "USB DRIVE A"}
            accent={reveal > 0.45 ? PALETTE.emerald : PALETTE.cyan}
            pinTo={{ x: 315, y: 235 }}
          />
          <HudPill
            cx={765}
            cy={182}
            label={sceneTime >= tWhy - 0.5 ? "LETHAL CLONE?" : reveal > 0.45 ? "THIS ONE?" : isIdentical ? "IDENTICAL SHELL" : "USB DRIVE B"}
            accent={reveal > 0.45 ? PALETTE.crimson : PALETTE.cyan}
            pinTo={{ x: 765, y: 235 }}
          />
        </g>
      );
    }

    // 1: You plug it in, expecting a normal folder of files to pop up.
    case 1: {
      const tPlug = at(line, "plug", 0.311);
      const tNormal = at(line, "normal", 2.28);
      const tFolder = at(line, "folder", 2.902);
      const tFiles = at(line, "files", 3.731);
      const tPop = at(line, "pop", 4.457);

      const plugRamp = ramp(sceneTime, Math.max(0.05, tPlug - 0.12), 0.78);
      const plugEase = 1 - Math.pow(1 - plugRamp, 3);
      const driveX = interpolate(plugEase, [0, 1], [154, 224]);
      const inserted = plugEase > 0.92;
      const folderPop = pop(fps, sceneTime, tNormal - 0.25, 11, 185);
      const filesReveal = clamp01(pop(fps, sceneTime, tFiles - 0.35, 12, 195));
      const folderBounce = pop(fps, sceneTime, tPop - 0.2, 10, 220);
      const fScale = 0.76 + 0.2 * clamp01(folderPop) + 0.06 * clamp01(folderBounce);

      return (
        <g>
          <WoodDeskBg />
          {/* Horizontal USB Flash Drive sliding into left USB port at y=847 (behind port bezel) */}
          <UsbFlashDrive
            cx={driveX}
            cy={847}
            angleDeg={-90}
            scale={0.74}
            ledColor={inserted ? PALETTE.emerald : "#475569"}
            safeGlow={inserted ? 0.38 : 0}
          />

          {/* Brushed aluminum laptop angled slightly right */}
          <LaptopMock cx={645} cy={595} w={620} h={430} screenState="folder" usbPortX="left" usbInserted={inserted}>
            {/* Translucent expected File Explorer window inside OLED glass */}
            <g
              transform={`translate(645, 585) scale(${fScale}) translate(-645, -585)`}
              opacity={0.38 + 0.62 * clamp01(folderPop)}
            >
              <rect x={435} y={460} width={420} height={250} rx={18} fill="rgba(15, 23, 42, 0.9)" stroke={PALETTE.sky} strokeWidth={3} />
              {/* Folder graphic */}
              <path d="M 472 518 L 522 518 L 538 536 L 605 536 L 605 636 L 472 636 Z" fill="#38bdf8" stroke="#bae6fd" strokeWidth={2.5} />
              {/* Placeholder skeleton bars before files pop in */}
              <g opacity={1 - filesReveal}>
                <rect x={632} y={544} width={175} height={14} rx={5} fill="#cbd5e1" opacity={0.7} />
                <rect x={632} y={574} width={140} height={12} rx={5} fill="#94a3b8" opacity={0.55} />
                <rect x={632} y={604} width={160} height={12} rx={5} fill="#94a3b8" opacity={0.55} />
              </g>
              {/* Crisp file cards popping out once "files to pop up" hits */}
              {[
                { y: 492, color: PALETTE.cyan, w: 132, delay: 0 },
                { y: 554, color: PALETTE.emerald, w: 112, delay: 0.14 },
                { y: 616, color: PALETTE.gold, w: 124, delay: 0.28 },
              ].map((card, i) => {
                const cPop = clamp01(pop(fps, sceneTime, tFiles - 0.3 + card.delay, 10, 210));
                const shiftY = (1 - cPop) * 18;
                return (
                  <g key={i} opacity={cPop} transform={`translate(0, ${shiftY})`}>
                    <rect
                      x={630}
                      y={card.y}
                      width={198}
                      height={48}
                      rx={10}
                      fill="rgba(30, 41, 59, 0.95)"
                      stroke={card.color}
                      strokeWidth={2}
                    />
                    <rect x={644} y={card.y + 11} width={26} height={26} rx={6} fill={card.color} opacity={0.85} />
                    <rect x={682} y={card.y + 18} width={card.w - 14} height={12} rx={5} fill="#e2e8f0" opacity={0.9} />
                  </g>
                );
              })}
            </g>
          </LaptopMock>

          <HudPill
            cx={225}
            cy={660}
            label={inserted ? "PLUGGED IN" : "INSERTING USB"}
            accent={PALETTE.emerald}
            pinTo={{ x: driveX, y: 785 }}
          />
          <HudPill
            cx={645}
            cy={255}
            label={filesReveal > 0.5 ? "FILES POPPING UP" : sceneTime >= tFolder - 0.2 ? "EXPECTED: FILES" : "OPENING DRIVE"}
            accent={PALETTE.sky}
            pinTo={{ x: 645, y: 455 }}
            scale={0.94 + 0.06 * clamp01(folderPop)}
          />
        </g>
      );
    }

    // 2: Inside the plastic shell, there is no memory chip at all.
    case 2: {
      const tShell = at(line, "shell", 1.52);
      const tNo = at(line, "no", 2.66);
      const tMem = at(line, "memory", 2.85);

      const peel = spring({
        frame: Math.max(0, Math.round((sceneTime - 0.15) * fps)),
        fps,
        config: { damping: 14, stiffness: 120 },
      });
      const capLiftY = interpolate(clamp01(peel), [0, 1], [-18, -325]);
      const noChipPop = pop(fps, sceneTime, tNo, 12, 220);
      const crossed = sceneTime >= tNo;
      const padPulse = 0.45 + 0.35 * Math.sin(globalTime * 5);

      return (
        <g>
          <BrushedLabBg />

          {/* Exposed Internal Macro USB Stick PCB (horizontal, shifted down so lifted shell has clear air gap) */}
          <g filter="url(#e09DropShadow)">
            {/* Silver USB-A Connector on Left */}
            <rect x={95} y={640} width={160} height={190} rx={12} fill="url(#e09BrushedAlu)" stroke="#475569" strokeWidth={4} />
            {[673, 713, 753, 793].map((py, i) => (
              <rect key={i} x={108} y={py} width={74} height={14} rx={4} fill="url(#e09PcbGold)" />
            ))}
            {/* Internal Green PCB Body */}
            <rect x={255} y={605} width={710} height={260} rx={24} fill="url(#e09PcbGreen)" stroke="#22c55e" strokeWidth={3} />
            {/* Copper traces leading into capacitors */}
            <path d="M 255 673 L 365 673 L 415 705 L 535 705" fill="none" stroke="url(#e09PcbGold)" strokeWidth={7} />
            <path d="M 255 797 L 365 797 L 415 765 L 535 765" fill="none" stroke="url(#e09PcbGold)" strokeWidth={7} />

            {/* Left half: Mysterious boost coil + tiny SMD array */}
            <rect x={305} y={685} width={88} height={96} rx={14} fill="#1e293b" stroke="url(#e09CopperV)" strokeWidth={5} />
            {[420, 465, 510].map((cx) => (
              <rect key={cx} x={cx} y={650} width={32} height={165} rx={8} fill="url(#e09CeramicCap)" stroke="#451a03" strokeWidth={2} />
            ))}

            {/* Right half: EMPTY Desoldered NAND Flash Footprint */}
            <rect
              x={605}
              y={640}
              width={295}
              height={190}
              rx={16}
              fill="rgba(2, 6, 23, 0.48)"
              stroke={crossed ? PALETTE.crimson : PALETTE.muted}
              strokeWidth={3}
              strokeDasharray="12 10"
              opacity={crossed ? 0.95 : 0.65 + 0.3 * padPulse}
            />
            {/* Empty silver solder pads along top/bottom of ghost footprint */}
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={i}>
                <rect x={625 + i * 33} y={629} width={16} height={16} rx={3} fill="#cbd5e1" opacity={0.78} />
                <rect x={625 + i * 33} y={825} width={16} height={16} rx={3} fill="#cbd5e1" opacity={0.78} />
              </g>
            ))}
            <text
              x={752}
              y={743}
              textAnchor="middle"
              fill={crossed ? PALETTE.crimson : PALETTE.muted}
              fontSize={26}
              fontWeight={900}
              fontFamily={SVG_FONT}
              opacity={crossed ? 0.25 : 0.9}
            >
              EMPTY PADS
            </text>

            {/* Red X over missing NAND memory chip */}
            {crossed ? (
              <g stroke={PALETTE.crimson} strokeWidth={16} strokeLinecap="round" opacity={clamp01(noChipPop)}>
                <line x1={685} y1={675} x2={820} y2={795} />
                <line x1={820} y1={675} x2={685} y2={795} />
              </g>
            ) : null}
          </g>

          {/* Lifted Top Plastic Shell floating cleanly above PCB (y=268..552 when settled, 53px clear gap above PCB) */}
          <g transform={`translate(0, ${capLiftY})`} filter="url(#e09DropShadow)">
            <rect x={245} y={593} width={730} height={284} rx={30} fill="url(#e09ObsidianShell)" stroke="#64748b" strokeWidth={4} opacity={0.96} />
            <rect x={285} y={617} width={650} height={28} rx={12} fill="#ffffff" opacity={0.07} />
          </g>

          <HudPill
            cx={340}
            cy={175}
            label="PLASTIC SHELL"
            accent={PALETTE.sky}
            pinTo={{ x: 460, y: 595 + capLiftY }}
            scale={0.95 + 0.05 * clamp01(pop(fps, sceneTime, tShell))}
          />
          <HudPill
            cx={752}
            cy={985}
            label={sceneTime >= tMem ? "NO MEMORY CHIP" : "0 KB FLASH"}
            accent={PALETTE.crimson}
            pinTo={{ x: 752, y: 840 }}
          />
        </g>
      );
    }

    // 3: Instead, a tiny circuit sips 5 volts straight from your laptop.
    case 3: {
      const tCircuit = at(line, "circuit", 1.147);
      const tSips = at(line, "sips", 1.764);
      const t5v = at(line, "5", 2.117);
      const tLaptop = at(line, "laptop", 4.146);

      const flowSpeed = (globalTime * 1.15) % 1;
      const circuitGlow = 0.4 + 0.6 * ramp(sceneTime, tCircuit - 0.2, 0.5);
      const sipPop = pop(fps, sceneTime, tSips);

      return (
        <g>
          <GreenPcbBg dim={0.18} />

          {/* Left: Laptop Aluminum USB Port Edge Feeding 5V + Cutaway USB Plug Collar */}
          <g filter="url(#e09DropShadow)">
            <rect x={-20} y={405} width={220} height={470} rx={24} fill="url(#e09LaptopDeck)" stroke="#64748b" strokeWidth={4} />
            <rect x={165} y={485} width={85} height={310} rx={10} fill="#0f172a" stroke="#475569" strokeWidth={3} />
            {/* Cutaway steel plug collar bridging port to PCB */}
            <rect x={242} y={495} width={66} height={290} rx={8} fill="rgba(15, 23, 42, 0.72)" stroke="#94a3b8" strokeWidth={3} />
            {/* Gold 5V VCC top rail pin aligned to y=522 */}
            <rect x={185} y={510} width={118} height={24} rx={5} fill="url(#e09PcbGold)" />
            {/* Ground bottom rail aligned to y=752 */}
            <rect x={185} y={740} width={118} height={24} rx={5} fill="url(#e09BrushedAlu)" />
          </g>

          {/* Right: Tiny Boost Circuit PCB inside Flash Drive */}
          <g filter="url(#e09DropShadow)">
            <rect x={300} y={435} width={690} height={410} rx={28} fill="#072318" stroke="#34d399" strokeWidth={3} />
            {/* Thick glowing 5V copper power bus feeding straight through boost inductor into IC Pin 1 */}
            <path
              d="M 300 522 L 625 522 L 650 587 L 685 587"
              fill="none"
              stroke={PALETTE.cyan}
              strokeWidth={14}
              strokeLinecap="round"
              opacity={0.35 + 0.5 * circuitGlow}
              filter="url(#e09SoftGlow)"
            />
            <path d="M 300 522 L 625 522 L 650 587 L 685 587" fill="none" stroke="url(#e09PcbGold)" strokeWidth={8} strokeLinecap="round" />
            {/* Clean Ground trace routed directly into IC bottom pin 4 (y=707) */}
            <path d="M 300 752 L 635 752 L 658 707 L 685 707" fill="none" stroke="#64748b" strokeWidth={8} strokeLinecap="round" />

            {/* Boost Inductor Coil */}
            <rect x={465} y={465} width={115} height={115} rx={18} fill="#1e293b" stroke="url(#e09CopperV)" strokeWidth={6} />
            <circle cx={522} cy={522} r={32} fill="none" stroke="url(#e09CopperH)" strokeWidth={10} />

            {/* DC-DC Step-Up Controller IC */}
            <rect x={685} y={555} width={190} height={195} rx={18} fill="#0b1326" stroke={PALETTE.cyan} strokeWidth={4} />
            {[0, 1, 2, 3].map((p) => (
              <g key={p}>
                <rect x={665} y={580 + p * 40} width={22} height={14} rx={3} fill="url(#e09BrushedAlu)" />
                <rect x={873} y={580 + p * 40} width={22} height={14} rx={3} fill="url(#e09BrushedAlu)" />
              </g>
            ))}
            <text x={780} y={644} textAnchor="middle" fill={PALETTE.cyan} fontSize={26} fontWeight={900} fontFamily={SVG_FONT}>
              BOOST
            </text>
            <text x={780} y={680} textAnchor="middle" fill={PALETTE.gold} fontSize={26} fontWeight={900} fontFamily={SVG_FONT}>
              5V IN
            </text>
          </g>

          {/* Animated cyan 5V electron droplets sipping smoothly along the 5V rail */}
          {[0, 1, 2, 3, 4].map((i) => {
            const u = (flowSpeed + i * 0.2) % 1;
            const px = interpolate(u, [0, 1], [235, 680]);
            const py = px < 625 ? 522 : px < 650 ? interpolate((px - 625) / 25, [0, 1], [522, 587]) : 587;
            return <EnergyDot key={i} cx={px} cy={py} r={10} color={PALETTE.cyan} />;
          })}

          <HudPill
            cx={245}
            cy={315}
            label={sceneTime >= t5v ? "5V FROM LAPTOP" : "LAPTOP USB RAIL"}
            accent={PALETTE.gold}
            pinTo={{ x: 245, y: 510 }}
          />
          <HudPill
            cx={780}
            cy={930}
            label={sceneTime >= tLaptop ? "SIPPING 5V" : "STEP-UP CIRCUIT"}
            accent={PALETTE.cyan}
            pinTo={{ x: 780, y: 750 }}
            scale={0.94 + 0.06 * clamp01(sipPop)}
          />
        </g>
      );
    }

    // 4: It pumps that power into hidden capacitors, stacking the charge higher.
    case 4: {
      const tPumps = at(line, "pumps", 0.179);
      const tCap = at(line, "capacitors", 2.325);
      const tStacking = at(line, "stacking", 3.219);
      const tHigher = at(line, "higher", 4.739);

      const pumpPhase = (globalTime * 2.4) % 1;
      const overallCharge = ramp(sceneTime, tPumps, 4.1);
      const stackLevel = Math.round(interpolate(overallCharge, [0, 1], [20, 195]));

      return (
        <g>
          <GreenPcbBg dim={0.28} />

          {/* Copper busbars connecting pump + all 5 capacitors cleanly at top and bottom */}
          <path d="M 142 550 L 142 439 L 210 439" fill="none" stroke="url(#e09PcbGold)" strokeWidth={12} strokeLinecap="round" />
          <path d="M 142 800 L 142 828 L 210 828" fill="none" stroke="url(#e09CopperV)" strokeWidth={14} strokeLinecap="round" />
          <rect x={140} y={815} width={800} height={26} rx={10} fill="url(#e09CopperV)" stroke="#431407" strokeWidth={3} />
          <rect x={140} y={430} width={800} height={18} rx={8} fill="url(#e09PcbGold)" opacity={0.9} />

          {/* Left pulsing boost pump coil */}
          <g filter="url(#e09DropShadow)">
            <rect x={85} y={550} width={115} height={250} rx={20} fill="#1e293b" stroke="url(#e09CopperV)" strokeWidth={6} />
            <circle cx={142} cy={675} r={34} fill="url(#e09GoldHalo)" opacity={0.5 + 0.4 * Math.sin(globalTime * 14)} />
            <text x={142} y={684} textAnchor="middle" fill={PALETTE.gold} fontSize={22} fontWeight={900} fontFamily={SVG_FONT}>
              PUMP
            </text>
          </g>

          {/* 5 High-Voltage Capacitor Units connected solidly into both top & bottom copper rails */}
          {[0, 1, 2, 3, 4].map((idx) => {
            const cx = 290 + idx * 145;
            const localFill = clamp01(overallCharge * 1.45 - idx * 0.12);
            const isHot = localFill > 0.72;
            return (
              <g key={idx}>
                {/* Top copper terminal post connecting cap vent up to gold collector rail */}
                <rect x={cx - 5} y={445} width={10} height={62} rx={3} fill="url(#e09PcbGold)" />
                {/* Extended bottom solder legs reaching directly into copper busbar (y=815) */}
                <rect x={cx - 26} y={778} width={10} height={44} rx={3} fill="url(#e09BrushedAluH)" />
                <rect x={cx + 16} y={778} width={10} height={44} rx={3} fill="url(#e09BrushedAluH)" />
                <CapacitorUnit cx={cx} cy={640} w={92} h={290} charge={0.18 + 0.82 * localFill} hot={isHot} />
                {/* Rising energy pulse along copper bus */}
                <EnergyDot
                  cx={interpolate((pumpPhase + idx * 0.18) % 1, [0, 1], [195, cx])}
                  cy={828}
                  r={8}
                  color={PALETTE.amber}
                />
              </g>
            );
          })}

          {/* Vertical rising UPWARD stack arrows */}
          {sceneTime >= tStacking - 0.5 ? (
            <g opacity={0.9}>
              {[435, 580, 725].map((ax, i) => (
                <path
                  key={i}
                  d={`M ${ax} 340 L ${ax - 18} 372 M ${ax} 340 L ${ax + 18} 372 M ${ax} 340 L ${ax} 402`}
                  fill="none"
                  stroke={PALETTE.gold}
                  strokeWidth={6}
                  strokeLinecap="round"
                  transform={`translate(0, ${-Math.abs(Math.sin(globalTime * 5 + i)) * 12})`}
                />
              ))}
            </g>
          ) : null}

          <HudPill
            cx={285}
            cy={245}
            label={sceneTime >= tCap ? "CAPACITOR BANK" : "HIGH-V PUMP"}
            accent={PALETTE.amber}
            pinTo={{ x: 290, y: 448 }}
          />
          <HudPill
            cx={780}
            cy={245}
            label={sceneTime >= tHigher - 0.65 ? `STACKED: ${stackLevel}V` : "STACKING CHARGE"}
            accent={PALETTE.crimson}
            pinTo={{ x: 870, y: 448 }}
          />
        </g>
      );
    }

    // 5: In milliseconds, 5 volts multiply to over 200 volts.
    case 5: {
      const tMs = at(line, "milliseconds", 0.234);
      const tMultiply = at(line, "multiply", 2.454);
      const t200 = at(line, "200", 4.09);

      const surge = clamp01(Math.pow(ramp(sceneTime, 0.2, 3.85), 1.35));
      const volts = Math.round(interpolate(surge, [0, 1], [5, 224]));
      // Match gauge scale accurately: 5V at -115°, 100V at 0°, 200V+ at +116°
      const needleAngle =
        volts <= 100
          ? interpolate(volts, [5, 100], [-115, 0])
          : interpolate(volts, [100, 224], [0, 118]);
      const redAlert = ramp(sceneTime, tMultiply, 0.8);

      return (
        <g>
          <BrushedLabBg redGlow={0.22 + 0.28 * redAlert} />

          {/* Top & Bottom Collector Rails tying all 4 capacitors neatly together */}
          <rect x={235} y={792} width={610} height={18} rx={7} fill="url(#e09CopperV)" stroke="#431407" strokeWidth={2.5} />
          <rect x={215} y={1028} width={650} height={20} rx={7} fill="#334155" stroke="#1e293b" strokeWidth={2} />

          {/* Lower Bank of Glowing Overcharged Capacitors */}
          {[0, 1, 2, 3].map((i) => {
            const cx = 255 + i * 190;
            return (
              <g key={i}>
                <rect x={cx - 5} y={806} width={10} height={36} rx={3} fill="url(#e09PcbGold)" />
                <CapacitorUnit cx={cx} cy={920} w={84} h={195} charge={0.25 + 0.75 * surge} hot={surge > 0.5} />
              </g>
            );
          })}

          {/* Heavy Red/Black HV Test Probes leading cleanly from collector bar into Voltmeter */}
          <path d="M 255 796 C 255 710, 380 710, 410 660" fill="none" stroke="#334155" strokeWidth={14} strokeLinecap="round" />
          <path d="M 825 796 C 825 710, 700 710, 670 660" fill="none" stroke="#ef4444" strokeWidth={14} strokeLinecap="round" />

          {/* Tactile Brushed Steel & Glass High-Voltage Dial Meter */}
          <g transform="translate(540, 460)" filter="url(#e09DropShadow)">
            <circle cx={0} cy={0} r={245} fill="url(#e09BrushedAluH)" stroke="#475569" strokeWidth={6} />
            <circle cx={0} cy={0} r={216} fill="#060d1c" stroke={volts > 150 ? PALETTE.crimson : PALETTE.cyan} strokeWidth={5} />

            {/* Gauge Arc Track: Green 5V -> Amber -> Red 200V+ */}
            <path d="M -148 92 A 174 174 0 0 1 -68 -160" fill="none" stroke={PALETTE.emerald} strokeWidth={16} strokeLinecap="round" />
            <path d="M -52 -166 A 174 174 0 0 1 68 -160" fill="none" stroke={PALETTE.amber} strokeWidth={16} strokeLinecap="round" />
            <path d="M 84 -152 A 174 174 0 0 1 148 92" fill="none" stroke={PALETTE.crimson} strokeWidth={18} strokeLinecap="round" />

            {/* Scale labels */}
            <text x={-135} y={62} textAnchor="middle" fill={PALETTE.emerald} fontSize={22} fontWeight={900} fontFamily={SVG_FONT}>
              5V
            </text>
            <text x={0} y={-124} textAnchor="middle" fill={PALETTE.amber} fontSize={22} fontWeight={900} fontFamily={SVG_FONT}>
              100V
            </text>
            <text x={125} y={62} textAnchor="middle" fill={PALETTE.crimson} fontSize={24} fontWeight={900} fontFamily={SVG_FONT}>
              200V+
            </text>

            {/* Live Voltage Numeric Readout inside dial */}
            <rect x={-96} y={76} width={192} height={64} rx={14} fill="#020617" stroke={volts > 150 ? PALETTE.crimson : "#334155"} strokeWidth={3} />
            <text
              x={0}
              y={121}
              textAnchor="middle"
              fill={volts > 150 ? PALETTE.crimson : volts > 50 ? PALETTE.gold : PALETTE.emerald}
              fontSize={44}
              fontWeight={900}
              fontFamily={SVG_FONT}
            >
              {volts} V
            </text>

            {/* Whipping Analog Gauge Needle */}
            <g transform={`rotate(${needleAngle})`}>
              <polygon points="-8,18 8,18 3,-156 -3,-156" fill={PALETTE.gold} />
              <circle cx={0} cy={0} r={18} fill="url(#e09BrushedAlu)" stroke="#334155" strokeWidth={3} />
            </g>
            {/* Glass specular streak */}
            <path d="M -150 -100 A 185 185 0 0 1 85 -165" fill="none" stroke="#ffffff" strokeWidth={12} strokeLinecap="round" opacity={0.14} />
          </g>

          <HudPill
            cx={220}
            cy={185}
            label={sceneTime >= tMs ? "TIME: < 50 ms" : "MILLISECONDS"}
            accent={PALETTE.cyan}
            pinTo={{ x: 370, y: 290 }}
          />
          <HudPill
            cx={850}
            cy={185}
            label={sceneTime >= t200 - 0.5 ? "OVER 200V+" : "44x STEP-UP"}
            accent={PALETTE.crimson}
            pinTo={{ x: 705, y: 290 }}
          />
        </g>
      );
    }

    // 6: Wait — it gets worse.
    case 6: {
      const tWorse = at(line, "worse", 1.482);
      const pulse = 0.5 + 0.5 * Math.sin(globalTime * 18);
      const shake = sceneTime >= tWorse - 0.4 ? Math.sin(globalTime * 48) * 3 : 0;

      return (
        <g>
          <BrushedLabBg redGlow={0.38 + 0.16 * pulse} />

          {/* Extreme macro pressurized capacitors + solidly bolted collector & ground busbars + hinged trigger switch */}
          <g transform={`translate(${shake}, 0)`}>
            {/* Bottom copper ground bar catching all capacitor leads */}
            <rect x={225} y={928} width={630} height={28} rx={10} fill="#334155" stroke="#475569" strokeWidth={3} />

            {/* Heavy copper posts connecting capacitor vent caps up into HV collector busbar */}
            <rect x={296} y={438} width={28} height={68} rx={6} fill="url(#e09CopperV)" stroke="#431407" strokeWidth={2} />
            <rect x={756} y={438} width={28} height={68} rx={6} fill="url(#e09CopperV)" stroke="#431407" strokeWidth={2} />

            <CapacitorUnit cx={310} cy={700} w={155} h={420} charge={1} hot />
            <CapacitorUnit cx={770} cy={700} w={155} h={420} charge={1} hot />

            {/* Copper high-voltage collector busbar + contact anvil */}
            <rect x={240} y={405} width={600} height={38} rx={12} fill="url(#e09CopperV)" stroke={PALETTE.crimson} strokeWidth={3} />
            <circle cx={525} cy={405} r={16} fill="url(#e09PcbGold)" stroke="#78350f" strokeWidth={2.5} />

            {/* Overhead ceramic insulator & hinged HV trigger blade poised millimeter above gap */}
            <g filter="url(#e09DropShadow)">
              <rect x={495} y={208} width={200} height={28} rx={10} fill="#1e293b" stroke="#64748b" strokeWidth={3} />
              <rect x={625} y={236} width={44} height={42} rx={8} fill="url(#e09BrushedAlu)" stroke="#475569" strokeWidth={2.5} />
              <g transform="translate(647, 272) rotate(-26)">
                <rect x={-135} y={-12} width={145} height={24} rx={10} fill="url(#e09BrushedAlu)" stroke={PALETTE.gold} strokeWidth={3} />
                <circle cx={-128} cy={0} r={14} fill="url(#e09PcbGold)" />
              </g>
              <circle cx={647} cy={272} r={14} fill="url(#e09PcbGold)" stroke="#78350f" strokeWidth={2.5} />
            </g>

            {/* Micro-corona arcs crackling across spark-gap from hinged tip to busbar anvil */}
            <LightningArc x1={525} y1={405} x2={532} y2={328} color={PALETTE.amber} width={8} seed={Math.floor(globalTime * 22)} opacity={0.92} />
            <LightningArc x1={555} y1={408} x2={532} y2={328} color={PALETTE.crimson} width={6} seed={Math.floor(globalTime * 27) + 4} opacity={0.8} />
          </g>

          {/* Smoke heat wisps rising off overcharged capacitors */}
          <SmokeWisp x={310} y={475} progress={(globalTime * 0.7) % 1} opacity={0.75} />
          <SmokeWisp x={770} y={475} progress={(globalTime * 0.7 + 0.45) % 1} opacity={0.75} />

          <HudPill
            cx={270}
            cy={165}
            label="220V MAXED"
            accent={PALETTE.crimson}
            pinTo={{ x: 310, y: 405 }}
          />
          <HudPill
            cx={820}
            cy={165}
            label="TRIGGER ARMED"
            accent={PALETTE.gold}
            pinTo={{ x: 668, y: 272 }}
          />
        </g>
      );
    }

    // 7: The instant those capacitors fill, a switch snaps shut and fires 200 volts backward.
    case 7: {
      const tFill = at(line, "fill", 2.366);
      const tSnaps = at(line, "snaps", 3.502);
      const tFires = at(line, "fires", 4.637);
      const tBack = at(line, "backward", 5.868);

      const fillRamp = ramp(sceneTime, 0.1, Math.max(0.6, tFill - 0.1));
      const snapAnim = spring({
        frame: Math.max(0, Math.round((sceneTime - tSnaps) * fps)),
        fps,
        config: { damping: 10, stiffness: 260 },
      });
      const isShut = sceneTime >= tSnaps;
      const isFilled = sceneTime >= tFill - 0.15;
      const bladeAngle = interpolate(clamp01(snapAnim), [0, 1], [42, 0]);
      const boltProg = ramp(sceneTime, tSnaps + 0.15, 0.55);
      const boltTipX = interpolate(boltProg, [0, 1], [470, 118]);

      return (
        <g>
          <GreenPcbBg dim={0.28} />

          {/* Copper collector bars tying all 3 capacitors cleanly into the switch terminal without crossing cap faces */}
          <rect x={652} y={534} width={316} height={22} rx={8} fill="url(#e09PcbGold)" opacity={0.92} />
          <rect x={652} y={890} width={316} height={24} rx={8} fill="#334155" stroke="#475569" strokeWidth={2} />

          {/* Right side: Full Capacitor Bank discharging */}
          {[0, 1, 2].map((i) => {
            const cx = 698 + i * 112;
            return (
              <g key={i}>
                <rect x={cx - 5} y={554} width={10} height={36} rx={3} fill="url(#e09PcbGold)" />
                <CapacitorUnit
                  cx={cx}
                  cy={720}
                  w={78}
                  h={300}
                  charge={isShut ? Math.max(0.25, 1 - boltProg * 0.55) : 0.35 + 0.65 * fillRamp}
                  hot={isFilled || isShut}
                />
              </g>
            );
          })}

          {/* Copper discharge busbars with genuine AIR GAP between x=460 and x=590; right trace steps cleanly up to top collector rail */}
          <rect x={145} y={625} width={315} height={34} rx={10} fill="url(#e09CopperV)" stroke="#431407" strokeWidth={3} />
          <path
            d="M 590 642 L 626 642 L 626 545 L 656 545"
            fill="none"
            stroke="url(#e09CopperV)"
            strokeWidth={30}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Left USB return terminal */}
          <rect x={55} y={540} width={96} height={204} rx={16} fill="url(#e09BrushedAlu)" stroke="#475569" strokeWidth={4} />

          {/* Physical HV Switch Blade opening upward (+42°) and snapping shut onto anvil (x=460) */}
          <g filter="url(#e09DropShadow)">
            <circle cx={590} cy={642} r={22} fill="url(#e09PcbGold)" stroke="#78350f" strokeWidth={3} />
            <circle cx={460} cy={642} r={22} fill="url(#e09PcbGold)" stroke="#78350f" strokeWidth={3} />
            <g transform={`translate(590, 642) rotate(${bladeAngle})`}>
              <rect x={-140} y={-14} width={145} height={28} rx={10} fill="url(#e09BrushedAlu)" stroke={isShut ? PALETTE.gold : "#475569"} strokeWidth={3} />
              <rect x={-110} y={-20} width={44} height={40} rx={8} fill="#ef4444" />
            </g>
          </g>

          {/* Blinding 200V arc firing LEFTWARD when switch snaps shut */}
          {isShut ? (
            <g>
              <circle cx={460} cy={642} r={95} fill="url(#e09GoldHalo)" opacity={0.85} />
              <LightningArc
                x1={590}
                y1={642}
                x2={boltTipX}
                y2={642}
                color={PALETTE.crimson}
                coreColor="#fef08a"
                width={18}
                seed={Math.floor(globalTime * 26)}
              />
              {/* Leftward directional arrow */}
              <polygon
                points={`${boltTipX - 18},642 ${boltTipX + 26},606 ${boltTipX + 26},678`}
                fill={PALETTE.gold}
                filter="url(#e09SoftGlow)"
              />
            </g>
          ) : null}

          <HudPill
            cx={810}
            cy={315}
            label={isShut ? "DISCHARGING 200V" : isFilled ? "CAPACITORS FULL" : "FILLING CAPACITORS"}
            accent={PALETTE.amber}
            pinTo={{ x: 810, y: 534 }}
          />
          <HudPill
            cx={315}
            cy={315}
            label={sceneTime >= tBack - 0.4 ? "200V FIRED BACKWARD" : sceneTime >= tFires ? "FIRING BACKWARD" : isShut ? "SWITCH SNAPPED SHUT" : "HV SWITCH OPEN"}
            accent={PALETTE.crimson}
            pinTo={{ x: 460, y: 615 }}
          />
        </g>
      );
    }

    // 8: That surge slams into delicate data pins built for just 3.3 volts.
    case 8: {
      const tSlams = at(line, "slams", 0.981);
      const tData = at(line, "data", 2.833);
      const t33 = at(line, "3.3", 5.012);

      const preSurge = ramp(sceneTime, 0.05, Math.max(0.4, tSlams - 0.1));
      const impact = spring({
        frame: Math.max(0, Math.round((sceneTime - tSlams) * fps)),
        fps,
        config: { damping: 10, stiffness: 220 },
      });
      const hit = sceneTime >= tSlams;
      const shockR = hit ? interpolate(clamp01(impact), [0, 1], [15, 145]) : 0;
      const traceReach = hit ? interpolate(ramp(sceneTime, tSlams, 1.4), [0, 1], [620, 945]) : interpolate(preSurge, [0, 1], [235, 535]);

      return (
        <g>
          <BrushedLabBg redGlow={hit ? 0.34 : 0.1} />

          {/* Macro USB-A Connector Cutaway Housing Showing 4 Gold Pins */}
          <g filter="url(#e09DropShadow)">
            <rect x={80} y={320} width={330} height={580} rx={26} fill="url(#e09BrushedAlu)" stroke="#475569" strokeWidth={5} />
            <rect x={115} y={355} width={260} height={510} rx={16} fill="#0f172a" stroke="#334155" strokeWidth={3} />
          </g>

          {/* Right: Delicate Laptop Motherboard Micro-Traces */}
          <rect x={570} y={355} width={450} height={510} rx={22} fill="url(#e09PcbGreen)" stroke="#334155" strokeWidth={4} />

          {/* 4 Pins: Outer thick 5V & GND, Inner fragile thin D- & D+ */}
          {[
            { y: 420, h: 36, label: "5V", thin: false, hitPin: false },
            { y: 548, h: 16, label: "D-", thin: true, hitPin: true },
            { y: 656, h: 16, label: "D+", thin: true, hitPin: true },
            { y: 764, h: 36, label: "GND", thin: false, hitPin: false },
          ].map((pin, idx) => {
            const cy = pin.y + pin.h / 2;
            return (
              <g key={idx}>
                {/* Motherboard micro-trace starting cleanly inside PCB edge at x=582 */}
                <line
                  x1={582}
                  y1={cy}
                  x2={965}
                  y2={cy}
                  stroke={pin.hitPin && hit ? PALETTE.crimson : "url(#e09PcbGold)"}
                  strokeWidth={pin.thin ? 6 : 16}
                  strokeLinecap="round"
                />
                {/* Gold connector blade */}
                <rect
                  x={205}
                  y={pin.y}
                  width={385}
                  height={pin.h}
                  rx={pin.thin ? 4 : 8}
                  fill={pin.hitPin && hit ? "#fb7185" : "url(#e09PcbGold)"}
                  stroke={pin.hitPin && hit ? "#ffffff" : "#78350f"}
                  strokeWidth={2}
                />
                {/* Solder pad landing junction */}
                <circle cx={588} cy={cy} r={pin.thin ? 11 : 17} fill={pin.hitPin && hit ? PALETTE.gold : "url(#e09PcbGold)"} stroke="#431407" strokeWidth={2} />
                <text x={165} y={cy + 8} textAnchor="middle" fill="#cbd5e1" fontSize={22} fontWeight={900} fontFamily={SVG_FONT}>
                  {pin.label}
                </text>
              </g>
            );
          })}

          {/* 200V Surge Bolts Slamming Directly Along Fragile D- (y=556) & D+ (y=664) Data Pins */}
          <LightningArc
            x1={210}
            y1={556}
            x2={traceReach}
            y2={556}
            color={PALETTE.crimson}
            coreColor="#fef08a"
            width={hit ? 16 : 10}
            seed={Math.floor(globalTime * 24)}
          />
          <LightningArc
            x1={210}
            y1={664}
            x2={hit ? traceReach - 20 : traceReach - 45}
            y2={664}
            color={PALETTE.gold}
            coreColor="#ffffff"
            width={hit ? 14 : 9}
            seed={Math.floor(globalTime * 28) + 5}
          />
          {hit ? (
            <g>
              <circle cx={588} cy={556} r={shockR} fill="none" stroke={PALETTE.crimson} strokeWidth={7} opacity={clamp01(1 - impact * 0.72)} />
              <circle cx={588} cy={664} r={shockR * 0.85} fill="none" stroke={PALETTE.gold} strokeWidth={6} opacity={clamp01(1 - impact * 0.72)} />
              <circle cx={588} cy={556} r={68} fill="url(#e09RedHeatHalo)" opacity={0.8} />
              <circle cx={588} cy={664} r={68} fill="url(#e09RedHeatHalo)" opacity={0.8} />
            </g>
          ) : null}

          <HudPill
            cx={255}
            cy={210}
            label="200V SURGE SLAM"
            accent={PALETTE.gold}
            pinTo={{ x: 350, y: 550 }}
          />
          <HudPill
            cx={785}
            cy={965}
            label={sceneTime >= t33 - 0.5 ? "RATED: JUST 3.3V" : sceneTime >= tData ? "DELICATE DATA PINS" : "3.3V DATA LINES"}
            accent={PALETTE.crimson}
            pinTo={{ x: 745, y: 668 }}
          />
        </g>
      );
    }

    // 9: Microscopic silicon inside your motherboard's chips instantly shorts out and burns.
    case 9: {
      const tSilicon = at(line, "silicon", 1.011);
      const tChips = at(line, "chips", 3.676);
      const tShorts = at(line, "shorts", 4.963);
      const tBurns = at(line, "burns", 6.065);

      const enterGlow = ramp(sceneTime, tSilicon - 0.2, 0.8);
      const preHeat = ramp(sceneTime, tSilicon + 0.6, 2.7);
      const chipsHot = sceneTime >= tChips - 0.55;
      const shortOn = sceneTime >= tShorts - 0.4;
      const burnRamp = ramp(sceneTime, tShorts - 0.2, 1.4);
      const pulse = (globalTime * 1.6) % 1;

      return (
        <g>
          <GreenPcbBg dim={0.22} />

          {/* Copper motherboard trace feeding surge from bottom-left */}
          <path
            d="M 110 1050 L 320 840 L 420 740"
            fill="none"
            stroke={shortOn || chipsHot ? PALETTE.crimson : "url(#e09PcbGold)"}
            strokeWidth={14}
            strokeLinecap="round"
          />

          {/* Surge droplets racing up trace into chip prior to short */}
          {!shortOn
            ? [0, 1, 2].map((i) => {
                const u = (pulse + i * 0.33) % 1;
                return (
                  <EnergyDot
                    key={i}
                    cx={interpolate(u, [0, 1], [115, 410])}
                    cy={interpolate(u, [0, 1], [1045, 750])}
                    r={10}
                    color={chipsHot ? PALETTE.crimson : PALETTE.gold}
                  />
                );
              })
            : null}

          {/* Hero Motherboard USB Controller / PCH Silicon Package */}
          <g filter="url(#e09DropShadow)">
            {/* Gold BGA/QFP perimeter pins */}
            {Array.from({ length: 12 }).map((_, i) => {
              const p = 305 + i * 42;
              return (
                <g key={i}>
                  <rect x={p} y={332} width={16} height={26} rx={3} fill="url(#e09PcbGold)" />
                  <rect x={p} y={842} width={16} height={26} rx={3} fill="url(#e09PcbGold)" />
                  <rect x={252} y={395 + i * 38} width={26} height={16} rx={3} fill="url(#e09PcbGold)" />
                  <rect x={802} y={395 + i * 38} width={26} height={16} rx={3} fill="url(#e09PcbGold)" />
                </g>
              );
            })}
            <rect x={274} y={356} width={532} height={488} rx={32} fill="#0b1326" stroke={shortOn || chipsHot ? PALETTE.crimson : "#475569"} strokeWidth={5} />

            {/* Cutaway Exposed Microscopic Silicon Die */}
            <rect
              x={345}
              y={425}
              width={390}
              height={350}
              rx={20}
              fill="url(#e09SiliconDie)"
              stroke={shortOn ? PALETTE.orange : chipsHot ? PALETTE.crimson : PALETTE.cyan}
              strokeWidth={4}
            />
            {preHeat > 0.25 && !shortOn ? (
              <circle cx={540} cy={600} r={145 * preHeat} fill="url(#e09RedHeatHalo)" opacity={0.42 * preHeat} />
            ) : null}

            {/* Microscopic silicon gate lattice heating from cyan -> amber -> crimson */}
            {[-110, -55, 0, 55, 110].map((d, idx) => (
              <g key={idx} opacity={0.55 + 0.4 * enterGlow}>
                <line
                  x1={375}
                  y1={600 + d}
                  x2={705}
                  y2={600 + d}
                  stroke={shortOn && idx % 2 === 0 ? PALETTE.crimson : chipsHot ? PALETTE.orange : PALETTE.cyan}
                  strokeWidth={3.5}
                />
                <line
                  x1={540 + d}
                  y1={455}
                  x2={540 + d}
                  y2={745}
                  stroke={shortOn && idx % 2 === 1 ? PALETTE.orange : chipsHot ? PALETTE.crimson : PALETTE.gold}
                  strokeWidth={3}
                />
              </g>
            ))}

            {/* Short-circuit electrical explosion + spreading charred burn scar */}
            {shortOn ? (
              <g>
                <circle cx={540} cy={600} r={190 * burnRamp} fill="url(#e09RedHeatHalo)" opacity={0.9} />
                <ellipse cx={540} cy={600} rx={125 * burnRamp} ry={100 * burnRamp} fill="#090505" opacity={0.82} />
                <LightningArc x1={390} y1={720} x2={680} y2={480} color={PALETTE.gold} width={12} seed={Math.floor(globalTime * 24)} />
                <LightningArc x1={430} y1={490} x2={665} y2={705} color={PALETTE.crimson} width={10} seed={Math.floor(globalTime * 21) + 2} />
              </g>
            ) : (
              <g>
                <LightningArc x1={120} y1={1040} x2={410} y2={750} color={chipsHot ? PALETTE.crimson : PALETTE.amber} width={12} seed={Math.floor(globalTime * 20)} />
                {chipsHot ? (
                  <LightningArc x1={415} y1={745} x2={560} y2={585} color={PALETTE.gold} width={9} seed={Math.floor(globalTime * 26) + 3} />
                ) : null}
              </g>
            )}
          </g>

          {/* Smoke wisps curling up once short & burn trigger */}
          {shortOn || sceneTime >= tBurns - 1 ? (
            <g>
              <SmokeWisp x={500} y={495} progress={(globalTime * 0.85) % 1} opacity={0.85} tint="#e2e8f0" />
              <SmokeWisp x={585} y={530} progress={(globalTime * 0.85 + 0.4) % 1} opacity={0.85} tint="#fca5a5" />
            </g>
          ) : null}

          <HudPill
            cx={315}
            cy={215}
            label={shortOn ? "SILICON SHORTED" : chipsHot ? "OVERLOADING CHIPS" : "MOTHERBOARD CHIP"}
            accent={shortOn || chipsHot ? PALETTE.crimson : PALETTE.cyan}
            pinTo={{ x: 440, y: 425 }}
          />
          <HudPill
            cx={785}
            cy={965}
            label={sceneTime >= tBurns - 0.5 ? "BURNED OUT" : chipsHot ? "200V OVERLOAD" : "3.3V SILICON"}
            accent={PALETTE.orange}
            pinTo={{ x: 640, y: 745 }}
          />
        </g>
      );
    }

    // 10: Your screen snaps black.
    case 10: {
      const tSnaps = at(line, "snaps", 1.112);
      const tBlack = at(line, "black", 1.669);
      const isGlitch = sceneTime >= tSnaps - 0.25 && sceneTime < tBlack - 0.1;
      const isDead = sceneTime >= tBlack - 0.1;

      return (
        <g>
          <WoodDeskBg dim={isDead ? 0.35 : 0} />

          {/* USB Killer jutting cleanly from left port (shifted +20px right for comfortable left zoom margin) */}
          <UsbFlashDrive
            cx={176}
            cy={887}
            angleDeg={-90}
            scale={0.72}
            ledColor={PALETTE.crimson}
            dangerGlow={0.65}
          />

          <LaptopMock
            cx={615}
            cy={615}
            w={670}
            h={470}
            screenState={isDead ? "dead" : isGlitch ? "glitch" : "alive"}
            glitchProg={ramp(sceneTime, tSnaps - 0.25, 0.35)}
            usbPortX="left"
            usbInserted
          >
            {isDead ? (
              <text x={615} y={625} textAnchor="middle" fill="#1e293b" fontSize={44} fontWeight={900} fontFamily={SVG_FONT}>
                NO POWER
              </text>
            ) : null}
          </LaptopMock>

          {/* Port spark + smoke wisp drifting from shorted USB port */}
          {isGlitch ? (
            <LightningArc x1={245} y1={887} x2={345} y2={845} color={PALETTE.gold} width={12} seed={Math.floor(globalTime * 28)} />
          ) : null}
          {isDead || isGlitch ? (
            <SmokeWisp x={255} y={850} progress={(globalTime * 0.9) % 1} opacity={0.85} tint="#cbd5e1" />
          ) : null}

          <HudPill
            cx={615}
            cy={245}
            label={isDead ? "SCREEN SNAPPED BLACK" : isGlitch ? "SURGE IMPACT!" : "SYSTEM ACTIVE"}
            accent={isDead ? PALETTE.crimson : isGlitch ? PALETTE.gold : PALETTE.emerald}
            pinTo={{ x: 615, y: 380 }}
          />
        </g>
      );
    }

    // 11: Here's the twist: you probably picture a digital virus wiping your hard drive.
    case 11: {
      const tProbably = at(line, "probably", 1.481);
      const tVirus = at(line, "virus", 3.703);
      const tWiping = at(line, "wiping", 4.166);
      const tDrive = at(line, "drive", 5.462);

      const virusPop = pop(fps, sceneTime, Math.max(0.1, tProbably - 0.55), 12, 180);
      const wipeOn = sceneTime >= tWiping - 0.35;
      const wipeProg = ramp(sceneTime, tWiping - 0.35, 1.35);
      const spinAngle = (globalTime * 110) % 360;

      return (
        <g>
          <BrushedLabBg redGlow={0.18 + 0.14 * clamp01(virusPop)} />

          {/* Physical 3.5" / 2.5" Exposed Metal Hard Drive Chassis & Properly Centered Spinning Platter */}
          <g transform="translate(540, 745)" filter="url(#e09DropShadow)">
            <rect x={-260} y={-230} width={520} height={460} rx={36} fill="url(#e09BrushedAluH)" stroke="#475569" strokeWidth={5} />
            <rect x={-225} y={-195} width={450} height={390} rx={24} fill="#0f172a" stroke="#334155" strokeWidth={3} />
            {/* Spinning Chrome Platter centered cleanly on (0, -15) */}
            <g transform={`translate(0, -15) rotate(${spinAngle})`}>
              <circle cx={0} cy={0} r={168} fill="url(#e09PlatterChrome)" stroke="#94a3b8" strokeWidth={3} />
              <line x1={-150} y1={0} x2={150} y2={0} stroke="#ffffff" strokeWidth={4} opacity={0.18} />
              <circle cx={0} cy={0} r={44} fill="#334155" stroke="#cbd5e1" strokeWidth={4} />
              <circle cx={0} cy={0} r={18} fill="#0f172a" />
            </g>
            {/* Read/Write Actuator Arm */}
            <polygon points="-185,155 -140,175 -20,25 -38,10" fill="url(#e09BrushedAlu)" stroke="#334155" strokeWidth={2} />
            <circle cx={-162} cy={164} r={26} fill="#334155" stroke="#94a3b8" strokeWidth={3} />

            {/* Red digital wipe scan bar sweeping across the platter ONLY during "wiping" */}
            {wipeOn ? (
              <g>
                <rect x={-165} y={-165 + wipeProg * 300} width={330} height={10} rx={5} fill={PALETTE.crimson} opacity={0.88} filter="url(#e09SoftGlow)" />
                <circle cx={0} cy={-15} r={170} fill="none" stroke={PALETTE.crimson} strokeWidth={4} strokeDasharray="18 14" opacity={0.55} />
              </g>
            ) : null}
          </g>

          {/* Crisp Holographic Red Virus Skull Hovering Above Hard Drive */}
          <g
            transform={`translate(540, 325) scale(${0.78 + 0.22 * clamp01(virusPop)})`}
            opacity={0.52 + 0.48 * clamp01(virusPop)}
            filter="url(#e09DropShadow)"
          >
            <circle cx={0} cy={0} r={145} fill="url(#e09RedHeatHalo)" opacity={0.62} />
            <circle cx={0} cy={-4} r={104} fill="none" stroke={PALETTE.crimson} strokeWidth={3} strokeDasharray="10 8" opacity={0.65} />
            <circle cx={0} cy={-12} r={74} fill="rgba(127, 29, 29, 0.9)" stroke={PALETTE.crimson} strokeWidth={5} />
            <rect x={-36} y={38} width={72} height={34} rx={10} fill="rgba(127, 29, 29, 0.92)" stroke={PALETTE.crimson} strokeWidth={4} />
            <circle cx={-28} cy={-18} r={14} fill={PALETTE.gold} />
            <circle cx={28} cy={-18} r={14} fill={PALETTE.gold} />
            <line x1={-16} y1={42} x2={-16} y2={68} stroke={PALETTE.crimson} strokeWidth={4} />
            <line x1={0} y1={42} x2={0} y2={68} stroke={PALETTE.crimson} strokeWidth={4} />
            <line x1={16} y1={42} x2={16} y2={68} stroke={PALETTE.crimson} strokeWidth={4} />
          </g>

          {wipeOn ? (
            <LightningArc x1={540} y1={405} x2={540} y2={560} color={PALETTE.crimson} width={8} seed={Math.floor(globalTime * 18)} opacity={0.8} />
          ) : null}

          <HudPill
            cx={245}
            cy={205}
            label={sceneTime >= tVirus - 0.35 ? "DIGITAL VIRUS MYTH" : "WHAT YOU PICTURE"}
            accent={PALETTE.gold}
            pinTo={{ x: 445, y: 270 }}
          />
          <HudPill
            cx={800}
            cy={1045}
            label={sceneTime >= tDrive - 0.5 ? "WIPING STORAGE?" : "HARD DRIVE"}
            accent={PALETTE.crimson}
            pinTo={{ x: 700, y: 920 }}
          />
        </g>
      );
    }

    // 12: Actually, it carries zero code and never even touches your storage.
    case 12: {
      const tZero = at(line, "zero", 1.576);
      const tTouches = at(line, "touches", 3.431);
      const tStorage = at(line, "storage", 4.451);
      const shieldPop = pop(fps, sceneTime, tZero - 0.1, 13, 190);
      const pulse = (globalTime * 1.3) % 1;
      const pulseX = interpolate(pulse, [0, 1], [375, 515]);
      const shieldGlow = 0.55 + 0.45 * Math.sin(globalTime * 5);
      const scanY = 345 + ((globalTime * 210) % 560);

      return (
        <g>
          <WoodDeskBg />

          {/* Left: Open USB Killer Hardware (ONLY Analog Capacitors, NO Flash/Code) */}
          <g filter="url(#e09DropShadow)">
            <rect x={75} y={350} width={350} height={540} rx={28} fill="url(#e09PcbGreen)" stroke="#64748b" strokeWidth={4} />
            {/* Gold PCB traces routing analog capacitor legs cleanly around center to USB connector */}
            <path d="M 155 645 L 125 690 L 125 832 L 195 874" fill="none" stroke="url(#e09PcbGold)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
            <path d="M 345 645 L 375 690 L 375 832 L 305 874" fill="none" stroke="url(#e09PcbGold)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
            <path d="M 175 460 L 175 415 L 325 415 L 325 460" fill="none" stroke="url(#e09CopperV)" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
            <rect x={140} y={874} width={220} height={24} rx={6} fill="url(#e09BrushedAlu)" stroke="#334155" strokeWidth={2.5} />
            <rect x={165} y={898} width={170} height={96} rx={10} fill="url(#e09BrushedAluH)" stroke="#475569" strokeWidth={3} />
            <rect x={196} y={934} width={28} height={20} rx={4} fill="#0f172a" />
            <rect x={276} y={934} width={28} height={20} rx={4} fill="#0f172a" />
            <CapacitorUnit cx={175} cy={550} w={74} h={210} charge={0.82 + 0.15 * Math.sin(globalTime * 6)} hot />
            <CapacitorUnit cx={325} cy={550} w={74} h={210} charge={0.82 + 0.15 * Math.cos(globalTime * 6)} hot />
            {/* Crossed-out "0101" code badge directly on USB */}
            <text x={250} y={778} textAnchor="middle" fill="#64748b" fontSize={32} fontWeight={900} fontFamily={SVG_FONT}>
              0101 1010
            </text>
            <g stroke={PALETTE.crimson} strokeWidth={10} strokeLinecap="round" opacity={0.35 + 0.65 * clamp01(shieldPop)}>
              <line x1={145} y1={738} x2={355} y2={802} />
              <line x1={355} y1={738} x2={145} y2={802} />
            </g>
          </g>

          {/* Animated hardware pulse bouncing harmlessly off emerald isolation barrier */}
          <EnergyDot cx={pulseX} cy={615} r={9} color={PALETTE.crimson} />
          <circle cx={536} cy={615} r={22 + 12 * shieldGlow} fill="url(#e09EmeraldHalo)" opacity={0.65} />

          {/* Center Emerald Isolation Shield Gap */}
          <path
            d="M 520 310 Q 565 620 520 960"
            fill="none"
            stroke={PALETTE.emerald}
            strokeWidth={8}
            strokeDasharray="16 12"
            opacity={0.5 + 0.45 * shieldGlow}
          />

          {/* Right: Shiny M.2 NVMe SSD Storage Stick Completely Intact & Untouched */}
          <g filter="url(#e09DropShadow)">
            <circle cx={795} cy={620} r={240} fill="url(#e09EmeraldHalo)" opacity={0.22 + 0.14 * shieldGlow} />
            <rect x={675} y={320} width={240} height={630} rx={18} fill="#0b1326" stroke={PALETTE.emerald} strokeWidth={4} />
            {/* Gold M.2 Edge Connector Pins & PCB traces */}
            {Array.from({ length: 10 }).map((_, i) => (
              <g key={i}>
                <rect x={695 + i * 20} y={950} width={11} height={28} rx={2} fill="url(#e09PcbGold)" />
                <line x1={700 + i * 20} y1={880} x2={700 + i * 20} y2={950} stroke="url(#e09PcbGold)" strokeWidth={2.5} opacity={0.38} />
              </g>
            ))}
            {/* SMD Gold Pins on NAND Flash Packages */}
            {Array.from({ length: 6 }).map((_, i) => (
              <g key={i}>
                <rect x={698} y={396 + i * 22} width={17} height={9} rx={2} fill="url(#e09PcbGold)" opacity={0.8} />
                <rect x={875} y={396 + i * 22} width={17} height={9} rx={2} fill="url(#e09PcbGold)" opacity={0.8} />
                <rect x={698} y={581 + i * 22} width={17} height={9} rx={2} fill="url(#e09PcbGold)" opacity={0.8} />
                <rect x={875} y={581 + i * 22} width={17} height={9} rx={2} fill="url(#e09PcbGold)" opacity={0.8} />
              </g>
            ))}
            {/* NAND Flash Chips & Brushed Controller Die on SSD */}
            <rect x={715} y={380} width={160} height={150} rx={12} fill="#1e293b" stroke="#475569" strokeWidth={2.5} />
            <rect x={715} y={565} width={160} height={150} rx={12} fill="#1e293b" stroke="#475569" strokeWidth={2.5} />
            <rect x={735} y={760} width={120} height={120} rx={12} fill="url(#e09BrushedAlu)" stroke="#334155" strokeWidth={2} />
            <text x={795} y={465} textAnchor="middle" fill={PALETTE.emerald} fontSize={26} fontWeight={900} fontFamily={SVG_FONT}>
              NAND 1TB
            </text>
            <text x={795} y={650} textAnchor="middle" fill={PALETTE.emerald} fontSize={26} fontWeight={900} fontFamily={SVG_FONT}>
              DATA SAFE
            </text>
            {/* Moving emerald verification scan beam across untouched SSD */}
            <rect x={690} y={scanY} width={210} height={6} rx={3} fill={PALETTE.emerald} opacity={0.75} />
          </g>

          <HudPill
            cx={250}
            cy={245}
            label="ZERO CODE · 0 KB"
            accent={PALETTE.crimson}
            pinTo={{ x: 250, y: 350 }}
          />
          <HudPill
            cx={795}
            cy={215}
            label={sceneTime >= tTouches - 0.1 || sceneTime >= tStorage - 0.5 ? "STORAGE UNTOUCHED" : "INTACT NVMe SSD"}
            accent={PALETTE.emerald}
            pinTo={{ x: 795, y: 320 }}
          />
        </g>
      );
    }

    // 13: It turns your laptop's own battery into a tiny lightning bolt aimed at its brain.
    case 13: {
      const tBattery = at(line, "battery", 1.901);
      const tLightning = at(line, "lightning", 3.44);
      const tBrain = at(line, "brain", 5.522);

      const flowOut = (globalTime * 1.4) % 1;
      const isBatteryCue = sceneTime >= tBattery - 0.2;
      const chargeBuild = ramp(sceneTime, 0.3, Math.max(1, tLightning - 0.3));
      const boltReady = sceneTime >= tLightning - 0.35;
      const boltReach = ramp(sceneTime, tLightning - 0.35, 0.85);
      const cpuHit = sceneTime >= tBrain - 0.6;

      return (
        <g>
          <GreenPcbBg dim={0.22} />

          {/* Copper circuit loop seamlessly entering USB Killer underside (y=460) + targeting path to CPU die */}
          <path
            d="M 275 740 L 275 460"
            fill="none"
            stroke="url(#e09PcbGold)"
            strokeWidth={14}
            strokeLinecap="round"
          />
          <path
            d="M 424 415 L 645 580"
            fill="none"
            stroke={boltReady ? PALETTE.crimson : "#475569"}
            strokeWidth={12}
            strokeDasharray="12 10"
          />

          {/* Bottom-Left: Multi-Cell Laptop Li-Ion Pouch Battery */}
          <g filter="url(#e09DropShadow)">
            <rect x={95} y={720} width={360} height={290} rx={24} fill="#0f172a" stroke={PALETTE.cyan} strokeWidth={4} />
            {[0, 1, 2].map((c) => {
              const cellPulse = 0.2 + 0.18 * Math.sin(globalTime * 5 - c);
              return (
                <g key={c}>
                  <rect x={118 + c * 108} y={745} width={96} height={240} rx={12} fill="#1e293b" stroke="#475569" strokeWidth={2} />
                  <rect x={126 + c * 108} y={765} width={80} height={205} rx={8} fill={PALETTE.cyan} opacity={cellPulse} />
                </g>
              );
            })}
            <text x={275} y={858} textAnchor="middle" fill={PALETTE.cyan} fontSize={30} fontWeight={900} fontFamily={SVG_FONT}>
              BATTERY
            </text>
            <text x={275} y={898} textAnchor="middle" fill={PALETTE.gold} fontSize={24} fontWeight={900} fontFamily={SVG_FONT}>
              11.4V · 52Wh
            </text>
          </g>

          {/* Moving cyan power dots flowing UP from battery all the way into USB Killer */}
          {[0, 1, 2].map((i) => {
            const u = (flowOut + i * 0.33) % 1;
            return <EnergyDot key={i} cx={275} cy={interpolate(u, [0, 1], [720, 470])} r={11} color={PALETTE.cyan} />;
          })}

          {/* Top-Left: USB Killer Acting as High-Voltage Booster aimed right at CPU */}
          <UsbFlashDrive
            cx={265}
            cy={415}
            angleDeg={-90}
            scale={0.84}
            ledColor={PALETTE.crimson}
            dangerGlow={0.45 + 0.5 * chargeBuild}
          />
          {!boltReady && chargeBuild > 0.45 ? (
            <LightningArc x1={415} y1={390} x2={425} y2={440} color={PALETTE.amber} width={7} seed={Math.floor(globalTime * 22)} />
          ) : null}

          {/* Right: Laptop CPU Brain Silicon Die with QFP Gold Pins */}
          <g filter="url(#e09DropShadow)">
            {Array.from({ length: 8 }).map((_, i) => {
              const p = 616 + i * 44;
              const py = 486 + i * 44;
              return (
                <g key={i}>
                  <rect x={p} y={435} width={16} height={22} rx={3} fill="url(#e09PcbGold)" />
                  <rect x={p} y={843} width={16} height={22} rx={3} fill="url(#e09PcbGold)" />
                  <rect x={565} y={py} width={22} height={16} rx={3} fill="url(#e09PcbGold)" />
                  <rect x={973} y={py} width={22} height={16} rx={3} fill="url(#e09PcbGold)" />
                </g>
              );
            })}
            <rect
              x={585}
              y={455}
              width={390}
              height={390}
              rx={32}
              fill="#0b1326"
              stroke={cpuHit ? PALETTE.crimson : PALETTE.emerald}
              strokeWidth={5}
            />
            <rect
              x={645}
              y={515}
              width={270}
              height={270}
              rx={20}
              fill="url(#e09SiliconDie)"
              stroke={cpuHit ? PALETTE.orange : PALETTE.cyan}
              strokeWidth={4}
            />
            <text x={780} y={645} textAnchor="middle" fill={cpuHit ? PALETTE.crimson : PALETTE.cyan} fontSize={44} fontWeight={900} fontFamily={SVG_FONT}>
              CPU
            </text>
            <text x={780} y={690} textAnchor="middle" fill={PALETTE.cream} fontSize={24} fontWeight={800} fontFamily={SVG_FONT}>
              LAPTOP BRAIN
            </text>
          </g>

          {/* Tiny Lightning Bolt Fired Straight From USB Pins Into CPU Brain */}
          {boltReady ? (
            <g>
              <LightningArc
                x1={424}
                y1={415}
                x2={interpolate(boltReach, [0, 1], [445, 655])}
                y2={interpolate(boltReach, [0, 1], [430, 580])}
                color={PALETTE.gold}
                coreColor="#ffffff"
                width={16}
                seed={Math.floor(globalTime * 24)}
              />
              {cpuHit ? <circle cx={655} cy={580} r={95} fill="url(#e09RedHeatHalo)" opacity={0.85} /> : null}
            </g>
          ) : null}

          <HudPill
            cx={275}
            cy={1075}
            label={isBatteryCue ? "OWN BATTERY POWER" : "11.4V · DRAINING"}
            accent={PALETTE.cyan}
            pinTo={{ x: 275, y: 1005 }}
            scale={0.95 + 0.05 * clamp01(pop(fps, sceneTime, tBattery))}
          />
          <HudPill
            cx={780}
            cy={315}
            label={cpuHit ? "AIMED AT BRAIN" : isBatteryCue ? "ARMING 200V BOLT" : "200V REDIRECT"}
            accent={PALETTE.crimson}
            pinTo={{ x: 780, y: 455 }}
          />
        </g>
      );
    }

    // 14: Your laptop wasn't hacked — it was electrocuted.
    default: {
      const tHacked = at(line, "hacked", 1.397);
      const tElec = at(line, "electrocuted", 2.608);
      const elecOn = sceneTime >= tElec - 0.35;
      const shockPop = pop(fps, sceneTime, tElec - 0.25, 11, 220);
      const shockR = elecOn ? interpolate(clamp01(shockPop), [0, 1], [20, 165]) : 0;

      return (
        <g>
          <WoodDeskBg dim={0.32} />

          {/* Sleek USB Killer plugged in cleanly (shifted +20px right for safe left zoom margin) */}
          <UsbFlashDrive
            cx={176}
            cy={868}
            angleDeg={-90}
            scale={0.72}
            ledColor={PALETTE.crimson}
            dangerGlow={elecOn ? 0.92 : 0.65}
          />

          {/* Dark dead brushed-aluminum laptop resting on oak desk */}
          <LaptopMock cx={615} cy={600} w={660} h={460} screenState="dead" usbPortX="left" usbInserted>
            {/* Faint crossed-out "HACKED?" emblem inside dark glass */}
            <g opacity={sceneTime >= tHacked - 0.3 ? 0.85 : 0.35}>
              <text x={615} y={595} textAnchor="middle" fill={PALETTE.muted} fontSize={36} fontWeight={900} fontFamily={SVG_FONT}>
                HACKED?
              </text>
              <line x1={505} y1={616} x2={725} y2={550} stroke={PALETTE.crimson} strokeWidth={8} strokeLinecap="round" />
            </g>
          </LaptopMock>

          {/* Port Surge vs Full Electrocution Arcs */}
          <LightningArc
            x1={255}
            y1={865}
            x2={elecOn ? 550 : 385}
            y2={elecOn ? 745 : 832}
            color={elecOn ? PALETTE.gold : PALETTE.crimson}
            width={elecOn ? 15 : 10}
            seed={Math.floor(globalTime * 26)}
          />
          {elecOn ? (
            <g>
              <LightningArc
                x1={350}
                y1={835}
                x2={670}
                y2={795}
                color={PALETTE.crimson}
                width={11}
                seed={Math.floor(globalTime * 29) + 3}
              />
              <circle cx={355} cy={835} r={shockR} fill="none" stroke={PALETTE.gold} strokeWidth={7} opacity={clamp01(1 - shockPop * 0.72)} />
            </g>
          ) : null}

          <SmokeWisp x={270} y={840} progress={(globalTime * 0.85) % 1} opacity={0.88} tint="#cbd5e1" />
          {elecOn ? <SmokeWisp x={480} y={760} progress={(globalTime * 0.85 + 0.5) % 1} opacity={0.78} tint="#fca5a5" /> : null}

          {/* Clean non-crossing HudPills: top pill pins to top bezel, bottom pill pins directly to USB port */}
          <HudPill
            cx={615}
            cy={215}
            label="NO HACK · 0 CODE"
            accent={PALETTE.cyan}
            pinTo={{ x: 615, y: 370 }}
          />
          <HudPill
            cx={340}
            cy={1035}
            label={elecOn ? "ELECTROCUTED · 200V" : "200V SURGE"}
            accent={PALETTE.crimson}
            pinTo={{ x: 250, y: 882 }}
            scale={0.94 + 0.08 * clamp01(shockPop)}
          />
        </g>
      );
    }
  }
}

export const EpisodeE09: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
  id: "e09",
  component: EpisodeE09,
  flags: { progress: true, chapters: true },
};

export default def;
