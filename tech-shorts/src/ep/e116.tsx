import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  ice: "#cffafe",
  emerald: "#34d399",
  amber: "#f59e0b",
  crimson: "#f43f5e",
  rose: "#fb7185",
  white: "#f8fafc",
  slate: "#94a3b8",
  steel: "#cbd5e1",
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
/* Reusable Gradients & Glows (NO <filter> / <feGaussianBlur>)        */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e116Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#060913" />
      <stop offset="48%" stopColor="#120a18" />
      <stop offset="88%" stopColor="#1c0915" />
      <stop offset="100%" stopColor="#07060b" />
    </linearGradient>
    <radialGradient id="e116CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#cffafe" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e116RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.92} />
      <stop offset="42%" stopColor="#f43f5e" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e116EmeraldGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#d1fae5" stopOpacity={0.92} />
      <stop offset="45%" stopColor="#34d399" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="e116Skin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fca5a5" />
      <stop offset="55%" stopColor="#e11d48" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <linearGradient id="e116Tissue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fb7185" />
      <stop offset="50%" stopColor="#be123c" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <linearGradient id="e116Cartilage" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="55%" stopColor="#cbd5e1" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>
    <linearGradient id="e116Blade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="50%" stopColor="#f8fafc" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>
    <linearGradient id="e116Tube" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#38bdf8" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.8} />
    </linearGradient>
    <linearGradient id="e116Lung" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#0f172a" stopOpacity={0.88} />
    </linearGradient>
    <clipPath id="e116ChamberClip">
      <rect x={210} y={248} width={814} height={832} rx={48} />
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
        fill="rgba(6, 9, 19, 0.92)"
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
/* Left Scale Reference: Surgical mm Ruler + O2 Flow Gauge (y=252..1076) */
/* ------------------------------------------------------------------ */

