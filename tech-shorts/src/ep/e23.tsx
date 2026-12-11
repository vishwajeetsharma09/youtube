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
  darkMetal: "#1e293b",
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
    <linearGradient id="e23Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="55%" stopColor="#0b1730" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e23Tarmac" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="35%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e23Hull" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="52%" stopColor="#cbd5e1" />
      <stop offset="82%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e23Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="48%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e23Titanium" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="50%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e23Flame" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="e23GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e23GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.92} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e23GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fca5a5" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.42} />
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
      <rect x={-w / 2} y={-27} width={w} height={54} rx={27} fill="rgba(2, 6, 23, 0.9)" stroke={color} strokeWidth={3} />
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
    <rect x={-18} y={-34} width={9} height={4} rx={2} fill="#fbbf24" transform="rotate(-25 -14 -32)" />
    <rect x={9} y={-34} width={9} height={4} rx={2} fill="#fbbf24" transform="rotate(25 14 -32)" />
  </g>
);

const TarmacBackdrop: React.FC<{ t: number }> = ({ t }) => {
  const pulse = 0.55 + 0.45 * Math.sin(t * 4);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e23Sky)" />
      <rect x={0} y={950} width={1080} height={970} fill="url(#e23Tarmac)" />
      <line x1={0} y1={950} x2={1080} y2={950} stroke="#334155" strokeWidth={3} />
      {/* Taxiway centerline & amber edge lights */}
      <line x1={540} y1={950} x2={540} y2={1920} stroke="#f59e0b" strokeWidth={6} strokeDasharray="36 28" opacity={0.45} />
      {[120, 290, 790, 960].map((lx, i) => (
        <g key={i}>
          <circle cx={lx} cy={956} r={16} fill="url(#e23GlowAmber)" opacity={pulse} />
          <circle cx={lx} cy={956} r={5} fill="#fde047" />
        </g>
      ))}
    </g>
  );
};

const FanRotor: React.FC<{ cx: number; cy: number; r: number; angleDeg: number; blades?: number; glowColor?: string }> = ({
  cx,
  cy,
  r,
  angleDeg,
  blades = 18,
  glowColor,
}) => (
  <g transform={`translate(${cx}, ${cy})`}>
    {glowColor && <circle cx={0} cy={0} r={r * 1.15} fill={glowColor} opacity={0.45} />}
    <circle cx={0} cy={0} r={r} fill="#090d16" stroke="url(#e23Steel)" strokeWidth={Math.max(6, r * 0.12)} />
    <g transform={`rotate(${angleDeg})`}>
      {Array.from({ length: blades }).map((_, i) => {
        const a = (i * 360) / blades;
        return (
          <path
            key={i}
            d={`M0,0 L${-r * 0.1},${-r * 0.88} L${r * 0.12},${-r * 0.88} Z`}
            fill={i % 2 === 0 ? "#94a3b8" : "#64748b"}
            transform={`rotate(${a})`}
          />
        );
      })}
    </g>
    <circle cx={0} cy={0} r={r * 0.25} fill="#0f172a" stroke="#e2e8f0" strokeWidth={3} />
    <path d={`M${-r * 0.12},0 Q0,${-r * 0.16} ${r * 0.12},0`} fill="none" stroke="#f8fafc" strokeWidth={3} transform={`rotate(${angleDeg})`} />
  </g>
);

