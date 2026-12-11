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
  copper: "#ea580c",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  steelLight: "#cbd5e1",
  steelMid: "#64748b",
  steelDark: "#1e293b",
};

const ramp = (t: number, start: number, dur = 0.35) =>
  clamp01((t - start) / Math.max(0.05, dur));

const easeOut = (u: number) => {
  const c = clamp01(u);
  return 1 - (1 - c) * (1 - c) * (1 - c);
};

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
/* Shared Gradients, Filters & Reusable Macro Components               */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e19OceanBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020817" />
      <stop offset="28%" stopColor="#071b34" />
      <stop offset="68%" stopColor="#041226" />
      <stop offset="100%" stopColor="#020611" />
    </linearGradient>
    <linearGradient id="e19Seabed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="35%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e19Jacket" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="25%" stopColor="#1e293b" />
      <stop offset="75%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e19Steel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="30%" stopColor="#94a3b8" />
      <stop offset="70%" stopColor="#475569" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e19Copper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fdba74" />
      <stop offset="32%" stopColor="#ea580c" />
      <stop offset="70%" stopColor="#9a3412" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="e19Titanium" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="22%" stopColor="#94a3b8" />
      <stop offset="55%" stopColor="#475569" />
      <stop offset="85%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e19Glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ecfeff" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.75} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.85} />
    </linearGradient>
    <radialGradient id="e19GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#67e8f9" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#06b6d4" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e19GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <filter id="e19Blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

const HudPill: React.FC<{ x: number; y: number; label: string; color?: string; scale?: number }> = ({
  x,
  y,
  label,
  color = C.cyan,
  scale = 1,
}) => {
  const w = Math.max(280, label.length * 19 + 72);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="rgba(4, 12, 28, 0.88)" stroke={color} strokeWidth={2.5} />
      <circle cx={-w / 2 + 28} cy={0} r={7} fill={color} />
      <text x={10} y={9} textAnchor="middle" fill="#f8fafc" fontFamily={FONT} fontSize={24} fontWeight={800} letterSpacing={1.1}>
        {label}
      </text>
    </g>
  );
};

const OceanBackdrop: React.FC<{ t: number; showSpaceTop?: boolean; seabedY?: number }> = ({
  t,
  showSpaceTop = false,
  seabedY = 1040,
}) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e19OceanBg)" />
    {showSpaceTop && (
      <g>
        <rect x={0} y={0} width={1080} height={430} fill="#020617" opacity={0.85} />
        {[120, 260, 410, 580, 740, 910, 190, 830].map((sx, i) => (
          <circle key={i} cx={sx} cy={70 + (i % 4) * 75} r={2.2 + (i % 2)} fill="#e2e8f0" opacity={0.55 + 0.35 * Math.sin(t * 2 + i)} />
        ))}
        <path d="M 0 430 Q 540 390 1080 430" fill="none" stroke={C.sky} strokeWidth={3} opacity={0.5} />
        <ellipse cx={540} cy={430} rx={620} ry={40} fill="url(#e19GlowCyan)" opacity={0.18} />
      </g>
    )}
    {/* Underwater caustic rays & marine snow */}
    {[180, 440, 760].map((rx, i) => (
      <polygon
        key={i}
        points={`${rx - 70},380 ${rx + 70},380 ${rx + 180 + Math.sin(t + i) * 20},1150 ${rx - 140},1150`}
        fill="#38bdf8"
        opacity={0.035}
      />
    ))}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const px = ((i * 157 + t * 18) % 1040) + 20;
      const py = 260 + ((i * 113 + Math.sin(t * 1.4 + i) * 24) % 800);
      return <circle key={i} cx={px} cy={py} r={2.5 + (i % 3)} fill="#bae6fd" opacity={0.22} />;
    })}
    {/* Seabed ridge spanning bottom */}
    <path
      d={`M 0 ${seabedY} Q 220 ${seabedY - 35} 480 ${seabedY + 12} T 1080 ${seabedY - 18} L 1080 1920 L 0 1920 Z`}
      fill="url(#e19Seabed)"
    />
    <path
      d={`M 0 ${seabedY} Q 220 ${seabedY - 35} 480 ${seabedY + 12} T 1080 ${seabedY - 18}`}
      fill="none"
      stroke="#334155"
      strokeWidth={3}
    />
  </g>
);

