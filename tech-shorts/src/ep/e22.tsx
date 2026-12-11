import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  emerald: "#4ade80",
  turfDark: "#15803d",
  amber: "#f59e0b",
  crimson: "#f43f5e",
  violet: "#c084fc",
  steel: "#cbd5e1",
  slate: "#475569",
  white: "#f8fafc",
};

const ramp = (t: number, start: number, dur = 0.35) =>
  clamp01((t - start) / Math.max(0.05, dur));

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);

function pop(fps: number, t: number, triggerSec: number, damping = 13, stiffness = 190): number {
  if (t < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((t - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/* ------------------------------------------------------------------ */
/* Shared Gradients & Reusable Macro Components                        */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e22Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="55%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e22Earth" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1c1917" />
      <stop offset="45%" stopColor="#0c0a09" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e22Turf" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#22c55e" />
      <stop offset="55%" stopColor="#16a34a" />
      <stop offset="100%" stopColor="#14532d" />
    </linearGradient>
    <linearGradient id="e22TurfRot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#a16207" />
      <stop offset="60%" stopColor="#713f12" />
      <stop offset="100%" stopColor="#422006" />
    </linearGradient>
    <linearGradient id="e22Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="45%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e22Concrete" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="50%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e22Soil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#451a03" />
      <stop offset="50%" stopColor="#291206" />
      <stop offset="100%" stopColor="#140903" />
    </linearGradient>
    <linearGradient id="e22UvBeam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e879f9" stopOpacity={0.78} />
      <stop offset="55%" stopColor="#a855f7" stopOpacity={0.34} />
      <stop offset="100%" stopColor="#7e22ce" stopOpacity={0.04} />
    </linearGradient>
    <linearGradient id="e22FloodBeam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f8fafc" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="e22GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e22GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fca5a5" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e22GlowPurple" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#f0abfc" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#a855f7" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
    </radialGradient>
  </defs>
);

const HudPill: React.FC<{ x: number; y: number; label: string; color?: string; scale?: number }> = ({
  x,
  y,
  label,
  color = C.cyan,
  scale = 1,
}) => {
  const w = Math.max(300, label.length * 17 + 72);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-27} width={w} height={54} rx={27} fill="rgba(2, 6, 23, 0.9)" stroke={color} strokeWidth={3} />
      <circle cx={-w / 2 + 26} cy={0} r={7} fill={color} />
      <text x={10} y={8} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={22} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

const HumanScale: React.FC<{ x: number; y: number; scale?: number; vestColor?: string }> = ({
  x,
  y,
  scale = 1,
  vestColor = "#facc15",
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <ellipse cx={0} cy={0} rx={18} ry={6} fill="rgba(0,0,0,0.45)" />
    <rect x={-9} y={-34} width={7} height={34} rx={3} fill="#1e293b" />
    <rect x={2} y={-34} width={7} height={34} rx={3} fill="#1e293b" />
    <rect x={-12} y={-68} width={24} height={36} rx={7} fill={vestColor} stroke="#0f172a" strokeWidth={2} />
    <circle cx={0} cy={-80} r={10} fill="#e2e8f0" />
    <path d="M -12 -82 Q 0 -94 12 -82 Z" fill="#f97316" />
  </g>
);

const StadiumBowl: React.FC<{ t: number; rotFactor?: number; liftY?: number }> = ({
  t,
  rotFactor = 0,
  liftY = 0,
}) => {
  const shimmer = 0.25 + 0.08 * Math.sin(t * 3.2);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Sky)" />
      {/* Stadium upper bowl & floodlight trusses */}
      <path d="M 40 310 Q 540 165 1040 310 L 990 540 Q 540 430 90 540 Z" fill="#1e293b" stroke="#475569" strokeWidth={4} />
      <path d="M 90 390 Q 540 275 990 390" fill="none" stroke="#334155" strokeWidth={10} strokeDasharray="10 8" />
      <path d="M 110 465 Q 540 365 970 465" fill="none" stroke="#334155" strokeWidth={10} strokeDasharray="10 8" />

      {/* Floodlight banks + beams */}
      {[180, 540, 900].map((fx, i) => (
        <g key={i}>
          <polygon points={`${fx - 35},245 ${fx + 35},245 ${fx + 220},880 ${fx - 220},880`} fill="url(#e22FloodBeam)" opacity={shimmer} />
          <rect x={fx - 46} y={222} width={92} height={24} rx={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={3} />
          <circle cx={fx - 22} cy={234} r={6} fill="#fef08a" />
          <circle cx={fx} cy={234} r={6} fill="#fef08a" />
          <circle cx={fx + 22} cy={234} r={6} fill="#fef08a" />
        </g>
      ))}

      {/* Concrete stadium apron */}
      <polygon points="40,560 1040,560 1080,1220 0,1220" fill="url(#e22Concrete)" />

      {/* Hero 10,000-ton Football Pitch Slab */}
      <g transform={`translate(0, ${liftY})`}>
        {/* Heavy steel tray base */}
        <polygon points="86,930 994,930 994,978 86,978" fill="url(#e22Steel)" stroke="#0f172a" strokeWidth={3} />
        {/* Lush green turf perspective */}
        <polygon points="150,590 930,590 994,930 86,930" fill="url(#e22Turf)" stroke="#14532d" strokeWidth={4} />
        {/* Mowed turf stripes */}
        {[0, 1, 2, 3, 4].map((s) => {
          const xTop = 180 + s * 150;
          const xBot = 125 + s * 172;
          return (
            <polygon
              key={s}
              points={`${xTop},590 ${xTop + 75},590 ${xBot + 86},930 ${xBot},930`}
              fill="#15803d"
              opacity={0.34}
            />
          );
        })}
        {/* Rot overlay when covered */}
        {rotFactor > 0.01 && (
          <polygon points="150,590 930,590 994,930 86,930" fill="url(#e22TurfRot)" opacity={rotFactor * 0.9} />
        )}
        {/* White chalk pitch lines */}
        <polygon points="175,606 905,606 960,910 120,910" fill="none" stroke="#f8fafc" strokeWidth={5} opacity={0.92 - rotFactor * 0.45} />
        <line x1={540} y1={606} x2={540} y2={910} stroke="#f8fafc" strokeWidth={5} opacity={0.92 - rotFactor * 0.45} />
        <ellipse cx={540} cy={745} rx={95} ry={46} fill="none" stroke="#f8fafc" strokeWidth={5} opacity={0.92 - rotFactor * 0.45} />
        <polygon points="146,685 255,685 245,820 132,820" fill="none" stroke="#f8fafc" strokeWidth={4} opacity={0.85 - rotFactor * 0.4} />
        <polygon points="825,685 934,685 948,820 835,820" fill="none" stroke="#f8fafc" strokeWidth={4} opacity={0.85 - rotFactor * 0.4} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Individual Scenes (One per line in src/scripts.json["e22"])         */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const coverSlide = ramp(t, at(line, "covering", 4.11), 0.7);
  const rotPulse = ramp(t, at(line, "rots", 4.99), 0.65);
  const pillPop = pop(fps, t, at(line, "10,000-ton", 1.22));
  const panelX = lerp(-960, 0, coverSlide);

  return (
    <g>
      <StadiumBowl t={t} rotFactor={rotPulse} />
      <HumanScale x={145} y={928} scale={1.05} />

      {/* Sliding heavy concert cover panels */}
      {coverSlide > 0.01 && (
        <g transform={`translate(${panelX}, 0)`} opacity={Math.min(1, coverSlide * 2.5)}>
          <polygon points="150,590 930,590 994,930 86,930" fill="#334155" stroke="#94a3b8" strokeWidth={4} opacity={0.92} />
          {[0, 1, 2, 3, 4].map((r) => (
            <line key={r} x1={135 - r * 10} y1={645 + r * 58} x2={945 + r * 10} y2={645 + r * 58} stroke="#1e293b" strokeWidth={4} />
          ))}
        </g>
      )}

      {/* Trapped rot/heat glow */}
      {rotPulse > 0.05 && (
        <ellipse cx={540} cy={800} rx={360} ry={110} fill="url(#e22GlowCrimson)" opacity={rotPulse * 0.72} />
      )}

      <HudPill
        x={540}
        y={168}
        label={rotPulse > 0.35 ? "COVERED TURF ROTS IN DAYS" : "10,000-TON LIVING PITCH"}
        color={rotPulse > 0.35 ? C.crimson : C.emerald}
        scale={0.92 + 0.08 * pillPop}
      />
    </g>
  );
};

const Scene1SuffocatedRoots: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const lockDrop = ramp(t, at(line, "Lock", 0.05), 0.55);
  const heatRise = ramp(t, at(line, "trapped", 2.80), 0.75);
  const wilt = ramp(t, at(line, "suffocates", 3.68), 0.8);
  const pillPop = pop(fps, t, at(line, "heat", 3.36));
  const tileY = lerp(240, 465, lockDrop);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Earth)" />

      {/* Soil & Root Cutaway Cross-Section */}
      <rect x={70} y={590} width={940} height={470} rx={18} fill="url(#e22Soil)" stroke="#57534e" strokeWidth={4} />
      {/* Grass blades crushed under flooring */}
      {Array.from({ length: 34 }).map((_, i) => {
        const gx = 95 + i * 26.5;
        const bend = lockDrop * 18;
        return (
          <path
            key={i}
            d={`M ${gx} 592 Q ${gx + bend * 0.5} 550 ${gx + bend} 532`}
            fill="none"
            stroke={wilt > 0.4 ? "#ca8a04" : "#22c55e"}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}

      {/* Root network */}
      {Array.from({ length: 18 }).map((_, i) => {
        const rx = 115 + i * 50;
        const rootColor = wilt > 0.45 ? "#f43f5e" : "#fde68a";
        return (
          <g key={i} opacity={0.85}>
            <path d={`M ${rx} 592 Q ${rx - 18} 710 ${rx + 12} 840 Q ${rx - 8} 930 ${rx + 16} 1005`} fill="none" stroke={rootColor} strokeWidth={5} />
            <path d={`M ${rx} 650 Q ${rx + 24} 730 ${rx + 8} 810`} fill="none" stroke={rootColor} strokeWidth={3} />
          </g>
        );
      })}

      {/* Trapped rising heat waves */}
      {heatRise > 0.05 && (
        <g opacity={heatRise}>
          <ellipse cx={540} cy={620} rx={420} ry={130} fill="url(#e22GlowCrimson)" opacity={0.68} />
          {[220, 380, 540, 700, 860].map((hx, i) => {
            const wy = 780 - ((t * 95 + i * 45) % 210);
            return (
              <path
                key={i}
                d={`M ${hx} ${wy} Q ${hx - 18} ${wy - 22} ${hx} ${wy - 44} Q ${hx + 18} ${wy - 66} ${hx} ${wy - 88}`}
                fill="none"
                stroke="#fb7185"
                strokeWidth={5}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* Interlocking concert flooring tiles */}
      <g transform={`translate(0, ${tileY})`}>
        {[0, 1, 2, 3].map((idx) => (
          <g key={idx}>
            <rect x={75 + idx * 234} y={0} width={226} height={66} rx={8} fill="url(#e22Steel)" stroke="#0f172a" strokeWidth={3} />
            <circle cx={105 + idx * 234} cy={33} r={6} fill={lockDrop > 0.85 ? C.crimson : C.amber} />
          </g>
        ))}
      </g>

      <HudPill
        x={540}
        y={170}
        label={heatRise > 0.3 ? "TRAPPED HEAT · 0 AIRFLOW" : "LOCKED CONCERT FLOORING"}
        color={heatRise > 0.3 ? C.crimson : C.amber}
        scale={0.92 + 0.08 * pillPop}
      />
    </g>
  );
};

const Scene2ResodCost: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const peel = ramp(t, at(line, "Resodding", 0.05), 1.4);
  const costPop = pop(fps, t, at(line, "costs", 3.41));
  const rollX = lerp(180, 720, peel);
  const dollarVal = Math.round(lerp(45, 380, ramp(t, at(line, "costs", 3.41), 1.1)));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Sky)" />
      {/* Exposed torn sand/soil bed */}
      <rect x={60} y={660} width={960} height={420} rx={20} fill="url(#e22Soil)" stroke="#44403c" strokeWidth={4} />
      <rect x={60} y={660} width={Math.max(40, rollX - 60)} height={46} fill="#78350f" />

      {/* Remaining intact turf to the right of peel */}
      <rect x={rollX} y={625} width={Math.max(0, 1020 - rollX)} height={58} fill="url(#e22Turf)" />

      {/* Giant rolled-up sod cylinder tearing roots */}
      <g transform={`translate(${rollX}, 565)`}>
        <circle cx={0} cy={0} r={96} fill="#3f2712" stroke="#15803d" strokeWidth={12} />
        <circle cx={0} cy={0} r={54} fill="none" stroke="#16a34a" strokeWidth={9} />
        <circle cx={0} cy={0} r={22} fill="#14532d" />
      </g>

      {/* Dangling sheared roots under the torn edge */}
      {Array.from({ length: 10 }).map((_, i) => {
        const rx = 140 + i * 52;
        if (rx > rollX) return null;
        return (
          <path
            key={i}
            d={`M ${rx} 705 Q ${rx + Math.sin(t * 5 + i) * 12} 775 ${rx - 10} 835`}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={4}
            strokeDasharray="8 6"
          />
        );
      })}

      {/* Cost badge anchored to physical scene */}
      <g transform={`translate(540, 330) scale(${0.85 + 0.15 * costPop})`}>
        <rect x={-230} y={-78} width={460} height={156} rx={28} fill="rgba(15, 23, 42, 0.92)" stroke={C.crimson} strokeWidth={4} />
        <text x={0} y={14} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={78} fontWeight={900}>
          ${dollarVal},000+
        </text>
        <text x={0} y={56} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={24} fontWeight={700} letterSpacing={2}>
          PER EVENT RESOD
        </text>
      </g>

      <HudPill x={540} y={168} label="UNSTABLE SHEARED ROOTS" color={C.amber} />
    </g>
  );
};

const Scene3SixTrays: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const sliceProg = ramp(t, at(line, "slice", 1.53), 0.75);
  const splitProg = ramp(t, at(line, "six", 3.16), 0.85);
  const pillPop = pop(fps, t, at(line, "six", 3.16));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Sky)" />

      {/* Hydraulic steel rail tracks underneath */}
      {[370, 540, 710].map((rx, i) => (
        <rect key={i} x={rx - 14} y={240} width={28} height={880} rx={6} fill="url(#e22Steel)" stroke="#0f172a" strokeWidth={3} />
      ))}

      {/* Six 1,500-ton turf trays */}
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const spread = (idx - 2.5) * splitProg * 28;
        const baseY = 275 + idx * 126 + spread;
        return (
          <g key={idx} transform={`translate(0, ${baseY})`}>
            {/* Steel tray chassis */}
            <rect x={135} y={16} width={810} height={92} rx={10} fill="url(#e22Steel)" stroke="#0f172a" strokeWidth={3} />
            {/* Turf strip */}
            <rect x={148} y={6} width={784} height={68} rx={6} fill="url(#e22Turf)" stroke="#14532d" strokeWidth={3} />
            {/* White pitch markings */}
            <line x1={540} y1={6} x2={540} y2={74} stroke="#f8fafc" strokeWidth={4} opacity={0.85} />
            {/* Hydraulic roller wheels */}
            <circle cx={210} cy={108} r={11} fill="#38bdf8" stroke="#0f172a" strokeWidth={3} />
            <circle cx={540} cy={108} r={11} fill="#38bdf8" stroke="#0f172a" strokeWidth={3} />
            <circle cx={870} cy={108} r={11} fill="#38bdf8" stroke="#0f172a" strokeWidth={3} />
            {/* Glowing laser/rail slice line */}
            {sliceProg > 0.05 && idx < 5 && (
              <rect x={125} y={114} width={830 * sliceProg} height={6} rx={3} fill={C.cyan} opacity={0.85} />
            )}
          </g>
        );
      })}

      <HudPill
        x={540}
        y={168}
        label={splitProg > 0.2 ? "6 × 1,500-TON STEEL TRAYS" : "HYDRAULIC RAIL SLICING"}
        color={C.cyan}
        scale={0.92 + 0.08 * pillPop}
      />
    </g>
  );
};

