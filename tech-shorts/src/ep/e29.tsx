import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  ice: "#67e8f9",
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
    <linearGradient id="e29Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#030712" />
      <stop offset="45%" stopColor="#0b1324" />
      <stop offset="80%" stopColor="#161224" />
      <stop offset="100%" stopColor="#090710" />
    </linearGradient>
    <linearGradient id="e29Alloy" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="22%" stopColor="#94a3b8" />
      <stop offset="45%" stopColor="#e2e8f0" />
      <stop offset="72%" stopColor="#475569" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e29Copper" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#451a03" />
      <stop offset="30%" stopColor="#fb923c" />
      <stop offset="55%" stopColor="#fed7aa" />
      <stop offset="85%" stopColor="#c2410c" />
      <stop offset="100%" stopColor="#270e02" />
    </linearGradient>
    <linearGradient id="e29HotWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7f1d1d" />
      <stop offset="35%" stopColor="#f97316" />
      <stop offset="55%" stopColor="#fef08a" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e29ChamberCore" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="28%" stopColor="#fef08a" />
      <stop offset="65%" stopColor="#f97316" stopOpacity={0.92} />
      <stop offset="100%" stopColor="#dc2626" stopOpacity={0.2} />
    </linearGradient>
    <linearGradient id="e29Plume" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="25%" stopColor="#fde047" stopOpacity={0.85} />
      <stop offset="60%" stopColor="#fb923c" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e29CryoPipe" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor="#0284c7" />
      <stop offset="55%" stopColor="#22d3ee" />
      <stop offset="100%" stopColor="#a5f3fc" />
    </linearGradient>
    <radialGradient id="e29ExhaustGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.9} />
      <stop offset="40%" stopColor="#f97316" stopOpacity={0.45} />
      <stop offset="78%" stopColor="#ef4444" stopOpacity={0.14} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e29CryoGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.85} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e29MeltGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="35%" stopColor="#fb7185" stopOpacity={0.75} />
      <stop offset="75%" stopColor="#e11d48" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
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
  const w = Math.max(320, label.length * 15.5 + 78);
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

/** 1.8 m technician silhouette + height ruler for instant scale recognition */
const HumanScaleCue: React.FC<{ x: number; y: number; opacity?: number }> = ({ x, y, opacity = 1 }) => (
  <g transform={`translate(${x}, ${y})`} opacity={opacity}>
    {/* Gantry platform lip */}
    <rect x={-52} y={0} width={104} height={10} rx={3} fill="#334155" stroke="#64748b" strokeWidth={2} />
    {/* Technician silhouette (~108px tall = 1.8 m) */}
    <circle cx={0} cy={-96} r={11} fill={C.sky} />
    <path d="M-14,-82 Q0,-86 14,-82 L17,-44 L9,-44 L8,-2 L2,-2 L0,-36 L-2,-2 L-8,-2 L-9,-44 L-17,-44 Z" fill={C.sky} />
    {/* Scale bracket */}
    <line x1={-34} y1={-106} x2={-34} y2={0} stroke={C.steel} strokeWidth={2} />
    <line x1={-40} y1={-106} x2={-28} y2={-106} stroke={C.steel} strokeWidth={2} />
    <line x1={-40} y1={0} x2={-28} y2={0} stroke={C.steel} strokeWidth={2} />
    <rect x={-52} y={18} width={104} height={32} rx={16} fill="rgba(2, 6, 23, 0.9)" stroke={C.sky} strokeWidth={2} />
    <text x={0} y={40} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={17} fontWeight={800}>
      1.8 m HUMAN
    </text>
  </g>
);

/** Full-bleed aerospace test-stand backdrop spanning 0..1920 */
const TestStandBackdrop: React.FC<{ t: number; heat?: number }> = ({ t, heat = 0.7 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e29Bg)" />
    {/* Subtle structural test-bay gantry trusses */}
    <g stroke="#1e293b" strokeWidth={3} opacity={0.65}>
      <line x1={95} y1={0} x2={95} y2={1920} />
      <line x1={155} y1={0} x2={155} y2={1920} />
      <line x1={925} y1={0} x2={925} y2={1920} />
      <line x1={985} y1={0} x2={985} y2={1920} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const yy = 120 + i * 230;
        return (
          <g key={i}>
            <line x1={95} y1={yy} x2={155} y2={yy + 115} />
            <line x1={925} y1={yy} x2={985} y2={yy + 115} />
          </g>
        );
      })}
    </g>
    {/* Overhead engine mount crossbeam */}
    <rect x={95} y={165} width={890} height={38} rx={6} fill="#1e293b" stroke="#334155" strokeWidth={2} />
    {/* Ambient exhaust glow at nozzle exit */}
    <ellipse
      cx={540}
      cy={1010}
      rx={360 + Math.sin(t * 18) * 18}
      ry={230}
      fill="url(#e29ExhaustGlow)"
      opacity={0.45 * heat}
    />
  </g>
);

