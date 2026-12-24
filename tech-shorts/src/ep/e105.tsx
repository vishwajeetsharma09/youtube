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
  gold: "#fde047",
  plaque: "#eab308",
  crimson: "#f43f5e",
  red: "#dc2626",
  arteryDark: "#450a0a",
  arteryMid: "#7f1d1d",
  emerald: "#34d399",
  steelLight: "#f1f5f9",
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
    <linearGradient id="e105Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="32%" stopColor="#140812" />
      <stop offset="68%" stopColor="#0f0a1a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e105ArteryWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#450a0a" />
      <stop offset="35%" stopColor="#991b1b" />
      <stop offset="70%" stopColor="#dc2626" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </linearGradient>
    <linearGradient id="e105Lumen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2a060b" />
      <stop offset="50%" stopColor="#580c16" />
      <stop offset="100%" stopColor="#2a060b" />
    </linearGradient>
    <linearGradient id="e105Plaque" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="45%" stopColor="#eab308" />
      <stop offset="100%" stopColor="#a16207" />
    </linearGradient>
    <linearGradient id="e105Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="40%" stopColor="#cbd5e1" />
      <stop offset="75%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#e2e8f0" />
    </linearGradient>
    <linearGradient id="e105Balloon" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.85} />
      <stop offset="30%" stopColor="#38bdf8" stopOpacity={0.55} />
      <stop offset="70%" stopColor="#0284c7" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.8} />
    </linearGradient>
    <radialGradient id="e105BloodCell" cx="0.38" cy="0.35" r="0.62">
      <stop offset="0%" stopColor="#fca5a5" />
      <stop offset="45%" stopColor="#ef4444" />
      <stop offset="85%" stopColor="#991b1b" />
      <stop offset="100%" stopColor="#450a0a" />
    </radialGradient>
    <radialGradient id="e105CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e105GoldGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.85} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.35} />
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
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fill={C.white}
        fontSize={23}
        fontWeight={900}
        fontFamily={FONT}
        letterSpacing={1.1}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scale Reference Cue: 2mm Ruler + Pencil Lead / Grain of Rice       */
/* ------------------------------------------------------------------ */

