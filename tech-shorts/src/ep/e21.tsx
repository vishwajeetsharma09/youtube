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
    <linearGradient id="e21Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="40%" stopColor="#0b172a" />
      <stop offset="78%" stopColor="#172a45" />
      <stop offset="100%" stopColor="#0c1524" />
    </linearGradient>
    <linearGradient id="e21Runway" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="22%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e21Nacelle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="25%" stopColor="#cbd5e1" />
      <stop offset="68%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e21IntakeLip" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="45%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e21DarkCore" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="50%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e21HotCore" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#f97316" stopOpacity={0.95} />
      <stop offset="55%" stopColor="#fbbf24" stopOpacity={0.75} />
      <stop offset="100%" stopColor="#ea580c" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e21CyanJet" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.92} />
      <stop offset="55%" stopColor="#22d3ee" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="e21GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="48%" stopColor="#06b6d4" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e21GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#f43f5e" stopOpacity={0.65} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e21GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#f97316" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 18 + 74);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="rgba(2, 6, 23, 0.88)" stroke={color} strokeWidth={3} />
      <circle cx={-w / 2 + 28} cy={0} r={7} fill={color} />
      <text x={10} y={8} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={23} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

const RunwayBackdrop: React.FC<{ t: number; horizonY?: number; scrollSpeed?: number }> = ({
  t,
  horizonY = 930,
  scrollSpeed = 240,
}) => (
  <g>
    <rect x={0} y={0} width={1080} height={horizonY} fill="url(#e21Sky)" />
    {/* Distant airport approach & runway edge lights */}
    {[110, 260, 420, 660, 820, 960].map((lx, i) => (
      <g key={i}>
        <circle cx={lx} cy={horizonY - 12} r={14} fill="url(#e21GlowAmber)" opacity={0.55} />
        <circle cx={lx} cy={horizonY - 12} r={3.5} fill="#fef08a" />
      </g>
    ))}
    {/* Wet asphalt runway */}
    <rect x={0} y={horizonY} width={1080} height={1920 - horizonY} fill="url(#e21Runway)" />
    <rect x={0} y={horizonY} width={1080} height={5} fill="#475569" opacity={0.7} />
    {/* Moving runway centerline dashes */}
    {Array.from({ length: 7 }).map((_, i) => {
      const dx = ((i * 220 + t * scrollSpeed) % 1540) - 240;
      return <rect key={i} x={dx} y={horizonY + 125} width={120} height={12} rx={4} fill="#e2e8f0" opacity={0.45} />;
    })}
    {/* Specular wet tarmac sheen */}
    <ellipse cx={540} cy={horizonY + 80} rx={520} ry={46} fill="url(#e21GlowCyan)" opacity={0.14} />
  </g>
);

const WingPylon: React.FC<{ x?: number; topY?: number; bottomY?: number }> = ({
  x = 460,
  topY = 180,
  bottomY = 470,
}) => (
  <g>
    <path
      d={`M 0 ${topY} L 1080 ${topY + 40} L 1080 ${topY + 135} L 0 ${topY + 95} Z`}
      fill="url(#e21Nacelle)"
      stroke="#475569"
      strokeWidth={3}
    />
    <path
      d={`M ${x - 75} ${topY + 95} L ${x + 175} ${topY + 108} L ${x + 135} ${bottomY} L ${x - 45} ${bottomY} Z`}
      fill="url(#e21DarkCore)"
      stroke="#64748b"
      strokeWidth={3}
    />
  </g>
);