const ScaleAndO2Column: React.FC<{
  t: number;
  o2Pct: number;
  depthGlow: number;
  blocked: number;
}> = ({ t, o2Pct, depthGlow, blocked }) => {
  const barColor = o2Pct >= 60 ? C.cyan : o2Pct >= 20 ? C.amber : C.crimson;
  const fillH = lerp(18, 404, o2Pct / 100);
  const pulse = 0.72 + 0.28 * Math.sin(t * 7);

  return (
    <g>
      <rect
        x={44}
        y={252}
        width={142}
        height={824}
        rx={32}
        fill="rgba(15, 23, 42, 0.88)"
        stroke="rgba(148, 163, 184, 0.26)"
        strokeWidth={2}
      />
      {/* Top O2 Gauge */}
      <text x={115} y={292} textAnchor="middle" fill={C.slate} fontSize={19} fontWeight={800} fontFamily={FONT}>
        LUNG O2
      </text>
      <rect x={89} y={310} width={52} height={416} rx={26} fill="#090d16" stroke="rgba(148,163,184,0.3)" strokeWidth={2} />
      <rect x={95} y={720 - fillH} width={40} height={fillH} rx={20} fill={barColor} opacity={0.92} />
      {o2Pct > 10 && (
        <circle
          cx={115}
          cy={720 - fillH + 14}
          r={18}
          fill="url(#e116CyanGlow)"
          opacity={0.75 * pulse}
        />
      )}
      <text x={115} y={774} textAnchor="middle" fill={barColor} fontSize={36} fontWeight={900} fontFamily={FONT}>
        {Math.round(o2Pct)}%
      </text>

      {/* Bottom mm Ruler Scale Cue */}
      <line x1={62} y1={804} x2={168} y2={804} stroke="rgba(148,163,184,0.22)" strokeWidth={2} />
      <text x={115} y={836} textAnchor="middle" fill={C.slate} fontSize={17} fontWeight={800} fontFamily={FONT}>
        DEPTH CUE
      </text>
      {[0, 1, 2, 3, 4].map((tick) => {
        const ty = 860 + tick * 42;
        return (
          <g key={tick}>
            <line x1={70} y1={ty} x2={tick % 2 === 0 ? 104 : 92} y2={ty} stroke={C.steel} strokeWidth={2.5} />
            {tick % 2 === 0 && (
              <text x={114} y={ty + 6} fill={C.slate} fontSize={17} fontWeight={800} fontFamily={FONT}>
                {tick * 5}mm
              </text>
            )}
          </g>
        );
      })}
      {/* Highlighted 15mm marker */}
      <rect
        x={60}
        y={966}
        width={110}
        height={34}
        rx={12}
        fill={depthGlow > 0.2 ? "rgba(52, 211, 153, 0.22)" : "rgba(244, 63, 94, 0.18)"}
        stroke={depthGlow > 0.2 ? C.emerald : blocked > 0.3 ? C.crimson : C.cyan}
        strokeWidth={2}
      />
      <text
        x={115}
        y={989}
        textAnchor="middle"
        fill={depthGlow > 0.2 ? C.emerald : C.white}
        fontSize={19}
        fontWeight={900}
        fontFamily={FONT}
      >
        GAP 15mm
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main 3D Macro Neck & Airway Cutaway (x=210..1024, y=248..1080)     */
/* ------------------------------------------------------------------ */

interface CutawayProps {
  t: number;
  swell: number;
  upperTubeRam: number;
  skinPart: number;
  depthBeam: number;
  bladeSweep: number;
  membraneOpen: number;
  bypassDrop: number;
  airRush: number;
  lungInflate: number;
}

const AirwayCutaway: React.FC<CutawayProps> = ({
  t,
  swell,
  upperTubeRam,
  skinPart,
  depthBeam,
  bladeSweep,
  membraneOpen,
  bypassDrop,
  airRush,
  lungInflate,
}) => {
  // Swollen glottis/throat pinch
  const throatPinch = lerp(0, 44, swell);
  // Ramming motion of upper tube hitting the swollen wall
  const ramCycle = Math.abs(Math.sin(t * 7.5));
  const upperTubeY = lerp(245, 456, upperTubeRam) - (upperTubeRam > 0.7 ? ramCycle * 26 : 0);
  const hitFlash = upperTubeRam > 0.75 ? (1 - ramCycle) * swell : 0;

  // Skin parting reveals the anterior cricothyroid window on the right side of the airway (x ~ 760)
  const skinShift = lerp(0, 48, skinPart);
  // Membrane gap opening
  const gapHalfH = lerp(2, 26, membraneOpen);

  // 6mm bypass tube insertion path
  const tubeEntryX = lerp(970, 622, clamp01(bypassDrop * 1.4));
  const tubeDropY = lerp(632, 855, clamp01((bypassDrop - 0.25) / 0.75));
  const cuffScale = clamp01((bypassDrop - 0.75) / 0.25);

  // Scalpel blade sweep
  const bladeX = lerp(980, 745, Math.sin(clamp01(bladeSweep) * Math.PI));
  const bladeOpacity = bladeSweep > 0.02 && bladeSweep < 0.98 ? 1 : 0;

  const lungScale = 0.88 + 0.16 * lungInflate + 0.025 * Math.sin(t * 3.8) * lungInflate;

  return (
    <g>
      {/* Chamber Frame */}
      <rect
        x={210}
        y={248}
        width={814}
        height={832}
        rx={48}
        fill="#0b1020"
        stroke="rgba(148, 163, 184, 0.28)"
        strokeWidth={3}
      />

      <g clipPath="url(#e116ChamberClip)">
        {/* Anatomical Background Soft Tissue */}
        <rect x={210} y={248} width={814} height={832} fill="#140c1a" />
        {/* Posterior spine/muscle wall (left side) */}
        <path
          d="M 210 248 L 495 248 Q 515 470 510 660 L 510 1080 L 210 1080 Z"
          fill="url(#e116Tissue)"
          opacity={0.78}
        />
        {/* Vertebrae silhouettes for instant human neck scale recognition */}
        {[310, 410, 510, 610, 710, 810].map((vy, idx) => (
          <rect
            key={idx}
            x={258}
            y={vy}
            width={118}
            height={68}
            rx={18}
            fill="rgba(226, 232, 240, 0.14)"
            stroke="rgba(226, 232, 240, 0.22)"
            strokeWidth={2}
          />
        ))}

        {/* Anterior Neck Tissue (right side) - clear of thick muscle at the 15mm window */}
        <path
          d="M 718 248 L 1024 248 L 1024 1080 L 718 1080 L 718 705 Q 765 650 718 595 Z"
          fill="url(#e116Tissue)"
          opacity={0.75}
        />

        {/* Trachea Lumen (central vertical airway channel x=520..704) */}
        <rect x={516} y={248} width={196} height={680} fill="#050811" />
        <line x1={516} y1={248} x2={516} y2={928} stroke="#fb7185" strokeWidth={4} opacity={0.45} />
        <line x1={712} y1={248} x2={712} y2={598} stroke="#fb7185" strokeWidth={4} opacity={0.45} />
        <line x1={712} y1={666} x2={712} y2={928} stroke="#fb7185" strokeWidth={4} opacity={0.45} />

        {/* Swollen Upper Throat / Vocal Cord Wall (y=460..540) */}
        <path
          d={`M 512 435 Q ${562 + throatPinch} 495 512 560 Z`}
          fill="url(#e116Skin)"
          stroke={C.crimson}
          strokeWidth={3}
        />
        <path
          d={`M 716 435 Q ${666 - throatPinch} 495 716 560 Z`}
          fill="url(#e116Skin)"
          stroke={C.crimson}
          strokeWidth={3}
        />
        {/* Vocal cord seal glow when swollen */}
        <ellipse
          cx={614}
          cy={498}
          rx={92}
          ry={52}
          fill="url(#e116RedGlow)"
          opacity={0.55 * swell + 0.35 * hitFlash}
        />
        {swell > 0.4 && (
          <text
            x={614}
            y={506}
            textAnchor="middle"
            fill={C.white}
            fontSize={22}
            fontWeight={900}
            fontFamily={FONT}
            opacity={swell}
          >
            BLOCKED WALL
          </text>
        )}

        {/* Thyroid Cartilage (Upper Ring) & Cricoid Cartilage (Lower Ring) */}
        <rect
          x={692}
          y={566}
          width={56}
          height={42}
          rx={14}
          fill="url(#e116Cartilage)"
          stroke={C.white}
          strokeWidth={2}
        />
        <rect
          x={692}
          y={660}
          width={56}
          height={38}
          rx={14}
          fill="url(#e116Cartilage)"
          stroke={C.white}
          strokeWidth={2}
        />
        {/* Lower tracheal C-rings */}
        {[726, 780, 834].map((ry, i) => (
          <rect
            key={i}
            x={694}
            y={ry}
            width={44}
            height={28}
            rx={11}
            fill="url(#e116Cartilage)"
            opacity={0.75}
          />
        ))}

        {/* Paper-thin Cricothyroid Membrane between the two cartilage rings (y=608..660) */}
        <rect
          x={710}
          y={608}
          width={16}
          height={Math.max(0, 26 - gapHalfH)}
          rx={4}
          fill={C.ice}
          opacity={0.9}
        />
        <rect
          x={710}
          y={634 + gapHalfH}
          width={16}
          height={Math.max(0, 26 - gapHalfH)}
          rx={4}
          fill={C.ice}
          opacity={0.9}
        />
        {/* Membrane target highlight glow */}
        <circle
          cx={720}
          cy={634}
          r={56}
          fill={membraneOpen > 0.2 ? "url(#e116EmeraldGlow)" : "url(#e116CyanGlow)"}
          opacity={0.45 + 0.35 * Math.sin(t * 5)}
        />

        {/* Upper Breathing Tube hitting the swollen wall */}
        <g opacity={upperTubeRam > 0.05 ? 1 : 0}>
          <rect
            x={586}
            y={upperTubeY - 220}
            width={56}
            height={220}
            rx={14}
            fill="url(#e116Tube)"
            stroke={C.ice}
            strokeWidth={3}
          />
          <line x1={600} y1={upperTubeY - 205} x2={600} y2={upperTubeY - 18} stroke={C.white} strokeWidth={3} opacity={0.5} />
          {/* Impact shockwave rings when ramming */}
          {hitFlash > 0.1 && (
            <ellipse
              cx={614}
              cy={upperTubeY + 6}
              rx={46 + hitFlash * 38}
              ry={16 + hitFlash * 12}
              fill="none"
              stroke={C.crimson}
              strokeWidth={4}
              opacity={hitFlash}
            />
          )}
          {/* Blocked O2 particles bouncing back */}
          {[0, 1, 2, 3].map((p) => {
            const py = upperTubeY - 35 - ((t * 120 + p * 45) % 140);
            const px = 614 + Math.sin(t * 6 + p * 2) * 16;
            return <circle key={p} cx={px} cy={py} r={6} fill={C.crimson} opacity={0.85 * upperTubeRam} />;
          })}
        </g>

        {/* Parted Neck Skin Layer (anterior right edge x~805) */}
        <path
          d={`M 806 248 L 832 248 L 832 ${596 - skinShift} L 792 ${596 - skinShift} Z`}
          fill="url(#e116Skin)"
          stroke="#fecdd3"
          strokeWidth={3}
        />
        <path
          d={`M 792 ${672 + skinShift} L 832 ${672 + skinShift} L 832 1080 L 806 1080 Z`}
          fill="url(#e116Skin)"
          stroke="#fecdd3"
          strokeWidth={3}
        />

        {/* 15mm Depth Caliper Beam */}
        {depthBeam > 0.05 && (
          <g opacity={depthBeam}>
            <line x1={718} y1={634} x2={816} y2={634} stroke={C.emerald} strokeWidth={5} />
            <line x1={718} y1={614} x2={718} y2={654} stroke={C.emerald} strokeWidth={4} />
            <line x1={816} y1={614} x2={816} y2={654} stroke={C.emerald} strokeWidth={4} />
            <rect x={834} y={612} width={114} height={44} rx={12} fill="rgba(6, 9, 19, 0.9)" stroke={C.emerald} strokeWidth={2.5} />
            <text x={891} y={642} textAnchor="middle" fill={C.emerald} fontSize={23} fontWeight={900} fontFamily={FONT}>
              15 mm
            </text>
          </g>
        )}

        {/* Horizontal Scalpel Blade Flick */}
        {bladeOpacity > 0 && (
          <g transform={`translate(${bladeX}, 634)`}>
            <polygon points="0,0 78,-14 140,-10 140,10 60,10" fill="url(#e116Blade)" stroke={C.white} strokeWidth={2} />
            <rect x={140} y={-12} width={160} height={24} rx={8} fill="#475569" stroke={C.steel} strokeWidth={2} />
          </g>
        )}

        {/* 6mm Bypass Tube dropping below vocal cords */}
        {bypassDrop > 0.04 && (
          <g>
            {/* Curved airway bypass tube */}
            <path
              d={`M ${tubeEntryX + 180} 634 L ${tubeEntryX + 42} 634 Q ${tubeEntryX} 634 ${tubeEntryX} 676 L ${tubeEntryX} ${tubeDropY}`}
              fill="none"
              stroke="url(#e116Tube)"
              strokeWidth={42}
              strokeLinecap="round"
            />
            <path
              d={`M ${tubeEntryX + 180} 634 L ${tubeEntryX + 42} 634 Q ${tubeEntryX} 634 ${tubeEntryX} 676 L ${tubeEntryX} ${tubeDropY}`}
              fill="none"
              stroke={C.ice}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.7}
            />
            {/* Inflatable seal cuff */}
            {cuffScale > 0.05 && (
              <ellipse
                cx={tubeEntryX}
                cy={tubeDropY - 42}
                rx={34 * cuffScale}
                ry={20 * cuffScale}
                fill="rgba(34, 211, 238, 0.35)"
                stroke={C.cyan}
                strokeWidth={3}
              />
            )}
          </g>
        )}

        {/* Expanding Lungs at bottom of trachea (y=880..1065) */}
        <g transform={`translate(614, 965) scale(${lungScale})`}>
          <path
            d="M -18 -55 Q -135 -40 -155 55 Q -160 110 -50 105 Q -12 100 -12 45 Z"
            fill="url(#e116Lung)"
            stroke={airRush > 0.2 ? C.cyan : C.slate}
            strokeWidth={4}
          />
          <path
            d="M 18 -55 Q 135 -40 155 55 Q 160 110 50 105 Q 12 100 12 45 Z"
            fill="url(#e116Lung)"
            stroke={airRush > 0.2 ? C.cyan : C.slate}
            strokeWidth={4}
          />
          <ellipse
            cx={0}
            cy={25}
            rx={150}
            ry={80}
            fill="url(#e116CyanGlow)"
            opacity={0.45 * lungInflate}
          />
        </g>

        {/* Blue Air Particles rushing through the 6mm bypass into lungs */}
        {airRush > 0.08 &&
          [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const phase = (t * 2.2 + i * 0.125) % 1;
            const px = phase < 0.35 ? lerp(860, 622, phase / 0.35) : 622 + Math.sin(phase * 14 + i) * 14;
            const py = phase < 0.35 ? 634 : lerp(642, 955, (phase - 0.35) / 0.65);
            return (
              <g key={i} opacity={airRush}>
                <circle cx={px} cy={py} r={14} fill="url(#e116CyanGlow)" />
                <circle cx={px} cy={py} r={6} fill={C.ice} />
              </g>
            );
          })}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE116: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => {
        const tTrigger = at(
          line,
          lineIndex === 0
            ? "swells"
            : lineIndex === 1
            ? "part"
            : lineIndex === 2
            ? "15mm"
            : lineIndex === 3
            ? "blade"
            : lineIndex === 4
            ? "6mm"
            : lineIndex === 5
            ? "rushes"
            : "ramming",
          0.15
        );

        let swell = 1;
        let upperTubeRam = 1;
        let skinPart = 0;
        let depthBeam = 0;
        let bladeSweep = 0;
        let membraneOpen = 0;
        let bypassDrop = 0;
        let airRush = 0;
        let lungInflate = 0;
        let o2Pct = 0;

        if (lineIndex === 0) {
          // Frame 1 immediately mid-action: swollen throat + tube ramming wall
          swell = lerp(0.85, 1, ramp(sceneTime, 0, 0.5));
          upperTubeRam = 1;
          o2Pct = 0;
        } else if (lineIndex === 1) {
          skinPart = ramp(sceneTime, tTrigger, 0.8);
          upperTubeRam = 0.85;
          o2Pct = 0;
        } else if (lineIndex === 2) {
          skinPart = 1;
          depthBeam = ramp(sceneTime, tTrigger, 0.45);
          upperTubeRam = 0.5;
          o2Pct = 0;
        } else if (lineIndex === 3) {
          skinPart = 1;
          depthBeam = lerp(1, 0, ramp(sceneTime, tTrigger, 0.3));
          bladeSweep = ramp(sceneTime, tTrigger, 0.95);
          membraneOpen = ramp(sceneTime, tTrigger + 0.35, 0.55);
          upperTubeRam = 0;
          o2Pct = 5;
        } else if (lineIndex === 4) {
          skinPart = 1;
          membraneOpen = 1;
          bypassDrop = ramp(sceneTime, tTrigger, 1.3);
          upperTubeRam = 0;
          o2Pct = lerp(5, 35, bypassDrop);
        } else if (lineIndex === 5) {
          skinPart = 1;
          membraneOpen = 1;
          bypassDrop = 1;
          airRush = ramp(sceneTime, tTrigger, 0.55);
          lungInflate = ramp(sceneTime, tTrigger + 0.3, 1.1);
          upperTubeRam = 0;
          o2Pct = lerp(35, 100, lungInflate);
        } else {
          // Line 6: Seamless reset back to Frame 1 state
          const reset = ramp(sceneTime, tTrigger, 1.1);
          skinPart = lerp(1, 0, reset);
          membraneOpen = lerp(1, 0, reset);
          bypassDrop = lerp(1, 0, reset);
          airRush = lerp(1, 0, reset);
          lungInflate = lerp(1, 0, reset);
          upperTubeRam = lerp(0, 1, reset);
          o2Pct = lerp(100, 0, reset);
        }

        const topHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "AIRWAY SWOLLEN SHUT", color: C.crimson };
            case 1:
              return { label: "THIN MEMBRANE WINDOW", color: C.cyan };
            case 2:
              return { label: "15 mm DEPTH · NO MUSCLE", color: C.emerald };
            case 3:
              return { label: "BLOODLESS BLADE SLICE", color: C.amber };
            case 4:
              return { label: "6 mm BYPASS TUBE", color: C.cyan };
            case 5:
              return { label: "AIR RESTORED < 30s", color: C.emerald };
            default:
              return { label: "15 mm SHORTCUT VS WALL", color: C.crimson };
          }
        })();

        const bottomHud = (() => {
          switch (lineIndex) {
            case 0:
              return { label: "UPPER TUBE BLOCKED · 0% O2", color: C.crimson };
            case 1:
              return { label: "BETWEEN 2 CARTILAGE RINGS", color: C.cyan };
            case 2:
              return { label: "SHALLOW TRACHEA ACCESS", color: C.emerald };
            case 3:
              return { label: "DIRECT TRACHEA OPENING", color: C.amber };
            case 4:
              return { label: "BELOW VOCAL CORDS", color: C.cyan };
            case 5:
              return { label: "LUNGS EXPANDING · 100% O2", color: C.emerald };
            default:
              return { label: "SLICE OR KEEP RAMMING?", color: C.crimson };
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
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e116Bg)" />

            <ScaleAndO2Column
              t={sceneTime + lineIndex * 4}
              o2Pct={o2Pct}
              depthGlow={depthBeam + membraneOpen}
              blocked={upperTubeRam}
            />

            <AirwayCutaway
              t={sceneTime + lineIndex * 4}
              swell={swell}
              upperTubeRam={upperTubeRam}
              skinPart={skinPart}
              depthBeam={depthBeam}
              bladeSweep={bladeSweep}
              membraneOpen={membraneOpen}
              bypassDrop={bypassDrop}
              airRush={airRush}
              lungInflate={lungInflate}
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
  id: "e116",
  component: EpisodeE116,
  flags: { progress: true, chapters: true },
};

export default def;
