import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  water: "#38bdf8",
  ice: "#cffafe",
  flesh: "#fb7185",
  muscle: "#e11d48",
  muscleDark: "#4c0519",
  cartilage: "#e2e8f0",
  cartilageMid: "#94a3b8",
  amber: "#f59e0b",
  gold: "#fbbf24",
  crimson: "#f43f5e",
  emerald: "#34d399",
  white: "#f8fafc",
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
const ramp = (t: number, start: number, dur = 0.38) =>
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
    <linearGradient id="e115Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#070a14" />
      <stop offset="48%" stopColor="#120b18" />
      <stop offset="88%" stopColor="#1d0a16" />
      <stop offset="100%" stopColor="#08060c" />
    </linearGradient>
    <radialGradient id="e115WaterGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#cffafe" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e115RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.92} />
      <stop offset="42%" stopColor="#f43f5e" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e115AmberGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e115Tissue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fb7185" />
      <stop offset="45%" stopColor="#be123c" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <linearGradient id="e115Tongue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fda4af" />
      <stop offset="50%" stopColor="#e11d48" />
      <stop offset="100%" stopColor="#881337" />
    </linearGradient>
    <linearGradient id="e115Cartilage" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="55%" stopColor="#cbd5e1" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>
    <linearGradient id="e115Stream" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#cffafe" stopOpacity={0.95} />
      <stop offset="50%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.7} />
    </linearGradient>
    <linearGradient id="e115Lung" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#0f172a" stopOpacity={0.85} />
    </linearGradient>
    <clipPath id="e115ChamberClip">
      <rect x={210} y={248} width={812} height={832} rx={48} />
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
  const w = Math.max(330, label.length * 14.5 + 74);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-26}
        width={w}
        height={52}
        rx={26}
        fill="rgba(7, 10, 20, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <circle cx={-w / 2 + 24} cy={0} r={6} fill={color} />
      <text
        x={10}
        y={8}
        textAnchor="middle"
        fill={C.white}
        fontFamily={FONT}
        fontSize={24}
        fontWeight={800}
        letterSpacing={1.2}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Left Column: Human Sip Scale Cue + Airway Flow Gauge               */
/* ------------------------------------------------------------------ */

