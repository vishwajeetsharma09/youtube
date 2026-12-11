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
    <linearGradient id="e20Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="35%" stopColor="#09172e" />
      <stop offset="72%" stopColor="#0f2544" />
      <stop offset="100%" stopColor="#071122" />
    </linearGradient>
    <linearGradient id="e20Concrete" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="18%" stopColor="#475569" />
      <stop offset="55%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#090d16" />
    </linearGradient>
    <linearGradient id="e20Steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="28%" stopColor="#f8fafc" />
      <stop offset="65%" stopColor="#cbd5e1" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <linearGradient id="e20DarkHull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="35%" stopColor="#334155" />
      <stop offset="75%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e20CopperBell" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="30%" stopColor="#fdba74" />
      <stop offset="65%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#431407" />
    </linearGradient>
    <linearGradient id="e20Water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ecfeff" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.65} />
    </linearGradient>
    <linearGradient id="e20Flame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="25%" stopColor="#fef08a" />
      <stop offset="65%" stopColor="#f97316" stopOpacity={0.9} />
      <stop offset="100%" stopColor="#dc2626" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e20GoldFoil" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="50%" stopColor="#eab308" />
      <stop offset="100%" stopColor="#854d0e" />
    </linearGradient>
    <radialGradient id="e20GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e20GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e20GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fda4af" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#f43f5e" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e20GlowSteam" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.92} />
      <stop offset="55%" stopColor="#e2e8f0" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#cbd5e1" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 19 + 76);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="rgba(2, 6, 23, 0.88)" stroke={color} strokeWidth={3} />
      <circle cx={-w / 2 + 28} cy={0} r={7} fill={color} />
      <text x={12} y={9} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={24} fontWeight={800} letterSpacing={1.1}>
        {label}
      </text>
    </g>
  );
};

const LaunchBackdrop: React.FC<{ t: number; padY?: number }> = ({ t, padY = 1020 }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e20Sky)" />
    {/* Distant stars & twilight horizon */}
    {[
      [140, 140], [310, 95], [760, 130], [920, 210], [840, 340], [190, 380], [980, 480],
    ].map(([sx, sy], i) => (
      <circle key={i} cx={sx} cy={sy} r={2.2} fill="#e2e8f0" opacity={0.35 + 0.3 * Math.sin(t * 2 + i)} />
    ))}
    <ellipse cx={540} cy={padY} rx={680} ry={220} fill="url(#e20GlowCyan)" opacity={0.14} />
    {/* Concrete launch pad deck + flame trench */}
    <rect x={0} y={padY} width={1080} height={1920 - padY} fill="url(#e20Concrete)" />
    <rect x={0} y={padY} width={1080} height={14} fill="#94a3b8" opacity={0.45} />
    {/* Hazard stripes on launch mount rim */}
    {Array.from({ length: 14 }).map((_, i) => (
      <polygon
        key={i}
        points={`${60 + i * 70},${padY + 14} ${95 + i * 70},${padY + 14} ${80 + i * 70},${padY + 34} ${45 + i * 70},${padY + 34}`}
        fill={i % 2 === 0 ? C.amber : "#0f172a"}
        opacity={0.75}
      />
    ))}
    {/* Flame trench recess */}
    <path d={`M 320 ${padY + 34} L 760 ${padY + 34} L 830 ${padY + 180} L 250 ${padY + 180} Z`} fill="#020617" stroke="#334155" strokeWidth={3} />
  </g>
);

