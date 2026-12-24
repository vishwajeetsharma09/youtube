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
  pink: "#fb7185",
  crimson: "#f43f5e",
  amber: "#f59e0b",
  gold: "#fbbf24",
  emerald: "#34d399",
  violet: "#a78bfa",
  slate: "#94a3b8",
  white: "#f8fafc",
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
const ramp = (t: number, start: number, dur = 0.45) =>
  clamp01((t - start) / Math.max(0.05, dur));

function pop(fps: number, t: number, triggerSec: number, damping = 13, stiffness = 190): number {
  if (t < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((t - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/* ------------------------------------------------------------------ */
/* Shared Gradients & Glows (NO <filter> / <feGaussianBlur>)          */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e110Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#040814" />
      <stop offset="35%" stopColor="#120b1e" />
      <stop offset="72%" stopColor="#1b0916" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e110Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="38%" stopColor="#cbd5e1" />
      <stop offset="72%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e110SteelRim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="50%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e110WallOuter" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#4c0519" />
      <stop offset="45%" stopColor="#9f1239" />
      <stop offset="100%" stopColor="#3b0718" />
    </linearGradient>
    <linearGradient id="e110WallInner" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#fda4af" />
      <stop offset="50%" stopColor="#fb7185" />
      <stop offset="100%" stopColor="#be123c" />
    </linearGradient>
    <linearGradient id="e110Lumen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#2a0815" />
      <stop offset="50%" stopColor="#581228" />
      <stop offset="100%" stopColor="#240612" />
    </linearGradient>
    <linearGradient id="e110Saliva" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.75} />
      <stop offset="50%" stopColor="#22d3ee" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.82} />
    </linearGradient>
    <radialGradient id="e110CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#22d3ee" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e110LyeGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e110SludgeGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#09090b" stopOpacity={0.98} />
      <stop offset="65%" stopColor="#270912" stopOpacity={0.88} />
      <stop offset="100%" stopColor="#4c0519" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 14.4 + 66);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-25}
        width={w}
        height={50}
        rx={25}
        fill="rgba(3, 7, 18, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fill={C.white}
        fontFamily={FONT}
        fontSize={24}
        fontWeight={800}
        letterSpacing={1.1}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scale Cue: Human Throat Silhouette + 20 mm Caliper                  */
/* ------------------------------------------------------------------ */

