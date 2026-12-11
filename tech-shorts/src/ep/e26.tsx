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
    <linearGradient id="e26Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="50%" stopColor="#0a1936" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e26Fuselage" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="28%" stopColor="#cbd5e1" />
      <stop offset="55%" stopColor="#94a3b8" />
      <stop offset="85%" stopColor="#475569" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e26Casing" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e26Blade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="45%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e26FireJet" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.98} />
      <stop offset="40%" stopColor="#f97316" stopOpacity={0.9} />
      <stop offset="80%" stopColor="#f43f5e" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e26FireRev" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.98} />
      <stop offset="40%" stopColor="#f97316" stopOpacity={0.9} />
      <stop offset="80%" stopColor="#f43f5e" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="e26GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e26GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.92} />
      <stop offset="48%" stopColor="#06b6d4" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e26GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
  </defs>
);

const SkyBackdrop: React.FC<{ t: number; tilt?: number }> = ({ t, tilt = 0 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e26Sky)" />
    {/* Subtle high-altitude horizon & speed streaks */}
    <g transform={`rotate(${tilt} 540 680)`}>
      <ellipse cx={540} cy={1380} rx={1200} ry={220} fill="#1e3a5f" opacity={0.32} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const y = 240 + i * 160;
        const x = ((t * (180 + i * 35) + i * 230) % 1320) - 240;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={140 + (i % 3) * 60}
            height={3}
            rx={1.5}
            fill={C.sky}
            opacity={0.14}
          />
        );
      })}
    </g>
  </g>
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

const HumanScale: React.FC<{ x: number; y: number; label?: string }> = ({ x, y, label = "1.8m PILOT" }) => (
  <g transform={`translate(${x}, ${y})`}>
    <circle cx={0} cy={-58} r={9} fill="#e2e8f0" />
    <path d="M-12,-46 L12,-46 L9,-18 L-9,-18 Z" fill={C.amber} />
    <rect x={-9} y={-18} width={7} height={22} rx={3} fill="#334155" />
    <rect x={2} y={-18} width={7} height={22} rx={3} fill="#334155" />
    <line x1={-24} y1={-67} x2={-24} y2={4} stroke={C.steel} strokeWidth={2} />
    <line x1={-30} y1={-67} x2={-18} y2={-67} stroke={C.steel} strokeWidth={2} />
    <line x1={-30} y1={4} x2={-18} y2={4} stroke={C.steel} strokeWidth={2} />
    <text x={0} y={28} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={18} fontWeight={800}>
      {label}
    </text>
  </g>
);

