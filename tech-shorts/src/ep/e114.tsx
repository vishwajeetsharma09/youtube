import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  acid: "#a3e635",
  acidDeep: "#65a30d",
  acidHot: "#fde047",
  cyan: "#22d3ee",
  teal: "#14b8a6",
  ice: "#cffafe",
  flesh: "#fb7185",
  muscle: "#be123c",
  muscleDark: "#4c0519",
  amber: "#f59e0b",
  gold: "#fbbf24",
  crimson: "#f43f5e",
  steel: "#cbd5e1",
  white: "#f8fafc",
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
const ramp = (t: number, start: number, dur = 0.4) =>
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
/* Reusable Gradients & Glows (NO <filter> / <feGaussianBlur>)        */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e114Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#09040a" />
      <stop offset="45%" stopColor="#160812" />
      <stop offset="85%" stopColor="#240a14" />
      <stop offset="100%" stopColor="#0a0307" />
    </linearGradient>
    <radialGradient id="e114AcidGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.95} />
      <stop offset="42%" stopColor="#a3e635" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#65a30d" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e114CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#cffafe" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e114RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e114AcidPool" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#bef264" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#65a30d" stopOpacity={0.86} />
      <stop offset="100%" stopColor="#365314" stopOpacity={0.95} />
    </linearGradient>
    <linearGradient id="e114Mucus" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#67e8f9" stopOpacity={0.78} />
      <stop offset="55%" stopColor="#06b6d4" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#0e7490" stopOpacity={0.82} />
    </linearGradient>
    <linearGradient id="e114Muscle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fb7185" />
      <stop offset="35%" stopColor="#e11d48" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <linearGradient id="e114Steak" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ef4444" />
      <stop offset="55%" stopColor="#991b1b" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e114Metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="50%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <clipPath id="e114ChamberClip">
      <rect x={210} y={248} width={810} height={832} rx={48} />
    </clipPath>
  </defs>
);

const HudPill: React.FC<{ x: number; y: number; label: string; color?: string; scale?: number }> = ({
  x,
  y,
  label,
  color = C.cyan,
  scale = 1,
}) => {
  const w = Math.max(320, label.length * 14.5 + 72);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-26}
        width={w}
        height={52}
        rx={26}
        fill="rgba(9, 4, 12, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <circle cx={-w / 2 + 24} cy={0} r={6} fill={color} />
      <text
        x={10}
        y={8}
        textAnchor="middle"
        fill={C.white}
        fontSize={24}
        fontWeight={800}
        fontFamily={FONT}
        letterSpacing={1.1}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Left pH & Scale Instrument Column (1-Second Mute Test Scale Cue)   */
/* ------------------------------------------------------------------ */

