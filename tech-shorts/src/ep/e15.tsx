import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  bgTop: "#050914",
  bgBot: "#0c1426",
  sky: "#38bdf8",
  cyan: "#22d3ee",
  amber: "#f59e0b",
  orange: "#f97316",
  hot: "#fb923c",
  whiteHot: "#fef08a",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  steel: "#94a3b8",
  carbon: "#1e293b",
};

function ramp(t: number, start: number, dur = 0.35): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

function easeOut(u: number): number {
  const c = clamp01(u);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function pop(fps: number, t: number, triggerSec: number, damping = 13, stiffness = 185): number {
  if (t < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((t - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);

/* ------------------------------------------------------------------ */
/* Shared Gradients, Filters & Reusable Macro Components               */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e15Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#030712" />
      <stop offset="55%" stopColor="#0b1329" />
      <stop offset="100%" stopColor="#162038" />
    </linearGradient>
    <linearGradient id="e15Runway" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="25%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e15Alloy" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f1f5f9" />
      <stop offset="30%" stopColor="#cbd5e1" />
      <stop offset="70%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e15DarkMetal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="50%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <radialGradient id="e15Tire" cx="0.45" cy="0.4" r="0.6">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="55%" stopColor="#111827" />
      <stop offset="100%" stopColor="#030712" />
    </radialGradient>
    <radialGradient id="e15LavaGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef9c3" stopOpacity={0.95} />
      <stop offset="35%" stopColor="#fb923c" stopOpacity={0.8} />
      <stop offset="70%" stopColor="#ea580c" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#ea580c" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e15HotDisc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="30%" stopColor="#ea580c" />
      <stop offset="55%" stopColor="#fde047" />
      <stop offset="80%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="e15CarbonDisc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="35%" stopColor="#334155" />
      <stop offset="65%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#090d16" />
    </linearGradient>
    <linearGradient id="e15Molten" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="45%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#be123c" />
    </linearGradient>
    <filter id="e15Glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="16" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="e15SoftBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" />
    </filter>
  </defs>
);

const HudPill: React.FC<{
  x: number;
  y: number;
  label: string;
  color?: string;
  scale?: number;
}> = ({ x, y, label, color = C.hot, scale = 1 }) => {
  const w = Math.max(220, label.length * 19 + 46);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-30}
        width={w}
        height={60}
        rx={30}
        fill="rgba(2, 6, 23, 0.84)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={10}
        textAnchor="middle"
        fill="#f8fafc"
        fontFamily={FONT}
        fontSize={28}
        fontWeight={800}
        letterSpacing={1.1}
      >
        {label}
      </text>
    </g>
  );
};

const RunwayBackdrop: React.FC<{ speedOffset?: number; heatGlow?: number }> = ({
  speedOffset = 0,
  heatGlow = 0,
}) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e15Sky)" />
    {/* Distant runway lights */}
    {Array.from({ length: 9 }).map((_, i) => {
      const lx = 70 + i * 120;
      return (
        <g key={i} opacity={0.55}>
          <circle cx={lx} cy={955} r={5} fill="#fde047" />
          <circle cx={lx} cy={955} r={16} fill="#f59e0b" opacity={0.22} />
        </g>
      );
    })}
    {/* Runway asphalt */}
    <rect x={0} y={960} width={1080} height={960} fill="url(#e15Runway)" />
    <line x1={0} y1={962} x2={1080} y2={962} stroke="#475569" strokeWidth={4} />
    {/* Moving runway center dashes */}
    {Array.from({ length: 7 }).map((_, i) => {
      const dx = ((i * 220 - (speedOffset % 220)) + 1540) % 1540 - 220;
      return <rect key={i} x={dx} y={1085} width={115} height={14} rx={5} fill="#e2e8f0" opacity={0.35} />;
    })}
    {heatGlow > 0.01 && (
      <ellipse cx={540} cy={1040} rx={420} ry={130} fill="url(#e15LavaGlow)" opacity={heatGlow * 0.55} />
    )}
  </g>
);

