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
  slateSteel: "#94a3b8",
  concreteLight: "#cbd5e1",
  concreteMid: "#64748b",
  concreteDark: "#334155",
  cream: "#f8fafc",
  muted: "#94a3b8",
};

/** Smooth 0..1 ramp over duration starting at `start` seconds. */
function ramp(t: number, start: number, dur = 0.32): number {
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

/** Shared gradients, patterns & lighting filters for subterranean & heavy steel machinery. */
const MacroDefs: React.FC = () => (
  <defs>
    {/* Deep Underground Stratified Rock Backdrop */}
    <linearGradient id="e10RockDeep" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0%" stopColor="#1e1b18" />
      <stop offset="38%" stopColor="#171412" />
      <stop offset="72%" stopColor="#0f0e0d" />
      <stop offset="100%" stopColor="#070708" />
    </linearGradient>
    <radialGradient id="e10CavernSpot" cx="0.5" cy="0.34" r="0.62">
      <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.14} />
      <stop offset="48%" stopColor="#38bdf8" stopOpacity={0.07} />
      <stop offset="100%" stopColor="#05070b" stopOpacity={0.68} />
    </radialGradient>

    {/* Solid Raw Granite Cutaway Rock Mass */}
    <linearGradient id="e10GraniteMass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3c352f" />
      <stop offset="45%" stopColor="#29231f" />
      <stop offset="100%" stopColor="#14110f" />
    </linearGradient>

    {/* Brushed Tunnel Boring Machine Steel & Shield */}
    <linearGradient id="e10TbmSteelV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="18%" stopColor="#e2e8f0" />
      <stop offset="45%" stopColor="#94a3b8" />
      <stop offset="78%" stopColor="#475569" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e10TbmSteelH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="28%" stopColor="#cbd5e1" />
      <stop offset="52%" stopColor="#f8fafc" />
      <stop offset="80%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <radialGradient id="e10CutterFace" cx="0.42" cy="0.36" r="0.66">
      <stop offset="0%" stopColor="#cbd5e1" />
      <stop offset="35%" stopColor="#64748b" />
      <stop offset="75%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </radialGradient>

    {/* Precast Concrete Segmental Rings & Poured Grout */}
    <linearGradient id="e10ConcreteV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="32%" stopColor="#cbd5e1" />
      <stop offset="68%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e10ConcreteH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="28%" stopColor="#94a3b8" />
      <stop offset="52%" stopColor="#cbd5e1" />
      <stop offset="82%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e10LiquidCement" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#cbd5e1" />
      <stop offset="40%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>

    {/* Safety Amber Hydraulic Cylinder & Hazard Paint */}
    <linearGradient id="e10HydraulicAmber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#9a3412" />
      <stop offset="26%" stopColor="#fde047" />
      <stop offset="54%" stopColor="#f59e0b" />
      <stop offset="86%" stopColor="#b45309" />
      <stop offset="100%" stopColor="#451a03" />
    </linearGradient>
    <linearGradient id="e10ChromePiston" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="24%" stopColor="#ffffff" />
      <stop offset="52%" stopColor="#cbd5e1" />
      <stop offset="85%" stopColor="#475569" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>

    {/* Copper Motor Windings & Brass Torch */}
    <linearGradient id="e10CopperCoil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="28%" stopColor="#fdba74" />
      <stop offset="56%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="e10BrassBody" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#713f12" />
      <stop offset="38%" stopColor="#fde047" />
      <stop offset="72%" stopColor="#ca8a04" />
      <stop offset="100%" stopColor="#422006" />
    </linearGradient>

    {/* Brushed Operator Control Cab Gunmetal */}
    <linearGradient id="e10CabMetal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="48%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#050811" />
    </linearGradient>

    {/* Subway Stainless Steel & Warm Passenger Cabin Glow */}
    <linearGradient id="e10SubwayBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="20%" stopColor="#f8fafc" />
      <stop offset="48%" stopColor="#cbd5e1" />
      <stop offset="82%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e10WindowWarm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="55%" stopColor="#f59e0b" />
      <stop offset="100%" stopColor="#b45309" />
    </linearGradient>

    {/* Torch Plasma & Glow Halos */}
    <radialGradient id="e10CyanHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.88} />
      <stop offset="48%" stopColor="#06b6d4" stopOpacity={0.34} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e10AmberHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.92} />
      <stop offset="48%" stopColor="#f97316" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e10CrimsonHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.92} />
      <stop offset="48%" stopColor="#ef4444" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e10TorchCore" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="30%" stopColor="#67e8f9" />
      <stop offset="70%" stopColor="#f97316" stopOpacity={0.65} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>

    {/* Soft Vignette behind caption band y=1170..1580 */}
    <linearGradient id="e10CaptionCalmBand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#04060c" stopOpacity={0} />
      <stop offset="28%" stopColor="#04060c" stopOpacity={0.68} />
      <stop offset="72%" stopColor="#04060c" stopOpacity={0.68} />
      <stop offset="100%" stopColor="#04060c" stopOpacity={0.22} />
    </linearGradient>

    {/* Hazard Stripe Pattern */}
    <pattern id="e10HazardStripe" width="28" height="28" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <rect width="14" height="28" fill="#eab308" />
      <rect x="14" width="14" height="28" fill="#18181b" />
    </pattern>

    <filter id="e10DropShadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#000000" floodOpacity="0.62" />
    </filter>
    <filter id="e10SoftGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="10" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <clipPath id="e10ShutterBounds">
      <rect x={0} y={220} width={1080} height={820} />
    </clipPath>
    <clipPath id="e10SubwayTubeClip">
      <rect x={0} y={295} width={1080} height={320} />
    </clipPath>
  </defs>
);

/** Full-bleed subterranean bedrock strata & worklight atmosphere spanning 0..1080 x 0..1920. */
const RockCavernBg: React.FC<{ dim?: number; redAlert?: number }> = ({ dim = 0, redAlert = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e10RockDeep)" />
    {/* Geological rock strata & hairline mineral veins */}
    {[140, 290, 470, 680, 880, 1090, 1340, 1590, 1800].map((sy, idx) => (
      <path
        key={sy}
        d={`M -20 ${sy} Q 290 ${sy + (idx % 2 === 0 ? 22 : -18)} 610 ${sy + (idx % 2 === 0 ? -14 : 20)} T 1100 ${sy}`}
        fill="none"
        stroke={idx % 3 === 0 ? "#44403c" : "#292524"}
        strokeWidth={idx % 2 === 0 ? 4 : 2.5}
        opacity={0.48}
      />
    ))}
    {/* Scattered rock facets */}
    {[
      [115, 220, 46, 18],
      [920, 250, 54, 22],
      [165, 1020, 64, 20],
      [885, 995, 58, 24],
      [190, 1680, 74, 22],
      [855, 1740, 66, 20],
    ].map(([rx, ry, rw, rh], i) => (
      <ellipse key={i} cx={rx} cy={ry} rx={rw} ry={rh} fill="#292524" opacity={0.45} />
    ))}
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e10CavernSpot)" />
    {redAlert > 0 ? <ellipse cx={540} cy={580} rx={480} ry={400} fill="url(#e10CrimsonHalo)" opacity={redAlert} /> : null}
    {dim > 0 ? <rect x={0} y={0} width={1080} height={1920} fill="#03050a" opacity={dim} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e10CaptionCalmBand)" />
  </g>
);

/** Full-bleed curved precast concrete subway tunnel lining spanning 0..1080 x 0..1920. */
const ConcreteTunnelBg: React.FC<{ dim?: number; warmWorklight?: number }> = ({ dim = 0.14, warmWorklight = 0.2 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="#141a24" />
    {/* Horizontal segmental concrete panel seams & tie bolt dimples */}
    {[160, 360, 560, 760, 960, 1160, 1620, 1820].map((cy, idx) => (
      <g key={cy}>
        <line x1={0} y1={cy} x2={1080} y2={cy} stroke="#090d14" strokeWidth={5} opacity={0.85} />
        <line x1={0} y1={cy + 3} x2={1080} y2={cy + 3} stroke="#64748b" strokeWidth={2} opacity={0.22} />
        {[120, 380, 680, 940].map((bx) => (
          <circle key={bx} cx={bx + (idx % 2) * 60} cy={cy + 46} r={7} fill="#0f172a" stroke="#475569" strokeWidth={1.5} opacity={0.55} />
        ))}
      </g>
    ))}
    <ellipse cx={540} cy={460} rx={520} ry={420} fill="url(#e10AmberHalo)" opacity={warmWorklight} />
    {dim > 0 ? <rect x={0} y={0} width={1080} height={1920} fill="#04070e" opacity={dim} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e10CaptionCalmBand)" />
  </g>
);

/** Full-bleed dark brushed steel TBM operator cab / industrial bay backdrop. */
const ControlCabBg: React.FC<{ redGlow?: number }> = ({ redGlow = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e10CabMetal)" />
    {Array.from({ length: 18 }).map((_, i) => (
      <line
        key={i}
        x1={0}
        y1={90 + i * 102}
        x2={1080}
        y2={90 + i * 102}
        stroke="#94a3b8"
        strokeWidth={1}
        opacity={i % 3 === 0 ? 0.09 : 0.03}
      />
    ))}
    <rect x={0} y={0} width={1080} height={24} fill="url(#e10HazardStripe)" opacity={0.62} />
    <rect x={0} y={1896} width={1080} height={24} fill="url(#e10HazardStripe)" opacity={0.62} />
    {redGlow > 0 ? <ellipse cx={540} cy={580} rx={440} ry={390} fill="url(#e10CrimsonHalo)" opacity={redGlow} /> : null}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e10CaptionCalmBand)" />
  </g>
);

/** Full-bleed night street surface + deep underground strata cutaway spanning 0..1080 x 0..1920. */
const DeepGroundCityBg: React.FC = () => (
  <g>
    {/* Deep bedrock lower 86% */}
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e10RockDeep)" />
    {/* Night sky strip at very top y=0..215 */}
    <rect x={0} y={0} width={1080} height={215} fill="#0b1426" />
    {/* Distant low-contrast city skyline blocks */}
    {[
      { x: 40, y: 105, w: 85, h: 110 },
      { x: 145, y: 78, w: 105, h: 137 },
      { x: 270, y: 120, w: 92, h: 95 },
      { x: 745, y: 92, w: 110, h: 123 },
      { x: 880, y: 112, w: 96, h: 103 },
    ].map((b, idx) => (
      <rect key={idx} x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill="#16233a" opacity={0.85} />
    ))}
    {/* Asphalt street crust separating surface world from subterranean rock */}
    <rect x={0} y={215} width={1080} height={26} fill="#334155" stroke="#64748b" strokeWidth={2} />
    <rect x={0} y={241} width={1080} height={44} fill="#3f2d20" opacity={0.9} />
    {[390, 560, 740, 950, 1130, 1660].map((ry, i) => (
      <path
        key={ry}
        d={`M -20 ${ry} Q 340 ${ry + (i % 2 === 0 ? 16 : -16)} 720 ${ry - 8} T 1100 ${ry}`}
        fill="none"
        stroke="#292524"
        strokeWidth={3.5}
        opacity={0.55}
      />
    ))}
    <rect x={0} y={1170} width={1080} height={410} fill="url(#e10CaptionCalmBand)" />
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
  const w = Math.max(176, Math.round(label.length * 17.5 + 54));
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
        filter="url(#e10DropShadow)"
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