const SatelliteObj: React.FC<{ x: number; y: number; scale?: number; t: number; dim?: boolean; highlight?: boolean }> = ({
  x,
  y,
  scale = 1,
  t,
  dim = false,
  highlight = false,
}) => (
  <g transform={`translate(${x}, ${y + Math.sin(t * 2) * 6}) rotate(-14) scale(${scale})`} opacity={dim ? 0.45 : 1}>
    {highlight && <circle cx={0} cy={0} r={115} fill="url(#e19GlowCyan)" opacity={0.45} />}
    {/* Solar wings */}
    <rect x={-145} y={-26} width={96} height={52} rx={4} fill="#0f172a" stroke="#38bdf8" strokeWidth={2.5} />
    <rect x={49} y={-26} width={96} height={52} rx={4} fill="#0f172a" stroke="#38bdf8" strokeWidth={2.5} />
    {[-120, -95, -70, 74, 99, 124].map((gx, i) => (
      <line key={i} x1={gx} y1={-26} x2={gx} y2={26} stroke="#1e40af" strokeWidth={1.5} />
    ))}
    {/* Gold foil bus */}
    <rect x={-36} y={-32} width={72} height={64} rx={8} fill="url(#e19Copper)" stroke={C.gold} strokeWidth={2} />
    <ellipse cx={0} cy={38} rx={26} ry={10} fill="url(#e19Steel)" />
    <line x1={0} y1={38} x2={0} y2={58} stroke={C.steelLight} strokeWidth={3} />
    <circle cx={0} cy={60} r={5} fill={dim ? C.crimson : C.cyan} />
  </g>
);