const AirlinerRampView: React.FC<{
  t: number;
  fanAngle: number;
  tailGlow: number;
  wingPulse?: number;
  tailExhaust?: boolean;
}> = ({ t, fanAngle, tailGlow, wingPulse = 0, tailExhaust = false }) => {
  const beacon = 0.35 + 0.65 * Math.max(0, Math.sin(t * 5));
  return (
    <g>
      {/* Ground shadow */}
      <ellipse cx={540} cy={985} rx={420} ry={24} fill="#020617" opacity={0.8} />

      {/* Vertical tail fin + tail cone */}
      <path d="M510,560 L540,295 L578,295 L566,565 Z" fill="url(#e23Hull)" stroke="#334155" strokeWidth={3} />
      <path d="M518,565 L562,565 L550,625 L530,625 Z" fill="url(#e23Titanium)" stroke="#1e293b" strokeWidth={2} />
      {/* Tail cone APU exhaust glow */}
      {tailGlow > 0.05 && (
        <circle cx={540} cy={628} r={70} fill="url(#e23GlowAmber)" opacity={tailGlow} />
      )}
      {tailExhaust && (
        <g transform="translate(540, 628)">
          <ellipse cx={0} cy={22} rx={16 + 4 * Math.sin(t * 24)} ry={34 + 8 * Math.cos(t * 20)} fill="url(#e23GlowAmber)" opacity={0.85} />
          <ellipse cx={0} cy={12} rx={8} ry={16} fill="#fef08a" opacity={0.9} />
        </g>
      )}

      {/* Swept main wings */}
      <path d="M460,670 L60,790 L70,835 L465,755 Z" fill="url(#e23Hull)" stroke="#475569" strokeWidth={3} />
      <path d="M620,670 L1020,790 L1010,835 L615,755 Z" fill="url(#e23Hull)" stroke="#475569" strokeWidth={3} />

      {/* Main landing gear */}
      {[430, 650].map((gx, i) => (
        <g key={i}>
          <rect x={gx - 8} y={760} width={16} height={210} fill="url(#e23Steel)" />
          <rect x={gx - 28} y={945} width={22} height={42} rx={8} fill="#0f172a" stroke="#334155" strokeWidth={3} />
          <rect x={gx + 6} y={945} width={22} height={42} rx={8} fill="#0f172a" stroke="#334155" strokeWidth={3} />
        </g>
      ))}
      <rect x={533} y={770} width={14} height={205} fill="url(#e23Steel)" />
      <rect x={520} y={950} width={40} height={36} rx={8} fill="#0f172a" stroke="#334155" strokeWidth={3} />

      {/* Twin underwing turbofans */}
      {[295, 785].map((ex, i) => (
        <g key={i}>
          {wingPulse > 0.1 && <circle cx={ex} cy={835} r={128} fill="url(#e23GlowCrimson)" opacity={wingPulse} />}
          <FanRotor cx={ex} cy={835} r={96} angleDeg={fanAngle} />
        </g>
      ))}

      {/* Nose fuselage barrel */}
      <ellipse cx={540} cy={695} rx={86} ry={108} fill="url(#e23Hull)" stroke="#475569" strokeWidth={4} />
      {/* Cockpit windshield */}
      <path d="M484,652 Q540,636 596,652 L584,678 Q540,668 496,678 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth={2.5} />
      {/* Anti-collision beacon */}
      <circle cx={540} cy={586} r={18} fill="url(#e23GlowCrimson)" opacity={beacon} />
      <circle cx={540} cy={586} r={5} fill="#fda4af" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes 0..8                                                         */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const twinPop = ramp(t, at(line, "twin", 2.69), 0.4);
  const lockPop = ramp(t, at(line, "neither", 4.3), 0.35);
  // Subtle shudder when attempting start, never spinning up
  const shudder = lockPop > 0 ? Math.sin(t * 42) * 2.5 * (1 - lockPop * 0.4) : Math.sin(t * 2.5) * 1.5;
  const pillScale = 0.9 + 0.1 * pop(fps, t, 0.25);

  return (
    <g>
      <TarmacBackdrop t={t} />
      <AirlinerRampView t={t} fanAngle={shudder} tailGlow={0.25} wingPulse={lockPop * 0.7} />
      <HumanScale x={180} y={975} scale={1.15} />

      {twinPop > 0.1 && (
        <g opacity={twinPop}>
          <circle cx={295} cy={835} r={116} fill="none" stroke={lockPop > 0.3 ? C.crimson : C.cyan} strokeWidth={4} strokeDasharray="12 8" />
          <circle cx={785} cy={835} r={116} fill="none" stroke={lockPop > 0.3 ? C.crimson : C.cyan} strokeWidth={4} strokeDasharray="12 8" />
        </g>
      )}

      <HudPill
        x={540}
        y={175}
        label={lockPop > 0.3 ? "0 RPM SELF-START · ENGINES LOCKED" : "200-TON TWIN-JET AIRLINER"}
        color={lockPop > 0.3 ? C.crimson : C.cyan}
        scale={pillScale}
      />
    </g>
  );
};

const Scene1BatteryFail: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const drain = ramp(t, at(line, "drains", 1.92), 1.0);
  const heavy = ramp(t, at(line, "heavy", 4.2), 0.5);
  const volts = lerp(28.0, 0.4, drain).toFixed(1);
  const bladeTwitch = drain < 0.7 ? Math.sin(t * 36) * 2.2 : 0;

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#070c17" />
      {/* Subtle hangar floor */}
      <rect x={0} y={960} width={1080} height={960} fill="#0f172a" />

      {/* Heavy copper jumper cable from 28V battery to giant fan hub */}
      <path d="M295,620 C420,620 420,640 530,640" fill="none" stroke="#dc2626" strokeWidth={18} strokeLinecap="round" />
      <path d="M295,660 C420,660 420,690 530,690" fill="none" stroke="#334155" strokeWidth={18} strokeLinecap="round" />

      {/* Dying current pulses along cable */}
      {drain < 0.85 &&
        [0, 1, 2].map((i) => {
          const u = ((t * 1.4 + i * 0.33) % 1);
          const px = lerp(295, 520, u);
          return <circle key={i} cx={px} cy={620} r={9} fill={C.cyan} opacity={(1 - drain) * 0.9} />;
        })}

      {/* 28V Aircraft Battery Unit (Left) */}
      <g transform="translate(185, 590)">
        <rect x={-115} y={-110} width={230} height={220} rx={20} fill="url(#e23Titanium)" stroke={drain > 0.5 ? C.crimson : C.cyan} strokeWidth={4} />
        <rect x={-85} y={-78} width={170} height={64} rx={10} fill="#020617" stroke="#334155" strokeWidth={2} />
        <text x={0} y={-34} textAnchor="middle" fill={drain > 0.5 ? C.crimson : C.emerald} fontFamily={FONT} fontSize={38} fontWeight={900}>
          {volts}V
        </text>
        {/* Battery charge bar */}
        <rect x={-85} y={8} width={170} height={26} rx={6} fill="#1e293b" />
        <rect x={-81} y={12} width={Math.max(4, 162 * (1 - drain))} height={18} rx={4} fill={drain > 0.5 ? C.crimson : C.emerald} />
        <text x={0} y={76} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={20} fontWeight={800}>
          28V BATTERY
        </text>
      </g>

      {/* Giant Turbofan Rotor (Right) */}
      <FanRotor
        cx={760}
        cy={660}
        r={235}
        angleDeg={bladeTwitch}
        blades={20}
        glowColor={heavy > 0.2 ? "url(#e23GlowCrimson)" : undefined}
      />

      <HudPill
        x={540}
        y={175}
        label={drain > 0.65 ? "28V DRAINED FLAT · TOO HEAVY" : "28V BATTERY vs TITANIUM FAN"}
        color={drain > 0.65 ? C.crimson : C.amber}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

const Scene2TailCutaway: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const peel = ramp(t, at(line, "peel", 0.65), 1.1);
  const expose = ramp(t, at(line, "expose", 2.6), 0.7);
  const apuSpin = t * 180 * expose;

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e23Sky)" />
      <rect x={0} y={1020} width={1080} height={900} fill="url(#e23Tarmac)" />

      {/* Rear fuselage & vertical stabilizer macro profile */}
      <g transform="translate(80, 110)">
        {/* Vertical tail fin */}
        <path d="M360,420 L480,100 L610,100 L560,430 Z" fill="url(#e23Hull)" stroke="#475569" strokeWidth={4} />
        {/* Main rear fuselage */}
        <path d="M0,410 L560,420 L790,505 L790,625 L560,670 L0,690 Z" fill="url(#e23Hull)" stroke="#475569" strokeWidth={4} />

        {/* Dark interior APU bay */}
        <path d="M510,455 L780,505 L780,620 L510,640 Z" fill="#070b14" stroke="#334155" strokeWidth={3} />

        {/* Hidden 3rd Jet (APU) revealed inside */}
        <g transform="translate(625, 558)" opacity={0.3 + 0.7 * expose}>
          <circle cx={0} cy={0} r={110} fill="url(#e23GlowCyan)" opacity={expose * 0.75} />
          <rect x={-90} y={-44} width={175} height={88} rx={18} fill="url(#e23Steel)" stroke={C.cyan} strokeWidth={3} />
          <polygon points="85,-28 145,-18 145,18 85,28" fill="url(#e23Titanium)" stroke={C.amber} strokeWidth={2.5} />
          <circle cx={-62} cy={0} r={26} fill="#0f172a" stroke={C.cyan} strokeWidth={2.5} />
          <line x1={-62} y1={-22} x2={-62} y2={22} stroke={C.cyan} strokeWidth={4} transform={`rotate(${apuSpin} -62 0)`} />
          <line x1={-84} y1={0} x2={-40} y2={0} stroke={C.cyan} strokeWidth={4} transform={`rotate(${apuSpin} -62 0)`} />
        </g>

        {/* Peeling tail cone cowling */}
        <g transform={`translate(${peel * 110}, ${-peel * 135}) rotate(${-peel * 28} 700 560)`}>
          <path d="M530,422 L910,535 L910,585 L530,666 Z" fill="url(#e23Hull)" stroke="#64748b" strokeWidth={4} />
          <line x1={650} y1={458} x2={650} y2={640} stroke="#475569" strokeWidth={2} strokeDasharray="8 6" />
        </g>
      </g>

      <HudPill
        x={540}
        y={175}
        label={expose > 0.4 ? "HIDDEN 3RD JET EXPOSED" : "TAIL CONE ACCESS BAY"}
        color={expose > 0.4 ? C.cyan : C.amber}
        scale={0.9 + 0.1 * pop(fps, t, 0.25)}
      />
    </g>
  );
};