const F14FrontPair: React.FC<{
  t: number;
  rightBlast: number;
  leftGlow?: number;
}> = ({ t, rightBlast, leftGlow = 1 }) => {
  const spin = (t * 420) % 360;
  return (
    <g transform="translate(540, 680)">
      {/* Swept wings */}
      <path d="M-120,-20 L-470,70 L-450,115 L-110,45 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={3} />
      <path d="M120,-20 L470,70 L450,115 L110,45 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={3} />
      {/* Twin vertical tails */}
      <path d="M-135,-30 L-175,-205 L-135,-205 L-95,-30 Z" fill="#64748b" stroke="#334155" strokeWidth={3} />
      <path d="M135,-30 L175,-205 L135,-205 L95,-30 Z" fill="#64748b" stroke="#334155" strokeWidth={3} />
      {/* Center fuselage + canopy */}
      <path d="M-95,-35 L95,-35 L115,65 L-115,65 Z" fill="url(#e26Fuselage)" />
      <ellipse cx={0} cy={-55} rx={38} ry={68} fill="#0f172a" stroke={C.sky} strokeWidth={4} />
      <ellipse cx={-10} cy={-72} rx={12} ry={34} fill="#38bdf8" opacity={0.35} />

      {/* Left & Right Rectangular F-14 Intakes + Turbine Fans */}
      {[-155, 155].map((ix, idx) => {
        const isRight = idx === 1;
        const blast = isRight ? rightBlast : 0;
        return (
          <g key={ix} transform={`translate(${ix}, 22)`}>
            <rect x={-72} y={-58} width={144} height={116} rx={16} fill="#020617" stroke="#94a3b8" strokeWidth={6} />
            <circle cx={0} cy={0} r={54} fill={blast > 0.2 ? "url(#e26GlowCrimson)" : "url(#e26GlowCyan)"} opacity={blast > 0.2 ? blast : leftGlow * 0.7} />
            {/* Spinning compressor fan blades */}
            <g transform={`rotate(${isRight ? spin * (1 - blast * 0.7) : spin})`}>
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
                <line
                  key={a}
                  x1={0}
                  y1={0}
                  x2={Math.cos((a * Math.PI) / 180) * 44}
                  y2={Math.sin((a * Math.PI) / 180) * 44}
                  stroke={blast > 0.3 ? C.amber : C.steel}
                  strokeWidth={4}
                />
              ))}
            </g>
            <circle cx={0} cy={0} r={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={3} />
            {/* Forward compressor-stall fireball */}
            {blast > 0.05 && (
              <g>
                <circle cx={0} cy={0} r={75 + 95 * blast} fill="url(#e26GlowCrimson)" opacity={0.9 * blast} />
                <path
                  d={`M-35,0 Q0,${-110 * blast} 35,0 Q0,${110 * blast} -35,0 Z`}
                  fill="#fef08a"
                  opacity={0.85 * blast}
                />
                <circle cx={0} cy={0} r={55 + 85 * blast} fill="none" stroke={C.amber} strokeWidth={5} opacity={0.8 * blast} />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

/* Longitudinal 3D Cutaway Jet Engine (used continuously across Lines 2, 3, 4, 5) */
const EngineCutaway: React.FC<{
  t: number;
  stallAmt: number;
  reverseAmt: number;
  bladeSpeed?: number;
}> = ({ t, stallAmt, reverseAmt, bladeSpeed = 1 }) => {
  const pulse = 0.5 + 0.5 * Math.sin(t * 28);
  const stageX = [250, 320, 390, 460, 530];

  return (
    <g>
      {/* Outer titanium engine casing cutaway */}
      <path
        d="M110,470 L210,490 L580,520 L780,505 L950,540 L950,820 L780,855 L580,840 L210,870 L110,890 Z"
        fill="url(#e26Casing)"
        stroke="#94a3b8"
        strokeWidth={5}
      />
      {/* Inner airflow duct */}
      <path
        d="M120,505 L220,525 L575,555 L775,540 L935,575 L935,785 L775,820 L575,805 L220,835 L120,855 Z"
        fill="#050b18"
        stroke="#334155"
        strokeWidth={3}
      />
      {/* Central drive shaft */}
      <rect x={190} y={664} width={680} height={32} rx={10} fill="url(#e26Fuselage)" stroke="#0f172a" strokeWidth={3} />

      {/* 5 Axial Compressor Blade Stages */}
      {stageX.map((sx, idx) => {
        const halfH = 148 - idx * 11;
        const vib = stallAmt > 0.2 ? Math.sin(t * 45 + idx) * 4 * stallAmt : 0;
        const bladeOsc = Math.sin(t * 20 * bladeSpeed + idx * 1.1) * 14;
        return (
          <g key={sx} transform={`translate(${sx + vib}, 680)`}>
            <rect x={-12} y={-halfH} width={24} height={halfH * 2} rx={6} fill="#1e293b" opacity={0.65} />
            {[-0.78, -0.45, 0.45, 0.78].map((f, bi) => (
              <path
                key={bi}
                d={`M-9,${f * halfH - 12 + bladeOsc * 0.2} L9,${f * halfH - 4 - bladeOsc * 0.2} L9,${f * halfH + 14 - bladeOsc * 0.2} L-9,${f * halfH + 6 + bladeOsc * 0.2} Z`}
                fill="url(#e26Blade)"
                stroke="#0f172a"
                strokeWidth={2}
              />
            ))}
          </g>
        );
      })}

      {/* Combustion Chamber (Burner) */}
      <g transform="translate(685, 680)">
        <ellipse cx={0} cy={0} rx={115} ry={135} fill="url(#e26GlowAmber)" opacity={0.7 + 0.25 * pulse} />
        <rect x={-85} y={-105} width={170} height={210} rx={36} fill="none" stroke={C.amber} strokeWidth={4} strokeDasharray="14 8" />
      </g>

      {/* Cool Air Molecules flowing forward (left -> right) when normal */}
      {reverseAmt < 0.7 &&
        [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const speed = lerp(260, 40, stallAmt);
          const px = 135 + ((t * speed + i * 75) % 440);
          const py = 565 + ((i * 53) % 230);
          return (
            <circle
              key={i}
              cx={px}
              cy={py}
              r={8}
              fill={stallAmt > 0.45 ? C.orange : C.cyan}
              opacity={lerp(0.85, 0.2, reverseAmt)}
            />
          );
        })}

      {/* Hot gas choking / turbulent vortices on stall */}
      {stallAmt > 0.15 && (
        <g opacity={stallAmt}>
          <rect x={120} y={515} width={340 * stallAmt} height={330} fill="url(#e26FireJet)" opacity={0.5} />
          {[0, 1, 2, 3].map((i) => {
            const vx = 250 + i * 70;
            const vy = i % 2 === 0 ? 575 : 785;
            return (
              <circle
                key={i}
                cx={vx + Math.sin(t * 18 + i) * 12}
                cy={vy}
                r={18 + 6 * pulse}
                fill="none"
                stroke={C.crimson}
                strokeWidth={4}
                strokeDasharray="16 10"
              />
            );
          })}
        </g>
      )}

      {/* Violent Reversed Combustion Blast (right -> left out the intake!) */}
      {reverseAmt > 0.05 && (
        <g opacity={reverseAmt}>
          <path
            d={`M720,565 L${lerp(720, 40, reverseAmt)},515 L${lerp(720, 40, reverseAmt)},845 L720,795 Z`}
            fill="url(#e26FireRev)"
            opacity={0.92}
          />
          {[0, 1, 2, 3, 4].map((i) => {
            const bx = 700 - ((t * 520 + i * 130) % 640);
            const by = 580 + ((i * 49) % 200);
            return <circle key={i} cx={bx} cy={by} r={14 + 5 * pulse} fill="#fef08a" opacity={0.9} />;
          })}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Continuous 8-Scene Evolution                                        */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBlast = at(line, "blasts", 3.4);
  const blast = ramp(t, tBlast, 0.25);
  const p = pop(fps, t, 0.05);
  const shake = blast > 0.1 ? Math.sin(t * 60) * 8 * (1 - Math.min(1, (t - tBlast) * 0.4)) : 0;

  return (
    <g transform={`translate(${shake}, 0)`}>
      <SkyBackdrop t={t} />
      <F14FrontPair t={t} rightBlast={blast} />
      <HumanScale x={150} y={880} label="1.8m PILOT" />
      <HudPill
        x={540}
        y={230}
        label={blast > 0.2 ? "RIGHT TURBINE: REVERSE FIRE" : "F-14 TWIN TURBINES · 19m JET"}
        color={blast > 0.2 ? C.crimson : C.cyan}
        scale={0.9 + 0.1 * p}
      />
      <HudPill
        x={540}
        y={1040}
        label={blast > 0.2 ? "0.02s COMPRESSOR STALL" : "MACH 0.9 · NORMAL INTAKE"}
        color={blast > 0.2 ? C.amber : C.sky}
      />
    </g>
  );
};

const Scene1MissileExhaust: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFire = at(line, "Fire", 0.1);
  const tHot = at(line, "2,000°C", 1.2);
  const launch = ramp(t, tFire, 0.9);
  const choke = ramp(t, tHot, 0.55);
  const mx = lerp(310, 880, launch);
  const p = pop(fps, t, tHot);

  return (
    <g>
      <SkyBackdrop t={t} />
      {/* Zoomed side-profile of F-14 right intake & wing pylon */}
      <g transform="translate(0, 60)">
        <path d="M80,530 L960,470 L990,565 L140,610 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={4} />
        {/* Rectangular Intake Opening */}
        <path d="M470,585 L840,560 L840,740 L430,740 Z" fill="#020617" stroke="#94a3b8" strokeWidth={6} />
        {/* Spinning compressor face inside intake */}
        <ellipse cx={760} cy={650} rx={36} ry={76} fill="#1e293b" stroke={choke > 0.3 ? C.crimson : C.cyan} strokeWidth={4} />

        {/* Missile firing forward with 2,000°C exhaust plume */}
        <g transform={`translate(${mx}, 790)`}>
          <path d={`M-40,0 L${-420 - 120 * launch},-45 L${-420 - 120 * launch},45 Z`} fill="url(#e26FireRev)" opacity={0.92} />
          <path d="M-40,-16 L120,-16 L160,0 L120,16 L-40,16 Z" fill="#f8fafc" stroke="#475569" strokeWidth={3} />
          <polygon points="-35,-16 -55,-34 -15,-16" fill={C.crimson} />
          <polygon points="-35,16 -55,34 -15,16" fill={C.crimson} />
        </g>

        {/* Hot exhaust particles sucked straight into the intake */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const u = ((t * 1.8 + i * 0.16) % 1) * choke;
          const px = lerp(340, 740, u);
          const py = lerp(775, 650, u) + Math.sin(t * 14 + i) * 18;
          return <circle key={i} cx={px} cy={py} r={13} fill={i % 2 === 0 ? C.amber : C.crimson} opacity={choke * 0.9} />;
        })}
      </g>
      <HudPill x={540} y={230} label="2,000°C MISSILE PLUME" color={C.crimson} scale={0.9 + 0.1 * p} />
      <HudPill x={540} y={1040} label="EXHAUST SUCKED INTO INTAKE" color={C.amber} />
    </g>
  );
};

const Scene2NormalCompression: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const p = pop(fps, t, at(line, "squeeze", 1.8));
  return (
    <g>
      <SkyBackdrop t={t} />
      <EngineCutaway t={t} stallAmt={0} reverseAmt={0} bladeSpeed={1.2} />
      <HudPill x={540} y={230} label="COOL AIR · 25:1 COMPRESSION" color={C.cyan} scale={0.9 + 0.1 * p} />
      <HudPill x={310} y={1030} label="INTAKE: 15°C" color={C.sky} />
      <HudPill x={770} y={1030} label="BURNER: 1,500°C" color={C.amber} />
    </g>
  );
};

const Scene3BladeStall: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tStall = at(line, "stalling", 2.0);
  const stall = ramp(t, tStall, 0.5);
  const p = pop(fps, t, tStall);

  return (
    <g>
      <SkyBackdrop t={t} />
      <EngineCutaway t={t} stallAmt={0.35 + 0.65 * stall} reverseAmt={0} bladeSpeed={lerp(1, 0.35, stall)} />
      {/* Zoomed airfoil-blade stall callout circle */}
      <g transform={`translate(540, 315) scale(${0.85 + 0.15 * p})`}>
        <circle cx={0} cy={0} r={135} fill="rgba(2, 6, 23, 0.94)" stroke={C.crimson} strokeWidth={5} />
        <path d="M-75,28 Q-10,-32 80,-6 Q10,12 -75,28 Z" fill="url(#e26Blade)" stroke={C.white} strokeWidth={2} />
        {/* Turbulent separated vortices behind stalled blade */}
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={25 + i * 26}
            cy={-28 + Math.sin(t * 16 + i) * 12}
            r={14}
            fill="none"
            stroke={C.crimson}
            strokeWidth={3}
            strokeDasharray="10 6"
          />
        ))}
        <text x={0} y={88} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={22} fontWeight={900}>
          AIRFOIL STALL
        </text>
      </g>
      <HudPill x={540} y={1030} label="LOW-DENSITY GAS STARVES BLADES" color={C.crimson} />
    </g>
  );
};

