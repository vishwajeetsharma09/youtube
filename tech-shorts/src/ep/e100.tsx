import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  amber: "#f59e0b",
  gold: "#fde047",
  coral: "#fb7185",
  crimson: "#e11d48",
  emerald: "#4ade80",
  steel: "#cbd5e1",
  slate: "#475569",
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
    <linearGradient id="e100Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="40%" stopColor="#0a1628" />
      <stop offset="78%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e100PressSteel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="24%" stopColor="#64748b" />
      <stop offset="50%" stopColor="#cbd5e1" />
      <stop offset="78%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e100SteelRod" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="30%" stopColor="#94a3b8" />
      <stop offset="52%" stopColor="#f8fafc" />
      <stop offset="78%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e100BoneCortical" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c6d5c" />
      <stop offset="25%" stopColor="#dfd5c5" />
      <stop offset="55%" stopColor="#faf6ee" />
      <stop offset="82%" stopColor="#c4b6a1" />
      <stop offset="100%" stopColor="#635546" />
    </linearGradient>
    <linearGradient id="e100Marrow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#450a0a" />
      <stop offset="35%" stopColor="#991b1b" />
      <stop offset="60%" stopColor="#dc2626" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e100Collagen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="50%" stopColor="#f59e0b" />
      <stop offset="100%" stopColor="#b45309" />
    </linearGradient>
    <linearGradient id="e100Crystal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#ecfeff" />
      <stop offset="45%" stopColor="#22d3ee" />
      <stop offset="100%" stopColor="#0369a1" />
    </linearGradient>
    <radialGradient id="e100CyanAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.7} />
      <stop offset="50%" stopColor="#38bdf8" stopOpacity={0.22} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e100HeatAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.85} />
      <stop offset="45%" stopColor="#e11d48" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e100Spark" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="50%" stopColor="#fb7185" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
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
  const w = Math.max(250, label.length * 15 + 68);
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
      <circle cx={-w / 2 + 24} cy={0} r={7} fill={color} />
      <text
        x={10}
        y={7}
        textAnchor="middle"
        fill={C.white}
        fontFamily={FONT}
        fontSize={22}
        fontWeight={800}
        letterSpacing={1}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Lab Backdrop & Hydraulic Testing Rig (Full-Bleed 0..1920)          */
/* ------------------------------------------------------------------ */

const LabBackdrop: React.FC<{ stressGlow: number }> = ({ stressGlow }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e100Bg)" />
    {/* Subtle technical grid */}
    {Array.from({ length: 12 }, (_, i) => (
      <line key={`v${i}`} x1={i * 96} y1={0} x2={i * 96} y2={1920} stroke="rgba(56,189,248,0.045)" strokeWidth={1.5} />
    ))}
    {Array.from({ length: 18 }, (_, i) => (
      <line key={`h${i}`} x1={0} y1={i * 110} x2={1080} y2={i * 110} stroke="rgba(56,189,248,0.045)" strokeWidth={1.5} />
    ))}
    {/* Ambient central energy */}
    <ellipse cx={540} cy={660} rx={440} ry={420} fill="url(#e100CyanAura)" opacity={0.28} />
    {stressGlow > 0.01 && (
      <ellipse cx={540} cy={680} rx={380} ry={340} fill="url(#e100HeatAura)" opacity={stressGlow * 0.55} />
    )}
    {/* Heavy hydraulic press outer columns */}
    <rect x={86} y={165} width={44} height={990} rx={8} fill="url(#e100PressSteel)" stroke="#475569" strokeWidth={2} />
    <rect x={950} y={165} width={44} height={990} rx={8} fill="url(#e100PressSteel)" stroke="#475569" strokeWidth={2} />
    {/* Top press crown */}
    <rect x={70} y={160} width={940} height={66} rx={14} fill="url(#e100PressSteel)" stroke="#64748b" strokeWidth={2.5} />
    {/* Bottom anvil platen inside y<=1180 */}
    <rect x={70} y={1100} width={940} height={74} rx={14} fill="url(#e100PressSteel)" stroke="#64748b" strokeWidth={2.5} />
    <rect x={140} y={1100} width={800} height={10} fill="#38bdf8" opacity={0.25} />
  </g>
);