const CarbonStack: React.FC<{
  cx: number;
  cy: number;
  heat: number; // 0..1
  clampGap: number; // 0 (clamped) .. 1 (open)
  discCount?: number;
  scale?: number;
}> = ({ cx, cy, heat, clampGap, discCount = 7, scale = 1 }) => {
  const spacing = 22 + clampGap * 16;
  const startX = -((discCount - 1) * spacing) / 2;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {/* Central axle */}
      <rect x={-260} y={-44} width={520} height={88} rx={12} fill="url(#e15Alloy)" stroke="#475569" strokeWidth={3} />
      {heat > 0.15 && (
        <ellipse cx={0} cy={0} rx={210} ry={180} fill="url(#e15LavaGlow)" opacity={heat * 0.85} />
      )}
      {/* Alternating rotor/stator carbon discs */}
      {Array.from({ length: discCount }).map((_, i) => {
        const dx = startX + i * spacing;
        const isRotor = i % 2 === 1;
        const h = isRotor ? 255 : 230;
        return (
          <g key={i} transform={`translate(${dx}, 0)`}>
            <rect
              x={-11}
              y={-h / 2}
              width={22}
              height={h}
              rx={5}
              fill={heat > 0.25 ? "url(#e15HotDisc)" : "url(#e15CarbonDisc)"}
              stroke={heat > 0.4 ? "#fde047" : "#64748b"}
              strokeWidth={2}
              opacity={0.96}
            />
            {heat > 0.3 && (
              <rect
                x={-8}
                y={-h / 2 + 12}
                width={16}
                height={h - 24}
                rx={4}
                fill="#fef08a"
                opacity={(heat - 0.3) * 0.55}
              />
            )}
          </g>
        );
      })}
      {/* Hydraulic torque plate & pistons */}
      <rect
        x={startX - 54}
        y={-155}
        width={34}
        height={310}
        rx={10}
        fill="url(#e15DarkMetal)"
        stroke="#94a3b8"
        strokeWidth={3}
      />
      <rect
        x={-startX + 20}
        y={-155}
        width={34}
        height={310}
        rx={10}
        fill="url(#e15DarkMetal)"
        stroke="#94a3b8"
        strokeWidth={3}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes 0..8                                                         */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tDiscs = at(line, "discs", 7.5);
  const tLava = at(line, "lava", 9.0);
  const cutaway = easeOut(ramp(t, tDiscs - 0.3, 0.7));
  const heat = easeOut(ramp(t, tLava - 0.5, 1.0));
  const tireSpin = (t * 900) % 360;
  const pillPop = pop(fps, t, tDiscs, 12, 190);

  return (
    <g>
      <RunwayBackdrop speedOffset={t * 680} heatGlow={heat * 0.8} />

      {/* Wing & Jet Engine Nacelle (top-left macro context) */}
      <g transform={`translate(${120 - Math.sin(t * 2.5) * 4}, 250)`}>
        <path d="M-120,60 L720,-40 L760,30 L-120,120 Z" fill="url(#e15Alloy)" stroke="#64748b" strokeWidth={3} />
        {/* Turbofan Nacelle */}
        <rect x={80} y={70} width={330} height={195} rx={75} fill="url(#e15Alloy)" stroke="#475569" strokeWidth={4} />
        <ellipse cx={115} cy={167} rx={48} ry={88} fill="#020617" stroke="#cbd5e1" strokeWidth={5} />
        {/* Thrust reverser open gap */}
        <rect x={245} y={70} width={28} height={195} fill="#0f172a" />
        <path d="M245,100 Q175,65 130,30" stroke={C.sky} strokeWidth={6} fill="none" strokeDasharray="14 10" opacity={0.7} />
        <path d="M245,235 Q175,270 130,305" stroke={C.sky} strokeWidth={6} fill="none" strokeDasharray="14 10" opacity={0.7} />
      </g>

      {/* Main Landing Gear Strut */}
      <rect x={515} y={310} width={52} height={470} rx={12} fill="url(#e15Alloy)" stroke="#475569" strokeWidth={4} />
      <rect x={527} y={530} width={28} height={240} rx={8} fill="#e2e8f0" />

      {/* Giant Macro Rubber Tire (400-ton scale) */}
      <g transform="translate(540, 810)">
        <circle cx={0} cy={0} r={240} fill="url(#e15Tire)" stroke="#1e293b" strokeWidth={6} />
        {/* Tire tread rotation markers */}
        {Array.from({ length: 12 }).map((_, i) => {
          const ang = ((i * 30 + tireSpin) * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={Math.cos(ang) * 195}
              y1={Math.sin(ang) * 195}
              x2={Math.cos(ang) * 235}
              y2={Math.sin(ang) * 235}
              stroke="#475569"
              strokeWidth={7}
              strokeLinecap="round"
            />
          );
        })}
        {/* Alloy Wheel Hub */}
        <circle cx={0} cy={0} r={130} fill="url(#e15Alloy)" stroke="#334155" strokeWidth={5} />
        {/* Cutaway X-Ray Window revealing white-hot discs */}
        <g opacity={0.25 + cutaway * 0.75}>
          <circle cx={0} cy={0} r={112} fill="#090d16" stroke={C.orange} strokeWidth={4} />
          <circle cx={0} cy={0} r={104} fill="url(#e15LavaGlow)" opacity={0.45 + heat * 0.55} />
          {[38, 58, 78, 96].map((r, idx) => (
            <circle
              key={idx}
              cx={0}
              cy={0}
              r={r}
              fill="none"
              stroke={heat > 0.4 ? C.whiteHot : C.orange}
              strokeWidth={9}
              strokeDasharray="24 8"
              transform={`rotate(${(idx % 2 === 0 ? 1 : -1) * tireSpin})`}
            />
          ))}
        </g>
        {/* Tire smoke wisps on runway contact */}
        <ellipse cx={-95} cy={225} rx={110} ry={28} fill="#cbd5e1" opacity={0.25} filter="url(#e15SoftBlur)" />
      </g>

      {pillPop > 0.02 && (
        <HudPill x={540} y={440} label="> 1,500°C · NO MELT" color={C.whiteHot} scale={pillPop} />
      )}
    </g>
  );
};

