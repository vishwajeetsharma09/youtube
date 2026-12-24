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
  pink: "#f472b6",
  crimson: "#f43f5e",
  amber: "#f59e0b",
  gold: "#fbbf24",
  emerald: "#34d399",
  indigo: "#818cf8",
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
    <linearGradient id="e109Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#030712" />
      <stop offset="35%" stopColor="#091124" />
      <stop offset="72%" stopColor="#14091b" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e109Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="42%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e109DartFluid" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#34d399" />
      <stop offset="55%" stopColor="#22d3ee" />
      <stop offset="100%" stopColor="#0284c7" />
    </linearGradient>
    <linearGradient id="e109Skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#d97757" />
      <stop offset="28%" stopColor="#9f3a38" />
      <stop offset="68%" stopColor="#5c1623" />
      <stop offset="100%" stopColor="#2b0914" />
    </linearGradient>
    <linearGradient id="e109Vessel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#450a0a" />
      <stop offset="50%" stopColor="#881337" />
      <stop offset="100%" stopColor="#3b0718" />
    </linearGradient>
    <linearGradient id="e109Membrane" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.55} />
      <stop offset="50%" stopColor="#1e293b" stopOpacity={0.92} />
      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.65} />
    </linearGradient>
    <linearGradient id="e109GabaPort" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="45%" stopColor="#38bdf8" />
      <stop offset="100%" stopColor="#1e3a8a" />
    </linearGradient>
    <linearGradient id="e109Muscle" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fb7185" />
      <stop offset="55%" stopColor="#be123c" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <radialGradient id="e109CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="40%" stopColor="#22d3ee" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e109PinkGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fbcfe8" stopOpacity={0.92} />
      <stop offset="42%" stopColor="#f43f5e" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e109GoldGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f59e0b" stopOpacity={0.45} />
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
  const w = Math.max(330, label.length * 14.6 + 68);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-26}
        width={w}
        height={52}
        rx={26}
        fill="rgba(3, 7, 18, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={24}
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
/* 1. Macro Barbed Dart + Skin Cutaway + Scale Ruler (Hook & Loop)    */
/* ------------------------------------------------------------------ */

