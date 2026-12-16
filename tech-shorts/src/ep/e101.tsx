import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  ice: "#e0f2fe",
  crimson: "#f43f5e",
  rose: "#fb7185",
  amber: "#f59e0b",
  gold: "#fde047",
  emerald: "#4ade80",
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
    <linearGradient id="e101Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="38%" stopColor="#0a1628" />
      <stop offset="76%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e101Bone" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#6b5e4f" />
      <stop offset="28%" stopColor="#dfd5c5" />
      <stop offset="56%" stopColor="#faf6ee" />
      <stop offset="84%" stopColor="#b8a994" />
      <stop offset="100%" stopColor="#574b3e" />
    </linearGradient>
    <linearGradient id="e101Disc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="50%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e101Cord" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="28%" stopColor="#cbd5e1" />
      <stop offset="52%" stopColor="#f1f5f9" />
      <stop offset="78%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e101Titanium" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="32%" stopColor="#94a3b8" />
      <stop offset="55%" stopColor="#f8fafc" />
      <stop offset="82%" stopColor="#475569" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e101Platinum" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="45%" stopColor="#ffffff" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>
    <radialGradient id="e101StaticGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.85} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e101PainGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e101AmberGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.8} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.3} />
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
  const w = Math.max(240, label.length * 15 + 64);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-25}
        width={w}
        height={50}
        rx={25}
        fill="rgba(2, 6, 23, 0.9)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={8}
        textAnchor="middle"
        fill={C.white}
        fontSize={25}
        fontWeight={900}
        fontFamily={FONT}
        letterSpacing={1.4}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Human Torso + Implanted Generator Scale Cue (1-Second Mute Test)   */
/* ------------------------------------------------------------------ */