const ScaleAndFlowColumn: React.FC<{
  t: number;
  airwayPct: number;
  spasm: number;
  misfire: number;
}> = ({ t, airwayPct, spasm, misfire }) => {
  const barH = 420;
  const barTop = 580;
  const fillH = (clamp01(airwayPct / 100) * barH);
  const fillColor = spasm > 0.3 ? C.crimson : airwayPct < 40 ? C.amber : C.cyan;
  const waterBob = Math.sin(t * 5.2) * 4;

  return (
    <g>
      {/* Human Head + Water Glass Scale Reference (1-Second Mute Test) */}
      <rect
        x={44}
        y={254}
        width={136}
        height={224}
        rx={24}
        fill="rgba(15, 23, 42, 0.9)"
        stroke="rgba(148, 163, 184, 0.35)"
        strokeWidth={2.5}
      />
      {/* Mini human profile silhouette */}
      <path
        d="M 88 292 C 110 292, 124 308, 124 328 C 124 342, 118 352, 118 362 L 128 370 L 116 378 C 115 394, 108 402, 100 406 L 100 432 L 72 432 L 72 396 C 64 384, 62 364, 64 334 C 66 306, 74 292, 88 292 Z"
        fill="rgba(251, 113, 133, 0.25)"
        stroke={C.flesh}
        strokeWidth={2.5}
      />
      {/* Glass of water tilted to lips */}
      <g transform={`translate(132, ${356 + waterBob}) rotate(-28)`}>
        <polygon points="-14,-20 14,-20 10,22 -10,22" fill="rgba(56, 189, 248, 0.25)" stroke={C.ice} strokeWidth={2} />
        <polygon points="-11,-4 11,-4 9,20 -9,20" fill={C.cyan} opacity={0.8} />
      </g>
      {/* Sip droplet path into throat */}
      <circle cx={110} cy={372 + ((t * 45) % 36)} r={4} fill={C.ice} />
      <text x={112} y={462} textAnchor="middle" fill={C.ice} fontFamily={FONT} fontSize={17} fontWeight={800}>
        1 SIP SCALE
      </text>

      {/* Vertical Airway O2 Flow Meter */}
      <rect
        x={58}
        y={506}
        width={108}
        height={556}
        rx={26}
        fill="rgba(15, 23, 42, 0.9)"
        stroke={spasm > 0.3 ? C.crimson : "rgba(34, 211, 238, 0.38)"}
        strokeWidth={2.5}
      />
      <text x={112} y={542} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={18} fontWeight={800}>
        AIRWAY
      </text>
      <text x={112} y={564} textAnchor="middle" fill={fillColor} fontFamily={FONT} fontSize={20} fontWeight={900}>
        {Math.round(airwayPct)}% O2
      </text>

      <rect x={88} y={barTop} width={48} height={barH} rx={24} fill="#090d18" stroke="rgba(148,163,184,0.28)" strokeWidth={2} />
      <rect
        x={92}
        y={barTop + (barH - fillH) + 3}
        width={40}
        height={Math.max(0, fillH - 6)}
        rx={20}
        fill={fillColor}
      />
      {/* 50ms danger marker */}
      <line x1={74} y1={barTop + barH * 0.5} x2={150} y2={barTop + barH * 0.5} stroke={misfire > 0.2 ? C.gold : C.amber} strokeWidth={2.5} strokeDasharray="6 4" />
      <text x={112} y={1040} textAnchor="middle" fill={misfire > 0.2 ? C.gold : "#94a3b8"} fontFamily={FONT} fontSize={16} fontWeight={800}>
        50 ms GATE
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main 3D Cutaway: Throat, Tongue Piston, Trapdoor, Cords & Lungs    */
/* ------------------------------------------------------------------ */

interface AirwayCutawayProps {
  t: number;
  trapdoorClose: number; // 0 = open upright, 1 = slammed shut over windpipe
  larynxLift: number;    // 0..1 upward yank of voice box
  tonguePiston: number;  // 0..1 downward/backward tongue thrust
  cordsClose: number;    // 0..1 vocal cords sealed
  spasm: number;         // 0..1 violent red clamp + shockwave
  misfire: number;       // 0..1 rogue droplet slips onto vocal cords
  noMotorHint: number;   // 0..1 passive hinge highlight
  o2Flow: number;        // 0..1 O2 particles streaming into lungs
  sipProgress: number;   // 0..1 water rushing from mouth
}

const AirwayCutaway: React.FC<AirwayCutawayProps> = ({
  t,
  trapdoorClose,
  larynxLift,
  tonguePiston,
  cordsClose,
  spasm,
  misfire,
  noMotorHint,
  o2Flow,
  sipProgress,
}) => {
  // Larynx lifts up by up to 52px when muscles yank it
  const larynxY = -52 * clamp01(larynxLift);
  // Epiglottis angle: -66 deg (upright/open) -> +12 deg (slammed shut across windpipe)
  const flapAngle = lerp(-66, 12, trapdoorClose);
  // Tongue piston shifts back/down
  const tongueDx = 42 * clamp01(tonguePiston);
  const tongueDy = 46 * clamp01(tonguePiston);
  // Vocal cords gap: 46px open -> 2px clamped
  const cordGap = lerp(46, 2, clamp01(cordsClose));
  const spasmJitter = spasm > 0.2 ? Math.sin(t * 48) * 3.5 * spasm : 0;

  // Cartilage ring Y positions along trachea
  const rings = [775, 818, 861, 904];

  return (
    <g>
      {/* Chamber frame */}
      <rect
        x={210}
        y={248}
        width={812}
        height={832}
        rx={48}
        fill="rgba(11, 15, 28, 0.92)"
        stroke={spasm > 0.3 ? C.crimson : "rgba(34, 211, 238, 0.32)"}
        strokeWidth={4}
      />

      <g clipPath="url(#e115ChamberClip)">
        {/* Subtle depth grid */}
        {[340, 480, 620, 760, 900].map((gy) => (
          <line key={gy} x1={210} y1={gy} x2={1022} y2={gy} stroke="rgba(148,163,184,0.06)" strokeWidth={2} />
        ))}

        {/* Ambient glow behind lungs or spasm */}
        <circle
          cx={530}
          cy={985}
          r={220}
          fill={spasm > 0.3 ? "url(#e115RedGlow)" : "url(#e115WaterGlow)"}
          opacity={spasm > 0.3 ? 0.55 : 0.25 + 0.2 * o2Flow}
        />

        {/* Back Esophagus Pipe (Food & Safe Water Route on right) */}
        <path
          d="M 650 390 C 745 435, 790 520, 790 660 L 790 1090 L 885 1090 L 885 650 C 885 480, 815 380, 690 340 Z"
          fill="#1b1024"
          stroke="#64748b"
          strokeWidth={4}
        />
        <text x={838} y={760} textAnchor="middle" fill="#94a3b8" fontFamily={FONT} fontSize={18} fontWeight={800} transform="rotate(-90 838 760)">
          ESOPHAGUS (SAFE)
        </text>

        {/* Front Windpipe / Trachea Wall */}
        <path
          d="M 410 530 L 410 950 C 410 990, 330 1015, 290 1075 L 760 1075 C 720 1015, 645 990, 645 950 L 645 530 Z"
          fill="#0d1526"
          stroke="url(#e115Tissue)"
          strokeWidth={10}
        />

        {/* Open Lungs / Bronchial Forks at bottom */}
        <g opacity={spasm > 0.3 ? 0.45 : 0.95}>
          <path
            d="M 528 940 C 470 970, 370 995, 315 1075 L 495 1075 C 505 1020, 515 985, 528 965 C 540 985, 550 1020, 560 1075 L 740 1075 C 685 995, 585 970, 528 940 Z"
            fill="url(#e115Lung)"
            stroke={spasm > 0.3 ? C.crimson : C.cyan}
            strokeWidth={3.5}
          />
          <text x={528} y={1048} textAnchor="middle" fill={spasm > 0.3 ? "#fda4af" : C.ice} fontFamily={FONT} fontSize={22} fontWeight={900} letterSpacing={1.5}>
            {spasm > 0.3 ? "LUNGS SEALED OFF" : "OPEN LUNGS"}
          </text>
        </g>

        {/* Tracheal Cartilage C-Rings */}
        {rings.map((ry) => (
          <g key={ry} transform={`translate(0, ${larynxY * 0.25})`}>
            <rect x={392} y={ry} width={34} height={24} rx={10} fill="url(#e115Cartilage)" />
            <rect x={630} y={ry} width={34} height={24} rx={10} fill="url(#e115Cartilage)" />
            <line x1={426} y1={ry + 12} x2={630} y2={ry + 12} stroke="rgba(203, 213, 225, 0.2)" strokeWidth={3} strokeDasharray="10 8" />
          </g>
        ))}

        {/* Laryngeal Elevator Muscles (glow & contract during Line 3 upward yank) */}
        <g opacity={0.45 + 0.55 * larynxLift}>
          <path
            d={`M 365 405 Q 375 ${530 + larynxY * 0.5} 395 ${670 + larynxY}`}
            fill="none"
            stroke={larynxLift > 0.2 ? C.gold : C.muscle}
            strokeWidth={larynxLift > 0.2 ? 12 : 8}
            strokeLinecap="round"
          />
          <path
            d={`M 688 405 Q 678 ${530 + larynxY * 0.5} 658 ${670 + larynxY}`}
            fill="none"
            stroke={larynxLift > 0.2 ? C.gold : C.muscle}
            strokeWidth={larynxLift > 0.2 ? 12 : 8}
            strokeLinecap="round"
          />
          {larynxLift > 0.25 && (
            <g fill={C.gold} opacity={larynxLift}>
              <polygon points="348,545 362,515 376,545" />
              <polygon points="678,545 692,515 706,545" />
            </g>
          )}
        </g>

        {/* Moving Voice Box (Larynx) + Vocal Cords */}
        <g transform={`translate(${spasmJitter}, ${larynxY})`}>
          {/* Larynx outer housing */}
          <rect
            x={396}
            y={640}
            width={264}
            height={112}
            rx={22}
            fill="rgba(30, 41, 59, 0.85)"
            stroke={spasm > 0.3 ? C.crimson : C.cartilageMid}
            strokeWidth={4}
          />
          {/* Vocal Cords (Left & Right blades) */}
          <path
            d={`M 412 676 L ${528 - cordGap} 696 L 412 716 Z`}
            fill={spasm > 0.3 ? C.crimson : C.white}
            stroke={spasm > 0.3 ? "#fecdd3" : C.cartilageMid}
            strokeWidth={3}
          />
          <path
            d={`M 644 676 L ${528 + cordGap} 696 L 644 716 Z`}
            fill={spasm > 0.3 ? C.crimson : C.white}
            stroke={spasm > 0.3 ? "#fecdd3" : C.cartilageMid}
            strokeWidth={3}
          />

          {/* Spasm Shockwave + Clamp Lightning */}
          {spasm > 0.15 && (
            <g>
              <circle cx={528} cy={696} r={55 + (t * 95) % 90} fill="none" stroke={C.crimson} strokeWidth={5} opacity={0.75 * spasm} />
              <circle cx={528} cy={696} r={110} fill="url(#e115RedGlow)" opacity={0.5 * spasm} />
              <path
                d="M 455 660 L 490 682 L 474 696 L 512 718"
                fill="none"
                stroke="#fde047"
                strokeWidth={4}
                strokeLinecap="round"
                opacity={spasm}
              />
              <path
                d="M 600 660 L 566 682 L 582 696 L 544 718"
                fill="none"
                stroke="#fde047"
                strokeWidth={4}
                strokeLinecap="round"
                opacity={spasm}
              />
            </g>
          )}
        </g>

        {/* Epiglottis Cartilage Trapdoor (hinged at x=416, y=542) */}
        <g transform={`translate(416, ${542 + larynxY * 0.4}) rotate(${flapAngle})`}>
          <path
            d="M 0 -14 C 75 -20, 175 -16, 224 0 C 232 10, 224 22, 206 24 C 135 28, 55 24, 0 14 Z"
            fill="url(#e115Cartilage)"
            stroke={trapdoorClose > 0.7 ? C.emerald : C.white}
            strokeWidth={4}
          />
          {/* Hinge pin */}
          <circle cx={0} cy={0} r={13} fill={noMotorHint > 0.2 ? C.amber : "#475569"} stroke={C.white} strokeWidth={3} />
          {noMotorHint > 0.2 && (
            <g opacity={noMotorHint}>
              <circle cx={0} cy={0} r={26 + Math.sin(t * 9) * 5} fill="none" stroke={C.amber} strokeWidth={3.5} strokeDasharray="6 6" />
              <line x1={-12} y1={-12} x2={12} y2={12} stroke={C.crimson} strokeWidth={4} />
              <line x1={12} y1={-12} x2={-12} y2={12} stroke={C.crimson} strokeWidth={4} />
            </g>
          )}
        </g>

        {/* Pharynx / Mouth Entry Roof */}
        <path
          d="M 210 278 L 545 278 C 655 278, 765 320, 825 400 L 685 400 C 625 360, 560 345, 455 345 L 210 345 Z"
          fill="url(#e115Tissue)"
        />

        {/* Tongue Piston (top-left, drives down & back like a piston) */}
        <g transform={`translate(${tongueDx}, ${tongueDy})`}>
          <path
            d="M 210 375 C 315 375, 405 390, 445 450 C 465 480, 430 520, 365 525 L 210 525 Z"
            fill="url(#e115Tongue)"
            stroke="#fecdd3"
            strokeWidth={3.5}
          />
          <text x={320} y={456} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={20} fontWeight={900}>
            TONGUE PISTON
          </text>
          {tonguePiston > 0.25 && (
            <path
              d="M 355 488 L 405 516 M 392 496 L 405 516 L 383 518"
              fill="none"
              stroke={C.gold}
              strokeWidth={4.5}
              strokeLinecap="round"
              opacity={tonguePiston}
            />
          )}
        </g>

        {/* O2 Airflow Particles streaming into open lungs (or blocked at closed cords) */}
        {o2Flow > 0.05 &&
          [0, 1, 2, 3, 4, 5].map((i) => {
            const phase = ((t * 0.85 + i * 0.17) % 1);
            const maxDepth = cordsClose > 0.6 ? 0.36 : 1.0;
            const u = phase * maxDepth;
            const px = 490 + ((i % 3) - 1) * 34 + Math.sin(t * 4 + i) * 8;
            const py = lerp(520, 960, u);
            return (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={7}
                fill={spasm > 0.3 ? C.crimson : C.ice}
                opacity={o2Flow * (1 - phase * 0.45)}
              />
            );
          })}

        {/* Incoming Water Sip Stream (rushes toward open lungs when flap open, or deflects to esophagus when closed) */}
        {sipProgress > 0.05 && (
          <g opacity={sipProgress}>
            {trapdoorClose < 0.55 ? (
              // Threat stream aimed straight down open windpipe!
              [0, 1, 2, 3].map((i) => {
                const u = (t * 1.15 + i * 0.25) % 1;
                const sx = lerp(240, 528, u);
                const sy = lerp(355, 620, u * u);
                return (
                  <g key={i}>
                    <circle cx={sx} cy={sy} r={18} fill="url(#e115WaterGlow)" />
                    <circle cx={sx} cy={sy} r={9} fill={C.cyan} stroke={C.ice} strokeWidth={2} />
                  </g>
                );
              })
            ) : (
              // Safe deflected stream pouring over sealed trapdoor into esophagus
              [0, 1, 2, 3, 4].map((i) => {
                const u = (t * 1.2 + i * 0.2) % 1;
                const sx = u < 0.45 ? lerp(240, 620, u / 0.45) : lerp(620, 835, (u - 0.45) / 0.55);
                const sy = u < 0.45 ? lerp(355, 495, u / 0.45) : lerp(495, 960, (u - 0.45) / 0.55);
                return (
                  <g key={i}>
                    <circle cx={sx} cy={sy} r={16} fill="url(#e115WaterGlow)" />
                    <circle cx={sx} cy={sy} r={8} fill={C.cyan} stroke={C.ice} strokeWidth={2} />
                  </g>
                );
              })
            )}
          </g>
        )}

        {/* Misfire Rogue Droplet grazing the vocal cords! */}
        {misfire > 0.05 && (
          <g>
            {(() => {
              const dropU = clamp01(misfire * 1.15);
              const dx = lerp(495, 528, dropU);
              const dy = lerp(520, 688 + larynxY, dropU);
              return (
                <g>
                  <circle cx={dx} cy={dy} r={28} fill="url(#e115WaterGlow)" />
                  <path
                    d={`M ${dx} ${dy - 15} C ${dx + 12} ${dy}, ${dx + 10} ${dy + 14}, ${dx} ${dy + 14} C ${dx - 10} ${dy + 14}, ${dx - 12} ${dy}, ${dx} ${dy - 15} Z`}
                    fill={C.cyan}
                    stroke={C.white}
                    strokeWidth={2.5}
                  />
                </g>
              );
            })()}
          </g>
        )}

        {/* Crisp anatomical callouts (1-3 words max) */}
        <g fontFamily={FONT} fontSize={18} fontWeight={800}>
          <rect x={440} y={505 + larynxY * 0.4} width={174} height={32} rx={16} fill="rgba(7,10,20,0.85)" stroke={C.cartilageMid} strokeWidth={1.5} />
          <text x={527} y={527 + larynxY * 0.4} textAnchor="middle" fill={C.white}>
            TRAPDOOR FLAP
          </text>

          <rect x={432} y={760 + larynxY} width={192} height={32} rx={16} fill="rgba(7,10,20,0.85)" stroke={spasm > 0.3 ? C.crimson : C.cyan} strokeWidth={1.5} />
          <text x={528} y={782 + larynxY} textAnchor="middle" fill={spasm > 0.3 ? "#fda4af" : C.ice}>
            {spasm > 0.3 ? "CORDS CLAMPED" : "VOCAL CORDS"}
          </text>
        </g>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE115: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => {
        // Synced word triggers
        const tSlams = at(line, "slams", 1.4);
        const tSeal = at(line, "sealing", 3.1);
        const tYank = at(line, "yank", 0.55);
        const tFires = at(line, "fires", 3.4);
        const tMisfire = at(line, "misfire", 1.5);
        const tDroplet = at(line, "droplet", 2.7);
        const tSpasm = at(line, "spasm", 4.7);
        const tRisk = at(line, "every", 3.3);

        // Continuous physical evolution across all 7 lines + Frame-0 loop at end of Line 6
        let trapdoorClose = 0;
        let larynxLift = 0;
        let tonguePiston = 0;
        let cordsClose = 0;
        let spasm = 0;
        let misfire = 0;
        let noMotorHint = 0;
        let o2Flow = 1;
        let sipProgress = 1;
        let airwayPct = 100;

        if (lineIndex === 0) {
          // Hook (0-2s): active sip rushing toward wide-open windpipe & lungs
          trapdoorClose = 0;
          o2Flow = 1;
          sipProgress = 1;
          airwayPct = 100;
        } else if (lineIndex === 1) {
          // Trapdoor slams over windpipe, sealing vocal cords
          const slamP = ramp(sceneTime, tSlams, 0.35);
          const sealP = ramp(sceneTime, tSeal, 0.35);
          trapdoorClose = slamP;
          cordsClose = sealP * 0.85;
          o2Flow = 1 - slamP * 0.65;
          airwayPct = lerp(100, 15, slamP);
        } else if (lineIndex === 2) {
          // Passive flap: no hinge motor on its own
          trapdoorClose = 0.25;
          noMotorHint = 0.5 + 0.5 * Math.sin(sceneTime * 5);
          airwayPct = 85;
        } else if (lineIndex === 3) {
          // Muscles yank voice box upward + tongue fires down like a piston
          const yankP = ramp(sceneTime, tYank, 0.55);
          const pistonP = ramp(sceneTime, tFires, 0.45);
          larynxLift = yankP;
          tonguePiston = pistonP;
          trapdoorClose = lerp(0.15, 1.0, pistonP);
          cordsClose = pistonP * 0.7;
          airwayPct = lerp(90, 10, pistonP);
        } else if (lineIndex === 4) {
          // 50ms misfire -> one droplet grazes cords -> spasm clamps airway shut!
          const misP = ramp(sceneTime, tMisfire, 0.4);
          const dropP = ramp(sceneTime, tDroplet, 0.85);
          const spasmP = ramp(sceneTime, tSpasm, 0.32);
          larynxLift = 0.55;
          trapdoorClose = 0.35; // lagged open!
          misfire = misP * 0.3 + dropP * 0.7;
          spasm = spasmP;
          cordsClose = spasmP;
          o2Flow = 1 - spasmP * 0.7;
          airwayPct = lerp(80, 0, spasmP);
        } else if (lineIndex === 5) {
          // Throat temporarily suffocates you on one sip to save lungs
          larynxLift = 0.65;
          trapdoorClose = 0.3;
          misfire = 1;
          spasm = 0.85 + 0.15 * Math.sin(sceneTime * 8);
          cordsClose = 1;
          o2Flow = 0.2;
          sipProgress = 0.35;
          airwayPct = 0;
        } else {
          // Line 6: Release back to Frame 1 state for seamless loop!
          const loopReset = ramp(sceneTime, tRisk, 1.2);
          larynxLift = lerp(0.65, 0, loopReset);
          trapdoorClose = lerp(0.35, 0, loopReset);
          spasm = lerp(0.9, 0, loopReset);
          cordsClose = lerp(1, 0, loopReset);
          misfire = lerp(0.9, 0, loopReset);
          o2Flow = lerp(0.2, 1, loopReset);
          sipProgress = lerp(0.3, 1, loopReset);
          airwayPct = lerp(0, 100, loopReset);
        }

        const topHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "SIP VS OPEN AIRWAY", color: C.cyan };
            case 1:
              return { label: "TRAPDOOR SEAL ENGAGED", color: C.emerald };
            case 2:
              return { label: "NO HINGE MOTOR", color: C.amber };
            case 3:
              return { label: "LARYNX UP + TONGUE DOWN", color: C.gold };
            case 4:
              return { label: "50 ms TIMING MISFIRE", color: C.crimson };
            case 5:
              return { label: "EMERGENCY LUNG LOCK", color: C.crimson };
            default:
              return { label: "FAIL-SAFE OR FLAW?", color: C.cyan };
          }
        })();

        const bottomHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "WINDPIPE 100% OPEN", color: C.cyan };
            case 1:
              return { label: "AIRWAY SEALED · SAFE ROUTE", color: C.emerald };
            case 2:
              return { label: "PASSIVE FLAP · NEEDS LIFT", color: C.amber };
            case 3:
              return { label: "2-PART PISTON MECHANISM", color: C.gold };
            case 4:
              return { label: "LARYNGOSPASM · AIRWAY 0%", color: C.crimson };
            case 5:
              return { label: "AIRWAY LOCKED · 0% O2", color: C.crimson };
            default:
              return { label: "EVERY SIP = 50 ms GAMBLE", color: C.cyan };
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
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e115Bg)" />

            <ScaleAndFlowColumn
              t={sceneTime + lineIndex * 4}
              airwayPct={airwayPct}
              spasm={spasm}
              misfire={misfire}
            />

            <AirwayCutaway
              t={sceneTime + lineIndex * 4}
              trapdoorClose={trapdoorClose}
              larynxLift={larynxLift}
              tonguePiston={tonguePiston}
              cordsClose={cordsClose}
              spasm={spasm}
              misfire={misfire}
              noMotorHint={noMotorHint}
              o2Flow={o2Flow}
              sipProgress={sipProgress}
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
  id: "e115",
  component: EpisodeE115,
  flags: {},
};

export default def;