const Scene3ApuBatteryStart: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const startProg = ramp(t, at(line, "starts", 3.0), 1.4);
  const rpm = lerp(0, 100, startProg);
  const spin = t * t * 380 * Math.max(0.1, startProg);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#050914" />
      <rect x={40} y={240} width={1000} height={860} rx={36} fill="#0b1220" stroke="#1e293b" strokeWidth={4} />

      {/* 28V Battery feeding APU electric starter */}
      <g transform="translate(215, 760)">
        <rect x={-95} y={-65} width={190} height={130} rx={16} fill="url(#e23Titanium)" stroke={C.emerald} strokeWidth={3} />
        <text x={0} y={-8} textAnchor="middle" fill={C.emerald} fontFamily={FONT} fontSize={32} fontWeight={900}>28V DC</text>
        <text x={0} y={32} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={18} fontWeight={700}>STARTER BUS</text>
      </g>

      <path d="M215,695 L215,540 L330,540" fill="none" stroke={C.cyan} strokeWidth={8} />
      {[0, 1, 2].map((i) => {
        const u = (t * 2.2 + i * 0.33) % 1;
        const px = lerp(215, 330, u);
        return <circle key={i} cx={px} cy={540} r={8} fill="#a5f3fc" />;
      })}

      {/* Macro APU Miniature Turbine Cutaway */}
      <g transform="translate(590, 540)">
        <circle cx={0} cy={0} r={240} fill="url(#e23GlowCyan)" opacity={0.25 + 0.45 * startProg} />
        {/* Electric starter motor */}
        <rect x={-260} y={-55} width={95} height={110} rx={14} fill="url(#e23Steel)" stroke={C.cyan} strokeWidth={3} />
        {/* Compressor + Combustor + Turbine housing */}
        <rect x={-165} y={-105} width={350} height={210} rx={28} fill="url(#e23Titanium)" stroke="#64748b" strokeWidth={4} />
        {/* Spinning compressor & turbine discs */}
        {[-95, -45, 55, 110].map((bx, i) => (
          <g key={i} transform={`translate(${bx}, 0)`}>
            <rect x={-10} y={-76} width={20} height={152} rx={6} fill="#94a3b8" />
            <line
              x1={0}
              y1={-72}
              x2={0}
              y2={72}
              stroke={C.cyan}
              strokeWidth={4}
              opacity={0.4 + 0.6 * Math.abs(Math.sin((spin + i * 40) * 0.05))}
            />
          </g>
        ))}
        {/* Central shaft */}
        <rect x={-175} y={-12} width={370} height={24} rx={8} fill="url(#e23Steel)" />
        {/* Exhaust cone */}
        <polygon points="185,-65 295,-38 295,38 185,65" fill="url(#e23Titanium)" stroke="#475569" strokeWidth={3} />
      </g>

      <HudPill
        x={540}
        y={175}
        label={`APU MINIATURE TURBINE · ${Math.round(rpm)}% RPM`}
        color={startProg > 0.3 ? C.cyan : C.emerald}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