const ScaleCue2mm: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.02) return null;
  return (
    <g opacity={opacity} transform="translate(540, 355)">
      {/* Brushed steel caliper / ruler bar */}
      <rect x={-210} y={-28} width={420} height={56} rx={14} fill="rgba(15, 23, 42, 0.9)" stroke={C.steelMid} strokeWidth={2} />
      {/* Millimeter ticks */}
      {[-160, -120, -80, -40, 0, 40, 80, 120, 160].map((tx, i) => (
        <line
          key={tx}
          x1={tx}
          y1={i % 2 === 0 ? -28 : -16}
          x2={tx}
          y2={-6}
          stroke={tx === 0 || tx === 80 ? C.cyan : C.steelMid}
          strokeWidth={tx === 0 || tx === 80 ? 3 : 1.5}
        />
      ))}
      {/* 2.0 mm bracket highlight */}
      <path d="M 0 -2 L 0 12 L 80 12 L 80 -2" fill="none" stroke={C.cyan} strokeWidth={3} />
      {/* 2mm pencil tip / grain reference */}
      <circle cx={-105} cy={4} r={10} fill="url(#e105Steel)" stroke={C.white} strokeWidth={1.5} />
      <text x={-82} y={10} fill={C.steelLight} fontSize={18} fontWeight={800} fontFamily={FONT}>
        2MM MESH
      </text>
      <text x={112} y={10} fill={C.cyan} fontSize={19} fontWeight={900} fontFamily={FONT}>
        = 2.0 MM
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Cutaway Coronary Artery + Yellow Plaque + Endothelial Healing      */
/* ------------------------------------------------------------------ */

const ArteryEnvironment: React.FC<{
  t: number;
  expandAmt: number;
  crushAmt: number;
  healAmt: number;
  bloodSpeed: number;
  plaqueHighlight: number;
}> = ({ t, expandAmt, crushAmt, healAmt, bloodSpeed, plaqueHighlight }) => {
  // Wall stretches outward when struts lock open
  const wallStretch = lerp(0, 34, expandAmt);
  const topInnerY = 545 - wallStretch;
  const botInnerY = 895 + wallStretch;

  // Plaque pinches inward initially, then gets crushed flat against the stretched wall
  const plaqueBulge = lerp(115, 22, crushAmt);
  const topPlaqueTipY = topInnerY + plaqueBulge;
  const botPlaqueTipY = botInnerY - plaqueBulge;

  // Blood cells flowing through the lumen
  const cells = Array.from({ length: 14 }, (_, i) => {
    const phase = ((i * 0.075 + t * bloodSpeed) % 1.18) - 0.09;
    const cx = lerp(-60, 1140, phase);
    const lane = ((i % 5) - 2) * lerp(26, 62, expandAmt);
    // Squeeze cells toward centerline in the plaque pinch zone (x=320..760)
    const inPinch = Math.exp(-Math.pow((cx - 540) / 180, 2));
    const cy = 720 + lane * lerp(1, 0.35 + 0.65 * expandAmt, inPinch) + Math.sin(t * 5 + i) * 6;
    const rx = lerp(22, 26, expandAmt);
    const ry = lerp(14, 17, expandAmt);
    const rot = Math.sin(t * 3 + i * 1.7) * 18;
    return { cx, cy, rx, ry, rot, key: i };
  });

  return (
    <g>
      {/* Outer Artery Muscular Wall (Top & Bottom Cutaway) */}
      <path
        d={`M -40 430 L 1120 430 L 1120 ${topInnerY} Q 540 ${topInnerY - 10} -40 ${topInnerY} Z`}
        fill="url(#e105ArteryWall)"
      />
      <path
        d={`M -40 ${botInnerY} Q 540 ${botInnerY + 10} 1120 ${botInnerY} L 1120 1010 L -40 1010 Z`}
        fill="url(#e105ArteryWall)"
      />

      {/* Inner Dark Lumen Channel */}
      <rect x={-40} y={topInnerY} width={1160} height={botInnerY - topInnerY} fill="url(#e105Lumen)" />

      {/* Outer Rim Specular Highlights */}
      <line x1={-40} y1={434} x2={1120} y2={434} stroke="#fca5a5" strokeOpacity={0.35} strokeWidth={4} />
      <line x1={-40} y1={1006} x2={1120} y2={1006} stroke="#fca5a5" strokeOpacity={0.25} strokeWidth={4} />

      {/* Yellow Cholesterol Plaque Deposits (Top & Bottom) */}
      {plaqueHighlight > 0.05 && (
        <ellipse
          cx={540}
          cy={720}
          rx={270}
          ry={210}
          fill="url(#e105GoldGlow)"
          opacity={plaqueHighlight * 0.55}
        />
      )}
      <path
        d={`M 270 ${topInnerY}
           C 340 ${topInnerY + plaqueBulge * 0.5}, 420 ${topPlaqueTipY}, 540 ${topPlaqueTipY}
           C 660 ${topPlaqueTipY}, 740 ${topInnerY + plaqueBulge * 0.5}, 810 ${topInnerY} Z`}
        fill="url(#e105Plaque)"
        stroke={plaqueHighlight > 0.2 ? C.gold : "#ca8a04"}
        strokeWidth={plaqueHighlight > 0.2 ? 4 : 2}
      />
      <path
        d={`M 270 ${botInnerY}
           C 340 ${botInnerY - plaqueBulge * 0.5}, 420 ${botPlaqueTipY}, 540 ${botPlaqueTipY}
           C 660 ${botPlaqueTipY}, 740 ${botInnerY - plaqueBulge * 0.5}, 810 ${botInnerY} Z`}
        fill="url(#e105Plaque)"
        stroke={plaqueHighlight > 0.2 ? C.gold : "#ca8a04"}
        strokeWidth={plaqueHighlight > 0.2 ? 4 : 2}
      />

      {/* Plaque Crushed Compression Lines */}
      {crushAmt > 0.1 && (
        <g opacity={crushAmt * 0.7}>
          {[360, 440, 520, 600, 680].map((px) => (
            <g key={px}>
              <line x1={px} y1={topInnerY + 6} x2={px + 28} y2={topInnerY + 14} stroke="#fef08a" strokeWidth={2.5} />
              <line x1={px} y1={botInnerY - 6} x2={px + 28} y2={botInnerY - 14} stroke="#fef08a" strokeWidth={2.5} />
            </g>
          ))}
        </g>
      )}

      {/* Surging Red Blood Cells */}
      <g>
        {cells.map((c) => (
          <g key={c.key} transform={`translate(${c.cx}, ${c.cy}) rotate(${c.rot})`}>
            <ellipse cx={0} cy={0} rx={c.rx} ry={c.ry} fill="url(#e105BloodCell)" />
            <ellipse cx={-3} cy={-2} rx={c.rx * 0.45} ry={c.ry * 0.38} fill="#7f1d1d" opacity={0.65} />
          </g>
        ))}
      </g>

      {/* Endothelial Living Tissue Layer growing over Stent (Line 5+) */}
      {healAmt > 0.02 && (
        <g opacity={healAmt * 0.82}>
          <path
            d={`M 300 ${topInnerY + 10} Q 540 ${topInnerY + 30} 780 ${topInnerY + 10}`}
            fill="none"
            stroke={C.emerald}
            strokeWidth={lerp(2, 16, healAmt)}
            strokeLinecap="round"
            opacity={0.45}
          />
          <path
            d={`M 300 ${botInnerY - 10} Q 540 ${botInnerY - 30} 780 ${botInnerY - 10}`}
            fill="none"
            stroke={C.emerald}
            strokeWidth={lerp(2, 16, healAmt)}
            strokeLinecap="round"
            opacity={0.45}
          />
          {[350, 425, 500, 575, 650, 725].map((nx, idx) => (
            <g key={nx}>
              <ellipse cx={nx} cy={topInnerY + 16} rx={26} ry={8} fill="#6ee7b7" opacity={0.55} />
              <circle cx={nx + (idx % 2) * 4} cy={topInnerY + 16} r={3.5} fill={C.white} opacity={0.85} />
              <ellipse cx={nx} cy={botInnerY - 16} rx={26} ry={8} fill="#6ee7b7" opacity={0.55} />
              <circle cx={nx - (idx % 2) * 4} cy={botInnerY - 16} r={3.5} fill={C.white} opacity={0.85} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Catheter + 12 ATM Pressurized Balloon + 2mm Diamond Steel Stent    */
/* ------------------------------------------------------------------ */

const StentAndCatheter: React.FC<{
  t: number;
  catheterX: number;
  balloonInflate: number;
  stentExpand: number;
  fluidPulse: number;
  lockFlash: number;
  crushRings: number;
}> = ({ t, catheterX, balloonInflate, stentExpand, fluidPulse, lockFlash, crushRings }) => {
  // Stent sits centered at x=540 when deployed, or rides with catheterX during entry
  const stentCenterX = lerp(catheterX, 540, clamp01((catheterX - 240) / 300));
  const halfHeight = lerp(26, 168, stentExpand);
  const stentWidth = 420;
  const cols = 6;
  const stepX = stentWidth / cols;
  const startX = stentCenterX - stentWidth / 2;

  const balloonRx = 235;
  const balloonRy = lerp(16, 162, balloonInflate);

  return (
    <g>
      {/* Catheter Guidewire & Shaft (slides in from left, exits left on Line 5) */}
      <g transform={`translate(${catheterX - 540}, 0)`}>
        {/* Guidewire extending right */}
        <line x1={540} y1={720} x2={1140} y2={720} stroke={C.steelLight} strokeWidth={4} opacity={0.75} />
        {/* Catheter body */}
        <rect x={-120} y={708} width={680} height={24} rx={12} fill="url(#e105Steel)" stroke="#334155" strokeWidth={2} />
        {/* Pressurized Fluid Particles streaming inside catheter */}
        {fluidPulse > 0.02 && (
          <g opacity={fluidPulse}>
            {[0, 1, 2, 3, 4, 5].map((p) => {
              const px = lerp(60, 520, ((p * 0.18 + t * 1.4) % 1));
              return (
                <g key={p}>
                  <circle cx={px} cy={720} r={14} fill="url(#e105CyanGlow)" />
                  <circle cx={px} cy={720} r={5} fill={C.ice} />
                </g>
              );
            })}
          </g>
        )}

        {/* Internal Inflatable Balloon */}
        {balloonRy > 18 && (
          <g>
            <ellipse cx={540} cy={720} rx={balloonRx + 28} ry={balloonRy + 26} fill="url(#e105CyanGlow)" opacity={0.45 * balloonInflate} />
            <path
              d={`M ${540 - balloonRx} 720
                 C ${540 - balloonRx + 30} ${720 - balloonRy}, ${540 + balloonRx - 30} ${720 - balloonRy}, ${540 + balloonRx} 720
                 C ${540 + balloonRx - 30} ${720 + balloonRy}, ${540 - balloonRx + 30} ${720 + balloonRy}, ${540 - balloonRx} 720 Z`}
              fill="url(#e105Balloon)"
              stroke={C.ice}
              strokeWidth={3}
            />
            {/* Specular highlight on balloon */}
            <path
              d={`M ${540 - balloonRx + 55} ${720 - balloonRy * 0.62} Q 540 ${720 - balloonRy * 0.82} ${540 + balloonRx - 55} ${720 - balloonRy * 0.62}`}
              fill="none"
              stroke={C.white}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.65 * balloonInflate}
            />
          </g>
        )}
      </g>

      {/* 2mm Steel Diamond-Lattice Stent Mesh */}
      <g>
        {Array.from({ length: cols }, (_, i) => {
          const x0 = startX + i * stepX;
          const xMid = x0 + stepX / 2;
          const x1 = x0 + stepX;
          const yTop = 720 - halfHeight;
          const yBot = 720 + halfHeight;
          const yMidUp = 720 - halfHeight * 0.36;
          const yMidDn = 720 + halfHeight * 0.36;

          return (
            <g key={i}>
              {/* Back layer struts (darker for 3D depth) */}
              <path
                d={`M ${x0} ${yMidUp} L ${xMid} ${yBot} L ${x1} ${yMidUp}`}
                fill="none"
                stroke="#475569"
                strokeWidth={7}
                strokeLinejoin="round"
              />
              {/* Front layer diamond steel struts */}
              <path
                d={`M ${x0} ${yMidUp} L ${xMid} ${yTop} L ${x1} ${yMidUp} L ${xMid} 720 Z`}
                fill="none"
                stroke="url(#e105Steel)"
                strokeWidth={9}
                strokeLinejoin="round"
              />
              <path
                d={`M ${x0} ${yMidDn} L ${xMid} 720 L ${x1} ${yMidDn} L ${xMid} ${yBot} Z`}
                fill="none"
                stroke="url(#e105Steel)"
                strokeWidth={9}
                strokeLinejoin="round"
              />
              {/* Specular lock-open glint at nodes */}
              {lockFlash > 0.05 && (
                <g opacity={lockFlash}>
                  <circle cx={xMid} cy={yTop} r={14} fill="url(#e105CyanGlow)" />
                  <circle cx={xMid} cy={yBot} r={14} fill="url(#e105CyanGlow)" />
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* Outward Crushing Force Rings (Line 4) */}
      {crushRings > 0.05 && (
        <g opacity={crushRings}>
          {[420, 540, 660].map((fx) => (
            <g key={fx}>
              <path
                d={`M ${fx} 640 L ${fx} ${575 - stentExpand * 18} M ${fx - 12} ${590 - stentExpand * 18} L ${fx} ${572 - stentExpand * 18} L ${fx + 12} ${590 - stentExpand * 18}`}
                fill="none"
                stroke={C.gold}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M ${fx} 800 L ${fx} ${865 + stentExpand * 18} M ${fx - 12} ${850 + stentExpand * 18} L ${fx} ${868 + stentExpand * 18} L ${fx + 12} ${850 + stentExpand * 18}`}
                fill="none"
                stroke={C.gold}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE105: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime, neon }) => {
        const accent = neon ? C.cyan : C.sky;

        // Key word timings
        const tWedge = at(line, "wedges", 1.2);
        const t12Atm = at(line, "12 atm", 0.9);
        const tBlast = at(line, "blasting", 2.4);
        const tLock = at(line, "lock", 0.8);
        const tCrush = at(line, "crushes", 2.2);
        const tDeflate = at(line, "deflated", 0.3);
        const tExit = at(line, "exits,", 1.2);
        const tHeal = at(line, "endothelial", 4.2);
        const tCut = at(line, "cut", 4.4);

        const loopBack = lineIndex === 6 ? ramp(sceneTime, tCut - 0.5, 1.4) : 0;

        // Smooth camera framing across lines (all focal objects inside y=160..1180)
        const camScale =
          lineIndex === 0
            ? 0.96
            : lineIndex === 1
            ? lerp(0.96, 1.06, ramp(sceneTime, 0.2, 1.2))
            : lineIndex === 2 || lineIndex === 3
            ? 1.08
            : lineIndex === 4
            ? 1.14
            : lineIndex === 5
            ? 1.04
            : lerp(1.04, 0.96, loopBack);

        const camY =
          lineIndex === 4 ? -28 : lineIndex === 6 ? lerp(-18, 0, loopBack) : 0;

        // Continuous physical state evolution
        // Frame 1 (lineIndex === 0): Show partially expanded 2mm steel mesh mid-action + 2mm scale cue
        const catheterX =
          lineIndex === 0
            ? 540
            : lineIndex === 1
            ? lerp(120, 540, ramp(sceneTime, tWedge - 0.8, 1.8))
            : lineIndex >= 2 && lineIndex <= 4
            ? 540
            : lineIndex === 5
            ? lerp(540, -280, ramp(sceneTime, tExit - 0.3, 1.4))
            : lerp(-280, 540, loopBack);

        const balloonInflate =
          lineIndex === 0
            ? 0.42
            : lineIndex === 1
            ? 0.08
            : lineIndex === 2
            ? lerp(0.08, 1.0, ramp(sceneTime, tBlast - 0.5, 1.2))
            : lineIndex === 3 || lineIndex === 4
            ? 1.0
            : lineIndex === 5
            ? lerp(1.0, 0.0, ramp(sceneTime, tDeflate, 0.9))
            : lerp(0.0, 0.42, loopBack);

        const stentExpand =
          lineIndex === 0
            ? 0.48
            : lineIndex === 1
            ? 0.1
            : lineIndex === 2
            ? lerp(0.1, 0.95, ramp(sceneTime, tBlast - 0.4, 1.3))
            : lineIndex === 3 || lineIndex === 4 || lineIndex === 5
            ? 1.0
            : lerp(1.0, 0.48, loopBack);

        const crushAmt =
          lineIndex === 0
            ? 0.25
            : lineIndex === 1
            ? 0.0
            : lineIndex === 2
            ? lerp(0.0, 0.55, ramp(sceneTime, tBlast, 1.2))
            : lineIndex === 3
            ? 0.72
            : lineIndex === 4
            ? lerp(0.72, 1.0, ramp(sceneTime, tCrush - 0.5, 0.9))
            : lineIndex === 5
            ? 1.0
            : lerp(1.0, 0.25, loopBack);

        const healAmt =
          lineIndex === 5
            ? ramp(sceneTime, tHeal - 0.8, 1.8)
            : lineIndex === 6
            ? lerp(0.95, 0.0, loopBack)
            : 0;

        const bloodSpeed =
          lineIndex === 0
            ? 0.28
            : lineIndex === 1
            ? 0.12
            : lineIndex === 2
            ? 0.16
            : lineIndex >= 3 && lineIndex <= 5
            ? 0.58
            : lerp(0.58, 0.28, loopBack);

        const atmValue =
          lineIndex === 2
            ? Math.round(lerp(0, 12, ramp(sceneTime, t12Atm - 0.3, 1.1)))
            : lineIndex === 3 || lineIndex === 4
            ? 12
            : 0;

        const fluidPulse = lineIndex === 2 ? ramp(sceneTime, 0.15, 0.4) : 0;
        const lockFlash =
          lineIndex === 3 ? Math.sin(ramp(sceneTime, tLock - 0.2, 0.9) * Math.PI) : 0;
        const crushRings = lineIndex === 4 ? ramp(sceneTime, tCrush - 0.4, 0.6) : 0;
        const plaqueHighlight =
          lineIndex === 1 || lineIndex === 4
            ? 0.85
            : lineIndex === 6
            ? lerp(0.9, 0.2, loopBack)
            : 0.2;

        const scaleCueOpacity =
          lineIndex === 0 ? 1 : lineIndex === 6 ? loopBack : 0;

        const hudConfig: Record<number, { label: string; color: string; trig: number }> = {
          0: { label: "2MM STEEL MESH · 0% REMOVED", color: C.cyan, trig: 0 },
          1: { label: "HAIR-THIN CATHETER · PLAQUE PINCH", color: C.amber, trig: tWedge - 0.4 },
          2: { label: `${atmValue} ATM FLUID · BALLOON BLAST`, color: C.sky, trig: t12Atm - 0.2 },
          3: { label: "STRUTS LOCKED · BLOOD SURGING", color: C.crimson, trig: tLock - 0.2 },
          4: { label: "0% VACUUMED · PLAQUE CRUSHED FLAT", color: C.gold, trig: tCrush - 0.4 },
          5: { label: "LIVING PIPE · ENDOTHELIAL SEAL", color: C.emerald, trig: tHeal - 0.5 },
          6: {
            label: loopBack > 0.55 ? "2MM STEEL MESH · 0% REMOVED" : "LEAVE BEHIND STEEL OR CUT OUT?",
            color: accent,
            trig: 0.2,
          },
        };
        const hud = hudConfig[lineIndex] ?? hudConfig[0];
        const hudScale = lineIndex === 0 ? 1 : 0.92 + 0.08 * pop(fps, sceneTime, hud.trig);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />

            {/* Full-Bleed Cath-Lab / Micro-Anatomical Backdrop (0..1920) */}
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e105Bg)" />

            {/* Subtle Diagnostic Grid in Safe Art Zone (y=160..1180) */}
            <g opacity={0.08}>
              {[240, 420, 600, 780, 960, 1140].map((gy) => (
                <line key={gy} x1={40} y1={gy} x2={1040} y2={gy} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[180, 360, 540, 720, 900].map((gx) => (
                <line key={gx} x1={gx} y1={160} x2={gx} y2={1180} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Macro Environment (y=160..1180) */}
            <g transform={`translate(540, ${720 + camY}) scale(${camScale}) translate(-540, -720)`}>
              <ArteryEnvironment
                t={globalTime}
                expandAmt={stentExpand}
                crushAmt={crushAmt}
                healAmt={healAmt}
                bloodSpeed={bloodSpeed}
                plaqueHighlight={plaqueHighlight}
              />
              <StentAndCatheter
                t={globalTime}
                catheterX={catheterX}
                balloonInflate={balloonInflate}
                stentExpand={stentExpand}
                fluidPulse={fluidPulse}
                lockFlash={lockFlash}
                crushRings={crushRings}
              />
              <ScaleCue2mm opacity={scaleCueOpacity} />
            </g>

            {/* Live Pressure Counter Pill during Balloon Inflation (y=1085, inside safe zone) */}
            {(lineIndex === 2 || lineIndex === 3) && (
              <HudPill
                x={540}
                y={1095}
                label={`PRESSURE: ${atmValue} ATM`}
                color={atmValue >= 12 ? C.cyan : C.sky}
                scale={0.95}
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
  id: "e105",
  component: EpisodeE105,
  flags: { progress: true, chapters: true },
};

export default def;