/** Massive circular steel TBM cutterhead wheel with tungsten-carbide roller discs and muck buckets. */
const CutterheadWheel: React.FC<{
  cx: number;
  cy: number;
  r: number;
  angleDeg?: number;
  accent?: string;
}> = ({ cx, cy, r, angleDeg = 0, accent = PALETTE.amber }) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`} filter="url(#e10DropShadow)">
    {/* Outer tungsten-rimmed steel face */}
    <circle cx={0} cy={0} r={r} fill="url(#e10CutterFace)" stroke="#94a3b8" strokeWidth={6} />
    <circle cx={0} cy={0} r={r - 18} fill="none" stroke="#1e293b" strokeWidth={5} />
    {/* Muck scoop slots & radial spoke arms */}
    {[0, 60, 120, 180, 240, 300].map((deg) => (
      <g key={deg} transform={`rotate(${deg})`}>
        <rect x={36} y={-20} width={r - 58} height={40} rx={10} fill="#090d16" stroke="#475569" strokeWidth={2.5} />
        {/* Roller cutter discs staggered along spoke */}
        <rect x={r * 0.28} y={-28} width={22} height={14} rx={4} fill={accent} stroke="#451a03" strokeWidth={2} />
        <rect x={r * 0.56} y={14} width={26} height={14} rx={4} fill={accent} stroke="#451a03" strokeWidth={2} />
        <rect x={r * 0.78} y={-28} width={24} height={14} rx={4} fill="#e2e8f0" stroke="#334155" strokeWidth={2} />
      </g>
    ))}
    {/* Center armored drive hub */}
    <circle cx={0} cy={0} r={r * 0.26} fill="url(#e10TbmSteelH)" stroke="#475569" strokeWidth={4} />
    <circle cx={0} cy={0} r={r * 0.12} fill="#0f172a" stroke={accent} strokeWidth={3} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((bDeg) => (
      <circle
        key={bDeg}
        cx={Math.cos((bDeg * Math.PI) / 180) * (r * 0.19)}
        cy={Math.sin((bDeg * Math.PI) / 180) * (r * 0.19)}
        r={4.5}
        fill="#1e293b"
      />
    ))}
  </g>
);

/** Side-view multi-section 300-foot TBM steel cylinder (cutterhead + shield + gantry factory). */
const SideTbmMachine: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  facing?: "right" | "left";
  cutterSpin?: number;
  cutawayInternal?: boolean;
  emptyShell?: boolean;
  concreteFill?: number; // 0..1
}> = ({
  x,
  y,
  w,
  h,
  facing = "right",
  cutterSpin = 0,
  cutawayInternal = false,
  emptyShell = false,
  concreteFill = 0,
}) => {
  const cy = y + h / 2;
  const cutterW = Math.max(46, w * 0.1);
  const bodyX = facing === "right" ? x : x + cutterW;
  const bodyW = w - cutterW;
  const headX = facing === "right" ? x + bodyW : x;

  return (
    <g filter="url(#e10DropShadow)">
      {/* Main steel cylindrical shield & trailing gantry factory */}
      <rect
        x={bodyX}
        y={y}
        width={bodyW}
        height={h}
        rx={18}
        fill={emptyShell ? "#1e293b" : "url(#e10TbmSteelV)"}
        stroke="#64748b"
        strokeWidth={4}
      />

      {/* Concrete fill pouring inside shell when entombed */}
      {concreteFill > 0.02 ? (
        <rect
          x={bodyX + 8}
          y={y + h - 8 - (h - 16) * clamp01(concreteFill)}
          width={bodyW - 16}
          height={(h - 16) * clamp01(concreteFill)}
          rx={10}
          fill="url(#e10LiquidCement)"
          opacity={0.94}
        />
      ) : null}

      {/* Cutaway internal steel factory decks (motors, pumps, conveyor) */}
      {cutawayInternal && !emptyShell ? (
        <g>
          <rect x={bodyX + 18} y={y + 20} width={bodyW - 36} height={h - 40} rx={12} fill="#09111f" stroke="#475569" strokeWidth={2.5} />
          {/* Internal gantry steel floor + overhead hoist rail */}
          <rect x={bodyX + 26} y={cy + h * 0.14} width={bodyW - 52} height={10} rx={3} fill="#475569" />
          <rect x={bodyX + 26} y={y + 34} width={bodyW - 52} height={8} rx={3} fill="#eab308" opacity={0.85} />
          {/* Electric drive motor block */}
          <rect x={bodyX + bodyW * 0.62} y={cy - h * 0.22} width={bodyW * 0.26} height={h * 0.34} rx={8} fill="url(#e10CopperCoil)" stroke="#fdba74" strokeWidth={2} />
          {/* Hydraulic pump cabinet */}
          <rect x={bodyX + bodyW * 0.34} y={cy - h * 0.18} width={bodyW * 0.2} height={h * 0.3} rx={6} fill="url(#e10HydraulicAmber)" stroke="#fde047" strokeWidth={2} />
          {/* Muck conveyor + trailing control pod */}
          <rect x={bodyX + bodyW * 0.08} y={cy - h * 0.12} width={bodyW * 0.2} height={h * 0.24} rx={6} fill="#1e293b" stroke={PALETTE.cyan} strokeWidth={2} />
        </g>
      ) : !emptyShell ? (
        <g>
          {/* External steel structural ribs & hazard stripe */}
          {[0.25, 0.5, 0.78].map((f, i) => (
            <line
              key={i}
              x1={bodyX + bodyW * f}
              y1={y + 6}
              x2={bodyX + bodyW * f}
              y2={y + h - 6}
              stroke="#1e293b"
              strokeWidth={6}
              opacity={0.7}
            />
          ))}
          <rect x={bodyX + 18} y={y + h - 30} width={bodyW - 36} height={14} rx={4} fill="url(#e10HazardStripe)" opacity={0.85} />
        </g>
      ) : null}

      {/* Heavy Front Cutterhead Drum & Animated Cutter Teeth */}
      <rect
        x={headX}
        y={y - 8}
        width={cutterW}
        height={h + 16}
        rx={12}
        fill="url(#e10TbmSteelV)"
        stroke="#94a3b8"
        strokeWidth={3.5}
      />
      {[0.14, 0.32, 0.5, 0.68, 0.86].map((u, idx) => {
        const shift = ((cutterSpin * 0.22 + u) % 1);
        const ty = y + 10 + shift * (h - 20);
        const tx = facing === "right" ? headX + cutterW - 4 : headX - 10;
        return (
          <rect
            key={idx}
            x={tx}
            y={ty - 8}
            width={14}
            height={16}
            rx={4}
            fill={idx % 2 === 0 ? PALETTE.amber : "#e2e8f0"}
            stroke="#334155"
            strokeWidth={1.5}
          />
        );
      })}
    </g>
  );
};

/** Tactile hydraulic thrust jack cylinder with telescoping brushed chrome ram. */
const HydraulicJack: React.FC<{
  x1: number;
  y: number;
  length: number;
  extRatio: number; // 0..1
  h?: number;
}> = ({ x1, y, length, extRatio, h = 44 }) => {
  const barrelW = length * 0.52;
  const rodW = length * (0.28 + 0.34 * clamp01(extRatio));
  const shoeX = x1 + barrelW + rodW;
  return (
    <g filter="url(#e10DropShadow)">
      {/* Rear swivel foot */}
      <rect x={x1 - 12} y={y - h * 0.68} width={18} height={h * 1.36} rx={5} fill="#475569" stroke="#1e293b" strokeWidth={2} />
      {/* Safety-amber heavy cylinder barrel */}
      <rect x={x1} y={y - h / 2} width={barrelW} height={h} rx={8} fill="url(#e10HydraulicAmber)" stroke="#451a03" strokeWidth={2.5} />
      {/* Chrome collar gland */}
      <rect x={x1 + barrelW - 8} y={y - h * 0.56} width={16} height={h * 1.12} rx={4} fill="url(#e10ChromePiston)" stroke="#334155" strokeWidth={2} />
      {/* Gleaming chrome piston rod */}
      <rect x={x1 + barrelW + 8} y={y - h * 0.26} width={rodW - 8} height={h * 0.52} rx={4} fill="url(#e10ChromePiston)" stroke="#475569" strokeWidth={2} />
      {/* Forward thrust pad */}
      <rect x={shoeX} y={y - h * 0.72} width={18} height={h * 1.44} rx={5} fill="#cbd5e1" stroke="#334155" strokeWidth={2} />
    </g>
  );
};

/** Rising translucent smoke wisp above torch cuts or rock friction. */
const SmokeWisp: React.FC<{ x: number; y: number; progress: number; opacity?: number; tint?: string }> = ({
  x,
  y,
  progress,
  opacity = 0.72,
  tint = "#cbd5e1",
}) => {
  const p = progress % 1;
  const dy = -p * 110;
  const sway = Math.sin(p * 7) * 16;
  return (
    <g opacity={opacity * (1 - p * 0.85)} transform={`translate(${x + sway}, ${y + dy})`}>
      <path d="M 0 0 Q -20 -26 6 -56 T -6 -104" fill="none" stroke={tint} strokeWidth={7} strokeLinecap="round" opacity={0.58} />
      <circle cx={-6} cy={-104} r={11 + p * 16} fill={tint} opacity={0.32} />
    </g>
  );
};

/** Scattered glowing sparks flying from oxy-acetylene torch cut or steel collision. */
const SparkBurst: React.FC<{ cx: number; cy: number; t: number; count?: number; color?: string }> = ({
  cx,
  cy,
  t,
  count = 8,
  color = PALETTE.gold,
}) => (
  <g>
    {Array.from({ length: count }).map((_, i) => {
      const ang = -0.9 + (i / Math.max(1, count - 1)) * 2.4 + Math.sin(i * 3.1) * 0.25;
      const u = (t * 2.2 + i * 0.19) % 1;
      const dist = 16 + u * 115;
      const sx = cx + Math.cos(ang) * dist;
      const sy = cy + Math.sin(ang) * dist + u * u * 44;
      return (
        <line
          key={i}
          x1={sx}
          y1={sy}
          x2={sx - Math.cos(ang) * 16}
          y2={sy - Math.sin(ang) * 16}
          stroke={i % 2 === 0 ? color : PALETTE.orange}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={clamp01(1 - u)}
        />
      );
    })}
  </g>
);

/** Salvaged industrial copper-wound electric motor block. */
const ElectricMotor: React.FC<{ cx: number; cy: number; w?: number; h?: number }> = ({ cx, cy, w = 128, h = 88 }) => (
  <g transform={`translate(${cx - w / 2}, ${cy - h / 2})`} filter="url(#e10DropShadow)">
    <rect x={0} y={0} width={w} height={h} rx={14} fill="url(#e10TbmSteelV)" stroke="#475569" strokeWidth={2.5} />
    {/* Cooling fin ribs */}
    {[0.22, 0.36, 0.5, 0.64, 0.78].map((u, idx) => (
      <line key={idx} x1={w * u} y1={8} x2={w * u} y2={h - 8} stroke="#1e293b" strokeWidth={4} />
    ))}
    {/* Exposed copper winding band & output shaft */}
    <rect x={w * 0.28} y={h * 0.25} width={w * 0.44} height={h * 0.5} rx={6} fill="url(#e10CopperCoil)" stroke="#fdba74" strokeWidth={1.5} />
    <rect x={w} y={h * 0.38} width={22} height={h * 0.24} rx={4} fill="url(#e10ChromePiston)" stroke="#334155" strokeWidth={1.5} />
  </g>
);

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number, globalTime: number, fps: number): React.ReactNode {
  switch (lineIndex) {
    // 0: You picture a [one thousand ton|1,000-ton] tunnel drill backing out like a car when the dig is done — except it physically can't reverse.
    case 0: {
      const tBacking = at(line, "backing", 2.6);
      const tCant = at(line, "can't", 5.6);

      const backOn = sceneTime >= tBacking - 0.3;
      const blocked = sceneTime >= tCant - 0.25;
      const chewSlide = interpolate(ramp(sceneTime, 0, Math.max(0.8, tBacking - 0.7)), [0, 1], [-18, 8]);
      const digSparks = sceneTime < tBacking - 0.8;
      const nudgeLeft = backOn && !blocked ? -10 - 22 * Math.abs(Math.sin((sceneTime - (tBacking - 0.3)) * 2.5)) : 0;
      const lockPop = pop(fps, sceneTime, tCant - 0.25, 11, 220);
      const spinAngle = blocked ? 0 : globalTime * (backOn ? 18 : 54);

      return (
        <g>
          <RockCavernBg redAlert={blocked ? 0.22 : 0} />

          {/* Solid granite rock ceiling & floor framing tunnel bore */}
          <path d="M 0 180 L 1080 180 L 1080 390 Q 720 405 320 392 L 0 402 Z" fill="url(#e10GraniteMass)" stroke="#44403c" strokeWidth={4} />
          <path d="M 0 845 L 340 852 Q 700 840 1080 855 L 1080 1120 L 0 1120 Z" fill="url(#e10GraniteMass)" stroke="#44403c" strokeWidth={4} />
          {/* Unbored solid granite face directly ahead of cutterhead on right */}
          <path
            d={`M ${912 + chewSlide * 0.4} 390 L 1080 390 L 1080 855 L ${912 + chewSlide * 0.4} 855 Q ${896 + chewSlide * 0.4} 625 ${912 + chewSlide * 0.4} 390 Z`}
            fill="url(#e10GraniteMass)"
            stroke="#57534e"
            strokeWidth={4}
          />

          {/* Finished concrete tunnel lining stretching continuously off left edge */}
          <rect x={-20} y={405} width={345} height={440} fill="url(#e10ConcreteV)" stroke="#334155" strokeWidth={4} opacity={0.88} />
          <rect x={-20} y={445} width={330} height={360} fill="#090e17" />
          {[95, 205].map((sx) => (
            <g key={sx} opacity={0.55}>
              <line x1={sx} y1={405} x2={sx} y2={445} stroke="#0f172a" strokeWidth={4} />
              <line x1={sx} y1={805} x2={sx} y2={845} stroke="#0f172a" strokeWidth={4} />
            </g>
          ))}

          {/* Giant 1,000-ton TBM Tunnel Drill wedged in rock */}
          <g transform={`translate(${chewSlide + nudgeLeft}, 0)`}>
            <SideTbmMachine x={295} y={425} w={610} h={400} facing="right" cutterSpin={spinAngle} cutawayInternal />
            {/* Car-like glowing red reverse taillight illusion on rear of drill! */}
            <rect
              x={276}
              y={540}
              width={26}
              height={76}
              rx={8}
              fill={backOn ? PALETTE.crimson : "#450a0a"}
              stroke="#fecdd3"
              strokeWidth={2}
            />
            {backOn ? <circle cx={275} cy={578} r={58} fill="url(#e10CrimsonHalo)" opacity={0.75} /> : null}
          </g>

          {/* Active forward chewing sparks right at cutterhead-rock face */}
          {digSparks ? <SparkBurst cx={906 + chewSlide} cy={625} t={globalTime} count={6} color={PALETTE.amber} /> : null}

          {/* Animated "backing out like a car" illusion arrows vs mechanical lock */}
          {backOn && !blocked ? (
            <g opacity={0.95}>
              {[0, 1].map((idx) => {
                const u = (globalTime * 1.2 + idx * 0.5) % 1;
                const ax = 225 - u * 72;
                return (
                  <path
                    key={idx}
                    d={`M ${ax + 42} 625 L ${ax} 625 M ${ax + 18} 605 L ${ax} 625 L ${ax + 18} 645`}
                    fill="none"
                    stroke={PALETTE.gold}
                    strokeWidth={8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={clamp01(Math.sin(u * Math.PI) * 1.5)}
                  />
                );
              })}
            </g>
          ) : null}

          {/* Heavy Red X Lockout slamming in tunnel behind rear taillight when "can't reverse" hits */}
          {blocked ? (
            <g
              transform={`translate(178, 625) scale(${0.7 + 0.3 * clamp01(lockPop)}) translate(-178, -625)`}
              opacity={clamp01(lockPop)}
            >
              <circle cx={178} cy={625} r={68} fill="rgba(15, 23, 42, 0.92)" stroke={PALETTE.crimson} strokeWidth={6} />
              <line x1={141} y1={588} x2={215} y2={662} stroke={PALETTE.crimson} strokeWidth={13} strokeLinecap="round" />
              <line x1={215} y1={588} x2={141} y2={662} stroke={PALETTE.crimson} strokeWidth={13} strokeLinecap="round" />
            </g>
          ) : null}

          <HudPill
            cx={645}
            cy={290}
            label="1,000-TON DRILL"
            accent={PALETTE.amber}
            pinTo={{ x: 645, y: 425 }}
          />
          <HudPill
            cx={255}
            cy={960}
            label={blocked ? "CAN'T REVERSE" : backOn ? "BACKING OUT?" : "DIG COMPLETE"}
            accent={blocked ? PALETTE.crimson : PALETTE.gold}
            pinTo={{ x: blocked ? 178 : 288, y: blocked ? 693 : 616 }}
            scale={0.95 + 0.06 * clamp01(lockPop)}
          />
        </g>
      );
    }

    // 1: Look behind the spinning cutterhead.
    case 1: {
      const tBehind = at(line, "behind", 0.55);
      const tSpin = at(line, "spinning", 1.15);
      const spinSpeed = sceneTime >= tSpin - 0.2 ? 68 : 42;
      const revealBehind = ramp(sceneTime, tBehind, 0.65);

      return (
        <g>
          <RockCavernBg />

          {/* Sweeping perspective steel body stretching back behind the circular cutterhead */}
          <g opacity={0.6 + 0.4 * revealBehind} filter="url(#e10DropShadow)">
            <polygon
              points="405,346 970,395 970,835 405,884"
              fill="url(#e10TbmSteelV)"
              stroke="#64748b"
              strokeWidth={4}
            />
            {[580, 720, 860].map((rx, i) => (
              <line key={i} x1={rx} y1={355 + i * 16} x2={rx} y2={875 - i * 16} stroke="#1e293b" strokeWidth={7} opacity={0.75} />
            ))}
            {/* Glowing cyan inspection spotlight beam highlighting steel behind */}
            <polygon
              points="420,362 950,415 950,815 420,868"
              fill={PALETTE.cyan}
              opacity={0.14 * revealBehind}
            />
          </g>

          {/* Massive Spinning Circular Cutterhead Wheel on Left */}
          <CutterheadWheel cx={375} cy={615} r={285} angleDeg={globalTime * spinSpeed} accent={PALETTE.amber} />

          {/* Flying chewed rock chips off spinning face */}
          {[0, 1, 2, 3, 4].map((i) => {
            const u = (globalTime * 1.4 + i * 0.2) % 1;
            const rx = 120 + Math.sin(i * 2.1) * 70 - u * 40;
            const ry = 420 + i * 95 + u * 120;
            return <polygon key={i} points={`${rx},${ry} ${rx + 14},${ry + 8} ${rx + 4},${ry + 20}`} fill="#78716c" opacity={1 - u} />;
          })}

          <HudPill
            cx={340}
            cy={225}
            label="SPINNING CUTTERHEAD"
            accent={PALETTE.amber}
            pinTo={{ x: 375, y: 335 }}
          />
          <HudPill
            cx={780}
            cy={960}
            label="LOOK BEHIND"
            accent={PALETTE.cyan}
            pinTo={{ x: 760, y: 805 }}
            scale={0.95 + 0.06 * revealBehind}
          />
        </g>
      );
    }

    // 2: You're staring at a [three hundred foot|300-foot] steel factory wedged tight inside solid rock.
    case 2: {
      const t300 = at(line, "300-foot", 1.15);
      const tWedged = at(line, "wedged", 3.15);
      const tRock = at(line, "rock", 4.4);
      const squeeze = ramp(sceneTime, tWedged - 0.2, 0.7);
      const rockHighlight = ramp(sceneTime, tRock - 0.35, 0.5);
      const caliperSpan = ramp(sceneTime, 0.25, Math.max(0.8, t300 + 0.35));
      const halfSpan = interpolate(caliperSpan, [0, 1], [110, 460]);
      const factoryReveal = ramp(sceneTime, t300 + 0.55, 0.65);
      const caliperPop = pop(fps, sceneTime, t300 - 0.2, 13, 190);

      return (
        <g>
          <RockCavernBg redAlert={0.14 * squeeze} />

          {/* Upper & Lower Tightly Squeezing Solid Granite Bedrock Walls */}
          <path
            d={`M 0 245 L 1080 245 L 1080 ${454 + squeeze * 12} Q 540 ${440 + squeeze * 14} 0 ${452 + squeeze * 12} Z`}
            fill="url(#e10GraniteMass)"
            stroke={rockHighlight > 0.2 ? PALETTE.amber : "#57534e"}
            strokeWidth={4}
          />
          <path
            d={`M 0 ${828 - squeeze * 12} Q 540 ${840 - squeeze * 14} 1080 ${826 - squeeze * 12} L 1080 1070 L 0 1070 Z`}
            fill="url(#e10GraniteMass)"
            stroke={rockHighlight > 0.2 ? PALETTE.amber : "#57534e"}
            strokeWidth={4}
          />

          {/* Full 300-foot Multi-Module Cutaway Steel Factory wedged between top & bottom rock */}
          <SideTbmMachine x={80} y={466} w={920} h={348} facing="right" cutterSpin={globalTime * 28} cutawayInternal />
          {factoryReveal > 0.05 ? (
            <rect
              x={80}
              y={466}
              width={920}
              height={348}
              rx={18}
              fill="none"
              stroke={PALETTE.cyan}
              strokeWidth={3.5}
              opacity={0.45 * factoryReveal * (1 - 0.55 * squeeze)}
            />
          ) : null}

          {/* Red/Amber Pinch Stress Arrows along rock contact boundary */}
          {[240, 440, 640, 840].map((px, i) => (
            <g key={i} opacity={0.35 + 0.65 * squeeze}>
              <path d={`M ${px} 405 L ${px} 448 M ${px - 12} 434 L ${px} 448 L ${px + 12} 434`} fill="none" stroke={PALETTE.crimson} strokeWidth={5} strokeLinecap="round" />
              <path d={`M ${px} 875 L ${px} 832 M ${px - 12} 846 L ${px} 832 L ${px + 12} 846`} fill="none" stroke={PALETTE.crimson} strokeWidth={5} strokeLinecap="round" />
            </g>
          ))}

          {/* 300-Foot Caliper Span Bracket across top */}
          <g opacity={0.7 + 0.3 * clamp01(caliperPop)}>
            <line x1={540 - halfSpan} y1={355} x2={540 + halfSpan} y2={355} stroke={PALETTE.gold} strokeWidth={4} />
            <line x1={540 - halfSpan} y1={335} x2={540 - halfSpan} y2={425} stroke={PALETTE.gold} strokeWidth={4} />
            <line x1={540 + halfSpan} y1={335} x2={540 + halfSpan} y2={425} stroke={PALETTE.gold} strokeWidth={4} />
          </g>

          <HudPill
            cx={540}
            cy={290}
            label="300-FOOT STEEL FACTORY"
            accent={PALETTE.gold}
            pinTo={{ x: 540, y: 355 }}
            scale={0.94 + 0.06 * clamp01(caliperPop)}
          />
          <HudPill
            cx={540}
            cy={965}
            label={squeeze > 0.35 ? "WEDGED IN SOLID ROCK" : "ZERO CLEARANCE"}
            accent={PALETTE.crimson}
            pinTo={{ x: 640, y: 830 }}
          />
        </g>
      );
    }

    // 3: As you chew forward, massive hydraulic jacks push off concrete wall rings behind you.
    case 3: {
      const tChew = at(line, "chew", 0.55);
      const tPush = at(line, "push", 2.45);
      const tRings = at(line, "rings", 3.9);

      const pushCycle = clamp01(0.08 + 0.36 * ramp(sceneTime, 0.25, 2.2) + 0.56 * ramp(sceneTime, tPush - 0.5, 1.35));
      const chewGlow = ramp(sceneTime, tChew, 0.5);
      const shieldShift = interpolate(pushCycle, [0, 1], [0, 56]);
      const ringPop = pop(fps, sceneTime, tRings - 0.25);

      return (
        <g>
          <RockCavernBg />

          {/* Solid rock edges top, bottom, and unbored granite face on right */}
          <rect x={0} y={245} width={1080} height={150} fill="url(#e10GraniteMass)" stroke="#44403c" strokeWidth={4} />
          <rect x={0} y={895} width={1080} height={175} fill="url(#e10GraniteMass)" stroke="#44403c" strokeWidth={4} />
          <path
            d={`M ${922 + shieldShift * 0.7} 395 L 1080 395 L 1080 895 L ${922 + shieldShift * 0.7} 895 Q ${898 + shieldShift * 0.7} 645 ${922 + shieldShift * 0.7} 395 Z`}
            fill="url(#e10GraniteMass)"
            stroke="#57534e"
            strokeWidth={4}
          />

          {/* Left: Stacked Curved Precast Concrete Wall Rings (reaction abutment) */}
          {[0, 1, 2].map((rIdx) => {
            const rx = 45 + rIdx * 82;
            return (
              <g key={rIdx} filter="url(#e10DropShadow)">
                <rect x={rx} y={395} width={76} height={500} rx={8} fill="url(#e10ConcreteV)" stroke="#1e293b" strokeWidth={3} />
                {[470, 580, 690, 800].map((by) => (
                  <circle key={by} cx={rx + 38} cy={by} r={6} fill="#334155" />
                ))}
              </g>
            );
          })}

          {/* Massive Hydraulic Thrust Jacks Pushing Off Concrete Wall Rings -> Right */}
          <HydraulicJack x1={292} y={515} length={270} extRatio={0.28 + 0.72 * pushCycle} h={50} />
          <HydraulicJack x1={292} y={775} length={270} extRatio={0.28 + 0.72 * pushCycle} h={50} />

          {/* Forward-Sliding TBM Shield & Spinning Cutterhead Chewing Rock */}
          <g transform={`translate(${shieldShift}, 0)`}>
            <SideTbmMachine x={525} y={415} w={390} h={460} facing="right" cutterSpin={globalTime * (45 + 35 * chewGlow)} />
          </g>

          {/* Chewing sparks & falling rock fragments at right cutting face */}
          <SparkBurst cx={918 + shieldShift} cy={645} t={globalTime} count={6} color={PALETTE.amber} />

          <HudPill
            cx={225}
            cy={205}
            label="CONCRETE RINGS"
            accent={PALETTE.concreteLight}
            pinTo={{ x: 205, y: 395 }}
            scale={0.95 + 0.05 * clamp01(ringPop)}
          />
          <HudPill
            cx={435}
            cy={985}
            label="HYDRAULIC JACKS"
            accent={PALETTE.gold}
            pinTo={{ x: 425, y: 800 }}
          />
        </g>
      );
    }

    // 4: Each ring locks the tunnel smaller than the drill's own steel shield.
    case 4: {
      const tLocks = at(line, "locks", 0.65);
      const tSmaller = at(line, "smaller", 1.75);
      const tShield = at(line, "shield", 3.2);

      const lockDrop = spring({
        frame: Math.max(0, Math.round((sceneTime - Math.max(0, tLocks - 0.45)) * fps)),
        fps,
        config: { damping: 14, stiffness: 165 },
      });
      const stepFocus = ramp(sceneTime, tSmaller - 0.25, 0.55);
      const shieldPulse = ramp(sceneTime, tShield - 0.5, 0.45);
      const ringSlideX = interpolate(clamp01(lockDrop), [0, 1], [-48, 0]);

      return (
        <g>
          <RockCavernBg />

          {/* Outer rock wall cutaway */}
          <rect x={0} y={240} width={1080} height={115} fill="url(#e10GraniteMass)" />
          <rect x={0} y={935} width={1080} height={145} fill="url(#e10GraniteMass)" />

          {/* Right: Wider Outer Steel Shield (y=355..935, height 580) */}
          <g filter="url(#e10DropShadow)">
            <rect
              x={515}
              y={355}
              width={475}
              height={580}
              rx={18}
              fill="url(#e10TbmSteelV)"
              stroke={PALETTE.cyan}
              strokeWidth={4 + 3 * shieldPulse}
            />
            <rect x={540} y={385} width={420} height={520} rx={12} fill="#0b1322" stroke="#475569" strokeWidth={2.5} />
            {/* Front Cutterface Rim */}
            <rect x={955} y={345} width={42} height={600} rx={10} fill="url(#e10TbmSteelV)" stroke="#94a3b8" strokeWidth={3} />
          </g>

          {/* Left: Thick Concrete Ring Lining Stepping INWARD smaller than Steel Shield */}
          <g transform={`translate(${ringSlideX}, 0)`} filter="url(#e10DropShadow)">
            {/* Top thick concrete ring wall */}
            <rect x={80} y={355} width={465} height={105} rx={8} fill="url(#e10ConcreteV)" stroke="#1e293b" strokeWidth={4} />
            {/* Bottom thick concrete ring wall */}
            <rect x={80} y={830} width={465} height={105} rx={8} fill="url(#e10ConcreteV)" stroke="#1e293b" strokeWidth={4} />
            {/* Inner tunnel void inside concrete rings */}
            <rect x={80} y={460} width={465} height={370} fill="#070b14" />
            {[180, 300, 420].map((sx) => (
              <g key={sx} opacity={0.65}>
                <line x1={sx} y1={355} x2={sx} y2={460} stroke="#0f172a" strokeWidth={4} />
                <line x1={sx} y1={830} x2={sx} y2={935} stroke="#0f172a" strokeWidth={4} />
              </g>
            ))}
          </g>

          {/* Glowing Crimson Collision Step Lip showing why wider shield cannot reverse into narrower concrete ring! */}
          <g opacity={0.4 + 0.6 * Math.max(stepFocus, shieldPulse)}>
            <circle cx={545} cy={408} r={44 + 14 * shieldPulse} fill="url(#e10CrimsonHalo)" />
            <circle cx={545} cy={882} r={44 + 14 * shieldPulse} fill="url(#e10CrimsonHalo)" />
            <line x1={545} y1={355} x2={545} y2={460} stroke={PALETTE.crimson} strokeWidth={7 + 3 * shieldPulse} />
            <line x1={545} y1={830} x2={545} y2={935} stroke={PALETTE.crimson} strokeWidth={7 + 3 * shieldPulse} />
          </g>
          {shieldPulse > 0.2 ? (
            <g>
              <SparkBurst cx={545} cy={408} t={globalTime} count={5} color={PALETTE.crimson} />
              <SparkBurst cx={545} cy={882} t={globalTime + 0.35} count={5} color={PALETTE.crimson} />
            </g>
          ) : null}

          {/* Diameter caliper arrows: Tunnel Inner vs Shield Outer */}
          <g>
            <line x1={260} y1={465} x2={260} y2={825} stroke={PALETTE.gold} strokeWidth={4} />
            <polygon points="260,460 248,484 272,484" fill={PALETTE.gold} />
            <polygon points="260,830 248,806 272,806" fill={PALETTE.gold} />

            <line x1={760} y1={360} x2={760} y2={930} stroke={PALETTE.cyan} strokeWidth={4 + 2 * shieldPulse} />
            <polygon points="760,355 748,379 772,379" fill={PALETTE.cyan} />
            <polygon points="760,935 748,911 772,911" fill={PALETTE.cyan} />
          </g>

          <HudPill
            cx={270}
            cy={210}
            label="TUNNEL: SMALLER"
            accent={PALETTE.gold}
            pinTo={{ x: 260, y: 460 }}
            scale={0.95 + 0.05 * stepFocus}
          />
          <HudPill
            cx={780}
            cy={210}
            label={sceneTime >= tShield ? "SHIELD: WIDER" : "OUTER STEEL SHIELD"}
            accent={PALETTE.cyan}
            pinTo={{ x: 760, y: 355 }}
            scale={0.95 + 0.06 * shieldPulse}
          />
        </g>
      );
    }

    // 5: No reverse gear.
    case 5: {
      const tNo = at(line, "No", 0.1);
      const tReverse = at(line, "reverse", 0.4);
      const tGear = at(line, "gear", 0.85);

      const hit = spring({
        frame: Math.max(0, Math.round((sceneTime - Math.max(0, tReverse - 0.15)) * fps)),
        fps,
        config: { damping: 11, stiffness: 220 },
      });
      const shake = sceneTime >= tReverse ? Math.sin(globalTime * 42) * 3.5 * clamp01(1.3 - (sceneTime - tReverse)) : 0;
      const jamJitter = sceneTime >= tReverse + 0.15 ? Math.abs(Math.sin((sceneTime - tReverse) * 14)) * 10 * clamp01(1.6 - (sceneTime - tReverse)) : 0;
      const handleY = interpolate(clamp01(hit), [0, 1], [437, 682]) - jamJitter;

      return (
        <g>
          <ControlCabBg redGlow={0.28 + 0.18 * clamp01(hit)} />

          {/* Brushed Heavy Steel Gated Transmission / Thrust Console */}
          <g transform={`translate(${shake}, 0)`} filter="url(#e10DropShadow)">
            <rect x={160} y={280} width={760} height={680} rx={36} fill="#111827" stroke="#64748b" strokeWidth={5} />
            <rect x={200} y={320} width={680} height={600} rx={24} fill="#070d18" stroke="#334155" strokeWidth={3} />

            {/* Corner Hex Bolts */}
            {[
              [230, 350],
              [850, 350],
              [230, 890],
              [850, 890],
            ].map(([bx, by], idx) => (
              <circle key={idx} cx={bx} cy={by} r={12} fill="#64748b" stroke="#0f172a" strokeWidth={3} />
            ))}

            {/* Vertical Shift Gate Track */}
            <rect x={496} y={385} width={88} height={470} rx={20} fill="#020617" stroke="#475569" strokeWidth={4} />

            {/* Top Slot: FORWARD (Active Emerald) */}
            <rect x={260} y={395} width={205} height={84} rx={16} fill="rgba(74, 222, 128, 0.14)" stroke={PALETTE.emerald} strokeWidth={3} />
            <text x={362} y={448} textAnchor="middle" fill={PALETTE.emerald} fontSize={36} fontWeight={900} fontFamily={SVG_FONT}>
              FWD
            </text>

            {/* Bottom Slot: REVERSE (Welded Steel Blockade + Hazard Plate + Crisp Red X Badge) */}
            <rect x={260} y={755} width={205} height={84} rx={16} fill="rgba(244, 63, 94, 0.14)" stroke={PALETTE.crimson} strokeWidth={3} />
            <text x={332} y={810} textAnchor="middle" fill={PALETTE.crimson} fontSize={36} fontWeight={900} fontFamily={SVG_FONT} opacity={0.85}>
              REV
            </text>
            {/* Welded steel stopper plate across lower gate */}
            <rect x={476} y={715} width={128} height={135} rx={10} fill="url(#e10HazardStripe)" stroke={PALETTE.crimson} strokeWidth={4} />
            <g stroke={PALETTE.crimson} strokeWidth={8} strokeLinecap="round">
              <line x1={398} y1={779} x2={434} y2={815} />
              <line x1={434} y1={779} x2={398} y2={815} />
            </g>

            {/* Heavy Steel Shifter Track Shaft & Sliding Knurled Grip Jamming into Hazard Stopper */}
            <g>
              <rect x={526} y={425} width={28} height={Math.max(24, handleY - 425)} rx={10} fill="url(#e10TbmSteelH)" stroke="#334155" strokeWidth={2.5} />
              <rect x={516} y={handleY - 22} width={48} height={44} rx={10} fill="url(#e10TbmSteelV)" stroke="#475569" strokeWidth={3} />
              <rect x={450} y={handleY - 32} width={180} height={64} rx={20} fill="url(#e10HydraulicAmber)" stroke="#451a03" strokeWidth={3} />
              <circle cx={540} cy={handleY} r={16} fill="#1e293b" stroke="#cbd5e1" strokeWidth={3} />
            </g>
          </g>

          {sceneTime >= tReverse ? <SparkBurst cx={540} cy={712} t={globalTime} count={7} color={PALETTE.crimson} /> : null}

          <HudPill
            cx={362}
            cy={205}
            label="FORWARD ONLY"
            accent={PALETTE.emerald}
            pinTo={{ x: 362, y: 395 }}
            scale={0.95 + 0.05 * clamp01(pop(fps, sceneTime, tNo))}
          />
          <HudPill
            cx={710}
            cy={1030}
            label={sceneTime >= tGear ? "NO REVERSE GEAR" : "LOCKED OUT"}
            accent={PALETTE.crimson}
            pinTo={{ x: 540, y: 850 }}
          />
        </g>
      );
    }

    // 6: No room to turn [one eighty|180] degrees.
    case 6: {
      const tTurn = at(line, "turn", 0.75);
      const t180 = at(line, "180", 1.15);

      const attempt = spring({
        frame: Math.max(0, Math.round((sceneTime - Math.max(0, tTurn - 0.25)) * fps)),
        fps,
        config: { damping: 12, stiffness: 185 },
      });
      const slam = sceneTime >= t180 - 0.25;
      const tiltDeg = -5.8 * clamp01(attempt) + (slam ? Math.sin(globalTime * 28) * 0.35 : 0);

      return (
        <g>
          <RockCavernBg redAlert={slam ? 0.24 : 0.08} />

          {/* Top-Down Bore Cutaway: Thick Solid Granite Walls Tightly Boxing the 300-ft Steel Drill */}
          <path d="M 0 215 L 1080 215 L 1080 495 Q 540 505 0 492 Z" fill="url(#e10GraniteMass)" stroke="#57534e" strokeWidth={4} />
          <path d="M 0 765 Q 540 755 1080 768 L 1080 1070 L 0 1070 Z" fill="url(#e10GraniteMass)" stroke="#57534e" strokeWidth={4} />

          {/* Dashed Counter-Clockwise 180° Pivot Swing Arcs Colliding Straight Into Solid Granite Walls */}
          <g opacity={0.9}>
            {/* Nose arc swinging upward into top granite wall */}
            <path
              d="M 902 630 A 362 362 0 0 0 845 439"
              fill="none"
              stroke={PALETTE.crimson}
              strokeWidth={7}
              strokeDasharray="15 11"
              strokeLinecap="round"
            />
            <polygon points="832,421 834,462 866,442" fill={PALETTE.crimson} />
            {/* Tail arc swinging downward into bottom granite wall */}
            <path
              d="M 178 630 A 362 362 0 0 0 235 821"
              fill="none"
              stroke={PALETTE.crimson}
              strokeWidth={7}
              strokeDasharray="15 11"
              strokeLinecap="round"
            />
            <polygon points="248,839 246,798 214,818" fill={PALETTE.crimson} />
          </g>

          {/* Rigid 300-ft TBM Machine pivoting counter-clockwise and instantly jamming into rock walls */}
          <g transform={`translate(540, 630) rotate(${tiltDeg}) translate(-540, -630)`}>
            <SideTbmMachine x={180} y={515} w={720} h={230} facing="right" cutterSpin={0} />
          </g>

          {/* Red Collision Starbursts where front-top & rear-bottom edges jam into granite */}
          {slam ? (
            <g>
              <circle cx={875} cy={496} r={54} fill="url(#e10CrimsonHalo)" />
              <circle cx={205} cy={764} r={54} fill="url(#e10CrimsonHalo)" />
              <SparkBurst cx={875} cy={496} t={globalTime} count={6} color={PALETTE.crimson} />
              <SparkBurst cx={205} cy={764} t={globalTime + 0.3} count={6} color={PALETTE.crimson} />
            </g>
          ) : null}

          <HudPill
            cx={255}
            cy={290}
            label="NO ROOM TO TURN"
            accent={PALETTE.gold}
            pinTo={{ x: 255, y: 492 }}
          />
          <HudPill
            cx={780}
            cy={965}
            label="BLOCKED 180° TURN"
            accent={PALETTE.crimson}
            pinTo={{ x: 780, y: 765 }}
          />
        </g>
      );
    }

    // 7: If you tried dragging it back [five miles|5 miles], you'd rip the new subway apart.
    case 7: {
      const tDrag = at(line, "dragging", 0.8);
      const t5Miles = at(line, "miles", 1.85);
      const tRip = at(line, "rip", 3.15);

      const tug = ramp(sceneTime, tDrag - 0.2, 0.8);
      const ripProg = ramp(sceneTime, tRip - 0.25, 0.9);
      const pullJitter = ripProg > 0.05 ? Math.sin(globalTime * 36) * 4 * ripProg : 0;
      const crackAlpha = clamp01(ripProg * 1.3);

      return (
        <g>
          <ConcreteTunnelBg dim={0.22} warmWorklight={0.14} />

          {/* 5-Mile Long Finished Concrete Subway Tunnel Shell extending continuously off left edge */}
          <g transform={`translate(${pullJitter}, 0)`} filter="url(#e10DropShadow)">
            {/* Top & Bottom Finished Concrete Tunnel Arches */}
            <rect x={-20} y={375} width={725} height={110} rx={10} fill="url(#e10ConcreteV)" stroke="#334155" strokeWidth={4} />
            <rect x={-20} y={805} width={725} height={110} rx={10} fill="url(#e10ConcreteV)" stroke="#334155" strokeWidth={4} />
            {/* Tunnel interior */}
            <rect x={-20} y={485} width={725} height={320} fill="#080c16" />
            {/* Tunnel ceiling lights */}
            {[120, 320, 520].map((lx) => (
              <rect key={lx} x={lx} y={486} width={66} height={14} rx={5} fill={PALETTE.gold} opacity={0.75 - 0.3 * crackAlpha} />
            ))}

            {/* Jagged Crimson Fracture Cracks Ripping the Concrete Lining Apart! */}
            {crackAlpha > 0.05 ? (
              <g opacity={crackAlpha}>
                <path d="M 520 375 L 495 425 L 545 450 L 515 485" fill="none" stroke={PALETTE.crimson} strokeWidth={8} strokeLinecap="round" />
                <path d="M 355 375 L 385 430 L 350 455 L 370 485" fill="none" stroke={PALETTE.crimson} strokeWidth={7} strokeLinecap="round" />
                <path d="M 555 805 L 525 850 L 570 885 L 535 915" fill="none" stroke={PALETTE.crimson} strokeWidth={8} strokeLinecap="round" />
                <path d="M 390 805 L 415 860 L 380 885 L 405 915" fill="none" stroke={PALETTE.crimson} strokeWidth={7} strokeLinecap="round" />
                <SmokeWisp x={520} y={415} progress={(globalTime * 0.9) % 1} opacity={0.78} tint="#cbd5e1" />
                <SmokeWisp x={360} y={845} progress={(globalTime * 0.9 + 0.45) % 1} opacity={0.72} tint="#fca5a5" />
              </g>
            ) : null}
          </g>

          {/* Left: Taut Steel Tow Cable Terminated at Shield Shackle Pulling Backward (leftward) */}
          <line x1={-10} y1={645} x2={645 - tug * 28 + pullJitter} y2={645} stroke={tug > 0.3 ? PALETTE.amber : "#94a3b8"} strokeWidth={10} />
          <g opacity={0.55 + 0.45 * tug}>
            {[0, 1, 2].map((idx) => {
              const u = (globalTime * 1.15 + idx * 0.33) % 1;
              const cx = 420 - u * 350;
              return (
                <path
                  key={idx}
                  d={`M ${cx + 24} 618 L ${cx} 645 L ${cx + 24} 672`}
                  fill="none"
                  stroke={PALETTE.gold}
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={clamp01(Math.sin(u * Math.PI) * 1.4)}
                />
              );
            })}
          </g>

          {/* Right: Oversized Steel TBM Shield Wedging & Ripping into Narrow Tunnel */}
          <g transform={`translate(${-tug * 28 + pullJitter}, 0)`}>
            <rect x={627} y={623} width={24} height={44} rx={6} fill="#334155" stroke="#94a3b8" strokeWidth={2.5} />
            <SideTbmMachine x={645} y={355} w={370} h={580} facing="right" cutterSpin={0} />
          </g>

          <HudPill
            cx={255}
            cy={290}
            label={sceneTime >= t5Miles ? "5 MILES BACK" : "TOW CABLE"}
            accent={PALETTE.gold}
            pinTo={{ x: 255, y: 635 }}
          />
          <HudPill
            cx={740}
            cy={1015}
            label={crackAlpha > 0.25 ? "RIPS SUBWAY APART" : "OVERSIZED SHIELD"}
            accent={PALETTE.crimson}
            pinTo={{ x: 540, y: 890 }}
          />
        </g>
      );
    }

    // 8: So how do you get a [thirty foot|30-foot] monster out of the ground?
    case 8: {
      const t30 = at(line, "30-foot", 1.15);
      const tOut = at(line, "out", 2.6);
      const caliperPop = pop(fps, sceneTime, t30 - 0.25);
      const extractTry = ramp(sceneTime, tOut - 0.75, 0.75);
      const arrowTopY = interpolate(extractTry, [0, 1], [535, 295]);
      const xPop = pop(fps, sceneTime, tOut - 0.25, 11, 210);
      const liftAttempt = Math.sin(globalTime * 3.5) * 10 * ramp(sceneTime, tOut - 0.3, 0.5);

      return (
        <g>
          <DeepGroundCityBg />

          {/* Tactile buried overburden rock pockets above entombed TBM */}
          <path d="M 120 340 Q 340 315 540 355 T 960 335 L 950 510 Q 540 535 130 505 Z" fill="#1c1815" opacity={0.55} />
          <ellipse cx={290} cy={430} rx={85} ry={28} fill="#29231f" opacity={0.55} />
          <ellipse cx={810} cy={490} rx={95} ry={30} fill="#29231f" opacity={0.55} />

          {/* Giant 30-foot TBM Monster buried deep below city street (cutter wheel on left, trailing cylindrical steel hull right) */}
          <g transform={`translate(0, ${liftAttempt})`}>
            <g filter="url(#e10DropShadow)">
              <rect x={340} y={595} width={575} height={390} rx={24} fill="url(#e10TbmSteelV)" stroke="#64748b" strokeWidth={4} />
              {[490, 640, 790].map((rx) => (
                <line key={rx} x1={rx} y1={603} x2={rx} y2={977} stroke="#1e293b" strokeWidth={6} opacity={0.72} />
              ))}
              <rect x={440} y={945} width={445} height={16} rx={4} fill="url(#e10HazardStripe)" opacity={0.85} />
            </g>
            <CutterheadWheel cx={340} cy={790} r={195} angleDeg={Math.sin(globalTime * 1.4) * 5} accent={PALETTE.amber} />
          </g>

          {/* Vertical 30-FT Height Caliper on Left */}
          <g opacity={0.55 + 0.45 * clamp01(caliperPop)}>
            <line x1={105} y1={595} x2={105} y2={985} stroke={PALETTE.gold} strokeWidth={5} />
            <line x1={85} y1={595} x2={145} y2={595} stroke={PALETTE.gold} strokeWidth={4} />
            <line x1={85} y1={985} x2={145} y2={985} stroke={PALETTE.gold} strokeWidth={4} />
          </g>

          {/* Dashed Upward Crane Extraction Arrow blocked at solid street crust */}
          <line x1={650} y1={585} x2={650} y2={arrowTopY} stroke={PALETTE.cyan} strokeWidth={6} strokeDasharray="14 10" opacity={0.45 + 0.45 * extractTry} />
          <polygon points={`650,${arrowTopY - 20} 628,${arrowTopY + 17} 672,${arrowTopY + 17}`} fill={PALETTE.cyan} opacity={0.55 + 0.35 * extractTry} />
          {sceneTime >= tOut - 0.25 ? (
            <g
              transform={`translate(650, 269) scale(${0.6 + 0.4 * clamp01(xPop)}) translate(-650, -269)`}
              opacity={clamp01(xPop)}
            >
              <circle cx={650} cy={269} r={34} fill="url(#e10CrimsonHalo)" />
              <g stroke={PALETTE.crimson} strokeWidth={8} strokeLinecap="round">
                <line x1={628} y1={250} x2={672} y2={288} />
                <line x1={672} y1={250} x2={628} y2={288} />
              </g>
            </g>
          ) : null}

          <HudPill
            cx={225}
            cy={435}
            label="30-FOOT MONSTER"
            accent={PALETTE.gold}
            pinTo={{ x: 105, y: 740 }}
            scale={0.95 + 0.05 * clamp01(caliperPop)}
          />
          <HudPill
            cx={760}
            cy={395}
            label="GET IT OUT?"
            accent={PALETTE.cyan}
            pinTo={{ x: 650, y: Math.min(520, arrowTopY + 80) }}
          />
        </g>
      );
    }

    // 9: Here's the twist — when there's no exit shaft, you don't.
    case 9: {
      const tTwist = at(line, "twist", 0.65);
      const tNoShaft = at(line, "exit", 1.75);
      const tDont = at(line, "don't", 2.95);

      const split = spring({
        frame: Math.max(0, Math.round((sceneTime - Math.max(0, tTwist - 0.15)) * fps)),
        fps,
        config: { damping: 18, stiffness: 48 },
      });
      const openOffset = 40 + clamp01(split) * 375;
      const noShaftPop = pop(fps, sceneTime, tNoShaft - 0.25, 11, 210);
      const dontPop = pop(fps, sceneTime, tDont - 0.15, 11, 210);

      return (
        <g>
          <RockCavernBg redAlert={0.22 * clamp01(noShaftPop)} />

          {/* Reveal behind blast shutters: Continuous Solid Granite Roof (NO EXIT SHAFT) directly capping entombed TBM chamber */}
          <g>
            {/* Continuous solid bedrock roof directly above chamber */}
            <rect
              x={175}
              y={240}
              width={730}
              height={245}
              rx={16}
              fill="url(#e10GraniteMass)"
              stroke={sceneTime >= tNoShaft - 0.25 ? PALETTE.crimson : "#57534e"}
              strokeWidth={4}
            />
            {/* Solid entombed bedrock chamber pocket directly below roof */}
            <rect x={175} y={475} width={730} height={390} rx={16} fill="#110f0d" stroke="#44403c" strokeWidth={4} />
            {sceneTime >= tNoShaft - 0.25 ? (
              <g
                transform={`translate(540, 358) scale(${0.65 + 0.35 * clamp01(noShaftPop)}) translate(-540, -358)`}
                opacity={clamp01(noShaftPop)}
              >
                <line x1={485} y1={308} x2={595} y2={408} stroke={PALETTE.crimson} strokeWidth={14} strokeLinecap="round" />
                <line x1={595} y1={308} x2={485} y2={408} stroke={PALETTE.crimson} strokeWidth={14} strokeLinecap="round" />
              </g>
            ) : null}

            {/* Stationary Giant Steel Drill resting permanently inside rock */}
            <SideTbmMachine
              x={210}
              y={505}
              w={660}
              h={330}
              facing="right"
              cutterSpin={0}
              concreteFill={sceneTime >= tDont - 0.2 ? 0.32 * clamp01(dontPop) : 0}
            />
          </g>

          {/* Heavy Armored Steel Blast Shutters Sliding Open Full-Width on "twist" */}
          <g clipPath="url(#e10ShutterBounds)" filter="url(#e10DropShadow)">
            <g transform={`translate(${-openOffset}, 0)`}>
              <rect x={0} y={240} width={540} height={760} rx={12} fill="#1e293b" stroke="#64748b" strokeWidth={4} />
              <rect x={30} y={270} width={480} height={700} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={2} />
              <rect x={524} y={240} width={16} height={760} rx={4} fill="url(#e10TbmSteelV)" />
            </g>
            <g transform={`translate(${openOffset}, 0)`}>
              <rect x={540} y={240} width={540} height={760} rx={12} fill="#1e293b" stroke="#64748b" strokeWidth={4} />
              <rect x={570} y={270} width={480} height={700} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={2} />
              <rect x={540} y={240} width={16} height={760} rx={4} fill="url(#e10TbmSteelV)" />
            </g>
          </g>

          <HudPill
            cx={760}
            cy={175}
            label={sceneTime >= tNoShaft - 0.2 ? "NO EXIT SHAFT" : "WAIT... THE TWIST"}
            accent={PALETTE.crimson}
            pinTo={{ x: 595, y: 315 }}
          />
          <HudPill
            cx={760}
            cy={985}
            label={sceneTime >= tDont - 0.35 ? "YOU LEAVE IT" : "PERMANENT BURIAL"}
            accent={PALETTE.gold}
            pinTo={{ x: 645, y: 835 }}
            scale={0.94 + 0.08 * clamp01(dontPop)}
          />
        </g>
      );
    }

    // 10: Crews with torches strip out salvageable motors, pumps, and wiring.
    case 10: {
      const tTorches = at(line, "torches", 0.55);

      const torchActive = sceneTime >= tTorches - 0.3;
      const hoistLift = ramp(sceneTime, 1.85, 2.1) * 110;
      const pumpPull = ramp(sceneTime, 2.25, 1.9) * 85;
      const wirePull = ramp(sceneTime, 2.55, 1.9) * 75;
      const torchSweep = torchActive ? Math.sin(globalTime * 4.4) * 14 : 0;

      return (
        <g>
          <ControlCabBg />

          {/* Hollowed-Out Interior Ribbed Steel TBM Hull */}
          <rect x={60} y={260} width={960} height={780} rx={28} fill="#0b111c" stroke="#475569" strokeWidth={6} filter="url(#e10DropShadow)" />
          {/* Steel arched ceiling ribs, crane beam & lower steel gantry floor deck */}
          {[220, 420, 620, 820].map((rx) => (
            <rect key={rx} x={rx} y={266} width={22} height={768} fill="#1e293b" opacity={0.65} />
          ))}
          <rect x={85} y={310} width={910} height={24} rx={6} fill="url(#e10HydraulicAmber)" stroke="#451a03" strokeWidth={2.5} />
          <rect x={85} y={902} width={910} height={24} rx={5} fill="#334155" stroke="#64748b" strokeWidth={2.5} />

          {/* Left: Overhead Crane Hook Hoisting Salvaged Copper Electric Motor */}
          <line x1={295} y1={334} x2={295} y2={580 - hoistLift} stroke="#cbd5e1" strokeWidth={7} />
          <rect x={281} y={564 - hoistLift} width={28} height={22} rx={6} fill="#94a3b8" stroke="#1e293b" strokeWidth={2} />
          <g transform={`translate(0, ${-hoistLift})`}>
            <ElectricMotor cx={295} cy={635} w={175} h={115} />
          </g>

          {/* Center: Overhead Crane Cable Rigged to Salvaged Hydraulic Pump Manifold */}
          <line x1={552} y1={334} x2={552} y2={744 - pumpPull} stroke="#cbd5e1" strokeWidth={5.5} />
          <rect x={540} y={730 - pumpPull} width={24} height={18} rx={5} fill="#94a3b8" stroke="#1e293b" strokeWidth={2} />
          <g transform={`translate(0, ${-pumpPull})`} filter="url(#e10DropShadow)">
            <rect x={475} y={777} width={155} height={125} rx={14} fill="url(#e10HydraulicAmber)" stroke="#fde047" strokeWidth={3} />
            <circle cx={552} cy={837} r={28} fill="#0f172a" stroke="#cbd5e1" strokeWidth={3} />
            <rect x={515} y={744} width={24} height={36} rx={4} fill="url(#e10ChromePiston)" />
            <rect x={568} y={744} width={24} height={36} rx={4} fill="url(#e10ChromePiston)" />
          </g>

          {/* Right: Overhead Crane Sling Lifting Bundled Copper Wiring Coil off Deck */}
          <line x1={785 - wirePull * 0.35} y1={334} x2={785 - wirePull * 0.35} y2={714 - wirePull * 0.75} stroke="#cbd5e1" strokeWidth={5.5} />
          <rect x={773 - wirePull * 0.35} y={702 - wirePull * 0.75} width={24} height={18} rx={5} fill="#94a3b8" stroke="#1e293b" strokeWidth={2} />
          <g transform={`translate(${-wirePull * 0.35}, ${-wirePull * 0.75})`} filter="url(#e10DropShadow)">
            <circle cx={785} cy={808} r={82} fill="none" stroke="url(#e10CopperCoil)" strokeWidth={24} />
            <circle cx={785} cy={808} r={54} fill="none" stroke="#fdba74" strokeWidth={10} opacity={0.75} />
          </g>

          {/* Steel mounting bracket being torch-cut free on upper right */}
          <g filter="url(#e10DropShadow)">
            <rect x={710} y={395} width={115} height={38} rx={6} fill="url(#e10TbmSteelV)" stroke="#64748b" strokeWidth={2.5} />
            <line x1={765} y1={395} x2={765} y2={433} stroke={torchActive ? PALETTE.gold : PALETTE.orange} strokeWidth={6} opacity={torchActive ? 0.95 : 0.25} />
          </g>

          {/* Oxy-Acetylene Brass Cutting Torch sweeping along cut seam */}
          <g transform={`translate(${835 + torchSweep * 0.3}, ${515 + torchSweep}) rotate(-35)`} filter="url(#e10DropShadow)">
            <rect x={-16} y={0} width={32} height={155} rx={10} fill="url(#e10BrassBody)" stroke="#422006" strokeWidth={2.5} />
            <polygon points="-10,0 10,0 5,-64 -5,-64" fill="url(#e10CopperCoil)" />
            {torchActive ? (
              <g>
                <circle cx={0} cy={-80} r={46} fill="url(#e10TorchCore)" filter="url(#e10SoftGlow)" />
                <polygon points="-8,-64 8,-64 0,-116" fill="#e0f2fe" />
              </g>
            ) : null}
          </g>
          {torchActive ? (
            <g>
              <SparkBurst cx={765} cy={418 + torchSweep * 0.6} t={globalTime} count={10} color={PALETTE.gold} />
              <SmokeWisp x={755} y={412} progress={(globalTime * 0.95) % 1} opacity={0.8} tint="#cbd5e1" />
            </g>
          ) : null}

          <HudPill
            cx={215}
            cy={200}
            label="MOTORS & PUMPS"
            accent={PALETTE.emerald}
            pinTo={{ x: 235, y: 580 - hoistLift }}
          />
          <HudPill
            cx={785}
            cy={200}
            label="TORCH CUTTING"
            accent={PALETTE.gold}
            pinTo={{ x: 765, y: 435 }}
          />
        </g>
      );
    }

    // 11: They haul the guts out through the finished tunnel on rail cars.
    case 11: {
      const tHaul = at(line, "haul", 0.45);
      const tRail = at(line, "rail", 2.95);
      const rollDist = interpolate(ramp(sceneTime, 0.05, 4.1), [0, 1], [-85, 110]);
      const railPop = pop(fps, sceneTime, tRail - 0.25);

      return (
        <g>
          <ConcreteTunnelBg dim={0.18} warmWorklight={0.28} />

          {/* Finished Precast Circular Tunnel Cross-Section Horizon spanning full width */}
          <rect x={-20} y={240} width={1120} height={110} fill="url(#e10ConcreteV)" stroke="#334155" strokeWidth={4} />
          <rect x={-20} y={350} width={1120} height={590} fill="#090e19" stroke="#334155" strokeWidth={4} />
          {/* Overhead tunnel string lights */}
          {[180, 420, 660, 900].map((lx) => (
            <g key={lx}>
              <rect x={lx - 32} y={356} width={64} height={14} rx={6} fill={PALETTE.gold} />
              <ellipse cx={lx} cy={425} rx={110} ry={65} fill="url(#e10AmberHalo)" opacity={0.18} />
            </g>
          ))}

          {/* Heavy Steel Tunnel Rail Track & Ties at y=885 */}
          <rect x={-20} y={890} width={1120} height={18} fill="url(#e10TbmSteelV)" stroke="#1e293b" strokeWidth={2} />
          <rect x={-20} y={908} width={1120} height={32} fill="#1c1917" />
          {[60, 160, 260, 360, 460, 560, 660, 760, 860, 960].map((tx) => (
            <rect key={tx} x={tx} y={908} width={36} height={18} rx={3} fill="#44403c" />
          ))}

          {/* Rolling Flatbed Mine Rail Cars Loaded with Salvaged TBM Guts */}
          <g transform={`translate(${rollDist}, 0)`}>
            {/* Car 1: Salvaged Electric Motor & Pump Stack */}
            <g filter="url(#e10DropShadow)">
              <rect x={165} y={808} width={340} height={34} rx={8} fill="url(#e10HydraulicAmber)" stroke="#451a03" strokeWidth={3} />
              <circle cx={235} cy={862} r={28} fill="url(#e10TbmSteelH)" stroke="#1e293b" strokeWidth={4} />
              <circle cx={435} cy={862} r={28} fill="url(#e10TbmSteelH)" stroke="#1e293b" strokeWidth={4} />
              <ElectricMotor cx={252} cy={759} w={150} h={98} />
              <rect x={365} y={722} width={115} height={86} rx={10} fill="url(#e10TbmSteelV)" stroke="#475569" strokeWidth={2.5} />
            </g>

            {/* Steel Coupler Bar */}
            <rect x={505} y={818} width={45} height={14} rx={4} fill="#64748b" />

            {/* Car 2: Massive Salvaged Copper Cable Reels & Gearboxes */}
            <g filter="url(#e10DropShadow)">
              <rect x={550} y={808} width={330} height={34} rx={8} fill="url(#e10HydraulicAmber)" stroke="#451a03" strokeWidth={3} />
              <circle cx={620} cy={862} r={28} fill="url(#e10TbmSteelH)" stroke="#1e293b" strokeWidth={4} />
              <circle cx={810} cy={862} r={28} fill="url(#e10TbmSteelH)" stroke="#1e293b" strokeWidth={4} />
              <circle cx={650} cy={731} r={68} fill="#1e293b" stroke="url(#e10CopperCoil)" strokeWidth={18} />
              <circle cx={795} cy={743} r={58} fill="#1e293b" stroke="url(#e10CopperCoil)" strokeWidth={14} />
            </g>
          </g>

          <HudPill
            cx={340}
            cy={185}
            label={sceneTime >= tHaul ? "SALVAGED GUTS" : "STRIPPED PARTS"}
            accent={PALETTE.amber}
            pinTo={{ x: 270 + rollDist, y: 710 }}
          />
          <HudPill
            cx={780}
            cy={1025}
            label="HAULED ON RAIL CARS"
            accent={PALETTE.cyan}
            pinTo={{ x: 740, y: 890 }}
            scale={0.95 + 0.05 * clamp01(railPop)}
          />
        </g>
      );
    }

    // 12: Before stripping it, operators steer the drill slightly off-path into raw rock.
    case 12: {
      const tSteer = at(line, "steer", 1.55);
      const tOffPath = at(line, "off-path", 2.65);

      const steerProg = ramp(sceneTime, Math.max(0.2, tSteer - 1.15), 2.2);
      const steerAngle = interpolate(steerProg, [0, 1], [0, 22]);
      const steerDrop = interpolate(steerProg, [0, 1], [0, 135]);
      const steerAdvance = interpolate(steerProg, [0, 1], [0, 65]);
      const rad = (steerAngle * Math.PI) / 180;
      const sparkX = 565 + steerAdvance + 310 * Math.cos(rad);
      const sparkY = 475 + steerDrop + 310 * Math.sin(rad);

      return (
        <g>
          <RockCavernBg />

          {/* Solid unlined granite rock mass ahead of concrete subway tunnel */}
          <rect x={470} y={255} width={610} height={680} fill="url(#e10GraniteMass)" stroke="#44403c" strokeWidth={4} />

          {/* Finished Precast Concrete Subway Tunnel on Left opening seamlessly into raw rock heading (x=470) */}
          <rect x={-20} y={373} width={492} height={204} fill="#080d17" />
          <rect x={-20} y={355} width={490} height={18} fill="url(#e10ConcreteV)" stroke="#334155" strokeWidth={2} />
          <rect x={-20} y={577} width={490} height={18} fill="url(#e10ConcreteV)" stroke="#334155" strokeWidth={2} />

          {/* Excavated Raw Rock Off-Path Bore Pocket curving smoothly downward as drill steers off-path */}
          <path
            d={`M 465 373 Q ${660 + 25 * steerProg} ${373 + 45 * steerProg} ${895 + 35 * steerProg} ${373 + 255 * steerProg} L ${885 + 25 * steerProg} ${577 + 256 * steerProg} Q 640 ${577 + 195 * steerProg} 485 ${577 + 96 * steerProg} L 465 577 Z`}
            fill="#0d0b0a"
          />
          <path
            d={`M 470 373 Q ${660 + 25 * steerProg} ${373 + 45 * steerProg} ${895 + 35 * steerProg} ${373 + 255 * steerProg} L ${885 + 25 * steerProg} ${577 + 256 * steerProg} Q 640 ${577 + 195 * steerProg} 485 ${577 + 96 * steerProg} L 470 577`}
            fill="none"
            stroke="#57534e"
            strokeWidth={5}
          />

          {/* Straight Planned Subway Path Alignment Guide extending across raw rock */}
          <line x1={470} y1={371} x2={1060} y2={371} stroke={PALETTE.cyan} strokeWidth={3} strokeDasharray="12 12" opacity={0.45} />
          <line x1={470} y1={579} x2={1060} y2={579} stroke={PALETTE.cyan} strokeWidth={3} strokeDasharray="12 12" opacity={0.45} />
          <line x1={30} y1={475} x2={1050} y2={475} stroke={PALETTE.cyan} strokeWidth={5} strokeDasharray="18 14" opacity={0.85} />

          {/* Steering TBM Drill Pivoting Cleanly Off-Path Into Raw Granite Pocket */}
          <g transform={`translate(${565 + steerAdvance}, ${475 + steerDrop}) rotate(${steerAngle}) translate(-565, -475)`}>
            <SideTbmMachine x={475} y={385} w={400} h={180} facing="right" cutterSpin={globalTime * 35} />
          </g>

          {/* Chewing Sparks right at angled cutterhead face chewing raw rock */}
          {steerProg > 0.15 ? <SparkBurst cx={sparkX} cy={sparkY} t={globalTime} count={6} color={PALETTE.amber} /> : null}

          <HudPill
            cx={255}
            cy={245}
            label="SUBWAY PATH"
            accent={PALETTE.cyan}
            pinTo={{ x: 255, y: 475 }}
          />
          <HudPill
            cx={740}
            cy={1015}
            label={sceneTime >= tOffPath ? "STEERED OFF-PATH" : "RAW ROCK POCKET"}
            accent={PALETTE.amber}
            pinTo={{ x: Math.min(840, sparkX - 60), y: Math.min(820, sparkY + 75) }}
          />
        </g>
      );
    }

    // 13: They pump it full of concrete and seal the wall shut.
    case 13: {
      const tPump = at(line, "pump", 0.35);
      const tConcrete = at(line, "concrete", 1.15);
      const tSeal = at(line, "seal", 2.25);

      const fillProg = ramp(sceneTime, tPump, 1.85);
      const fillRatio = 0.18 + 0.82 * fillProg;
      const sealDrop = spring({
        frame: Math.max(0, Math.round((sceneTime - (tSeal - 0.2)) * fps)),
        fps,
        config: { damping: 14, stiffness: 150 },
      });
      const gateDropH = interpolate(clamp01(sealDrop), [0, 1], [0, 330]);
      const isSealed = clamp01(sealDrop) > 0.72;
      const flowShift = (globalTime * 1.8) % 1;
      const poolTopY = 425 + 380 - 8 - (380 - 16) * clamp01(fillRatio);

      return (
        <g>
          <RockCavernBg />

          {/* Hollowed-Out Steel TBM Shell Entombed in Rock Pocket on Right */}
          <SideTbmMachine
            x={355}
            y={425}
            w={625}
            h={380}
            facing="right"
            cutterSpin={0}
            emptyShell
            concreteFill={fillRatio}
          />

          {/* Pouring liquid concrete cascade from grout nozzle into rising pool before wall seals */}
          {!isSealed ? (
            <path
              d={`M 368 468 Q 414 470 422 ${Math.max(480, poolTopY + 10)}`}
              fill="none"
              stroke="url(#e10LiquidCement)"
              strokeWidth={18}
              strokeLinecap="round"
              opacity={0.92}
            />
          ) : null}

          {/* Pressurized Concrete Pump Pipe feeding cleanly through upper concrete bulkhead header */}
          <path
            d="M -20 468 L 368 468"
            fill="none"
            stroke="#334155"
            strokeWidth={42}
            strokeLinecap="round"
          />
          <path
            d="M -20 468 L 368 468"
            fill="none"
            stroke="url(#e10ConcreteH)"
            strokeWidth={22}
            strokeLinecap="round"
          />
          {/* Flowing cement pulses inside hose before bulkhead seals */}
          {!isSealed
            ? [0, 1, 2].map((i) => {
                const u = (flowShift + i * 0.33) % 1;
                return <circle key={i} cx={interpolate(u, [0, 1], [35, 345])} cy={468} r={8.5} fill={PALETTE.cyan} opacity={0.8} />;
              })
            : null}

          {/* Upper Fixed Concrete Header Collar + Lower Sliding Bulkhead Gate Sealing Wall Shut */}
          <g filter="url(#e10DropShadow)">
            {/* Fixed upper header holding pipe valve flange cleanly */}
            <rect
              x={285}
              y={395}
              width={86}
              height={110}
              rx={10}
              fill="url(#e10ConcreteV)"
              stroke={isSealed ? PALETTE.emerald : "#64748b"}
              strokeWidth={4}
            />
            {/* Sliding lower bulkhead slab descending to seal portal shut */}
            {gateDropH > 4 ? (
              <rect
                x={285}
                y={498}
                width={86}
                height={gateDropH + 7}
                rx={10}
                fill="url(#e10ConcreteV)"
                stroke={PALETTE.emerald}
                strokeWidth={4}
              />
            ) : null}
            {/* Steel Grout Port Valve Flange mounted squarely on upper header */}
            <rect x={274} y={442} width={108} height={52} rx={8} fill="#1e293b" stroke={isSealed ? PALETTE.emerald : PALETTE.cyan} strokeWidth={3} />
          </g>

          <HudPill
            cx={225}
            cy={245}
            label={sceneTime >= tConcrete ? "PUMPING CONCRETE" : "GROUT HOSE"}
            accent={PALETTE.cyan}
            pinTo={{ x: 165, y: 455 }}
          />
          <HudPill
            cx={740}
            cy={965}
            label={isSealed ? "WALL SEALED SHUT" : "SEALING POCKET"}
            accent={PALETTE.emerald}
            pinTo={{ x: 330, y: Math.max(505, 505 + gateDropH) }}
          />
        </g>
      );
    }

    // 14: Next time you ride the subway, you're rolling right past its grave.
    default: {
      const tSubway = at(line, "subway", 1.15);
      const tRolling = at(line, "rolling", 2.35);
      const tGrave = at(line, "grave", 3.45);

      const trainX = interpolate(ramp(sceneTime, 0, 4.4), [0, 1], [-180, 310]);
      const gravePulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(globalTime * 4.5));
      const graveReveal = ramp(sceneTime, tGrave - 0.55, 0.7);

      return (
        <g>
          <RockCavernBg />

          {/* Upper Finished Subway Station Tunnel spanning full width (y=290..620) */}
          <rect x={-20} y={290} width={1120} height={330} fill="#0b1322" stroke="url(#e10ConcreteV)" strokeWidth={18} filter="url(#e10DropShadow)" />
          <g clipPath="url(#e10SubwayTubeClip)">
            {/* Overhead bright station fluorescent lights */}
            {[160, 410, 660, 910].map((lx) => (
              <rect key={lx} x={lx - 48} y={306} width={96} height={12} rx={5} fill="#e0f2fe" opacity={0.85} />
            ))}
            {/* Subway steel rails */}
            <rect x={0} y={585} width={1080} height={14} fill="url(#e10TbmSteelV)" />

            {/* Sleek Stainless-Steel Modern Subway Train Rolling Smoothly Past! */}
            <g transform={`translate(${trainX}, 0)`} filter="url(#e10DropShadow)">
              {/* Headlight beam cone extending cleanly past right tunnel edge */}
              <polygon points="814,534 1360,425 1360,595" fill={PALETTE.gold} opacity={0.22} />
              {/* Train Car Body */}
              <rect x={140} y={388} width={685} height={188} rx={24} fill="url(#e10SubwayBody)" stroke="#475569" strokeWidth={3.5} />
              {/* Metallic roof & cyan transit stripe */}
              <rect x={142} y={495} width={681} height={14} fill={PALETTE.cyan} />
              {/* Warm glowing passenger windows */}
              {[185, 295, 405, 515, 625].map((wx) => (
                <rect key={wx} x={wx} y={418} width={84} height={62} rx={10} fill="url(#e10WindowWarm)" stroke="#334155" strokeWidth={2.5} />
              ))}
              {/* Cab windshield & headlight */}
              <rect x={738} y={412} width={68} height={74} rx={12} fill="#0f172a" stroke="#64748b" strokeWidth={2.5} />
              <circle cx={810} cy={534} r={11} fill="#fef08a" filter="url(#e10SoftGlow)" />
              {/* Bogie steel wheels */}
              {[225, 315, 650, 740].map((wx) => (
                <circle key={wx} cx={wx} cy={580} r={16} fill="#334155" stroke="#94a3b8" strokeWidth={3} />
              ))}
            </g>
          </g>

          {/* Dividing Thick Concrete Station Wall Layer */}
          <rect x={-20} y={638} width={1120} height={44} fill="url(#e10ConcreteV)" stroke="#1e293b" strokeWidth={3} />

          {/* Lower Subterranean Pocket: Entombed Concrete-Filled TBM Grave */}
          <g opacity={0.82 + 0.18 * graveReveal}>
            <rect x={205} y={718} width={670} height={314} rx={22} fill="#110f0d" stroke="#57534e" strokeWidth={3.5} />
            <SideTbmMachine x={225} y={735} w={630} h={280} facing="right" cutterSpin={0} emptyShell concreteFill={1} />
            <rect
              x={205}
              y={718}
              width={670}
              height={314}
              rx={22}
              fill="none"
              stroke={PALETTE.amber}
              strokeWidth={3}
              opacity={0.25 + 0.55 * gravePulse * graveReveal}
            />
          </g>

          <HudPill
            cx={255}
            cy={195}
            label={sceneTime >= tRolling ? "ROLLING RIGHT PAST" : sceneTime >= tSubway ? "SUBWAY TUNNEL" : "NEXT RIDE"}
            accent={PALETTE.cyan}
            pinTo={{ x: Math.max(240, Math.min(820, 520 + trainX)), y: 405 }}
          />
          <HudPill
            cx={760}
            cy={1095}
            label={sceneTime >= tGrave - 0.35 ? "ITS SEALED GRAVE" : "BURIED TBM SHELL"}
            accent={PALETTE.amber}
            pinTo={{ x: 645, y: 1032 }}
            scale={0.94 + 0.06 * graveReveal}
          />
        </g>
      );
    }
  }
}

export const EpisodeE10: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
  id: "e10",
  component: EpisodeE10,
  flags: {},
};

export default def;