const SpinningFanFace: React.FC<{ cx: number; cy: number; rx?: number; ry?: number; spinDeg: number }> = ({
  cx,
  cy,
  rx = 110,
  ry = 185,
  spinDeg,
}) => {
  const blades = 18;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <ellipse cx={0} cy={0} rx={rx} ry={ry} fill="#020617" stroke="#94a3b8" strokeWidth={6} />
      {Array.from({ length: blades }).map((_, i) => {
        const ang = ((i * (360 / blades) + spinDeg) * Math.PI) / 180;
        const bx = Math.cos(ang) * (rx - 10);
        const by = Math.sin(ang) * (ry - 10);
        return (
          <path
            key={i}
            d={`M 0 0 Q ${bx * 0.45 - Math.sin(ang) * 14} ${by * 0.45 + Math.cos(ang) * 18} ${bx} ${by}`}
            stroke={i % 2 === 0 ? "#64748b" : "#94a3b8"}
            strokeWidth={11}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
      {/* Titanium spinner cone + white spiral */}
      <ellipse cx={-8} cy={0} rx={rx * 0.34} ry={ry * 0.28} fill="#1e293b" stroke="#cbd5e1" strokeWidth={3} />
      <path
        d={`M -16 0 Q ${-10 + Math.cos((spinDeg * Math.PI) / 180) * 20} ${Math.sin((spinDeg * Math.PI) / 180) * 26} ${-4 + Math.cos(((spinDeg + 110) * Math.PI) / 180) * 26} ${Math.sin(((spinDeg + 110) * Math.PI) / 180) * 34}`}
        stroke="#f8fafc"
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
};

const CascadeVanesGrid: React.FC<{ x: number; y: number; w: number; h: number; glow?: number }> = ({
  x,
  y,
  w,
  h,
  glow = 0,
}) => {
  const cols = 6;
  const step = w / cols;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="#020617" stroke="#334155" strokeWidth={3} />
      {glow > 0.05 && (
        <rect x={x} y={y} width={w} height={h} rx={6} fill={C.cyan} opacity={0.22 * glow} />
      )}
      {Array.from({ length: cols - 1 }).map((_, i) => {
        const vx = x + (i + 1) * step;
        return (
          <path
            key={i}
            d={`M ${vx + 10} ${y + h - 4} Q ${vx + 4} ${y + h * 0.5} ${vx - 14} ${y + 4}`}
            stroke="#cbd5e1"
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
    </g>
  );
};

const LandingGearMacro: React.FC<{ cx: number; cy: number; brakeHeat?: number; scale?: number }> = ({
  cx,
  cy,
  brakeHeat = 0,
  scale = 1,
}) => (
  <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
    {/* Oleo strut */}
    <rect x={-16} y={-150} width={32} height={150} rx={8} fill="url(#e21Nacelle)" stroke="#475569" strokeWidth={3} />
    <rect x={-11} y={-55} width={22} height={55} fill="#e2e8f0" />
    {/* Bogie beam */}
    <rect x={-85} y={-12} width={170} height={24} rx={8} fill="#334155" stroke="#64748b" strokeWidth={2} />
    {/* Dual tires */}
    {[-62, 62].map((wx) => (
      <g key={wx} transform={`translate(${wx}, 0)`}>
        <circle cx={0} cy={0} r={58} fill="#0f172a" stroke="#334155" strokeWidth={5} />
        <circle cx={0} cy={0} r={28} fill="#475569" stroke="#cbd5e1" strokeWidth={3} />
        {brakeHeat > 0.05 && (
          <g opacity={brakeHeat}>
            <circle cx={0} cy={0} r={42} fill="url(#e21GlowCrimson)" />
            <circle cx={0} cy={0} r={21} fill="none" stroke="#fb7185" strokeWidth={7} />
          </g>
        )}
      </g>
    ))}
  </g>
);

const GroundMarshaller: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`}>
    <circle cx={0} cy={-78} r={11} fill="#fde047" />
    <rect x={-11} y={-64} width={22} height={36} rx={6} fill="#f97316" stroke="#fef08a" strokeWidth={2} />
    <line x1={-6} y1={-28} x2={-9} y2={0} stroke="#cbd5e1" strokeWidth={7} strokeLinecap="round" />
    <line x1={6} y1={-28} x2={9} y2={0} stroke="#cbd5e1" strokeWidth={7} strokeLinecap="round" />
    <line x1={-12} y1={-56} x2={-28} y2={-78} stroke="#f97316" strokeWidth={6} strokeLinecap="round" />
    <line x1={12} y1={-56} x2={28} y2={-78} stroke="#f97316" strokeWidth={6} strokeLinecap="round" />
    <circle cx={-30} cy={-82} r={5} fill={C.crimson} />
    <circle cx={30} cy={-82} r={5} fill={C.crimson} />
  </g>
);

/* ------------------------------------------------------------------ */
/* Side-Profile Turbofan (Reusable across Scenes 1, 2, 3, 5, 6)       */
/* ------------------------------------------------------------------ */

const NacelleSideProfile: React.FC<{
  cx?: number;
  cy?: number;
  scale?: number;
  sleeveSlide?: number;
  blockerClose?: number;
  cutaway?: boolean;
  coreThrust?: number;
  reverseThrust?: number;
  t: number;
}> = ({
  cx = 540,
  cy = 620,
  scale = 1,
  sleeveSlide = 0,
  blockerClose = 0,
  cutaway = false,
  coreThrust = 0.5,
  reverseThrust = 0,
  t,
}) => {
  const slideX = sleeveSlide * 115;
  const fanSpin = t * 520;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {/* Hot core exhaust plume (right/aft) */}
      {coreThrust > 0.05 && (
        <path
          d={`M 295 -46 L ${420 + coreThrust * 120} -24 L ${420 + coreThrust * 120} 24 L 295 46 Z`}
          fill="url(#e21HotCore)"
          opacity={coreThrust}
        />
      )}

      {/* Main nacelle body */}
      <path
        d="M -280 -145 Q -325 0 -280 145 L 40 145 L 40 -145 Z"
        fill={cutaway ? "#0b1324" : "url(#e21Nacelle)"}
        stroke="#94a3b8"
        strokeWidth={4}
      />

      {/* Inner core engine */}
      <path
        d="M -180 -64 L 220 -52 L 305 -38 L 305 38 L 220 52 L -180 64 Z"
        fill="url(#e21DarkCore)"
        stroke="#64748b"
        strokeWidth={3}
      />

      {/* Spinning fan blades in side-intake */}
      <g>
        {Array.from({ length: 9 }).map((_, i) => {
          const yPos = ((i * 32 + (fanSpin % 288)) % 256) - 128;
          return (
            <rect
              key={i}
              x={-262}
              y={yPos - 7}
              width={44}
              height={14}
              rx={5}
              fill={i % 2 === 0 ? "#cbd5e1" : "#64748b"}
            />
          );
        })}
        <path d="M -295 0 L -250 -42 L -250 42 Z" fill="#334155" stroke="#e2e8f0" strokeWidth={2} />
      </g>

      {/* Cascade vanes exposed under translating sleeve */}
      <CascadeVanesGrid x={35} y={-142} w={122} h={42} glow={reverseThrust} />
      <CascadeVanesGrid x={35} y={100} w={122} h={42} glow={reverseThrust} />

      {/* Cutaway bypass ducts & hydraulic blocker doors */}
      {cutaway && (
        <g>
          {/* Bypass air streamlines */}
          {Array.from({ length: 4 }).map((_, i) => {
            const p = ((t * 1.4 + i * 0.25) % 1);
            const ax = lerp(-210, blockerClose > 0.5 ? 25 : 220, p);
            return (
              <g key={i} opacity={0.85}>
                <line x1={ax} y1={-105} x2={ax + 38} y2={-105} stroke={C.cyan} strokeWidth={5} strokeLinecap="round" />
                <line x1={ax} y1={105} x2={ax + 38} y2={105} stroke={C.cyan} strokeWidth={5} strokeLinecap="round" />
              </g>
            );
          })}
          {/* Upper & Lower hinged blocker doors */}
          <g transform={`translate(45, -66) rotate(${lerp(-85, -8, blockerClose)})`}>
            <rect x={-10} y={-72} width={18} height={74} rx={4} fill="#f59e0b" stroke="#fef08a" strokeWidth={2} />
          </g>
          <g transform={`translate(45, 66) rotate(${lerp(85, 8, blockerClose)})`}>
            <rect x={-10} y={-2} width={18} height={74} rx={4} fill="#f59e0b" stroke="#fef08a" strokeWidth={2} />
          </g>
        </g>
      )}

      {/* Translating outer metal sleeve (slides aft/right) */}
      <g transform={`translate(${slideX}, 0)`}>
        <path
          d="M 25 -148 L 235 -122 L 245 -56 L 25 -56 Z"
          fill={cutaway ? "rgba(203, 213, 225, 0.28)" : "url(#e21Nacelle)"}
          stroke="#94a3b8"
          strokeWidth={3}
        />
        <path
          d="M 25 56 L 245 56 L 235 122 L 25 148 Z"
          fill={cutaway ? "rgba(203, 213, 225, 0.28)" : "url(#e21Nacelle)"}
          stroke="#94a3b8"
          strokeWidth={3}
        />
        {/* Hydraulic actuator rod */}
        <line x1={-slideX + 20} y1={-128} x2={25} y2={-128} stroke="#fbbf24" strokeWidth={6} />
        <line x1={-slideX + 20} y1={128} x2={25} y2={128} stroke="#fbbf24" strokeWidth={6} />
      </g>

      {/* Redirected 45° forward air blast from cascade vanes */}
      {reverseThrust > 0.05 && (
        <g opacity={reverseThrust}>
          <path
            d="M 145 -142 L 35 -142 L -115 -310 L 5 -310 Z"
            fill="url(#e21CyanJet)"
          />
          <path
            d="M 145 142 L 35 142 L -115 310 L 5 310 Z"
            fill="url(#e21CyanJet)"
          />
          {[0, 1, 2].map((k) => {
            const u = (t * 2.2 + k * 0.33) % 1;
            const px = lerp(95, -85, u);
            const pyTop = lerp(-152, -315, u);
            const pyBot = lerp(152, 315, u);
            return (
              <g key={k} stroke={C.white} strokeWidth={4} strokeLinecap="round" opacity={1 - u}>
                <line x1={px} y1={pyTop} x2={px - 26} y2={pyTop - 26} />
                <line x1={px} y1={pyBot} x2={px - 26} y2={pyBot + 26} />
              </g>
            );
          })}
        </g>
      )}

      {/* Bright intake lip highlight */}
      <ellipse cx={-282} cy={0} rx={22} ry={145} fill="none" stroke="url(#e21IntakeLip)" strokeWidth={12} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 8 Line Scenes                                                       */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const spinDeg = t * 480;
  const revBeat = ramp(t, at(line, "reverses", 2.7), 0.35);
  const cantPop = pop(fps, t, at(line, "can't", 6.2));
  const tireSmoke = ramp(t, at(line, "touchdown,", 3.5), 0.45);

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={950} scrollSpeed={320} />
      <WingPylon x={470} topY={190} bottomY={450} />
      <GroundMarshaller x={155} y={950} />

      {/* Main landing gear touching down */}
      <LandingGearMacro cx={845} cy={890} brakeHeat={0.15 * tireSmoke} scale={0.92} />
      {tireSmoke > 0.05 && (
        <g opacity={tireSmoke * 0.65}>
          <ellipse cx={910} cy={942} rx={75 + tireSmoke * 45} ry={22} fill="#cbd5e1" opacity={0.45} />
        </g>
      )}

      {/* Hero 3/4 Macro Turbofan */}
      <g transform="translate(470, 625)">
        <ellipse cx={25} cy={0} rx={225} ry={215} fill="url(#e21Nacelle)" stroke="#64748b" strokeWidth={4} />
        <ellipse cx={-30} cy={0} rx={165} ry={210} fill="url(#e21IntakeLip)" stroke="#e2e8f0" strokeWidth={5} />
        <SpinningFanFace cx={-38} cy={0} rx={138} ry={182} spinDeg={spinDeg} />
        {/* Forward-only rotation arc indicator */}
        {cantPop > 0.05 && (
          <g opacity={cantPop}>
            <path d="M -38 -155 A 125 155 0 0 1 85 -35" fill="none" stroke={C.emerald} strokeWidth={9} strokeLinecap="round" />
            <polygon points="85,-22 102,-50 68,-46" fill={C.emerald} />
          </g>
        )}
      </g>

      <HudPill
        x={540}
        y={165}
        label={cantPop > 0.2 ? "FAN SPINS FORWARD ONLY" : revBeat > 0.2 ? "TOUCHDOWN: 160 MPH" : "HIGH-BYPASS TURBOFAN"}
        color={cantPop > 0.2 ? C.crimson : C.cyan}
        scale={0.95 + 0.05 * cantPop}
      />
    </g>
  );
};

const Scene1SleeveSlides: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const mphPop = pop(fps, t, at(line, "160 mph", 8.47 - line.s));
  const slide = ramp(t, at(line, "slides", 12.85 - line.s), 0.75);

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={950} scrollSpeed={260} />
      <WingPylon x={460} topY={190} bottomY={475} />
      <NacelleSideProfile cx={535} cy={620} scale={1.18} sleeveSlide={slide} t={t} />
      <HudPill
        x={540}
        y={165}
        label={slide > 0.3 ? "OUTER SLEEVE SLIDES OPEN" : "160 MPH TOUCHDOWN"}
        color={slide > 0.3 ? C.amber : C.cyan}
        scale={0.92 + 0.08 * mphPop}
      />
    </g>
  );
};

const Scene2BlockerDoors: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const slam = ramp(t, at(line, "slam", 16.31 - line.s), 0.28);
  const pillPop = pop(fps, t, at(line, "blocker", 15.21 - line.s));

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={980} scrollSpeed={200} />
      <NacelleSideProfile
        cx={535}
        cy={620}
        scale={1.32}
        sleeveSlide={1}
        blockerClose={slam}
        cutaway
        t={t}
      />
      {slam > 0.85 && (
        <ellipse cx={595} cy={620} rx={65} ry={175} fill="url(#e21GlowAmber)" opacity={(1 - (slam - 0.85) * 3) * 0.6} />
      )}
      <HudPill
        x={540}
        y={165}
        label={slam > 0.5 ? "BLOCKER DOORS: SLAMMED SHUT" : "HYDRAULIC BYPASS DOORS"}
        color={C.amber}
        scale={0.94 + 0.06 * pillPop}
      />
    </g>
  );
};

const Scene3TrappedAir: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const pctPop = pop(fps, t, at(line, "80%", 20.73 - line.s));
  const trapPulse = 0.55 + 0.45 * Math.sin(t * 9);

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={980} scrollSpeed={180} />
      <NacelleSideProfile
        cx={535}
        cy={620}
        scale={1.32}
        sleeveSlide={1}
        blockerClose={1}
        cutaway
        coreThrust={0.25}
        reverseThrust={0.35}
        t={t}
      />
      {/* Pressure build-up inside trapped bypass duct */}
      <ellipse cx={505} cy={500} rx={120} ry={44} fill="url(#e21GlowCyan)" opacity={0.45 * trapPulse} />
      <ellipse cx={505} cy={740} rx={120} ry={44} fill="url(#e21GlowCyan)" opacity={0.45 * trapPulse} />
      <HudPill
        x={540}
        y={165}
        label="80% FAN THRUST TRAPPED"
        color={C.cyan}
        scale={0.92 + 0.08 * pctPop}
      />
    </g>
  );
};

const Scene4CascadeVanes: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const degPop = pop(fps, t, at(line, "45°", 28.6 - line.s));

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={1020} scrollSpeed={160} />
      {/* Macro close-up on upper cascade vane bay */}
      <g transform="translate(540, 650) scale(1.65)">
        <rect x={-260} y={-20} width={520} height={190} rx={14} fill="url(#e21DarkCore)" stroke="#64748b" strokeWidth={4} />
        <CascadeVanesGrid x={-120} y={-28} w={240} h={64} glow={0.9} />
        {/* Cyan air streamlines bending 45° forward (up-left) */}
        <path d="M 110 85 Q 15 45 -180 -185 L -55 -185 Q 70 -10 120 45 Z" fill="url(#e21CyanJet)" opacity={0.85} />
        {Array.from({ length: 5 }).map((_, i) => {
          const u = (t * 2 + i * 0.2) % 1;
          const x0 = lerp(80, -145, u);
          const y0 = lerp(55, -175, u);
          return (
            <line
              key={i}
              x1={x0}
              y1={y0}
              x2={x0 - 24}
              y2={y0 - 24}
              stroke={C.white}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={1 - u}
            />
          );
        })}
        {/* 45° angle arc */}
        {degPop > 0.05 && (
          <g opacity={degPop}>
            <line x1={-60} y1={-32} x2={-60} y2={-145} stroke={C.amber} strokeWidth={3} strokeDasharray="7 6" />
            <path d="M -60 -105 A 72 72 0 0 0 -112 -82" fill="none" stroke={C.amber} strokeWidth={5} />
            <text x={-118} y={-122} fill={C.amber} fontFamily={FONT} fontSize={28} fontWeight={900}>
              45°
            </text>
          </g>
        )}
      </g>
      <HudPill
        x={540}
        y={165}
        label="DEFLECTED 45° FORWARD"
        color={C.cyan}
        scale={0.92 + 0.08 * degPop}
      />
    </g>
  );
};

const Scene5ForceBalance: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const brakePop = pop(fps, t, at(line, "400-ton", 36.26 - line.s));

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={960} scrollSpeed={130} />
      <WingPylon x={460} topY={190} bottomY={475} />
      <NacelleSideProfile
        cx={545}
        cy={620}
        scale={1.15}
        sleeveSlide={1}
        blockerClose={1}
        coreThrust={0.9}
        reverseThrust={1}
        t={t}
      />
      {/* Force balance vectors */}
      <g transform="translate(880, 620)">
        <line x1={0} y1={0} x2={115} y2={0} stroke={C.amber} strokeWidth={10} strokeLinecap="round" />
        <polygon points="135,0 105,-16 105,16" fill={C.amber} />
        <text x={55} y={-24} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontSize={24} fontWeight={800}>
          CORE 20%
        </text>
      </g>
      <g transform="translate(210, 620)">
        <line x1={0} y1={0} x2={-135} y2={0} stroke={C.cyan} strokeWidth={12} strokeLinecap="round" />
        <polygon points="-155,0 -120,-18 -120,18" fill={C.cyan} />
        <text x={-68} y={-26} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={24} fontWeight={900}>
          BRAKE 80%
        </text>
      </g>
      <HudPill
        x={540}
        y={165}
        label="BRAKES A 400-TON JET"
        color={C.cyan}
        scale={0.92 + 0.08 * brakePop}
      />
    </g>
  );
};

const Scene6RunwaySpray: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const sprayBeat = ramp(t, at(line, "blasts", 38.85 - line.s), 0.45);
  const mph = Math.round(lerp(145, 62, clamp01(t / Math.max(0.5, line.e - line.s))));

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={930} scrollSpeed={lerp(220, 90, t / 4.5)} />
      <WingPylon x={560} topY={185} bottomY={465} />
      <NacelleSideProfile
        cx={620}
        cy={610}
        scale={1.12}
        sleeveSlide={1}
        blockerClose={1}
        coreThrust={0.7}
        reverseThrust={1}
        t={t}
      />
      {/* Forward-surging wet runway spray plume */}
      {Array.from({ length: 14 }).map((_, i) => {
        const u = (t * 1.9 + i * 0.07) % 1;
        const sx = lerp(520, 60, u);
        const sy = 930 - Math.sin(u * Math.PI) * (95 + (i % 4) * 32);
        const r = 24 + u * 56;
        return <circle key={i} cx={sx} cy={sy} r={r} fill="#e0f2fe" opacity={(1 - u) * (0.28 + 0.25 * sprayBeat)} />;
      })}
      <HudPill x={540} y={165} label={`SPEED: ${mph} MPH`} color={C.emerald} />
    </g>
  );
};

const Scene7LoopFinale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const spinDeg = t * 480;
  const hotPulse = ramp(t, at(line, "red-hot", 45.08 - line.s), 0.35);
  const airPulse = ramp(t, at(line, "redirected", 46.75 - line.s), 0.35);
  const loopFade = ramp(t, 5.7, 0.9);
  const pillPop = pop(fps, t, at(line, "trust", 44.64 - line.s));

  return (
    <g>
      <RunwayBackdrop t={t} horizonY={950} scrollSpeed={320} />
      <WingPylon x={470} topY={190} bottomY={450} />
      <GroundMarshaller x={155} y={950} />

      {/* Red-hot wheel brakes on main landing gear */}
      <LandingGearMacro cx={845} cy={890} brakeHeat={hotPulse * (1 - 0.85 * loopFade)} scale={0.92} />

      {/* Hero 3/4 Macro Turbofan matching Frame 0 */}
      <g transform="translate(470, 625)">
        {airPulse > 0.05 && (
          <g opacity={airPulse * (1 - loopFade)}>
            <ellipse cx={-35} cy={-215} rx={125} ry={55} fill="url(#e21GlowCyan)" />
            <ellipse cx={-35} cy={215} rx={125} ry={55} fill="url(#e21GlowCyan)" />
          </g>
        )}
        <ellipse cx={25} cy={0} rx={225} ry={215} fill="url(#e21Nacelle)" stroke="#64748b" strokeWidth={4} />
        <ellipse cx={-30} cy={0} rx={165} ry={210} fill="url(#e21IntakeLip)" stroke="#e2e8f0" strokeWidth={5} />
        <SpinningFanFace cx={-38} cy={0} rx={138} ry={182} spinDeg={spinDeg} />
      </g>

      <HudPill
        x={540}
        y={165}
        label={airPulse > 0.4 ? "WHEEL BRAKES vs REDIRECTED AIR?" : hotPulse > 0.2 ? "RED-HOT WHEEL BRAKES?" : "WET RUNWAY STOP?"}
        color={airPulse > 0.4 ? C.cyan : hotPulse > 0.2 ? C.crimson : C.amber}
        scale={0.93 + 0.07 * pillPop}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE21: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1SleeveSlides t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2BlockerDoors t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3TrappedAir t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4CascadeVanes t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5ForceBalance t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6RunwaySpray t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopFinale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e21",
  component: EpisodeE21,
  flags: { progress: true, chapters: true },
};

export default def;
