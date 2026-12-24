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
  darkBlood: "#6b1234",
  venous: "#9f1239",
  scarlet: "#ef4444",
  scarletBright: "#fb7185",
  amber: "#f59e0b",
  gold: "#fde047",
  violet: "#c084fc",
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
    <linearGradient id="e102Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="38%" stopColor="#091526" />
      <stop offset="78%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e102Steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="28%" stopColor="#64748b" />
      <stop offset="52%" stopColor="#e2e8f0" />
      <stop offset="78%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e102Glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.28} />
      <stop offset="18%" stopColor="#e0f2fe" stopOpacity={0.14} />
      <stop offset="52%" stopColor="#0f172a" stopOpacity={0.35} />
      <stop offset="86%" stopColor="#bae6fd" stopOpacity={0.18} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.32} />
    </linearGradient>
    <linearGradient id="e102FiberWall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#f8fafc" stopOpacity={0.95} />
      <stop offset="100%" stopColor="#94a3b8" stopOpacity={0.85} />
    </linearGradient>
    <linearGradient id="e102Copper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#78350f" />
      <stop offset="35%" stopColor="#f59e0b" />
      <stop offset="55%" stopColor="#fef08a" />
      <stop offset="100%" stopColor="#92400e" />
    </linearGradient>
    <radialGradient id="e102O2Glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e102BloodGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fda4af" stopOpacity={0.85} />
      <stop offset="48%" stopColor="#ef4444" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e102HeatGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.32} />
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
  const w = Math.max(260, label.length * 15 + 64);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-25}
        width={w}
        height={50}
        rx={25}
        fill="rgba(2, 6, 23, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={8}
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
/* Human Torso & Frozen Deflated Lungs Scale Cue (1-Second Mute Test) */
/* ------------------------------------------------------------------ */

