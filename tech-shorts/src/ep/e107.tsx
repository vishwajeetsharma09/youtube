import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  ice: "#e0f2fe",
  emerald: "#34d399",
  amber: "#f59e0b",
  gold: "#fbbf24",
  crimson: "#f43f5e",
  tissueDark: "#3b0a14",
  tissueMid: "#7f1d1d",
  steelLight: "#f8fafc",
  steelMid: "#94a3b8",
  white: "#f8fafc",
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
const ramp = (t: number, start: number, dur = 0.4) => clamp01((t - start) / Math.max(0.05, dur));

function pop(fps: number, t: number, triggerSec: number, damping = 13, stiffness = 190): number {
  if (t < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((t - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/* ------------------------------------------------------------------ */
/* Shared Gradients (NO <filter> / <feGaussianBlur>)                  */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e107Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="32%" stopColor="#0a1628" />
      <stop offset="68%" stopColor="#170b18" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e107Skin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#5c1d24" />
      <stop offset="35%" stopColor="#7f1d1d" />
      <stop offset="100%" stopColor="#3b0a14" />
    </linearGradient>
    <linearGradient id="e107Kidney" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#b91c1c" />
      <stop offset="55%" stopColor="#7f1d1d" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e107Pelvis" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#4c0519" />
      <stop offset="100%" stopColor="#1e050d" />
    </linearGradient>
    <linearGradient id="e107Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="38%" stopColor="#cbd5e1" />
      <stop offset="72%" stopColor="#475569" />
      <stop offset="100%" stopColor="#e2e8f0" />
    </linearGradient>
    <linearGradient id="e107Water" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0284c7" stopOpacity={0.55} />
      <stop offset="55%" stopColor="#38bdf8" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.68} />
    </linearGradient>
    <linearGradient id="e107Stone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="45%" stopColor="#f59e0b" />
      <stop offset="100%" stopColor="#78350f" />
    </linearGradient>
    <radialGradient id="e107CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e107AmberGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 14.8 + 68);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-26}
        width={w}
        height={52}
        rx={26}
        fill="rgba(2, 6, 23, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={25}
        fontWeight={800}
        letterSpacing={1.4}
        fill={C.white}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Sound Dome + Water Coupling Cushion                                */
/* ------------------------------------------------------------------ */

const SoundDome: React.FC<{ t: number; pulsePower: number; waterHighlight: number }> = ({
  t,
  pulsePower,
  waterHighlight,
}) => {
  const spark = 0.55 + 0.45 * Math.sin(t * 22);
  return (
    <g transform="translate(170, 650)">
      {/* Mounting arm */}
      <rect x={-170} y={-44} width={96} height={88} rx={12} fill="#1e293b" stroke="#475569" strokeWidth={3} />
      {/* Parabolic Steel Reflector Dish */}
      <path
        d="M -76 -190 C 35 -182, 95 -105, 95 0 C 95 105, 35 182, -76 190 L -102 156 C -14 148, 34 86, 34 0 C 34 -86, -14 -148, -102 -156 Z"
        fill="url(#e107Steel)"
        stroke="#64748b"
        strokeWidth={3}
      />
      {/* Specular rim */}
      <path
        d="M -68 -180 C 28 -172, 84 -100, 84 0"
        fill="none"
        stroke="#ffffff"
        strokeWidth={3}
        strokeOpacity={0.55}
      />
      {/* Water-filled Silicone Coupling Dome */}
      <path
        d="M 48 -164 C 155 -148, 198 -78, 198 0 C 198 78, 155 148, 48 164 Z"
        fill="url(#e107Water)"
        stroke={waterHighlight > 0.3 ? C.ice : C.sky}
        strokeWidth={3 + waterHighlight * 2.5}
      />
      {/* Water meniscus shimmer lines */}
      <path
        d="M 88 -115 C 122 -70, 122 70, 88 115"
        fill="none"
        stroke={C.ice}
        strokeWidth={2.5}
        strokeOpacity={0.45 + 0.35 * waterHighlight}
        strokeDasharray="10 10"
      />
      {/* Spark-gap emitter at F1 */}
      <rect x={-32} y={-24} width={54} height={48} rx={10} fill="#0f172a" stroke={C.cyan} strokeWidth={2.5} />
      <circle cx={22} cy={0} r={16 + spark * 8 * pulsePower} fill="url(#e107CyanGlow)" opacity={0.85 * pulsePower} />
      <circle cx={22} cy={0} r={7} fill={C.ice} />
      {/* Micro label on dome */}
      <text
        x={116}
        y={-182}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={19}
        fontWeight={800}
        fill={C.sky}
      >
        H₂O DOME
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Focused Acoustic Wave Arcs (F1 -> F2)                              */
/* ------------------------------------------------------------------ */

const AcousticArcs: React.FC<{ t: number; intensity: number; tissueMatch: number }> = ({
  t,
  intensity,
  tissueMatch,
}) => {
  if (intensity <= 0.02) return null;
  const waveCount = 5;
  return (
    <g opacity={intensity}>
      {/* Subtle converging cone guide */}
      <polygon
        points="265,495 725,650 265,805"
        fill={C.cyan}
        fillOpacity={0.05 + 0.05 * tissueMatch}
      />
      {Array.from({ length: waveCount }).map((_, i) => {
        const phase = (t * 1.65 + i / waveCount) % 1;
        const x = lerp(230, 725, phase);
        const halfH = lerp(158, 22, phase);
        const bulge = lerp(42, 10, phase);
        const alpha = Math.sin(phase * Math.PI) * (0.45 + 0.55 * intensity);
        return (
          <g key={i} opacity={alpha}>
            <path
              d={`M ${x} ${650 - halfH} Q ${x + bulge} 650 ${x} ${650 + halfH}`}
              fill="none"
              stroke={C.cyan}
              strokeWidth={9}
              strokeLinecap="round"
              strokeOpacity={0.28}
            />
            <path
              d={`M ${x} ${650 - halfH} Q ${x + bulge} 650 ${x} ${650 + halfH}`}
              fill="none"
              stroke={C.ice}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Torso Skin + Soft Tissue + Cutaway Kidney + Ureter                 */
/* ------------------------------------------------------------------ */

const AnatomyCutaway: React.FC<{
  t: number;
  swell: number;
  fluidPass: number;
  tissueShimmer: number;
}> = ({ t, swell, fluidPass, tissueShimmer }) => {
  const pulse = Math.sin(t * 2.4) * 3;
  const swellScale = 1 + swell * 0.065;

  return (
    <g>
      {/* Human Torso / Back Scale Silhouette Outline */}
      <path
        d="M 355 245 C 335 420, 340 860, 368 1060 L 960 1060 C 985 820, 985 430, 950 245 Z"
        fill="url(#e107Skin)"
        stroke="#9f1239"
        strokeWidth={4}
      />
      {/* Acoustic coupling gel interface at skin wall */}
      <rect x={346} y={480} width={16} height={340} rx={8} fill={C.sky} fillOpacity={0.62} />
      {/* Soft tissue muscle striations (intact, zero tearing) */}
      {[340, 430, 520, 610, 700, 790, 880, 970].map((yy, idx) => (
        <path
          key={idx}
          d={`M 378 ${yy} Q 470 ${yy + 18 + pulse * 0.4} 550 ${yy + 4}`}
          fill="none"
          stroke={tissueShimmer > 0.2 ? C.cyan : "#fda4af"}
          strokeWidth={2.5}
          strokeOpacity={0.18 + tissueShimmer * 0.22}
          strokeDasharray="16 12"
        />
      ))}

      {/* Subtle rib / flank scale cue at top-right of torso */}
      <text
        x={448}
        y={315}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={20}
        fontWeight={800}
        fill="#fda4af"
        opacity={0.75}
      >
        SOFT TISSUE (1.5 MRayl)
      </text>

      {/* Cutaway Kidney Body */}
      <g transform={`translate(730, 650) scale(${swellScale})`}>
        {/* Outer renal capsule */}
        <path
          d="M -20 -215 C 125 -225, 205 -110, 195 0 C 205 115, 125 225, -20 215 C -110 205, -135 105, -75 40 C -55 15, -55 -15, -75 -40 C -135 -105, -110 -205, -20 -215 Z"
          fill="url(#e107Kidney)"
          stroke="#fb7185"
          strokeWidth={4}
        />
        {/* Inner Renal Pelvis Cavity */}
        <path
          d="M -68 -58 C 12 -115, 88 -75, 92 0 C 88 75, 12 115, -68 58 L -98 115 L -98 220 L -42 220 L -42 85"
          fill="url(#e107Pelvis)"
          stroke="#be123c"
          strokeWidth={3}
        />
        {/* Ureter Tube leading downward */}
        <path
          d="M -78 48 C -92 120, -90 225, -88 335 L -32 335 C -34 225, -36 120, -24 48 Z"
          fill="#1e050d"
          stroke="#fb7185"
          strokeWidth={3.5}
        />

        {/* Backed-up urine pressure glow above stone */}
        <ellipse
          cx={-18}
          cy={-12}
          rx={52 + swell * 16}
          ry={48 + swell * 14}
          fill="url(#e107AmberGlow)"
          opacity={0.22 + swell * 0.45}
        />

        {/* Flowing urine / fluid particles */}
        {[0, 1, 2, 3, 4].map((p) => {
          const u = (t * (0.55 + fluidPass * 0.9) + p * 0.2) % 1;
          const py = fluidPass > 0.4 ? lerp(-40, 290, u) : lerp(-55, -18, u);
          const px = -55 + Math.sin(u * 8 + p) * 10;
          return (
            <circle
              key={p}
              cx={px}
              cy={py}
              r={6}
              fill={fluidPass > 0.4 ? C.cyan : C.amber}
              opacity={0.8}
            />
          );
        })}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Calcium Crystal Stone + Cavitation Bubbles + Shatter Sand          */
/* ------------------------------------------------------------------ */

const StoneAndCavitation: React.FC<{
  t: number;
  bubbleAmt: number;
  shatterAmt: number;
  impactFlash: number;
  showCaliper: number;
}> = ({ t, bubbleAmt, shatterAmt, impactFlash, showCaliper }) => {
  // Stone centered at F2 (725, 650)
  const intactAlpha = clamp01(1 - shatterAmt * 1.15);
  const sandAlpha = clamp01((shatterAmt - 0.15) * 1.4);

  const sandGrains = [
    { dx: -18, dy: 14, r: 6 },
    { dx: 12, dy: 24, r: 5 },
    { dx: -4, dy: 48, r: 7 },
    { dx: 16, dy: 68, r: 5 },
    { dx: -20, dy: 88, r: 6 },
    { dx: 4, dy: 112, r: 5 },
    { dx: -12, dy: 140, r: 6 },
    { dx: 14, dy: 168, r: 4.5 },
    { dx: -6, dy: 196, r: 5.5 },
    { dx: 8, dy: 224, r: 5 },
  ];

  const bubbles = [
    { dx: -36, dy: -22, r: 10 },
    { dx: -42, dy: 8, r: 12 },
    { dx: -26, dy: 30, r: 9 },
    { dx: 18, dy: -32, r: 11 },
    { dx: 36, dy: -8, r: 13 },
    { dx: 28, dy: 24, r: 10 },
    { dx: -6, dy: -38, r: 11 },
    { dx: 2, dy: 34, r: 12 },
  ];

  return (
    <g transform="translate(725, 650)">
      {/* Impact impedance flash */}
      <circle
        cx={0}
        cy={0}
        r={58 + impactFlash * 36}
        fill="url(#e107AmberGlow)"
        opacity={impactFlash * 0.85}
      />

      {/* Intact Jagged 6mm Calcium Crystal */}
      {intactAlpha > 0.02 && (
        <g opacity={intactAlpha}>
          <polygon
            points="-36,-16 -14,-40 24,-34 42,-4 30,32 -8,40 -38,18"
            fill="url(#e107Stone)"
            stroke="#fef9c3"
            strokeWidth={3}
          />
          {/* Crystal facets */}
          <polyline
            points="-14,-40 2,-6 42,-4 M -36,-16 2,-6 -8,40"
            fill="none"
            stroke="#fffbeb"
            strokeWidth={2}
            strokeOpacity={0.55}
          />
          {/* Fracture cracks growing right before shatter */}
          {bubbleAmt > 0.4 && (
            <path
              d="M -24 -12 L 0 0 L 26 -14 M 0 0 L -6 30 M 0 0 L 22 18"
              fill="none"
              stroke={C.ice}
              strokeWidth={3}
              strokeOpacity={clamp01((bubbleAmt - 0.4) * 1.6)}
            />
          )}
        </g>
      )}

      {/* Microscopic Cavitation Bubbles nucleating & imploding */}
      {bubbleAmt > 0.02 && intactAlpha > 0.1 && (
        <g opacity={bubbleAmt * intactAlpha}>
          {bubbles.map((b, i) => {
            const pulse = 0.72 + 0.38 * Math.sin(t * 14 + i * 1.1);
            return (
              <g key={i} transform={`translate(${b.dx}, ${b.dy}) scale(${pulse})`}>
                <circle cx={0} cy={0} r={b.r * 1.6} fill="url(#e107CyanGlow)" opacity={0.6} />
                <circle cx={0} cy={0} r={b.r} fill="rgba(224, 242, 254, 0.35)" stroke={C.ice} strokeWidth={2.2} />
                <circle cx={-b.r * 0.32} cy={-b.r * 0.32} r={b.r * 0.25} fill="#ffffff" />
              </g>
            );
          })}
        </g>
      )}

      {/* Pulverized Passable Sand flowing down the ureter */}
      {sandAlpha > 0.02 && (
        <g opacity={sandAlpha}>
          {sandGrains.map((g, i) => {
            const fall = ((t * 1.2 + i * 0.11) % 1) * 95 * shatterAmt;
            return (
              <circle
                key={i}
                cx={g.dx - 48 + Math.sin(t * 5 + i) * 5}
                cy={g.dy + fall}
                r={g.r}
                fill={C.gold}
                stroke="#fef08a"
                strokeWidth={1.5}
              />
            );
          })}
        </g>
      )}

      {/* 6mm Caliper Scale Cue */}
      {showCaliper > 0.02 && (
        <g transform="translate(0, -74)" opacity={showCaliper}>
          <line x1={-38} y1={0} x2={38} y2={0} stroke={C.ice} strokeWidth={3} />
          <line x1={-38} y1={-12} x2={-38} y2={12} stroke={C.ice} strokeWidth={3} />
          <line x1={38} y1={-12} x2={38} y2={12} stroke={C.ice} strokeWidth={3} />
          <rect x={-48} y={-40} width={96} height={30} rx={8} fill="rgba(2,6,23,0.9)" stroke={C.amber} strokeWidth={2} />
          <text x={0} y={-19} textAnchor="middle" fontFamily={FONT} fontSize={19} fontWeight={800} fill={C.gold}>
            6 mm
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE107: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const t2000 = at(line, "2,000", 1.0);
        const tSwell = at(line, "swollen", 0.8);
        const t6mm = at(line, "6mm", 2.5);
        const tDome = at(line, "dome", 1.0);
        const tSoft = at(line, "density,", 1.8);
        const tCav = at(line, "cavitation", 3.5);
        const tImplode = at(line, "implodes,", 1.5);
        const tPulv = at(line, "pulverizing", 2.2);

        const loopBack = lineIndex === 6 ? ramp(sceneTime, 2.7, 2.1) : 0;

        // Continuous Camera Transform across the 7 lines (returns to Frame 1 at end!)
        const camScale =
          lineIndex === 0
            ? 1.0
            : lineIndex === 1
            ? lerp(1.0, 1.38, ramp(sceneTime, 0.1, 0.9))
            : lineIndex === 2
            ? lerp(1.38, 1.02, ramp(sceneTime, 0.0, 0.8))
            : lineIndex === 3
            ? 1.02
            : lineIndex === 4
            ? lerp(1.02, 1.34, ramp(sceneTime, 0.2, 1.0))
            : lineIndex === 5
            ? 1.34
            : lerp(1.34, 1.0, loopBack);

        const camX =
          lineIndex === 1
            ? lerp(0, -195, ramp(sceneTime, 0.1, 0.9))
            : lineIndex === 2
            ? lerp(-195, 0, ramp(sceneTime, 0.0, 0.8))
            : lineIndex === 4
            ? lerp(0, -175, ramp(sceneTime, 0.2, 1.0))
            : lineIndex === 5
            ? -175
            : lerp(-175, 0, loopBack);

        const camY =
          lineIndex === 1 || lineIndex === 4 || lineIndex === 5
            ? -35
            : lineIndex === 6
            ? lerp(-35, 0, loopBack)
            : 0;

        // Physics & animation parameters
        const shockCount =
          lineIndex === 0
            ? Math.round(lerp(0, 2000, ramp(sceneTime, t2000 - 0.4, 2.0)))
            : 2000;

        const arcIntensity =
          lineIndex === 1
            ? lerp(0.9, 0.25, ramp(sceneTime, 0.0, 0.6))
            : lineIndex === 2
            ? lerp(0.35, 1.0, ramp(sceneTime, tDome - 0.3, 0.8))
            : 1.0;

        const swell =
          lineIndex === 1
            ? ramp(sceneTime, tSwell - 0.2, 1.0)
            : lineIndex >= 2 && lineIndex <= 4
            ? 0.85
            : lineIndex === 5
            ? lerp(0.85, 0.0, ramp(sceneTime, tPulv, 1.2))
            : 0;

        const bubbleAmt =
          lineIndex === 4
            ? ramp(sceneTime, tCav - 1.2, 1.5)
            : lineIndex === 5
            ? lerp(1.0, 0.0, ramp(sceneTime, tImplode, 0.8))
            : 0;

        const shatterAmt =
          lineIndex === 5
            ? ramp(sceneTime, tImplode + 0.15, 1.4)
            : lineIndex === 6
            ? lerp(1.0, 0.0, loopBack)
            : 0;

        const impactFlash =
          lineIndex === 4
            ? ramp(sceneTime, 0.4, 0.8) * (0.6 + 0.4 * Math.sin(globalTime * 10))
            : lineIndex === 5
            ? Math.max(0, 1 - ramp(sceneTime, tImplode + 0.5, 0.9))
            : 0;

        const showCaliper =
          lineIndex === 0
            ? 0.85
            : lineIndex === 1
            ? ramp(sceneTime, t6mm - 0.5, 0.5)
            : lineIndex === 6
            ? loopBack * 0.85
            : 0;

        const hudMap: Record<number, { label: string; color: string }> = {
          0: { label: "LITHOTRIPSY · 2,000 PULSES", color: C.cyan },
          1: { label: "URETER BLOCKED · 6 mm STONE", color: C.amber },
          2: { label: "WATER-COUPLED SOUND DOME", color: C.sky },
          3: { label: "TISSUE ≈ WATER · ZERO TEAR", color: C.emerald },
          4: { label: "RIGID MISMATCH · CAVITATION", color: C.amber },
          5: { label: "IMPLOSION · PASSABLE SAND", color: C.cyan },
          6: { label: "2,000 SHOCKWAVES · NO SURGERY", color: C.emerald },
        };
        const hud = hudMap[lineIndex] ?? hudMap[0];
        const hudScale = 0.88 + 0.12 * pop(fps, sceneTime, 0.04);

        const fragMm = lerp(6.0, 0.8, shatterAmt).toFixed(1);

        return (
          <svg
            viewBox="0 0 1080 1920"
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            <SharedDefs />
            {/* Full-bleed dark medical laboratory backdrop */}
            <rect width={1080} height={1920} fill="url(#e107Bg)" />

            {/* Subtle technical depth grid inside safe zone */}
            <g opacity={0.07} stroke={C.sky} strokeWidth={1.5}>
              {[280, 460, 640, 820, 1000].map((y) => (
                <line key={y} x1={40} y1={y} x2={1040} y2={y} />
              ))}
              {[180, 360, 540, 720, 900].map((x) => (
                <line key={x} x1={x} y1={180} x2={x} y2={1120} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Macro Environment (y=160..1180) */}
            <g transform={`translate(${540 + camX}, ${650 + camY}) scale(${camScale}) translate(-540, -650)`}>
              <AnatomyCutaway
                t={globalTime}
                swell={swell}
                fluidPass={shatterAmt}
                tissueShimmer={lineIndex === 3 ? ramp(sceneTime, tSoft - 0.5, 0.7) : 0}
              />
              <SoundDome
                t={globalTime}
                pulsePower={arcIntensity}
                waterHighlight={lineIndex === 2 || lineIndex === 3 ? 1 : 0.25}
              />
              <AcousticArcs
                t={globalTime}
                intensity={arcIntensity}
                tissueMatch={lineIndex === 3 ? 1 : 0}
              />
              <StoneAndCavitation
                t={globalTime}
                bubbleAmt={bubbleAmt}
                shatterAmt={shatterAmt}
                impactFlash={impactFlash}
                showCaliper={showCaliper}
              />
            </g>

            {/* Live Numeric Counter Pills (y=1095, inside safe art zone) */}
            {lineIndex === 0 && (
              <HudPill
                x={540}
                y={1095}
                label={`SHOCKWAVES FIRED: ${shockCount.toLocaleString()}`}
                color={C.cyan}
              />
            )}
            {lineIndex === 5 && (
              <HudPill
                x={540}
                y={1095}
                label={`STONE SIZE: ${fragMm} mm`}
                color={shatterAmt > 0.7 ? C.emerald : C.amber}
              />
            )}

            {/* Top HUD Pill inside Safe Art Zone (y=210) */}
            <HudPill x={540} y={210} label={hud.label} color={hud.color} scale={hudScale} />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e107",
  component: EpisodeE107,
  flags: {},
};

export default def;