const TorsoScaleCue: React.FC<{ t: number; opacity: number }> = ({ t, opacity }) => {
  if (opacity <= 0.02) return null;
  const pulse = 0.65 + 0.35 * Math.sin(t * 14);
  return (
    <g transform="translate(132, 410)" opacity={opacity}>
      {/* Scale Badge Frame */}
      <rect
        x={-92}
        y={-145}
        width={184}
        height={290}
        rx={26}
        fill="rgba(15, 23, 42, 0.78)"
        stroke="rgba(56, 189, 248, 0.45)"
        strokeWidth={2.5}
      />
      {/* Human Torso & Head Silhouette */}
      <circle cx={0} cy={-95} r={22} fill="rgba(148, 163, 184, 0.25)" stroke="#94a3b8" strokeWidth={2} />
      <path
        d="M -38 -62 C -46 -40 -48 15 -34 68 L -28 118 L 28 118 L 34 68 C 48 15 46 -40 38 -62 Z"
        fill="rgba(148, 163, 184, 0.16)"
        stroke="#94a3b8"
        strokeWidth={2}
      />
      {/* Spine Line */}
      <line x1={0} y1={-66} x2={0} y2={88} stroke="#cbd5e1" strokeWidth={5} strokeDasharray="7 4" />
      {/* Implanted Titanium IPG Battery Pack in Lower Back */}
      <rect
        x={10}
        y={34}
        width={24}
        height={32}
        rx={9}
        fill="url(#e101Titanium)"
        stroke={C.cyan}
        strokeWidth={2}
      />
      <circle cx={22} cy={46} r={4} fill={C.cyan} opacity={pulse} />
      {/* Lead Wire from IPG to Thoracic Cord */}
      <path
        d="M 22 34 C 22 14 4 8 0 -10 L 0 -34"
        fill="none"
        stroke={C.cyan}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={0} cy={-24} r={12} fill="url(#e101StaticGlow)" opacity={pulse} />
      {/* Zoom Callout Line toward Central Macro Cutaway */}
      <line x1={92} y1={-24} x2={155} y2={-24} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="6 5" />
      <text x={0} y={134} textAnchor="middle" fill={C.sky} fontSize={17} fontWeight={800} fontFamily={FONT}>
        HUMAN SCALE
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Vertebral Column & Spinal Cord Cutaway                             */
/* ------------------------------------------------------------------ */

const VertebraeLayer: React.FC<{ epiduralHighlight: number }> = ({ epiduralHighlight }) => {
  const levels = [0, 1, 2, 3, 4];
  return (
    <g>
      {/* Left: Vertebral Bodies + Intervertebral Discs */}
      {levels.map((i) => {
        const y = 375 + i * 135;
        return (
          <g key={`vb-${i}`}>
            <rect
              x={255}
              y={y}
              width={118}
              height={96}
              rx={16}
              fill="url(#e101Bone)"
              stroke="#e7e5e4"
              strokeOpacity={0.35}
              strokeWidth={2}
            />
            <rect x={274} y={y + 18} width={78} height={60} rx={10} fill="#451a1a" fillOpacity={0.42} />
            {i < 4 && (
              <rect
                x={262}
                y={y + 100}
                width={104}
                height={30}
                rx={10}
                fill="url(#e101Disc)"
                stroke="#64748b"
                strokeWidth={1.5}
              />
            )}
          </g>
        );
      })}

      {/* Right: Dorsal Lamina & Spinous Processes */}
      {levels.map((i) => {
        const y = 385 + i * 135;
        return (
          <g key={`sp-${i}`}>
            <path
              d={`M 716 ${y} L 835 ${y + 24} L 850 ${y + 62} L 716 ${y + 82} Z`}
              fill="url(#e101Bone)"
              stroke="#e7e5e4"
              strokeOpacity={0.3}
              strokeWidth={2}
            />
          </g>
        );
      })}

      {/* 4mm Epidural Space Highlight & Precision Caliper (Line 2) */}
      {epiduralHighlight > 0.02 && (
        <g opacity={epiduralHighlight}>
          <rect
            x={644}
            y={375}
            width={70}
            height={635}
            rx={12}
            fill={C.cyan}
            fillOpacity={0.14}
            stroke={C.cyan}
            strokeWidth={2.5}
            strokeDasharray="8 6"
          />
          {/* Caliper ticks */}
          <line x1={644} y1={520} x2={714} y2={520} stroke={C.gold} strokeWidth={4} />
          <line x1={644} y1={504} x2={644} y2={536} stroke={C.gold} strokeWidth={4} />
          <line x1={714} y1={504} x2={714} y2={536} stroke={C.gold} strokeWidth={4} />
          <rect x={630} y={462} width={98} height={38} rx={19} fill="rgba(2,6,23,0.92)" stroke={C.gold} strokeWidth={2.5} />
          <text x={679} y={488} textAnchor="middle" fill={C.gold} fontSize={22} fontWeight={900} fontFamily={FONT}>
            4 mm
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Spinal Cord, Leg Nerve Root, Paddle Electrode & Signal Streams     */
/* ------------------------------------------------------------------ */

const SpinalCordAndSignals: React.FC<{
  t: number;
  lineIndex: number;
  staticIntensity: number;
  painIntensity: number;
  gateClosed: number;
  noChemOpacity: number;
  choiceOpacity: number;
}> = ({ t, lineIndex, staticIntensity, painIntensity, gateClosed, noChemOpacity, choiceOpacity }) => {
  const paddlePads = [0, 1, 2, 3, 4, 5, 6, 7];

  // Slow pain packets (2 m/s) crawling up the left spinothalamic tract
  const painPackets = [0, 1, 2, 3, 4].map((i) => {
    const phase = (t * 0.28 + i * 0.2) % 1;
    const maxY = gateClosed > 0.4 ? 415 : 275;
    const y = lerp(1040, maxY, phase);
    const x = 445 + Math.sin(phase * 22 + i * 2) * 14;
    return { x, y, phase };
  });

  // Fast blue static packets (50 m/s) racing up the dorsal column
  const fastPackets = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const phase = (t * 1.85 + i * 0.125) % 1;
    const y = lerp(845, 360, phase);
    const x = 572 + Math.sin(phase * 10 + i) * 12;
    return { x, y, phase };
  });

  return (
    <g>
      {/* Brain Receptor Silhouette at Top (y=200..295) */}
      <g transform="translate(515, 250)">
        <path
          d="M -85 20 C -92 -28 -45 -58 5 -56 C 58 -54 94 -22 88 22 C 84 44 58 52 34 48 C 12 44 -5 54 -34 50 C -62 46 -80 38 -85 20 Z"
          fill="rgba(30, 41, 59, 0.85)"
          stroke={gateClosed > 0.5 ? C.cyan : C.rose}
          strokeWidth={3}
        />
        <text x={0} y={8} textAnchor="middle" fill={C.white} fontSize={20} fontWeight={800} fontFamily={FONT}>
          {gateClosed > 0.5 ? "PAIN BLOCKED" : "BRAIN"}
        </text>
      </g>

      {/* Dural Sac Outer Sheath */}
      <rect
        x={386}
        y={315}
        width={254}
        height={750}
        rx={52}
        fill="rgba(56, 189, 248, 0.08)"
        stroke="rgba(148, 163, 184, 0.45)"
        strokeWidth={3}
      />

      {/* Spinal Cord Core */}
      <rect
        x={408}
        y={330}
        width={210}
        height={720}
        rx={44}
        fill="url(#e101Cord)"
        stroke="#e2e8f0"
        strokeOpacity={0.35}
        strokeWidth={2}
      />

      {/* Ascending Nerve Tracts inside Cord */}
      <line x1={448} y1={355} x2={448} y2={1035} stroke="#991b1b" strokeWidth={12} strokeOpacity={0.45} strokeLinecap="round" />
      <line x1={572} y1={355} x2={572} y2={980} stroke="#0369a1" strokeWidth={18} strokeOpacity={0.55} strokeLinecap="round" />

      {/* Lower-Left Leg Nerve Root Entry */}
      <path
        d="M 150 1110 C 260 1070 350 1035 448 1020"
        fill="none"
        stroke="#475569"
        strokeWidth={26}
        strokeLinecap="round"
      />
      <path
        d="M 150 1110 C 260 1070 350 1035 448 1020"
        fill="none"
        stroke={C.crimson}
        strokeWidth={7}
        strokeDasharray="16 14"
        strokeDashoffset={-t * 110}
        opacity={painIntensity}
      />
      <text x={215} y={1048} fill={C.rose} fontSize={20} fontWeight={800} fontFamily={FONT}>
        LEG NERVES
      </text>

      {/* Slow Red Pain Bolts (2 m/s) */}
      {painIntensity > 0.05 &&
        painPackets.map((p, idx) => (
          <g key={`pain-${idx}`} transform={`translate(${p.x}, ${p.y})`} opacity={painIntensity}>
            <circle cx={0} cy={0} r={24} fill="url(#e101PainGlow)" />
            <path
              d="M -6 14 L 5 3 L -4 -2 L 7 -15"
              fill="none"
              stroke={C.white}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}

      {/* Fast Blue Static Packets (50 m/s) */}
      {staticIntensity > 0.05 &&
        fastPackets.map((p, idx) => (
          <g key={`fast-${idx}`} transform={`translate(${p.x}, ${p.y})`} opacity={staticIntensity}>
            <circle cx={0} cy={0} r={22} fill="url(#e101StaticGlow)" />
            <rect x={-5} y={-14} width={10} height={28} rx={5} fill={C.ice} />
          </g>
        ))}

      {/* Platinum-Alloy Paddle Electrode Hugging Dorsal Column */}
      <g transform="translate(646, 465)">
        {/* Paddle Body */}
        <rect
          x={0}
          y={0}
          width={42}
          height={375}
          rx={18}
          fill="url(#e101Titanium)"
          stroke={C.cyan}
          strokeWidth={2.5}
        />
        {/* 8 Platinum-Alloy Contact Pads */}
        {paddlePads.map((idx) => {
          const py = 24 + idx * 42;
          const activePulse = 0.55 + 0.45 * Math.sin(t * 28 - idx * 0.9);
          return (
            <g key={`pad-${idx}`}>
              <rect
                x={6}
                y={py}
                width={26}
                height={26}
                rx={6}
                fill="url(#e101Platinum)"
                stroke={C.cyan}
                strokeWidth={2}
              />
              {staticIntensity > 0.1 && (
                <>
                  <circle cx={-12} cy={py + 13} r={24} fill="url(#e101StaticGlow)" opacity={activePulse * staticIntensity} />
                  <path
                    d={`M 6 ${py + 13} Q -28 ${py + 4 + Math.sin(t * 32 + idx) * 9} -68 ${py + 13}`}
                    fill="none"
                    stroke={C.cyan}
                    strokeWidth={3.5}
                    opacity={activePulse * staticIntensity}
                  />
                </>
              )}
            </g>
          );
        })}
        {/* Lead Wire descending out of paddle */}
        <path
          d="M 21 375 C 21 445 78 465 130 510"
          fill="none"
          stroke="url(#e101Titanium)"
          strokeWidth={11}
          strokeLinecap="round"
        />
        <path
          d="M 21 375 C 21 445 78 465 130 510"
          fill="none"
          stroke={C.cyan}
          strokeWidth={3}
          strokeDasharray="10 10"
          strokeDashoffset={-t * 160}
        />
      </g>

      {/* Spinal Gate Valve (Line 5 Highlight + Active Blocking) */}
      <g transform="translate(513, 385)">
        <rect
          x={-118}
          y={-28}
          width={236}
          height={56}
          rx={18}
          fill="rgba(2, 6, 23, 0.88)"
          stroke={gateClosed > 0.4 ? C.cyan : C.slate}
          strokeWidth={3}
        />
        {/* Gate Shutter Sliding Across Red Pain Tract */}
        <rect
          x={lerp(-108, -92, gateClosed)}
          y={-18}
          width={lerp(28, 96, gateClosed)}
          height={36}
          rx={10}
          fill={gateClosed > 0.4 ? C.cyan : C.crimson}
          fillOpacity={0.85}
        />
        <text x={36} y={7} textAnchor="middle" fill={C.white} fontSize={19} fontWeight={900} fontFamily={FONT}>
          {gateClosed > 0.4 ? "GATE CLOGGED" : "SPINAL GATE"}
        </text>
      </g>

      {/* Line 4: No Chemical Numbing / Unhealed Tissue Indicator */}
      {noChemOpacity > 0.02 && (
        <g transform="translate(215, 760)" opacity={noChemOpacity}>
          <rect
            x={-135}
            y={-52}
            width={270}
            height={104}
            rx={22}
            fill="rgba(15, 23, 42, 0.92)"
            stroke={C.amber}
            strokeWidth={3}
          />
          <circle cx={-82} cy={0} r={26} fill="rgba(244, 63, 94, 0.18)" stroke={C.crimson} strokeWidth={3} />
          <line x1={-98} y1={-16} x2={-66} y2={16} stroke={C.crimson} strokeWidth={5} strokeLinecap="round" />
          <text x={28} y={-8} textAnchor="middle" fill={C.gold} fontSize={22} fontWeight={900} fontFamily={FONT}>
            NO CHEMICALS
          </text>
          <text x={28} y={20} textAnchor="middle" fill={C.white} fontSize={17} fontWeight={700} fontFamily={FONT}>
            0% NERVE NUMBING
          </text>
        </g>
      )}

      {/* Line 6: Choice Comparison Pill (Wire vs Painkillers) */}
      {choiceOpacity > 0.02 && (
        <g transform="translate(815, 760)" opacity={choiceOpacity}>
          <rect
            x={-125}
            y={-54}
            width={250}
            height={108}
            rx={22}
            fill="rgba(15, 23, 42, 0.92)"
            stroke={C.cyan}
            strokeWidth={3}
          />
          <text x={0} y={-12} textAnchor="middle" fill={C.cyan} fontSize={22} fontWeight={900} fontFamily={FONT}>
            10,000 Hz WIRE
          </text>
          <text x={0} y={12} textAnchor="middle" fill={C.slate} fontSize={16} fontWeight={800} fontFamily={FONT}>
            VS
          </text>
          <text x={0} y={36} textAnchor="middle" fill={C.rose} fontSize={20} fontWeight={900} fontFamily={FONT}>
            PAINKILLERS
          </text>
        </g>
      )}

      {/* Speed Comparison Pills for Line 3 (50 m/s vs 2 m/s) */}
      {lineIndex === 3 && (
        <g>
          <HudPill x={245} y={620} label="PAIN: 2 m/s" color={C.crimson} scale={0.92} />
          <HudPill x={830} y={620} label="STATIC: 50 m/s" color={C.cyan} scale={0.92} />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE101: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime, neon }) => {
        const totalDur = timing.duration || 36.77;
        const accent = neon ? C.cyan : C.sky;

        // Smooth camera evolution across the single continuous 3D cutaway
        const t2m = at(line, "2 m", 2.0);
        const t4mm = at(line, "4 mm", 0.8);
        const t50m = at(line, "50 m", 2.0);
        const tGate = at(line, "gate", 1.8);
        const t10k = at(line, "10,000", 1.0);

        const camScale =
          lineIndex === 0
            ? lerp(1.0, 1.04, ramp(sceneTime, 1.5, 2.0))
            : lineIndex === 1
            ? lerp(1.04, 1.16, ramp(sceneTime, 0.2, 1.2))
            : lineIndex === 2
            ? lerp(1.16, 1.24, ramp(sceneTime, t4mm, 0.8))
            : lineIndex === 3
            ? lerp(1.24, 1.12, ramp(sceneTime, 0.2, 0.8))
            : lineIndex === 4
            ? 1.08
            : lineIndex === 5
            ? lerp(1.08, 1.14, ramp(sceneTime, tGate, 0.7))
            : lerp(1.14, 1.0, clamp01(sceneTime / 1.4));

        const camY =
          lineIndex === 1
            ? -115
            : lineIndex === 2
            ? -25
            : lineIndex === 5
            ? 55
            : lineIndex === 6
            ? lerp(55, 0, clamp01(sceneTime / 1.4))
            : 0;

        // Loop blend back to Frame 1 in final 1.2s
        const loopBack = lineIndex === 6 ? ramp(globalTime, totalDur - 1.2, 1.2) : 0;

        const torsoOpacity =
          lineIndex === 0
            ? 1
            : lineIndex === 6
            ? lerp(0.85, 1, loopBack)
            : lineIndex === 1
            ? 1 - ramp(sceneTime, 0, 0.5)
            : 0;

        const epiduralHighlight = lineIndex === 2 ? ramp(sceneTime, t4mm - 0.3, 0.5) : 0;
        const staticIntensity =
          lineIndex === 0
            ? lerp(0.85, 1, ramp(sceneTime, t10k, 0.5))
            : lineIndex === 1
            ? 0.45
            : lineIndex === 6
            ? lerp(0.9, 0.85, loopBack)
            : 1;
        const painIntensity = lineIndex === 5 ? lerp(1, 0.6, ramp(sceneTime, tGate, 0.8)) : 1;
        const gateClosed =
          lineIndex === 5
            ? ramp(sceneTime, tGate - 0.2, 0.7)
            : lineIndex === 6
            ? lerp(0.75, 0.25, loopBack)
            : lineIndex === 0
            ? 0.25
            : 0.15;

        const noChemOpacity = lineIndex === 4 ? ramp(sceneTime, 0.2, 0.4) : 0;
        const choiceOpacity = lineIndex === 6 ? ramp(sceneTime, 0.8, 0.5) * (1 - loopBack) : 0;

        // Top HUD Pill synced to key words
        const hudConfig: Record<number, { label: string; color: string; trig: number }> = {
          0: { label: "10,000 Hz PULSES", color: accent, trig: 0 },
          1: { label: "PAIN: 2 m/s", color: C.crimson, trig: t2m },
          2: { label: "4 mm EPIDURAL SPACE", color: C.gold, trig: t4mm },
          3: { label: "STATIC: 50 m/s", color: accent, trig: t50m },
          4: { label: "0% CHEMICAL BLOCK", color: C.amber, trig: 0.2 },
          5: { label: "SPINAL GATE JAMMED", color: accent, trig: tGate },
          6: { label: "10,000 Hz VS PILLS", color: accent, trig: 0.2 },
        };
        const hud = hudConfig[lineIndex] ?? hudConfig[0];
        const hudScale = lineIndex === 0 ? 1 : 0.92 + 0.08 * pop(fps, sceneTime, hud.trig);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />

            {/* Full-Bleed Surgical / Anatomical Dark Backdrop (0..1920) */}
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e101Bg)" />

            {/* Subtle Surgical Grid Lines */}
            <g opacity={0.1}>
              {[240, 420, 600, 780, 960, 1140].map((gy) => (
                <line key={gy} x1={40} y1={gy} x2={1040} y2={gy} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[180, 360, 540, 720, 900].map((gx) => (
                <line key={gx} x1={gx} y1={140} x2={gx} y2={1200} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Macro Cutaway (Framed cleanly inside y=160..1180) */}
            <g
              transform={`translate(540, ${660 + camY}) scale(${camScale}) translate(-540, -660)`}
            >
              <VertebraeLayer epiduralHighlight={epiduralHighlight} />
              <SpinalCordAndSignals
                t={globalTime}
                lineIndex={lineIndex}
                staticIntensity={staticIntensity}
                painIntensity={painIntensity}
                gateClosed={gateClosed}
                noChemOpacity={noChemOpacity}
                choiceOpacity={choiceOpacity}
              />
            </g>

            {/* Human Torso Scale Cue (Frame 1 + Loop End) */}
            <TorsoScaleCue t={globalTime} opacity={torsoOpacity} />

            {/* Top HUD Metric Pill inside Safe Art Zone (y=210) */}
            <HudPill x={540} y={208} label={hud.label} color={hud.color} scale={hudScale} />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e101",
  component: EpisodeE101,
  flags: {},
};

export default def;
