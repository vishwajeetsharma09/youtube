import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  amber: "#f59e0b",
  gold: "#fde047",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  orange: "#ea580c",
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
    <linearGradient id="e25Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="55%" stopColor="#0b1730" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e25PadSteel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e25Tank" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="32%" stopColor="#ea580c" />
      <stop offset="68%" stopColor="#c2410c" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="e25Booster" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="30%" stopColor="#f8fafc" />
      <stop offset="70%" stopColor="#e2e8f0" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <linearGradient id="e25Stud" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="28%" stopColor="#f1f5f9" />
      <stop offset="55%" stopColor="#94a3b8" />
      <stop offset="85%" stopColor="#334155" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e25Nut" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="45%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <radialGradient id="e25GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e25GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.92} />
      <stop offset="48%" stopColor="#06b6d4" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e25GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 16 + 76);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-27} width={w} height={54} rx={27} fill="rgba(2, 6, 23, 0.92)" stroke={color} strokeWidth={3} />
      <circle cx={-w / 2 + 26} cy={0} r={7} fill={color} />
      <text x={10} y={8} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={22} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

const HumanScale: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <circle cx={0} cy={-56} r={9} fill="#e2e8f0" />
    <path d="M-12,-44 L12,-44 L9,-18 L-9,-18 Z" fill="#f59e0b" />
    <rect x={-9} y={-18} width={7} height={22} rx={3} fill="#334155" />
    <rect x={2} y={-18} width={7} height={22} rx={3} fill="#334155" />
  </g>
);