const Scene4VaultStack: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const stackProg = ramp(t, at(line, "stack", 0.33), 1.4);
  const pillPop = pop(fps, t, at(line, "30-meter", 1.39));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Earth)" />

      {/* Ground level concrete slab */}
      <rect x={0} y={240} width={1080} height={54} fill="url(#e22Concrete)" stroke="#64748b" strokeWidth={3} />

      {/* 30m Underground Vault Walls */}
      <rect x={140} y={294} width={800} height={830} fill="#090d16" stroke="#475569" strokeWidth={6} />
      {/* Vertical elevator guide columns */}
      <rect x={185} y={294} width={28} height={830} fill="url(#e22Steel)" />
      <rect x={867} y={294} width={28} height={830} fill="url(#e22Steel)" />

      {/* Depth gauge along left side */}
      <line x1={88} y1={294} x2={88} y2={1110} stroke={C.cyan} strokeWidth={4} strokeDasharray="10 10" />
      <text x={88} y={330} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={22} fontWeight={800}>0m</text>
      <text x={88} y={1100} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={22} fontWeight={800}>-30m</text>

      {/* 6 Stacked Tray Shelves */}
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const targetY = 345 + idx * 124;
        const dropOffset = idx === 0 ? lerp(-110, 0, stackProg) : 0;
        return (
          <g key={idx} transform={`translate(0, ${targetY + dropOffset})`}>
            <rect x={225} y={38} width={630} height={36} rx={6} fill="url(#e22Steel)" stroke="#0f172a" strokeWidth={2} />
            <rect x={235} y={20} width={610} height={22} rx={4} fill="url(#e22Turf)" />
            <rect x={245} y={0} width={590} height={8} rx={4} fill="#a855f7" opacity={0.75} />
          </g>
        );
      })}

      {/* Human scale technician on catwalk */}
      <HumanScale x={820} y={345} scale={0.75} />

      <HudPill
        x={540}
        y={168}
        label="30M UNDERGROUND VAULT · 6 STORIES"
        color={C.cyan}
        scale={0.92 + 0.08 * pillPop}
      />
    </g>
  );
};