const Scene4ReverseCombustion: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRev = at(line, "reverses", 4.2);
  const rev = ramp(t, tRev, 0.45);
  const p = pop(fps, t, at(line, "1,500°C", 1.3));
  const shake = rev > 0.1 ? Math.sin(t * 65) * 9 * rev : 0;

  return (
    <g transform={`translate(${shake}, 0)`}>
      <SkyBackdrop t={t} />
      <EngineCutaway t={t} stallAmt={1} reverseAmt={rev} bladeSpeed={0.2} />
      <HudPill
        x={540}
        y={230}
        label={rev > 0.25 ? "1,500°C BLAST REVERSES!" : "PRESSURE WALL COLLAPSES"}
        color={C.crimson}
        scale={0.9 + 0.1 * p}
      />
      <HudPill
        x={540}
        y={1030}
        label={rev > 0.25 ? "FLOW DIRECTION: BACKWARD" : "PRESSURE: 0 PSI"}
        color={C.amber}
      />
    </g>
  );
};

const Scene5NoseShockwave: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBlast = at(line, "blast", 1.3);
  const blast = ramp(t, tBlast, 0.35);
  const p = pop(fps, t, tBlast);

  return (
    <g>
      <SkyBackdrop t={t} />
      {/* Side-angle F-14 nose & intake blasting orange shockwaves forward */}
      <g transform="translate(0, 40)">
        <path d="M120,630 L520,540 L980,520 L980,740 L480,750 L120,670 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={4} />
        <path d="M350,555 Q460,480 570,545 Z" fill="#0f172a" stroke={C.sky} strokeWidth={4} />
        <rect x={515} y={625} width={150} height={86} rx={12} fill="#020617" stroke="#94a3b8" strokeWidth={5} />

        {/* Orange Mach shockwave rings shooting forward out the intake */}
        <path d={`M520,668 L${lerp(520, 40, blast)},535 L${lerp(520, 40, blast)},805 Z`} fill="url(#e26FireRev)" opacity={0.9} />
        {[0, 1, 2].map((i) => {
          const u = ((t * 2.4 + i * 0.33) % 1) * blast;
          const rx = lerp(500, 90, u);
          return (
            <ellipse
              key={i}
              cx={rx}
              cy={668}
              rx={28 + 30 * u}
              ry={60 + 70 * u}
              fill="none"
              stroke={i === 0 ? "#fef08a" : C.amber}
              strokeWidth={6}
              opacity={1 - u * 0.75}
            />
          );
        })}
      </g>
      <HudPill x={540} y={230} label="ORANGE SHOCKWAVES OUT NOSE" color={C.amber} scale={0.9 + 0.1 * p} />
      <HudPill x={540} y={1030} label="RIGHT ENGINE: 0% THRUST" color={C.crimson} />
    </g>
  );
};

