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
  acid: "#a3e635",
  crimson: "#f43f5e",
  violet: "#a855f7",
  tissueDark: "#3b0a14",
  tissueMid: "#7f1d1d",
  cartilage: "#cbd5e1",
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
/* Shared Gradients & Glows (NO <filter> / <feGaussianBlur>)          */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e106Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="30%" stopColor="#0d1326" />
      <stop offset="70%" stopColor="#160a18" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e106Tissue" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#3b0a14" />
      <stop offset="35%" stopColor="#7f1d1d" />
      <stop offset="70%" stopColor="#991b1b" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e106Lumen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1a040a" />
      <stop offset="50%" stopColor="#3b0712" />
      <stop offset="100%" stopColor="#1a040a" />
    </linearGradient>
    <linearGradient id="e106Tube" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.92} />
      <stop offset="28%" stopColor="#bae6fd" stopOpacity={0.38} />
      <stop offset="65%" stopColor="#38bdf8" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#f0f9ff" stopOpacity={0.85} />
    </linearGradient>
    <linearGradient id="e106Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="40%" stopColor="#cbd5e1" />
      <stop offset="75%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#e2e8f0" />
    </linearGradient>
    <linearGradient id="e106Cuff" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.85} />
      <stop offset="35%" stopColor="#38bdf8" stopOpacity={0.55} />
      <stop offset="70%" stopColor="#0284c7" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.85} />
    </linearGradient>
    <linearGradient id="e106Tongue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fda4af" />
      <stop offset="55%" stopColor="#e11d48" />
      <stop offset="100%" stopColor="#881337" />
    </linearGradient>
    <radialGradient id="e106CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e106AcidGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#d9f99d" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#84cc16" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#84cc16" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e106LedCone" cx="0.2" cy="0.5" r="0.8">
      <stop offset="0%" stopColor="#fef9c3" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#fde047" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#fde047" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 14.5 + 68);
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
/* Airway Cutaway: Jaw, Tongue, Vocal Cords, Trachea, Esophagus, Lung */
/* ------------------------------------------------------------------ */

