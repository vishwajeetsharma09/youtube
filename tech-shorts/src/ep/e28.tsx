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
  orange: "#fb923c",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  steel: "#cbd5e1",
  slate: "#475569",
  white: "#f8fafc",
  magenta: "#e879f9",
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
/* Shared Gradients & Reusable 3D Cutaway Primitives                   */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e28CrustBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050814" />
      <stop offset="35%" stopColor="#121826" />
      <stop offset="72%" stopColor="#1e1517" />
      <stop offset="100%" stopColor="#26120e" />
    </linearGradient>
    <linearGradient id="e28Steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="28%" stopColor="#cbd5e1" />
      <stop offset="56%" stopColor="#64748b" />
      <stop offset="85%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e28HotSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="32%" stopColor="#fdba74" />
      <stop offset="60%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e28Tungsten" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="40%" stopColor="#94a3b8" />
      <stop offset="70%" stopColor="#475569" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e28Borehole" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="50%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e28Beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0} />
      <stop offset="30%" stopColor="#22d3ee" stopOpacity={0.55} />
      <stop offset="50%" stopColor="#f8fafc" stopOpacity={0.95} />
      <stop offset="70%" stopColor="#e879f9" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#e879f9" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="e28HeatGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.9} />
      <stop offset="40%" stopColor="#f97316" stopOpacity={0.48} />
      <stop offset="75%" stopColor="#dc2626" stopOpacity={0.18} />
      <stop offset="100%" stopColor="#dc2626" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e28PlasmaGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="35%" stopColor="#67e8f9" stopOpacity={0.65} />
      <stop offset="70%" stopColor="#c084fc" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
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
      <text x={10} y={8} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={21} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

/** Continuous 3D Granite Strata & Borehole Cutaway Backdrop */
const BoreholeCutaway: React.FC<{
  t: number;
  wallHalfW?: number;
  heat?: number;
  crush?: number;
  vitrified?: number;
}> = ({ t, wallHalfW = 190, heat = 0.25, crush = 0, vitrified = 0 }) => {
  const leftWall = 540 - wallHalfW + crush * 76;
  const rightWall = 540 + wallHalfW - crush * 76;
  const rockColor = heat > 0.65 ? "#431407" : "#1e293b";
  const seamColor = heat > 0.55 ? C.orange : "#334155";

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e28CrustBg)" />
      {/* Granite strata layers on left and right */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const y = 180 + i * 165;
        const wave = Math.sin(i * 1.4 + crush * 2) * (14 + crush * 22);
        return (
          <g key={i} opacity={0.55}>
            <path
              d={`M0,${y} Q${leftWall * 0.5},${y + wave} ${leftWall},${y + 12} L${leftWall},${y + 135} L0,${y + 135} Z`}
              fill={rockColor}
              stroke={seamColor}
              strokeWidth={2}
              strokeOpacity={0.35 + heat * 0.4}
            />
            <path
              d={`M${rightWall},${y + 12} Q${(rightWall + 1080) * 0.5},${y - wave} 1080,${y} L1080,${y + 135} L${rightWall},${y + 135} Z`}
              fill={rockColor}
              stroke={seamColor}
              strokeWidth={2}
              strokeOpacity={0.35 + heat * 0.4}
            />
          </g>
        );
      })}
      {/* Borehole shaft cavity */}
      <rect x={leftWall} y={140} width={rightWall - leftWall} height={1060} fill="url(#e28Borehole)" />
      {/* Borehole edge rim + optional vitrified glass liner */}
      <line x1={leftWall} y1={140} x2={leftWall} y2={1200} stroke={vitrified > 0.3 ? C.cyan : seamColor} strokeWidth={4 + vitrified * 4} opacity={0.85} />
      <line x1={rightWall} y1={140} x2={rightWall} y2={1200} stroke={vitrified > 0.3 ? C.cyan : seamColor} strokeWidth={4 + vitrified * 4} opacity={0.85} />
      {/* Ambient rising heat particles along walls */}
      {heat > 0.15 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const py = 1120 - ((t * (130 + i * 25) + i * 160) % 920);
          const side = i % 2 === 0 ? leftWall + 18 : rightWall - 18;
          return <circle key={i} cx={side} cy={py} r={4 + (i % 3) * 2} fill={C.orange} opacity={0.45 * heat} />;
        })}
    </g>
  );
};