const DartAndSkinCutaway: React.FC<{
  t: number;
  pierceAmt: number;
  injectAmt: number;
  opacity: number;
}> = ({ t, pierceAmt, injectAmt, opacity }) => {
  if (opacity <= 0.01) return null;
  const dartSlide = lerp(-90, 22, pierceAmt);
  const plungerX = lerp(0, 72, injectAmt);

  return (
    <g opacity={opacity}>
      {/* Familiar Human Forearm / Scale Silhouette on Left */}
      <g transform="translate(86, 330)" opacity={0.85}>
        <path
          d="M 10 380 C 6 240 22 140 52 70 C 72 22 108 18 124 58 C 138 92 126 170 112 245 L 106 380 Z"
          fill="rgba(30, 41, 59, 0.72)"
          stroke={C.sky}
          strokeWidth={2.5}
        />
        {/* Millimeter Scale Ruler */}
        <g transform="translate(144, 40)">
          <rect x={0} y={0} width={34} height={310} rx={6} fill="rgba(15, 23, 42, 0.9)" stroke={C.cyan} strokeWidth={2} />
          {Array.from({ length: 13 }).map((_, i) => (
            <line
              key={i}
              x1={0}
              y1={20 + i * 22}
              x2={i % 3 === 0 ? 22 : 12}
              y2={20 + i * 22}
              stroke={i % 3 === 0 ? C.cyan : C.slate}
              strokeWidth={i % 3 === 0 ? 2.5 : 1.5}
            />
          ))}
          <text x={17} y={336} textAnchor="middle" fontFamily={FONT} fontSize={18} fontWeight={800} fill={C.cyan}>
            50mm
          </text>
        </g>
      </g>

      {/* Layered 3D Skin & Capillary Cutaway Block */}
      <g transform="translate(340, 430)">
        <path
          d="M 0 110 C 120 88 260 95 360 112 L 360 510 L 0 510 Z"
          fill="url(#e109Skin)"
          stroke="#fb923c"
          strokeWidth={3}
        />
        {/* Epidermis / Dermis Strata Lines */}
        <path d="M 0 155 C 120 138 260 142 360 158" fill="none" stroke="#fdba74" strokeWidth={3} opacity={0.65} />
        <path d="M 0 245 C 130 228 250 235 360 250" fill="none" stroke="#f43f5e" strokeWidth={2.5} opacity={0.5} />

        {/* Bloodstream Capillary Channel inside Dermis */}
        <path
          d="M 0 350 C 120 330 220 385 360 360 L 360 445 C 220 470 120 415 0 435 Z"
          fill="url(#e109Vessel)"
          stroke={C.crimson}
          strokeWidth={3}
        />
        {/* Animated Red Blood Cells + Sedative Molecules in Capillary */}
        {Array.from({ length: 7 }).map((_, i) => {
          const u = ((t * 0.42 + i / 7) % 1);
          const bx = lerp(24, 340, u);
          const by = 392 + Math.sin(u * Math.PI * 2) * 18;
          return (
            <g key={i}>
              <ellipse cx={bx} cy={by} rx={18} ry={11} fill="#e11d48" stroke="#fda4af" strokeWidth={1.5} />
              {injectAmt > 0.15 && (
                <circle
                  cx={bx + 14}
                  cy={by - 12}
                  r={7}
                  fill={C.emerald}
                  stroke={C.ice}
                  strokeWidth={1.5}
                  opacity={injectAmt}
                />
              )}
            </g>
          );
        })}
      </g>

      {/* Hero 3D Barbed Tranquilizer Dart Piercing Skin */}
      <g transform={`translate(${188 + dartSlide}, 470) rotate(28)`}>
        {/* Stabilizer Fins */}
        <polygon points="-90,-24 -40,-6 -40,-38" fill={C.crimson} stroke="#fda4af" strokeWidth={2} />
        <polygon points="-90,24 -40,6 -40,38" fill={C.crimson} stroke="#fda4af" strokeWidth={2} />
        {/* Pressurized Glass Sedative Barrel */}
        <rect x={-45} y={-24} width={165} height={48} rx={12} fill="rgba(15, 23, 42, 0.88)" stroke="url(#e109Steel)" strokeWidth={4} />
        <rect
          x={-34 + plungerX}
          y={-15}
          width={Math.max(18, 140 - plungerX)}
          height={30}
          rx={8}
          fill="url(#e109DartFluid)"
        />
        {/* Plunger Piston */}
        <rect x={-42 + plungerX} y={-17} width={14} height={34} rx={4} fill="url(#e109Steel)" />
        {/* Specular Glass Highlight */}
        <line x1={-32} y1={-16} x2={108} y2={-16} stroke={C.white} strokeWidth={3} opacity={0.45} />
        {/* Steel Collar */}
        <rect x={120} y={-14} width={28} height={28} rx={5} fill="url(#e109Steel)" />
        {/* Machined Needle + Dual Retaining Barbs */}
        <path
          d="M 148 -6 L 285 -3 L 315 0 L 285 3 L 148 6 Z"
          fill="url(#e109Steel)"
          stroke={C.white}
          strokeWidth={1.2}
        />
        <polygon points="248,-5 224,-19 236,-5" fill={C.ice} />
        <polygon points="248,5 224,19 236,5" fill={C.ice} />
        {/* Sedative Jet Spray from Needle Tip */}
        {injectAmt > 0.05 && (
          <g opacity={injectAmt}>
            <circle cx={328} cy={0} r={34} fill="url(#e109CyanGlow)" />
            {[0, 1, 2, 3].map((k) => {
              const p = ((t * 1.4 + k * 0.25) % 1);
              return (
                <circle
                  key={k}
                  cx={318 + p * 54}
                  cy={(k - 1.5) * 9 * p}
                  r={5.5 - p * 2}
                  fill={C.cyan}
                />
              );
            })}
          </g>
        )}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 2. 20nm Synapse + GABA-A Chloride Gate + -70mV Wall Cutaway        */
/* ------------------------------------------------------------------ */

const SynapseAndGabaCutaway: React.FC<{
  t: number;
  gateOpen: number;
  floodAmt: number;
  spikeSlam: number;
  opacity: number;
}> = ({ t, gateOpen, floodAmt, spikeSlam, opacity }) => {
  if (opacity <= 0.01) return null;

  const poreHalf = lerp(4, 24, gateOpen);
  const wallGlow = clamp01(floodAmt);
  const spikePhase = (t * 0.85) % 1;
  const spikeY = lerp(240, 625, spikePhase);

  return (
    <g opacity={opacity}>
      {/* Upper Presynaptic Axon Bulb */}
      <path
        d="M 220 210 C 220 390 280 510 540 510 C 800 510 860 390 860 210 Z"
        fill="rgba(30, 41, 59, 0.86)"
        stroke={C.sky}
        strokeWidth={4}
      />
      <ellipse cx={540} cy={430} rx={210} ry={58} fill="url(#e109CyanGlow)" opacity={0.28} />

      {/* 20nm Synaptic Cleft Dimension Bracket */}
      <g transform="translate(880, 510)">
        <line x1={0} y1={0} x2={0} y2={135} stroke={C.cyan} strokeWidth={3} />
        <line x1={-14} y1={0} x2={14} y2={0} stroke={C.cyan} strokeWidth={3} />
        <line x1={-14} y1={135} x2={14} y2={135} stroke={C.cyan} strokeWidth={3} />
        <text x={24} y={76} fontFamily={FONT} fontSize={28} fontWeight={900} fill={C.cyan}>
          20 nm
        </text>
      </g>

      {/* Postsynaptic Neuron Membrane + Hyperpolarized Interior */}
      <path
        d="M 80 645 L 1000 645 L 1000 1070 L 80 1070 Z"
        fill={wallGlow > 0.2 ? "rgba(30, 27, 75, 0.92)" : "rgba(15, 23, 42, 0.92)"}
        stroke={wallGlow > 0.3 ? C.cyan : C.indigo}
        strokeWidth={4}
      />
      {/* Membrane Lipid Bilayer Band */}
      <rect x={80} y={635} width={920} height={64} fill="url(#e109Membrane)" />
      {wallGlow > 0.15 && (
        <rect
          x={90}
          y={635}
          width={900}
          height={64}
          fill={C.cyan}
          opacity={0.28 * wallGlow}
        />
      )}

      {/* Three 3D GABA-A Chloride Receptor Barrel Ports */}
      {[290, 540, 790].map((cx, idx) => (
        <g key={cx} transform={`translate(${cx}, 667)`}>
          {/* Left & Right Protein Subunits */}
          <rect
            x={-48 - (poreHalf - 4) * 0.5}
            y={-52}
            width={42}
            height={104}
            rx={16}
            fill="url(#e109GabaPort)"
            stroke={C.ice}
            strokeWidth={2}
          />
          <rect
            x={6 + (poreHalf - 4) * 0.5}
            y={-52}
            width={42}
            height={104}
            rx={16}
            fill="url(#e109GabaPort)"
            stroke={C.ice}
            strokeWidth={2}
          />
          {/* Central Chloride Channel Bore */}
          <rect
            x={-poreHalf}
            y={-48}
            width={poreHalf * 2}
            height={96}
            rx={6}
            fill="#020617"
            stroke={gateOpen > 0.3 ? C.cyan : C.slate}
            strokeWidth={2}
          />
          {/* Sedative Molecule Jammed in Side Allosteric Pocket */}
          {gateOpen > 0.05 && (
            <g transform={`translate(${-56 - (1 - gateOpen) * 40}, ${-42 - (1 - gateOpen) * 55}) rotate(-18)`} opacity={gateOpen}>
              <circle cx={0} cy={0} r={22} fill="url(#e109CyanGlow)" />
              <polygon points="-14,-6 0,-15 14,-6 14,8 0,15 -14,8" fill={C.emerald} stroke={C.white} strokeWidth={2} />
            </g>
          )}
          {/* Chloride Ions (Cl-) Flooding Inward */}
          {floodAmt > 0.05 &&
            [0, 1, 2, 3].map((j) => {
              const p = (t * 0.95 + idx * 0.21 + j * 0.25) % 1;
              const iy = lerp(-75, 290, p);
              const ix = Math.sin(p * 6 + j) * 14;
              return (
                <g key={j} transform={`translate(${ix}, ${iy})`} opacity={floodAmt * (1 - p * 0.25)}>
                  <circle cx={0} cy={0} r={16} fill="url(#e109CyanGlow)" />
                  <circle cx={0} cy={0} r={10} fill={C.cyan} stroke={C.white} strokeWidth={1.5} />
                  <text x={0} y={4} textAnchor="middle" fontFamily={FONT} fontSize={12} fontWeight={900} fill="#020617">
                    Cl⁻
                  </text>
                </g>
              );
            })}
        </g>
      ))}

      {/* Incoming Electrical Action-Potential Spikes Slamming the Chemical Wall */}
      {spikeSlam > 0.05 && (
        <g opacity={spikeSlam}>
          {[360, 540, 720].map((sx, idx) => {
            const p = (t * 1.15 + idx * 0.33) % 1;
            const y = lerp(240, 622, p);
            const isImpact = p > 0.82;
            return (
              <g key={sx} transform={`translate(${sx}, ${isImpact ? 622 : y})`}>
                <circle cx={0} cy={0} r={isImpact ? 58 : 34} fill="url(#e109GoldGlow)" />
                <polygon
                  points="0,-28 14,-4 4,-4 16,24 -12,2 -2,2"
                  fill={C.gold}
                  stroke={C.white}
                  strokeWidth={2}
                />
                {isImpact && (
                  <g stroke={C.amber} strokeWidth={3} opacity={0.9}>
                    <line x1={-36} y1={-8} x2={-62} y2={-26} />
                    <line x1={36} y1={-8} x2={62} y2={-26} />
                    <line x1={0} y1={-14} x2={0} y2={-48} />
                  </g>
                )}
              </g>
            );
          })}
          {/* Chemical Wall Shield Bar */}
          <rect x={130} y={626} width={820} height={14} rx={7} fill={C.cyan} opacity={0.85} />
          <circle cx={540} cy={spikeY * 0 + 633} r={28} fill="url(#e109CyanGlow)" opacity={0.4} />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* 3. Thalamus Relay & Cortex Network + Muscle Comparison             */
/* ------------------------------------------------------------------ */

const ThalamusCortexNetwork: React.FC<{
  t: number;
  scrambleAmt: number;
  muscleCompare: number;
  opacity: number;
}> = ({ t, scrambleAmt, muscleCompare, opacity }) => {
  if (opacity <= 0.01) return null;

  const nodes = [
    { x: 250, y: 360, label: "SENSORY" },
    { x: 830, y: 360, label: "MOTOR" },
    { x: 230, y: 880, label: "VISUAL" },
    { x: 850, y: 880, label: "CORTEX" },
  ];

  return (
    <g opacity={opacity}>
      {/* Translucent Brain / Cortex Silhouette */}
      <path
        d="M 540 240 C 310 240 160 390 160 590 C 160 775 280 940 540 940 C 800 940 920 775 920 590 C 920 390 770 240 540 240 Z"
        fill="rgba(15, 23, 42, 0.72)"
        stroke={scrambleAmt > 0.35 ? C.pink : C.cyan}
        strokeWidth={3.5}
      />

      {/* Relay Pathways: Active Cyan -> Scrambled Broken Pink */}
      {nodes.map((n, i) => {
        const broken = scrambleAmt > 0.35;
        const pulse = (t * 1.1 + i * 0.25) % 1;
        const px = lerp(540, n.x, pulse);
        const py = lerp(610, n.y, pulse);
        return (
          <g key={n.label}>
            <line
              x1={540}
              y1={610}
              x2={n.x}
              y2={n.y}
              stroke={broken ? C.crimson : C.cyan}
              strokeWidth={broken ? 4 : 6}
              strokeDasharray={broken ? "14 16" : undefined}
              opacity={broken ? 0.55 : 0.85}
            />
            {!broken && (
              <circle cx={px} cy={py} r={14} fill={C.ice} />
            )}
            {/* Cortex Region Node */}
            <circle
              cx={n.x}
              cy={n.y}
              r={58}
              fill={broken ? "rgba(30, 41, 59, 0.9)" : "rgba(8, 51, 68, 0.92)"}
              stroke={broken ? C.slate : C.cyan}
              strokeWidth={3.5}
            />
            <text
              x={n.x}
              y={n.y + 8}
              textAnchor="middle"
              fontFamily={FONT}
              fontSize={20}
              fontWeight={800}
              fill={broken ? C.slate : C.white}
            >
              {n.label}
            </text>
          </g>
        );
      })}

      {/* Central Thalamus Relay Hub */}
      <g transform="translate(540, 610)">
        <circle cx={0} cy={0} r={126} fill={scrambleAmt > 0.3 ? "url(#e109PinkGlow)" : "url(#e109CyanGlow)"} />
        <ellipse
          cx={0}
          cy={0}
          rx={84}
          ry={64}
          fill="#0f172a"
          stroke={scrambleAmt > 0.3 ? C.crimson : C.cyan}
          strokeWidth={5}
        />
        {/* Scrambled Static Arcs inside Thalamus */}
        {scrambleAmt > 0.2 && (
          <path
            d={`M -54 ${Math.sin(t * 22) * 14} L -22 ${Math.cos(t * 28) * 20} L 12 ${Math.sin(t * 25) * 18} L 54 ${Math.cos(t * 19) * 14}`}
            fill="none"
            stroke={C.amber}
            strokeWidth={4}
            opacity={scrambleAmt}
          />
        )}
        <text x={0} y={8} textAnchor="middle" fontFamily={FONT} fontSize={24} fontWeight={900} fill={C.white}>
          THALAMUS
        </text>
      </g>

      {/* Muscle Fiber Freeze Comparison Overlay (Line 6) */}
      {muscleCompare > 0.05 && (
        <g transform={`translate(765, 640) scale(${0.85 + 0.15 * muscleCompare})`} opacity={muscleCompare}>
          <rect x={-165} y={-150} width={330} height={300} rx={28} fill="rgba(15, 23, 42, 0.94)" stroke={C.crimson} strokeWidth={4} />
          {[0, 1, 2, 3].map((row) => (
            <rect
              key={row}
              x={-125}
              y={-95 + row * 46}
              width={250}
              height={28}
              rx={14}
              fill="url(#e109Muscle)"
              stroke="#fda4af"
              strokeWidth={1.5}
            />
          ))}
          <text x={0} y={118} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={900} fill={C.crimson}>
            MUSCLE FREEZE?
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE109: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, sceneDuration, globalTime }) => {
        const tPierces = at(line, "pierces", 0.9);
        const tMinutes = at(line, "minutes", 3.5);
        const t20nm = at(line, "20nm", 3.8);
        const tGaba = at(line, "GABA", 0.6);
        const tOpen = at(line, "open", 4.4);
        const tFlood = at(line, "flood", 1.5);
        const t70mV = at(line, "-70mV", 4.5);
        const tSlam = at(line, "slam", 1.8);
        const tScrambles = at(line, "scrambles", 1.2);
        const tFreeze = at(line, "freeze", 2.9);

        const loopBack =
          lineIndex === 6
            ? ramp(sceneTime, Math.max(0.5, sceneDuration - 1.35), 1.15)
            : 0;

        // Continuous Camera Evolution
        const camScale =
          lineIndex === 0
            ? lerp(1.0, 1.04, ramp(sceneTime, tMinutes, 2.0))
            : lineIndex === 1
            ? lerp(0.96, 1.06, ramp(sceneTime, 0, 3.2))
            : lineIndex === 2 || lineIndex === 3
            ? 1.06
            : lineIndex === 4
            ? 1.03
            : lineIndex === 5
            ? 0.98
            : lerp(0.96, 1.0, loopBack);

        // Layer Crossfades across the single continuous macro stage
        const dartOpacity =
          lineIndex === 0
            ? 1
            : lineIndex === 1
            ? 1 - ramp(sceneTime, 0.2, 1.2)
            : lineIndex === 6
            ? loopBack
            : 0;

        const synapseOpacity =
          lineIndex === 1
            ? ramp(sceneTime, 0.3, 1.2)
            : lineIndex >= 2 && lineIndex <= 4
            ? 1
            : lineIndex === 5
            ? 1 - ramp(sceneTime, 0, 0.7)
            : 0;

        const thalamusOpacity =
          lineIndex === 0
            ? 0.38
            : lineIndex === 5
            ? ramp(sceneTime, 0.1, 0.8)
            : lineIndex === 6
            ? 1 - loopBack * 0.62
            : 0;

        const pierceAmt = lineIndex === 0 ? ramp(sceneTime, tPierces - 0.85, 1.1) : 1;
        const injectAmt = lineIndex === 0 ? ramp(sceneTime, tPierces + 0.3, 1.4) : 1;

        const gateOpen =
          lineIndex === 2
            ? ramp(sceneTime, tGaba, 1.8)
            : lineIndex >= 3 && lineIndex <= 4
            ? 1
            : 0;

        const floodAmt =
          lineIndex === 3
            ? ramp(sceneTime, tFlood - 0.5, 1.6)
            : lineIndex === 4
            ? 1
            : 0;

        const spikeSlam = lineIndex === 4 ? ramp(sceneTime, tSlam - 0.9, 1.0) : 0;

        const scrambleAmt =
          lineIndex === 0
            ? 0
            : lineIndex === 5
            ? ramp(sceneTime, tScrambles - 0.4, 1.4)
            : lineIndex === 6
            ? 1 - loopBack
            : 0;

        const muscleCompare =
          lineIndex === 6 ? ramp(sceneTime, tFreeze - 0.6, 0.6) * (1 - loopBack) : 0;

        const mvValue =
          lineIndex === 3
            ? Math.round(lerp(-55, -78, ramp(sceneTime, t70mV - 1.2, 1.6)))
            : lineIndex === 4
            ? -78
            : -55;

        const hudMap: Record<number, { label: string; color: string }> = {
          0: { label: "BARBED DART · NEURONS LIVE", color: C.cyan },
          1: { label: "BLOODSTREAM → 20 nm SYNAPSE", color: C.emerald },
          2: { label: "GABA PORTS JAMMED OPEN", color: C.cyan },
          3: { label: "CHLORIDE FLOOD · HYPERPOLARIZED", color: C.sky },
          4: { label: "SPIKES BLOCKED AT WALL", color: C.amber },
          5: { label: "THALAMUS RELAY SCRAMBLED", color: C.crimson },
          6: { label: "BRAIN RELAY VS MUSCLE FREEZE", color: C.cyan },
        };
        const hud = hudMap[lineIndex] ?? hudMap[0];
        const hudScale = 0.88 + 0.12 * pop(fps, sceneTime, 0.04);

        return (
          <svg viewBox="0 0 1080 1920" style={{ width: "100%", height: "100%", display: "block" }}>
            <SharedDefs />
            <rect width={1080} height={1920} fill="url(#e109Bg)" />

            {/* Subtle Technical Depth Grid inside Safe Art Zone */}
            <g opacity={0.07} stroke={C.cyan} strokeWidth={1.5}>
              {[280, 460, 640, 820, 1000].map((y) => (
                <line key={y} x1={40} y1={y} x2={1040} y2={y} />
              ))}
              {[180, 360, 540, 720, 900].map((x) => (
                <line key={x} x1={x} y1={180} x2={x} y2={1120} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Macro Environment (y=160..1180) */}
            <g transform={`translate(540, 640) scale(${camScale}) translate(-540, -640)`}>
              {/* Background Thalamus Network (visible in Line 0 hook + Lines 5-6) */}
              <g
                transform={
                  lineIndex === 0 || (lineIndex === 6 && loopBack > 0.2)
                    ? "translate(490, 195) scale(0.56)"
                    : undefined
                }
              >
                <ThalamusCortexNetwork
                  t={globalTime}
                  scrambleAmt={scrambleAmt}
                  muscleCompare={muscleCompare}
                  opacity={thalamusOpacity}
                />
              </g>

              <DartAndSkinCutaway
                t={globalTime}
                pierceAmt={pierceAmt}
                injectAmt={injectAmt}
                opacity={dartOpacity}
              />

              <SynapseAndGabaCutaway
                t={globalTime}
                gateOpen={gateOpen}
                floodAmt={floodAmt}
                spikeSlam={spikeSlam}
                opacity={synapseOpacity}
              />
            </g>

            {/* Top HUD Pill inside Safe Art Zone (y=210) */}
            <HudPill x={540} y={210} label={hud.label} color={hud.color} scale={hudScale} />

            {/* Bottom Live Counter Pills (y=1110, inside safe art zone) */}
            {lineIndex === 1 && ramp(sceneTime, t20nm - 1.2, 0.8) > 0.1 && (
              <HudPill x={540} y={1110} label="SYNAPTIC GAP: 20 nm" color={C.emerald} />
            )}
            {(lineIndex === 3 || lineIndex === 4) && (
              <HudPill
                x={540}
                y={1110}
                label={`MEMBRANE VOLTAGE: ${mvValue} mV`}
                color={mvValue <= -70 ? C.cyan : C.amber}
              />
            )}
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e109",
  component: EpisodeE109,
  flags: { neon: true },
};

export default def;