const Scene1PeelHub: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tPeel = at(line, "Peel", 0.2);
  const tClamp = at(line, "clamping", 4.8);
  const peel = easeOut(ramp(t, tPeel, 0.9));
  const clamp = easeOut(ramp(t, tClamp, 0.55));
  const pillPop = pop(fps, t, tClamp, 13, 195);

  return (
    <g>
      <RunwayBackdrop speedOffset={t * 820} heatGlow={0.35 + clamp * 0.4} />

      {/* Outer Tire & Rim halves peeling open */}
      <g transform={`translate(${-peel * 250}, 0)`}>
        <path
          d="M270,380 A260,300 0 0,0 270,980 L360,980 L360,380 Z"
          fill="url(#e15Tire)"
          stroke="#475569"
          strokeWidth={5}
        />
      </g>
      <g transform={`translate(${peel * 250}, 0)`}>
        <path
          d="M810,380 A260,300 0 0,1 810,980 L720,980 L720,380 Z"
          fill="url(#e15Tire)"
          stroke="#475569"
          strokeWidth={5}
        />
      </g>

      {/* Exposed Carbon-Carbon Disc Stack */}
      <CarbonStack cx={540} cy={680} heat={0.25 + clamp * 0.65} clampGap={1 - clamp} discCount={9} scale={1.15} />

      {/* Clamping Hydraulic Force Arrows */}
      <g opacity={0.4 + clamp * 0.6}>
        <path d="M160,680 L280,680 M250,655 L285,680 L250,705" stroke={C.cyan} strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d="M920,680 L800,680 M830,655 L795,680 L830,705" stroke={C.cyan} strokeWidth={10} fill="none" strokeLinecap="round" />
      </g>

      <HudPill x={540} y={290} label="CARBON-CARBON STACK" color={C.sky} />
      {pillPop > 0.02 && <HudPill x={540} y={1020} label="CLAMPING · 160 MPH" color={C.orange} scale={pillPop} />}
    </g>
  );
};