/** 1.8m Human Engineer Scale Cue (recognizable in <1s) */
const HumanScaleCue: React.FC<{ x: number; y: number; label?: string }> = ({ x, y, label = "1.8 m" }) => (
  <g transform={`translate(${x}, ${y})`}>
    {/* Hardhat + torso + legs */}
    <circle cx={0} cy={-44} r={9} fill={C.amber} />
    <path d="M-11,-44 Q0,-56 11,-44 Z" fill={C.white} />
    <rect x={-9} y={-33} width={18} height={28} rx={6} fill="#38bdf8" stroke={C.white} strokeWidth={1.5} />
    <rect x={-8} y={-5} width={7} height={26} rx={3} fill="#1e293b" />
    <rect x={1} y={-5} width={7} height={26} rx={3} fill="#1e293b" />
    {/* Scale bracket */}
    <line x1={22} y1={-52} x2={22} y2={21} stroke={C.cyan} strokeWidth={2} />
    <line x1={16} y1={-52} x2={28} y2={-52} stroke={C.cyan} strokeWidth={2} />
    <line x1={16} y1={21} x2={28} y2={21} stroke={C.cyan} strokeWidth={2} />
    <text x={34} y={-10} fill={C.cyan} fontFamily={FONT} fontSize={20} fontWeight={800}>
      {label}
    </text>
  </g>
);