const Scene6FlatSpin: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSpin = at(line, "whips", 1.6);
  const spinAmt = ramp(t, tSpin, 1.4);
  const yawAngle = lerp(0, 34, spinAmt);
  const p = pop(fps, t, tSpin);

  return (
    <g>
      <SkyBackdrop t={t} tilt={-yawAngle * 0.4} />
      {/* Top-down F-14 rotating into asymmetric flat spin */}
      <g transform={`translate(540, 650) rotate(${yawAngle})`}>
        {/* Swept Wings */}
        <path d="M-75,-120 L-360,180 L-300,220 L-55,30 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={4} />
        <path d="M75,-120 L360,180 L300,220 L55,30 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={4} />
        {/* Fuselage + Nose */}
        <path d="M0,-330 L65,-130 L95,210 L-95,210 L-65,-130 Z" fill="url(#e26Fuselage)" stroke="#334155" strokeWidth={4} />
        <ellipse cx={0} cy={-165} rx={22} ry={58} fill="#0f172a" stroke={C.sky} strokeWidth={3} />

        {/* Left Engine: Full Afterburner (100% Thrust) */}
        <ellipse cx={-56} cy={220} rx={24} ry={18} fill={C.cyan} />
        <path d="M-82,225 L-56,430 L-30,225 Z" fill="url(#e26GlowCyan)" opacity={0.95} />
        <path d="M-70,225 L-56,370 L-42,225 Z" fill="#a5f3fc" opacity={0.9} />

        {/* Right Engine: Dead & Smoking (0% Thrust) */}
        <ellipse cx={56} cy={220} rx={24} ry={18} fill="#1e293b" stroke={C.crimson} strokeWidth={4} />
        <circle cx={56} cy={275} r={24} fill={C.slate} opacity={0.55} />

        {/* Asymmetric yaw torque arc */}
        <path
          d="M-210,-150 A260,260 0 0,1 220,-120"
          fill="none"
          stroke={C.crimson}
          strokeWidth={8}
          strokeDasharray="24 14"
          opacity={spinAmt}
        />
        <polygon points="220,-120 190,-148 242,-152" fill={C.crimson} opacity={spinAmt} />
      </g>
      <HudPill x={300} y={220} label="LEFT: 100% THRUST" color={C.cyan} />
      <HudPill x={780} y={220} label="RIGHT: 0% THRUST" color={C.crimson} />
      <HudPill x={540} y={1040} label="ASYMMETRIC YAW · FLAT SPIN" color={C.amber} scale={0.9 + 0.1 * p} />
    </g>
  );
};