const Scene5PurpleLeds: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const blast = ramp(t, at(line, "blast", 1.29), 0.5);
  const pillPop = pop(fps, t, at(line, "Purple", 0.05));
  const pulse = 0.88 + 0.12 * Math.sin(t * 7);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#070412" />

      {/* Vault ceiling & steel tray bed */}
      <rect x={60} y={260} width={960} height={40} rx={8} fill="url(#e22Steel)" />

      {/* Purple LED Light Cones */}
      {blast > 0.05 &&
        [210, 430, 650, 870].map((lx, i) => (
          <g key={i} opacity={blast * pulse}>
            <polygon points={`${lx - 75},360 ${lx + 75},360 ${lx + 190},890 ${lx - 190},890`} fill="url(#e22UvBeam)" />
            <ellipse cx={lx} cy={875} rx={130} ry={42} fill="url(#e22GlowPurple)" opacity={0.65} />
          </g>
        ))}

      {/* Suspended LED Rigs */}
      {[210, 430, 650, 870].map((lx, i) => (
        <g key={i}>
          <line x1={lx - 45} y1={300} x2={lx - 45} y2={342} stroke="#94a3b8" strokeWidth={4} />
          <line x1={lx + 45} y1={300} x2={lx + 45} y2={342} stroke="#94a3b8" strokeWidth={4} />
          <rect x={lx - 82} y={342} width={164} height={24} rx={6} fill="#334155" stroke="#cbd5e1" strokeWidth={2} />
          <rect x={lx - 70} y={362} width={140} height={8} rx={4} fill="#f0abfc" />
        </g>
      ))}

      {/* Buried grass tray thriving in purple light */}
      <rect x={70} y={880} width={940} height={160} rx={12} fill="url(#e22Soil)" stroke="#475569" strokeWidth={4} />
      <rect x={70} y={850} width={940} height={42} fill="url(#e22Turf)" />
      {Array.from({ length: 36 }).map((_, i) => {
        const bx = 92 + i * 25.5;
        const sway = Math.sin(t * 3 + i * 0.5) * 5;
        return (
          <path
            key={i}
            d={`M ${bx} 855 Q ${bx + sway} 810 ${bx + sway * 1.4} 785`}
            fill="none"
            stroke="#4ade80"
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}

      {/* Floating photosynthesis sparkles */}
      {blast > 0.2 &&
        Array.from({ length: 12 }).map((_, i) => {
          const px = 140 + ((i * 79) % 800);
          const py = 820 - ((t * 55 + i * 48) % 240);
          return <circle key={i} cx={px} cy={py} r={5} fill="#e879f9" opacity={0.75 * blast} />;
        })}

      <HudPill x={540} y={168} label="PURPLE LED GROW RIGS" color={C.violet} scale={0.92 + 0.08 * pillPop} />
    </g>
  );
};

const Scene6MistAndAir: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const mist = ramp(t, at(line, "Misting", 0.05), 0.55);
  const air = ramp(t, at(line, "forced", 2.47), 0.65);
  const pillPop = pop(fps, t, at(line, "breathing", 4.0));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Earth)" />

      {/* Overhead misting pipe & nozzles */}
      <rect x={80} y={290} width={920} height={18} rx={9} fill="url(#e22Steel)" />
      {[210, 430, 650, 870].map((nx, i) => (
        <g key={i}>
          <rect x={nx - 10} y={308} width={20} height={26} rx={4} fill="#fbbf24" />
          {/* Fine water mist droplets */}
          {mist > 0.05 &&
            Array.from({ length: 7 }).map((_, d) => {
              const dy = 345 + ((t * 220 + d * 42 + i * 25) % 265);
              const dx = nx + (d - 3) * 18;
              return <circle key={d} cx={dx} cy={dy} r={4.5} fill="#7dd3fc" opacity={0.82 * mist} />;
            })}
        </g>
      ))}

      {/* Perforated Tray Soil & Root Zone */}
      <rect x={90} y={615} width={900} height={275} rx={12} fill="url(#e22Soil)" stroke="#64748b" strokeWidth={4} />
      <rect x={90} y={592} width={900} height={32} fill="url(#e22Turf)" />
      {Array.from({ length: 16 }).map((_, i) => {
        const rx = 135 + i * 54;
        return (
          <path
            key={i}
            d={`M ${rx} 624 Q ${rx - 14} 725 ${rx + 10} 855`}
            fill="none"
            stroke={air > 0.3 ? "#fef08a" : "#cbd5e1"}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      })}

      {/* Perforated steel floor */}
      <rect x={90} y={888} width={900} height={30} rx={6} fill="url(#e22Steel)" />

      {/* Forced air blowers pushing oxygen upward */}
      {air > 0.05 &&
        [200, 370, 540, 710, 880].map((ax, i) => {
          const ay = 1040 - ((t * 170 + i * 65) % 360);
          return (
            <g key={i} opacity={air}>
              <ellipse cx={ax} cy={980} rx={55} ry={28} fill="url(#e22GlowCyan)" opacity={0.45} />
              <path
                d={`M ${ax} ${ay} L ${ax} ${ay - 85}`}
                stroke={C.cyan}
                strokeWidth={7}
                strokeLinecap="round"
                opacity={0.85}
              />
              <polygon points={`${ax - 12},${ay - 75} ${ax + 12},${ay - 75} ${ax},${ay - 102}`} fill={C.cyan} />
            </g>
          );
        })}

      <HudPill
        x={540}
        y={168}
        label={air > 0.25 ? "MIST + FORCED O2 AIRFLOW" : "AUTOMATED SOIL MISTING"}
        color={C.cyan}
        scale={0.92 + 0.08 * pillPop}
      />
    </g>
  );
};