const ThroatScaleCue: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.02) return null;
  return (
    <g opacity={opacity} transform="translate(88, 285)">
      <rect
        x={-20}
        y={-18}
        width={190}
        height={240}
        rx={22}
        fill="rgba(15, 23, 42, 0.72)"
        stroke={C.slate}
        strokeOpacity={0.45}
        strokeWidth={2}
      />
      {/* Human head/neck silhouette */}
      <path
        d="M 45 10 C 82 10 105 34 102 68 C 100 84 94 94 96 108 L 106 118 L 94 128 L 96 144 C 92 154 78 156 76 168 L 76 202 L 22 202 L 22 140 C 12 118 8 78 16 44 C 22 20 32 10 45 10 Z"
        fill="#1e293b"
        stroke="#64748b"
        strokeWidth={2.5}
      />
      {/* Esophagus path + glowing wedged battery dot */}
      <path d="M 56 118 L 56 202" stroke={C.pink} strokeWidth={8} strokeLinecap="round" opacity={0.7} />
      <circle cx={56} cy={156} r={14} fill="url(#e110CyanGlow)" />
      <circle cx={56} cy={156} r={6} fill={C.white} />

      {/* 20 mm coin-cell ruler */}
      <g transform="translate(122, 48)">
        <line x1={0} y1={0} x2={0} y2={110} stroke={C.cyan} strokeWidth={2.5} />
        <line x1={-8} y1={0} x2={8} y2={0} stroke={C.cyan} strokeWidth={2.5} />
        <line x1={-8} y1={110} x2={8} y2={110} stroke={C.cyan} strokeWidth={2.5} />
        <text x={12} y={62} fill={C.cyan} fontFamily={FONT} fontSize={20} fontWeight={800}>
          20 mm
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 3D Cutaway Esophagus + Wedged CR2032 Coin Cell                      */
/* ------------------------------------------------------------------ */

const EsophagusCutaway: React.FC<{
  t: number;
  charAmt: number;
  liquefyAmt: number;
  salivaAmt: number;
}> = ({ t, charAmt, liquefyAmt, salivaAmt }) => {
  const pulse = 1 + Math.sin(t * 2.8) * 0.012;
  const bulge = 1 + 0.04 * pulse;

  return (
    <g>
      {/* Outer muscular wall */}
      <path
        d={`M 235 230 C 245 430, ${205 * bulge} 560, ${205 * bulge} 670 C ${205 * bulge} 790, 245 920, 235 1120
            L 845 1120 C 835 920, ${875 / bulge} 790, ${875 / bulge} 670 C ${875 / bulge} 560, 835 430, 845 230 Z`}
        fill="url(#e110WallOuter)"
      />
      {/* Inner mucosal lumen */}
      <path
        d="M 310 230 C 318 440, 286 550, 286 670 C 286 790, 318 910, 310 1120
           L 770 1120 C 762 910, 794 790, 794 670 C 794 550, 762 440, 770 230 Z"
        fill="url(#e110Lumen)"
      />
      {/* Striated pink muscle folds */}
      <g opacity={1 - liquefyAmt * 0.72} stroke="url(#e110WallInner)" strokeWidth={6} fill="none" strokeLinecap="round">
        {[290, 360, 430, 890, 960, 1030].map((y, i) => (
          <path
            key={y}
            d={`M 325 ${y} Q 540 ${y + (i % 2 === 0 ? 18 : -14)} 755 ${y}`}
            opacity={0.45}
          />
        ))}
        {/* Vertical mucosal ridges */}
        <path d="M 312 240 C 320 440, 288 550, 288 670 C 288 790, 320 910, 312 1110" strokeWidth={12} />
        <path d="M 768 240 C 760 440, 792 550, 792 670 C 792 790, 760 910, 768 1110" strokeWidth={12} />
      </g>

      {/* Wet Saliva Meniscus wrapping the wedged cell */}
      {salivaAmt > 0.02 && (
        <g opacity={salivaAmt}>
          <path
            d="M 294 545 Q 340 505 430 515 L 650 515 Q 740 505 786 545 Q 798 670 786 795 Q 740 835 650 825 L 430 825 Q 340 835 294 795 Q 282 670 294 545 Z"
            fill="url(#e110Saliva)"
          />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const bx = 330 + i * 82 + Math.sin(t * 2 + i) * 10;
            const by = 540 + ((i * 53 + t * 24) % 240);
            return <circle key={i} cx={bx} cy={by} r={5 + (i % 3) * 2} fill={C.ice} opacity={0.45} />;
          })}
        </g>
      )}

      {/* Charring & Colliquative Liquefaction Sludge at tissue contact */}
      {(charAmt > 0.02 || liquefyAmt > 0.02) && (
        <g opacity={Math.max(charAmt * 0.85, liquefyAmt)}>
          <ellipse cx={302} cy={670} rx={58 + liquefyAmt * 42} ry={125 + liquefyAmt * 65} fill="url(#e110SludgeGlow)" />
          <ellipse cx={778} cy={670} rx={58 + liquefyAmt * 42} ry={125 + liquefyAmt * 65} fill="url(#e110SludgeGlow)" />
          {/* Bubbling caustic sludge droplets */}
          {liquefyAmt > 0.1 &&
            [0, 1, 2, 3, 4, 5, 6].map((i) => {
              const side = i % 2 === 0 ? 310 : 770;
              const dy = 560 + ((i * 41 + t * 38) % 220);
              const r = 8 + (i % 3) * 5 * liquefyAmt;
              return (
                <g key={i}>
                  <circle cx={side + Math.sin(t * 4 + i) * 12} cy={dy} r={r} fill="#09090b" stroke={C.amber} strokeWidth={1.5} />
                  <circle cx={side + Math.sin(t * 4 + i) * 12 - 2} cy={dy - 2} r={r * 0.3} fill={C.gold} opacity={0.6} />
                </g>
              );
            })}
        </g>
      )}
    </g>
  );
};