const UmbilicalTower: React.FC<{ x?: number; baseY?: number }> = ({ x = 155, baseY = 1020 }) => {
  const topY = 250;
  const levels = 8;
  const step = (baseY - topY) / levels;
  return (
    <g>
      {/* Lattice columns */}
      <rect x={x} y={topY} width={16} height={baseY - topY} fill="url(#e20Steel)" />
      <rect x={x + 115} y={topY} width={16} height={baseY - topY} fill="url(#e20Steel)" />
      {Array.from({ length: levels }).map((_, i) => {
        const y0 = topY + i * step;
        const y1 = y0 + step;
        return (
          <g key={i} stroke="#64748b" strokeWidth={5}>
            <line x1={x + 8} y1={y0} x2={x + 123} y2={y0} />
            <line x1={x + 8} y1={y0} x2={x + 123} y2={y1} />
            <line x1={x + 123} y1={y0} x2={x + 8} y2={y1} />
          </g>
        );
      })}
      {/* Umbilical swing arms */}
      <rect x={x + 128} y={390} width={190} height={16} rx={4} fill="#94a3b8" />
      <rect x={x + 128} y={590} width={180} height={18} rx={4} fill="#64748b" />
      {/* Lightning mast */}
      <line x1={x + 65} y1={topY} x2={x + 65} y2={165} stroke="#cbd5e1" strokeWidth={6} />
      <circle cx={x + 65} cy={165} r={7} fill={C.crimson} />
      {/* Human-scale reference technician on pad walkway */}
      <g transform={`translate(${x + 170}, ${baseY - 46})`}>
        <circle cx={0} cy={8} r={7} fill={C.amber} />
        <rect x={-6} y={16} width={12} height={20} rx={4} fill={C.white} />
        <line x1={-3} y1={36} x2={-5} y2={46} stroke={C.steel} strokeWidth={4} />
        <line x1={3} y1={36} x2={5} y2={46} stroke={C.steel} strokeWidth={4} />
      </g>
    </g>
  );
};

const EngineNozzle: React.FC<{ cx: number; cy: number; scale?: number }> = ({ cx, cy, scale = 1 }) => (
  <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
    <path d="M -22 0 L 22 0 L 38 74 L -38 74 Z" fill="url(#e20CopperBell)" stroke="#fdba74" strokeWidth={2} />
    <ellipse cx={0} cy={74} rx={38} ry={8} fill="#0f172a" stroke="#fb923c" strokeWidth={2} />
    {[-16, 0, 16].map((rx) => (
      <line key={rx} x1={rx * 0.7} y1={4} x2={rx * 1.4} y2={70} stroke="#431407" strokeWidth={2} opacity={0.6} />
    ))}
  </g>
);

const OrbitalRocket: React.FC<{
  cx?: number;
  baseY?: number;
  scale?: number;
  shakeX?: number;
  flame?: number;
  cutawaySat?: boolean;
  satCrack?: number;
}> = ({ cx = 570, baseY = 920, scale = 1, shakeX = 0, flame = 0, cutawaySat = false, satCrack = 0 }) => (
  <g transform={`translate(${cx + shakeX}, ${baseY}) scale(${scale})`}>
    {/* Exhaust plumes */}
    {flame > 0.05 && (
      <g opacity={flame}>
        <ellipse cx={0} cy={95} rx={110} ry={135} fill="url(#e20GlowAmber)" />
        {[-62, 0, 62].map((nx) => (
          <path
            key={nx}
            d={`M ${nx - 26} 0 Q ${nx} ${175 + flame * 70} ${nx + 26} 0 Z`}
            fill="url(#e20Flame)"
          />
        ))}
      </g>
    )}
    {/* 3 Engine Bells */}
    <EngineNozzle cx={-62} cy={-74} scale={0.95} />
    <EngineNozzle cx={62} cy={-74} scale={0.95} />
    <EngineNozzle cx={0} cy={-72} scale={1.08} />
    {/* Aft thrust skirt */}
    <path d="M -92 -130 L 92 -130 L 104 -68 L -104 -68 Z" fill="url(#e20DarkHull)" stroke="#475569" strokeWidth={2} />
    {/* Main propellant tank */}
    <rect x={-92} y={-440} width={184} height={310} fill="url(#e20Steel)" />
    {/* Aerospace roll markings */}
    <rect x={-92} y={-230} width={52} height={70} fill="#0f172a" />
    <rect x={40} y={-230} width={52} height={70} fill="#0f172a" />
    <rect x={-92} y={-440} width={184} height={24} fill="#1e293b" />
    {/* Interstage */}
    <rect x={-92} y={-505} width={184} height={65} fill="url(#e20DarkHull)" />
    {/* Payload fairing */}
    <path d="M -96 -505 L -96 -635 Q -96 -735 0 -775 Q 96 -735 96 -635 L 96 -505 Z" fill="url(#e20Steel)" stroke="#64748b" strokeWidth={2} />
    {cutawaySat && (
      <g>
        <path d="M -76 -515 L -76 -625 Q -76 -705 0 -740 Q 76 -705 76 -625 L 76 -515 Z" fill="#020617" stroke={C.cyan} strokeWidth={3} />
        {/* Gold-foil satellite inside */}
        <g transform={`translate(${satCrack * 6}, ${-615 + satCrack * 4}) rotate(${satCrack * 7})`}>
          <rect x={-26} y={-32} width={52} height={64} rx={6} fill="url(#e20GoldFoil)" stroke="#fef08a" strokeWidth={2} />
          <rect x={-70} y={-14} width={40} height={28} fill="#1d4ed8" stroke={C.sky} strokeWidth={2} />
          <rect x={30} y={-14} width={40} height={28} fill="#1d4ed8" stroke={C.sky} strokeWidth={2} />
          <path d="M -22 -42 Q 0 -64 22 -42 Z" fill="#e2e8f0" />
          {satCrack > 0.2 && (
            <path d="M -18 -20 L 4 0 L -8 18 L 16 28" fill="none" stroke={C.crimson} strokeWidth={4} />
          )}
        </g>
      </g>
    )}
    {/* Grid fins */}
    <rect x={-114} y={-495} width={22} height={34} rx={4} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
    <rect x={92} y={-495} width={22} height={34} rx={4} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
  </g>
);