const Scene7AboveAndBelow: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const nflShift = ramp(t, at(line, "NFL", 2.92), 0.55);
  const pillPop = pop(fps, t, at(line, "slab", 0.87));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e22Sky)" />

      {/* TOP HALF: Concrete surface hosting concerts / NFL */}
      <rect x={0} y={595} width={1080} height={52} fill="url(#e22Concrete)" stroke="#94a3b8" strokeWidth={3} />

      {/* Rock concert stage vs NFL field overlay */}
      {nflShift < 0.5 ? (
        <g opacity={1 - nflShift * 2}>
          <polygon points="180,260 540,595 250,595" fill="url(#e22GlowPurple)" opacity={0.65} />
          <polygon points="900,260 540,595 830,595" fill="url(#e22GlowCyan)" opacity={0.65} />
          <rect x={310} y={470} width={460} height={125} rx={10} fill="#1e293b" stroke="#c084fc" strokeWidth={4} />
          <text x={540} y={546} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={36} fontWeight={900} letterSpacing={3}>
            ROCK CONCERT
          </text>
        </g>
      ) : (
        <g opacity={(nflShift - 0.5) * 2}>
          <rect x={140} y={548} width={800} height={47} rx={6} fill="#334155" stroke="#f8fafc" strokeWidth={3} />
          {/* Goalpost */}
          <line x1={540} y1={595} x2={540} y2={480} stroke="#facc15" strokeWidth={10} />
          <line x1={430} y1={480} x2={650} y2={480} stroke="#facc15" strokeWidth={10} />
          <line x1={430} y1={480} x2={430} y2={330} stroke="#facc15" strokeWidth={8} />
          <line x1={650} y1={480} x2={650} y2={330} stroke="#facc15" strokeWidth={8} />
        </g>
      )}

      {/* BOTTOM HALF: Safe underground vault under the concrete slab */}
      <rect x={0} y={647} width={1080} height={540} fill="#070412" />
      <rect x={140} y={675} width={800} height={445} rx={12} fill="#0b0618" stroke="#475569" strokeWidth={5} />
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <g key={idx} transform={`translate(0, ${700 + idx * 66})`}>
          <rect x={210} y={24} width={660} height={22} rx={4} fill="url(#e22Steel)" />
          <rect x={220} y={10} width={640} height={15} rx={3} fill="url(#e22Turf)" />
          <rect x={230} y={0} width={620} height={5} fill="#e879f9" opacity={0.8} />
        </g>
      ))}

      <HudPill x={540} y={168} label="30M BELOW: LIVING GRASS" color={C.emerald} scale={0.92 + 0.08 * pillPop} />
    </g>
  );
};

