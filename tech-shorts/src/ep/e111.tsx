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
/* Shared Gradients & Glows (NO <filter> / <feGaussianBlur>)          */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e111SkyBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="32%" stopColor="#0c1b3a" />
      <stop offset="68%" stopColor="#172554" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e111JetSteel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="40%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e111CockpitDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e111CanopyGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#bae6fd" stopOpacity={0.48} />
      <stop offset="45%" stopColor="#38bdf8" stopOpacity={0.18} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.38} />
    </linearGradient>
    <linearGradient id="e111RocketPlume" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fef9c3" />
      <stop offset="35%" stopColor="#fbbf24" />
      <stop offset="75%" stopColor="#f97316" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e111Bone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="52%" stopColor="#cbd5e1" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <linearGradient id="e111DiscFluid" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0284c7" />
      <stop offset="50%" stopColor="#22d3ee" />
      <stop offset="100%" stopColor="#0369a1" />
    </linearGradient>
    <linearGradient id="e111DiscCrit" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#be123c" />
      <stop offset="50%" stopColor="#fb7185" />
      <stop offset="100%" stopColor="#9f1239" />
    </linearGradient>
    <radialGradient id="e111AmberGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef3c7" stopOpacity={0.95} />
      <stop offset="42%" stopColor="#f59e0b" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e111CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e111RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.92} />
      <stop offset="42%" stopColor="#f43f5e" stopOpacity={0.44} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 14.8 + 64);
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
/* Stage 1 & Loop: Jet Cockpit Cutaway + Ejection Seat + Scale Ruler  */
/* ------------------------------------------------------------------ */

