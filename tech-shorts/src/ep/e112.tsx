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
    <linearGradient id="e112Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="30%" stopColor="#0b1736" />
      <stop offset="70%" stopColor="#111c3d" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e112Bone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="48%" stopColor="#cbd5e1" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <linearGradient id="e112BoneDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e112Concrete" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#9ca3af" />
      <stop offset="50%" stopColor="#6b7280" />
      <stop offset="100%" stopColor="#374151" />
    </linearGradient>
    <linearGradient id="e112Tongue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fb7185" />
      <stop offset="55%" stopColor="#e11d48" />
      <stop offset="100%" stopColor="#881337" />
    </linearGradient>
    <linearGradient id="e112Muscle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#991b1b" />
      <stop offset="50%" stopColor="#ef4444" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </linearGradient>
    <linearGradient id="e112Airway" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <radialGradient id="e112CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="42%" stopColor="#22d3ee" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e112RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.95} />
      <stop offset="42%" stopColor="#f43f5e" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e112AmberGlow" cx="0.5" cy="0.5" r="0.5">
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
  const w = Math.max(320, label.length * 14.5 + 68);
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
/* Scale Reference: Cephalometric mm Ruler + Concrete Density Gauge   */
/* ------------------------------------------------------------------ */

const ScaleReference: React.FC<{
  jawShiftMm: number;
  concretePulse: number;
  opacity: number;
}> = ({ jawShiftMm, concretePulse, opacity }) => {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {/* Left Calibrated Cephalometric Ruler (mm) */}
      <g transform="translate(86, 330)">
        <rect x={-18} y={0} width={36} height={620} rx={8} fill="#0f172a" stroke="#334155" strokeWidth={2} />
        {Array.from({ length: 13 }).map((_, i) => {
          const yy = 24 + i * 48;
          const major = i % 2 === 0;
          return (
            <g key={i}>
              <line
                x1={major ? -12 : -4}
                y1={yy}
                x2={14}
                y2={yy}
                stroke={major ? C.sky : C.slate}
                strokeWidth={major ? 2.5 : 1.5}
              />
              {major && (
                <text x={-24} y={yy + 5} textAnchor="end" fill={C.slate} fontSize={15} fontWeight={700} fontFamily={FONT}>
                  {i * 10}
                </text>
              )}
            </g>
          );
        })}
        {/* Live chin-position marker */}
        <polygon
          points={`16,${460 + jawShiftMm * 3.5} 34,${451 + jawShiftMm * 3.5} 34,${469 + jawShiftMm * 3.5}`}
          fill={jawShiftMm > 2 ? C.crimson : C.cyan}
        />
        <text x={0} y={648} textAnchor="middle" fill={C.sky} fontSize={16} fontWeight={800} fontFamily={FONT}>
          MM SCALE
        </text>
      </g>

      {/* Right Concrete vs Bone Density Reference Block */}
      <g transform="translate(965, 360)">
        <rect
          x={-48}
          y={0}
          width={96}
          height={96}
          rx={12}
          fill="url(#e112Concrete)"
          stroke={concretePulse > 0.2 ? C.amber : "#475569"}
          strokeWidth={3}
        />
        {/* Mineral grain specks */}
        <circle cx={-20} cy={28} r={4} fill="#1f2937" opacity={0.6} />
        <circle cx={18} cy={42} r={5} fill="#d1d5db" opacity={0.5} />
        <circle cx={-8} cy={68} r={4} fill="#1f2937" opacity={0.6} />
        <circle cx={22} cy={72} r={3} fill="#e5e7eb" opacity={0.5} />
        <text x={0} y={122} textAnchor="middle" fill={C.slate} fontSize={16} fontWeight={800} fontFamily={FONT}>
          CONCRETE
        </text>
        <text x={0} y={142} textAnchor="middle" fill={C.amber} fontSize={16} fontWeight={800} fontFamily={FONT}>
          180 MPa
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Stage A (Lines 0-3, 6-7): 3D Sagittal Skull & Airway Cutaway       */
/* ------------------------------------------------------------------ */

const SagittalSkullCutaway: React.FC<{
  t: number;
  mouthOpen: number;       // 0 = sealed, 1 = open
  nasalFlow: number;       // 0..1 glowing blue nasal stream
  oralFlow: number;        // 0..1 glowing red oral hijack stream
  tongueDrop: number;      // 0 = braced on palate, 1 = dropped flat
  scaffoldOn: number;      // 0..1 8-muscle scaffold trusses
  jawRecess: number;       // 0..1 backward/downward rotation
  concreteGlow: number;    // 0..1 cranial suture lock highlight
  geneticsSplit: number;   // 0..1 subtle DNA/force cue on final line
  opacity: number;
}> = ({
  t,
  mouthOpen,
  nasalFlow,
  oralFlow,
  tongueDrop,
  scaffoldOn,
  jawRecess,
  concreteGlow,
  geneticsSplit,
  opacity,
}) => {
  if (opacity <= 0.01) return null;

  const breathe = Math.sin(t * 2.8) * 3;
  const jawAngle = mouthOpen * 16 + jawRecess * 13;
  const jawShiftX = jawRecess * -28;
  const jawShiftY = jawRecess * 22;
  const palateCollapse = jawRecess * 16 + oralFlow * 6;

  // Tongue position: braced high against palate vs dropped flat
  const tongueY = lerp(0, 62, tongueDrop);
  const tongueFlatten = lerp(0, 18, tongueDrop);

  return (
    <g opacity={opacity} transform={`translate(540, 650) translate(0, ${breathe})`}>
      {/* Ambient cutaway aura */}
      <ellipse
        cx={-20}
        cy={-20}
        rx={330}
        ry={360}
        fill={oralFlow > 0.3 ? "url(#e112RedGlow)" : "url(#e112CyanGlow)"}
        opacity={0.18}
      />

      {/* Cranium & Upper Facial Bone Cutaway (Maxilla + Orbit + Nasal Cavity) */}
      <path
        d={`M -210 -290
           C -80 -350, 150 -330, 230 -190
           C 265 -125, 250 -40, 200 10
           L 135 20
           L 145 95
           L 205 140
           C 225 155, 222 185, 195 190
           L 145 192
           L 130 225
           L 55 218
           L -35 215
           L -85 245
           L -125 320
           L -220 320
           L -215 120
           C -265 40, -280 -180, -210 -290 Z`}
        fill="url(#e112Bone)"
        stroke="#0f172a"
        strokeWidth={4}
      />

      {/* Cranial Sutures ("lock like concrete") */}
      <path
        d="M -140 -260 L -115 -225 L -132 -190 L -98 -155 L -112 -118"
        fill="none"
        stroke={concreteGlow > 0.2 ? C.amber : "#475569"}
        strokeWidth={concreteGlow > 0.2 ? 5 : 3}
        strokeLinecap="round"
      />
      <path
        d="M -25 -295 L -5 -245 L -28 -200 L 5 -160"
        fill="none"
        stroke={concreteGlow > 0.2 ? C.amber : "#475569"}
        strokeWidth={concreteGlow > 0.2 ? 5 : 3}
        strokeLinecap="round"
      />

      {/* Dark Pharynx & Nasal Airway Cutaway Chamber */}
      <path
        d={`M 142 35
           C 175 45, 185 88, 155 112
           C 110 132, 35 128, -35 135
           C -75 140, -95 185, -95 255
           L -95 322
           L -168 322
           L -168 185
           C -168 95, -110 38, -25 32
           C 45 26, 105 26, 142 35 Z`}
        fill="url(#e112Airway)"
        stroke="#1e293b"
        strokeWidth={3}
      />

      {/* Nasal Turbinate Ridges */}
      <path
        d="M 118 52 C 80 46, 35 52, 5 64 M 112 74 C 72 68, 30 74, 0 86"
        fill="none"
        stroke="#334155"
        strokeWidth={6}
        strokeLinecap="round"
      />

      {/* Orbital Rim & Zygomatic Cheekbone */}
      <ellipse cx={95} cy={-55} rx={48} ry={38} fill="#0f172a" stroke="#64748b" strokeWidth={4} />
      <path
        d="M 35 -25 C 25 20, 45 55, 95 60"
        fill="none"
        stroke="#cbd5e1"
        strokeWidth={8}
        strokeLinecap="round"
      />

      {/* Hard Palate Vault (arches upward normally, flattens/caves when unsupported) */}
      <path
        d={`M 145 ${145 + palateCollapse * 0.4}
           Q 55 ${112 + palateCollapse}, -32 ${145 + palateCollapse * 0.3}`}
        fill="none"
        stroke={oralFlow > 0.4 ? C.crimson : C.cyan}
        strokeWidth={10}
        strokeLinecap="round"
      />

      {/* Upper Teeth Row */}
      {[128, 104, 80, 56, 32].map((tx, idx) => (
        <rect
          key={idx}
          x={tx - 9}
          y={152 + palateCollapse * 0.35}
          width={18}
          height={24}
          rx={4}
          fill="#f8fafc"
          stroke="#64748b"
          strokeWidth={2}
        />
      ))}

      {/* Tongue (8-muscle hydraulic organ) */}
      <path
        d={`M 125 ${168 + tongueY}
           C 105 ${128 + tongueY + tongueFlatten}, 25 ${118 + tongueY + tongueFlatten}, -38 ${155 + tongueY}
           C -62 ${172 + tongueY}, -68 ${215 + tongueY * 0.5}, -35 ${232 + tongueY * 0.4}
           C 35 ${238 + tongueY * 0.4}, 95 ${215 + tongueY * 0.6}, 125 ${168 + tongueY} Z`}
        fill="url(#e112Tongue)"
        stroke="#881337"
        strokeWidth={3}
      />

      {/* 8 Tongue Muscle Scaffold Vectors (Line 2 & Line 7) */}
      {scaffoldOn > 0.05 && (
        <g opacity={scaffoldOn}>
          {[95, 65, 35, 5, -22].map((mx, idx) => {
            const pulse = 0.65 + 0.35 * Math.sin(t * 5 + idx * 0.9);
            return (
              <g key={idx} opacity={pulse}>
                <line
                  x1={mx}
                  y1={172 + tongueY * 0.5}
                  x2={mx}
                  y2={128 + palateCollapse * 0.5}
                  stroke={C.emerald}
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${mx},120 ${mx - 8},136 ${mx + 8},136`}
                  fill={C.emerald}
                />
              </g>
            );
          })}
          {/* Diagonal truss struts */}
          <path
            d="M 105 170 L 65 130 L 35 170 L 5 130 L -22 170"
            fill="none"
            stroke={C.cyan}
            strokeWidth={2.5}
            strokeDasharray="6 5"
          />
        </g>
      )}

      {/* Hinged Lower Jaw (Mandible) + Chin */}
      <g
        transform={`translate(${jawShiftX}, ${jawShiftY}) rotate(${jawAngle}, -45, 70)`}
      >
        {/* TMJ Condyle Hinge */}
        <circle cx={-45} cy={70} r={14} fill={jawRecess > 0.2 ? C.crimson : C.cyan} opacity={0.85} />
        <path
          d={`M -52 62
             L -32 62
             L -20 198
             L 128 202
             C 155 202, 168 228, 154 256
             C 140 282, 102 288, 52 282
             L -62 268
             C -88 262, -98 232, -88 188 Z`}
          fill="url(#e112Bone)"
          stroke="#0f172a"
          strokeWidth={4}
        />
        {/* Lower Teeth */}
        {[122, 98, 74, 50, 26].map((tx, idx) => (
          <rect
            key={idx}
            x={tx - 8}
            y={180}
            width={16}
            height={22}
            rx={4}
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth={2}
          />
        ))}
      </g>

      {/* Sealed Lips vs Open Mouth Cue */}
      <path
        d={`M 192 145 Q 204 ${162 + mouthOpen * 18}, 186 ${180 + mouthOpen * 38}`}
        fill="none"
        stroke={mouthOpen < 0.2 ? C.cyan : C.crimson}
        strokeWidth={7}
        strokeLinecap="round"
      />

      {/* Glowing Blue Nasal Airway Particles (Sealed Lips) */}
      {nasalFlow > 0.05 && (
        <g opacity={nasalFlow}>
          <path
            d="M 275 88 C 195 72, 105 64, 20 75 C -65 86, -125 140, -130 295"
            fill="none"
            stroke={C.cyan}
            strokeWidth={14}
            strokeOpacity={0.22}
            strokeLinecap="round"
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const p = (t * 0.85 + i / 12) % 1;
            const px =
              p < 0.55
                ? lerp(270, -85, p / 0.55)
                : lerp(-85, -132, (p - 0.55) / 0.45);
            const py =
              p < 0.55
                ? lerp(92, 74, p / 0.55) + Math.sin(p * 12) * 8
                : lerp(74, 305, (p - 0.55) / 0.45);
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={18} fill="url(#e112CyanGlow)" opacity={0.75} />
                <circle cx={px} cy={py} r={5} fill={C.ice} />
              </g>
            );
          })}
        </g>
      )}

      {/* Glowing Red Oral Hijack Particles (Open Mouth) */}
      {oralFlow > 0.05 && (
        <g opacity={oralFlow}>
          <path
            d="M 275 180 C 185 182, 75 185, -20 190 C -95 194, -128 228, -132 308"
            fill="none"
            stroke={C.crimson}
            strokeWidth={18}
            strokeOpacity={0.25}
            strokeLinecap="round"
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const p = (t * 1.15 + i / 12) % 1;
            const px = p < 0.65 ? lerp(275, -80, p / 0.65) : lerp(-80, -132, (p - 0.65) / 0.35);
            const py =
              p < 0.65
                ? 184 + Math.sin(p * 18 + i) * 14
                : lerp(188, 310, (p - 0.65) / 0.35);
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={20} fill="url(#e112RedGlow)" opacity={0.85} />
                <circle cx={px} cy={py} r={5.5} fill="#ffe4e6" />
              </g>
            );
          })}
        </g>
      )}

      {/* Jaw Recession Arc & Vector (Line 6) */}
      {jawRecess > 0.1 && (
        <g opacity={jawRecess}>
          <path
            d="M 165 265 A 120 120 0 0 1 85 320"
            fill="none"
            stroke={C.crimson}
            strokeWidth={5}
            strokeDasharray="8 6"
          />
          <polygon points="75,324 94,306 98,328" fill={C.crimson} />
          <text x={185} y={325} fill={C.crimson} fontSize={22} fontWeight={900} fontFamily={FONT}>
            -14 mm CHIN
          </text>
        </g>
      )}

      {/* Genetics vs Force Split Cue (Line 7) */}
      {geneticsSplit > 0.05 && (
        <g opacity={geneticsSplit} transform="translate(-260, -140)">
          {Array.from({ length: 7 }).map((_, i) => {
            const yy = i * 26;
            const dx = Math.sin(t * 3 + i * 0.9) * 20;
            return (
              <g key={i}>
                <line x1={-dx} y1={yy} x2={dx} y2={yy} stroke={C.amber} strokeWidth={2.5} opacity={0.7} />
                <circle cx={-dx} cy={yy} r={5} fill={C.cyan} />
                <circle cx={dx} cy={yy} r={5} fill={C.amber} />
              </g>
            );
          })}
          <text x={0} y={208} textAnchor="middle" fill={C.amber} fontSize={18} fontWeight={800} fontFamily={FONT}>
            GENETICS?
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Stage B (Lines 4-5): Coronal/Arch Cheek Vise & 16-Teeth Collapse   */
/* ------------------------------------------------------------------ */

const PalateViseCutaway: React.FC<{
  t: number;
  viseClamp: number;     // 0..1 cheek muscles clamping inward
  archNarrow: number;    // 0..1 U-arch collapsing to V-arch & teeth crowding
  boneShift: number;     // 0..1 14 facial bone suture glow
  opacity: number;
}> = ({ t, viseClamp, archNarrow, boneShift, opacity }) => {
  if (opacity <= 0.01) return null;

  const cheekPush = viseClamp * 72;
  const halfWidth = lerp(195, 118, archNarrow);
  const pulse = Math.sin(t * 7) * (2 + viseClamp * 3);

  return (
    <g opacity={opacity} transform="translate(540, 650)">
      {/* 14 Facial Bone Frame */}
      <path
        d={`M ${-halfWidth - 95} -260
           Q 0 -330, ${halfWidth + 95} -260
           L ${halfWidth + 115} 80
           Q 0 220, ${-halfWidth - 115} 80 Z`}
        fill="url(#e112BoneDark)"
        stroke={boneShift > 0.2 ? C.amber : "#475569"}
        strokeWidth={boneShift > 0.2 ? 5 : 3}
      />

      {/* Glowing Facial Bone Suture Lines (14 bones shifting) */}
      {boneShift > 0.05 && (
        <g opacity={boneShift}>
          <path
            d={`M 0 -295 L 0 -110 M ${-halfWidth - 30} -180 L -25 -110 M ${halfWidth + 30} -180 L 25 -110`}
            fill="none"
            stroke={C.amber}
            strokeWidth={5}
            strokeDasharray="10 6"
          />
          <circle cx={0} cy={-110} r={24} fill="url(#e112AmberGlow)" />
        </g>
      )}

      {/* Palatal Vault Arch (U-shape -> narrow V-shape) */}
      <path
        d={`M ${-halfWidth} 125
           C ${-halfWidth} -175, ${halfWidth} -175, ${halfWidth} 125`}
        fill="#090d16"
        stroke={archNarrow > 0.3 ? C.crimson : C.cyan}
        strokeWidth={16}
        strokeLinecap="round"
      />

      {/* 16 Upper Teeth Along the Arch (crowding & overlapping as archNarrow -> 1) */}
      {Array.from({ length: 16 }).map((_, i) => {
        const u = (i / 15) * Math.PI; // 0 .. pi
        const crowdJitter = archNarrow * ((i % 2 === 0 ? 1 : -1) * 10);
        const crowdTilt = archNarrow * ((i % 2 === 0 ? 14 : -14));
        const tx = Math.cos(u) * (halfWidth - 6 + crowdJitter * 0.4);
        const ty = 115 - Math.sin(u) * 235 + crowdJitter * 0.6;
        return (
          <g key={i} transform={`translate(${tx}, ${ty}) rotate(${crowdTilt})`}>
            <rect
              x={-13}
              y={-15}
              width={26}
              height={30}
              rx={7}
              fill="#f8fafc"
              stroke={archNarrow > 0.4 ? C.crimson : "#475569"}
              strokeWidth={2.5}
            />
          </g>
        );
      })}

      {/* Missing Tongue Center Void */}
      <ellipse cx={0} cy={20} rx={lerp(95, 45, archNarrow)} ry={85} fill="url(#e112RedGlow)" opacity={0.28} />
      <text x={0} y={28} textAnchor="middle" fill={C.crimson} fontSize={22} fontWeight={900} fontFamily={FONT}>
        NO TONGUE BRACE
      </text>

      {/* Left & Right Buccinator Cheek Muscle Vise Clamps */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * (350 - cheekPush + pulse)}, 0)`}>
          <path
            d={`M ${side * -55} -160
               C ${side * -105} -75, ${side * -105} 75, ${side * -55} 160
               L ${side * 45} 140
               L ${side * 45} -140 Z`}
            fill="url(#e112Muscle)"
            stroke="#fecdd3"
            strokeWidth={3}
          />
          {/* Hydraulic inward vise arrows */}
          {[-70, 0, 70].map((ay) => (
            <g key={ay} transform={`translate(${side * -125}, ${ay})`}>
              <line x1={side * 55} y1={0} x2={0} y2={0} stroke={C.crimson} strokeWidth={7} strokeLinecap="round" />
              <polygon points={`0,0 ${side * 18},-11 ${side * 18},11`} fill={C.crimson} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE112: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        // Key word triggers synced to timing/e112.json
        const tConcrete = at(line, "concrete", 1.99);
        const tCaves = at(line, "caves", 3.99);
        const tGlowing = at(line, "glowing", 1.16);
        const t20k = at(line, "20,000", 2.72);
        const tBrace = at(line, "brace", 1.96);
        const tHijacks = at(line, "hijacks", 1.12);
        const tDropping = at(line, "dropping", 2.49);
        const tClamp = at(line, "clamp", 1.83);
        const tCrowd = at(line, "crowd,", 1.82);
        const tShift = at(line, "shift.", 4.06);
        const tSwings = at(line, "swings", 1.87);
        const tRecess = at(line, "recessing", 3.11);
        const tReshape = at(line, "reshape", 1.68);
        const tGenetics = at(line, "genetics?", 4.0);

        // Seamless loop back to Frame 1 at the end of Line 7
        const loopBack = lineIndex === 7 ? ramp(sceneTime, tGenetics - 0.3, 0.95) : 0;

        // Cross-fade between Stage A (Sagittal Skull) and Stage B (Palate Vise)
        const stageBOpacity =
          lineIndex === 4
            ? ramp(sceneTime, 0.08, 0.45)
            : lineIndex === 5
            ? 1 - ramp(sceneTime, tShift - 0.1, 0.5)
            : 0;
        const stageAOpacity = 1 - stageBOpacity;

        // Physical animation states
        const mouthOpen =
          lineIndex === 0
            ? lerp(0.15, 0.95, ramp(sceneTime, tCaves - 0.4, 0.7))
            : lineIndex === 1 || lineIndex === 2
            ? 0
            : lineIndex === 3
            ? ramp(sceneTime, tHijacks - 0.3, 0.6)
            : lineIndex === 6
            ? 0.9
            : lineIndex === 7
            ? lerp(0.85, 0.15, loopBack)
            : 0.9;

        const nasalFlow =
          lineIndex === 1
            ? ramp(sceneTime, tGlowing - 0.2, 0.5)
            : lineIndex === 2
            ? 0.85
            : lineIndex === 7
            ? lerp(0.2, 0.65, ramp(sceneTime, tReshape, 0.8)) * (1 - loopBack * 0.5)
            : lineIndex === 0
            ? lerp(0.5, 0.1, ramp(sceneTime, tCaves - 0.3, 0.5))
            : 0;

        const oralFlow =
          lineIndex === 0
            ? ramp(sceneTime, tCaves - 0.3, 0.6)
            : lineIndex === 3
            ? ramp(sceneTime, tHijacks - 0.2, 0.5)
            : lineIndex === 6
            ? 0.65
            : lineIndex === 7
            ? lerp(0.45, 0.15, loopBack)
            : 0;

        const tongueDrop =
          lineIndex === 0
            ? ramp(sceneTime, tCaves, 0.7)
            : lineIndex === 1 || lineIndex === 2
            ? 0
            : lineIndex === 3
            ? ramp(sceneTime, tDropping - 0.3, 0.7)
            : lineIndex === 6
            ? 1
            : lineIndex === 7
            ? lerp(0.8, 0.2, ramp(sceneTime, tReshape - 0.2, 0.9))
            : 1;

        const scaffoldOn =
          lineIndex === 2
            ? ramp(sceneTime, tBrace - 0.4, 0.55)
            : lineIndex === 7
            ? ramp(sceneTime, tReshape - 0.2, 0.7) * (1 - loopBack * 0.6)
            : 0;

        const jawRecess =
          lineIndex === 6
            ? ramp(sceneTime, tSwings - 0.2, 1.1) * 0.7 + ramp(sceneTime, tRecess - 0.2, 0.7) * 0.3
            : lineIndex === 7
            ? lerp(0.85, 0.05, loopBack)
            : 0;

        const concreteGlow =
          lineIndex === 0
            ? ramp(sceneTime, tConcrete - 0.3, 0.5) * (1 - ramp(sceneTime, tCaves, 0.4))
            : lineIndex === 7
            ? ramp(sceneTime, tReshape, 0.7)
            : 0;

        const viseClamp = lineIndex === 4 ? ramp(sceneTime, tClamp - 0.3, 0.8) : lineIndex === 5 ? 1 : 0;
        const archNarrow = lineIndex === 5 ? ramp(sceneTime, tCrowd - 0.5, 1.1) : 0;
        const boneShift = lineIndex === 5 ? ramp(sceneTime, tShift - 0.8, 0.7) : 0;
        const geneticsSplit = lineIndex === 7 ? ramp(sceneTime, tGenetics - 0.6, 0.6) * (1 - loopBack * 0.8) : 0;

        // Live counters & short HUD tags (1-3 words / numbers)
        const breaths = lineIndex === 1 ? Math.round(lerp(1200, 20000, ramp(sceneTime, t20k - 1.5, 1.7))) : 20000;
        const years = lineIndex === 6 ? Math.round(lerp(0, 10, ramp(sceneTime, 0.3, 3.2))) : 0;

        const topHud = (() => {
          if (lineIndex === 0) return { label: "SKULL FORCE · CONCRETE LOCK", color: C.amber };
          if (lineIndex === 1) return { label: `${breaths.toLocaleString()} BREATHS / DAY`, color: C.cyan };
          if (lineIndex === 2) return { label: "8 MUSCLES · UPWARD BRACE", color: C.emerald };
          if (lineIndex === 3) return { label: "ORAL HIJACK · TONGUE FLAT", color: C.crimson };
          if (lineIndex === 4) return { label: "CHEEK VISE · 16 TEETH", color: C.crimson };
          if (lineIndex === 5) return { label: "14 FACIAL BONES SHIFT", color: C.amber };
          if (lineIndex === 6) return { label: `YEAR ${years} · JAW RECESSION`, color: C.crimson };
          return { label: "POSTURE VS GENETICS", color: C.cyan };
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
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e112Bg)" />

            {/* Subtle cephalometric calibration grid */}
            <g opacity={0.11}>
              {[240, 440, 640, 840, 1040].map((y) => (
                <line key={y} x1={0} y1={y} x2={1080} y2={y} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[220, 540, 860].map((x) => (
                <line key={x} x1={x} y1={160} x2={x} y2={1160} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Scale Reference (Left mm Ruler + Right Concrete Block) */}
            <ScaleReference
              jawShiftMm={jawRecess * 14}
              concretePulse={concreteGlow}
              opacity={stageAOpacity}
            />

            {/* Continuous 3D Cutaway Stages inside Safe Art Zone (y=160..1180) */}
            <SagittalSkullCutaway
              t={globalTime}
              mouthOpen={mouthOpen}
              nasalFlow={nasalFlow}
              oralFlow={oralFlow}
              tongueDrop={tongueDrop}
              scaffoldOn={scaffoldOn}
              jawRecess={jawRecess}
              concreteGlow={concreteGlow}
              geneticsSplit={geneticsSplit}
              opacity={stageAOpacity}
            />

            <PalateViseCutaway
              t={globalTime}
              viseClamp={viseClamp}
              archNarrow={archNarrow}
              boneShift={boneShift}
              opacity={stageBOpacity}
            />

            {/* Top HUD Pill (y=210, inside y=160..1180) */}
            <HudPill x={540} y={210} label={topHud.label} color={topHud.color} scale={hudScale} />

            {/* Secondary Safe-Zone Metric Pill (y=1110) */}
            {lineIndex === 0 && (
              <HudPill x={540} y={1110} label="AIRWAY: OPEN MOUTH COLLAPSE" color={C.crimson} />
            )}
            {lineIndex === 2 && (
              <HudPill x={540} y={1110} label="PALATE SCAFFOLD ACTIVE" color={C.emerald} />
            )}
            {lineIndex === 4 && (
              <HudPill x={540} y={1110} label="UNOPPOSED INWARD CLAMP" color={C.crimson} />
            )}
            {lineIndex === 5 && (
              <HudPill x={540} y={1110} label="ARCH NARROWING · CROWDING" color={C.amber} />
            )}
            {lineIndex === 6 && (
              <HudPill x={540} y={1110} label="CHIN SHIFT: -14 MM" color={C.crimson} />
            )}
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e112",
  component: EpisodeE112,
  flags: {},
};

export default def;