const Scene4BleedAir40Psi: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const burn = ramp(t, at(line, "burns", 0.2), 0.5);
  const blast = ramp(t, at(line, "40 PSI", 1.9), 0.8);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e23Sky)" />
      {/* Fuselage cutaway frame */}
      <path d="M40,470 L780,470 L990,540 L990,650 L780,710 L40,710 Z" fill="#0f172a" stroke="#475569" strokeWidth={5} />
      {/* Fuselage structural ribs */}
      {[120, 220, 320, 420, 520, 620, 720].map((rx) => (
        <line key={rx} x1={rx} y1={475} x2={rx} y2={705} stroke="#1e293b" strokeWidth={8} />
      ))}

      {/* APU burning fuel in tail */}
      <g transform="translate(835, 590)">
        <circle cx={0} cy={0} r={115} fill="url(#e23GlowAmber)" opacity={0.35 + 0.55 * burn} />
        <rect x={-70} y={-48} width={140} height={96} rx={16} fill="url(#e23Steel)" stroke={C.amber} strokeWidth={3} />
        <polygon points="70,-28 165,-16 165,16 70,28" fill="url(#e23Flame)" opacity={0.5 + 0.5 * Math.sin(t * 25)} />
      </g>

      {/* Long pneumatic bleed-air duct running forward */}
      <rect x={70} y={564} width={710} height={44} rx={16} fill="#020617" stroke={C.cyan} strokeWidth={4} />
      {/* 40 PSI compressed air particles surging forward (right to left) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const u = (t * (1.2 + blast * 1.4) + i / 12) % 1;
        const px = lerp(755, 85, u);
        return (
          <g key={i} opacity={0.3 + 0.7 * blast}>
            <circle cx={px} cy={586 + Math.sin(i * 2 + t * 14) * 8} r={9} fill="#a5f3fc" />
            <line x1={px} y1={586} x2={px + 34} y2={586} stroke={C.cyan} strokeWidth={4} opacity={0.65} />
          </g>
        );
      })}

      {/* Forward manifold arrow */}
      <polygon points="65,586 115,556 115,616" fill={C.cyan} opacity={0.5 + 0.5 * blast} />

      <HudPill
        x={540}
        y={175}
        label={blast > 0.35 ? "40 PSI BLEED AIR · FORWARD DUCT" : "APU COMBUSTION IGNITED"}
        color={blast > 0.35 ? C.cyan : C.amber}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