const Scene2FrictionHeat: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSpike = at(line, "spiking", 4.1);
  const heat = easeOut(ramp(t, 0.3, Math.max(2.5, tSpike + 1.2)));
  const tempVal = Math.round(lerp(320, 1540, heat));
  const pillPop = pop(fps, t, tSpike, 12, 180);

  return (
    <g>
      <RunwayBackdrop speedOffset={t * 400} heatGlow={heat} />

      {/* Thermal aura */}
      <circle cx={540} cy={680} r={340} fill="url(#e15LavaGlow)" opacity={0.3 + heat * 0.65} />

      <CarbonStack cx={540} cy={680} heat={0.3 + heat * 0.7} clampGap={0} discCount={9} scale={1.2} />

      {/* Kinetic energy waves slamming into the stack */}
      {Array.from({ length: 6 }).map((_, i) => {
        const y = 520 + i * 64;
        const xShift = ((t * 420 + i * 55) % 240);
        return (
          <g key={i} opacity={0.75}>
            <line x1={60 + xShift} y1={y} x2={150 + xShift} y2={y} stroke={C.crimson} strokeWidth={7} strokeLinecap="round" />
            <line x1={1020 - xShift} y1={y} x2={930 - xShift} y2={y} stroke={C.crimson} strokeWidth={7} strokeLinecap="round" />
          </g>
        );
      })}

      {/* Rising heat shimmer */}
      {Array.from({ length: 7 }).map((_, i) => {
        const rx = 310 + i * 76;
        const ry = 480 - ((t * 180 + i * 60) % 240);
        return (
          <path
            key={i}
            d={`M${rx},${ry} Q${rx - 16},${ry - 35} ${rx},${ry - 70}`}
            stroke={C.whiteHot}
            strokeWidth={5}
            fill="none"
            opacity={heat * 0.7}
            strokeLinecap="round"
          />
        );
      })}

      <HudPill x={540} y={290} label={`400 TONS → ${tempVal}°C`} color={heat > 0.7 ? C.whiteHot : C.orange} />
      {pillPop > 0.02 && <HudPill x={540} y={1025} label="PAST 1,500°C" color={C.crimson} scale={pillPop} />}
    </g>
  );
};

const Scene3SteelVsCarbon: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tLiquefy = at(line, "liquefy", 1.5);
  const tCarbon = at(line, "Carbon", 3.2);
  const melt = easeOut(ramp(t, tLiquefy - 0.3, 1.3));
  const carbonPop = pop(fps, t, tCarbon, 13, 190);

  return (
    <g>
      <RunwayBackdrop speedOffset={0} heatGlow={0.65} />

      {/* Center divider */}
      <line x1={540} y1={180} x2={540} y2={1120} stroke="#475569" strokeWidth={4} strokeDasharray="16 12" />

      {/* LEFT: Steel Brake Liquefying */}
      <g transform="translate(270, 640)">
        <circle cx={0} cy={0} r={175} fill="url(#e15LavaGlow)" opacity={0.55} />
        {/* Sagging steel rotor */}
        <path
          d={`M-125,-125 C125,-125 140,${-20 + melt * 90} 95,${115 + melt * 55} C30,${145 + melt * 70} -70,${135 + melt * 65} -120,${95 + melt * 40} Z`}
          fill="url(#e15Molten)"
          stroke="#fef08a"
          strokeWidth={4}
        />
        <circle cx={0} cy={0} r={46} fill="#0f172a" stroke="#fb923c" strokeWidth={5} />
        {/* Molten drips */}
        {[-65, 0, 55].map((dx, i) => {
          const dy = 130 + ((t * 240 + i * 70) % 210);
          return <ellipse key={i} cx={dx} cy={dy} rx={12} ry={22} fill="url(#e15Molten)" opacity={0.3 + melt * 0.7} />;
        })}
      </g>
      <HudPill x={270} y={320} label="STEEL · MELTS" color={C.crimson} />

      {/* RIGHT: Carbon Disc Intact */}
      <g transform="translate(810, 640)">
        <circle cx={0} cy={0} r={195} fill="url(#e15LavaGlow)" opacity={0.75} />
        <circle cx={0} cy={0} r={145} fill="url(#e15HotDisc)" stroke={C.whiteHot} strokeWidth={5} />
        <circle cx={0} cy={0} r={105} fill="none" stroke="#fef9c3" strokeWidth={4} strokeDasharray="20 10" />
        <circle cx={0} cy={0} r={52} fill="#090d16" stroke="#fbbf24" strokeWidth={4} />
      </g>
      <HudPill x={810} y={320} label="CARBON · SOLID" color={C.emerald} scale={Math.max(0.85, carbonPop)} />
    </g>
  );
};