/** Reusable 3D Tungsten-Carbide Tricone Drill Bit */
const TungstenDrillBit: React.FC<{
  x: number;
  y: number;
  t: number;
  hot?: number;
  twist?: number;
  scale?: number;
}> = ({ x, y, t, hot = 0, twist = 0, scale = 1 }) => {
  const spin = Math.sin(t * 18) * 10;
  const pipeFill = hot > 0.5 ? "url(#e28HotSteel)" : "url(#e28Steel)";
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Drill collar / pipe above bit (warps if twist > 0) */}
      <path
        d={`M${-46 + twist * 18},-420 C${-46 - twist * 38},-280 ${-46 + twist * 42},-150 -52,0 L52,0 C${46 + twist * 42},-150 ${46 - twist * 38},-280 ${46 + twist * 18},-420 Z`}
        fill={pipeFill}
        stroke={hot > 0.5 ? C.orange : C.steel}
        strokeWidth={3}
      />
      {/* Helical torque flutes */}
      {[-340, -240, -140].map((fy, idx) => (
        <path
          key={idx}
          d={`M${-44 + Math.sin(t * 8 + idx) * 6},${fy} Q0,${fy + 22 + twist * 20} ${44 - Math.sin(t * 8 + idx) * 6},${fy + 4}`}
          fill="none"
          stroke={hot > 0.5 ? "#fde047" : "#0f172a"}
          strokeWidth={4}
          opacity={0.55}
        />
      ))}
      {/* Bit body crown */}
      <path d="M-74,0 L74,0 L92,70 L-92,70 Z" fill="url(#e28Tungsten)" stroke={C.steel} strokeWidth={3} />
      {/* 3 Tungsten-Carbide Roller Cones */}
      {[-60, 0, 60].map((cx, i) => (
        <g key={i} transform={`translate(${cx + (i === 1 ? spin * 0.4 : 0)}, 92)`}>
          <polygon points="-32,-22 32,-22 18,48 -18,48" fill="url(#e28Tungsten)" stroke={C.cyan} strokeWidth={2} />
          {/* Carbide teeth */}
          {[-18, -6, 6, 18].map((tx, ti) => (
            <circle key={ti} cx={tx} cy={12 + ((ti + Math.floor(t * 14)) % 3) * 10} r={5} fill={hot > 0.5 ? C.amber : C.white} />
          ))}
        </g>
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 8 Continuous 3D Cutaway Scenes                                      */
/* ------------------------------------------------------------------ */

/** Line 0: Hook — Tungsten bit chews granite 12 km down until 350°C softens steel */
const Scene0Hook: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const t350 = at(line, "350", 4.3);
  const heat = ramp(t, t350 - 0.3, 0.9);
  const tempVal = Math.round(lerp(180, 350, heat));
  const p = pop(fps, t, 0.05);
  const jitter = Math.sin(t * 42) * 3.5;

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={195} heat={0.25 + heat * 0.65} />
      {/* Thermal glow around bit when 350°C hits */}
      <circle cx={540} cy={760} r={220 + heat * 90} fill="url(#e28HeatGlow)" opacity={0.25 + heat * 0.65} />
      {/* Rock chips flying off granite floor */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = -0.3 - (i / 5) * 2.5;
        const dist = ((t * 180 + i * 35) % 140) + 30;
        return (
          <polygon
            key={i}
            points="0,-7 8,4 -6,8"
            fill={heat > 0.5 ? C.orange : "#94a3b8"}
            transform={`translate(${540 + Math.cos(ang) * dist}, ${930 + Math.sin(ang) * dist * 0.8}) rotate(${t * 240 + i * 40})`}
          />
        );
      })}
      {/* Hero tungsten bit mid-impact */}
      <TungstenDrillBit x={540 + jitter} y={770} t={t} hot={heat} scale={1.15} />
      {/* Granite floor */}
      <path d="M345,935 Q440,910 540,940 Q640,910 735,935 L735,1180 L345,1180 Z" fill="#1e293b" stroke={heat > 0.5 ? C.orange : C.slate} strokeWidth={4} />
      {/* Human 1.8m scale cue on cutaway ledge */}
      <HumanScaleCue x={190} y={860} label="1.8 m" />
      <HudPill
        x={540}
        y={235}
        label={`12 KM DEEP · ${tempVal}°C`}
        color={heat > 0.5 ? C.crimson : C.cyan}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/** Line 1: Surface rig drives the shaft through glowing heat waves */
const Scene1RigShaft: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tHeat = at(line, "glowing", 2.4);
  const heat = ramp(t, tHeat, 0.7);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={145} heat={0.35 + heat * 0.55} />
      {/* Surface sky strip */}
      <rect x={0} y={140} width={1080} height={150} fill="#0f172a" />
      <line x1={0} y1={290} x2={1080} y2={290} stroke={C.emerald} strokeWidth={4} opacity={0.7} />
      {/* Surface Derrick Rig */}
      <polygon points="440,290 510,165 570,165 640,290" fill="none" stroke="url(#e28Steel)" strokeWidth={8} />
      <rect x={492} y={240} width={96} height={48} rx={8} fill="url(#e28Steel)" stroke={C.cyan} strokeWidth={2.5} />
      {/* Human rig operator */}
      <HumanScaleCue x={355} y={268} label="1.8 m" />
      {/* Long spinning drill string down 12 km */}
      <rect x={518} y={288} width={44} height={780} fill={heat > 0.5 ? "url(#e28HotSteel)" : "url(#e28Steel)"} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line
          key={i}
          x1={518}
          y1={350 + i * 125 + ((t * 90) % 40)}
          x2={562}
          y2={365 + i * 125 + ((t * 90) % 40)}
          stroke="#0f172a"
          strokeWidth={4}
        />
      ))}
      {/* Glowing geothermal heat waves */}
      {[0, 1, 2, 3].map((i) => {
        const wy = 560 + i * 140;
        const dx = Math.sin(t * 5 + i) * 18;
        return (
          <path
            key={i}
            d={`M395,${wy} Q470,${wy - 24 + dx} 540,${wy} Q610,${wy + 24 - dx} 685,${wy}`}
            fill="none"
            stroke={C.orange}
            strokeWidth={5}
            opacity={0.3 + heat * 0.55}
          />
        );
      })}
      <TungstenDrillBit x={540} y={1020} t={t} hot={heat * 0.7} scale={0.72} />
      <HudPill x={540} y={220} label="SURFACE RIG · 12 KM SHAFT" color={C.amber} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 2: Harder rock isn't what snaps the drill */
const Scene2RockNotLimit: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSnaps = at(line, "snaps", 1.6);
  const snapPulse = ramp(t, tSnaps, 0.5);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={210} heat={0.55} />
      {/* Granite cracks cleanly under tungsten teeth */}
      <path d="M540,910 L470,990 L420,1040 M540,910 L615,985 L670,1055" fill="none" stroke={C.cyan} strokeWidth={4} opacity={0.85} />
      <TungstenDrillBit x={540 + Math.sin(t * 35) * 3} y={760} t={t} hot={0.25} scale={1.18} />
      {/* Red torsion warning wave travelling down the pipe above */}
      <circle cx={540} cy={lerp(340, 620, snapPulse)} r={120} fill="url(#e28HeatGlow)" opacity={0.4 + snapPulse * 0.55} />
      <path d="M350,920 L730,920 L730,1180 L350,1180 Z" fill="#1e293b" stroke={C.slate} strokeWidth={4} />
      <HudPill x={540} y={235} label={snapPulse > 0.4 ? "FAILURE: PIPE ABOVE BIT" : "TUNGSTEN BIT: INTACT"} color={snapPulse > 0.4 ? C.crimson : C.emerald} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 3: Heat strips the pipe's temper, twisting steel like taffy */