const PhScaleColumn: React.FC<{
  acidPh: number;
  wallPh: number;
  shieldMm: number;
  renewDays: number;
  breach: number;
}> = ({ acidPh, wallPh, shieldMm, renewDays, breach }) => {
  const wallColor = wallPh < 5 ? C.crimson : C.cyan;
  const meterY = lerp(310, 740, clamp01((wallPh - 1.5) / 5.5));
  return (
    <g>
      <rect
        x={44}
        y={255}
        width={136}
        height={815}
        rx={26}
        fill="rgba(18, 8, 16, 0.92)"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth={2}
      />
      {/* Top pH readout */}
      <text x={112} y={295} textAnchor="middle" fill={C.acid} fontSize={20} fontWeight={800} fontFamily={FONT}>
        GUT ACID
      </text>
      <text x={112} y={330} textAnchor="middle" fill={C.acidHot} fontSize={32} fontWeight={900} fontFamily={FONT}>
        pH {acidPh.toFixed(1)}
      </text>

      {/* Vertical pH Gradient Bar */}
      <rect x={92} y={360} width={40} height={380} rx={20} fill="#1e1b24" stroke="rgba(255,255,255,0.15)" strokeWidth={2} />
      <rect x={98} y={366} width={28} height={140} rx={14} fill={C.acid} opacity={0.85} />
      <rect x={98} y={506} width={28} height={110} rx={8} fill={C.amber} opacity={0.7} />
      <rect x={98} y={616} width={28} height={118} rx={14} fill={breach > 0.4 ? C.crimson : C.cyan} opacity={0.85} />

      {/* Live Wall pH Marker */}
      <g transform={`translate(112, ${meterY})`}>
        <circle r={14} fill={wallColor} stroke={C.white} strokeWidth={3} />
      </g>

      {/* Wall pH & Shield Thickness */}
      <text x={112} y={785} textAnchor="middle" fill={C.steel} fontSize={18} fontWeight={800} fontFamily={FONT}>
        WALL pH
      </text>
      <text x={112} y={820} textAnchor="middle" fill={wallColor} fontSize={30} fontWeight={900} fontFamily={FONT}>
        {wallPh.toFixed(1)}
      </text>

      <line x1={66} y1={845} x2={158} y2={845} stroke="rgba(255,255,255,0.15)" strokeWidth={2} />

      <text x={112} y={880} textAnchor="middle" fill={C.steel} fontSize={18} fontWeight={800} fontFamily={FONT}>
        SHIELD
      </text>
      <text x={112} y={915} textAnchor="middle" fill={breach > 0.4 ? C.crimson : C.ice} fontSize={26} fontWeight={900} fontFamily={FONT}>
        {shieldMm.toFixed(1)} mm
      </text>

      <line x1={66} y1={940} x2={158} y2={940} stroke="rgba(255,255,255,0.15)" strokeWidth={2} />

      <text x={112} y={975} textAnchor="middle" fill={C.steel} fontSize={18} fontWeight={800} fontFamily={FONT}>
        REBUILD
      </text>
      <text x={112} y={1010} textAnchor="middle" fill={C.gold} fontSize={26} fontWeight={900} fontFamily={FONT}>
        {renewDays} DAYS
      </text>
      <text x={112} y={1044} textAnchor="middle" fill={C.amber} fontSize={15} fontWeight={700} fontFamily={FONT}>
        SCALE: MACRO
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Continuous 3D Macro Stomach Cutaway Rig (y=248..1080)              */
/* ------------------------------------------------------------------ */

const StomachCutaway: React.FC<{
  t: number;
  steakMelt: number;
  metalMode: number;
  metalStrip: number;
  jetPower: number;
  neutralize: number;
  cellRenew: number;
  ulcerBreach: number;
  upgradeGlow: number;
}> = ({
  t,
  steakMelt,
  metalMode,
  metalStrip,
  jetPower,
  neutralize,
  cellRenew,
  ulcerBreach,
  upgradeGlow,
}) => {
  const wave1 = Math.sin(t * 3.4) * 14;
  const wave2 = Math.cos(t * 2.8) * 12;
  const acidSurfaceY = 540 + wave1 * 0.5;
  const mucusTopY = 748 + ulcerBreach * 38;
  const wallTopY = 820;

  // Steak position & dissolution
  const steakOpacity = clamp01(1 - metalMode * 1.15);
  const steakScale = lerp(1, 0.58, steakMelt);
  const steakBob = Math.sin(t * 2.9) * 10;

  // Metal bolt / razor blade position & corrosion
  const metalOpacity = clamp01(metalMode);
  const metalBob = Math.cos(t * 2.5) * 9;
  const metalPits = Math.round(metalStrip * 6);

  return (
    <g>
      {/* Outer Cutaway Organ Frame */}
      <rect
        x={210}
        y={248}
        width={810}
        height={832}
        rx={48}
        fill="#190811"
        stroke="rgba(251, 113, 133, 0.32)"
        strokeWidth={4}
      />

      <g clipPath="url(#e114ChamberClip)">
        {/* Upper Stomach Cavity & Rugae Folds */}
        <path
          d="M 210 248 L 1020 248 L 1020 560 Q 820 520 620 555 Q 410 590 210 545 Z"
          fill="#2d0c1b"
        />
        <path
          d="M 210 340 Q 420 390 640 340 Q 840 300 1020 355"
          fill="none"
          stroke="rgba(251, 113, 133, 0.22)"
          strokeWidth={22}
          strokeLinecap="round"
        />
        <path
          d="M 210 435 Q 470 475 720 420 Q 890 390 1020 440"
          fill="none"
          stroke="rgba(244, 63, 94, 0.18)"
          strokeWidth={18}
          strokeLinecap="round"
        />

        {/* Churning Gastric Acid Pool */}
        <path
          d={`M 210 ${acidSurfaceY} Q 415 ${acidSurfaceY - 26 + wave2} 615 ${acidSurfaceY + 8} Q 825 ${acidSurfaceY + 34 - wave1} 1020 ${acidSurfaceY - 10} L 1020 ${mucusTopY + 30} L 210 ${mucusTopY + 30} Z`}
          fill="url(#e114AcidPool)"
        />
        {/* Specular Acid Rim Highlight */}
        <path
          d={`M 210 ${acidSurfaceY} Q 415 ${acidSurfaceY - 26 + wave2} 615 ${acidSurfaceY + 8} Q 825 ${acidSurfaceY + 34 - wave1} 1020 ${acidSurfaceY - 10}`}
          fill="none"
          stroke={C.acidHot}
          strokeWidth={5}
          opacity={0.8}
        />

        {/* Ambient Acid Glow */}
        <ellipse cx={615} cy={595} rx={360} ry={160} fill="url(#e114AcidGlow)" opacity={0.28} />

        {/* Everyday Scale Cue #1: Raw Marbled Steak Chunk */}
        {steakOpacity > 0.02 && (
          <g
            transform={`translate(495, ${510 + steakBob}) scale(${steakScale}) rotate(${Math.sin(t * 1.8) * 5})`}
            opacity={steakOpacity}
          >
            <ellipse cx={0} cy={12} rx={155} ry={82} fill="url(#e114AcidGlow)" opacity={0.45 * steakMelt} />
            <path
              d="M -135 -18 Q -120 -75 -20 -72 Q 95 -68 132 -12 Q 145 45 78 65 Q -35 80 -118 42 Q -148 15 -135 -18 Z"
              fill="url(#e114Steak)"
              stroke="#fca5a5"
              strokeWidth={4}
            />
            {/* Marbling Fat Lines */}
            <path
              d="M -85 -22 Q -25 -8 18 -38 M -45 25 Q 15 10 75 28 M 35 -15 Q 68 8 102 -8"
              fill="none"
              stroke="#fecdd3"
              strokeWidth={7}
              strokeLinecap="round"
              opacity={0.82}
            />
            {/* Fizzing melt bites on edge */}
            {[0, 1, 2, 3, 4].map((i) => {
              const bx = -95 + i * 48;
              const by = 48 - ((t * 45 + i * 19) % 36);
              return (
                <circle
                  key={i}
                  cx={bx}
                  cy={by}
                  r={5 + (i % 3) * 3}
                  fill={C.acidHot}
                  opacity={0.85}
                />
              );
            })}
            <text x={0} y={-86} textAnchor="middle" fill={C.white} fontSize={22} fontWeight={900} fontFamily={FONT}>
              RAW STEAK
            </text>
          </g>
        )}

        {/* Everyday Scale Cue #2: Steel Bolt / Blade Stripping in Acid */}
        {metalOpacity > 0.02 && (
          <g
            transform={`translate(730, ${525 + metalBob}) rotate(${-14 + Math.sin(t * 2.1) * 4})`}
            opacity={metalOpacity}
          >
            <ellipse cx={0} cy={0} rx={145} ry={65} fill="url(#e114AcidGlow)" opacity={0.5 * metalStrip} />
            {/* Steel Bolt Shaft */}
            <rect x={-110} y={-24} width={190} height={48} rx={10} fill="url(#e114Metal)" stroke={C.white} strokeWidth={2.5} />
            {/* Bolt Hex Head */}
            <rect x={-138} y={-38} width={38} height={76} rx={8} fill="url(#e114Metal)" stroke={C.white} strokeWidth={3} />
            {/* Thread Grooves */}
            {[-40, -10, 20, 50].map((tx) => (
              <line key={tx} x1={tx} y1={-22} x2={tx - 10} y2={22} stroke="#475569" strokeWidth={5} />
            ))}
            {/* Acid Corrosion Pits */}
            {Array.from({ length: metalPits }).map((_, idx) => (
              <circle
                key={idx}
                cx={-60 + idx * 24}
                cy={idx % 2 === 0 ? -10 : 12}
                r={7 + (idx % 2) * 3}
                fill={C.acidHot}
                opacity={0.9}
              />
            ))}
            <text x={-10} y={-52} textAnchor="middle" fill={C.acidHot} fontSize={22} fontWeight={900} fontFamily={FONT}>
              STEEL BOLT
            </text>
          </g>
        )}

        {/* Active Churning H+ Acid Ions */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const px = 270 + ((i * 97 + t * 55) % 690);
          const py = 570 + Math.sin(t * 3.5 + i) * 58 + (i % 3) * 30;
          const suppressed = neutralize > 0.3 && py > mucusTopY - 45;
          return (
            <g key={i} transform={`translate(${px}, ${py})`} opacity={suppressed ? 0.25 : 0.92}>
              <circle r={20} fill="url(#e114AcidGlow)" />
              <circle r={11} fill={C.acidHot} stroke={C.acid} strokeWidth={2.5} />
              <text x={0} y={5} textAnchor="middle" fill="#1a2e05" fontSize={13} fontWeight={900} fontFamily={FONT}>
                H⁺
              </text>
            </g>
          );
        })}

        {/* Razor-Thin Alkaline Mucus Shield Layer */}
        <path
          d={`M 210 ${mucusTopY} Q 415 ${mucusTopY - 12} 615 ${mucusTopY + 4} Q 815 ${mucusTopY - 10} 1020 ${mucusTopY} L 1020 ${wallTopY + 12} L 210 ${wallTopY + 12} Z`}
          fill="url(#e114Mucus)"
        />
        <path
          d={`M 210 ${mucusTopY} Q 415 ${mucusTopY - 12} 615 ${mucusTopY + 4} Q 815 ${mucusTopY - 10} 1020 ${mucusTopY}`}
          fill="none"
          stroke={C.ice}
          strokeWidth={4 + upgradeGlow * 3}
          opacity={0.9 - ulcerBreach * 0.5}
        />

        {/* Neutralization Frontier Flashes (HCO3- + H+ -> H2O) */}
        {neutralize > 0.05 &&
          [0, 1, 2, 3, 4].map((i) => {
            const nx = 300 + i * 155 + Math.sin(t * 4 + i) * 18;
            const ny = mucusTopY + Math.cos(t * 5 + i) * 10;
            const pulse = 0.5 + 0.5 * Math.sin(t * 8 + i * 1.4);
            return (
              <g key={i} transform={`translate(${nx}, ${ny})`} opacity={neutralize}>
                <circle r={28 + pulse * 14} fill="url(#e114CyanGlow)" />
                <circle r={12} fill={C.white} opacity={0.85} />
                <text x={0} y={-20} textAnchor="middle" fill={C.ice} fontSize={16} fontWeight={900} fontFamily={FONT}>
                  HCO₃⁻
                </text>
              </g>
            );
          })}

        {/* Stomach Epithelial Cells & Muscle Wall Cross-Section */}
        <rect x={210} y={wallTopY} width={810} height={260} fill="url(#e114Muscle)" />
        {/* Muscle Striations */}
        {[0, 1, 2, 3].map((row) => (
          <path
            key={row}
            d={`M 210 ${915 + row * 38} Q 520 ${902 + row * 38} 1020 ${922 + row * 38}`}
            fill="none"
            stroke="rgba(254, 205, 211, 0.22)"
            strokeWidth={8}
          />
        ))}

        {/* Columnar Epithelial Cells + High-Pressure Mucus Jet Nozzles */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const cx = 265 + idx * 100;
          const isBreachZone = ulcerBreach > 0.2 && (idx === 3 || idx === 4);
          const renewOffset = cellRenew > 0.05 ? ((t * 42 + idx * 18) % 52) * cellRenew : 0;
          const cellY = wallTopY + (isBreachZone ? ulcerBreach * 62 : 0) - renewOffset * 0.25;

          return (
            <g key={idx}>
              {/* Epithelial Cell Tile */}
              {!isBreachZone || ulcerBreach < 0.75 ? (
                <g transform={`translate(${cx}, ${cellY})`} opacity={isBreachZone ? 1 - ulcerBreach : 1}>
                  <rect
                    x={-40}
                    y={-18}
                    width={80}
                    height={72}
                    rx={14}
                    fill={cellRenew > 0.3 && idx % 2 === 0 ? "#fda4af" : "#fb7185"}
                    stroke={upgradeGlow > 0.3 ? C.gold : "#ffe4e6"}
                    strokeWidth={upgradeGlow > 0.3 ? 4 : 2.5}
                  />
                  <ellipse cx={0} cy={22} rx={16} ry={11} fill="#9f1239" />
                </g>
              ) : null}

              {/* High-Pressure Alkaline Mucus Jet Stream */}
              {jetPower > 0.05 && !isBreachZone && (
                <g opacity={jetPower}>
                  <line
                    x1={cx}
                    y1={wallTopY - 12}
                    x2={cx}
                    y2={mucusTopY - 18 - ((t * 90 + idx * 25) % 30)}
                    stroke={C.cyan}
                    strokeWidth={6 + upgradeGlow * 4}
                    strokeLinecap="round"
                  />
                  <circle
                    cx={cx}
                    cy={mucusTopY - ((t * 95 + idx * 23) % 55)}
                    r={7}
                    fill={C.ice}
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* Failure Mode: Bleeding Ulcer Crater Carved Into Muscle */}
        {ulcerBreach > 0.05 && (
          <g transform="translate(615, 815)" opacity={ulcerBreach}>
            <ellipse cx={0} cy={55} rx={135 * ulcerBreach} ry={95 * ulcerBreach} fill="url(#e114RedGlow)" />
            <path
              d={`M ${-110 * ulcerBreach} -40 Q ${-45 * ulcerBreach} ${95 * ulcerBreach} 0 ${110 * ulcerBreach} Q ${55 * ulcerBreach} ${95 * ulcerBreach} ${110 * ulcerBreach} -40 Z`}
              fill="#7f1d1d"
              stroke={C.acidHot}
              strokeWidth={4}
            />
            {/* Acid Pouring Into Breach */}
            <path
              d={`M -28 -95 L -18 ${65 * ulcerBreach} L 18 ${65 * ulcerBreach} L 28 -95 Z`}
              fill={C.acid}
              opacity={0.78}
            />
            {/* Bleeding Droplets */}
            {[0, 1, 2].map((b) => (
              <circle
                key={b}
                cx={-32 + b * 32}
                cy={35 - ((t * 50 + b * 17) % 45)}
                r={7}
                fill={C.crimson}
              />
            ))}
          </g>
        )}

        {/* 3-Day Cell Renewal Conveyor Indicator */}
        {cellRenew > 0.05 && (
          <g transform="translate(895, 935)" opacity={cellRenew}>
            <rect x={-95} y={-44} width={190} height={88} rx={18} fill="rgba(9, 4, 12, 0.88)" stroke={C.gold} strokeWidth={3} />
            <text x={0} y={-8} textAnchor="middle" fill={C.gold} fontSize={22} fontWeight={900} fontFamily={FONT}>
              NEW CELLS ↑
            </text>
            <text x={0} y={24} textAnchor="middle" fill={C.white} fontSize={20} fontWeight={800} fontFamily={FONT}>
              72h CYCLE
            </text>
          </g>
        )}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE114: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => {
        const tTrigger =
          lineIndex === 0
            ? at(line, "melts", 0.25)
            : lineIndex === 1
            ? at(line, "strips", 0.35)
            : lineIndex === 2
            ? at(line, "blast", 0.4)
            : lineIndex === 3
            ? at(line, "neutralizes", 0.25)
            : lineIndex === 4
            ? at(line, "replaces", 0.35)
            : lineIndex === 5
            ? at(line, "carves", 0.35)
            : at(line, "upgrade", 0.25);

        const beat = ramp(sceneTime, tTrigger, 0.55);

        const steakMelt =
          lineIndex === 0 ? lerp(0.25, 0.95, beat) : lineIndex === 6 ? 0.35 : 0.95;
        const metalMode =
          lineIndex === 1 ? ramp(sceneTime, 0.15, 0.4) : lineIndex === 2 ? 1 - ramp(sceneTime, 0.1, 0.4) : 0;
        const metalStrip = lineIndex === 1 ? beat : 0;
        const jetPower =
          lineIndex === 2
            ? lerp(0.25, 1, beat)
            : lineIndex === 3 || lineIndex === 4 || lineIndex === 6
            ? 0.85
            : lineIndex === 5
            ? 1 - beat
            : 0.35;
        const neutralize =
          lineIndex === 3 ? lerp(0.2, 1, beat) : lineIndex === 4 ? 0.75 : lineIndex === 6 ? 0.5 : 0.15;
        const cellRenew = lineIndex === 4 ? lerp(0.1, 1, beat) : 0;
        const ulcerBreach =
          lineIndex === 5
            ? lerp(0.15, 1, beat)
            : lineIndex === 6
            ? 1 - ramp(sceneTime, 0.05, 0.65)
            : 0;
        const upgradeGlow = lineIndex === 6 ? beat : 0;

        const wallPh = lineIndex === 5 ? lerp(7.0, 2.1, beat) : lineIndex === 6 ? lerp(2.1, 7.0, ramp(sceneTime, 0.1, 0.7)) : 7.0;
        const shieldMm = lineIndex === 5 ? lerp(1.0, 0.1, beat) : lineIndex === 6 ? lerp(0.1, 1.0, ramp(sceneTime, 0.1, 0.7)) : 1.0;

        const topHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "pH 1.5 · CHURNING HCl", color: C.acid };
            case 1:
              return { label: "pH 1.5 · CORRODES STEEL", color: C.acidHot };
            case 2:
              return { label: "ACID SURGE VS CELL JETS", color: C.cyan };
            case 3:
              return { label: "HCO₃⁻ + H⁺ → NEUTRALIZED", color: C.ice };
            case 4:
              return { label: "STEM-CELL CONVEYOR ACTIVE", color: C.gold };
            case 5:
              return { label: "SHIELD BREACH · ULCER", color: C.crimson };
            default:
              return { label: "UPGRADE PUMPS OR ARMOR?", color: C.gold };
          }
        })();

        const bottomHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "STEAK MELTS · WALL INTACT", color: C.cyan };
            case 1:
              return { label: "1.0 mm RAZOR-THIN SHIELD", color: C.cyan };
            case 2:
              return { label: "HIGH-PRESSURE ALKALINE MUCUS", color: C.teal };
            case 3:
              return { label: "TISSUE LOCKED AT pH 7.0", color: C.cyan };
            case 4:
              return { label: "FULL LINING REBUILT: 3 DAYS", color: C.amber };
            case 5:
              return { label: "ACID CARVES MUSCLE WALL", color: C.crimson };
            default:
              return { label: "pH 1.5 VS 1.0 mm SHIELD", color: C.acid };
          }
        })();

        const hudScale = 0.92 + 0.08 * pop(fps, sceneTime, 0.04);

        return (
          <svg
            viewBox="0 0 1080 1920"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid slice"
            style={{ display: "block" }}
          >
            <SharedDefs />
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e114Bg)" />

            <PhScaleColumn
              acidPh={1.5}
              wallPh={wallPh}
              shieldMm={shieldMm}
              renewDays={3}
              breach={ulcerBreach}
            />

            <StomachCutaway
              t={sceneTime + lineIndex * 4.5}
              steakMelt={steakMelt}
              metalMode={metalMode}
              metalStrip={metalStrip}
              jetPower={jetPower}
              neutralize={neutralize}
              cellRenew={cellRenew}
              ulcerBreach={ulcerBreach}
              upgradeGlow={upgradeGlow}
            />

            <HudPill x={540} y={205} label={topHud.label} color={topHud.color} scale={hudScale} />
            <HudPill x={540} y={1125} label={bottomHud.label} color={bottomHud.color} />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e114",
  component: EpisodeE114,
  flags: { neon: true },
};

export default def;