const Scene4Microscopic: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tLock = at(line, "lock", 4.0);
  const shake = easeOut(ramp(t, 0.3, 1.5));
  const lock = easeOut(ramp(t, tLock - 0.5, 1.0));
  const pillPop = pop(fps, t, tLock, 13, 190);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#040814" />
      <line x1={80} y1={650} x2={1000} y2={650} stroke="#334155" strokeWidth={4} strokeDasharray="14 10" />

      {/* TOP HALF: Metal Atoms Shaking Apart */}
      <g transform="translate(540, 410)">
        {Array.from({ length: 15 }).map((_, i) => {
          const col = (i % 5) - 2;
          const row = Math.floor(i / 5) - 1;
          const jitterX = Math.sin(t * 28 + i * 2.1) * (10 + shake * 26);
          const jitterY = Math.cos(t * 24 + i * 1.7) * (10 + shake * 22);
          const drift = shake * row * 22;
          return (
            <g key={i} transform={`translate(${col * 115 + jitterX}, ${row * 85 + jitterY + drift})`}>
              <circle cx={0} cy={0} r={24} fill="url(#e15Molten)" stroke="#fef08a" strokeWidth={2.5} />
            </g>
          );
        })}
      </g>
      <HudPill x={540} y={205} label="METAL ATOMS · BREAKING" color={C.crimson} />

      {/* BOTTOM HALF: Carbon Fibers Locking Tighter */}
      <g transform={`translate(540, 910) scale(${1 - lock * 0.08}, ${1 - lock * 0.14})`}>
        {Array.from({ length: 7 }).map((_, i) => {
          const y = -130 + i * 44;
          return (
            <g key={i}>
              <line x1={-320} y1={y} x2={320} y2={y + 28} stroke="#475569" strokeWidth={18} strokeLinecap="round" />
              <line x1={-320} y1={y + 28} x2={320} y2={y} stroke={lock > 0.3 ? C.cyan : "#64748b"} strokeWidth={12} strokeLinecap="round" opacity={0.85} />
            </g>
          );
        })}
      </g>
      {/* Compression arrows */}
      <path d={`M540,${695 + lock * 35} L540,${765 + lock * 35}`} stroke={C.emerald} strokeWidth={12} strokeLinecap="round" />
      <path d={`M540,${1125 - lock * 35} L540,${1055 - lock * 35}`} stroke={C.emerald} strokeWidth={12} strokeLinecap="round" />

      {pillPop > 0.02 && (
        <HudPill x={540} y={1090} label="CARBON FIBERS · LOCKED" color={C.emerald} scale={pillPop} />
      )}
    </g>
  );
};

