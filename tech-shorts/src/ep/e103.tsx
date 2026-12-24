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
  crimson: "#e11d48",
  scarlet: "#ef4444",
  myoDark: "#4c0519",
  myoDead: "#1e293b",
  violet: "#c084fc",
  magenta: "#f472b6",
  amber: "#f59e0b",
  gold: "#fde047",
  emerald: "#34d399",
  slate: "#64748b",
  white: "#f8fafc",
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
const ramp = (t: number, start: number, dur = 0.35) => clamp01((t - start) / Math.max(0.05, dur));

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
    <linearGradient id="e103Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="40%" stopColor="#081226" />
      <stop offset="80%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e103Steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="30%" stopColor="#64748b" />
      <stop offset="52%" stopColor="#f1f5f9" />
      <stop offset="76%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e103Handle" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e103Heart" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#be123c" />
      <stop offset="50%" stopColor="#881337" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <linearGradient id="e103HeartDead" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="55%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <radialGradient id="e103CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="42%" stopColor="#22d3ee" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e103GoldGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e103StormGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#f472b6" stopOpacity={0.8} />
      <stop offset="50%" stopColor="#c084fc" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#c084fc" stopOpacity={0} />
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
  const w = Math.max(280, label.length * 15.2 + 64);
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
        fontWeight={900}
        fontFamily={FONT}
        letterSpacing={1.3}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Defibrillator Monitor & Capacitor Unit (Right Scale / Telemetry)   */
/* ------------------------------------------------------------------ */

