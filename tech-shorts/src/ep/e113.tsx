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
  amber: "#f59e0b",
  gold: "#fbbf24",
  crimson: "#f43f5e",
  blood: "#dc2626",
  deox: "#6366f1",
  emerald: "#34d399",
  slate: "#94a3b8",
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
    <linearGradient id="e113SpaceBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#02040c" />
      <stop offset="48%" stopColor="#070d1f" />
      <stop offset="82%" stopColor="#0c1a3a" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <radialGradient id="e113EarthGlow" cx="0.5" cy="1.05" r="0.72">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.55} />
      <stop offset="45%" stopColor="#0284c7" stopOpacity={0.2} />
      <stop offset="100%" stopColor="#020617" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e113Metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="45%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e113Skin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fdba74" />
      <stop offset="55%" stopColor="#ea580c" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#7c2d12" />
    </linearGradient>
    <linearGradient id="e113Tongue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fda4af" />
      <stop offset="55%" stopColor="#e11d48" />
      <stop offset="100%" stopColor="#881337" />
    </linearGradient>
    <linearGradient id="e113Artery" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#991b1b" />
      <stop offset="50%" stopColor="#ef4444" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </linearGradient>
    <linearGradient id="e113Deox" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#4338ca" />
      <stop offset="55%" stopColor="#312e81" />
      <stop offset="100%" stopColor="#1e1b4b" />
    </linearGradient>
    <linearGradient id="e113Lung" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fb7185" stopOpacity={0.75} />
      <stop offset="100%" stopColor="#881337" stopOpacity={0.9} />
    </linearGradient>
    <radialGradient id="e113CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#22d3ee" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e113RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.9} />
      <stop offset="42%" stopColor="#f43f5e" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e113AmberGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.42} />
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
/* Left Scale & Pressure Gauge Column (1-Second Mute Test Scale Cue)  */
/* ------------------------------------------------------------------ */