const MacroCableCutaway: React.FC<{
  x: number;
  y: number;
  scale?: number;
  t: number;
  armorLock?: number;
  voltageOn?: boolean;
  laserDim?: number;
}> = ({ x, y, scale = 1, t, armorLock = 1, voltageOn = true, laserDim = 0 }) => {
  const pulseX = (t * 260) % 240;
  const arcAlpha = voltageOn ? 0.75 + 0.25 * Math.sin(t * 14) : 0;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Outer polyethylene jacket */}
      <rect x={-420} y={-110} width={300} height={220} rx={16} fill="url(#e19Jacket)" stroke="#475569" strokeWidth={3} />
      {/* Galvanized steel armor wires */}
      {[-88, -62, -36, -10, 16, 42, 68, 94].map((wy, i) => {
        const spread = (1 - armorLock) * (wy < 0 ? -38 : 38);
        return (
          <g key={i} transform={`translate(0, ${spread})`}>
            <rect x={-130} y={wy - 10} width={220} height={20} rx={10} fill="url(#e19Steel)" stroke="#0f172a" strokeWidth={1.5} />
            <ellipse cx={90} cy={wy} rx={6} ry={10} fill="#cbd5e1" />
          </g>
        );
      })}
      {/* Copper power sleeve */}
      <rect x={-40} y={-58} width={260} height={116} rx={12} fill="url(#e19Copper)" stroke="#fdba74" strokeWidth={2} />
      <ellipse cx={220} cy={0} rx={14} ry={58} fill="#7c2d12" stroke="#fdba74" strokeWidth={2} />
      {/* Voltage arcs along copper sleeve */}
      {voltageOn && (
        <g opacity={arcAlpha}>
          <path
            d={`M -20 -64 L ${20 + (t * 40) % 30} -76 L 65 -60 L 125 -78 L 195 -62`}
            fill="none"
            stroke={C.gold}
            strokeWidth={10}
            opacity={0.25}
          />
          <path
            d={`M -20 -64 L ${20 + (t * 40) % 30} -76 L 65 -60 L 125 -78 L 195 -62`}
            fill="none"
            stroke={C.gold}
            strokeWidth={4}
          />
          <circle cx={100 + Math.sin(t * 8) * 60} cy={-66} r={7} fill={C.amber} />
        </g>
      )}
      {/* White insulation & inner glass fiber bundle */}
      <rect x={120} y={-34} width={190} height={68} rx={10} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={2} />
      <rect x={210} y={-18} width={180} height={36} rx={8} fill="#082f49" stroke={C.cyan} strokeWidth={2} />
      {[-9, 0, 9].map((fy, i) => (
        <g key={i}>
          <line x1={210} y1={fy} x2={410} y2={fy} stroke="url(#e19Glass)" strokeWidth={4.5} opacity={1 - laserDim * 0.65} />
          <circle
            cx={210 + ((pulseX + i * 75) % 200)}
            cy={fy}
            r={12}
            fill="url(#e19GlowCyan)"
            opacity={0.75 * (1 - laserDim * 0.75)}
          />
          <circle
            cx={210 + ((pulseX + i * 75) % 200)}
            cy={fy}
            r={5}
            fill="#ecfeff"
            opacity={1 - laserDim * 0.75}
          />
        </g>
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Individual Scenes (0 .. 7)                                          */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSat = at(line, "satellites", 2.03);
  const tCloud = at(line, "cloud", 4.79);
  const tArmor = at(line, "armor", 6.0);
  const satDim = ramp(t, tSat, 0.5) > 0.4;
  const cloudPop = ramp(t, tCloud, 0.35) * (1 - ramp(t, tArmor, 0.4));
  const armorLock = 0.65 + 0.35 * easeOut(ramp(t, tArmor, 0.6));
  const pillPop = pop(fps, t, 0.08, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} showSpaceTop seabedY={1020} />
      {/* Satellite in upper-right orbit */}
      <SatelliteObj x={790} y={280} scale={1.15} t={t} dim={satDim} />
      <path d="M 760 355 L 700 450" stroke={satDim ? C.crimson : C.cyan} strokeWidth={3} strokeDasharray="8 8" opacity={0.55} />

      {/* Brief translucent cloud myth */}
      {cloudPop > 0.02 && (
        <g transform={`translate(280, 320) scale(${0.8 + 0.25 * cloudPop})`} opacity={cloudPop * 0.78}>
          <circle cx={0} cy={0} r={55} fill="#cbd5e1" />
          <circle cx={-50} cy={18} r={42} fill="#cbd5e1" />
          <circle cx={52} cy={18} r={44} fill="#cbd5e1" />
          <rect x={-52} y={14} width={104} height={46} fill="#cbd5e1" />
        </g>
      )}

      {/* Hero macro sliced ocean cable */}
      <MacroCableCutaway x={470} y={760} scale={1.15} t={t} armorLock={armorLock} voltageOn />
      {/* Human gloved hand silhouette / caliper scale reference */}
      <g transform={`translate(185, 930) rotate(-18)`} opacity={0.9}>
        <rect x={-60} y={-22} width={130} height={44} rx={18} fill="#1e293b" stroke="#64748b" strokeWidth={2.5} />
        <rect x={45} y={-26} width={35} height={52} rx={8} fill="#f59e0b" />
      </g>
      <HudPill x={540} y={195} label="SUBSEA CABLE vs SATELLITE" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene1GlassFibers: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const t95 = at(line, "95%", 3.37);
  const tLaser = at(line, "lasers", 6.2);
  const boost = 1 + 0.5 * ramp(t, tLaser, 0.5);
  const pillPop = pop(fps, t, 0.1, 13, 190);
  const badgePop = pop(fps, t, t95, 12, 200);

  return (
    <g>
      <OceanBackdrop t={t} seabedY={1120} />
      {/* Peeled back outer steel & copper collar on left */}
      <g transform="translate(110, 660)">
        <rect x={-120} y={-210} width={220} height={420} rx={24} fill="url(#e19Jacket)" stroke="#475569" strokeWidth={4} />
        <rect x={60} y={-165} width={120} height={330} rx={16} fill="url(#e19Copper)" stroke="#fdba74" strokeWidth={3} />
      </g>

      {/* Macro bundle of hair-thin glass fibers */}
      {[-110, -55, 0, 55, 110].map((fy, idx) => {
        const yPos = 660 + fy;
        const speed = 420 * boost + idx * 45;
        return (
          <g key={idx}>
            <rect x={230} y={yPos - 14} width={860} height={28} rx={14} fill="#082f49" stroke="#38bdf8" strokeWidth={2} opacity={0.9} />
            <line x1={230} y1={yPos} x2={1080} y2={yPos} stroke="url(#e19Glass)" strokeWidth={8} />
            {[0, 1, 2].map((p) => {
              const px = 240 + ((t * speed + p * 290 + idx * 60) % 840);
              return (
                <g key={p}>
                  <ellipse cx={px} cy={yPos} rx={36} ry={14} fill="url(#e19GlowCyan)" opacity={0.75} />
                  <ellipse cx={px} cy={yPos} rx={18} ry={5} fill="#ffffff" />
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Scale reference callout: 95% global data */}
      {badgePop > 0.01 && <HudPill x={540} y={960} label="95% OF GLOBAL DATA" color={C.emerald} scale={badgePop} />}
      <HudPill x={540} y={195} label="HAIR-THIN GLASS FIBERS" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene2LightDims: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tDims = at(line, "dims", 0.72);
  const dimProgress = easeOut(ramp(t, tDims, 1.8));
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} seabedY={940} />
      {/* Long optical fiber spanning left-to-right */}
      <rect x={60} y={580} width={960} height={90} rx={45} fill="#082f49" stroke="#334155" strokeWidth={4} />
      <defs>
        <linearGradient id="e19FadeBeam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#67e8f9" stopOpacity={1} />
          <stop offset="45%" stopColor="#0ea5e9" stopOpacity={lerp(0.85, 0.35, dimProgress)} />
          <stop offset="100%" stopColor="#0f172a" stopOpacity={lerp(0.5, 0.05, dimProgress)} />
        </linearGradient>
      </defs>
      <rect x={80} y={606} width={920} height={38} rx={19} fill="url(#e19FadeBeam)" />

      {/* Moving photon packets that shrink & dim rightward */}
      {[0, 1, 2, 3].map((i) => {
        const u = ((t * 0.42 + i * 0.25) % 1);
        const px = lerp(100, 980, u);
        const op = clamp01(1 - u * (0.4 + 0.65 * dimProgress));
        return <circle key={i} cx={px} cy={625} r={lerp(22, 6, u)} fill="url(#e19GlowCyan)" opacity={op} />;
      })}

      {/* Distance markers on seabed */}
      {[
        { x: 140, label: "0 KM", color: C.cyan },
        { x: 540, label: "40 KM", color: C.amber },
        { x: 920, label: "80 KM", color: C.crimson },
      ].map((m, i) => (
        <g key={i} transform={`translate(${m.x}, 860)`}>
          <line x1={0} y1={-170} x2={0} y2={0} stroke={m.color} strokeWidth={3} strokeDasharray="8 6" opacity={0.75} />
          <circle cx={0} cy={0} r={10} fill={m.color} />
          <text x={0} y={44} textAnchor="middle" fill="#e2e8f0" fontFamily={FONT} fontSize={26} fontWeight={800}>
            {m.label}
          </text>
        </g>
      ))}
      <HudPill x={540} y={195} label="SIGNAL FADES · 50–80 KM" color={C.crimson} scale={pillPop} />
    </g>
  );
};

const Scene3ShorePower: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const t10k = at(line, "10,000V", 1.67);
  const tCopper = at(line, "copper", 4.66);
  const powerOn = ramp(t, t10k, 0.5);
  const sleeveGlow = ramp(t, tCopper, 0.5);
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} seabedY={980} />
      {/* Left shore landing station */}
      <path d="M 0 360 L 290 420 L 340 1000 L 0 1000 Z" fill="#1e293b" stroke="#475569" strokeWidth={3} />
      <rect x={55} y={320} width={170} height={130} rx={12} fill="#334155" stroke="#94a3b8" strokeWidth={3} />
      {/* High voltage transformer coils */}
      {[95, 140, 185].map((cx, i) => (
        <rect key={i} x={cx - 12} y={275} width={24} height={45} rx={6} fill="url(#e19Copper)" stroke={C.gold} strokeWidth={2} />
      ))}
      {powerOn > 0.1 && <circle cx={140} cy={275} r={55} fill="url(#e19GlowAmber)" opacity={0.65 * powerOn} />}

      {/* Cable plunging from shore into macro copper sleeve cutaway */}
      <path d="M 210 430 Q 340 520 400 710" fill="none" stroke="url(#e19Jacket)" strokeWidth={46} strokeLinecap="round" />
      <g transform="translate(650, 710)">
        <rect x={-260} y={-95} width={540} height={190} rx={22} fill="url(#e19Copper)" stroke="#fdba74" strokeWidth={3} />
        <rect x={-260} y={-36} width={560} height={72} rx={12} fill="#082f49" stroke={C.cyan} strokeWidth={2.5} />
        {/* Moving 10,000V DC sparks along copper */}
        {[0, 1, 2, 3].map((k) => {
          const sx = -220 + ((t * 320 + k * 140) % 500);
          return (
            <circle
              key={k}
              cx={sx}
              cy={k % 2 === 0 ? -66 : 66}
              r={10}
              fill={C.gold}
              opacity={0.4 + 0.6 * Math.max(powerOn, sleeveGlow)}
            />
          );
        })}
        {/* Cyan laser pulses inside glass */}
        {[0, 1, 2].map((k) => (
          <ellipse key={k} cx={-200 + ((t * 380 + k * 180) % 520)} cy={0} rx={24} ry={7} fill="#67e8f9" />
        ))}
      </g>
      <HudPill x={540} y={195} label="10,000V DC · COPPER SLEEVE" color={C.amber} scale={pillPop} />
    </g>
  );
};

const Scene4Repeater: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRep = at(line, "repeaters", 5.64);
  const repGlow = ramp(t, tRep, 0.5);
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} seabedY={940} />
      {/* Cable entering & exiting */}
      <rect x={0} y={645} width={1080} height={58} fill="url(#e19Jacket)" />
      {/* Moving DC voltage surges along cable */}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={((t * 340 + i * 220) % 1080)} cy={674} r={16} fill="url(#e19GlowAmber)" opacity={0.9} />
      ))}

      {/* Torpedo-shaped titanium repeater */}
      <g transform="translate(540, 674)">
        {/* Bellmouth strain reliefs */}
        <polygon points="-380,-42 -250,-85 -250,85 -380,42" fill="url(#e19Steel)" stroke="#475569" strokeWidth={3} />
        <polygon points="380,-42 250,-85 250,85 380,42" fill="url(#e19Steel)" stroke="#475569" strokeWidth={3} />
        {/* Main titanium pressure cylinder */}
        <rect x={-260} y={-95} width={520} height={190} rx={36} fill="url(#e19Titanium)" stroke="#cbd5e1" strokeWidth={4} />
        {/* Pressure rings */}
        {[-160, -60, 60, 160].map((rx, i) => (
          <line key={i} x1={rx} y1={-95} x2={rx} y2={95} stroke="#334155" strokeWidth={6} />
        ))}
        {/* Status LED / power coupling glow */}
        <circle cx={0} cy={0} r={34 + 14 * repGlow} fill="url(#e19GlowAmber)" opacity={0.6 + 0.4 * repGlow} />
        <circle cx={0} cy={0} r={12} fill={C.gold} />
      </g>
      <HudPill x={540} y={195} label="TITANIUM REPEATER · 8,000M" color={C.amber} scale={pillPop} />
    </g>
  );
};