const DelugeCurtain: React.FC<{ t: number; progress: number; padY?: number }> = ({ t, progress, padY = 1020 }) => {
  if (progress <= 0.02) return null;
  const spread = lerp(40, 390, progress);
  return (
    <g opacity={clamp01(progress * 1.2)}>
      {/* Left & right deluge manifold pipes */}
      <rect x={175} y={padY - 48} width={65} height={48} rx={8} fill="url(#e20Steel)" />
      <rect x={840} y={padY - 48} width={65} height={48} rx={8} fill="url(#e20Steel)" />
      {/* High-pressure water sheets */}
      <path
        d={`M 235 ${padY - 30} Q ${235 + spread * 0.55} ${padY - 85 - Math.sin(t * 14) * 10} ${235 + spread} ${padY + 12} L 235 ${padY + 12} Z`}
        fill="url(#e20Water)"
      />
      <path
        d={`M 845 ${padY - 30} Q ${845 - spread * 0.55} ${padY - 85 - Math.cos(t * 14) * 10} ${845 - spread} ${padY + 12} L 845 ${padY + 12} Z`}
        fill="url(#e20Water)"
      />
      {/* Spray droplets */}
      {Array.from({ length: 12 }).map((_, i) => {
        const u = ((t * 1.6 + i * 0.19) % 1);
        const dir = i % 2 === 0 ? 1 : -1;
        const dx = 540 + dir * lerp(280, 15, u);
        const dy = padY - 25 - Math.sin(u * Math.PI) * (45 + (i % 3) * 18);
        return <circle key={i} cx={dx} cy={dy} r={5 + (i % 3) * 2} fill="#e0f2fe" opacity={0.8} />;
      })}
    </g>
  );
};