const AirwayCutaway: React.FC<{
  t: number;
  jawLift: number;
  tonguePlug: number;
  vocalSpread: number;
  diaphragmParalysis: number;
  breathExpand: number;
  acidFlood: number;
  cuffSeal: number;
  capillaryPulse: number;
}> = ({
  t,
  jawLift,
  tonguePlug,
  vocalSpread,
  diaphragmParalysis,
  breathExpand,
  acidFlood,
  cuffSeal,
  capillaryPulse,
}) => {
  const rings = [520, 565, 610, 655, 700, 745, 790, 835, 880];
  const cordGap = lerp(10, 42, vocalSpread);
  const diaphY =
    1025 + (1 - diaphragmParalysis) * Math.sin(t * 3.4) * 18 + diaphragmParalysis * 12;
  const lungScale = 1 + breathExpand * 0.06 * (0.5 + 0.5 * Math.sin(t * 3.8));
  const acidLevelY = lerp(1020, 470, acidFlood);

  return (
    <g>
      {/* Head / Neck Outer Silhouette */}
      <path
        d="M 190 250 C 260 220, 470 225, 610 265 C 700 292, 740 365, 725 460 L 710 920 L 210 920 L 200 440 C 165 380, 160 285, 190 250 Z"
        fill="rgba(30, 41, 59, 0.34)"
        stroke="rgba(148, 163, 184, 0.28)"
        strokeWidth={3}
      />

      {/* Oral Cavity & Pharynx */}
      <path
        d={`M 230 ${310 - jawLift * 28} Q 390 ${290 - jawLift * 22} 510 355 Q 575 395 575 495 L 575 930 L 395 930 L 395 505 Q 375 420 235 ${405 - jawLift * 14} Z`}
        fill="url(#e106Tissue)"
        stroke="#9f1239"
        strokeWidth={3}
      />

      {/* Esophagus (Posterior Parallel Channel, x=565..635) */}
      <path
        d="M 565 480 L 630 480 L 630 1040 L 565 1040 Z"
        fill="#22050d"
        stroke="#7f1d1d"
        strokeWidth={2.5}
      />

      {/* Trachea Lumen (x=415..555) */}
      <rect x={415} y={485} width={140} height={465} rx={12} fill="url(#e106Lumen)" />

      {/* Cartilage C-Rings along Trachea Walls */}
      {rings.map((ry, idx) => (
        <g key={ry}>
          <rect
            x={396}
            y={ry}
            width={22}
            height={26}
            rx={9}
            fill={C.cartilage}
            opacity={0.78}
          />
          <rect
            x={552}
            y={ry}
            width={22}
            height={26}
            rx={9}
            fill={C.cartilage}
            opacity={0.78}
          />
          {/* Tiny Capillary Blood Vessels (visible during 25 cmH2O safe-pressure view) */}
          {capillaryPulse > 0.05 && idx >= 2 && idx <= 5 && (
            <g opacity={capillaryPulse}>
              <path
                d={`M 416 ${ry + 12} Q 422 ${ry + 18} 416 ${ry + 25}`}
                stroke={C.crimson}
                strokeWidth={3}
                fill="none"
              />
              <circle
                cx={418}
                cy={ry + 12 + ((t * 24 + idx * 5) % 12)}
                r={2.8}
                fill="#fca5a5"
              />
            </g>
          )}
        </g>
      ))}

      {/* Limp Tongue (Plugs Airway when jaw isn't lifted) */}
      <g
        transform={`translate(${tonguePlug * 48}, ${-jawLift * 24 + tonguePlug * 18}) rotate(${
          tonguePlug * 11 - jawLift * 14
        }, 340, 385)`}
      >
        <path
          d="M 245 385 Q 325 335 415 365 Q 458 382 446 420 Q 380 432 252 414 Z"
          fill="url(#e106Tongue)"
          stroke="#fb7185"
          strokeWidth={2.5}
        />
      </g>

      {/* Vocal Cords (Glottis V-folds at y=492) */}
      <g>
        <path
          d={`M 412 492 Q ${465 - cordGap} 478 ${485 - cordGap} 492 Q ${465 - cordGap} 508 412 498 Z`}
          fill="#f1f5f9"
          stroke={C.ice}
          strokeWidth={2}
        />
        <path
          d={`M 558 492 Q ${505 + cordGap} 478 ${485 + cordGap} 492 Q ${505 + cordGap} 508 558 498 Z`}
          fill="#f1f5f9"
          stroke={C.ice}
          strokeWidth={2}
        />
      </g>

      {/* Bronchi & Lungs (y=925..1060) */}
      <g transform={`translate(485, 975) scale(${lungScale}) translate(-485, -975)`}>
        <path
          d="M 445 925 C 390 935, 325 975, 320 1035 C 318 1068, 385 1075, 445 1052 Z"
          fill={breathExpand > 0.2 ? "rgba(56, 189, 248, 0.25)" : "rgba(190, 18, 60, 0.28)"}
          stroke={breathExpand > 0.2 ? C.sky : "#fb7185"}
          strokeWidth={3}
        />
        <path
          d="M 525 925 C 580 935, 645 975, 650 1035 C 652 1068, 585 1075, 525 1052 Z"
          fill={breathExpand > 0.2 ? "rgba(56, 189, 248, 0.25)" : "rgba(190, 18, 60, 0.28)"}
          stroke={breathExpand > 0.2 ? C.sky : "#fb7185"}
          strokeWidth={3}
        />
      </g>

      {/* Diaphragm Muscle Dome + Anesthesia Paralysis Particles */}
      <g>
        <path
          d={`M 300 ${diaphY + 28} Q 485 ${diaphY - 26} 670 ${diaphY + 28}`}
          fill="none"
          stroke={diaphragmParalysis > 0.45 ? C.violet : C.emerald}
          strokeWidth={7}
          strokeLinecap="round"
        />
        {diaphragmParalysis > 0.08 &&
          [0, 1, 2, 3, 4].map((i) => {
            const px = 360 + i * 62;
            const py = diaphY - 12 + Math.sin(t * 5 + i) * 8;
            return (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={5.5}
                fill={C.violet}
                opacity={diaphragmParalysis * 0.85}
              />
            );
          })}
      </g>

      {/* Stomach Acid Reflux Surge (Esophagus -> Blocked or Flooding) */}
      {acidFlood > 0.02 && (
        <g opacity={acidFlood}>
          <path
            d={`M 572 1035 L 572 ${acidLevelY} Q 598 ${acidLevelY - 14} 624 ${acidLevelY} L 624 1035 Z`}
            fill={C.acid}
            opacity={0.78}
          />
          {cuffSeal < 0.35 && (
            <path
              d={`M 575 495 Q 525 465 485 520 L 485 950`}
              fill="none"
              stroke={C.acid}
              strokeWidth={14}
              strokeLinecap="round"
              strokeDasharray="14 14"
              strokeDashoffset={-t * 140}
              opacity={0.85}
            />
          )}
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={585 + (i % 2) * 26}
              cy={acidLevelY + 25 + ((t * 80 + i * 35) % 140)}
              r={7}
              fill="#d9f99d"
            />
          ))}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Endotracheal Tube, Inflatable Cuff, O2 Flow & Pilot Balloon        */
/* ------------------------------------------------------------------ */

const EndotrachealTube: React.FC<{
  t: number;
  insertProgress: number;
  cuffInflate: number;
  o2Flow: number;
  cuffPressureWarn: number;
}> = ({ t, insertProgress, cuffInflate, o2Flow, cuffPressureWarn }) => {
  const tipY = lerp(555, 845, insertProgress);
  const topY = tipY - 495;
  const cuffCy = tipY - 90;
  const cuffRx = lerp(24, 69, cuffInflate);
  const cuffRy = lerp(38, 48, cuffInflate);

  return (
    <g>
      {/* Curved Upper Tube Entering Mouth/Pharynx */}
      <path
        d={`M 335 ${Math.max(210, topY)} Q 485 ${Math.max(225, topY + 65)} 485 ${topY + 230} L 485 ${tipY}`}
        fill="none"
        stroke="url(#e106Tube)"
        strokeWidth={42}
        strokeLinecap="round"
      />
      {/* Radiopaque Blue Guide Stripe */}
      <path
        d={`M 335 ${Math.max(210, topY)} Q 485 ${Math.max(225, topY + 65)} 485 ${topY + 230} L 485 ${tipY - 8}`}
        fill="none"
        stroke={C.sky}
        strokeWidth={4}
        opacity={0.85}
      />

      {/* Bevel Tip + Murphy Eye */}
      <polygon
        points={`464,${tipY - 12} 506,${tipY - 2} 506,${tipY + 14} 464,${tipY + 4}`}
        fill="rgba(224, 242, 254, 0.78)"
        stroke={C.ice}
        strokeWidth={2}
      />
      <ellipse cx={496} cy={tipY - 18} rx={4} ry={7} fill="#1e293b" stroke={C.ice} strokeWidth={1.5} />

      {/* Inflatable Balloon Cuff */}
      <g>
        {cuffInflate > 0.25 && (
          <ellipse
            cx={485}
            cy={cuffCy}
            rx={cuffRx + 12}
            ry={cuffRy + 10}
            fill="url(#e106CyanGlow)"
            opacity={cuffInflate * 0.55}
          />
        )}
        <ellipse
          cx={485}
          cy={cuffCy}
          rx={cuffRx}
          ry={cuffRy}
          fill="url(#e106Cuff)"
          stroke={cuffPressureWarn > 0.5 ? C.emerald : C.cyan}
          strokeWidth={cuffInflate > 0.5 ? 3.5 : 2}
        />
        {/* Specular Highlight on Balloon */}
        <ellipse
          cx={485 - cuffRx * 0.42}
          cy={cuffCy - 10}
          rx={Math.max(4, cuffRx * 0.16)}
          ry={cuffRy * 0.5}
          fill="#ffffff"
          opacity={0.48 * cuffInflate}
        />
      </g>

      {/* Animated O2 Particle Stream Inside Tube -> Lungs */}
      {o2Flow > 0.05 &&
        [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const prog = ((t * 1.45 + i / 7) % 1);
          const py = lerp(topY + 140, tipY + 115, prog);
          const px = 485 + Math.sin(prog * 10 + i) * 7;
          return (
            <g key={i} opacity={o2Flow}>
              <circle cx={px} cy={py} r={10} fill="url(#e106CyanGlow)" />
              <circle cx={px} cy={py} r={4.5} fill={C.ice} />
            </g>
          );
        })}

      {/* Pilot Inflation Line to Right-Side Syringe/Gauge */}
      <path
        d={`M 506 ${topY + 185} C 595 ${topY + 185}, 645 450, 715 470`}
        fill="none"
        stroke={C.sky}
        strokeWidth={4}
        opacity={0.75}
      />
      <ellipse
        cx={715}
        cy={470}
        rx={lerp(10, 22, cuffInflate)}
        ry={lerp(20, 34, cuffInflate)}
        fill="url(#e106Cuff)"
        stroke={C.cyan}
        strokeWidth={2.5}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Laryngoscope Steel Blade, 10 mL Syringe & 25 cmH2O Manometer       */
/* ------------------------------------------------------------------ */

const LaryngoscopeBlade: React.FC<{ opacity: number; lift: number }> = ({ opacity, lift }) => {
  if (opacity <= 0.02) return null;
  return (
    <g
      opacity={opacity}
      transform={`translate(${lerp(-140, 0, opacity)}, ${-lift * 26}) rotate(${-lift * 9}, 240, 330)`}
    >
      {/* Knurled Steel Handle */}
      <rect
        x={135}
        y={175}
        width={42}
        height={175}
        rx={10}
        fill="url(#e106Steel)"
        stroke="#475569"
        strokeWidth={2.5}
      />
      {/* Curved Macintosh Blade */}
      <path
        d="M 162 340 Q 255 375 378 360 Q 418 355 432 385 L 408 395 Q 345 385 152 365 Z"
        fill="url(#e106Steel)"
        stroke="#64748b"
        strokeWidth={2.5}
      />
      {/* Bright LED Light Cone */}
      <polygon points="392,374 535,430 500,520 388,386" fill="url(#e106LedCone)" opacity={0.7} />
      <circle cx={392} cy={378} r={7} fill="#fef08a" />
    </g>
  );
};

const SyringeAndGauge: React.FC<{
  t: number;
  syringeOpacity: number;
  plungeAmt: number;
  gaugeOpacity: number;
  cmH2O: number;
}> = ({ t, syringeOpacity, plungeAmt, gaugeOpacity, cmH2O }) => {
  const plungerY = lerp(290, 395, plungeAmt);
  const needleAngle = lerp(-115, 0, cmH2O / 25);

  return (
    <g>
      {/* 10 mL Syringe (x=760..920, y=280..540) */}
      {syringeOpacity > 0.02 && (
        <g opacity={syringeOpacity}>
          {/* Plunger */}
          <rect
            x={818}
            y={plungerY - 90}
            width={16}
            height={110}
            rx={4}
            fill={C.sky}
            stroke={C.ice}
            strokeWidth={2}
          />
          <rect x={792} y={plungerY - 96} width={68} height={14} rx={7} fill={C.steelLight} />
          {/* Barrel */}
          <rect
            x={794}
            y={325}
            width={64}
            height={145}
            rx={10}
            fill="rgba(224, 242, 254, 0.2)"
            stroke={C.ice}
            strokeWidth={3}
          />
          {/* Graduations */}
          {[350, 375, 400, 425, 450].map((gy) => (
            <line key={gy} x1={798} y1={gy} x2={822} y2={gy} stroke={C.ice} strokeWidth={2} />
          ))}
          {/* Connector to Pilot Balloon */}
          <path d="M 826 470 L 826 492 L 737 470" fill="none" stroke={C.sky} strokeWidth={4} />
          {/* Flowing Air Dots when Plunging */}
          {plungeAmt > 0.05 &&
            plungeAmt < 0.96 &&
            [0, 1, 2].map((i) => (
              <circle
                key={i}
                cx={lerp(826, 725, (t * 2.5 + i / 3) % 1)}
                cy={474}
                r={5}
                fill={C.cyan}
              />
            ))}
        </g>
      )}

      {/* 25 cmH2O Pressure Manometer Gauge (x=820, y=670) */}
      {gaugeOpacity > 0.02 && (
        <g opacity={gaugeOpacity} transform="translate(825, 670)">
          <circle cx={0} cy={0} r={112} fill="#0f172a" stroke={C.steelMid} strokeWidth={6} />
          {/* Green Safe Arc (20-30 cmH2O) */}
          <path
            d="M -36 -82 A 90 90 0 0 1 36 -82"
            fill="none"
            stroke={C.emerald}
            strokeWidth={14}
            strokeLinecap="round"
          />
          {/* Red Crush Zone Arc (>35 cmH2O) */}
          <path
            d="M 52 -74 A 90 90 0 0 1 88 -12"
            fill="none"
            stroke={C.crimson}
            strokeWidth={14}
            strokeLinecap="round"
          />
          {/* Needle */}
          <g transform={`rotate(${needleAngle})`}>
            <polygon points="-5,14 5,14 2,-78 -2,-78" fill={C.cyan} />
            <circle cx={0} cy={0} r={11} fill={C.steelLight} />
          </g>
          <text
            x={0}
            y={52}
            textAnchor="middle"
            fill={C.emerald}
            fontSize={28}
            fontWeight={900}
            fontFamily={FONT}
          >
            {Math.round(cmH2O)} cmH₂O
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Everyday Scale Cue (8 mm Tube vs Pencil Width) for 1s Mute Test    */
/* ------------------------------------------------------------------ */

const ScaleCue8mm: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.02) return null;
  return (
    <g opacity={opacity} transform="translate(825, 645)">
      <rect
        x={-135}
        y={-110}
        width={270}
        height={220}
        rx={24}
        fill="rgba(2, 6, 23, 0.88)"
        stroke={C.cyan}
        strokeWidth={2.5}
      />
      {/* Yellow No.2 Pencil Cross-Section Comparison */}
      <rect x={-95} y={-60} width={32} height={110} rx={4} fill="#facc15" stroke="#ca8a04" strokeWidth={2} />
      <polygon points="-95,-60 -63,-60 -79,-85" fill="#fed7aa" />
      <polygon points="-85,-76 -73,-76 -79,-85" fill="#1e293b" />
      {/* Equal 8mm Tube Cross-Section */}
      <rect x={28} y={-60} width={32} height={110} rx={8} fill="url(#e106Tube)" stroke={C.cyan} strokeWidth={2.5} />
      {/* Caliper Dimension Line */}
      <line x1={28} y1={66} x2={60} y2={66} stroke={C.cyan} strokeWidth={3} />
      <text x={-10} y={92} textAnchor="middle" fill={C.white} fontSize={22} fontWeight={800} fontFamily={FONT}>
        8MM ≈ PENCIL WIDTH
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE106: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        // Word-synced triggers
        const tParalyze = at(line, "paralyzes", 5.0);
        const tBlade = at(line, "blade", 0.55);
        const tThreads = at(line, "threads", 0.55);
        const t10ml = at(line, "10", 1.3);
        const tCuff = at(line, "cuff", 3.5);
        const tSeals = at(line, "seals", 0.9);
        const tOxygen = at(line, "oxygen", 3.6);
        const tFloods = at(line, "floods", 1.5);
        const t25cm = at(line, "25", 0.1);
        const tCuffless = at(line, "cuffless", 4.8);

        // Seamless Frame-1 Loop Return on Line 7
        const loopBack = lineIndex === 7 ? ramp(sceneTime, Math.max(2.6, tCuffless - 2.0), 2.3) : 0;

        // Camera framing (all focal elements kept inside y=160..1180)
        const camScale =
          lineIndex === 0
            ? 1.0
            : lineIndex === 1
            ? 1.12
            : lineIndex === 2
            ? 1.08
            : lineIndex === 6
            ? 1.06
            : lineIndex === 7
            ? lerp(1.04, 1.0, loopBack)
            : 1.02;

        const camY =
          lineIndex === 1
            ? 110
            : lineIndex === 2
            ? 35
            : lineIndex === 7
            ? lerp(10, 0, loopBack)
            : 0;

        // Continuous Mechanical State Evolution
        const jawLift =
          lineIndex === 1
            ? ramp(sceneTime, tBlade, 0.7)
            : lineIndex === 2
            ? 1 - ramp(sceneTime, 0.2, 0.8) * 0.7
            : 0;

        const tonguePlug =
          lineIndex === 1 ? Math.sin(ramp(sceneTime, tBlade + 0.8, 1.8) * Math.PI) * 0.8 : 0;

        const vocalSpread =
          lineIndex === 0
            ? 0.65
            : lineIndex === 1
            ? 0.35
            : lineIndex === 2
            ? lerp(0.35, 0.92, ramp(sceneTime, tThreads, 1.0))
            : lineIndex === 7
            ? lerp(0.8, 0.65, loopBack)
            : 0.8;

        const insertProgress =
          lineIndex === 0
            ? 0.28 + 0.08 * Math.sin(sceneTime * 1.4)
            : lineIndex === 1
            ? 0.12
            : lineIndex === 2
            ? lerp(0.15, 0.92, ramp(sceneTime, tThreads, 1.8))
            : lineIndex === 7
            ? lerp(0.92, 0.28, loopBack)
            : 0.92;

        const diaphragmParalysis =
          lineIndex === 0
            ? ramp(sceneTime, tParalyze - 0.3, 1.1)
            : lineIndex === 7
            ? lerp(1, 0.1, loopBack)
            : 1;

        const cuffInflate =
          lineIndex <= 2
            ? 0.06
            : lineIndex === 3
            ? lerp(0.06, 1.0, ramp(sceneTime, t10ml, 2.2))
            : lineIndex === 5
            ? lerp(1.0, 0.15, Math.sin(ramp(sceneTime, tFloods - 0.4, 2.2) * Math.PI))
            : lineIndex === 7
            ? lerp(1.0, 0.06, loopBack)
            : 1.0;

        const o2Flow =
          lineIndex === 4
            ? ramp(sceneTime, tOxygen - 0.8, 0.7)
            : lineIndex === 6
            ? 0.85
            : lineIndex === 7
            ? lerp(0.8, 0, loopBack)
            : 0;

        const breathExpand =
          lineIndex === 4 ? ramp(sceneTime, tOxygen - 0.5, 0.8) : lineIndex === 6 ? 0.7 : 0;

        const acidFlood =
          lineIndex === 5 ? Math.sin(ramp(sceneTime, 0.2, 3.2) * Math.PI) : 0;

        const syringeOpacity = lineIndex === 3 ? ramp(sceneTime, 0.1, 0.4) : 0;
        const plungeAmt = lineIndex === 3 ? ramp(sceneTime, t10ml, 2.1) : 0;
        const mlValue = (plungeAmt * 10).toFixed(1);

        const gaugeOpacity = lineIndex === 6 ? ramp(sceneTime, 0.15, 0.4) : 0;
        const cmH2O = lineIndex === 6 ? lerp(8, 25, ramp(sceneTime, t25cm, 1.2)) : 25;

        const scaleCueOpacity = lineIndex === 0 ? 1 : lineIndex === 7 ? loopBack : 0;

        // Top HUD Pill (y=210)
        const hudMap: Record<number, { label: string; color: string; trig: number }> = {
          0: {
            label: sceneTime > tParalyze ? "DIAPHRAGM PARALYZED" : "8MM TUBE · VOCAL CORD WEDGE",
            color: sceneTime > tParalyze ? C.violet : C.cyan,
            trig: sceneTime > tParalyze ? tParalyze : 0,
          },
          1: { label: "STEEL BLADE · JAW LIFT", color: C.sky, trig: tBlade },
          2: { label: "PAST VOCAL CORDS · TRACHEA", color: C.cyan, trig: tThreads },
          3: { label: `10 ML AIR · CUFF INFLATING`, color: C.sky, trig: t10ml },
          4: { label: "AIRTIGHT SEAL · O₂ PUMPING", color: C.emerald, trig: tSeals },
          5: { label: "WITHOUT CUFF · ACID REFLUX", color: C.acid, trig: tFloods },
          6: { label: "25 CMH₂O · NO TISSUE CRUSH", color: C.emerald, trig: t25cm },
          7: {
            label: loopBack > 0.55 ? "8MM TUBE · VOCAL CORD WEDGE" : "FRAGILE AIR CUFF SAFEGUARD",
            color: C.cyan,
            trig: 0.2,
          },
        };
        const hud = hudMap[lineIndex] ?? hudMap[0];
        const hudScale = lineIndex === 0 ? 1 : 0.92 + 0.08 * pop(fps, sceneTime, hud.trig);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />

            {/* Full-Bleed Operating-Room / Anatomical Cutaway Backdrop (0..1920) */}
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e106Bg)" />

            {/* Subtle Medical Monitor Grid inside Safe Art Zone (y=160..1180) */}
            <g opacity={0.08}>
              {[240, 420, 600, 780, 960, 1140].map((gy) => (
                <line key={gy} x1={40} y1={gy} x2={1040} y2={gy} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[180, 360, 540, 720, 900].map((gx) => (
                <line key={gx} x1={gx} y1={160} x2={gx} y2={1180} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Macro Environment (y=160..1180) */}
            <g transform={`translate(540, ${650 + camY}) scale(${camScale}) translate(-540, -650)`}>
              <AirwayCutaway
                t={globalTime}
                jawLift={jawLift}
                tonguePlug={tonguePlug}
                vocalSpread={vocalSpread}
                diaphragmParalysis={diaphragmParalysis}
                breathExpand={breathExpand}
                acidFlood={acidFlood}
                cuffSeal={cuffInflate}
                capillaryPulse={lineIndex === 6 ? 1 : 0}
              />
              <EndotrachealTube
                t={globalTime}
                insertProgress={insertProgress}
                cuffInflate={cuffInflate}
                o2Flow={o2Flow}
                cuffPressureWarn={lineIndex === 6 ? 1 : 0}
              />
              <LaryngoscopeBlade
                opacity={lineIndex === 1 ? ramp(sceneTime, 0.1, 0.35) : 0}
                lift={jawLift}
              />
              <SyringeAndGauge
                t={globalTime}
                syringeOpacity={syringeOpacity}
                plungeAmt={plungeAmt}
                gaugeOpacity={gaugeOpacity}
                cmH2O={cmH2O}
              />
              <ScaleCue8mm opacity={scaleCueOpacity} />
            </g>

            {/* Live Numeric Counter Pill (y=1095, inside safe art zone) */}
            {lineIndex === 3 && (
              <HudPill x={540} y={1095} label={`AIR INJECTED: ${mlValue} mL`} color={C.cyan} />
            )}
            {lineIndex === 6 && (
              <HudPill
                x={540}
                y={1095}
                label={`PRESSURE: ${Math.round(cmH2O)} cmH₂O · SAFE`}
                color={C.emerald}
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
  id: "e106",
  component: EpisodeE106,
  flags: {},
};

export default def;
