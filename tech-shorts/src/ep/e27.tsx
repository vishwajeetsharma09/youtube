import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  amber: "#f59e0b",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  steel: "#cbd5e1",
  slate: "#475569",
  white: "#f8fafc",
  yolk: "#facc15",
  shell: "#f5e6d3",
  shellDark: "#d6b89c",
};

const ramp = (t: number, start: number, dur = 0.35) =>
  clamp01((t - start) / Math.max(0.05, dur));

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);

function pop(fps: number, t: number, triggerSec: number, damping = 13, stiffness = 190): number {
  if (t < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((t - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

/* ------------------------------------------------------------------ */
/* Shared Gradients & Reusable Macro Components                        */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e27LabBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="48%" stopColor="#0b1528" />
      <stop offset="100%" stopColor="#111827" />
    </linearGradient>
    <linearGradient id="e27Steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="30%" stopColor="#cbd5e1" />
      <stop offset="58%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e27SteelV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="50%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <radialGradient id="e27Egg" cx="0.38" cy="0.32" r="0.68">
      <stop offset="0%" stopColor="#fffaf2" />
      <stop offset="55%" stopColor="#f3dec4" />
      <stop offset="100%" stopColor="#b89472" />
    </radialGradient>
    <linearGradient id="e27GelPad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#67e8f9" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#0ea5e9" stopOpacity={0.48} />
      <stop offset="100%" stopColor="#1e3a8a" stopOpacity={0.75} />
    </linearGradient>
    <linearGradient id="e27MetallicCoat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="35%" stopColor="#f1f5f9" />
      <stop offset="65%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <radialGradient id="e27GlowRed" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fda4af" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e27GlowGreen" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#bbf7d0" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22c55e" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e27GlowBlue" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#bae6fd" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#3b82f6" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e27GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#22d3ee" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
  </defs>
);

const LabBackdrop: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e27LabBg)" />
    {/* Subtle optical workbench perspective grid */}
    <ellipse cx={540} cy={1120} rx={680} ry={160} fill="#0f172a" opacity={0.7} />
    {[0, 1, 2, 3, 4].map((i) => (
      <line
        key={i}
        x1={80}
        y1={280 + i * 190}
        x2={1000}
        y2={280 + i * 190}
        stroke={C.sky}
        strokeWidth={1.5}
        opacity={0.07}
      />
    ))}
    {[0, 1, 2, 3].map((i) => {
      const y = 260 + i * 210;
      const x = ((t * (110 + i * 25) + i * 260) % 1240) - 160;
      return <rect key={i} x={x} y={y} width={90} height={2} rx={1} fill={C.cyan} opacity={0.14} />;
    })}
  </g>
);

const HudPill: React.FC<{ x: number; y: number; label: string; color?: string; scale?: number }> = ({
  x,
  y,
  label,
  color = C.cyan,
  scale = 1,
}) => {
  const w = Math.max(300, label.length * 15.5 + 78);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-27} width={w} height={54} rx={27} fill="rgba(2, 6, 23, 0.92)" stroke={color} strokeWidth={3} />
      <circle cx={-w / 2 + 26} cy={0} r={7} fill={color} />
      <text x={10} y={8} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={21} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

const HumanHandScale: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`}>
    {/* Everyday 18cm human hand silhouette + ruler */}
    <path
      d="M-16,40 L-16,-14 L-26,-34 C-28,-39 -21,-43 -18,-37 L-10,-20 L-10,-58 C-10,-64 -2,-64 -2,-58 L-2,-24 L4,-64 C4,-70 12,-70 12,-64 L12,-24 L18,-56 C18,-62 26,-62 26,-56 L24,-18 L34,-34 C38,-38 44,-33 40,-27 L24,4 L22,40 Z"
      fill="#334155"
      stroke={C.steel}
      strokeWidth={2.5}
    />
    <line x1={-38} y1={-68} x2={-38} y2={40} stroke={C.amber} strokeWidth={2.5} />
    <line x1={-45} y1={-68} x2={-31} y2={-68} stroke={C.amber} strokeWidth={2.5} />
    <line x1={-45} y1={40} x2={-31} y2={40} stroke={C.amber} strokeWidth={2.5} />
    <text x={2} y={68} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontSize={17} fontWeight={800}>
      18cm HAND
    </text>
  </g>
);

const EggShape: React.FC<{ x: number; y: number; scale?: number; cracked?: number }> = ({
  x,
  y,
  scale = 1,
  cracked = 0,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <ellipse cx={0} cy={128} rx={72} ry={16} fill="#020617" opacity={0.55} />
    <path
      d="M0,-115 C56,-115 84,-35 84,32 C84,92 48,120 0,120 C-48,120 -84,92 -84,32 C-84,-35 -56,-115 0,-115 Z"
      fill="url(#e27Egg)"
      stroke={C.shellDark}
      strokeWidth={3}
    />
    {cracked > 0.05 && (
      <g opacity={clamp01(cracked)}>
        {/* Jagged fracture lines + yolk spill */}
        <path
          d="M-68,6 L-28,22 L-10,-8 L16,28 L42,4 L74,18"
          fill="none"
          stroke="#451a03"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <path
          d="M-24,22 L-36,68 M16,28 L26,76"
          fill="none"
          stroke="#451a03"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d="M-22,22 C-16,58 -4,88 8,92 C20,96 26,64 16,28 Z"
          fill={C.yolk}
          opacity={0.92}
        />
        <polygon points="-92,-12 -74,-24 -78,-4" fill={C.shell} />
        <polygon points="88,-16 106,-4 84,8" fill={C.shell} />
      </g>
    )}
  </g>
);

const RobotGripperPair: React.FC<{
  t: number;
  leftSqueeze: number;
  rightGlow: number;
  eggCracked: number;
}> = ({ t, leftSqueeze, rightGlow, eggCracked }) => {
  const leftJawGap = lerp(84, 52, leftSqueeze);
  const rightJawGap = 82 + Math.sin(t * 2.5) * 1.5;

  return (
    <g>
      {/* LEFT GRIPPER: RIGID STEEL CLAW */}
      <g transform="translate(295, 670)">
        {/* Wrist & linkage */}
        <rect x={-52} y={-320} width={104} height={95} rx={16} fill="url(#e27Steel)" stroke="#64748b" strokeWidth={3} />
        <rect x={-110} y={-230} width={220} height={36} rx={10} fill="url(#e27SteelV)" stroke="#64748b" strokeWidth={2.5} />
        {/* Left & Right rigid steel fingers */}
        <path
          d={`M${-leftJawGap - 38},-194 L${-leftJawGap},-194 L${-leftJawGap + 8},35 L${-leftJawGap - 30},35 Z`}
          fill="url(#e27Steel)"
          stroke="#475569"
          strokeWidth={3}
        />
        <path
          d={`M${leftJawGap},-194 L${leftJawGap + 38},-194 L${leftJawGap + 30},35 L${leftJawGap - 8},35 Z`}
          fill="url(#e27Steel)"
          stroke="#475569"
          strokeWidth={3}
        />
        <EggShape x={0} y={10} scale={0.95} cracked={eggCracked} />
        {eggCracked > 0.2 && (
          <circle cx={0} cy={15} r={120} fill="url(#e27GlowRed)" opacity={0.45 * eggCracked} />
        )}
      </g>

      {/* RIGHT GRIPPER: GELSIGHT OPTICAL TACTILE FINGER */}
      <g transform="translate(785, 670)">
        <rect x={-52} y={-320} width={104} height={95} rx={16} fill="url(#e27Steel)" stroke={C.cyan} strokeWidth={3} />
        <rect x={-110} y={-230} width={220} height={36} rx={10} fill="url(#e27SteelV)" stroke={C.cyan} strokeWidth={2.5} />
        {/* Left & Right tactile fingers with glowing gel pads */}
        <path
          d={`M${-rightJawGap - 42},-194 L${-rightJawGap},-194 L${-rightJawGap + 6},38 L${-rightJawGap - 34},38 Z`}
          fill="url(#e27Steel)"
          stroke="#475569"
          strokeWidth={3}
        />
        <rect
          x={-rightJawGap - 4}
          y={-52}
          width={20}
          height={84}
          rx={10}
          fill="url(#e27GelPad)"
          stroke={C.cyan}
          strokeWidth={2.5}
          opacity={0.7 + 0.3 * rightGlow}
        />
        <path
          d={`M${rightJawGap},-194 L${rightJawGap + 42},-194 L${rightJawGap + 34},38 L${rightJawGap - 6},38 Z`}
          fill="url(#e27Steel)"
          stroke="#475569"
          strokeWidth={3}
        />
        <rect
          x={rightJawGap - 16}
          y={-52}
          width={20}
          height={84}
          rx={10}
          fill="url(#e27GelPad)"
          stroke={C.cyan}
          strokeWidth={2.5}
          opacity={0.7 + 0.3 * rightGlow}
        />
        <circle cx={0} cy={-10} r={130} fill="url(#e27GlowCyan)" opacity={0.28 + 0.22 * rightGlow} />
        <EggShape x={0} y={10} scale={0.95} cracked={0} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Continuous 3D Cutaway Evolution (Lines 0 - 7)                       */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tCrush = at(line, "crushes", 4.68);
  const crush = ramp(t, tCrush, 0.35);
  const p = pop(fps, t, tCrush);

  return (
    <g>
      <LabBackdrop t={t} />
      <RobotGripperPair t={t} leftSqueeze={crush} rightGlow={0.8} eggCracked={crush} />
      <HumanHandScale x={90} y={880} />
      <HudPill x={540} y={210} label="$1M CLAWS · 60mm RAW EGG" color={C.cyan} />
      <HudPill
        x={295}
        y={1040}
        label={crush > 0.3 ? "RIGID STEEL: CRUSHED" : "RIGID STEEL CLAW"}
        color={crush > 0.3 ? C.crimson : C.steel}
        scale={0.85 + 0.1 * p}
      />
      <HudPill x={785} y={1040} label="OPTICAL GEL: INTACT" color={C.emerald} scale={0.88} />
    </g>
  );
};

const Scene1RigidBlind: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSqueeze = at(line, "squeeze", 1.66);
  const tSlip = at(line, "slip", 4.44);
  const clampAmt = ramp(t, tSqueeze, 0.7);
  const slipAmt = ramp(t, tSlip, 0.6);
  const p = pop(fps, t, tSlip);

  const jawOffset = lerp(0, 26, clampAmt);
  const slipSlide = Math.sin(t * 9) * 14 * slipAmt;

  return (
    <g>
      <LabBackdrop t={t} />
      {/* Macro zoom into rigid steel jaw squeezing egg shell */}
      <g transform="translate(540, 650)">
        {/* Steel linkage bars & gear pivot */}
        <circle cx={-320} cy={-260} r={54} fill="url(#e27Steel)" stroke={C.amber} strokeWidth={4} />
        <path d={`M-320,-260 L${-190 + jawOffset},-110`} stroke="url(#e27Steel)" strokeWidth={42} strokeLinecap="round" />
        <path
          d={`M${-240 + jawOffset},-150 L${-95 + jawOffset},-120 L${-78 + jawOffset},165 L${-220 + jawOffset},165 Z`}
          fill="url(#e27Steel)"
          stroke="#64748b"
          strokeWidth={4}
        />

        {/* Curved raw eggshell wall on right */}
        <path
          d="M-65,-240 C30,-220 95,-110 95,20 C95,150 30,240 -65,260 L260,260 L260,-240 Z"
          fill="url(#e27Egg)"
          stroke={C.shellDark}
          strokeWidth={4}
        />

        {/* Blind Crimson Force Arrows */}
        {[-65, 10, 85].map((y, idx) => (
          <g key={idx} transform={`translate(${-55 + jawOffset}, ${y})`}>
            <line x1={-80} y1={0} x2={24} y2={0} stroke={C.crimson} strokeWidth={8} />
            <polygon points="34,0 10,-14 10,14" fill={C.crimson} />
          </g>
        ))}

        {/* Microscopic Slip Vectors Missed on Contact */}
        <g transform={`translate(-70, ${slipSlide})`} opacity={0.4 + 0.6 * slipAmt}>
          <line x1={0} y1={-60} x2={0} y2={75} stroke={C.amber} strokeWidth={6} strokeDasharray="10 8" />
          <polygon points="0,90 -12,68 12,68" fill={C.amber} />
          <circle cx={0} cy={0} r={42} fill="url(#e27GlowRed)" opacity={0.55} />
        </g>

        {/* Emerging fracture */}
        <path
          d="M-62,10 L-12,26 L22,-6 L70,22"
          fill="none"
          stroke="#451a03"
          strokeWidth={5}
          opacity={clampAmt}
        />
      </g>

      <HudPill x={540} y={210} label="BLIND STEEL LINKAGE · NO FEEDBACK" color={C.crimson} />
      <HudPill
        x={540}
        y={1040}
        label="0.05mm SLIP UNDETECTED"
        color={C.amber}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

const Scene2GelMorph: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBecome = at(line, "becomes", 2.22);
  const morph = ramp(t, tBecome, 0.9);
  const p = pop(fps, t, tBecome);

  return (
    <g>
      <LabBackdrop t={t} />
      <g transform="translate(540, 660)">
        {/* Cutaway Fingertip Housing */}
        <path
          d="M-240,260 L-240,-90 C-240,-270 240,-270 240,-90 L240,260 Z"
          fill="#0f172a"
          stroke="url(#e27Steel)"
          strokeWidth={18}
        />
        {/* Acrylic Light-Guide Core */}
        <path
          d="M-195,210 L-195,-75 C-195,-210 195,-210 195,-75 L195,210 Z"
          fill="#1e293b"
          opacity={0.75}
          stroke={C.sky}
          strokeWidth={3}
        />
        {/* Glowing Silicone Gel Pad on Top */}
        <path
          d="M-215,-65 C-215,-255 215,-255 215,-65 C140,-45 -140,-45 -215,-65 Z"
          fill="url(#e27GelPad)"
          opacity={lerp(0.2, 0.95, morph)}
          stroke={C.cyan}
          strokeWidth={4}
        />
        <ellipse cx={0} cy={-165} rx={210} ry={95} fill="url(#e27GlowCyan)" opacity={0.45 * morph} />

        {/* Raw egg shell gently pressing into top of gel pad */}
        <path
          d="M-160,-340 C-70,-215 70,-215 160,-340 L210,-390 L-210,-390 Z"
          fill="url(#e27Egg)"
          stroke={C.shellDark}
          strokeWidth={4}
        />
      </g>

      <HudPill x={540} y={210} label="3D FINGERTIP CUTAWAY" color={C.sky} />
      <HudPill
        x={540}
        y={1040}
        label="SILICONE GEL PAD"
        color={C.cyan}
        scale={0.88 + 0.12 * p}
      />
    </g>
  );
};

const Scene3RgbLeds: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const redOn = ramp(t, at(line, "Red", 0.05), 0.35);
  const greenOn = ramp(t, at(line, "green", 0.34), 0.35);
  const blueOn = ramp(t, at(line, "blue", 1.24), 0.35);
  const coatPop = pop(fps, t, at(line, "metallic-coated", 3.05));

  return (
    <g>
      <LabBackdrop t={t} />
      <g transform="translate(540, 660)">
        {/* Cutaway Housing */}
        <path
          d="M-240,260 L-240,-90 C-240,-270 240,-270 240,-90 L240,260 Z"
          fill="#090f1d"
          stroke="url(#e27Steel)"
          strokeWidth={18}
        />

        {/* Metallic-Coated Elastomer Reflective Layer */}
        <path
          d="M-212,-70 C-212,-248 212,-248 212,-70"
          fill="none"
          stroke="url(#e27MetallicCoat)"
          strokeWidth={14}
          opacity={0.7 + 0.3 * coatPop}
        />
        <path
          d="M-215,-65 C-215,-255 215,-255 215,-65 C140,-45 -140,-45 -215,-65 Z"
          fill="url(#e27GelPad)"
          opacity={0.65}
        />

        {/* RED LED & Ray Cone (Left) */}
        <g opacity={redOn}>
          <circle cx={-165} cy={135} r={55} fill="url(#e27GlowRed)" />
          <polygon points="-165,135 -185,-120 40,-195" fill={C.crimson} opacity={0.22} />
          <circle cx={-165} cy={135} r={14} fill={C.crimson} stroke={C.white} strokeWidth={2.5} />
        </g>

        {/* GREEN LED & Ray Cone (Center-Bottom) */}
        <g opacity={greenOn}>
          <circle cx={0} cy={175} r={55} fill="url(#e27GlowGreen)" />
          <polygon points="0,175 -115,-175 115,-175" fill={C.emerald} opacity={0.2} />
          <circle cx={0} cy={175} r={14} fill={C.emerald} stroke={C.white} strokeWidth={2.5} />
        </g>

        {/* BLUE LED & Ray Cone (Right) */}
        <g opacity={blueOn}>
          <circle cx={165} cy={135} r={55} fill="url(#e27GlowBlue)" />
          <polygon points="165,135 -40,-195 185,-120" fill="#3b82f6" opacity={0.24} />
          <circle cx={165} cy={135} r={14} fill="#3b82f6" stroke={C.white} strokeWidth={2.5} />
        </g>

        {/* Animated RGB Photon Particles bouncing off metallic coat */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const u = (t * 1.4 + i * 0.17) % 1;
          const colors = [C.crimson, C.emerald, "#3b82f6"];
          const startX = i % 3 === 0 ? -165 : i % 3 === 1 ? 0 : 165;
          const startY = i % 3 === 1 ? 175 : 135;
          const px = lerp(startX, -90 + i * 36, u);
          const py = lerp(startY, -165, u);
          return <circle key={i} cx={px} cy={py} r={5} fill={colors[i % 3]} opacity={0.85} />;
        })}
      </g>

      <HudPill x={540} y={210} label="RGB LEDs FLOOD ELASTOMER" color={C.cyan} />
      <HudPill
        x={540}
        y={1040}
        label="METALLIC-COATED MEMBRANE"
        color={C.steel}
        scale={0.88 + 0.1 * coatPop}
      />
    </g>
  );
};

const Scene4MicroCamera: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const camPop = pop(fps, t, at(line, "micro-camera", 0.84));
  const rippleAmt = ramp(t, at(line, "ripples", 2.94), 0.7);
  const mapAmt = ramp(t, at(line, "3D", 4.12), 0.7);
  const dimpleDepth = 22 + Math.sin(t * 5) * 6 * rippleAmt;

  return (
    <g>
      <LabBackdrop t={t} />
      <g transform="translate(540, 660)">
        <path
          d="M-240,260 L-240,-90 C-240,-270 240,-270 240,-90 L240,260 Z"
          fill="#090f1d"
          stroke="url(#e27Steel)"
          strokeWidth={18}
        />

        {/* Deforming membrane under egg contact */}
        <path
          d={`M-212,-70 C-150,-210 -70,${-205 + dimpleDepth} 0,${-175 + dimpleDepth} C70,${-205 + dimpleDepth} 150,-210 212,-70`}
          fill="url(#e27GelPad)"
          stroke="url(#e27MetallicCoat)"
          strokeWidth={10}
        />

        {/* Concentric 3D Ripples on Contact Patch */}
        {[1, 2, 3].map((ring) => (
          <ellipse
            key={ring}
            cx={0}
            cy={-168 + dimpleDepth * 0.6}
            rx={ring * 42}
            ry={ring * 14}
            fill="none"
            stroke={C.cyan}
            strokeWidth={3}
            opacity={(0.8 - ring * 0.2) * (0.3 + 0.7 * mapAmt)}
          />
        ))}

        {/* Camera Field-of-View Cone */}
        <polygon points="0,155 -180,-125 180,-125" fill={C.cyan} opacity={0.18 + 0.12 * mapAmt} />
        <line x1={0} y1={155} x2={-180} y2={-125} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="8 6" />
        <line x1={0} y1={155} x2={180} y2={-125} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="8 6" />

        {/* Embedded CMOS Micro-Camera Module */}
        <g transform={`translate(0, 175) scale(${0.85 + 0.15 * camPop})`}>
          <rect x={-48} y={-28} width={96} height={56} rx={10} fill="#1e293b" stroke={C.cyan} strokeWidth={3.5} />
          <circle cx={0} cy={-14} r={20} fill="#020617" stroke={C.sky} strokeWidth={4} />
          <circle cx={0} cy={-14} r={9} fill={C.cyan} opacity={0.85} />
        </g>

        {/* Egg pressing slightly */}
        <path
          d={`M-135,${-310 + dimpleDepth * 0.5} C-55,${-175 + dimpleDepth} 55,${-175 + dimpleDepth} 135,${-310 + dimpleDepth * 0.5} L180,-370 L-180,-370 Z`}
          fill="url(#e27Egg)"
          stroke={C.shellDark}
          strokeWidth={4}
        />
      </g>

      <HudPill x={540} y={210} label="EMBEDDED MICRO-CAMERA" color={C.cyan} />
      <HudPill x={540} y={1040} label="3D TOUCH MAP · <3 ms" color={C.emerald} scale={0.9 + 0.1 * camPop} />
    </g>
  );
};

const Scene5ShearWaves: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const shearAmt = ramp(t, at(line, "shear", 1.47), 0.65);
  const p = pop(fps, t, at(line, "over-grip", 3.38));
  const waveShift = Math.sin(t * 7) * 18 * shearAmt;

  return (
    <g>
      <LabBackdrop t={t} />
      <g transform="translate(540, 650)">
        {/* Macro RGB Chromatic Shear Map inside Gel Surface */}
        <ellipse cx={0} cy={-40} rx={275} ry={175} fill="#0f172a" stroke={C.cyan} strokeWidth={5} />
        {/* RGB interference bands */}
        <ellipse cx={-60 + waveShift} cy={-45} rx={170} ry={110} fill="url(#e27GlowRed)" opacity={0.65} />
        <ellipse cx={waveShift * 0.5} cy={-35} rx={160} ry={105} fill="url(#e27GlowGreen)" opacity={0.58} />
        <ellipse cx={60 + waveShift} cy={-45} rx={170} ry={110} fill="url(#e27GlowBlue)" opacity={0.65} />

        {/* Shear Wave Vector Grid */}
        {[-120, -40, 40, 120].map((x, idx) => (
          <g key={idx} transform={`translate(${x}, -40)`}>
            <line x1={0} y1={-45} x2={waveShift * 1.4} y2={45} stroke={C.white} strokeWidth={4} opacity={0.85} />
            <polygon
              points={`${waveShift * 1.4},58 ${waveShift * 1.4 - 10},38 ${waveShift * 1.4 + 10},38`}
              fill={C.amber}
              opacity={shearAmt}
            />
          </g>
        ))}

        {/* Instant Control Pulse down Flex Cable to Motor */}
        <path d="M0,135 L0,290" stroke={C.slate} strokeWidth={24} strokeLinecap="round" />
        <circle cx={0} cy={lerp(135, 290, (t * 2.2) % 1)} r={14} fill={C.cyan} />
        <rect x={-115} y={260} width={230} height={64} rx={14} fill="#1e293b" stroke={C.emerald} strokeWidth={3.5} />
        <text x={0} y={300} textAnchor="middle" fill={C.emerald} fontFamily={FONT} fontSize={22} fontWeight={900}>
          TORQUE CLAMP: OFF
        </text>
      </g>

      <HudPill x={540} y={210} label="COLOR SHIFTS EXPOSE SHEAR" color={C.amber} />
      <HudPill
        x={540}
        y={1040}
        label="STOPPED BEFORE OVER-GRIP"
        color={C.emerald}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

const Scene6PressureEase: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const easeAmt = ramp(t, at(line, "eases", 0.72), 0.7);
  const p = pop(fps, t, at(line, "intact", 3.61));
  const forceN = lerp(8.5, 2.4, easeAmt).toFixed(1);

  return (
    <g>
      <LabBackdrop t={t} />
      <g transform="translate(540, 670)">
        <rect x={-62} y={-330} width={124} height={95} rx={16} fill="url(#e27Steel)" stroke={C.emerald} strokeWidth={3.5} />
        <rect x={-150} y={-240} width={300} height={42} rx={12} fill="url(#e27SteelV)" stroke={C.emerald} strokeWidth={3} />

        {/* Cushioned GelSight fingers holding raw egg */}
        <path d="M-135,-198 L-92,-198 L-86,45 L-128,45 Z" fill="url(#e27Steel)" stroke="#475569" strokeWidth={3} />
        <rect x={-94} y={-55} width={22} height={90} rx={11} fill="url(#e27GelPad)" stroke={C.emerald} strokeWidth={3} />

        <path d="M92,-198 L135,-198 L128,45 L86,45 Z" fill="url(#e27Steel)" stroke="#475569" strokeWidth={3} />
        <rect x={72} y={-55} width={22} height={90} rx={11} fill="url(#e27GelPad)" stroke={C.emerald} strokeWidth={3} />

        <circle cx={0} cy={-5} r={175} fill="url(#e27GlowCyan)" opacity={0.38} />
        <EggShape x={0} y={8} scale={1.15} cracked={0} />
      </g>

      <HudPill x={540} y={210} label={`GRIP FORCE: ${forceN} N · SAFE`} color={C.emerald} />
      <HudPill x={540} y={1040} label="RAW SHELL 100% INTACT" color={C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

const Scene7LoopDebate: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const optGel = pop(fps, t, at(line, "camera-gel", 1.13));
  const optSteel = pop(fps, t, at(line, "force-sensing", 2.44));
  const p = pop(fps, t, 0.08);
  const loopGlow = 0.5 + 0.5 * Math.sin(t * 5);

  return (
    <g>
      <LabBackdrop t={t} />
      <RobotGripperPair t={t} leftSqueeze={0.15} rightGlow={loopGlow} eggCracked={0} />
      <HumanHandScale x={90} y={880} />

      {/* Binary Engineering Debate Cards inside y=160..390 */}
      <g transform={`translate(285, 315) scale(${0.92 + 0.08 * optGel})`}>
        <rect x={-215} y={-44} width={430} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.cyan} strokeWidth={optGel > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={25} fontWeight={900}>
          CAMERA-GEL SKIN
        </text>
      </g>

      <g transform={`translate(795, 315) scale(${0.92 + 0.08 * optSteel})`}>
        <rect x={-215} y={-44} width={430} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.amber} strokeWidth={optSteel > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontSize={25} fontWeight={900}>
          FORCE-SENSING STEEL
        </text>
      </g>

      <HudPill
        x={540}
        y={200}
        label="YOUR CALL: GEL SKIN OR STEEL?"
        color={optSteel > 0.3 ? C.amber : C.cyan}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE27: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => (
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <SharedDefs />
          {lineIndex === 0 && <Scene0Hook t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 1 && <Scene1RigidBlind t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2GelMorph t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3RgbLeds t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4MicroCamera t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5ShearWaves t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6PressureEase t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopDebate t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e27",
  component: EpisodeE27,
};

export default def;