const Scene7LoopDebate: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const optCut = pop(fps, t, at(line, "cut", 0.7));
  const optEject = pop(fps, t, at(line, "eject", 2.3));
  const p = pop(fps, t, 0.08);
  // Transition back to Frame-0 twin-turbine look for seamless loop
  const loopBlast = 0.25 + 0.25 * Math.sin(t * 6);

  return (
    <g>
      <SkyBackdrop t={t} />
      <F14FrontPair t={t} rightBlast={loopBlast} />
      <HumanScale x={150} y={880} label="1.8m PILOT" />

      {/* Binary engineering debate cards inside safe zone */}
      <g transform={`translate(285, 325) scale(${0.92 + 0.08 * optCut})`}>
        <rect x={-205} y={-44} width={410} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.cyan} strokeWidth={optCut > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={26} fontWeight={900}>
          CUT LAST ENGINE
        </text>
      </g>

      <g transform={`translate(795, 325) scale(${0.92 + 0.08 * optEject})`}>
        <rect x={-205} y={-44} width={410} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.crimson} strokeWidth={optEject > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={26} fontWeight={900}>
          EJECT NOW
        </text>
      </g>

      <HudPill
        x={540}
        y={200}
        label="YOUR CALL: CUT ENGINE OR EJECT?"
        color={optEject > 0.3 ? C.crimson : C.cyan}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE26: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1MissileExhaust t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2NormalCompression t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3BladeStall t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4ReverseCombustion t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5NoseShockwave t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6FlatSpin t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopDebate t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e26",
  component: EpisodeE26,
};

export default def;