const HumanTorsoScale: React.FC<{ t: number; opacity: number; returnSurge: number }> = ({
  t,
  opacity,
  returnSurge,
}) => {
  if (opacity <= 0.02) return null;
  const heartBeat = 1 + 0.07 * Math.sin(t * 9);
  const pulse = 0.65 + 0.35 * Math.sin(t * 10);

  return (
    <g transform="translate(185, 595)" opacity={opacity}>
      {/* Scale Frame */}
      <rect
        x={-135}
        y={-220}
        width={270}
        height={440}
        rx={30}
        fill="rgba(15, 23, 42, 0.76)"
        stroke="rgba(56, 189, 248, 0.42)"
        strokeWidth={2.5}
      />
      {/* Head & Torso Silhouette */}
      <circle cx={0} cy={-155} r={30} fill="rgba(148, 163, 184, 0.22)" stroke="#94a3b8" strokeWidth={2} />
      <path
        d="M -62 -108 C -80 -75 -84 25 -64 115 L -54 175 L 54 175 L 64 115 C 84 25 80 -75 62 -108 Z"
        fill="rgba(148, 163, 184, 0.14)"
        stroke="#94a3b8"
        strokeWidth={2}
      />
      {/* Trachea */}
      <line x1={0} y1={-122} x2={0} y2={-48} stroke="#64748b" strokeWidth={8} strokeLinecap="round" />

      {/* Frozen, Deflated Lungs (Motionless!) */}
      <g opacity={0.9}>
        <path
          d="M -10 -45 C -38 -42 -52 -5 -48 45 C -46 68 -24 72 -12 52 Z"
          fill="#1e3a5f"
          stroke={C.sky}
          strokeWidth={2.5}
        />
        <path
          d="M 10 -45 C 38 -42 52 -5 48 45 C 46 68 24 72 12 52 Z"
          fill="#1e3a5f"
          stroke={C.sky}
          strokeWidth={2.5}
        />
        {/* Frost / Stasis Lock Marks */}
        <line x1={-36} y1={-10} x2={-22} y2={10} stroke={C.ice} strokeWidth={2} opacity={0.7} />
        <line x1={-22} y1={-10} x2={-36} y2={10} stroke={C.ice} strokeWidth={2} opacity={0.7} />
        <line x1={22} y1={-10} x2={36} y2={10} stroke={C.ice} strokeWidth={2} opacity={0.7} />
        <line x1={36} y1={-10} x2={22} y2={10} stroke={C.ice} strokeWidth={2} opacity={0.7} />
      </g>

      {/* Heart Center */}
      <g transform={`translate(0, 12) scale(${heartBeat})`}>
        <circle cx={0} cy={0} r={18} fill="url(#e102BloodGlow)" opacity={0.7 + 0.3 * returnSurge} />
        <path
          d="M 0 10 C -14 0 -16 -14 -6 -16 C -1 -17 0 -10 0 -10 C 0 -10 1 -17 6 -16 C 16 -14 14 0 0 10 Z"
          fill={returnSurge > 0.3 ? C.scarlet : C.venous}
          stroke="#fda4af"
          strokeWidth={1.5}
        />
      </g>

      {/* Venous Drainage Cannula (Out to Pump) */}
      <path d="M 8 28 C 28 75 60 115 135 125" fill="none" stroke={C.venous} strokeWidth={9} strokeLinecap="round" />
      {/* Arterial Return Cannula (Scarlet In) */}
      <path
        d="M 135 -18 C 68 -18 34 -4 8 6"
        fill="none"
        stroke={C.scarlet}
        strokeWidth={9}
        strokeLinecap="round"
        opacity={0.75 + 0.25 * pulse}
      />

      <text x={0} y={204} textAnchor="middle" fill={C.sky} fontSize={19} fontWeight={900} fontFamily={FONT}>
        FROZEN LUNGS · 0%
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Spinning Centrifugal Blood Pump (5 L/min)                           */
/* ------------------------------------------------------------------ */

const CentrifugalPump: React.FC<{ t: number; speedMult: number }> = ({ t, speedMult }) => {
  const angle = (t * 280 * speedMult) % 360;
  return (
    <g transform="translate(465, 965)">
      {/* Pump Housing */}
      <circle cx={0} cy={0} r={96} fill="#0f172a" stroke="url(#e102Steel)" strokeWidth={10} />
      <circle cx={0} cy={0} r={80} fill="#3b071e" stroke={C.venous} strokeWidth={3} />

      {/* Spinning Polycarbonate Impeller Blades */}
      <g transform={`rotate(${angle})`}>
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            d="M 0 0 Q 28 -18 66 -8 L 62 12 Q 25 2 0 10 Z"
            fill="rgba(226, 232, 240, 0.72)"
            stroke="#f8fafc"
            strokeWidth={1.5}
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx={0} cy={0} r={22} fill="url(#e102Steel)" stroke={C.white} strokeWidth={2} />
      </g>

      {/* Glass Rim Highlight */}
      <path
        d="M -68 -36 A 76 76 0 0 1 56 -52"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <text x={0} y={122} textAnchor="middle" fill={C.scarletBright} fontSize={18} fontWeight={800} fontFamily={FONT}>
        CENTRIFUGAL PUMP
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* ECMO Drum Cutaway: Hollow Polypropylene Fibers + Gas Exchange      */
/* ------------------------------------------------------------------ */

const EcmoDrumCutaway: React.FC<{
  t: number;
  fiberZoom: number;
  gasExchange: number;
  warmth: number;
}> = ({ t, fiberZoom, gasExchange, warmth }) => {
  const fiberCols = [-140, -100, -60, -20, 20, 60, 100, 140];

  return (
    <g transform="translate(690, 620)">
      {/* Top O2 Gas Manifold Cap */}
      <path
        d="M -185 -270 L 185 -270 L 165 -320 L -165 -320 Z"
        fill="url(#e102Steel)"
        stroke="#94a3b8"
        strokeWidth={3}
      />
      {/* 100% O2 Inlet Port */}
      <rect x={-48} y={-370} width={96} height={52} rx={10} fill="#0284c7" stroke={C.cyan} strokeWidth={3} />
      <text x={0} y={-336} textAnchor="middle" fill={C.white} fontSize={20} fontWeight={900} fontFamily={FONT}>
        100% O₂ IN
      </text>

      {/* CO2 Exhaust Vent */}
      <rect x={105} y={-356} width={72} height={38} rx={8} fill="#312e81" stroke={C.violet} strokeWidth={2.5} />
      <text x={141} y={-331} textAnchor="middle" fill={C.violet} fontSize={16} fontWeight={900} fontFamily={FONT}>
        CO₂ OUT
      </text>

      {/* Main Polycarbonate Drum Chamber */}
      <rect
        x={-185}
        y={-270}
        width={370}
        height={480}
        rx={22}
        fill="#2e0718"
        stroke="url(#e102Steel)"
        strokeWidth={6}
      />

      {/* Blood Color Gradient inside Chamber (Dark Bottom -> Scarlet Top/Return) */}
      <rect
        x={-178}
        y={-262}
        width={356}
        height={220}
        rx={12}
        fill={C.scarlet}
        fillOpacity={0.22 + 0.25 * gasExchange}
      />

      {/* Hollow Polypropylene Fiber Bundle */}
      {fiberCols.map((fx, idx) => {
        const flowOffset = ((t * 95 + idx * 35) % 440) - 220;
        return (
          <g key={fx}>
            {/* Outer Fiber Wall */}
            <rect
              x={fx - 10}
              y={-258}
              width={20}
              height={456}
              rx={6}
              fill="url(#e102FiberWall)"
              fillOpacity={0.55 + 0.25 * fiberZoom}
              stroke="#e2e8f0"
              strokeWidth={1.5}
            />
            {/* Inner Hollow Lumen carrying O2 */}
            <rect x={fx - 4} y={-258} width={8} height={456} fill="#082f49" fillOpacity={0.85} />
            {/* Animated O2 Particle streaming down fiber lumen */}
            <circle cx={fx} cy={flowOffset} r={5} fill={C.cyan} />
            <circle cx={fx} cy={flowOffset} r={14} fill="url(#e102O2Glow)" opacity={0.65} />
          </g>
        );
      })}

      {/* Pressure-Gradient Gas Exchange Arrows & Particles (O2 out, CO2 in) */}
      {gasExchange > 0.05 && (
        <g opacity={gasExchange}>
          {[-140, -50, 40, 130].map((py, i) => {
            const phase = (t * 1.9 + i * 0.25) % 1;
            const o2x = lerp(-20, 48, phase);
            const co2x = lerp(65, 20, phase);
            return (
              <g key={py}>
                {/* O2 slamming out into blood */}
                <circle cx={o2x} cy={py} r={16} fill="url(#e102O2Glow)" />
                <circle cx={o2x} cy={py} r={6} fill={C.ice} />
                {/* CO2 stripped into fiber */}
                <circle cx={co2x} cy={py + 26} r={7} fill={C.violet} />
                {/* Newly Oxygenated Scarlet Red Blood Cell */}
                <ellipse
                  cx={o2x + 18}
                  cy={py - 14}
                  rx={12}
                  ry={7}
                  fill={C.scarlet}
                  stroke="#fda4af"
                  strokeWidth={1.5}
                />
              </g>
            );
          })}
        </g>
      )}

      {/* Integrated 37°C Heat Exchanger Coils at Base of Drum */}
      <g transform="translate(0, 145)">
        <rect
          x={-172}
          y={-36}
          width={344}
          height={72}
          rx={14}
          fill="rgba(120, 53, 15, 0.45)"
          stroke={C.amber}
          strokeOpacity={0.4 + 0.55 * warmth}
          strokeWidth={2.5}
        />
        {[-120, -60, 0, 60, 120].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={0} r={28} fill="url(#e102HeatGlow)" opacity={0.3 + 0.7 * warmth} />
            <circle cx={cx} cy={0} r={18} fill="url(#e102Copper)" stroke="#fef08a" strokeWidth={2} />
          </g>
        ))}
        <text x={0} y={56} textAnchor="middle" fill={C.gold} fontSize={18} fontWeight={900} fontFamily={FONT}>
          HEAT EXCHANGER · 37°C
        </text>
      </g>

      {/* Bottom Steel Endcap */}
      <path
        d="M -185 210 L 185 210 L 165 256 L -165 256 Z"
        fill="url(#e102Steel)"
        stroke="#94a3b8"
        strokeWidth={3}
      />

      {/* Glass Shell Specular Overlay */}
      <rect x={-185} y={-270} width={370} height={480} rx={22} fill="url(#e102Glass)" pointerEvents="none" />
      <rect x={-155} y={-250} width={18} height={440} rx={9} fill="#ffffff" fillOpacity={0.14} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Animated Blood Flow Tubes (Drainage & Return Circuit)              */
/* ------------------------------------------------------------------ */

const CircuitTubes: React.FC<{ t: number; returnSurge: number }> = ({ t, returnSurge }) => {
  const venousDots = [0, 1, 2, 3, 4];
  const arterialDots = [0, 1, 2, 3, 4];

  return (
    <g>
      {/* Venous Drainage Tube: Torso -> Pump -> ECMO Bottom */}
      <path
        d="M 320 720 C 375 745 365 965 385 965"
        fill="none"
        stroke="#1e293b"
        strokeWidth={28}
        strokeLinecap="round"
      />
      <path
        d="M 320 720 C 375 745 365 965 385 965"
        fill="none"
        stroke={C.darkBlood}
        strokeWidth={18}
        strokeLinecap="round"
      />
      <path
        d="M 555 965 C 625 965 690 935 690 876"
        fill="none"
        stroke="#1e293b"
        strokeWidth={28}
        strokeLinecap="round"
      />
      <path
        d="M 555 965 C 625 965 690 935 690 876"
        fill="none"
        stroke={C.venous}
        strokeWidth={18}
        strokeLinecap="round"
      />

      {/* Arterial Return Tube: ECMO Top-Left -> Chest */}
      <path
        d="M 505 415 C 430 415 390 577 320 577"
        fill="none"
        stroke="#1e293b"
        strokeWidth={28}
        strokeLinecap="round"
      />
      <path
        d="M 505 415 C 430 415 390 577 320 577"
        fill="none"
        stroke={C.scarlet}
        strokeWidth={18 + 4 * returnSurge}
        strokeLinecap="round"
      />

      {/* Animated Venous Blood Particles */}
      {venousDots.map((d) => {
        const u = (t * 0.65 + d * 0.2) % 1;
        const px = lerp(555, 690, u);
        const py = lerp(965, 882, u * u);
        return <circle key={`v-${d}`} cx={px} cy={py} r={6} fill="#fda4af" fillOpacity={0.5} />;
      })}

      {/* Animated Oxygenated Scarlet Blood Particles */}
      {arterialDots.map((d) => {
        const u = (t * (0.7 + 0.35 * returnSurge) + d * 0.2) % 1;
        const px = lerp(505, 320, u);
        const py = lerp(415, 577, u);
        return (
          <g key={`a-${d}`}>
            <circle cx={px} cy={py} r={14} fill="url(#e102BloodGlow)" opacity={0.55 + 0.45 * returnSurge} />
            <circle cx={px} cy={py} r={6} fill="#fecdd3" />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE102: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, sceneDuration, globalTime, neon }) => {
        const accent = neon ? "#22d3ee" : C.sky;

        // Word-synced triggers
        const t5L = at(line, "5 L", 0.7);
        const t100 = at(line, "100%", 3.5);
        const tCO2 = at(line, "CO2", 4.2);
        const tInflate = at(line, "inflate", 1.1);
        const t37C = at(line, "37°C", 0.7);

        // Seamless Frame-0 Loop interpolation on final line
        const loopBack = lineIndex === 6 ? ramp(sceneTime, Math.max(0.5, sceneDuration - 1.35), 1.35) : 0;

        // Continuous Camera Evolution inside Safe Art Zone (y=160..1180)
        const camScale =
          lineIndex === 0
            ? 1.0
            : lineIndex === 1
            ? lerp(1.0, 1.14, ramp(sceneTime, 0.2, 0.7))
            : lineIndex === 2
            ? lerp(1.14, 1.26, ramp(sceneTime, 0.2, 0.7))
            : lineIndex === 3
            ? lerp(1.26, 1.34, ramp(sceneTime, 0.2, 0.6))
            : lineIndex === 4
            ? lerp(1.34, 1.04, ramp(sceneTime, 0.1, 0.6))
            : lineIndex === 5
            ? lerp(1.04, 1.12, ramp(sceneTime, 0.2, 0.6))
            : lerp(1.12, 1.0, loopBack);

        const camX =
          lineIndex === 1
            ? -20
            : lineIndex === 2 || lineIndex === 3
            ? -145
            : lineIndex === 5
            ? -60
            : lerp(-60, 0, loopBack);

        const camY =
          lineIndex === 1
            ? -140
            : lineIndex === 2 || lineIndex === 3
            ? 25
            : lineIndex === 5
            ? -40
            : lerp(-40, 0, loopBack);

        const torsoOpacity =
          lineIndex === 0 || lineIndex === 4
            ? 1
            : lineIndex === 6
            ? lerp(0.55, 1.0, loopBack)
            : lineIndex === 5
            ? 0.75
            : 0.2;

        const speedMult = lineIndex === 1 ? 1.55 : lineIndex === 5 ? 1.35 : 1.0;
        const fiberZoom = lineIndex === 2 || lineIndex === 3 ? 1 : 0.35;
        const gasExchange = lineIndex >= 2 && lineIndex <= 4 ? 1 : lineIndex === 6 ? lerp(0.85, 0.5, loopBack) : 0.45;
        const warmth = lineIndex === 5 ? 1 : lineIndex === 6 ? lerp(0.9, 0.3, loopBack) : 0.25;
        const returnSurge = lineIndex === 5 ? 1 : lineIndex === 6 ? lerp(0.9, 0.4, loopBack) : 0.35;

        // Top HUD Metric Pill synced to spoken keywords
        const hudConfig: Record<number, { label: string; color: string; trig: number }> = {
          0: { label: "ECMO BYPASS · OUTSIDE CHEST", color: accent, trig: 0 },
          1: { label: "DRAINAGE: 5 L / MIN", color: C.scarletBright, trig: t5L },
          2: { label: "100% O₂ · HOLLOW FIBERS", color: C.cyan, trig: t100 },
          3: { label: "O₂ IN · CO₂ STRIPPED", color: C.violet, trig: tCO2 },
          4: { label: "0% LUNG INFLATION", color: C.sky, trig: tInflate },
          5: { label: "WARMED: 37°C SCARLET", color: C.amber, trig: t37C },
          6: { label: loopBack > 0.6 ? "ECMO BYPASS · OUTSIDE CHEST" : "REST LUNGS OR FORCE?", color: accent, trig: 0.2 },
        };
        const hud = hudConfig[lineIndex] ?? hudConfig[0];
        const hudScale = lineIndex === 0 ? 1 : 0.92 + 0.08 * pop(fps, sceneTime, hud.trig);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />

            {/* Full-Bleed Dark Clinical Backdrop (0..1920) */}
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e102Bg)" />

            {/* Subtle Medical Telemetry Grid */}
            <g opacity={0.1}>
              {[240, 420, 600, 780, 960, 1140].map((gy) => (
                <line key={gy} x1={40} y1={gy} x2={1040} y2={gy} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[180, 360, 540, 720, 900].map((gx) => (
                <line key={gx} x1={gx} y1={140} x2={gx} y2={1200} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Environment (Framed inside y=160..1180) */}
            <g transform={`translate(${540 + camX}, ${660 + camY}) scale(${camScale}) translate(-540, -660)`}>
              <CircuitTubes t={globalTime} returnSurge={returnSurge} />
              <HumanTorsoScale t={globalTime} opacity={torsoOpacity} returnSurge={returnSurge} />
              <CentrifugalPump t={globalTime} speedMult={speedMult} />
              <EcmoDrumCutaway
                t={globalTime}
                fiberZoom={fiberZoom}
                gasExchange={gasExchange}
                warmth={warmth}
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
  id: "e102",
  component: EpisodeE102,
  flags: {},
};

export default def;