/**
 * Continuous 3D Rocket Bell Cutaway
 * Bell geometry sits inside x=290..790, y=240..940; plume extends to y=1175.
 */
const RocketBellCutaway: React.FC<{
  t: number;
  cutaway?: number;
  wallHeat?: number;
  cryoFlow?: number;
  boil?: number;
  inject?: number;
  clogMelt?: number;
  thrust?: number;
}> = ({
  t,
  cutaway = 0,
  wallHeat = 0.5,
  cryoFlow = 0.2,
  boil = 0,
  inject = 0,
  clogMelt = 0,
  thrust = 1,
}) => {
  const jitter = Math.sin(t * 48) * 2.2 * thrust;
  // Bell outer contour path (chamber y=275..410, throat y=455, bell exit y=905)
  const outerBell =
    "M425,275 L655,275 L655,390 Q655,435 612,465 Q745,620 778,905 L302,905 Q335,620 468,465 Q425,435 425,390 Z";
  const innerWall =
    "M455,290 L625,290 L625,388 Q625,432 586,465 Q710,625 742,900 L338,900 Q370,625 494,465 Q455,432 455,388 Z";

  // Channel contour ribs along the bell wall (normalized offsets from center)
  const channelFracs = [-0.82, -0.62, -0.42, -0.22, 0, 0.22, 0.42, 0.62, 0.82];

  return (
    <g transform={`translate(${jitter.toFixed(1)}, 0)`}>
      {/* Top turbopump / injector dome */}
      <path d="M405,215 L675,215 L655,275 L425,275 Z" fill="url(#e29Alloy)" stroke="#64748b" strokeWidth={3} />
      <rect x={475} y={185} width={130} height={34} rx={8} fill="#334155" stroke="#94a3b8" strokeWidth={2} />

      {/* Exhaust Plume & Mach Diamonds (y=900..1175) */}
      {thrust > 0.05 && (
        <g opacity={thrust}>
          <path
            d={`M345,905 Q540,${1170 + Math.sin(t * 32) * 18} 735,905 Z`}
            fill="url(#e29Plume)"
          />
          {[0, 1, 2].map((d) => {
            const dy = 945 + d * 68 + ((t * 95) % 24) * 0.25;
            const dw = 115 - d * 28;
            return (
              <polygon
                key={d}
                points={`540,${dy - 26} ${540 + dw},${dy} 540,${dy + 28} ${540 - dw},${dy}`}
                fill="#fef9c3"
                opacity={0.72 - d * 0.18}
              />
            );
          })}
        </g>
      )}

      {/* Outer Rocket Bell Jacket */}
      <path d={outerBell} fill="url(#e29Alloy)" stroke="#94a3b8" strokeWidth={3} />

      {/* Structural hoop stiffeners on outer bell */}
      {[540, 650, 760, 865].map((ry, idx) => {
        const hw = 148 + idx * 27;
        return (
          <path
            key={ry}
            d={`M${540 - hw},${ry} Q540,${ry + 12} ${540 + hw},${ry}`}
            fill="none"
            stroke="#64748b"
            strokeWidth={5}
            opacity={1 - cutaway * 0.78}
          />
        );
      })}

      {/* Cutaway Interior: Combustion Core + Hot Inner Wall + 3D-Printed Channels */}
      {cutaway > 0.02 && (
        <g opacity={cutaway}>
          {/* Hot inner copper/alloy wall */}
          <path
            d={innerWall}
            fill={wallHeat > 0.6 ? "url(#e29HotWall)" : "url(#e29Copper)"}
            stroke={wallHeat > 0.65 ? C.orange : "#fdba74"}
            strokeWidth={3}
          />
          {/* Roaring 3,300°C combustion core inside chamber & throat */}
          <path
            d="M475,305 L605,305 L605,388 Q605,432 568,465 Q680,625 712,902 L368,902 Q400,625 512,465 Q475,432 475,388 Z"
            fill="url(#e29ChamberCore)"
          />
          {/* Glowing ionized exhaust particles rushing downward */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const pY = 320 + ((t * (420 + i * 35) + i * 82) % 580);
            const spread = pY < 470 ? 45 : lerp(35, 145, (pY - 470) / 430);
            const pX = 540 + Math.sin(i * 2.1 + t * 9) * spread;
            return (
              <circle
                key={i}
                cx={pX}
                cy={pY}
                r={4 + (i % 3) * 2}
                fill={i % 2 === 0 ? "#ffffff" : "#fde047"}
                opacity={0.82}
              />
            );
          })}

          {/* 3D-printed micro-channels along left & right cutaway walls */}
          {channelFracs.map((f, idx) => {
            const xBot = 540 + f * 208;
            const xThroat = 540 + f * 52;
            const xTop = 540 + f * 82;
            const isEdge = Math.abs(f) > 0.55;
            const chColor = cryoFlow > 0.35 ? (boil > 0.5 && idx % 2 === 0 ? C.ice : C.cyan) : "#38bdf8";
            return (
              <g key={idx}>
                <path
                  d={`M${xBot},898 Q${xThroat + f * 35},640 ${xThroat},465 Q${xTop},420 ${xTop},295`}
                  fill="none"
                  stroke="#082f49"
                  strokeWidth={isEdge ? 10 : 7}
                  strokeLinecap="round"
                />
                <path
                  d={`M${xBot},898 Q${xThroat + f * 35},640 ${xThroat},465 Q${xTop},420 ${xTop},295`}
                  fill="none"
                  stroke={chColor}
                  strokeWidth={isEdge ? 5 : 3.5}
                  strokeDasharray={cryoFlow > 0.2 ? "14 10" : "none"}
                  strokeDashoffset={cryoFlow > 0.2 ? t * 180 : 0}
                  strokeLinecap="round"
                  opacity={0.45 + cryoFlow * 0.55}
                />
              </g>
            );
          })}

          {/* Cryo -253°C fuel manifold ring at bottom lip */}
          {cryoFlow > 0.15 && (
            <g opacity={cryoFlow}>
              <rect x={300} y={886} width={480} height={24} rx={12} fill="url(#e29CryoPipe)" stroke={C.ice} strokeWidth={2.5} />
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const cy = 885 - ((t * (240 + i * 22) + i * 95) % 570);
                const frac = cy > 465 ? lerp(1, 0.25, (885 - cy) / 420) : 0.38;
                const side = i % 2 === 0 ? -1 : 1;
                const cx = 540 + side * (165 * frac);
                return (
                  <circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={boil > 0.4 && cy < 620 ? 7 : 5}
                    fill={boil > 0.4 && cy < 580 ? C.white : C.ice}
                    opacity={0.92}
                  />
                );
              })}
            </g>
          )}

          {/* Superheated fuel shooting from top manifold into combustion chamber */}
          {inject > 0.1 && (
            <g opacity={inject}>
              <path d="M430,285 Q430,240 495,245 L515,288" fill="none" stroke={C.ice} strokeWidth={9} strokeLinecap="round" />
              <path d="M650,285 Q650,240 585,245 L565,288" fill="none" stroke={C.ice} strokeWidth={9} strokeLinecap="round" />
              {[0, 1, 2, 3].map((k) => {
                const jy = 290 + ((t * 280 + k * 35) % 115);
                const jx = 495 + k * 30;
                return <circle key={k} cx={jx} cy={jy} r={6} fill={C.cyan} />;
              })}
            </g>
          )}
        </g>
      )}

      {/* Clog meltdown hotspot on outer bell */}
      {clogMelt > 0.05 && (
        <g opacity={clogMelt}>
          <circle cx={652} cy={670} r={55 + Math.sin(t * 20) * 8} fill="url(#e29MeltGlow)" />
          <circle cx={652} cy={670} r={14} fill="#ffffff" />
          <path d="M635,660 L668,682 M665,656 L640,686" stroke="#7f1d1d" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Continuous 7-Line Story Evolution                                   */
/* ------------------------------------------------------------------ */

/** Line 0: Hook — 3,300°C exhaust bell + 1.8m human scale + one clog melts it */
const Scene0Hook: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tClog = at(line, "clog", 4.9);
  const clogMelt = ramp(t, tClog - 0.15, 0.55);
  const p = pop(fps, t, 0.05);

  return (
    <g>
      <TestStandBackdrop t={t} heat={0.95} />
      <RocketBellCutaway t={t} cutaway={0} clogMelt={clogMelt} thrust={1} />
      <HumanScaleCue x={195} y={895} />
      <HudPill
        x={540}
        y={235}
        label={clogMelt > 0.35 ? "1 CLOG = INSTANT MELTDOWN" : "3,300°C EXHAUST · NO RADIATORS"}
        color={clogMelt > 0.35 ? C.crimson : C.orange}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/** Line 1: Slice the glowing metal to expose hundreds of hair-thin 3D-printed channels */
const Scene1SliceChannels: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSlice = at(line, "Slice", 0.1);
  const cutaway = ramp(t, tSlice, 1.15);
  const laserY = lerp(260, 920, ramp(t, tSlice, 1.25));
  const p = pop(fps, t, 0.15);

  return (
    <g>
      <TestStandBackdrop t={t} heat={0.75} />
      <RocketBellCutaway t={t} cutaway={cutaway} wallHeat={0.45} cryoFlow={0.25} thrust={0.75} />
      {/* Laser slicing beam sweeping down the bell */}
      {laserY < 915 && (
        <g>
          <line x1={260} y1={laserY} x2={820} y2={laserY} stroke={C.cyan} strokeWidth={6} opacity={0.9} />
          <line x1={290} y1={laserY} x2={790} y2={laserY} stroke={C.white} strokeWidth={2.5} />
        </g>
      )}
      <HudPill x={540} y={235} label="3D-PRINTED MICRO-CHANNELS" color={C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 2: Exhaust burns at double the alloy's melting point, attacking the thin wall */
const Scene2ThermalAttack: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tAttack = at(line, "attacking", 3.2);
  const stress = ramp(t, tAttack - 0.5, 0.8);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <TestStandBackdrop t={t} heat={0.9} />
      <RocketBellCutaway t={t} cutaway={1} wallHeat={0.65 + 0.35 * stress} cryoFlow={0.15} thrust={0.95} />
      {/* Heat attack arrows slamming outward against thin wall */}
      {[-1, 1].map((side) =>
        [520, 620, 720].map((ay) => {
          const ax = 540 + side * (75 + ((t * 110) % 45));
          return (
            <g key={`${side}-${ay}`} opacity={0.85}>
              <line x1={540} y1={ay} x2={ax} y2={ay} stroke={C.crimson} strokeWidth={5} strokeLinecap="round" />
              <circle cx={ax} cy={ay} r={6} fill="#fef08a" />
            </g>
          );
        })
      )}
      <HudPill x={540} y={235} label="3,300°C vs 1,400°C MELT LIMIT" color={C.crimson} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 3: Freezing -253°C fuel races upward through those blue veins */
const Scene3CryoFuel: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFreeze = at(line, "-253°C", 0.65);
  const flow = ramp(t, tFreeze, 0.8);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <TestStandBackdrop t={t} heat={0.65} />
      {/* Cryo aura at bottom manifold */}
      <ellipse cx={540} cy={880} rx={290} ry={85} fill="url(#e29CryoGlow)" opacity={0.65 * flow} />
      <RocketBellCutaway t={t} cutaway={1} wallHeat={0.45 - 0.25 * flow} cryoFlow={0.35 + 0.65 * flow} thrust={0.85} />
      {/* Upward flow indicator arrows flanking the bell */}
      {[-1, 1].map((side) => {
        const ay = 820 - ((t * 220) % 380);
        const ax = 540 + side * 255;
        return (
          <g key={side} transform={`translate(${ax}, ${ay})`} opacity={flow}>
            <line x1={0} y1={35} x2={0} y2={-35} stroke={C.cyan} strokeWidth={6} strokeLinecap="round" />
            <polyline points="-14,-16 0,-38 14,-16" fill="none" stroke={C.ice} strokeWidth={6} strokeLinecap="round" />
          </g>
        );
      })}
      <HudPill x={540} y={235} label="-253°C FUEL · UPWARD FLOW" color={C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 4: Nozzle becomes a heat exchanger, boiling fuel to keep metal solid */
const Scene4HeatExchanger: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBoil = at(line, "boiling", 2.5);
  const boil = ramp(t, tBoil - 0.4, 0.85);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <TestStandBackdrop t={t} heat={0.7} />
      <RocketBellCutaway t={t} cutaway={1} wallHeat={0.35} cryoFlow={1} boil={boil} thrust={0.85} />
      {/* Macro cross-section callout lens on right wall (y=540..790) */}
      <g transform="translate(805, 655)">
        <rect x={-135} y={-115} width={270} height={230} rx={24} fill="rgba(2, 6, 23, 0.92)" stroke={C.cyan} strokeWidth={3} />
        {/* Plasma side */}
        <rect x={-112} y={-78} width={52} height={156} rx={8} fill="url(#e29HotWall)" />
        {/* Solid copper wall */}
        <rect x={-52} y={-78} width={38} height={156} rx={6} fill="url(#e29Copper)" stroke="#fed7aa" strokeWidth={2} />
        {/* Boiling fuel channel */}
        <rect x={-6} y={-78} width={118} height={156} rx={10} fill="#082f49" stroke={C.cyan} strokeWidth={2} />
        {[0, 1, 2, 3, 4].map((b) => {
          const by = 56 - ((t * 120 + b * 32) % 120);
          return <circle key={b} cx={35 + (b % 2) * 34} cy={by} r={boil > 0.3 ? 8 : 5} fill={C.ice} />;
        })}
        <text x={0} y={-88} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={17} fontWeight={800}>
          HEAT TRANSFER WALL
        </text>
        <text x={52} y={102} textAnchor="middle" fill={C.ice} fontFamily={FONT} fontSize={16} fontWeight={800}>
          BOILING LH2
        </text>
      </g>
      <HudPill x={540} y={235} label="HEAT EXCHANGER · METAL SOLID" color={C.emerald} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 5: Superheated fuel shoots into the chamber to ignite and thrust */
const Scene5IgniteThrust: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tIgnite = at(line, "ignite", 3.1);
  const surge = ramp(t, tIgnite - 0.3, 0.7);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <TestStandBackdrop t={t} heat={1} />
      <RocketBellCutaway
        t={t}
        cutaway={1}
        wallHeat={0.4}
        cryoFlow={1}
        boil={0.9}
        inject={1}
        thrust={0.95 + 0.35 * surge}
      />
      <HudPill x={540} y={235} label="INJECT → IGNITE → MAX THRUST" color={C.amber} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 6: Binary Comment Debate + Seamless Frame-0 Loop */
const Scene6DebateLoop: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const dur = line ? Math.max(4, line.e - line.s) : 6.3;
  const loopMorph = ramp(t, dur - 1.35, 1.15);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <TestStandBackdrop t={t} heat={0.9} />
      {/* Binary debate overlays fading smoothly into Frame-0 hero */}
      <g opacity={1 - loopMorph}>
        <RocketBellCutaway t={t} cutaway={0.75} wallHeat={0.4} cryoFlow={1} thrust={0.9} />
        {/* Left badge: Fragile Channels */}
        <g transform="translate(215, 560)">
          <rect x={-145} y={-44} width={290} height={88} rx={20} fill="rgba(2, 6, 23, 0.9)" stroke={C.cyan} strokeWidth={3} />
          <text x={0} y={-6} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={21} fontWeight={900}>
            FRAGILE CHANNELS
          </text>
          <text x={0} y={24} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={17} fontWeight={700}>
            LIGHT · 1 CLOG = MELT
          </text>
        </g>
        {/* Right badge: Heavy Radiators */}
        <g transform="translate(865, 560)">
          <rect x={-145} y={-44} width={290} height={88} rx={20} fill="rgba(2, 6, 23, 0.9)" stroke={C.crimson} strokeWidth={3} />
          <text x={0} y={-6} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={21} fontWeight={900}>
            HEAVY RADIATORS
          </text>
          <text x={0} y={24} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={17} fontWeight={700}>
            SAFE · MASS PENALTY
          </text>
        </g>
      </g>

      {/* Frame-0 Hero + Human Scale morphing back in */}
      <g opacity={loopMorph}>
        <RocketBellCutaway t={t} cutaway={0} clogMelt={0} thrust={1} />
        <HumanScaleCue x={195} y={895} />
      </g>

      <HudPill
        x={540}
        y={235}
        label={loopMorph > 0.6 ? "3,300°C EXHAUST · NO RADIATORS" : "CHANNELS vs RADIATORS · COMMENT ↓"}
        color={loopMorph > 0.6 ? C.orange : C.magenta}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE29: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1SliceChannels t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2ThermalAttack t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3CryoFuel t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4HeatExchanger t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5IgniteThrust t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 6 && <Scene6DebateLoop t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e29",
  component: EpisodeE29,
  flags: { progress: true, chapters: true },
};

export default def;