const Scene5StrongerWithHeat: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tStronger = at(line, "stronger", 3.9);
  const heat = easeOut(ramp(t, 0.2, 3.8));
  const boost = pop(fps, t, tStronger, 12, 185);
  const arcLen = Math.round(lerp(180, 660, heat));

  return (
    <g>
      <RunwayBackdrop speedOffset={0} heatGlow={0.4 + heat * 0.6} />

      {/* Macro Carbon Rotor glowing stronger */}
      <g transform="translate(540, 670)">
        <circle cx={0} cy={0} r={290} fill="url(#e15LavaGlow)" opacity={0.35 + heat * 0.65} />
        <circle cx={0} cy={0} r={220} fill="url(#e15HotDisc)" stroke={C.whiteHot} strokeWidth={6} />
        {/* Strength gauge ring around disc */}
        <circle
          cx={0}
          cy={0}
          r={255}
          fill="none"
          stroke={C.emerald}
          strokeWidth={14}
          strokeDasharray={`${arcLen} 1600`}
          strokeLinecap="round"
          transform="rotate(-90)"
        />
        <circle cx={0} cy={0} r={82} fill="#090d16" stroke="#fde047" strokeWidth={5} />
        <text x={0} y={14} textAnchor="middle" fill="#fef08a" fontFamily={FONT} fontSize={40} fontWeight={900}>
          {Math.round(lerp(600, 1550, heat))}°C
        </text>
      </g>

      <HudPill x={540} y={280} label="HEAT ↑  →  GRIP & STRENGTH ↑" color={C.emerald} scale={Math.max(0.92, boost)} />
    </g>
  );
};

const Scene6GigajouleRTO: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tGj = at(line, "1 GJ", 4.1);
  const absorb = easeOut(ramp(t, 0.4, 4.5));
  const gjVal = lerp(0.12, 1.18, absorb).toFixed(2);
  const pillPop = pop(fps, t, tGj, 12, 185);

  return (
    <g>
      <RunwayBackdrop speedOffset={t * 950 * (1 - absorb * 0.7)} heatGlow={0.5 + absorb * 0.5} />

      {/* 4-Wheel Main Landing Gear Bogie (Aborted Takeoff) */}
      <rect x={516} y={240} width={48} height={380} rx={12} fill="url(#e15Alloy)" stroke="#475569" strokeWidth={4} />
      <rect x={250} y={620} width={580} height={42} rx={14} fill="url(#e15DarkMetal)" stroke="#94a3b8" strokeWidth={4} />

      {[320, 760].map((wx, idx) => (
        <g key={idx} transform={`translate(${wx}, 760)`}>
          <circle cx={0} cy={0} r={195} fill="url(#e15Tire)" stroke="#1e293b" strokeWidth={5} />
          <circle cx={0} cy={0} r={112} fill="url(#e15LavaGlow)" opacity={0.6 + absorb * 0.4} />
          <circle cx={0} cy={0} r={86} fill="url(#e15HotDisc)" stroke={C.whiteHot} strokeWidth={4} />
          <ellipse cx={-60} cy={188} rx={90} ry={22} fill="#cbd5e1" opacity={0.35} filter="url(#e15SoftBlur)" />
        </g>
      ))}

      <HudPill x={540} y={290} label="ABORTED TAKEOFF · MAX BRAKE" color={C.crimson} />
      <HudPill x={540} y={1045} label={`${gjVal} GJ ABSORBED`} color={C.whiteHot} scale={Math.max(1, pillPop)} />
    </g>
  );
};