const ShockArcs: React.FC<{
  cx: number;
  cy: number;
  t: number;
  count?: number;
  upward?: boolean;
  color?: string;
  opacity?: number;
}> = ({ cx, cy, t, count = 4, upward = false, color = C.crimson, opacity = 0.85 }) => (
  <g opacity={opacity}>
    {Array.from({ length: count }).map((_, i) => {
      const u = (t * 1.35 + i / count) % 1;
      const r = lerp(45, 290, u);
      const ySign = upward ? -1 : 1;
      const yArc = cy + ySign * r * 0.65;
      return (
        <path
          key={i}
          d={`M ${cx - r} ${cy} Q ${cx} ${yArc} ${cx + r} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth={10 - u * 5}
          strokeLinecap="round"
          opacity={1 - u * 0.85}
        />
      );
    })}
  </g>
);

const SteamClouds: React.FC<{ t: number; intensity: number; baseY?: number }> = ({ t, intensity, baseY = 980 }) => {
  if (intensity <= 0.05) return null;
  const puffs = [
    { x: 250, y: baseY - 20, r: 125 },
    { x: 390, y: baseY - 55, r: 145 },
    { x: 540, y: baseY - 40, r: 160 },
    { x: 690, y: baseY - 55, r: 145 },
    { x: 830, y: baseY - 20, r: 125 },
    { x: 160, y: baseY - 60, r: 105 },
    { x: 920, y: baseY - 60, r: 105 },
  ];
  return (
    <g opacity={intensity}>
      {puffs.map((p, i) => {
        const drift = Math.sin(t * 3 + i * 1.4) * 16;
        const scale = 0.85 + 0.25 * Math.sin(t * 2.5 + i);
        return (
          <circle
            key={i}
            cx={p.x + drift}
            cy={p.y - intensity * (20 + (i % 3) * 18)}
            r={p.r * scale * intensity}
            fill="url(#e20GlowSteam)"
          />
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 9 Scenes Synced to e20 Script & Timing                             */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tDrown = at(line, "drowning", 3.34);
  const tFire = at(line, "fire", 4.28);
  const tShatter = at(line, "shatters", 5.31);
  const flood = ramp(t, tDrown, 0.7);
  const flame = 0.45 + 0.55 * ramp(t, tFire, 0.4);
  const shatter = ramp(t, tShatter, 0.35);
  const shake = shatter > 0.1 ? Math.sin(t * 55) * 9 * shatter : Math.sin(t * 24) * 1.5;
  const pillPop = pop(fps, t, 0.1);

  return (
    <g>
      <LaunchBackdrop t={t} />
      <UmbilicalTower />
      <OrbitalRocket cx={580} baseY={930} scale={0.96} shakeX={shake} flame={flame} />
      <DelugeCurtain t={t} progress={0.28 + flood * 0.72} />
      {shatter > 0.08 && <ShockArcs cx={580} cy={970} t={t} upward color={C.crimson} opacity={shatter} />}
      <HudPill x={540} y={170} label={shatter > 0.2 ? "NOT FIRE — SHOCKWAVES" : "ORBITAL LAUNCH PAD"} color={shatter > 0.2 ? C.crimson : C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene1DelugeErupts: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tGal = at(line, "300,000", 1.2);
  const tErupt = at(line, "erupt", 4.1);
  const flood = 0.25 + 0.75 * ramp(t, tGal, 1.4);
  const spray = ramp(t, tErupt, 0.5);
  const pillPop = pop(fps, t, tGal - 0.1);

  return (
    <g>
      <LaunchBackdrop t={t} padY={980} />
      {/* Macro view of lower rocket skirt & pad deck */}
      <OrbitalRocket cx={540} baseY={855} scale={1.18} shakeX={Math.sin(t * 18) * 1.5} flame={0.25} />
      <DelugeCurtain t={t} progress={flood} padY={980} />
      {spray > 0.1 && <ellipse cx={540} cy={970} rx={420} ry={75} fill="url(#e20GlowCyan)" opacity={0.45 * spray} />}
      <HudPill x={540} y={175} label="300,000 GAL DELUGE" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene2Exhaust200dB: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBlast = at(line, "blasts", 3.4);
  const tDb = at(line, "200", 4.1);
  const blast = 0.4 + 0.6 * ramp(t, tBlast, 0.5);
  const dbActive = ramp(t, tDb, 0.35);
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} padY={1080} />
      {/* Macro zoom under the engine bells */}
      <ellipse cx={540} cy={720} rx={360} ry={340} fill="url(#e20GlowAmber)" opacity={0.35 * blast} />
      <g transform={`translate(540, 470) scale(1.85)`}>
        <rect x={-110} y={-220} width={220} height={155} fill="url(#e20DarkHull)" stroke="#64748b" strokeWidth={2} />
        <EngineNozzle cx={-60} cy={-65} scale={0.95} />
        <EngineNozzle cx={60} cy={-65} scale={0.95} />
        <EngineNozzle cx={0} cy={-62} scale={1.08} />
        {/* Supersonic Mach diamond plumes */}
        {[-60, 0, 60].map((nx) => (
          <g key={nx}>
            <path d={`M ${nx - 26} 12 L ${nx} ${245 + blast * 65} L ${nx + 26} 12 Z`} fill="url(#e20Flame)" />
            {[65, 125, 185].map((dy, idx) => (
              <polygon
                key={idx}
                points={`${nx},${dy - 18} ${nx + 12},${dy} ${nx},${dy + 18} ${nx - 12},${dy}`}
                fill="#ffffff"
                opacity={0.75 * blast}
              />
            ))}
          </g>
        ))}
      </g>
      <ShockArcs cx={540} cy={620} t={t} count={5} color={dbActive > 0.2 ? C.crimson : C.amber} opacity={0.9} />
      <HudPill x={540} y={175} label={dbActive > 0.2 ? "EXHAUST: 200 dB" : "UNDER THE BOOSTERS"} color={dbActive > 0.2 ? C.crimson : C.amber} scale={pillPop} />
    </g>
  );
};

const Scene3DryConcreteBounce: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBounce = at(line, "bounce", 2.3);
  const tHull = at(line, "hull", 4.9);
  const rebound = ramp(t, tBounce, 0.45);
  const hullHit = ramp(t, tHull, 0.3);
  const shake = rebound * Math.sin(t * 50) * 8;
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} padY={1020} />
      <OrbitalRocket cx={540} baseY={860} scale={1.12} shakeX={shake} flame={0.9} />
      {/* Downward exhaust waves hitting dry concrete */}
      <ShockArcs cx={540} cy={880} t={t} count={3} color={C.amber} opacity={0.8} />
      {/* Violent upward reflected shockwaves */}
      {rebound > 0.05 && (
        <g opacity={rebound}>
          <ellipse cx={540} cy={920} rx={320} ry={130} fill="url(#e20GlowCrimson)" opacity={0.45} />
          <ShockArcs cx={540} cy={1010} t={t * 1.25} count={5} upward color={C.crimson} opacity={0.95} />
        </g>
      )}
      <HudPill x={540} y={175} label={hullHit > 0.2 ? "SHOCKWAVES SLAM HULL" : "DRY PAD = FULL REBOUND"} color={C.crimson} scale={pillPop} />
    </g>
  );
};

const Scene4RipMetalCrushSat: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRip = at(line, "rip", 2.6);
  const tCrush = at(line, "crush", 3.47);
  const rip = ramp(t, tRip, 0.4);
  const crush = ramp(t, tCrush, 0.45);
  const shake = Math.sin(t * 62) * (5 + crush * 9);
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} padY={1100} />
      <OrbitalRocket cx={540} baseY={1030} scale={1.25} shakeX={shake} flame={0.65} cutawaySat satCrack={crush} />
      <ShockArcs cx={540} cy={1040} t={t * 1.3} count={4} upward color={C.crimson} opacity={0.9} />
      {/* Hull fracture lines on lower skirt */}
      {rip > 0.1 && (
        <g stroke={C.crimson} strokeWidth={5} fill="none" opacity={rip}>
          <path d="M 455 880 L 495 855 L 475 825 L 515 795" />
          <path d="M 625 890 L 585 860 L 610 830 L 570 800" />
        </g>
      )}
      <HudPill x={540} y={175} label={crush > 0.2 ? "SATELLITE CRUSHED" : "ACOUSTIC FATIGUE"} color={C.crimson} scale={pillPop} />
    </g>
  );
};

const Scene5AcousticShield: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tShield = at(line, "acoustic", 3.7);
  const shield = 0.35 + 0.65 * ramp(t, tShield, 0.5);
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} padY={1010} />
      <OrbitalRocket cx={540} baseY={875} scale={1.08} shakeX={Math.sin(t * 20) * 1.5} flame={0.75} />
      <DelugeCurtain t={t} progress={shield} padY={1010} />
      {/* Glowing acoustic shield barrier */}
      <rect
        x={190}
        y={945}
        width={700}
        height={42}
        rx={21}
        fill="url(#e20Water)"
        stroke={C.cyan}
        strokeWidth={3}
        opacity={0.75 * shield}
      />
      <HudPill x={540} y={175} label="WATER = ACOUSTIC SHIELD" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene6LiquidAbsorbsSound: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tAbsorb = at(line, "absorbs", 3.7);
  const absorb = ramp(t, tAbsorb, 0.45);
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} padY={1050} />
      {/* Macro cross-section of water curtain absorbing pressure arcs */}
      <g transform="translate(540, 420) scale(1.45)">
        <EngineNozzle cx={-55} cy={-40} scale={0.9} />
        <EngineNozzle cx={55} cy={-40} scale={0.9} />
        <EngineNozzle cx={0} cy={-38} scale={1.0} />
      </g>
      {/* Thick suspended water curtain slab */}
      <rect x={120} y={760} width={840} height={180} rx={36} fill="url(#e20Water)" stroke="#a5f3fc" strokeWidth={4} />
      {/* Incoming crimson pressure arcs */}
      <ShockArcs cx={540} cy={510} t={t} count={4} color={C.crimson} opacity={0.9} />
      {/* Damped ripples inside water curtain (zero upward bounce!) */}
      {Array.from({ length: 10 }).map((_, i) => {
        const rx = 210 + i * 74;
        const ry = 850 + Math.sin(t * 10 + i) * 18;
        const r = 14 + 14 * ((t * 1.4 + i * 0.17) % 1);
        return (
          <circle
            key={i}
            cx={rx}
            cy={ry}
            r={r}
            fill="none"
            stroke="#ecfeff"
            strokeWidth={3}
            opacity={0.35 + 0.5 * absorb}
          />
        );
      })}
      <HudPill x={540} y={175} label="SOUND ENERGY ABSORBED" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene7WhiteSteam: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFlash = at(line, "flashes", 3.3);
  const steam = 0.25 + 0.75 * ramp(t, tFlash, 0.65);
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} padY={1020} />
      <UmbilicalTower />
      <OrbitalRocket cx={580} baseY={910} scale={0.98} shakeX={0} flame={0.95} />
      <DelugeCurtain t={t} progress={1} padY={1020} />
      <SteamClouds t={t} intensity={steam} baseY={990} />
      <HudPill x={540} y={175} label={steam > 0.5 ? "ENERGY → WHITE STEAM" : "HULL PROTECTED"} color={C.emerald} scale={pillPop} />
    </g>
  );
};

const Scene8LoopFinale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFlame = at(line, "flame", 4.4);
  const tEcho = at(line, "echo", 5.3);
  const flameFocus = ramp(t, tFlame, 0.3) > 0.2 && ramp(t, tEcho, 0.25) < 0.7;
  const echoFocus = ramp(t, tEcho, 0.25) > 0.2;
  const pillPop = pop(fps, t, 0.15);

  return (
    <g>
      <LaunchBackdrop t={t} />
      <UmbilicalTower />
      <OrbitalRocket cx={580} baseY={930} scale={0.96} shakeX={Math.sin(t * 28) * 2} flame={flameFocus ? 1 : 0.65} />
      <DelugeCurtain t={t} progress={0.9} />
      <SteamClouds t={t} intensity={0.45} baseY={1000} />
      {echoFocus && <ShockArcs cx={580} cy={970} t={t} upward color={C.crimson} opacity={0.95} />}
      <HudPill
        x={540}
        y={170}
        label={echoFocus ? "THE ECHO?" : flameFocus ? "THE FLAME?" : "FLAME vs ECHO?"}
        color={echoFocus ? C.crimson : flameFocus ? C.amber : C.cyan}
        scale={pillPop}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE20: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1DelugeErupts t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2Exhaust200dB t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3DryConcreteBounce t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4RipMetalCrushSat t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5AcousticShield t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6LiquidAbsorbsSound t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 7 && <Scene7WhiteSteam t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 8 && <Scene8LoopFinale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e20",
  component: EpisodeE20,
  flags: { neon: true },
};

export default def;