const Scene3TwistTaffy: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tTwist = at(line, "twisting", 2.0);
  const twistAmt = ramp(t, tTwist, 0.9);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={185} heat={0.95} />
      <circle cx={540} cy={650} r={300} fill="url(#e28HeatGlow)" opacity={0.75} />
      {/* Cutaway of steel pipe warping like taffy */}
      <TungstenDrillBit x={540} y={840} t={t} hot={0.95} twist={twistAmt * 1.35} scale={1.15} />
      {/* Glowing heat particles stripping temper lattice */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const px = 420 + (i % 4) * 80 + Math.sin(t * 6 + i) * 18;
        const py = 460 + Math.floor(i / 4) * 180 - ((t * 95 + i * 30) % 90);
        return <circle key={i} cx={px} cy={py} r={6} fill={C.amber} opacity={0.85} />;
      })}
      {/* Torque arrows */}
      <path d="M405,520 A140,48 0 0,1 675,520" fill="none" stroke={C.crimson} strokeWidth={6} strokeDasharray="14 8" opacity={0.4 + twistAmt * 0.6} />
      <HudPill x={540} y={235} label="350°C · STEEL SOFTENS" color={C.crimson} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 4: Under 300 MPa, plastic rock flows inward and crushes the hole shut */
const Scene4Crush300MPa: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFlows = at(line, "flows", 2.8);
  const crush = ramp(t, tFlows - 0.5, 1.4);
  const mpa = Math.round(lerp(120, 300, ramp(t, 0.3, 1.4)));
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={190} heat={0.9} crush={crush} />
      <circle cx={540} cy={680} r={270} fill="url(#e28HeatGlow)" opacity={0.65} />
      {/* Pinched / crushed pipe in center */}
      <path
        d={`M492,320 L588,320 L${588 - crush * 36},680 L588,1040 L492,1040 L${492 + crush * 36},680 Z`}
        fill="url(#e28HotSteel)"
        stroke={C.orange}
        strokeWidth={3}
      />
      {/* Inward 300 MPa crushing force arrows */}
      {[480, 680, 880].map((ay, idx) => {
        const push = crush * 62 + Math.sin(t * 7 + idx) * 8;
        return (
          <g key={idx}>
            <line x1={180 + push} y1={ay} x2={360 + push} y2={ay} stroke={C.crimson} strokeWidth={10} />
            <polygon points={`${360 + push},${ay - 16} ${394 + push},${ay} ${360 + push},${ay + 16}`} fill={C.crimson} />
            <line x1={900 - push} y1={ay} x2={720 - push} y2={ay} stroke={C.crimson} strokeWidth={10} />
            <polygon points={`${720 - push},${ay - 16} ${686 - push},${ay} ${720 - push},${ay + 16}`} fill={C.crimson} />
          </g>
        );
      })}
      <HudPill x={540} y={235} label={`${mpa} MPa · HOLE CRUSHED`} color={C.crimson} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 5: Now a gyrotron fires millimeter waves down the borehole */