const Scene7ReverseVsWheels: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tWheels = at(line, "wheels", 4.2);
  const pulse = easeOut(ramp(t, tWheels - 0.5, 0.8));
  const pillPop = pop(fps, t, tWheels, 13, 190);

  return (
    <g>
      <RunwayBackdrop speedOffset={t * 500} heatGlow={0.75} />

      {/* Top: Turbofan Reverse Thrust (Air Only) */}
      <g transform="translate(260, 340)">
        <rect x={0} y={0} width={380} height={175} rx={72} fill="url(#e15Alloy)" stroke="#64748b" strokeWidth={4} />
        <ellipse cx={30} cy={87} rx={38} ry={76} fill="#020617" />
        {/* Cyan air streamlines */}
        {[-1, 1].map((dir, i) => (
          <path
            key={i}
            d={`M220,${87 + dir * 70} Q130,${87 + dir * 130} ${30 - ((t * 180) % 60)},${87 + dir * 150}`}
            stroke={C.sky}
            strokeWidth={7}
            fill="none"
            strokeDasharray="16 12"
            opacity={0.75}
          />
        ))}
      </g>
      <HudPill x={730} y={425} label="REVERSE THRUST · AIR" color={C.sky} />

      {/* Bottom: White-Hot Wheel Hub Taking the Hit */}
      <g transform={`translate(540, 815) scale(${1 + pulse * 0.05})`}>
        <circle cx={0} cy={0} r={220} fill="url(#e15Tire)" stroke="#334155" strokeWidth={5} />
        <circle cx={0} cy={0} r={140} fill="url(#e15LavaGlow)" opacity={0.85} />
        <circle cx={0} cy={0} r={105} fill="url(#e15HotDisc)" stroke={C.whiteHot} strokeWidth={5} />
      </g>
      {pillPop > 0.02 && <HudPill x={540} y={1085} label="CARBON TAKES THE HIT" color={C.orange} scale={pillPop} />}
    </g>
  );
};

const Scene8LoopOutro: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tLock = at(line, "locking", 4.6);
  const lock = easeOut(ramp(t, tLock - 0.4, 0.8));
  const touch = easeOut(ramp(t, 0.2, 1.4));
  const wheelY = lerp(740, 810, touch);
  const spin = (t * 720) % 360;
  const pillPop = pop(fps, t, tLock, 13, 190);

  return (
    <g>
      <RunwayBackdrop speedOffset={t * 680} heatGlow={0.85} />

      {/* Strut */}
      <rect x={515} y={240} width={52} height={wheelY - 240} rx={12} fill="url(#e15Alloy)" stroke="#475569" strokeWidth={4} />

      {/* Touchdown Tire + White-Hot Locked Carbon Cutaway */}
      <g transform={`translate(540, ${wheelY})`}>
        <circle cx={0} cy={0} r={240} fill="url(#e15Tire)" stroke="#1e293b" strokeWidth={6} />
        <circle cx={0} cy={0} r={130} fill="url(#e15Alloy)" stroke="#334155" strokeWidth={5} />
        <circle cx={0} cy={0} r={112} fill="#090d16" stroke={C.whiteHot} strokeWidth={4} />
        <circle cx={0} cy={0} r={108} fill="url(#e15LavaGlow)" opacity={0.85} />
        {[38, 58, 78, 96].map((r, idx) => (
          <circle
            key={idx}
            cx={0}
            cy={0}
            r={r}
            fill="none"
            stroke={C.whiteHot}
            strokeWidth={9}
            strokeDasharray="24 8"
            transform={`rotate(${(idx % 2 === 0 ? 1 : -1) * spin * (1 - lock * 0.85)})`}
          />
        ))}
        {touch > 0.5 && (
          <ellipse cx={-95} cy={225} rx={130} ry={30} fill="#e2e8f0" opacity={0.35} filter="url(#e15SoftBlur)" />
        )}
      </g>

      <HudPill x={540} y={420} label="WHITE-HOT CARBON · LOCKED" color={C.whiteHot} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE15: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => (
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <SharedDefs />
          {lineIndex === 0 && <Scene0Hook t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 1 && <Scene1PeelHub t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2FrictionHeat t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3SteelVsCarbon t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4Microscopic t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5StrongerWithHeat t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6GigajouleRTO t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 7 && <Scene7ReverseVsWheels t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 8 && <Scene8LoopOutro t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e15",
  component: EpisodeE15,
  flags: {},
};

export default def;