const Scene8LoopFinale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const liftProg = ramp(t, at(line, "raise", 1.58), 1.4);
  const choicePop = pop(fps, t, at(line, "prefer", 2.72));
  const liftY = lerp(240, 0, liftProg);

  return (
    <g>
      <StadiumBowl t={t} liftY={liftY} />
      <HumanScale x={145} y={928 + liftY} scale={1.05} />

      {/* Hydraulic lift pistons pushing pitch up to match Frame 0 */}
      {liftProg < 0.98 &&
        [240, 540, 840].map((px, i) => (
          <rect
            key={i}
            x={px - 22}
            y={978 + liftY}
            width={44}
            height={Math.max(0, 260 - liftY)}
            fill="url(#e22Steel)"
            stroke="#0f172a"
            strokeWidth={3}
          />
        ))}

      <HudPill
        x={540}
        y={168}
        label={liftProg > 0.55 ? "BURIED GRASS vs FAKE TURF?" : "HYDRAULIC LIFTS RAISING PITCH"}
        color={liftProg > 0.55 ? C.cyan : C.emerald}
        scale={0.92 + 0.08 * choicePop}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE22: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1SuffocatedRoots t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2ResodCost t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3SixTrays t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4VaultStack t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5PurpleLeds t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6MistAndAir t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 7 && <Scene7AboveAndBelow t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 8 && <Scene8LoopFinale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e22",
  component: EpisodeE22,
  flags: { progress: true, chapters: true },
};

export default def;