/* ------------------------------------------------------------------ */
/* Scale Reference: Human Silhouette + 45 cm Ruler + Steel Bar        */
/* ------------------------------------------------------------------ */

const ScaleAndSteelCue: React.FC<{
  opacity: number;
  steelX: number;
  steelActive: number;
}> = ({ opacity, steelX, steelActive }) => {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {/* Miniature human silhouette + 45 cm anatomical ruler on left */}
      <g transform="translate(215, 760)">
        <circle cx={0} cy={-110} r={22} fill="none" stroke={C.sky} strokeWidth={3} opacity={0.85} />
        <path
          d="M -28 -78 Q 0 -86 28 -78 L 24 20 L 14 140 L 4 140 L 0 42 L -4 140 L -14 140 L -24 20 Z"
          fill="rgba(56,189,248,0.18)"
          stroke={C.sky}
          strokeWidth={2.5}
        />
        {/* Highlighted femur inside silhouette */}
        <line x1={-11} y1={28} x2={-9} y2={88} stroke={C.gold} strokeWidth={5} strokeLinecap="round" />
        {/* Vertical ruler */}
        <line x1={55} y1={-250} x2={55} y2={280} stroke={C.steel} strokeWidth={2} opacity={0.65} />
        {[0, 1, 2, 3, 4, 5].map((tick) => (
          <line
            key={tick}
            x1={45}
            y1={-250 + tick * 106}
            x2={65}
            y2={-250 + tick * 106}
            stroke={C.steel}
            strokeWidth={2.5}
            opacity={0.75}
          />
        ))}
        <text x={55} y={310} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={20} fontWeight={700}>
          45 cm
        </text>
      </g>

      {/* Solid steel comparison rod on right */}
      <g transform={`translate(${steelX}, 690)`}>
        <rect
          x={-34}
          y={-260}
          width={68}
          height={520}
          rx={10}
          fill="url(#e100SteelRod)"
          stroke={steelActive > 0.5 ? C.cyan : "#64748b"}
          strokeWidth={steelActive > 0.5 ? 3.5 : 2}
        />
        <ellipse cx={0} cy={-260} rx={34} ry={10} fill="#e2e8f0" />
        <text x={0} y={295} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={21} fontWeight={800}>
          SOLID STEEL
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main 3D Cutaway Femur Assembly                                     */
/* ------------------------------------------------------------------ */

const FemurCutaway: React.FC<{
  t: number;
  sliceOpen: number;
  twistAngle: number;
  crackProg: number;
  compressY: number;
  forceColor: string;
  flowIntensity: number;
}> = ({ t, sliceOpen, twistAngle, crackProg, compressY, forceColor, flowIntensity }) => {
  const squash = 1 - compressY * 0.035;
  return (
    <g transform={`translate(540, 720) scale(${1 + compressY * 0.025}, ${squash}) rotate(${twistAngle})`}>
      {/* Outer Femur Silhouette (Proximal Head + Neck + Shaft + Condyles) */}
      <path
        d="M -68 -330 C -115 -345 -158 -310 -150 -260 C -144 -225 -105 -208 -68 -198 L -52 -135 L -48 250 C -72 282 -86 320 -66 346 C -42 365 -14 352 0 335 C 14 352 42 365 66 346 C 86 320 72 282 48 250 L 52 -135 C 74 -152 86 -178 72 -208 C 52 -232 10 -240 -22 -242 C -38 -278 -44 -318 -68 -330 Z"
        fill="url(#e100BoneCortical)"
        stroke="#44382c"
        strokeWidth={3.5}
      />
      {/* Specular rim highlight */}
      <path
        d="M -32 -150 L -30 245"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={8}
        strokeLinecap="round"
      />

      {/* Sliced Cutaway Window revealing Hollow Marrow Tube */}
      {sliceOpen > 0.02 && (
        <g opacity={sliceOpen}>
          {/* Cutaway recess */}
          <path
            d="M -36 -160 L 36 -160 L 34 265 L -34 265 Z"
            fill="#1f1712"
            stroke="#d6cbb8"
            strokeWidth={3}
          />
          {/* Cortical wall thickness bevels */}
          <rect x={-46} y={-158} width={14} height={420} rx={4} fill="#efe7da" opacity={0.9} />
          <rect x={32} y={-158} width={14} height={420} rx={4} fill="#cfc2ad" opacity={0.9} />
          {/* Hollow Marrow Tube */}
          <rect x={-26} y={-152} width={52} height={410} rx={18} fill="url(#e100Marrow)" />
          {/* Marrow sheen & living pulse */}
          <rect
            x={-12}
            y={-140}
            width={10}
            height={386}
            rx={5}
            fill="#fca5a5"
            opacity={0.28 + 0.14 * Math.sin(t * 5)}
          />
          {/* Trabecular arches at upper neck */}
          {[-140, -112, -84].map((yy, idx) => (
            <path
              key={idx}
              d={`M -34 ${yy} Q 0 ${yy - 22} 34 ${yy}`}
              fill="none"
              stroke="#e7dfd1"
              strokeWidth={4}
              opacity={0.75}
            />
          ))}
        </g>
      )}

      {/* Animated Descending Force Particles */}
      {flowIntensity > 0.05 &&
        Array.from({ length: 10 }, (_, i) => {
          const p = ((t * 1.45 + i * 0.1) % 1);
          const py = lerp(-285, 295, p);
          const spread = p < 0.25 ? lerp(-85, 0, p / 0.25) : Math.sin(i * 1.7) * 32 * (0.4 + p * 0.6);
          return (
            <g key={`fp${i}`} opacity={flowIntensity * (1 - Math.abs(p - 0.5) * 0.6)}>
              <circle cx={spread} cy={py} r={11} fill={forceColor} opacity={0.28} />
              <circle cx={spread} cy={py} r={5} fill={C.white} />
            </g>
          );
        })}

      {/* Torsion Shear Rings when twisting */}
      {Math.abs(twistAngle) > 0.6 && (
        <g opacity={clamp01(Math.abs(twistAngle) / 5)}>
          {[-90, 20, 130].map((ry, idx) => (
            <g key={idx} transform={`translate(0, ${ry})`}>
              <ellipse cx={0} cy={0} rx={68} ry={16} fill="none" stroke={C.coral} strokeWidth={4} strokeDasharray="16 10" />
              <polygon points="62,-8 76,0 60,9" fill={C.gold} />
            </g>
          ))}
        </g>
      )}

      {/* Zipping 45-degree Spiral Fracture Crack */}
      {crackProg > 0.01 && (
        <g>
          <path
            d="M -46 170 L -14 128 L 22 95 L -18 52 L 26 8 L -12 -38 L 36 -88"
            fill="none"
            stroke={C.crimson}
            strokeWidth={14}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={360}
            strokeDashoffset={360 * (1 - crackProg)}
            opacity={0.45}
          />
          <path
            d="M -46 170 L -14 128 L 22 95 L -18 52 L 26 8 L -12 -38 L 36 -88"
            fill="none"
            stroke={C.gold}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={360}
            strokeDashoffset={360 * (1 - crackProg)}
          />
          {/* Crack tip spark */}
          <circle
            cx={lerp(-46, 36, crackProg)}
            cy={lerp(170, -88, crackProg)}
            r={34}
            fill="url(#e100Spark)"
            opacity={crackProg < 0.98 ? 1 : 0.4}
          />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Macro Zoom Cutaway: Honeycomb Trabeculae (Line 2)                  */
/* ------------------------------------------------------------------ */

const TrabeculaeMacro: React.FC<{ t: number; opacity: number; scatterProg: number }> = ({
  t,
  opacity,
  scatterProg,
}) => {
  if (opacity <= 0.01) return null;
  const nodes: [number, number][] = [
    [540, 420],
    [430, 520],
    [650, 520],
    [350, 650],
    [540, 640],
    [730, 650],
    [310, 790],
    [470, 790],
    [610, 790],
    [770, 790],
    [390, 930],
    [540, 920],
    [690, 930],
  ];
  const edges: [number, number][] = [
    [0, 1], [0, 2], [1, 2], [1, 3], [1, 4], [2, 4], [2, 5],
    [3, 6], [3, 7], [4, 7], [4, 8], [5, 8], [5, 9],
    [6, 10], [7, 10], [7, 11], [8, 11], [8, 12], [9, 12],
  ];
  return (
    <g opacity={opacity}>
      {/* Circular macro lens frame */}
      <circle cx={540} cy={680} r={340} fill="rgba(15, 23, 42, 0.94)" stroke={C.cyan} strokeWidth={5} />
      <circle cx={540} cy={680} r={326} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
      {/* Bone trabecular struts */}
      {edges.map(([a, b], i) => (
        <g key={i}>
          <line
            x1={nodes[a][0]}
            y1={nodes[a][1]}
            x2={nodes[b][0]}
            y2={nodes[b][1]}
            stroke="#d6cbb8"
            strokeWidth={18}
            strokeLinecap="round"
          />
          <line
            x1={nodes[a][0]}
            y1={nodes[a][1]}
            x2={nodes[b][0]}
            y2={nodes[b][1]}
            stroke="#faf6ee"
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.75}
          />
          {/* Outward force pulse traveling along strut */}
          {scatterProg > 0.05 && (
            <circle
              cx={lerp(nodes[a][0], nodes[b][0], (t * 1.8 + i * 0.13) % 1)}
              cy={lerp(nodes[a][1], nodes[b][1], (t * 1.8 + i * 0.13) % 1)}
              r={7}
              fill={C.cyan}
              opacity={scatterProg}
            />
          )}
        </g>
      ))}
      {nodes.map(([nx, ny], i) => (
        <circle key={i} cx={nx} cy={ny} r={12} fill="#f8f4ec" stroke="#8c7d6b" strokeWidth={3} />
      ))}
      {/* Descending main force arrow into apex */}
      <path d="M 540 270 L 540 375" stroke={C.amber} strokeWidth={10} strokeLinecap="round" />
      <polygon points="520,365 560,365 540,398" fill={C.amber} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Nano Zoom: Collagen Ropes & Calcium-Phosphate Crystals (Lines 3-4) */
/* ------------------------------------------------------------------ */

const MatrixMacro: React.FC<{
  t: number;
  opacity: number;
  compressAmt: number;
  lockedMode: number;
}> = ({ t, opacity, compressAmt, lockedMode }) => {
  if (opacity <= 0.01) return null;
  const flexAmp = lerp(14, 4, lockedMode);
  const squishY = 1 - compressAmt * 0.06;
  return (
    <g opacity={opacity} transform={`translate(540, 680) scale(${1 + compressAmt * 0.04}, ${squishY}) translate(-540, -680)`}>
      <rect x={165} y={335} width={750} height={670} rx={48} fill="rgba(7, 13, 28, 0.94)" stroke={lockedMode > 0.5 ? C.crimson : C.amber} strokeWidth={5} />
      {/* Woven golden collagen ropes */}
      {[-180, -60, 60, 180].map((dx, idx) => {
        const phase = t * 3 + idx;
        const x0 = 540 + dx;
        const wave = Math.sin(phase) * flexAmp * (1 - compressAmt * 0.4);
        return (
          <g key={`col${idx}`}>
            <path
              d={`M ${x0} 380 Q ${x0 + 48 + wave} 525 ${x0} 670 Q ${x0 - 48 - wave} 815 ${x0} 960`}
              fill="none"
              stroke="url(#e100Collagen)"
              strokeWidth={22}
              strokeLinecap="round"
            />
            <path
              d={`M ${x0} 380 Q ${x0 - 48 - wave} 525 ${x0} 670 Q ${x0 + 48 + wave} 815 ${x0} 960`}
              fill="none"
              stroke="#fef08a"
              strokeWidth={8}
              strokeLinecap="round"
              opacity={0.75}
            />
          </g>
        );
      })}
      {/* Brittle Calcium-Phosphate Crystals */}
      {[
        [330, 480], [540, 460], [740, 490],
        [420, 670], [660, 670],
        [340, 860], [540, 880], [740, 850],
      ].map(([cx, cy], i) => {
        const jiggle = lockedMode > 0.4 ? Math.sin(t * 28 + i) * 3 * lockedMode : 0;
        return (
          <g key={`cry${i}`} transform={`translate(${cx + jiggle}, ${cy}) rotate(${i * 18})`}>
            <polygon
              points="0,-42 38,-14 24,36 -24,36 -38,-14"
              fill={lockedMode > 0.5 ? C.coral : "url(#e100Crystal)"}
              stroke={C.white}
              strokeWidth={3}
              opacity={0.92}
            />
            <polygon points="0,-42 18,-10 0,12 -18,-10" fill="rgba(255,255,255,0.38)" />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE100: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, sceneDuration, globalTime }) => {
        // Key beat triggers synced to spoken words
        const tPress = at(line, "4,000 N", 1.4);
        const tTwist0 = at(line, "twist", 4.5);
        const tSlice = at(line, "Slice", 0.1);
        const tScatter = at(line, "scatter", 3.3);
        const t170 = at(line, "170 MPa", 2.5);
        const t50 = at(line, "50 MPa", 3.1);
        const tZip = at(line, "zipping", 2.8);
        const tChoose = at(line, "Choose", 0.1);

        // Continuous state across the 8 lines (ending in Line 7 matching Frame 1)
        const loopReset = lineIndex === 7 ? ramp(sceneTime, 0.2, 0.9) : 0;

        // Hydraulic press ram descent (active in Line 0, Line 4, and returning in Line 7)
        const ramDrop =
          lineIndex === 0
            ? lerp(0.55, 0.92, ramp(sceneTime, tPress, 1.2)) * (1 - ramp(sceneTime, tTwist0, 0.3) * 0.3)
            : lineIndex === 4
            ? lerp(0.25, 0.95, ramp(sceneTime, t170, 0.8))
            : lineIndex === 7
            ? lerp(0.15, 0.55, loopReset)
            : 0.08;

        const ramY = lerp(226, 360, ramDrop);
        const sliceOpen =
          lineIndex === 1
            ? ramp(sceneTime, tSlice, 0.6)
            : lineIndex >= 2 && lineIndex <= 6
            ? 1
            : lineIndex === 7
            ? 1 - loopReset
            : 0;

        const trabOpacity =
          lineIndex === 2
            ? ramp(sceneTime, 0.05, 0.45) * (1 - ramp(sceneTime, sceneDuration - 0.4, 0.4))
            : 0;

        const matrixOpacity =
          lineIndex === 3
            ? ramp(sceneTime, 0.05, 0.45)
            : lineIndex === 4
            ? 1 - ramp(sceneTime, sceneDuration - 0.35, 0.35)
            : 0;

        const twistAngle =
          lineIndex === 0 && sceneTime > tTwist0
            ? Math.sin((sceneTime - tTwist0) * 14) * 5 * ramp(sceneTime, tTwist0, 0.2)
            : lineIndex === 5
            ? lerp(0, 7.5, ramp(sceneTime, 0.3, 1.4))
            : lineIndex === 6
            ? 7.5 * (1 - ramp(sceneTime, tZip, 0.6) * 0.4)
            : 0;

        const crackProg =
          lineIndex === 0 && sceneTime > tTwist0 + 0.3
            ? ramp(sceneTime, tTwist0 + 0.3, 0.45)
            : lineIndex === 6
            ? ramp(sceneTime, tZip, 0.85)
            : lineIndex === 7
            ? 1 - ramp(sceneTime, tChoose, 0.5)
            : 0;

        const scaleCueOpacity =
          lineIndex === 0 ? 1 : lineIndex === 7 ? loopReset : 0;

        const steelX = lineIndex === 7 ? lerp(860, 860, loopReset) : 860;
        const steelActive = lineIndex === 7 && sceneTime > at(line, "steel", 3.5) ? 1 : 0;

        const stressGlow =
          lineIndex === 0 && sceneTime > tTwist0
            ? 0.7
            : lineIndex === 5 || lineIndex === 6
            ? 0.85
            : 0;

        // Live force/stress HUD pill (always inside y=170..1150)
        const newtonVal = Math.round(lerp(1800, 4000, ramp(sceneTime, 0.2, 1.8)));
        let hudLabel = `${newtonVal.toLocaleString()} N · PRESS`;
        let hudColor = C.cyan;
        if (lineIndex === 0 && sceneTime > tTwist0) {
          hudLabel = "TWIST SNAP!";
          hudColor = C.crimson;
        } else if (lineIndex === 1) {
          hudLabel = "HOLLOW MARROW TUBE";
          hudColor = C.coral;
        } else if (lineIndex === 2) {
          hudLabel = "TRABECULAE SCATTER";
          hudColor = C.cyan;
        } else if (lineIndex === 3) {
          hudLabel = "COLLAGEN + CRYSTALS";
          hudColor = C.amber;
        } else if (lineIndex === 4) {
          hudLabel = sceneTime > t170 ? "170 MPa · VERTICAL" : "AXIAL LATTICE LOAD";
          hudColor = C.emerald;
        } else if (lineIndex === 5) {
          const mpa = Math.round(lerp(170, 50, ramp(sceneTime, t50 - 0.5, 0.9)));
          hudLabel = `${mpa} MPa · SHEAR DROP`;
          hudColor = C.coral;
        } else if (lineIndex === 6) {
          hudLabel = "SPIRAL FRACTURE";
          hudColor = C.crimson;
        } else if (lineIndex === 7) {
          hudLabel = "BONE vs SOLID STEEL";
          hudColor = C.gold;
        }

        const hudScale = 0.88 + 0.12 * pop(fps, sceneTime, 0.05);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />
            <LabBackdrop stressGlow={stressGlow} />

            {/* Moving Hydraulic Ram Head */}
            <g transform={`translate(540, ${ramY})`}>
              <rect x={-90} y={-200} width={180} height={190} fill="url(#e100PressSteel)" stroke="#64748b" strokeWidth={2} />
              <rect x={-165} y={-10} width={330} height={42} rx={10} fill="url(#e100PressSteel)" stroke={C.cyan} strokeWidth={2.5} />
              <line x1={-130} y1={32} x2={130} y2={32} stroke={C.amber} strokeWidth={4} opacity={ramDrop} />
            </g>

            {/* Scale Reference + Solid Steel Comparison (Frame 1 & Final Loop Frame) */}
            <ScaleAndSteelCue opacity={scaleCueOpacity} steelX={steelX} steelActive={steelActive} />

            {/* Primary 3D Femur Cutaway */}
            {trabOpacity < 0.75 && matrixOpacity < 0.75 && (
              <FemurCutaway
                t={globalTime}
                sliceOpen={sliceOpen}
                twistAngle={twistAngle}
                crackProg={crackProg}
                compressY={ramDrop}
                forceColor={lineIndex >= 5 ? C.crimson : C.cyan}
                flowIntensity={lineIndex === 0 || lineIndex === 4 || lineIndex === 6 || lineIndex === 7 ? 0.95 : 0.35}
              />
            )}

            {/* Macro Cutaway: Honeycomb Trabeculae */}
            <TrabeculaeMacro
              t={globalTime}
              opacity={trabOpacity}
              scatterProg={ramp(sceneTime, tScatter - 0.5, 0.8)}
            />

            {/* Nano Cutaway: Collagen & Crystals */}
            <MatrixMacro
              t={globalTime}
              opacity={matrixOpacity}
              compressAmt={lineIndex === 4 ? ramp(sceneTime, 0.4, 1.0) : 0.15}
              lockedMode={0}
            />

            {/* Top HUD Pill safely inside y=170..1150 */}
            <HudPill x={540} y={248} label={hudLabel} color={hudColor} scale={hudScale} />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e100",
  component: EpisodeE100,
  flags: {},
};

export default def;