const CoinCell3D: React.FC<{
  x: number;
  y: number;
  scale?: number;
  bitterantCoat?: number;
  banSlash?: number;
}> = ({ x, y, scale = 1, bitterantCoat = 0, banSlash = 0 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Outer Negative (-) Rim Cup */}
    <ellipse cx={0} cy={14} rx={198} ry={178} fill="#1e293b" stroke="#475569" strokeWidth={4} />
    <ellipse cx={0} cy={0} rx={196} ry={176} fill="url(#e110SteelRim)" />
    {/* Polymer Insulation Gasket */}
    <ellipse cx={0} cy={0} rx={176} ry={156} fill="#0f172a" stroke="#334155" strokeWidth={3} />
    {/* Positive (+) Brushed Stainless Face */}
    <ellipse cx={0} cy={-2} rx={164} ry={144} fill="url(#e110Steel)" stroke="#f8fafc" strokeOpacity={0.6} strokeWidth={2.5} />
    {/* Specular Rim Highlight */}
    <path
      d="M -135 -68 A 158 138 0 0 1 135 -68"
      fill="none"
      stroke="#ffffff"
      strokeWidth={5}
      strokeLinecap="round"
      opacity={0.65}
    />
    {/* Markings: CR2032 3V + */}
    <text x={0} y={-52} textAnchor="middle" fill="#1e293b" fontFamily={FONT} fontSize={44} fontWeight={900}>
      +
    </text>
    <text x={0} y={6} textAnchor="middle" fill="#0f172a" fontFamily={FONT} fontSize={40} fontWeight={900} letterSpacing={2}>
      CR2032
    </text>
    <text x={0} y={54} textAnchor="middle" fill="#334155" fontFamily={FONT} fontSize={34} fontWeight={800}>
      3V LITHIUM
    </text>
    {/* Terminal Badges */}
    <g transform="translate(0, -148)">
      <rect x={-48} y={-18} width={96} height={36} rx={18} fill="#0f172a" stroke={C.crimson} strokeWidth={2.5} />
      <text x={0} y={7} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={20} fontWeight={900}>
        + FACE
      </text>
    </g>
    <g transform="translate(0, 152)">
      <rect x={-48} y={-18} width={96} height={36} rx={18} fill="#0f172a" stroke={C.cyan} strokeWidth={2.5} />
      <text x={0} y={7} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={20} fontWeight={900}>
        - RIM
      </text>
    </g>

    {/* Bitterant Coating Sheen */}
    {bitterantCoat > 0.02 && (
      <g opacity={bitterantCoat}>
        <ellipse cx={0} cy={0} rx={192} ry={172} fill="none" stroke={C.emerald} strokeWidth={10} strokeDasharray="18 10" />
        <ellipse cx={0} cy={0} rx={174} ry={154} fill={C.emerald} fillOpacity={0.14} />
      </g>
    )}

    {/* Ban Slash Overlay */}
    {banSlash > 0.02 && (
      <g opacity={banSlash}>
        <circle cx={0} cy={0} r={190} fill="none" stroke={C.crimson} strokeWidth={18} />
        <line x1={-134} y1={-134} x2={134} y2={134} stroke={C.crimson} strokeWidth={18} strokeLinecap="round" />
      </g>
    )}
  </g>
);

/* ------------------------------------------------------------------ */
/* Blue Lightning Current Arcs & Animated Particles                   */
/* ------------------------------------------------------------------ */