const PadTruck: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`}>
    <rect x={-52} y={-28} width={86} height={26} rx={5} fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
    <path d="M34,-24 L54,-24 L62,-10 L62,-2 L34,-2 Z" fill="#f59e0b" />
    <rect x={38} y={-20} width={14} height={9} rx={2} fill="#0ea5e9" />
    <circle cx={-30} cy={0} r={10} fill="#0f172a" stroke="#94a3b8" strokeWidth={3} />
    <circle cx={38} cy={0} r={10} fill="#0f172a" stroke="#94a3b8" strokeWidth={3} />
  </g>
);

const PadBackdrop: React.FC<{ t: number; flameGlow?: number }> = ({ t, flameGlow = 0.5 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e25Sky)" />
    {/* Distant launch tower truss */}
    <g opacity={0.45}>
      <rect x={82} y={190} width={96} height={830} fill="none" stroke="#475569" strokeWidth={5} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path
          key={i}
          d={`M82,${210 + i * 100} L178,${310 + i * 100} M178,${210 + i * 100} L82,${310 + i * 100}`}
          stroke="#475569"
          strokeWidth={3}
        />
      ))}
    </g>
    {/* MLP Steel Deck & Flame Trench */}
    <rect x={0} y={1020} width={1080} height={900} fill="url(#e25PadSteel)" />
    <rect x={0} y={1020} width={1080} height={10} fill="#94a3b8" opacity={0.6} />
    <rect x={320} y={1045} width={440} height={125} rx={12} fill="#020617" stroke="#334155" strokeWidth={4} />
    {/* Hold-down posts */}
    <rect x={375} y={965} width={52} height={60} rx={6} fill="#64748b" stroke="#cbd5e1" strokeWidth={2} />
    <rect x={653} y={965} width={52} height={60} rx={6} fill="#64748b" stroke="#cbd5e1" strokeWidth={2} />
    {/* Ambient flame trench glow */}
    <ellipse
      cx={540}
      cy={1095}
      rx={240 + Math.sin(t * 14) * 18}
      ry={55}
      fill="url(#e25GlowAmber)"
      opacity={flameGlow}
    />
  </g>
);

const ShuttleStack: React.FC<{
  x: number;
  y: number;
  tiltDeg?: number;
  ssmePower?: number;
  srbPower?: number;
  t: number;
}> = ({ x, y, tiltDeg = 0, ssmePower = 0, srbPower = 0, t }) => {
  const flicker = 0.88 + 0.12 * Math.sin(t * 28);
  return (
    <g transform={`translate(${x}, ${y}) rotate(${tiltDeg})`}>
      {/* External Tank */}
      <path d="M-54,-690 Q0,-790 54,-690 L54,-110 L-54,-110 Z" fill="url(#e25Tank)" />
      <rect x={-54} y={-230} width={108} height={14} fill="#7c2d12" />
      {/* Twin Solid Rocket Boosters */}
      {[-124, 124].map((bx, idx) => (
        <g key={idx} transform={`translate(${bx}, 0)`}>
          <path d="M-32,-630 L0,-715 L32,-630 L32,-58 L-32,-58 Z" fill="url(#e25Booster)" />
          <rect x={-32} y={-500} width={64} height={10} fill="#f43f5e" />
          <rect x={-32} y={-200} width={64} height={10} fill="#0f172a" />
          {/* Aft Skirt & Nozzle */}
          <path d="M-36,-58 L36,-58 L42,-6 L-42,-6 Z" fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
          <path d="M-20,-6 L20,-6 L28,28 L-28,28 Z" fill="#334155" />
          {srbPower > 0.05 && (
            <g opacity={srbPower * flicker}>
              <ellipse cx={0} cy={120 * srbPower} rx={48 * srbPower} ry={130 * srbPower} fill="url(#e25GlowAmber)" />
              <path d={`M-24,28 L0,${220 * srbPower} L24,28 Z`} fill="#fef08a" opacity={0.9} />
            </g>
          )}
        </g>
      ))}
      {/* Orbiter */}
      <path d="M0,-540 L26,-430 L96,-195 L96,-130 L-96,-130 L-96,-195 L-26,-430 Z" fill="#f8fafc" stroke="#64748b" strokeWidth={3} />
      <path d="M-24,-430 L0,-535 L24,-430 L28,-130 L-28,-130 Z" fill="#e2e8f0" />
      <path d="M-16,-470 L0,-490 L16,-470 L12,-448 L-12,-448 Z" fill="#0f172a" />
      <path d="M-6,-280 L6,-280 L4,-130 L-4,-130 Z" fill="#334155" />
      {/* SSME Nozzles & Plume */}
      {[-20, 0, 20].map((nx, i) => (
        <path key={i} d={`M${nx - 10},-130 L${nx + 10},-130 L${nx + 14},-104 L${nx - 14},-104 Z`} fill="#1e293b" />
      ))}
      {ssmePower > 0.05 && (
        <g opacity={ssmePower * flicker}>
          <ellipse cx={0} cy={-25} rx={36 * ssmePower} ry={105 * ssmePower} fill="url(#e25GlowCyan)" />
          <path d={`M-22,-104 L0,${70 * ssmePower} L22,-104 Z`} fill="#a5f3fc" opacity={0.85} />
        </g>
      )}
    </g>
  );
};

const HoldDownCutaway: React.FC<{
  x: number;
  y: number;
  scale?: number;
  tension?: number;
  blast?: number;
  split?: number;
  studDrop?: number;
  t: number;
}> = ({ x, y, scale = 1, tension = 0, blast = 0, split = 0, studDrop = 0, t }) => {
  const splitX = split * 72;
  const splitRot = split * 24;
  const studY = studDrop * 135;
  const pulse = 0.55 + 0.45 * Math.sin(t * 14);

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* SRB Skirt Lug & MLP Pedestal Cutaway */}
      <path d="M-210,-160 L-75,-160 L-75,-45 L-210,-45 Z" fill="#cbd5e1" stroke="#475569" strokeWidth={4} />
      <path d="M75,-160 L210,-160 L210,-45 L75,-45 Z" fill="#cbd5e1" stroke="#475569" strokeWidth={4} />
      <rect x={-220} y={85} width={440} height={150} rx={12} fill="#334155" stroke="#64748b" strokeWidth={4} />
      <rect x={-62} y={85} width={124} height={150} fill="#0f172a" />

      {/* 3.5-Inch Threaded Steel Stud */}
      <g transform={`translate(0, ${studY})`}>
        <rect x={-36} y={-245} width={72} height={380} rx={8} fill="url(#e25Stud)" stroke="#1e293b" strokeWidth={3} />
        {[-225, -205, -185, -165, -145, -125].map((ty, i) => (
          <line key={i} x1={-34} y1={ty} x2={34} y2={ty + 8} stroke="#475569" strokeWidth={3} opacity={0.75} />
        ))}
        {/* Tension stress glow */}
        {tension > 0.05 && (
          <g opacity={tension * pulse}>
            <rect x={-44} y={-150} width={88} height={220} rx={14} fill="none" stroke={C.cyan} strokeWidth={5} />
            <path d="M0,-265 L-18,-235 L18,-235 Z" fill={C.cyan} />
            <path d="M0,155 L-18,125 L18,125 Z" fill={C.amber} />
          </g>
        )}
      </g>

      {/* Frangible Nut Halves (Split along V-notches) */}
      <g transform={`translate(${-splitX}, ${-split * 18}) rotate(${-splitRot})`}>
        <path d="M-86,-225 L-3,-225 L-3,-160 L-86,-160 L-96,-192 Z" fill="url(#e25Nut)" stroke="#cbd5e1" strokeWidth={3} />
        <rect x={-78} y={-206} width={28} height={28} rx={4} fill={blast > 0.1 ? C.amber : "#0ea5e9"} />
      </g>
      <g transform={`translate(${splitX}, ${-split * 18}) rotate(${splitRot})`}>
        <path d="M3,-225 L86,-225 L96,-192 L86,-160 L3,-160 Z" fill="url(#e25Nut)" stroke="#cbd5e1" strokeWidth={3} />
        <rect x={50} y={-206} width={28} height={28} rx={4} fill={blast > 0.1 ? C.amber : "#0ea5e9"} />
      </g>

      {/* Twin Pyrotechnic Detonation Shockwaves */}
      {blast > 0.05 && (
        <g opacity={clamp01(blast * 1.4)}>
          <circle cx={-64} cy={-192} r={24 + blast * 95} fill="url(#e25GlowAmber)" />
          <circle cx={64} cy={-192} r={24 + blast * 95} fill="url(#e25GlowAmber)" />
          <circle cx={0} cy={-192} r={18 + blast * 70} fill="url(#e25GlowCrimson)" />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Continuous 8-Scene Cutaway Evolution                                */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const blast = ramp(t, at(line, "blasts", 4.05), 0.35);
  const shatter = ramp(t, at(line, "shatter", 4.54), 0.4);
  const scalePop = pop(fps, t, at(line, "2,000", 1.48));

  return (
    <g>
      <PadBackdrop t={t} flameGlow={0.45 + 0.4 * blast} />
      <ShuttleStack x={420} y={965 - shatter * 18} ssmePower={0.75} srbPower={shatter * 0.4} t={t} />
      <PadTruck x={150} y={1020} />
      <HumanScale x={245} y={1020} scale={1.1} />

      {/* Macro Cutaway Inset on SRB Hold-Down Stud */}
      <g transform="translate(805, 650)">
        <circle cx={0} cy={0} r={225} fill="#091326" stroke={blast > 0.2 ? C.amber : C.cyan} strokeWidth={5} />
        <HoldDownCutaway x={0} y={60} scale={0.78} tension={1 - shatter} blast={blast} split={shatter} t={t} />
      </g>
      <line x1={548} y1={962} x2={610} y2={760} stroke={C.cyan} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />

      <HudPill x={540} y={185} label="2,000 TONS PINNED" color={blast > 0.2 ? C.amber : C.cyan} scale={0.9 + 0.1 * scalePop} />
      <HudPill x={805} y={920} label={shatter > 0.2 ? "TWIN BLAST SHATTER" : "STEEL HOLD-DOWN STUDS"} color={shatter > 0.2 ? C.crimson : C.sky} />
    </g>
  );
};

const Scene1StudTension: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const pushIn = ramp(t, 0.05, 0.7);
  const tension = ramp(t, at(line, "tension", 4.24), 0.5);
  const calPop = pop(fps, t, at(line, "3.5-INCH", 2.0));
  const zoom = lerp(1.0, 1.24, pushIn);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#060d1b" />
      <g transform={`translate(540, 680) scale(${zoom})`}>
        <HoldDownCutaway x={0} y={60} scale={1.35} tension={0.4 + 0.6 * tension} t={t} />
        {/* 3.5-inch caliper dimension */}
        <g transform={`translate(0, -140) scale(${0.85 + 0.15 * calPop})`}>
          <line x1={-48} y1={0} x2={48} y2={0} stroke={C.gold} strokeWidth={4} />
          <line x1={-48} y1={-18} x2={-48} y2={18} stroke={C.gold} strokeWidth={4} />
          <line x1={48} y1={-18} x2={48} y2={18} stroke={C.gold} strokeWidth={4} />
          <rect x={-72} y={-58} width={144} height={42} rx={12} fill="rgba(2,6,23,0.92)" stroke={C.gold} strokeWidth={3} />
          <text x={0} y={-29} textAnchor="middle" fill={C.gold} fontFamily={FONT} fontSize={24} fontWeight={900}>
            3.5 INCH
          </text>
        </g>
      </g>

      <HudPill x={540} y={185} label="3.5-INCH STEEL STUD" color={C.gold} scale={0.9 + 0.1 * calPop} />
      <HudPill x={540} y={1095} label={tension > 0.3 ? "EXTREME TENSILE LOAD" : "SRB AFT SKIRT POCKET"} color={C.cyan} />
    </g>
  );
};

const Scene2StaggeredFire: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const ssmeOn = ramp(t, at(line, "fire", 1.32), 0.4);
  const srbOn = ramp(t, at(line, "ignite", 4.12), 0.45);
  const p = pop(fps, t, at(line, "engines", 0.7));

  return (
    <g>
      <PadBackdrop t={t} flameGlow={0.3 + 0.65 * ssmeOn} />
      <ShuttleStack x={540} y={965} ssmePower={0.35 + 0.75 * ssmeOn} srbPower={srbOn * 0.85} t={t} />
      <HumanScale x={210} y={1020} scale={1.1} />

      {/* Thrust timeline bars inside safe zone */}
      <g transform="translate(815, 520)">
        <rect x={-165} y={-95} width={330} height={190} rx={22} fill="rgba(2,6,23,0.88)" stroke={C.cyan} strokeWidth={3} />
        <text x={0} y={-52} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={22} fontWeight={800}>
          IGNITION SEQUENCE
        </text>
        <text x={-135} y={-5} fill={C.cyan} fontFamily={FONT} fontSize={20} fontWeight={800}>1. MAIN ENGINES</text>
        <rect x={-135} y={10} width={270} height={16} rx={8} fill="#1e293b" />
        <rect x={-135} y={10} width={270 * ssmeOn} height={16} rx={8} fill={C.cyan} />
        <text x={-135} y={55} fill={C.amber} fontFamily={FONT} fontSize={20} fontWeight={800}>2. SIDE BOOSTERS</text>
        <rect x={-135} y={70} width={270} height={16} rx={8} fill="#1e293b" />
        <rect x={-135} y={70} width={270 * srbOn} height={16} rx={8} fill={C.amber} />
      </g>

      <HudPill x={540} y={185} label={srbOn > 0.2 ? "SIDE BOOSTERS IGNITE" : "MAIN ENGINES FIRE FIRST"} color={srbOn > 0.2 ? C.amber : C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

const Scene3UnboltedTip: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tip = ramp(t, at(line, "slam", 2.45), 0.9);
  const p = pop(fps, t, at(line, "off-center", 0.7));
  const tilt = lerp(2, 26, tip);

  return (
    <g>
      <PadBackdrop t={t} flameGlow={0.75} />
      <ShuttleStack x={540} y={965} tiltDeg={tilt} ssmePower={1.0} srbPower={0} t={t} />
      {/* Off-center thrust vector arrow */}
      <g transform={`translate(540, 860) rotate(${tilt})`}>
        <path d="M0,0 L0,-240" stroke={C.crimson} strokeWidth={10} strokeDasharray="16 10" />
        <path d="M0,-270 L-22,-225 L22,-225 Z" fill={C.crimson} />
      </g>
      {tip > 0.35 && (
        <ellipse cx={730} cy={1015} rx={140 * tip} ry={48 * tip} fill="url(#e25GlowCrimson)" />
      )}
      <HudPill x={540} y={185} label="UNBOLTED: OFF-CENTER SLAM" color={C.crimson} scale={0.9 + 0.1 * p} />
      <HudPill x={540} y={1095} label="STUDS PREVENT TIP-OVER" color={C.amber} />
    </g>
  );
};

const Scene4TwangRebound: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const flex = ramp(t, at(line, "flexes", 1.67), 0.75);
  const snap = ramp(t, at(line, "snaps", 3.16), 0.55);
  const p = pop(fps, t, at(line, "vertical", 3.95));
  const tilt = lerp(0, 6.5, flex) * (1 - snap);

  return (
    <g>
      <PadBackdrop t={t} flameGlow={0.65} />
      {/* Vertical reference plumb line */}
      <line x1={540} y1={220} x2={540} y2={980} stroke={C.cyan} strokeWidth={3} strokeDasharray="12 10" opacity={0.7} />
      <ShuttleStack x={540} y={965} tiltDeg={tilt} ssmePower={1.0} srbPower={0} t={t} />
      <HumanScale x={210} y={1020} scale={1.1} />

      <HudPill
        x={540}
        y={185}
        label={snap > 0.4 ? "SNAPS BACK VERTICAL (0°)" : "PINNED FLEX: SHUTTLE TWANG"}
        color={snap > 0.4 ? C.emerald : C.cyan}
        scale={0.9 + 0.1 * p}
      />
      <HudPill x={540} y={1095} label="ELASTIC REBOUND ENERGY" color={C.sky} />
    </g>
  );
};

const Scene5TwinCharges: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const twin = ramp(t, at(line, "twin", 1.33), 0.4);
  const det = ramp(t, at(line, "detonate", 2.38), 0.55);
  const p = pop(fps, t, at(line, "frangible", 4.09));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#060d1b" />
      <HoldDownCutaway x={540} y={760} scale={1.45} tension={0.8 - 0.5 * det} blast={det} split={det * 0.2} t={t} />

      <HudPill
        x={540}
        y={185}
        label={det > 0.2 ? "TWIN CHARGES DETONATE" : "FRANGIBLE NUT CUTAWAY"}
        color={det > 0.2 ? C.amber : C.cyan}
        scale={0.9 + 0.1 * p}
      />
      {twin > 0.2 && (
        <HudPill x={540} y={1095} label="DUAL PYRO CARTRIDGES" color={C.crimson} />
      )}
    </g>
  );
};

const Scene6SplitLiftoff: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const split = ramp(t, at(line, "split", 0.98), 0.45);
  const lift = ramp(t, at(line, "freeing", 2.53), 1.1);
  const p = pop(fps, t, at(line, "milliseconds", 1.55));

  return (
    <g>
      <PadBackdrop t={t} flameGlow={0.5 + 0.5 * lift} />
      <ShuttleStack x={330} y={965 - lift * 290} ssmePower={1.0} srbPower={0.4 + 0.8 * lift} t={t} />
      {/* Macro cutaway showing collars splitting & stud dropping */}
      <g transform="translate(790, 660)">
        <circle cx={0} cy={0} r={220} fill="#091326" stroke={C.amber} strokeWidth={5} />
        <HoldDownCutaway x={0} y={75} scale={0.76} blast={Math.max(0, 1 - lift * 1.4)} split={split} studDrop={split} t={t} />
      </g>

      <HudPill x={540} y={185} label="COLLARS SPLIT IN MILLISECONDS" color={C.amber} scale={0.9 + 0.1 * p} />
      <HudPill x={790} y={920} label={lift > 0.2 ? "STACK FREED · LIFTOFF" : "STUD RETRACTING"} color={C.emerald} />
    </g>
  );
};

const Scene7LoopDebate: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const optExplosive = ramp(t, at(line, "explosive-split", 1.11), 0.4);
  const optClamp = ramp(t, at(line, "mechanical", 3.05), 0.4);
  const p = pop(fps, t, 0.15);

  return (
    <g>
      <PadBackdrop t={t} flameGlow={0.45} />
      <ShuttleStack x={420} y={965} ssmePower={0.75} srbPower={0} t={t} />
      <PadTruck x={150} y={1020} />
      <HumanScale x={245} y={1020} scale={1.1} />

      <g transform="translate(805, 650)">
        <circle cx={0} cy={0} r={225} fill="#091326" stroke={C.cyan} strokeWidth={5} />
        <HoldDownCutaway x={0} y={60} scale={0.78} tension={1} t={t} />
      </g>

      {/* Binary engineering debate cards inside safe zone */}
      <g transform={`translate(275, 330) scale(${0.92 + 0.08 * optExplosive})`}>
        <rect x={-195} y={-44} width={390} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.cyan} strokeWidth={optExplosive > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={26} fontWeight={900}>
          EXPLOSIVE STUDS
        </text>
      </g>

      <g transform={`translate(805, 330) scale(${0.92 + 0.08 * optClamp})`}>
        <rect x={-195} y={-44} width={390} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.crimson} strokeWidth={optClamp > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={26} fontWeight={900}>
          MECHANICAL CLAMPS
        </text>
      </g>

      <HudPill
        x={540}
        y={185}
        label="PICK YOUR LOCK: STUDS OR CLAMPS?"
        color={optClamp > 0.3 ? C.crimson : C.cyan}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE25: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1StudTension t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2StaggeredFire t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3UnboltedTip t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4TwangRebound t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5TwinCharges t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6SplitLiftoff t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopDebate t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e25",
  component: EpisodeE25,
  flags: { progress: true, chapters: true },
};

export default def;