const JetCockpitAndSeat: React.FC<{
  t: number;
  canopyBlow: number;
  rocketThrust: number;
  seatLift: number;
  tailWarn: number;
  spineCompress: number;
  opacity: number;
}> = ({ t, canopyBlow, rocketThrust, seatLift, tailWarn, spineCompress, opacity }) => {
  if (opacity <= 0.01) return null;
  const jetShakeY = Math.sin(t * 28) * (1.5 + rocketThrust * 3.5);
  const canopyY = -canopyBlow * 280;
  const canopyRot = -canopyBlow * 26;
  const seatY = -seatLift * 140;
  const plumeLen = 90 + rocketThrust * 210 + Math.sin(t * 45) * 18;

  return (
    <g opacity={opacity} transform={`translate(0, ${jetShakeY})`}>
      {/* High-altitude horizon arc & speed streaks */}
      <path d="M -60 950 Q 540 870 1140 950" fill="none" stroke={C.sky} strokeWidth={2.5} opacity={0.28} />
      {[0, 1, 2, 3].map((i) => {
        const sx = ((i * 310 + t * 520) % 1300) - 180;
        const sy = 360 + i * 165;
        return (
          <line
            key={i}
            x1={sx}
            y1={sy}
            x2={sx + 160}
            y2={sy}
            stroke={C.ice}
            strokeWidth={2}
            opacity={0.18}
          />
        );
      })}

      {/* Fighter Jet Fuselage & Tailfin Cutaway */}
      <g transform="translate(0, 40)">
        {/* Tailfin with strike danger zone */}
        <path
          d="M 110 730 L 210 470 L 295 470 L 270 730 Z"
          fill="url(#e111JetSteel)"
          stroke="#475569"
          strokeWidth={3}
        />
        {tailWarn > 0.05 && (
          <g opacity={tailWarn}>
            <circle cx={215} cy={525} r={85} fill="url(#e111RedGlow)" />
            <path
              d="M 160 540 L 245 485"
              stroke={C.crimson}
              strokeWidth={5}
              strokeDasharray="10 8"
            />
          </g>
        )}

        {/* Main fuselage body */}
        <path
          d="M 90 730 L 820 715 Q 990 740 1040 810 Q 980 875 810 885 L 115 865 Z"
          fill="url(#e111JetSteel)"
          stroke="#64748b"
          strokeWidth={3}
        />
        {/* Cutaway Cockpit Bay */}
        <path
          d="M 390 725 L 740 725 L 775 855 L 365 855 Z"
          fill="url(#e111CockpitDark)"
          stroke={C.cyan}
          strokeWidth={2.5}
          strokeOpacity={0.5}
        />
        {/* Ejection Guide Rails */}
        <rect x={485} y={445} width={14} height={400} rx={4} fill="#475569" stroke={C.slate} strokeWidth={2} />
        <rect x={580} y={445} width={14} height={400} rx={4} fill="#475569" stroke={C.slate} strokeWidth={2} />

        {/* Ejection Seat + Pilot + Glowing Spine Cutaway */}
        <g transform={`translate(0, ${seatY})`}>
          {/* Under-seat Rocket Plume */}
          <ellipse
            cx={540}
            cy={815 + plumeLen * 0.45}
            rx={38 + rocketThrust * 26}
            ry={plumeLen * 0.55}
            fill="url(#e111RocketPlume)"
            opacity={0.75 + rocketThrust * 0.25}
          />
          <circle cx={540} cy={805} r={75 + rocketThrust * 45} fill="url(#e111AmberGlow)" />

          {/* Shockwave rings blasting upward through pelvis */}
          {[0, 1, 2].map((k) => {
            const p = (t * 2.2 + k * 0.33) % 1;
            const ry = lerp(785, 610, p);
            return (
              <ellipse
                key={k}
                cx={540}
                cy={ry}
                rx={28 + p * 46}
                ry={10 + p * 8}
                fill="none"
                stroke={p < 0.5 ? C.gold : C.crimson}
                strokeWidth={3.5 * (1 - p)}
                opacity={(1 - p) * (0.55 + rocketThrust * 0.45)}
              />
            );
          })}

          {/* Seat Frame & Nozzle */}
          <rect x={492} y={535} width={96} height={240} rx={16} fill="#1e293b" stroke={C.slate} strokeWidth={3} />
          <rect x={482} y={735} width={132} height={42} rx={10} fill="#334155" stroke={C.amber} strokeWidth={2.5} />
          <path d="M 518 777 L 562 777 L 574 805 L 506 805 Z" fill="#0f172a" stroke={C.gold} strokeWidth={2} />

          {/* Pilot Silhouette + Harness */}
          <circle cx={546} cy={520} r={34} fill="#334155" stroke={C.ice} strokeWidth={2.5} />
          <path d="M 556 506 Q 582 512 578 532 L 548 532 Z" fill={C.amber} opacity={0.9} />
          <path
            d="M 518 556 L 578 556 L 586 734 L 516 734 Z"
            fill="#0f172a"
            stroke={C.sky}
            strokeWidth={2}
            opacity={0.9}
          />
          {/* Harness Straps */}
          <line x1={518} y1={560} x2={564} y2={720} stroke={C.gold} strokeWidth={5} />
          <line x1={576} y1={560} x2={528} y2={720} stroke={C.gold} strokeWidth={5} />

          {/* Glowing Spine Cutaway inside Pilot */}
          <g transform={`translate(540, ${600 + spineCompress * 16}) scale(1, ${1 - spineCompress * 0.16})`}>
            <ellipse cx={0} cy={55} rx={34} ry={78} fill="url(#e111CyanGlow)" opacity={0.75} />
            {[0, 1, 2, 3, 4, 5].map((v) => (
              <g key={v} transform={`translate(0, ${v * 20})`}>
                <rect x={-13} y={0} width={26} height={12} rx={4} fill="url(#e111Bone)" />
                {v < 5 && (
                  <rect
                    x={-11}
                    y={13}
                    width={22}
                    height={5}
                    rx={2.5}
                    fill={spineCompress > 0.3 ? C.crimson : C.cyan}
                  />
                )}
              </g>
            ))}
          </g>
        </g>

        {/* Canopy & Explosive Bolts */}
        <g transform={`translate(565, ${660 + canopyY}) rotate(${canopyRot}) translate(-565, -660)`}>
          <path
            d="M 355 725 Q 465 510 785 715 Z"
            fill="url(#e111CanopyGlass)"
            stroke={C.ice}
            strokeWidth={3.5}
          />
          <path d="M 410 685 Q 515 565 710 685" fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.5} />
        </g>
        {canopyBlow > 0.02 && canopyBlow < 0.85 && (
          <g opacity={1 - canopyBlow}>
            <circle cx={380} cy={715} r={55} fill="url(#e111AmberGlow)" />
            <circle cx={755} cy={715} r={55} fill="url(#e111AmberGlow)" />
          </g>
        )}
      </g>

      {/* Everyday Human Scale Ruler (1.8m / 6 ft) at x=910 */}
      <g transform="translate(910, 480)">
        <line x1={0} y1={0} x2={0} y2={380} stroke={C.ice} strokeWidth={3} opacity={0.75} />
        {[0, 1, 2, 3, 4, 5, 6].map((tick) => (
          <line
            key={tick}
            x1={-14}
            y1={tick * 63}
            x2={0}
            y2={tick * 63}
            stroke={C.cyan}
            strokeWidth={2.5}
          />
        ))}
        <text x={14} y={14} fill={C.ice} fontSize={22} fontWeight={800} fontFamily={FONT}>
          6 FT
        </text>
        <text x={14} y={382} fill={C.slate} fontSize={20} fontWeight={700} fontFamily={FONT}>
          0 FT
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Stage 2: Macro Spine Piston, Disc Squash & Accordion Compression   */
/* ------------------------------------------------------------------ */

const SpinePistonCutaway: React.FC<{
  t: number;
  squash: number;
  rupture: number;
  accordion: number;
  opacity: number;
}> = ({ t, squash, rupture, accordion, opacity }) => {
  if (opacity <= 0.01) return null;

  const compress = clamp01(squash * 0.45 + accordion * 0.55);
  const discGap = lerp(42, 13, compress);
  const blockH = 72;
  const step = blockH + discGap;
  const totalSpan = step * 4 + blockH;
  const topY = 690 - totalSpan * 0.5;
  const lostInches = +(accordion * 1.9).toFixed(1);

  return (
    <g opacity={opacity}>
      {/* Pelvis / Rocket Piston Base */}
      <g transform={`translate(540, ${topY + totalSpan + 58})`}>
        <ellipse cx={0} cy={20} rx={210} ry={65} fill="url(#e111AmberGlow)" opacity={0.65} />
        <path
          d="M -210 0 Q -150 -48 -70 -26 L 70 -26 Q 150 -48 210 0 L 165 66 Q 0 92 -165 66 Z"
          fill="url(#e111Bone)"
          stroke={C.amber}
          strokeWidth={3.5}
        />
        <text x={0} y={32} textAnchor="middle" fill="#0f172a" fontSize={24} fontWeight={900} fontFamily={FONT}>
          PELVIS PISTON
        </text>
      </g>

      {/* Upward Shockwave Arcs */}
      {[0, 1, 2].map((i) => {
        const p = (t * 2.5 + i * 0.33) % 1;
        const ay = lerp(1030, 340, p);
        return (
          <path
            key={i}
            d={`M ${340 - p * 40} ${ay + 24} Q 540 ${ay - 28} ${740 + p * 40} ${ay + 24}`}
            fill="none"
            stroke={C.gold}
            strokeWidth={5 * (1 - p)}
            opacity={(1 - p) * 0.75}
          />
        );
      })}

      {/* 5 Colliding Vertebrae + Fluid-Filled Discs */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const vy = topY + idx * step;
        const vib = Math.sin(t * 42 + idx) * (1.2 + squash * 2.8);
        const bulge = compress * 42;
        const discH = Math.max(10, discGap - 4);
        const discY = vy + blockH + 2;

        return (
          <g key={idx} transform={`translate(${540 + vib}, ${vy})`}>
            {/* Vertebral Body */}
            <rect
              x={-118}
              y={0}
              width={236}
              height={blockH}
              rx={18}
              fill="url(#e111Bone)"
              stroke="#64748b"
              strokeWidth={3}
            />
            <rect x={-96} y={10} width={192} height={14} rx={7} fill="#ffffff" opacity={0.45} />
            <text x={0} y={48} textAnchor="middle" fill="#1e293b" fontSize={22} fontWeight={900} fontFamily={FONT}>
              L{idx + 1}
            </text>

            {/* Fluid Disc Between Vertebrae */}
            {idx < 4 && (
              <g transform={`translate(0, ${discY - vy})`}>
                <ellipse
                  cx={0}
                  cy={discH / 2}
                  rx={106 + bulge}
                  ry={discH / 2}
                  fill={compress > 0.4 ? "url(#e111DiscCrit)" : "url(#e111DiscFluid)"}
                  stroke={compress > 0.4 ? C.crimson : C.ice}
                  strokeWidth={2.5}
                />
                {/* Ruptured Fluid Droplets */}
                {rupture > 0.08 && (
                  <g opacity={rupture}>
                    <circle cx={-(122 + bulge + rupture * 34)} cy={discH / 2 - 4} r={7} fill={C.cyan} />
                    <circle cx={122 + bulge + rupture * 34} cy={discH / 2 + 4} r={7} fill={C.cyan} />
                    <circle cx={-(140 + bulge + rupture * 46)} cy={discH / 2 + 8} r={4.5} fill={C.crimson} />
                    <circle cx={140 + bulge + rupture * 46} cy={discH / 2 - 8} r={4.5} fill={C.crimson} />
                  </g>
                )}
              </g>
            )}
          </g>
        );
      })}

      {/* Precision Height Loss Gauge on Right (x=885) */}
      <g transform="translate(885, 400)">
        <line x1={0} y1={0} x2={0} y2={520} stroke={C.slate} strokeWidth={4} />
        <line x1={-22} y1={0} x2={22} y2={0} stroke={C.cyan} strokeWidth={4} />
        <line
          x1={-26}
          y1={accordion * 155}
          x2={26}
          y2={accordion * 155}
          stroke={C.crimson}
          strokeWidth={5}
        />
        <rect x={-16} y={0} width={32} height={Math.max(4, accordion * 155)} fill={C.crimson} opacity={0.38} />
        <text x={36} y={10} fill={C.cyan} fontSize={24} fontWeight={800} fontFamily={FONT}>
          5&apos;10&quot;
        </text>
        <text
          x={36}
          y={accordion * 155 + 8}
          fill={accordion > 0.2 ? C.crimson : C.ice}
          fontSize={26}
          fontWeight={900}
          fontFamily={FONT}
        >
          -{lostInches.toFixed(1)} in
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Stage 3: Cranial Vault + Cushioned Brain Damper                    */
/* ------------------------------------------------------------------ */

const BrainSkullDamper: React.FC<{ t: number; absorb: number; opacity: number }> = ({ t, absorb, opacity }) => {
  if (opacity <= 0.01) return null;
  const brainBob = Math.sin(t * 14) * (1 - absorb * 0.65) * 9;

  return (
    <g opacity={opacity} transform="translate(540, 415)">
      <circle cx={0} cy={0} r={190} fill="url(#e111CyanGlow)" opacity={0.5} />
      {/* Translucent Skull Cutaway */}
      <path
        d="M -135 45 C -145 -105 -85 -165 0 -165 C 95 -165 145 -95 135 45 C 125 115 75 145 0 145 C -75 145 -125 115 -135 45 Z"
        fill="rgba(15, 23, 42, 0.86)"
        stroke="url(#e111Bone)"
        strokeWidth={12}
      />
      {/* Cushioned Brain */}
      <g transform={`translate(0, ${brainBob})`}>
        <ellipse cx={0} cy={-10} rx={98} ry={82} fill="url(#e111DiscFluid)" stroke={C.ice} strokeWidth={3} />
        <path
          d="M -60 -20 Q -20 -55 15 -20 Q 45 -50 70 -10 M -55 15 Q 0 -10 55 18"
          fill="none"
          stroke={C.ice}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.75}
        />
      </g>
      {/* Dissipated Energy Ripples Below Skull */}
      {[0, 1].map((r) => {
        const p = (t * 1.8 + r * 0.5) % 1;
        return (
          <ellipse
            key={r}
            cx={0}
            cy={155 - p * 35}
            rx={65 + p * 75}
            ry={14}
            fill="none"
            stroke={C.emerald}
            strokeWidth={3.5 * (1 - p)}
            opacity={1 - p}
          />
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE111: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        // Key word triggers synced to timing/e111.json
        const tSlams = at(line, "slams", 1.5);
        const tTail = at(line, "tail", 5.0);
        const tBolts = at(line, "bolts", 0.56);
        const tFires = at(line, "fires", 2.37);
        const tShock = at(line, "shockwaves", 1.53);
        const tSquash = at(line, "squash", 1.3);
        const tRupture = at(line, "ruptured", 4.45);
        const tFolds = at(line, "folds", 0.72);
        const tShrink = at(line, "shrinking", 3.18);
        const tAbsorb = at(line, "absorbs", 0.72);
        const tJet = at(line, "jet", 3.6);

        // Seamless loop blend at end of final line back to Frame 1
        const loopBack = lineIndex === 6 ? ramp(sceneTime, tJet, 0.7) : 0;

        // Cross-fade weights across continuous cutaway stages
        const jetOpacity =
          lineIndex <= 1
            ? 1
            : lineIndex === 2
            ? 1 - ramp(sceneTime, 0.1, 0.45)
            : lineIndex === 6
            ? ramp(sceneTime, 0.2, 0.55)
            : 0;

        const spineOpacity =
          lineIndex === 2
            ? ramp(sceneTime, 0.15, 0.45)
            : lineIndex >= 3 && lineIndex <= 4
            ? 1
            : lineIndex === 5
            ? 1 - ramp(sceneTime, 2.2, 0.6)
            : 0;

        const brainOpacity = lineIndex === 5 ? ramp(sceneTime, 1.4, 0.55) : 0;

        // Physical animation states
        const canopyBlow = lineIndex === 1 ? ramp(sceneTime, tBolts, 0.85) : lineIndex >= 2 && lineIndex <= 5 ? 1 : 0;
        const rocketThrust =
          lineIndex === 0
            ? lerp(0.35, 0.85, ramp(sceneTime, tSlams, 0.5))
            : lineIndex === 1
            ? lerp(0.85, 1, ramp(sceneTime, tFires, 0.4))
            : lineIndex === 6
            ? lerp(0.9, 0.35, loopBack)
            : 1;
        const seatLift = lineIndex === 1 ? ramp(sceneTime, tFires, 1.6) : lineIndex === 6 ? lerp(0.45, 0, loopBack) : 0;
        const tailWarn = lineIndex === 0 ? ramp(sceneTime, tTail - 0.3, 0.4) : 0;

        const squash =
          lineIndex === 2
            ? ramp(sceneTime, tShock, 0.9) * 0.35
            : lineIndex === 3
            ? lerp(0.35, 1, ramp(sceneTime, tSquash, 0.9))
            : lineIndex >= 4
            ? 1
            : 0;
        const rupture = lineIndex === 3 ? ramp(sceneTime, tRupture - 0.5, 0.8) : lineIndex >= 4 ? 1 : 0;
        const accordion =
          lineIndex === 4
            ? lerp(0.15, 1, ramp(sceneTime, tFolds, 2.2) * 0.6 + ramp(sceneTime, tShrink, 1.0) * 0.4)
            : lineIndex >= 5
            ? 1
            : 0;
        const absorb = lineIndex === 5 ? ramp(sceneTime, tAbsorb, 0.8) : 0;

        // Live G-force counter & HUD labels (strictly 1-3 words / numbers)
        const gForce =
          lineIndex === 0
            ? Math.round(lerp(12, 20, ramp(sceneTime, tSlams - 0.3, 0.6)))
            : lineIndex === 1 || lineIndex === 2
            ? 20
            : lineIndex === 6
            ? Math.round(lerp(20, 14, loopBack))
            : 18;

        const topHud = (() => {
          if (lineIndex === 0) return { label: `EJECTION LOAD: ${gForce} G`, color: C.amber };
          if (lineIndex === 1) return { label: "CANOPY BLOWN · ROCKET IGNITION", color: C.gold };
          if (lineIndex === 2) return { label: `IMPACT WINDOW: ${(0.2 * ramp(sceneTime, 0.1, 0.6)).toFixed(2)} s`, color: C.cyan };
          if (lineIndex === 3) return { label: "DISC PRESSURE: CRITICAL", color: C.crimson };
          if (lineIndex === 4) return { label: "SPINE LOSS: -1 TO -2 IN", color: C.crimson };
          if (lineIndex === 5) return { label: "BRAIN G-LOAD: DAMPED", color: C.emerald };
          return { label: `TRADE: -2 IN HEIGHT · ${gForce} G`, color: C.amber };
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
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e111SkyBg)" />

            {/* Subtle technical grid lines inside background */}
            <g opacity={0.12}>
              {[240, 480, 720, 960, 1140].map((y) => (
                <line key={y} x1={0} y1={y} x2={1080} y2={y} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Stages inside Safe Art Zone (y=160..1180) */}
            <JetCockpitAndSeat
              t={globalTime}
              canopyBlow={canopyBlow}
              rocketThrust={rocketThrust}
              seatLift={seatLift}
              tailWarn={tailWarn}
              spineCompress={lineIndex === 6 ? lerp(0.8, 0, loopBack) : 0}
              opacity={jetOpacity}
            />

            <SpinePistonCutaway
              t={globalTime}
              squash={squash}
              rupture={rupture}
              accordion={accordion}
              opacity={spineOpacity}
            />

            <BrainSkullDamper t={globalTime} absorb={absorb} opacity={brainOpacity} />

            {/* Top HUD Pill (y=210, inside y=160..1180) */}
            <HudPill x={540} y={210} label={topHud.label} color={topHud.color} scale={hudScale} />

            {/* Secondary Bottom Safe-Zone Pill (y=1110) */}
            {lineIndex === 0 && (
              <HudPill x={540} y={1110} label="20 G PELVIS THRUST" color={C.crimson} />
            )}
            {lineIndex === 3 && (
              <HudPill x={540} y={1110} label="FLUID DISCS SQUASHED" color={C.cyan} />
            )}
            {lineIndex === 5 && (
              <HudPill x={540} y={1110} label="CRUSH ABSORBS BLAST" color={C.emerald} />
            )}
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e111",
  component: EpisodeE111,
  flags: { progress: true, chapters: true },
};

export default def;