const DefibUnit: React.FC<{
  t: number;
  opacity: number;
  mode: "charge" | "flatline" | "vfib" | "blast" | "blackout" | "sinus";
  voltsText: string;
}> = ({ t, opacity, mode, voltsText }) => {
  if (opacity <= 0.02) return null;

  // Build ECG waveform path inside 220px wide screen
  const pts: string[] = [];
  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = -105 + u * 210;
    const phase = (u * 3 - t * 1.4) % 1;
    const p = phase < 0 ? phase + 1 : phase;
    let dy = 0;
    if (mode === "flatline" || mode === "blackout") {
      dy = Math.sin(u * 18 + t * 4) * 1.2;
    } else if (mode === "vfib" || mode === "charge") {
      dy =
        Math.sin(u * 26 + t * 18) * 16 +
        Math.cos(u * 41 - t * 23) * 11 +
        Math.sin(u * 13 + t * 9) * 8;
    } else if (mode === "blast") {
      dy = Math.abs(u - 0.5) < 0.08 ? -42 : Math.sin(u * 20) * 3;
    } else {
      // Clean sinus QRS complex
      if (p > 0.15 && p < 0.25) dy = -8 * Math.sin(((p - 0.15) / 0.1) * Math.PI);
      else if (p >= 0.34 && p < 0.38) dy = 10;
      else if (p >= 0.38 && p < 0.44) dy = -42 * Math.sin(((p - 0.38) / 0.06) * Math.PI);
      else if (p >= 0.44 && p < 0.49) dy = 14 * Math.sin(((p - 0.44) / 0.05) * Math.PI);
      else if (p >= 0.6 && p < 0.74) dy = -12 * Math.sin(((p - 0.6) / 0.14) * Math.PI);
    }
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${(dy - 8).toFixed(1)}`);
  }

  const traceColor =
    mode === "sinus"
      ? C.emerald
      : mode === "flatline" || mode === "blackout"
      ? C.slate
      : mode === "vfib"
      ? C.magenta
      : C.cyan;

  return (
    <g transform="translate(865, 430)" opacity={opacity}>
      {/* Chassis */}
      <rect x={-145} y={-145} width={290} height={290} rx={26} fill="#0f172a" stroke="url(#e103Steel)" strokeWidth={6} />
      <rect x={-125} y={-110} width={250} height={148} rx={14} fill="#020617" stroke={traceColor} strokeWidth={2.5} />

      {/* ECG Grid */}
      <line x1={-120} y1={-36} x2={120} y2={-36} stroke={traceColor} strokeOpacity={0.18} strokeWidth={1} />
      <line x1={0} y1={-105} x2={0} y2={33} stroke={traceColor} strokeOpacity={0.18} strokeWidth={1} />

      {/* ECG Trace */}
      <g transform="translate(0, -32)">
        <path d={pts.join(" ")} fill="none" stroke={traceColor} strokeOpacity={0.28} strokeWidth={9} strokeLinecap="round" />
        <path d={pts.join(" ")} fill="none" stroke={traceColor} strokeWidth={3.5} strokeLinecap="round" />
      </g>

      {/* Capacitor Bar & Voltage Readout */}
      <rect x={-122} y={54} width={244} height={68} rx={12} fill="#1e293b" stroke="#334155" strokeWidth={2} />
      <text x={0} y={85} textAnchor="middle" fill={C.cyan} fontSize={26} fontWeight={900} fontFamily={FONT}>
        {voltsText}
      </text>
      <text x={0} y={110} textAnchor="middle" fill="#94a3b8" fontSize={15} fontWeight={800} fontFamily={FONT}>
        BIPHASIC CAPACITOR
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Human Torso & Ribcage Scale Reference (1-Second Mute Test)         */
/* ------------------------------------------------------------------ */

const HumanRibcageScale: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.02) return null;
  const ribYs = [-170, -115, -60, -5, 50];
  return (
    <g transform="translate(450, 680)" opacity={opacity}>
      {/* Torso Silhouette */}
      <path
        d="M -255 -300 C -295 -220 -310 60 -245 310 L 245 310 C 310 60 295 -220 255 -300 C 170 -355 -170 -355 -255 -300 Z"
        fill="rgba(15, 23, 42, 0.58)"
        stroke="rgba(148, 163, 184, 0.35)"
        strokeWidth={3}
      />
      {/* Sternum & Ribcage Cutaway */}
      <rect x={-16} y={-225} width={32} height={310} rx={14} fill="rgba(203, 213, 225, 0.16)" stroke="#94a3b8" strokeOpacity={0.35} strokeWidth={2} />
      {ribYs.map((ry, idx) => {
        const span = 185 - idx * 8;
        return (
          <g key={ry} stroke="#cbd5e1" strokeOpacity={0.28} strokeWidth={12} fill="none" strokeLinecap="round">
            <path d={`M -18 ${ry} C ${-span * 0.65} ${ry - 18} ${-span} ${ry + 12} ${-span + 24} ${ry + 44}`} />
            <path d={`M 18 ${ry} C ${span * 0.65} ${ry - 18} ${span} ${ry + 12} ${span - 24} ${ry + 44}`} />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 3D Anatomical Heart Cutaway + Conduction System                    */
/* ------------------------------------------------------------------ */

const HeartCutaway: React.FC<{
  t: number;
  isDead: boolean;
  quiverAmt: number;
  depolarizeGlow: number;
  blackoutAmt: number;
  saNodeGlow: number;
  cleanBeatAmt: number;
}> = ({ t, isDead, quiverAmt, depolarizeGlow, blackoutAmt, saNodeGlow, cleanBeatAmt }) => {
  // Motion: violent quiver in V-Fib, still in flatline/blackout, strong lub-dub in cleanBeat
  const beatCycle = (t * 1.2) % 1;
  const lubDub =
    cleanBeatAmt > 0.1
      ? Math.exp(-Math.pow((beatCycle - 0.15) / 0.06, 2)) * 0.09 +
        Math.exp(-Math.pow((beatCycle - 0.3) / 0.05, 2)) * 0.05
      : 0;
  const quiverX = quiverAmt * Math.sin(t * 58) * 6;
  const quiverY = quiverAmt * Math.cos(t * 47) * 5;
  const scale = 1 + lubDub * cleanBeatAmt - blackoutAmt * 0.03;

  // Chaotic spiral waves for V-Fib
  const wavePaths = [0, 1, 2, 3].map((i) => {
    const phase = t * 7 + i * 1.5;
    const cx = -30 + Math.sin(phase) * 55;
    const cy = 10 + Math.cos(phase * 1.3) * 55;
    return { cx, cy, r: 34 + 14 * Math.sin(phase * 2) };
  });

  // Cell depolarization lattice nodes
  const cells = [
    [-70, -40],
    [-20, -55],
    [35, -35],
    [-85, 20],
    [-30, 15],
    [25, 20],
    [70, 10],
    [-50, 75],
    [5, 80],
    [45, 70],
  ];

  const conductionWave = (t * 1.2) % 1;

  return (
    <g transform={`translate(${455 + quiverX}, ${680 + quiverY}) scale(${scale})`}>
      {/* Ambient Aura */}
      {quiverAmt > 0.1 && <circle cx={0} cy={15} r={195} fill="url(#e103StormGlow)" opacity={0.65 * quiverAmt} />}
      {depolarizeGlow > 0.05 && <circle cx={0} cy={15} r={220} fill="url(#e103CyanGlow)" opacity={0.85 * depolarizeGlow} />}

      {/* Great Vessels (Aorta & Vena Cava) */}
      <path d="M -25 -125 C -25 -195 35 -215 65 -170 L 42 -115 Z" fill="#7f1d1d" stroke="#fda4af" strokeOpacity={0.35} strokeWidth={3} />
      <path d="M -78 -110 L -78 -180 L -42 -180 L -42 -110 Z" fill="#1e3a8a" stroke="#93c5fd" strokeOpacity={0.35} strokeWidth={3} />

      {/* Heart Muscle Outer Silhouette */}
      <path
        d="M -10 -122 C -85 -140 -150 -65 -135 25 C -122 105 -45 162 28 178 C 95 162 142 95 135 10 C 128 -70 70 -125 -10 -122 Z"
        fill={isDead || blackoutAmt > 0.65 ? "url(#e103HeartDead)" : "url(#e103Heart)"}
        stroke={depolarizeGlow > 0.2 ? C.cyan : isDead ? "#475569" : "#fb7185"}
        strokeWidth={5}
      />

      {/* Inner Ventricular Chambers Cutaway */}
      <path
        d="M -75 -30 C -92 35 -55 110 -8 128 C -4 75 -12 10 -18 -35 Z"
        fill="rgba(15, 23, 42, 0.65)"
        stroke="rgba(251, 113, 133, 0.35)"
        strokeWidth={2.5}
      />
      <path
        d="M 18 -35 C 12 20 12 85 22 132 C 75 112 98 42 82 -28 Z"
        fill="rgba(15, 23, 42, 0.65)"
        stroke="rgba(251, 113, 133, 0.35)"
        strokeWidth={2.5}
      />

      {/* Chaotic V-Fib Electrical Waves */}
      {quiverAmt > 0.05 &&
        wavePaths.map((w, idx) => (
          <g key={idx} opacity={quiverAmt}>
            <circle cx={w.cx} cy={w.cy} r={w.r} fill="none" stroke={C.magenta} strokeOpacity={0.35} strokeWidth={10} strokeDasharray="24 18" />
            <circle cx={w.cx} cy={w.cy} r={w.r} fill="none" stroke={C.gold} strokeWidth={3.5} strokeDasharray="18 24" />
          </g>
        ))}

      {/* Myocardial Cell Depolarization Lattice */}
      {cells.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle
            cx={cx}
            cy={cy}
            r={depolarizeGlow > 0.2 ? 12 : 6}
            fill={depolarizeGlow > 0.2 ? C.white : blackoutAmt > 0.5 ? "#334155" : "#fda4af"}
            fillOpacity={depolarizeGlow > 0.2 ? 0.95 : blackoutAmt > 0.5 ? 0.4 : 0.45}
          />
          {depolarizeGlow > 0.15 && (
            <circle cx={cx} cy={cy} r={26} fill="url(#e103CyanGlow)" opacity={depolarizeGlow * 0.85} />
          )}
        </g>
      ))}

      {/* Natural SA Node Pacemaker (Upper Right Atrium) */}
      <g transform="translate(-72, -74)">
        {(saNodeGlow > 0.05 || cleanBeatAmt > 0.1) && (
          <circle cx={0} cy={0} r={48} fill="url(#e103GoldGlow)" opacity={Math.max(saNodeGlow, cleanBeatAmt * (0.5 + 0.5 * Math.sin(t * 7.5)))} />
        )}
        <circle
          cx={0}
          cy={0}
          r={14}
          fill={saNodeGlow > 0.1 || cleanBeatAmt > 0.1 ? C.gold : "#64748b"}
          stroke={C.white}
          strokeWidth={2.5}
        />
      </g>

      {/* Clean Conduction Pathways (SA -> AV -> Purkinje) */}
      {cleanBeatAmt > 0.05 && (
        <g opacity={cleanBeatAmt}>
          <path
            d="M -72 -74 Q -20 -45 0 -10 L 0 115 M 0 115 Q -55 95 -80 30 M 0 115 Q 58 95 78 20"
            fill="none"
            stroke={C.emerald}
            strokeOpacity={0.32}
            strokeWidth={11}
            strokeLinecap="round"
          />
          <path
            d="M -72 -74 Q -20 -45 0 -10 L 0 115 M 0 115 Q -55 95 -80 30 M 0 115 Q 58 95 78 20"
            fill="none"
            stroke={C.gold}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray="24 140"
            strokeDashoffset={-conductionWave * 164}
          />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Defibrillator Metal Paddles + 3,000V / 200J Plasma Arc              */
/* ------------------------------------------------------------------ */

const PaddlesAndArc: React.FC<{
  t: number;
  slam: number;
  arcIntensity: number;
  fizzleAmt: number;
  retractAmt: number;
}> = ({ t, slam, arcIntensity, fizzleAmt, retractAmt }) => {
  // Sternum Paddle (upper-left of chest) & Apex Paddle (lower-right of chest)
  const offset = lerp(95, 0, slam) + retractAmt * 110;
  const sternumX = 275 - offset * 0.7;
  const sternumY = 505 - offset * 0.7;
  const apexX = 635 + offset * 0.7;
  const apexY = 855 + offset * 0.7;

  // Jagged lightning arc path between paddles
  const arcPts: string[] = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const bx = lerp(sternumX + 25, apexX - 25, u);
    const by = lerp(sternumY + 25, apexY - 25, u);
    const jitter = i === 0 || i === segs ? 0 : Math.sin(t * 48 + i * 3.7) * 26 * (0.4 + 0.6 * Math.sin(u * Math.PI));
    arcPts.push(`${i === 0 ? "M" : "L"} ${(bx + jitter).toFixed(1)} ${(by - jitter * 0.6).toFixed(1)}`);
  }

  return (
    <g>
      {/* Coiled High-Voltage Cables */}
      <path
        d={`M ${sternumX - 35} ${sternumY - 55} C 110 340 160 220 340 245 C 520 270 690 250 780 315`}
        fill="none"
        stroke="#334155"
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d={`M ${apexX + 45} ${apexY + 35} C 830 880 885 730 865 575`}
        fill="none"
        stroke="#334155"
        strokeWidth={12}
        strokeLinecap="round"
      />

      {/* High-Voltage Plasma Arc across Heart */}
      {arcIntensity > 0.05 && (
        <g opacity={arcIntensity}>
          <path d={arcPts.join(" ")} fill="none" stroke={C.cyan} strokeOpacity={0.28} strokeWidth={34} strokeLinecap="round" />
          <path d={arcPts.join(" ")} fill="none" stroke={C.sky} strokeOpacity={0.55} strokeWidth={14} strokeLinecap="round" />
          <path d={arcPts.join(" ")} fill="none" stroke={C.white} strokeWidth={4.5} strokeLinecap="round" />
          {/* Fast travelling charge particles */}
          {[0, 1, 2, 3, 4].map((p) => {
            const u = (t * 3.8 + p * 0.2) % 1;
            const px = lerp(sternumX + 25, apexX - 25, u);
            const py = lerp(sternumY + 25, apexY - 25, u);
            return <circle key={p} cx={px} cy={py} r={16} fill="url(#e103CyanGlow)" />;
          })}
        </g>
      )}

      {/* Weak Fizzle Spark on Dead Muscle */}
      {fizzleAmt > 0.05 && (
        <g opacity={fizzleAmt}>
          <circle cx={sternumX + 35} cy={sternumY + 35} r={32} fill="url(#e103CyanGlow)" opacity={0.45} />
          <line
            x1={sternumX + 25}
            y1={sternumY + 25}
            x2={sternumX + 65}
            y2={sternumY + 55}
            stroke={C.cyan}
            strokeWidth={3}
            strokeDasharray="6 6"
          />
        </g>
      )}

      {/* Sternum Metal Paddle */}
      <g transform={`translate(${sternumX}, ${sternumY}) rotate(-38)`}>
        <rect x={-52} y={-24} width={104} height={48} rx={10} fill="url(#e103Steel)" stroke={C.white} strokeWidth={2.5} />
        <rect x={-40} y={-78} width={80} height={56} rx={14} fill="url(#e103Handle)" stroke={C.cyan} strokeWidth={2.5} />
        <circle cx={0} cy={-50} r={8} fill={arcIntensity > 0.2 ? C.cyan : C.amber} />
      </g>

      {/* Apex Metal Paddle */}
      <g transform={`translate(${apexX}, ${apexY}) rotate(142)`}>
        <rect x={-52} y={-24} width={104} height={48} rx={10} fill="url(#e103Steel)" stroke={C.white} strokeWidth={2.5} />
        <rect x={-40} y={-78} width={80} height={56} rx={14} fill="url(#e103Handle)" stroke={C.cyan} strokeWidth={2.5} />
        <circle cx={0} cy={-50} r={8} fill={arcIntensity > 0.2 ? C.cyan : C.amber} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE103: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, sceneDuration, globalTime, neon }) => {
        const accent = neon ? C.cyan : C.sky;

        // Word-synced triggers
        const tSlam = at(line, "slam", 1.0);
        const t3000V = at(line, "3,000V", 2.65);
        const tFlatline = at(line, "flatline", 1.7);
        const tChaotic = at(line, "chaotic", 0.6);
        const t200J = at(line, "200J", 0.15);
        const t5ms = at(line, "5 ms", 2.7);
        const tDepol = at(line, "depolarizes", 0.7);
        const tStop = at(line, "stopping", 2.5);
        const tSA = at(line, "SA", 2.75);
        const tFires = at(line, "fires", 1.7);
        const tDrop = at(line, "drop", 5.2);

        // Seamless Frame-0 Loop interpolation on final line (Line 7)
        const loopBack = lineIndex === 7 ? ramp(sceneTime, Math.max(0.5, sceneDuration - 1.4), 1.4) : 0;

        // Continuous Camera Evolution inside Safe Art Zone (y=160..1180)
        const camScale =
          lineIndex === 0
            ? 1.0
            : lineIndex === 1
            ? lerp(1.0, 1.15, ramp(sceneTime, 0.2, 0.6))
            : lineIndex === 2
            ? lerp(1.15, 1.55, ramp(sceneTime, 0.15, 0.65))
            : lineIndex === 3 || lineIndex === 4
            ? 1.55
            : lineIndex === 5
            ? lerp(1.55, 1.68, ramp(sceneTime, 0.2, 0.6))
            : lineIndex === 6
            ? lerp(1.68, 1.38, ramp(sceneTime, 0.15, 0.6))
            : lerp(1.38, 1.0, loopBack);

        const camX =
          lineIndex === 0
            ? 0
            : lineIndex === 1
            ? -70
            : lineIndex >= 2 && lineIndex <= 4
            ? 85
            : lineIndex === 5
            ? 135
            : lineIndex === 6
            ? 75
            : lerp(75, 0, loopBack);

        const camY =
          lineIndex === 0
            ? 0
            : lineIndex === 1
            ? 45
            : lineIndex >= 2 && lineIndex <= 4
            ? -20
            : lineIndex === 5
            ? 55
            : lineIndex === 6
            ? -10
            : lerp(-10, 0, loopBack);

        // Scene-driven physics states
        const paddleSlam = lineIndex === 0 ? ramp(sceneTime, tSlam - 0.3, 0.35) : 1;
        const retractAmt =
          lineIndex === 5 || lineIndex === 6 ? 1 : lineIndex === 7 ? lerp(1, 0, ramp(sceneTime, Math.min(tDrop, 3.8), 1.2)) : 0;

        const arcIntensity =
          lineIndex === 0
            ? 0.65 + 0.35 * Math.sin(globalTime * 18) * ramp(sceneTime, t3000V - 0.5, 0.3)
            : lineIndex === 3
            ? ramp(sceneTime, t200J, 0.25)
            : lineIndex === 7
            ? lerp(0, 0.75, loopBack)
            : 0;

        const fizzleAmt = lineIndex === 1 ? ramp(sceneTime, tFlatline, 0.3) * (1 - ramp(sceneTime, tFlatline + 1.4, 0.4)) : 0;
        const isDead = lineIndex === 1;
        const quiverAmt =
          lineIndex === 2
            ? ramp(sceneTime, tChaotic - 0.2, 0.4)
            : lineIndex === 3
            ? 1 - ramp(sceneTime, t200J + 0.5, 0.4)
            : lineIndex === 0
            ? 0.4
            : lineIndex === 7
            ? lerp(0.1, 0.4, loopBack)
            : 0;

        const depolarizeGlow =
          lineIndex === 4
            ? ramp(sceneTime, tDepol, 0.35) * (1 - ramp(sceneTime, tStop, 0.5))
            : lineIndex === 3
            ? ramp(sceneTime, t5ms - 0.4, 0.3) * 0.5
            : 0;

        const blackoutAmt =
          lineIndex === 4
            ? ramp(sceneTime, tStop, 0.45)
            : lineIndex === 5
            ? 1 - ramp(sceneTime, tSA, 0.4)
            : 0;

        const saNodeGlow = lineIndex === 5 ? ramp(sceneTime, tSA - 0.2, 0.4) : 0;
        const cleanBeatAmt =
          lineIndex === 6
            ? ramp(sceneTime, tFires - 0.4, 0.45)
            : lineIndex === 7
            ? lerp(1, 0.25, loopBack)
            : 0;

        const unitMode =
          lineIndex === 1
            ? "flatline"
            : lineIndex === 2
            ? "vfib"
            : lineIndex === 3
            ? "blast"
            : lineIndex === 4
            ? "blackout"
            : lineIndex >= 5 && lineIndex <= 6
            ? "sinus"
            : "charge";

        const voltsText =
          lineIndex === 0 || (lineIndex === 7 && loopBack > 0.5)
            ? "3,000V · ARMED"
            : lineIndex === 1
            ? "0 mV · FLATLINE"
            : lineIndex === 2
            ? "V-FIB · CHAOS"
            : lineIndex === 3
            ? "200J · 5 MS"
            : lineIndex === 4
            ? "0 BPM · STOP"
            : lineIndex === 5
            ? "SA NODE · RESET"
            : "72 BPM · SINUS";

        const hudConfig: Record<number, { label: string; color: string; trig: number }> = {
          0: { label: "3,000V · PADDLES LOCKED", color: accent, trig: 0 },
          1: { label: "FLATLINE · 0% RESPONSE", color: C.slate, trig: tFlatline },
          2: { label: "V-FIB · CHAOTIC WAVES", color: C.magenta, trig: tChaotic },
          3: { label: "200J ARC · 5 MS BLAST", color: C.cyan, trig: t200J },
          4: { label: "ALL CELLS DEPOLARIZED", color: C.white, trig: tDepol },
          5: { label: "SA NODE · RESETTING", color: C.gold, trig: tSA },
          6: { label: "72 BPM · CLEAN BEAT", color: C.emerald, trig: tFires },
          7: { label: loopBack > 0.6 ? "3,000V · PADDLES LOCKED" : "TOTAL BLACKOUT RESET?", color: accent, trig: 0.2 },
        };
        const hud = hudConfig[lineIndex] ?? hudConfig[0];
        const hudScale = lineIndex === 0 ? 1 : 0.92 + 0.08 * pop(fps, sceneTime, hud.trig);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />

            {/* Full-Bleed Dark Clinical Backdrop (0..1920) */}
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e103Bg)" />

            {/* Subtle Telemetry Grid */}
            <g opacity={0.09}>
              {[240, 420, 600, 780, 960, 1140].map((gy) => (
                <line key={gy} x1={40} y1={gy} x2={1040} y2={gy} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[180, 360, 540, 720, 900].map((gx) => (
                <line key={gx} x1={gx} y1={140} x2={gx} y2={1200} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Environment (Framed inside y=160..1180) */}
            <g transform={`translate(${540 + camX}, ${680 + camY}) scale(${camScale}) translate(-540, -680)`}>
              <HumanRibcageScale opacity={lineIndex <= 1 ? 1 : lineIndex === 7 ? lerp(0.35, 1, loopBack) : 0.28} />
              <DefibUnit
                t={globalTime}
                opacity={lineIndex <= 1 ? 1 : lineIndex === 7 ? lerp(0.3, 1, loopBack) : 0.2}
                mode={unitMode}
                voltsText={voltsText}
              />
              <HeartCutaway
                t={globalTime}
                isDead={isDead}
                quiverAmt={quiverAmt}
                depolarizeGlow={depolarizeGlow}
                blackoutAmt={blackoutAmt}
                saNodeGlow={saNodeGlow}
                cleanBeatAmt={cleanBeatAmt}
              />
              <PaddlesAndArc
                t={globalTime}
                slam={paddleSlam}
                arcIntensity={arcIntensity}
                fizzleAmt={fizzleAmt}
                retractAmt={retractAmt}
              />
            </g>

            {/* Top HUD Pill inside Safe Art Zone (y=208) */}
            <HudPill x={540} y={208} label={hud.label} color={hud.color} scale={hudScale} />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e103",
  component: EpisodeE103,
  flags: { neon: true },
};

export default def;