const PressureGaugeColumn: React.FC<{
  t: number;
  pressureMmHg: number;
  tempC: number;
  o2Pct: number;
}> = ({ t, pressureMmHg, tempC, o2Pct }) => {
  const barH = clamp01(pressureMmHg / 140) * 260;
  const pulse = 0.8 + 0.2 * Math.sin(t * 7);
  return (
    <g transform="translate(96, 360)">
      {/* Tactile Instrument Housing */}
      <rect x={-46} y={0} width={92} height={580} rx={22} fill="rgba(15, 23, 42, 0.9)" stroke="#334155" strokeWidth={2.5} />
      {/* Top 0 kPa Vacuum Indicator */}
      <circle cx={0} cy={42} r={22} fill="rgba(34, 211, 238, 0.14)" stroke={C.cyan} strokeWidth={2.5} />
      <text x={0} y={48} textAnchor="middle" fill={C.cyan} fontSize={16} fontWeight={900} fontFamily={FONT}>
        0 kPa
      </text>
      <text x={0} y={84} textAnchor="middle" fill={C.slate} fontSize={13} fontWeight={700} fontFamily={FONT}>
        VACUUM
      </text>

      {/* Arterial Pressure Bar */}
      <rect x={-14} y={108} width={28} height={260} rx={14} fill="#020617" stroke="#475569" strokeWidth={2} />
      <rect
        x={-10}
        y={108 + (260 - barH)}
        width={20}
        height={barH}
        rx={10}
        fill={pressureMmHg >= 100 ? C.crimson : C.deox}
        opacity={pulse}
      />
      <text x={0} y={396} textAnchor="middle" fill={C.white} fontSize={18} fontWeight={900} fontFamily={FONT}>
        {Math.round(pressureMmHg)}
      </text>
      <text x={0} y={416} textAnchor="middle" fill={C.slate} fontSize={13} fontWeight={700} fontFamily={FONT}>
        mmHg
      </text>

      {/* Body Temp & O2 */}
      <line x1={-28} y1={436} x2={28} y2={436} stroke="#334155" strokeWidth={2} />
      <text x={0} y={468} textAnchor="middle" fill={C.amber} fontSize={20} fontWeight={900} fontFamily={FONT}>
        {tempC}°C
      </text>
      <text x={0} y={490} textAnchor="middle" fill={C.slate} fontSize={12} fontWeight={700} fontFamily={FONT}>
        BOIL PT
      </text>

      <text x={0} y={534} textAnchor="middle" fill={o2Pct < 45 ? C.crimson : C.emerald} fontSize={20} fontWeight={900} fontFamily={FONT}>
        {Math.round(o2Pct)}%
      </text>
      <text x={0} y={556} textAnchor="middle" fill={C.slate} fontSize={12} fontWeight={700} fontFamily={FONT}>
        BLOOD O₂
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Boiling Vapor Bubbles + Escaping Steam Particles                   */
/* ------------------------------------------------------------------ */

const VaporStream: React.FC<{
  x: number;
  y: number;
  t: number;
  intensity: number;
  count?: number;
  spreadX?: number;
}> = ({ x, y, t, intensity, count = 12, spreadX = 90 }) => {
  if (intensity <= 0.02) return null;
  return (
    <g opacity={intensity}>
      <circle cx={x + 30} cy={y - 30} r={85} fill="url(#e113CyanGlow)" opacity={0.45} />
      {Array.from({ length: count }).map((_, i) => {
        const phase = (t * (1.2 + (i % 4) * 0.28) + i * 0.19) % 1;
        const bx = x + Math.sin(i * 2.1 + t * 4) * 18 + phase * spreadX;
        const by = y - phase * 190 + Math.cos(i * 1.7) * 12;
        const r = 5 + phase * 16;
        return (
          <g key={i} opacity={(1 - phase) * 0.9}>
            <circle cx={bx} cy={by} r={r} fill="rgba(224, 242, 254, 0.24)" stroke={C.cyan} strokeWidth={2} />
            <circle cx={bx - r * 0.3} cy={by - r * 0.3} r={Math.max(1.5, r * 0.25)} fill={C.white} />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Continuous 3D Cutaway: Astronaut Head + Artery + Lung Rig     */
/* ------------------------------------------------------------------ */

const SpaceAnatomyCutaway: React.FC<{
  t: number;
  boilLevel: number;
  squeezeLevel: number;
  arteryFocus: number;
  lungReverse: number;
  brainBlackout: number;
  countdownSec: number;
  loopPose: number;
}> = ({
  t,
  boilLevel,
  squeezeLevel,
  arteryFocus,
  lungReverse,
  brainBlackout,
  countdownSec,
  loopPose,
}) => {
  // Subtle organic float in zero-G
  const bobY = Math.sin(t * 2.1) * 7;
  // Smooth camera zoom/pan within the single continuous rig
  const rigScale = lerp(1.0, 1.12, arteryFocus) * lerp(1.0, 0.96, lungReverse) * lerp(1.0, 1.0, loopPose);
  const rigOffsetY = lerp(0, -145, lungReverse) + lerp(0, 40, brainBlackout) * (1 - loopPose);

  // Blood oxygenation color transition
  const bloodColor = brainBlackout > 0.35 ? C.deox : C.blood;
  const arteryStroke = brainBlackout > 0.35 ? "#818cf8" : "#f87171";

  return (
    <g transform={`translate(560, ${660 + bobY + rigOffsetY}) scale(${rigScale}) translate(-540, -660)`}>
      {/* Helmet Collar & Space Suit Shoulders (Prestige Hardware Cue) */}
      <g>
        <path
          d="M 270 950 Q 540 1015 810 950 L 845 1045 Q 540 1110 235 1045 Z"
          fill="url(#e113Metal)"
          stroke="#94a3b8"
          strokeWidth={3}
        />
        <ellipse cx={540} cy={955} rx={255} ry={46} fill="#0f172a" stroke="#cbd5e1" strokeWidth={4} />
        <ellipse cx={540} cy={955} rx={228} ry={34} fill="none" stroke={C.cyan} strokeWidth={2} opacity={0.55} />
      </g>

      {/* Outer Cutaway Astronaut Helmet Shell (Breached / Visor Open to Vacuum) */}
      <path
        d="M 300 720 C 265 480 355 280 545 275 C 685 270 765 340 795 435 L 725 460 C 695 385 630 338 545 340 C 405 344 338 495 362 710 Z"
        fill="url(#e113Metal)"
        stroke="#cbd5e1"
        strokeWidth={3}
      />
      {/* Open Visor Rim Highlight */}
      <path
        d="M 795 435 C 835 510 830 620 790 695"
        fill="none"
        stroke={C.cyan}
        strokeWidth={5}
        strokeDasharray="10 8"
        opacity={0.75}
      />

      {/* Human Head & Neck Silhouette (Skin Envelope) */}
      <path
        d="M 385 950 L 395 755 C 350 675 348 500 415 405 C 475 322 615 320 685 395 C 745 458 740 535 765 568 C 782 590 760 612 742 618 L 748 648 C 750 672 720 685 712 708 C 708 725 732 748 708 776 C 680 808 615 802 595 835 L 598 950 Z"
        fill="url(#e113Skin)"
        stroke="#fb923c"
        strokeWidth={3.5}
      />

      {/* Elastic Skin & Artery Compression Bands (Line 2+) */}
      {squeezeLevel > 0.02 && (
        <g opacity={squeezeLevel}>
          {[795, 845, 895].map((bandY, idx) => {
            const squeezeIn = Math.sin(t * 6 + idx) * 5 * squeezeLevel;
            return (
              <g key={bandY}>
                <path
                  d={`M ${390 + squeezeIn} ${bandY} Q 495 ${bandY + 18} ${602 - squeezeIn} ${bandY}`}
                  fill="none"
                  stroke={C.gold}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                {/* Inward Force Arrows */}
                <path
                  d={`M ${345 + squeezeIn} ${bandY} L ${380 + squeezeIn} ${bandY} M ${370 + squeezeIn} ${bandY - 8} L ${382 + squeezeIn} ${bandY} L ${370 + squeezeIn} ${bandY + 8}`}
                  fill="none"
                  stroke={C.amber}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${648 - squeezeIn} ${bandY} L ${612 - squeezeIn} ${bandY} M ${622 - squeezeIn} ${bandY - 8} L ${610 - squeezeIn} ${bandY} L ${622 - squeezeIn} ${bandY + 8}`}
                  fill="none"
                  stroke={C.amber}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>
      )}

      {/* Brain Cutaway Chamber (Lines 0..6, highlighted on Line 5) */}
      <g>
        <ellipse
          cx={530}
          cy={465}
          rx={132}
          ry={98}
          fill={brainBlackout > 0.4 ? "#1e1b4b" : "#3b0764"}
          stroke={brainBlackout > 0.4 ? C.deox : "#f472b6"}
          strokeWidth={3}
          opacity={0.92}
        />
        {/* Brain Sulci Folds */}
        <path
          d="M 435 455 Q 485 415 535 445 T 625 455 M 450 500 Q 510 470 570 500 T 625 490"
          fill="none"
          stroke={brainBlackout > 0.4 ? "#6366f1" : "#f9a8d4"}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={brainBlackout > 0.5 ? 0.35 : 0.85}
        />
        {/* 15s Blackout Ring when Brain Loses O2 */}
        {brainBlackout > 0.1 && (
          <g opacity={brainBlackout}>
            <circle cx={530} cy={465} r={62} fill="rgba(2, 6, 23, 0.82)" stroke={C.deox} strokeWidth={4} />
            <circle
              cx={530}
              cy={465}
              r={52}
              fill="none"
              stroke={C.crimson}
              strokeWidth={7}
              strokeDasharray={`${(countdownSec / 15) * 326} 326`}
              transform="rotate(-90 530 465)"
            />
            <text x={530} y={475} textAnchor="middle" fill={C.white} fontSize={32} fontWeight={900} fontFamily={FONT}>
              {Math.max(0, Math.ceil(countdownSec))}s
            </text>
          </g>
        )}
      </g>

      {/* Eye Socket + Boiling Tears (Line 1+) */}
      <g transform="translate(685, 515)">
        <ellipse cx={0} cy={0} rx={26} ry={16} fill="#f8fafc" stroke="#334155" strokeWidth={2.5} />
        <circle cx={8} cy={0} r={9} fill="#0284c7" />
        <circle cx={10} cy={0} r={4} fill="#020617" />
        {/* Eye Tear Film Boiling */}
        <VaporStream x={18} y={-2} t={t + 0.4} intensity={boilLevel * 0.85} count={6} spreadX={55} />
      </g>

      {/* Open Mouth & Wet Tongue Cutaway (Hook & Boiling Spit) */}
      <g>
        <path
          d="M 655 628 Q 715 622 745 642 L 732 688 Q 685 702 642 682 Z"
          fill="#1f0812"
          stroke="#9f1239"
          strokeWidth={2.5}
        />
        {/* Wet Pink Tongue */}
        <path
          d="M 648 672 Q 695 645 738 662 Q 722 692 652 688 Z"
          fill="url(#e113Tongue)"
          stroke="#fda4af"
          strokeWidth={2}
        />
        {/* Boiling Saliva Bubbles & Steam on Tongue */}
        <VaporStream x={708} y={655} t={t} intensity={boilLevel} count={14} spreadX={95} />
      </g>

      {/* Carotid Artery Cutaway (Neck to Brain) */}
      <g>
        <path
          d="M 485 955 C 482 840 495 730 515 565"
          fill="none"
          stroke="url(#e113Artery)"
          strokeWidth={lerp(24, 34, arteryFocus)}
          strokeLinecap="round"
        />
        <path
          d="M 485 955 C 482 840 495 730 515 565"
          fill="none"
          stroke={arteryStroke}
          strokeWidth={lerp(12, 18, arteryFocus)}
          strokeLinecap="round"
          opacity={0.75}
        />
        {/* Flowing Liquid Red Blood Cells (NO bubbles!) */}
        {Array.from({ length: 7 }).map((_, i) => {
          const u = (t * 0.65 + i / 7) % 1;
          const cx = lerp(485, 515, u) + Math.sin(u * 4) * 3;
          const cy = lerp(945, 575, u);
          return (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx={7}
              ry={4.5}
              fill={bloodColor}
              stroke="#fecaca"
              strokeWidth={1.5}
            />
          );
        })}
        {/* Blocked / Crushed Bubble Callout on Line 3 */}
        {arteryFocus > 0.1 && (
          <g transform="translate(495, 760)" opacity={arteryFocus}>
            <circle cx={0} cy={0} r={34} fill="url(#e113RedGlow)" />
            <circle cx={0} cy={0} r={14} fill="none" stroke={C.cyan} strokeWidth={2.5} strokeDasharray="4 4" />
            <path d="M -18 -18 L 18 18 M 18 -18 L -18 18" stroke={C.gold} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* Cutaway Trachea & Lungs Chamber (Revealed on Line 4: Reverse O2 Strip) */}
      {lungReverse > 0.02 && (
        <g opacity={lungReverse} transform="translate(0, 125)">
          {/* Trachea Tube */}
          <rect x={542} y={760} width={32} height={155} rx={10} fill="#0f172a" stroke="#64748b" strokeWidth={3} />
          {/* Left & Right Lung Lobes */}
          <path
            d="M 540 895 C 455 885 405 945 415 1035 C 425 1085 505 1095 540 1060 Z"
            fill="url(#e113Lung)"
            stroke="#fda4af"
            strokeWidth={3}
          />
          <path
            d="M 576 895 C 660 885 710 945 700 1035 C 690 1085 610 1095 576 1060 Z"
            fill="url(#e113Lung)"
            stroke="#fda4af"
            strokeWidth={3}
          />
          {/* Reverse Oxygen Particles Stripped from Blood Up the Trachea */}
          {Array.from({ length: 12 }).map((_, i) => {
            const p = (t * 0.95 + i * 0.14) % 1;
            const startX = i % 2 === 0 ? 470 : 645;
            const px = lerp(startX, 558, clamp01(p * 1.4));
            const py = lerp(1025, 735, p);
            return (
              <g key={i} opacity={1 - p * 0.6}>
                <circle cx={px} cy={py} r={8} fill={C.cyan} />
                <text x={px} y={py + 4} textAnchor="middle" fill="#020617" fontSize={10} fontWeight={900} fontFamily={FONT}>
                  O₂
                </text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE113: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => {
        // Continuous physical state driven by lineIndex + word timings
        const tBoil = at(line, lineIndex === 0 ? "boils" : "flashes", 0.25);
        const tSqueeze = at(line, "squeeze", 0.4);
        const tBlocks = at(line, "blocks", 0.5);
        const tReverse = at(line, "reverse", 0.35);
        const tBrain = at(line, "brain", 0.4);

        const boilLevel =
          lineIndex === 0
            ? lerp(0.55, 1.0, ramp(sceneTime, tBoil, 0.5))
            : lineIndex === 1
            ? lerp(0.85, 1.0, ramp(sceneTime, tBoil, 0.4))
            : lineIndex === 6
            ? 0.6
            : 0.35;

        const squeezeLevel =
          lineIndex === 2
            ? ramp(sceneTime, tSqueeze * 0.5, 0.5)
            : lineIndex === 3 || lineIndex === 6
            ? 0.9
            : 0.2;

        const arteryFocus =
          lineIndex === 3 ? ramp(sceneTime, tBlocks * 0.3, 0.5) : 0;

        const lungReverse =
          lineIndex === 4
            ? ramp(sceneTime, tReverse * 0.4, 0.5)
            : lineIndex === 6
            ? 0.35
            : 0;

        const brainBlackout =
          lineIndex === 5 ? ramp(sceneTime, tBrain * 0.3, 0.6) : 0;

        const countdownSec =
          lineIndex === 5 ? lerp(15, 0, clamp01(sceneTime / 4.8)) : 15;

        const loopPose = lineIndex === 6 ? ramp(sceneTime, 0.1, 0.7) : 0;

        const pressureMmHg = lineIndex === 5 ? lerp(120, 85, brainBlackout) : 120;
        const o2Pct =
          lineIndex === 4
            ? lerp(98, 32, lungReverse)
            : lineIndex === 5
            ? lerp(32, 8, brainBlackout)
            : 98;

        const topHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "VACUUM BOIL: 37°C SALIVA", color: C.cyan };
            case 1:
              return { label: "0 kPa · INSTANT FLASH STEAM", color: C.cyan };
            case 2:
              return { label: "ELASTIC SKIN & ARTERY CLAMP", color: C.amber };
            case 3:
              return { label: "120 mmHg BLOCKS BUBBLES", color: C.emerald };
            case 4:
              return { label: "LUNGS STRIP O₂ BACKWARD", color: C.crimson };
            case 5:
              return { label: "15s TO BLACKOUT", color: C.deox };
            default:
              return { label: "SKIN SEAL: HOLD OR EXHALE?", color: C.gold };
          }
        })();

        const bottomHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "BLOOD: 120 mmHg LIQUID", color: C.crimson };
            case 1:
              return { label: "TONGUE + TEARS VAPORIZE", color: C.sky };
            case 2:
              return { label: "INWARD TENSION: ACTIVE", color: C.gold };
            case 3:
              return { label: "ZERO BLOOD BOILING", color: C.emerald };
            case 4:
              return { label: "REVERSED GAS EXCHANGE", color: C.cyan };
            case 5:
              return { label: "HYPOXIA: BRAIN SHUTDOWN", color: C.crimson };
            default:
              return { label: "PRESSURE SEALED AT 120 mmHg", color: C.cyan };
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
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e113SpaceBg)" />
            <rect x={0} y={960} width={1080} height={960} fill="url(#e113EarthGlow)" />

            {/* Subtle Orbital Starfield */}
            <g opacity={0.45}>
              {[
                [140, 230, 2.5],
                [890, 290, 3],
                [960, 520, 2],
                [210, 880, 2.5],
                [920, 810, 3],
                [760, 190, 2],
              ].map(([sx, sy, sr], idx) => (
                <circle key={idx} cx={sx} cy={sy} r={sr} fill={C.white} />
              ))}
            </g>

            {/* Left Scale & Pressure Instrument Column */}
            <PressureGaugeColumn
              t={sceneTime + lineIndex * 5}
              pressureMmHg={pressureMmHg}
              tempC={37}
              o2Pct={o2Pct}
            />

            {/* Continuous 3D Cutaway Rig (Safe Art Zone y=240..1080) */}
            <SpaceAnatomyCutaway
              t={sceneTime + lineIndex * 4.5}
              boilLevel={boilLevel}
              squeezeLevel={squeezeLevel}
              arteryFocus={arteryFocus}
              lungReverse={lungReverse}
              brainBlackout={brainBlackout}
              countdownSec={countdownSec}
              loopPose={loopPose}
            />

            {/* Top & Bottom Safe-Zone HUD Pills (y=205 & y=1125) */}
            <HudPill x={540} y={205} label={topHud.label} color={topHud.color} scale={hudScale} />
            <HudPill x={540} y={1125} label={bottomHud.label} color={bottomHud.color} />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e113",
  component: EpisodeE113,
  flags: {},
};

export default def;