const CurrentLightning: React.FC<{ t: number; intensity: number }> = ({ t, intensity }) => {
  if (intensity <= 0.02) return null;
  const flicker = 0.65 + 0.35 * Math.sin(t * 28);
  const paths = [
    "M 344 650 L 315 620 L 330 585 L 298 552 L 348 518 L 415 505",
    "M 736 650 L 765 618 L 748 582 L 782 548 L 732 518 L 665 505",
    "M 346 695 L 310 735 L 332 775 L 296 810 L 368 835 L 445 838",
    "M 734 695 L 770 735 L 748 775 L 784 810 L 712 835 L 635 838",
  ];

  return (
    <g opacity={intensity * flicker}>
      {/* Soft radial glow at tissue contact bridges */}
      <circle cx={328} cy={670} r={120} fill="url(#e110CyanGlow)" opacity={0.55} />
      <circle cx={752} cy={670} r={120} fill="url(#e110CyanGlow)" opacity={0.55} />
      {paths.map((d, idx) => (
        <g key={idx}>
          <path d={d} fill="none" stroke={C.cyan} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.28} />
          <path d={d} fill="none" stroke={C.sky} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.78} />
          <path d={d} fill="none" stroke={C.ice} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {/* Flowing current particles along left/right saliva bridges */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const u = ((t * 1.8 + i * 0.16) % 1);
        const side = i % 2 === 0 ? -1 : 1;
        const px = 540 + side * (190 + Math.sin(u * Math.PI) * 55);
        const py = lerp(520, 825, u);
        return <circle key={i} cx={px} cy={py} r={6} fill={C.ice} />;
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Electrolysis Macro Cutaway (Lines 3-5): H2O -> H2 + OH- Lye         */
/* ------------------------------------------------------------------ */

const ElectrolysisLayer: React.FC<{
  t: number;
  splitAmt: number;
  lyeAmt: number;
  opacity: number;
}> = ({ t, splitAmt, lyeAmt, opacity }) => {
  if (opacity <= 0.02) return null;

  return (
    <g opacity={opacity}>
      {/* Caustic Lye Glow Halo */}
      {lyeAmt > 0.05 && (
        <>
          <circle cx={320} cy={670} r={145} fill="url(#e110LyeGlow)" opacity={lyeAmt * 0.7} />
          <circle cx={760} cy={670} r={145} fill="url(#e110LyeGlow)" opacity={lyeAmt * 0.7} />
        </>
      )}

      {/* Splitting Water Molecules (H2O -> H2 + OH-) */}
      {[0, 1, 2, 3].map((i) => {
        const baseX = i < 2 ? 260 : 820;
        const baseY = i % 2 === 0 ? 590 : 745;
        const sep = splitAmt * 38;
        const drift = Math.sin(t * 3 + i * 1.4) * 8;
        const h2Rise = splitAmt * ((t * 42 + i * 18) % 68);

        return (
          <g key={i} transform={`translate(${baseX}, ${baseY + drift})`}>
            {/* OH- Hydroxide Ion */}
            <g transform={`translate(${-sep * 0.4}, ${sep * 0.3})`}>
              <circle cx={0} cy={0} r={24} fill={lyeAmt > 0.3 ? C.amber : C.crimson} stroke={C.white} strokeWidth={2.5} />
              <circle cx={20} cy={-10} r={11} fill={C.ice} stroke={C.slate} strokeWidth={1.5} />
              <text x={0} y={7} textAnchor="middle" fill="#09090b" fontFamily={FONT} fontSize={18} fontWeight={900}>
                OH⁻
              </text>
            </g>
            {/* Escaping H2 Bubble */}
            {splitAmt > 0.15 && (
              <g transform={`translate(${sep * 0.5}, ${-28 - h2Rise})`} opacity={1 - h2Rise / 75}>
                <circle cx={0} cy={0} r={12} fill="none" stroke={C.cyan} strokeWidth={2.5} />
                <text x={0} y={4} textAnchor="middle" fill={C.ice} fontFamily={FONT} fontSize={12} fontWeight={800}>
                  H₂
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE110: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const t2Hours = at(line, "2", 2.6);
        const tChars = at(line, "chars", 0.9);
        const tSaliva = at(line, "saliva", 1.6);
        const tSnap = at(line, "snap", 1.4);
        const tSplits = at(line, "splits", 1.3);
        const tLye = at(line, "lye", 4.0);
        const tPh12 = at(line, "pH 12", 0.2);
        const tSludge = at(line, "sludge", 4.5);
        const tBitter = at(line, "bitterant", 2.6);
        const tBan = at(line, "ban", 3.6);

        // Seamless loop back to Frame 1 in the final 1.0s of Line 6
        const loopBack = lineIndex === 6 ? ramp(sceneTime, Math.max(4.4, line.e - line.s - 1.05), 0.95) : 0;

        // Camera zoom progression across the continuous cutaway
        const camScale =
          lineIndex === 0
            ? lerp(1.0, 1.04, ramp(sceneTime, 0, 4.5))
            : lineIndex === 1
            ? lerp(1.04, 1.12, ramp(sceneTime, tSaliva - 0.5, 1.8))
            : lineIndex === 2
            ? 1.12 + 0.04 * Math.sin(sceneTime * 14) * ramp(sceneTime, tSnap, 0.8)
            : lineIndex >= 3 && lineIndex <= 5
            ? 1.14
            : lerp(1.08, 1.0, loopBack);

        // Physical state progressions
        const charAmt =
          lineIndex === 0
            ? ramp(sceneTime, tChars, 2.0)
            : lineIndex >= 1 && lineIndex <= 5
            ? 0.65
            : lerp(0.65, 0.25, loopBack);

        const salivaAmt =
          lineIndex === 0
            ? 0.25
            : lineIndex === 1
            ? lerp(0.25, 1, ramp(sceneTime, tSaliva - 0.4, 1.2))
            : lineIndex <= 5
            ? 1
            : lerp(1, 0.25, loopBack);

        const lightningAmt =
          lineIndex === 0
            ? 0.22 * (0.5 + 0.5 * Math.sin(globalTime * 6))
            : lineIndex === 1
            ? 0.35 * ramp(sceneTime, tSaliva + 0.5, 1.2)
            : lineIndex === 2
            ? lerp(0.35, 1, ramp(sceneTime, tSnap - 0.2, 0.5))
            : lineIndex === 3
            ? 0.72
            : lineIndex <= 5
            ? 0.45
            : lerp(0.35, 0.22, loopBack);

        const splitAmt =
          lineIndex === 3
            ? ramp(sceneTime, tSplits - 0.3, 1.5)
            : lineIndex === 4 || lineIndex === 5
            ? 1
            : 0;

        const lyeAmt =
          lineIndex === 3
            ? ramp(sceneTime, tSplits + 1.5, 1.8)
            : lineIndex === 4
            ? lerp(0.4, 1, ramp(sceneTime, tLye - 1.5, 1.6))
            : lineIndex === 5
            ? 1
            : 0;

        const liquefyAmt =
          lineIndex === 5
            ? ramp(sceneTime, tPh12 + 0.5, Math.max(1.5, tSludge - tPh12))
            : lineIndex === 6
            ? lerp(0.85, 0, loopBack)
            : 0;

        const scaleCueOpacity =
          lineIndex === 0 ? 1 : lineIndex === 6 ? loopBack : Math.max(0, 1 - ramp(sceneTime, 0, 0.4));

        const showSplit = lineIndex === 6 ? (1 - loopBack) : 0;
        const bitterAmt = lineIndex === 6 ? ramp(sceneTime, tBitter - 0.8, 0.9) * (1 - loopBack) : 0;
        const banAmt = lineIndex === 6 ? ramp(sceneTime, tBan - 0.4, 0.7) * (1 - loopBack) : 0;

        // Live Counter Values
        const timerMins = lineIndex === 0 ? Math.round(lerp(0, 120, ramp(sceneTime, 0.2, t2Hours + 0.6))) : 120;
        const timerStr = `${String(Math.floor(timerMins / 60)).padStart(2, "0")}:${String(timerMins % 60).padStart(2, "0")} HR`;
        const phVal =
          lineIndex === 5
            ? lerp(7.0, 12.4, ramp(sceneTime, tPh12 - 0.2, 1.6)).toFixed(1)
            : "12.4";

        const hudMap: Record<number, { label: string; color: string }> = {
          0: { label: "CR2032 3V · SHELL INTACT", color: C.cyan },
          1: { label: "SALIVA BRIDGES + & - FACES", color: C.sky },
          2: { label: "3.0V SHORT CIRCUIT ARC", color: C.cyan },
          3: { label: "H₂O SPLITS INTO OH⁻", color: C.amber },
          4: { label: "NO ACID LEAK · BREWS LYE", color: C.amber },
          5: { label: `CAUSTIC ALKALI · pH ${phVal}`, color: C.crimson },
          6: { label: loopBack > 0.5 ? "CR2032 3V · SHELL INTACT" : "BITTERANT COAT OR BAN?", color: C.emerald },
        };
        const hud = hudMap[lineIndex] ?? hudMap[0];
        const hudScale = 0.88 + 0.12 * pop(fps, sceneTime, 0.04);

        return (
          <svg viewBox="0 0 1080 1920" style={{ width: "100%", height: "100%", display: "block" }}>
            <SharedDefs />
            <rect width={1080} height={1920} fill="url(#e110Bg)" />

            {/* Subtle Technical Depth Grid inside Safe Art Zone */}
            <g opacity={0.07} stroke={C.cyan} strokeWidth={1.5}>
              {[260, 440, 620, 800, 980].map((y) => (
                <line key={y} x1={40} y1={y} x2={1040} y2={y} />
              ))}
              {[180, 360, 540, 720, 900].map((x) => (
                <line key={x} x1={x} y1={180} x2={x} y2={1140} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Macro Environment (y=160..1180) */}
            <g transform={`translate(540, 670) scale(${camScale}) translate(-540, -670)`}>
              <EsophagusCutaway
                t={globalTime}
                charAmt={charAmt}
                liquefyAmt={liquefyAmt}
                salivaAmt={salivaAmt}
              />

              {/* Main Wedged Coin Cell (fades during Line 6 split, returns on loopBack) */}
              <g opacity={1 - showSplit}>
                <CoinCell3D x={540} y={670} scale={1} />
              </g>

              <CurrentLightning t={globalTime} intensity={lightningAmt * (1 - showSplit)} />

              <ElectrolysisLayer
                t={globalTime}
                splitAmt={splitAmt}
                lyeAmt={lyeAmt}
                opacity={(lineIndex >= 3 && lineIndex <= 5 ? 1 : 0) * (1 - showSplit)}
              />
            </g>

            {/* Line 6 Split Comparison: Bitterant Coat vs Ban 3V Discs */}
            {showSplit > 0.02 && (
              <g opacity={showSplit}>
                <CoinCell3D x={315} y={660} scale={0.74} bitterantCoat={bitterAmt} />
                <HudPill x={315} y={880} label="BITTERANT COAT" color={C.emerald} scale={0.86} />
                <CoinCell3D x={765} y={660} scale={0.74} banSlash={banAmt} />
                <HudPill x={765} y={880} label="BAN 3V DISCS" color={C.crimson} scale={0.86} />
              </g>
            )}

            {/* Human Throat & 20 mm Scale Cue (Line 0 Hook + Loop) */}
            <ThroatScaleCue opacity={scaleCueOpacity} />

            {/* Top HUD Pill inside Safe Art Zone (y=205) */}
            <HudPill x={540} y={205} label={hud.label} color={hud.color} scale={hudScale} />

            {/* Bottom Live Counter Pills inside Safe Art Zone (y=1115) */}
            {lineIndex === 0 && <HudPill x={540} y={1115} label={`BURN TIME: ${timerStr}`} color={C.amber} />}
            {lineIndex === 2 && <HudPill x={540} y={1115} label="3.0 V · ELECTROLYSIS" color={C.cyan} />}
            {lineIndex === 4 && <HudPill x={540} y={1115} label="SHELL SEAL: 100% INTACT" color={C.emerald} />}
            {lineIndex === 5 && <HudPill x={540} y={1115} label={`TISSUE pH: ${phVal} (LYE)`} color={C.crimson} />}
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e110",
  component: EpisodeE110,
  flags: { progress: true, chapters: true },
};

export default def;