const Scene5GyrotronBeam: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFires = at(line, "fires", 1.1);
  const beamProg = ramp(t, tFires, 0.8);
  const p = pop(fps, t, 0.1);
  const beamBottom = lerp(420, 1140, beamProg);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={175} heat={0.35} vitrified={beamProg * 0.6} />
      {/* 3D Cutaway Gyrotron Emitter at top */}
      <rect x={420} y={195} width={240} height={195} rx={24} fill="url(#e28Steel)" stroke={C.cyan} strokeWidth={4} />
      {/* Copper magnetron coils */}
      {[230, 275, 320].map((cy, i) => (
        <rect key={i} x={438} y={cy} width={204} height={24} rx={8} fill="#b45309" stroke="#fcd34d" strokeWidth={2} />
      ))}
      <polygon points="485,390 595,390 565,435 515,435" fill="url(#e28Tungsten)" stroke={C.cyan} strokeWidth={3} />
      {/* Millimeter-wave beam */}
      <rect x={492} y={435} width={96} height={Math.max(0, beamBottom - 435)} fill="url(#e28Beam)" />
      {/* Pulsing wave rings racing down */}
      {[0, 1, 2, 3, 4].map((i) => {
        const ry = 460 + ((t * 420 + i * 140) % Math.max(80, beamBottom - 440));
        return (
          <ellipse
            key={i}
            cx={540}
            cy={ry}
            rx={56}
            ry={14}
            fill="none"
            stroke={i % 2 === 0 ? C.cyan : C.magenta}
            strokeWidth={4}
            opacity={beamProg * 0.85}
          />
        );
      })}
      <HudPill x={540} y={210} label="GYROTRON · MM-WAVE BEAM" color={C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 6: Zero contact — 2,000°C beams vaporize granite into rising ash */
const Scene6VaporizeAsh: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tVap = at(line, "vaporize", 3.2);
  const blast = ramp(t, tVap - 0.5, 0.9);
  const temp = Math.round(lerp(800, 2000, ramp(t, 0.4, 1.3)));
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={185} heat={0.5} vitrified={0.95} />
      {/* Waveguide nozzle (zero contact gap above granite) */}
      <rect x={485} y={190} width={110} height={240} fill="url(#e28Steel)" stroke={C.cyan} strokeWidth={3} />
      <rect x={488} y={430} width={104} height={510} fill="url(#e28Beam)" />
      {/* Intense 2,000°C plasma spot vaporizing granite */}
      <circle cx={540} cy={930} r={170 + blast * 95} fill="url(#e28PlasmaGlow)" />
      {/* Granite floor receding */}
      <path d="M355,945 Q540,995 725,945 L725,1180 L355,1180 Z" fill="#0f172a" stroke={C.cyan} strokeWidth={4} />
      {/* Rising vaporized ash particles */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
        const ay = 920 - ((t * (220 + i * 25) + i * 75) % 660);
        const ax = 540 + Math.sin(t * 5 + i * 1.3) * 115;
        return <circle key={i} cx={ax} cy={ay} r={4 + (i % 3) * 2.5} fill={i % 2 === 0 ? C.cyan : C.white} opacity={0.75} />;
      })}
      <HudPill x={540} y={235} label={`${temp.toLocaleString()}°C · ZERO CONTACT`} color={C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 7: Binary Comment Debate + Seamless Loop back to Frame 0 */
const Scene7LoopDebate: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const dur = line ? Math.max(3, line.e - line.s) : 4.5;
  const loopMorph = ramp(t, dur - 1.3, 1.1);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <BoreholeCutaway t={t} wallHalfW={195} heat={0.35} vitrified={1 - loopMorph} />
      {/* Left vs Right comparison fading smoothly into Frame 0 */}
      <g opacity={1 - loopMorph}>
        {/* Left: Better Steel */}
        <g transform="translate(-170, 0)">
          <TungstenDrillBit x={540} y={760} t={t} hot={0.7} scale={0.72} />
        </g>
        {/* Right: Contactless Beams */}
        <g transform="translate(170, 0)">
          <rect x={510} y={400} width={60} height={520} fill="url(#e28Beam)" />
          <circle cx={540} cy={920} r={110} fill="url(#e28PlasmaGlow)" />
        </g>
      </g>
      {/* Frame-0 hero morphing back in */}
      <g opacity={loopMorph}>
        <TungstenDrillBit x={540} y={770} t={t} hot={0.15} scale={1.15} />
        <HumanScaleCue x={190} y={860} label="1.8 m" />
      </g>
      <path d="M345,935 Q440,910 540,940 Q640,910 735,935 L735,1180 L345,1180 Z" fill="#1e293b" stroke={C.slate} strokeWidth={4} />
      <HudPill x={540} y={235} label="STEEL vs BEAMS · COMMENT ↓" color={C.magenta} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE28: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1RigShaft t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2RockNotLimit t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3TwistTaffy t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4Crush300MPa t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5GyrotronBeam t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6VaporizeAsh t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopDebate t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e28",
  component: EpisodeE28,
  flags: { neon: true },
};

export default def;