const Scene5AirStarter: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const slam = ramp(t, at(line, "slams", 0.75), 0.7);
  const starterAngle = t * 520 * slam;

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#070c17" />
      {/* Silent wing engine nacelle cutaway */}
      <rect x={390} y={390} width={540} height={460} rx={65} fill="#0f172a" stroke="url(#e23Steel)" strokeWidth={8} />
      <FanRotor cx={660} cy={620} r={195} angleDeg={starterAngle * 0.25} blades={18} />

      {/* Bleed air pipe entering from fuselage pylon */}
      <path d="M40,490 L240,490 L240,620 L315,620" fill="none" stroke={C.cyan} strokeWidth={28} strokeLinecap="round" strokeLinejoin="round" />
      {[0, 1, 2, 3].map((i) => {
        const u = (t * 2.1 + i * 0.25) % 1;
        const px = u < 0.65 ? lerp(50, 240, u / 0.65) : 240;
        const py = u < 0.65 ? 490 : lerp(490, 620, (u - 0.65) / 0.35);
        return <circle key={i} cx={px} cy={py} r={10} fill="#a5f3fc" />;
      })}

      {/* Pneumatic Air Turbine Starter bolted onto engine */}
      <g transform="translate(365, 620)">
        <circle cx={0} cy={0} r={105} fill="url(#e23GlowCyan)" opacity={0.35 + 0.55 * slam} />
        <rect x={-62} y={-68} width={124} height={136} rx={20} fill="url(#e23Steel)" stroke={C.cyan} strokeWidth={4} />
        <FanRotor cx={0} cy={0} r={46} angleDeg={starterAngle} blades={10} />
      </g>

      <HudPill
        x={540}
        y={175}
        label="AIR TURBINE STARTER · BOLTED TO CORE"
        color={C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

const Scene6Core25Ignite: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const n2Prog = ramp(t, at(line, "spins", 0.19), 1.6);
  const ignite = ramp(t, at(line, "fuel", 4.04), 0.7);
  const n2Pct = Math.round(lerp(2, 25, n2Prog) + ignite * 7);
  const fanSpin = t * (160 + n2Prog * 360 + ignite * 420);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#050914" />

      {/* Main Turbofan Core + Combustor Glow */}
      <FanRotor
        cx={540}
        cy={620}
        r={260}
        angleDeg={fanSpin}
        blades={20}
        glowColor={ignite > 0.2 ? "url(#e23GlowAmber)" : "url(#e23GlowCyan)"}
      />

      {/* Ignition spark & fuel flame ring inside core */}
      {ignite > 0.1 && (
        <circle
          cx={540}
          cy={620}
          r={130 + 12 * Math.sin(t * 28)}
          fill="none"
          stroke={C.amber}
          strokeWidth={18}
          strokeDasharray="24 14"
          opacity={ignite * 0.9}
        />
      )}

      {/* N2 Speedometer Pill */}
      <g transform="translate(540, 985)">
        <rect x={-210} y={-44} width={420} height={88} rx={22} fill="#0f172a" stroke={ignite > 0.2 ? C.amber : C.emerald} strokeWidth={4} />
        <text x={0} y={14} textAnchor="middle" fill={ignite > 0.2 ? C.amber : C.emerald} fontFamily={FONT} fontSize={42} fontWeight={900}>
          CORE N2: {n2Pct}% {ignite > 0.3 ? "· IGNITED" : ""}
        </text>
      </g>

      <HudPill
        x={540}
        y={175}
        label={ignite > 0.3 ? "FUEL IGNITED · MAIN JET RUNNING" : "SPINNING CORE TO 25% SPEED"}
        color={ignite > 0.3 ? C.amber : C.emerald}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

const Scene7MidAirLifeline: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const fail = ramp(t, at(line, "fail", 1.6), 0.5);
  const lifeline = ramp(t, at(line, "tail", 2.94), 0.9);
  const bank = Math.sin(t * 1.4) * 3.5;

  return (
    <g>
      {/* High-altitude twilight sky */}
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e23Sky)" />
      {/* Passing cloud streaks */}
      {[320, 620, 890].map((cy, i) => {
        const cx = ((1200 - t * (160 + i * 40)) % 1350) - 150;
        return <rect key={i} x={cx} y={cy} width={220} height={10} rx={5} fill="#334155" opacity={0.35} />;
      })}

      <g transform={`translate(540, 630) rotate(${bank}) translate(-540, -630)`}>
        <AirlinerRampView
          t={t}
          fanAngle={fail > 0.5 ? 0 : t * 300}
          tailGlow={lifeline}
          wingPulse={fail * 0.85}
          tailExhaust={lifeline > 0.25}
        />

        {/* Glowing cyan power lifeline from tail APU to cockpit */}
        {lifeline > 0.1 && (
          <g opacity={lifeline}>
            <line x1={540} y1={590} x2={540} y2={670} stroke={C.cyan} strokeWidth={8} strokeDasharray="16 10" />
            <circle cx={540} cy={670} r={34} fill="url(#e23GlowCyan)" />
          </g>
        )}
      </g>

      <HudPill
        x={540}
        y={175}
        label={lifeline > 0.4 ? "TAIL APU · EMERGENCY POWER LIFELINE" : "DUAL ENGINE FLAMEOUT MID-AIR"}
        color={lifeline > 0.4 ? C.cyan : C.crimson}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

const Scene8LoopFinale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const airOpt = ramp(t, at(line, "compressed", 2.58), 0.4);
  const batOpt = ramp(t, at(line, "batteries", 4.3), 0.4);

  return (
    <g>
      <TarmacBackdrop t={t} />
      <AirlinerRampView t={t} fanAngle={Math.sin(t * 2.5) * 1.5} tailGlow={0.65} tailExhaust />
      <HumanScale x={180} y={975} scale={1.15} />

      {/* Binary choice cards flanking the tail exhaust */}
      <g transform={`translate(250, 390) scale(${0.92 + 0.08 * airOpt})`}>
        <rect x={-165} y={-42} width={330} height={84} rx={20} fill="rgba(2,6,23,0.9)" stroke={C.cyan} strokeWidth={airOpt > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={28} fontWeight={900}>
          40 PSI AIR
        </text>
      </g>

      <g transform={`translate(830, 390) scale(${0.92 + 0.08 * batOpt})`}>
        <rect x={-165} y={-42} width={330} height={84} rx={20} fill="rgba(2,6,23,0.9)" stroke={C.amber} strokeWidth={batOpt > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontSize={28} fontWeight={900}>
          GIANT BATTERIES
        </text>
      </g>

      <HudPill
        x={540}
        y={175}
        label="AIR STARTER vs GIANT BATTERIES?"
        color={batOpt > 0.3 ? C.amber : C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.2)}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE23: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1BatteryFail t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2TailCutaway t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3ApuBatteryStart t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4BleedAir40Psi t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5AirStarter t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6Core25Ignite t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 7 && <Scene7MidAirLifeline t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 8 && <Scene8LoopFinale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e23",
  component: EpisodeE23,
  flags: {},
};

export default def;