const Scene5Amplifier: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBlast = at(line, "blast", 3.66);
  const blastU = easeOut(ramp(t, tBlast, 0.45));
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} seabedY={1080} />
      {/* Cutaway titanium housing */}
      <g transform="translate(540, 650)">
        <rect x={-430} y={-230} width={860} height={460} rx={52} fill="#0f172a" stroke="url(#e19Titanium)" strokeWidth={18} />
        {/* Powered pump laser diodes (amber/gold) */}
        <rect x={-180} y={-165} width={360} height={85} rx={16} fill="#78350f" stroke={C.amber} strokeWidth={3} />
        <text x={0} y={-114} textAnchor="middle" fill={C.gold} fontFamily={FONT} fontSize={26} fontWeight={800}>
          10,000V PUMP DIODES
        </text>
        <line x1={0} y1={-80} x2={0} y2={-15} stroke={C.amber} strokeWidth={18} opacity={0.28} />
        <line x1={0} y1={-80} x2={0} y2={-15} stroke={C.gold} strokeWidth={8} />

        {/* Erbium-doped fiber amplifier coils */}
        <ellipse cx={0} cy={35} rx={165} ry={58} fill="none" stroke={C.cyan} strokeWidth={12} opacity={0.85} />
        <ellipse cx={0} cy={35} rx={135} ry={42} fill="none" stroke="#67e8f9" strokeWidth={6} />
        <circle cx={0} cy={35} r={95} fill="url(#e19GlowCyan)" opacity={0.35 + 0.5 * blastU} />

        {/* Dim incoming laser on left -> blasted full-strength laser on right */}
        <line x1={-430} y1={35} x2={-165} y2={35} stroke={C.sky} strokeWidth={6} opacity={0.35} />
        <line x1={165} y1={35} x2={430} y2={35} stroke={C.cyan} strokeWidth={28} opacity={0.28} />
        <line x1={165} y1={35} x2={430} y2={35} stroke="#ecfeff" strokeWidth={14} />
        {[0, 1, 2].map((i) => (
          <ellipse
            key={i}
            cx={lerp(170, 420, (t * 1.8 + i * 0.33) % 1)}
            cy={35}
            rx={28}
            ry={10}
            fill="#ffffff"
          />
        ))}
      </g>
      <HudPill x={540} y={195} label="OPTICAL AMPLIFIER · 100% BOOST" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene6SeawaterReturn: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSea = at(line, "seawater", 1.85);
  const returnOn = easeOut(ramp(t, tSea, 0.7));
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} seabedY={940} />
      {/* Left & Right Shore Stations */}
      <path d="M 0 380 L 180 420 L 210 960 L 0 960 Z" fill="#1e293b" stroke="#475569" strokeWidth={3} />
      <path d="M 1080 380 L 900 420 L 870 960 L 1080 960 Z" fill="#1e293b" stroke="#475569" strokeWidth={3} />
      <rect x={40} y={320} width={110} height={80} rx={10} fill="url(#e19Copper)" stroke={C.gold} strokeWidth={2.5} />
      <rect x={930} y={320} width={110} height={80} rx={10} fill="url(#e19Copper)" stroke={C.gold} strokeWidth={2.5} />

      {/* Forward DC current through seabed cable */}
      <path d="M 120 400 Q 240 880 540 890 T 960 400" fill="none" stroke="url(#e19Copper)" strokeWidth={22} />
      {[0, 1, 2, 3].map((i) => {
        const u = (t * 0.45 + i * 0.25) % 1;
        const cx = lerp(160, 920, u);
        const cy = 890 - Math.pow((u - 0.5) * 2, 4) * 320;
        return <circle key={i} cx={cx} cy={cy} r={15} fill="url(#e19GlowAmber)" />;
      })}

      {/* Seawater return circuit sweeping back through the ocean */}
      {returnOn > 0.05 && (
        <g opacity={returnOn}>
          <path
            d="M 880 520 Q 540 340 200 520"
            fill="none"
            stroke={C.cyan}
            strokeWidth={18}
            opacity={0.22}
          />
          <path
            d="M 880 520 Q 540 340 200 520"
            fill="none"
            stroke={C.cyan}
            strokeWidth={8}
            strokeDasharray="18 14"
            strokeDashoffset={t * 140}
          />
          {[0, 1, 2, 3].map((i) => {
            const u = (t * 0.42 + i * 0.25) % 1;
            const rx = lerp(880, 200, u);
            const ry = 520 - Math.sin(u * Math.PI) * 110;
            return <circle key={i} cx={rx} cy={ry} r={10} fill="#67e8f9" />;
          })}
        </g>
      )}
      <HudPill x={540} y={195} label="SEAWATER = RETURN WIRE" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene7LoopFinale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSat = at(line, "satellites", 3.75);
  const t10k = at(line, "10,000V", 4.75);
  const satHighlight = ramp(t, tSat, 0.35) > 0.2 && ramp(t, t10k, 0.25) < 0.8;
  const cableHighlight = ramp(t, t10k, 0.35) > 0.2;
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <OceanBackdrop t={t} showSpaceTop seabedY={1020} />
      <SatelliteObj x={790} y={280} scale={1.15} t={t} highlight={satHighlight} />
      <MacroCableCutaway x={470} y={760} scale={1.15} t={t} armorLock={1} voltageOn />
      {cableHighlight && <ellipse cx={540} cy={760} rx={360} ry={150} fill="url(#e19GlowAmber)" opacity={0.28} />}
      <HudPill x={540} y={195} label="SATELLITES vs 10,000V" color={cableHighlight ? C.amber : C.cyan} scale={pillPop} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE19: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1GlassFibers t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2LightDims t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3ShorePower t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4Repeater t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5Amplifier t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6SeawaterReturn t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopFinale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e19",
  component: EpisodeE19,
  flags: {},
};

export default def;
