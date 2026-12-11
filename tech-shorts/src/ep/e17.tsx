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
  orange: "#f97316",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  gold: "#fde047",
  ice: "#bae6fd",
};

const ramp = (t: number, start: number, dur = 0.35) =>
  clamp01((t - start) / Math.max(0.05, dur));

const easeOut = (u: number) => {
  const c = clamp01(u);
  return 1 - (1 - c) * (1 - c) * (1 - c);
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);

function pop(fps: number, t: number, triggerSec: number, damping = 13, stiffness = 190): number {
  if (t < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((t - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

function hash(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/* ------------------------------------------------------------------ */
/* Shared Defs & Reusable Physical Macro Components                    */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e17Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#040814" />
      <stop offset="50%" stopColor="#0b1426" />
      <stop offset="100%" stopColor="#050912" />
    </linearGradient>
    <linearGradient id="e17Bench" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="15%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#090f1d" />
    </linearGradient>
    <linearGradient id="e17Glass" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.92} />
      <stop offset="35%" stopColor="#38bdf8" stopOpacity={0.55} />
      <stop offset="75%" stopColor="#0284c7" stopOpacity={0.72} />
      <stop offset="100%" stopColor="#bae6fd" stopOpacity={0.88} />
    </linearGradient>
    <linearGradient id="e17Molten" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fef08a" />
      <stop offset="40%" stopColor="#f97316" />
      <stop offset="85%" stopColor="#dc2626" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </linearGradient>
    <linearGradient id="e17Water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.28} />
      <stop offset="35%" stopColor="#0284c7" stopOpacity={0.52} />
      <stop offset="100%" stopColor="#082f49" stopOpacity={0.86} />
    </linearGradient>
    <linearGradient id="e17Copper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fde68a" />
      <stop offset="40%" stopColor="#d97706" />
      <stop offset="85%" stopColor="#92400e" />
      <stop offset="100%" stopColor="#451a03" />
    </linearGradient>
    <linearGradient id="e17Steel" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="35%" stopColor="#e2e8f0" />
      <stop offset="70%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <linearGradient id="e17Skin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f5c6a5" />
      <stop offset="60%" stopColor="#d99b78" />
      <stop offset="100%" stopColor="#a66b4c" />
    </linearGradient>
    <radialGradient id="e17GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e17GlowOrange" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <filter id="e17Blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="10" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

const HudPill: React.FC<{ x: number; y: number; label: string; color?: string; scale?: number }> = ({
  x,
  y,
  label,
  color = C.cyan,
  scale = 1,
}) => {
  const w = Math.max(220, label.length * 18 + 46);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="rgba(2, 6, 23, 0.88)" stroke={color} strokeWidth={3} />
      <text x={0} y={9} textAnchor="middle" fill="#f8fafc" fontFamily={FONT} fontSize={26} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

const LabBackdrop: React.FC<{ benchY?: number; grid?: boolean }> = ({ benchY = 890, grid = true }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e17Bg)" />
    <ellipse cx={540} cy={520} rx={520} ry={340} fill="url(#e17GlowCyan)" opacity={0.14} />
    {grid &&
      Array.from({ length: 7 }).map((_, i) => (
        <line key={i} x1={i * 180} y1={0} x2={i * 180} y2={benchY} stroke="#1e293b" strokeWidth={2} opacity={0.38} />
      ))}
    <rect x={0} y={benchY} width={1080} height={1920 - benchY} fill="url(#e17Bench)" />
    <line x1={0} y1={benchY} x2={1080} y2={benchY} stroke="#64748b" strokeWidth={4} />
  </g>
);

/** Reusable Prince Rupert's Drop centered with head around (0, 0) and tail extending right (+x). */
const DROP_PATH =
  "M -110 0 C -110 -78 -35 -112 36 -84 C 102 -58 158 -22 250 -10 C 330 -3 410 -2 475 0 C 410 2 330 3 250 10 C 158 22 102 58 36 84 C -35 112 -110 78 -110 0 Z";

const RupertsDrop: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rot?: number;
  fill?: string;
  stroke?: string;
  opacity?: number;
  coreFill?: string;
  coreScale?: number;
}> = ({
  x,
  y,
  scale = 1,
  rot = 0,
  fill = "url(#e17Glass)",
  stroke = "#bae6fd",
  opacity = 1,
  coreFill,
  coreScale = 0.62,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <path d={DROP_PATH} fill={fill} stroke={stroke} strokeWidth={4} />
    {coreFill && (
      <path
        d={DROP_PATH}
        transform={`translate(${lerp(-18, 12, 1 - coreScale)}, 0) scale(${coreScale}, ${coreScale * 0.9})`}
        fill={coreFill}
        opacity={0.9}
      />
    )}
    {/* Specular glass highlight */}
    <path d="M -82 -26 C -58 -68 12 -74 68 -48" fill="none" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.7} />
    <ellipse cx={-56} cy={-44} rx={22} ry={10} transform="rotate(-24 -56 -44)" fill="#ffffff" opacity={0.55} />
  </g>
);

const LabClamp: React.FC<{ x: number; y: number; benchY?: number }> = ({ x, y, benchY = 890 }) => (
  <g>
    <rect x={x - 16} y={y + 24} width={32} height={benchY - y - 24} fill="url(#e17Steel)" stroke="#1e293b" strokeWidth={3} />
    <rect x={x - 75} y={benchY - 22} width={150} height={26} rx={8} fill="#334155" stroke="#64748b" strokeWidth={3} />
    <rect x={x - 28} y={y - 34} width={56} height={68} rx={12} fill="#475569" stroke="#cbd5e1" strokeWidth={3} />
    <circle cx={x} cy={y} r={10} fill="#94a3b8" />
  </g>
);

const Bullet: React.FC<{ x: number; y: number; scale?: number; crushed?: number }> = ({ x, y, scale = 1, crushed = 0 }) => {
  const sx = lerp(1, 0.34, crushed);
  const sy = lerp(1, 1.75, crushed);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * sx}, ${scale * sy})`}>
      <rect x={-78} y={-22} width={56} height={44} rx={4} fill="#b45309" stroke="#451a03" strokeWidth={2} />
      <path d="M -22 -22 L 32 -20 C 66 -15 86 -6 86 0 C 86 6 66 15 32 20 L -22 22 Z" fill="url(#e17Copper)" stroke="#451a03" strokeWidth={3} />
      <line x1={-10} y1={-12} x2={52} y2={-8} stroke="#fef3c7" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
    </g>
  );
};

const DebrisBurst: React.FC<{ cx: number; cy: number; progress: number; count?: number; color?: string; spread?: number }> = ({
  cx,
  cy,
  progress,
  count = 22,
  color = "#e0f2fe",
  spread = 280,
}) => {
  if (progress <= 0) return null;
  const p = easeOut(progress);
  return (
    <g opacity={1 - clamp01((progress - 0.55) / 0.45)}>
      {Array.from({ length: count }).map((_, i) => {
        const ang = (hash(i + 1) - 0.5) * Math.PI * 1.95;
        const dist = (0.35 + hash(i + 40) * 0.85) * spread * p;
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist + p * p * 95;
        const r = 4 + hash(i + 90) * 11;
        return <polygon key={i} points={`${px},${py - r} ${px + r},${py} ${px},${py + r * 0.7} ${px - r * 0.8},${py}`} fill={color} />;
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes 0..8                                                         */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSnap = at(line, "snapping", 2.26);
  const tExplode = at(line, "explodes", 5.7);
  const preImpact = easeOut(ramp(t, 0.05, tExplode - 0.15));
  const impact = ramp(t, tExplode - 0.08, 0.36);
  const bulletX = impact > 0 ? 405 : lerp(130, 395, preImpact);
  const pillPop = pop(fps, t, tExplode, 12, 200);

  return (
    <g>
      <LabBackdrop benchY={920} />
      <LabClamp x={795} y={560} benchY={920} />

      {/* Motion streaks behind incoming bullet */}
      {impact === 0 && (
        <g opacity={0.55}>
          <line x1={bulletX - 240} y1={542} x2={bulletX - 70} y2={542} stroke={C.amber} strokeWidth={5} strokeLinecap="round" />
          <line x1={bulletX - 190} y1={576} x2={bulletX - 65} y2={576} stroke={C.gold} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}

      {/* Anticipated false-picture crack ghost around "snapping" */}
      {t >= tSnap - 0.2 && impact === 0 && (
        <path
          d="M 480 490 L 520 555 L 490 615"
          fill="none"
          stroke={C.crimson}
          strokeWidth={5}
          strokeDasharray="10 10"
          opacity={0.45 + 0.3 * Math.sin(t * 14)}
        />
      )}

      {/* Intact Prince Rupert's Drop */}
      <RupertsDrop x={545} y={560} scale={0.96} />

      {/* Bullet + impact explosion */}
      <Bullet x={bulletX} y={560} scale={1.15} crushed={impact} />
      {impact > 0 && (
        <g>
          <circle cx={425} cy={560} r={40 + easeOut(impact) * 150} fill="none" stroke={C.amber} strokeWidth={8 * (1 - impact)} />
          <circle cx={425} cy={560} r={85 * (1 - impact * 0.5)} fill="url(#e17GlowOrange)" opacity={1 - impact * 0.65} />
          <DebrisBurst cx={420} cy={560} progress={impact} count={24} color="#fbbf24" spread={260} />
        </g>
      )}

      <HudPill
        x={540}
        y={250}
        label={impact > 0.2 ? "LEAD SHATTERED · GLASS INTACT" : "GLASS BEAD VS .22 BULLET"}
        color={impact > 0.2 ? C.emerald : C.cyan}
        scale={impact > 0.2 ? Math.max(0.95, pillPop) : 1}
      />
    </g>
  );
};

const Scene1TailPinch: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tPinch = at(line, "pinch", 0.26);
  const tDetonate = at(line, "detonates", 4.95);
  const pinchU = easeOut(ramp(t, tPinch, 0.9));
  const boom = ramp(t, tDetonate - 0.08, 0.55);
  const gap = lerp(95, 10, pinchU);
  const pillPop = pop(fps, t, tDetonate, 12, 200);

  return (
    <g>
      <LabBackdrop benchY={940} />
      {boom < 0.25 && <RupertsDrop x={430} y={560} scale={0.95} opacity={1 - boom * 4} />}

      {/* Two fingers pinching the hair-thin tail */}
      <g transform={`translate(825, ${560 - gap})`}>
        <rect x={-48} y={-230} width={96} height={225} rx={48} fill="url(#e17Skin)" stroke="#7c2d12" strokeWidth={3} />
        <rect x={-26} y={-44} width={52} height={32} rx={14} fill="#fde8d7" opacity={0.65} />
      </g>
      <g transform={`translate(825, ${560 + gap})`}>
        <rect x={-48} y={5} width={96} height={225} rx={48} fill="url(#e17Skin)" stroke="#7c2d12" strokeWidth={3} />
      </g>

      {/* Detonation shock & glass powder cloud */}
      {boom > 0 && (
        <g>
          <circle cx={460} cy={560} r={60 + easeOut(boom) * 290} fill="url(#e17GlowCyan)" opacity={1 - boom * 0.75} />
          <DebrisBurst cx={450} cy={560} progress={boom} count={36} color="#e0f2fe" spread={360} />
          <DebrisBurst cx={620} cy={560} progress={boom} count={20} color="#7dd3fc" spread={250} />
        </g>
      )}

      <HudPill
        x={540}
        y={250}
        label={boom > 0.15 ? "DETONATED INTO POWDER" : "PINCH THE HAIR-THIN TAIL"}
        color={boom > 0.15 ? C.crimson : C.amber}
        scale={boom > 0.15 ? Math.max(0.95, pillPop) : 1}
      />
    </g>
  );
};

const Scene2MoltenQuench: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tDrip = at(line, "drips", 1.04);
  const tWater = at(line, "water", 3.4);
  const fallU = easeOut(ramp(t, tDrip, Math.max(1.2, tWater - tDrip)));
  const splashU = ramp(t, tWater - 0.15, 0.7);
  const dropY = lerp(330, 745, fallU);
  const pillPop = pop(fps, t, tDrip + 0.3, 13, 190);

  return (
    <g>
      <LabBackdrop benchY={1080} grid={false} />
      {/* Crucible nozzle at top */}
      <path d="M 430 120 L 650 120 L 585 265 L 495 265 Z" fill="#334155" stroke="#94a3b8" strokeWidth={4} />
      <ellipse cx={540} cy={265} rx={44} ry={12} fill="#f97316" />

      {/* Freezing water tank */}
      <rect x={140} y={620} width={800} height={460} rx={24} fill="url(#e17Water)" stroke="#7dd3fc" strokeWidth={5} />
      <line x1={145} y1={635} x2={935} y2={635} stroke="#e0f2fe" strokeWidth={5} opacity={0.75} />

      {/* Falling molten teardrop */}
      <g transform={`translate(540, ${dropY}) rotate(90)`}>
        <ellipse cx={0} cy={0} rx={110} ry={95} fill="url(#e17GlowOrange)" opacity={0.75} />
        <RupertsDrop x={0} y={0} scale={0.55} fill="url(#e17Molten)" stroke="#fef08a" />
      </g>

      {/* Steam bubbles on entry */}
      {splashU > 0 && (
        <g opacity={0.85}>
          {Array.from({ length: 12 }).map((_, i) => {
            const bx = 460 + (hash(i + 3) - 0.5) * 190;
            const by = 640 + (1 - splashU) * 120 - hash(i + 15) * 90;
            return <circle key={i} cx={bx} cy={by} r={6 + hash(i + 29) * 10} fill="#e0f2fe" opacity={0.65} />;
          })}
        </g>
      )}

      <HudPill x={540} y={190} label="MOLTEN > 1,000°C → 0°C WATER" color={C.orange} scale={Math.max(0.94, pillPop)} />
    </g>
  );
};

const Scene3FrozenShell: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFreeze = at(line, "freezes", 0.88);
  const tShell = at(line, "compressed", 3.88);
  const freezeU = easeOut(ramp(t, tFreeze, 1.4));
  const compU = easeOut(ramp(t, tShell - 0.4, 0.8));
  const pillPop = pop(fps, t, tShell, 13, 190);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#04182b" />
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e17Water)" opacity={0.55} />

      {/* Drop with freezing outer shell + glowing molten core */}
      <RupertsDrop
        x={445}
        y={590}
        scale={1.32}
        fill="url(#e17Glass)"
        stroke={freezeU > 0.2 ? C.cyan : "#fef08a"}
        coreFill="url(#e17Molten)"
        coreScale={lerp(0.84, 0.62, freezeU)}
      />

      {/* Inward compression arrows locking the outer shell */}
      {compU > 0 && (
        <g opacity={compU}>
          {[
            { x: 310, y: 405, a: 45 },
            { x: 455, y: 375, a: 90 },
            { x: 615, y: 430, a: 125 },
            { x: 310, y: 775, a: -45 },
            { x: 455, y: 805, a: -90 },
            { x: 615, y: 750, a: -125 },
          ].map((ar, idx) => (
            <g key={idx} transform={`translate(${ar.x}, ${ar.y}) rotate(${ar.a})`}>
              <line x1={-46} y1={0} x2={12} y2={0} stroke={C.cyan} strokeWidth={8} strokeLinecap="round" />
              <polygon points="18,0 -2,-13 -2,13" fill={C.cyan} />
            </g>
          ))}
        </g>
      )}

      <HudPill x={540} y={240} label="OUTER SHELL: FROZEN & COMPRESSED" color={C.cyan} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

const Scene4CoreShrinks: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tShrink = at(line, "shrinks,", 3.12);
  const shrinkU = easeOut(ramp(t, tShrink - 0.5, 2.0));
  const coreScale = lerp(0.68, 0.48, shrinkU);
  const pillPop = pop(fps, t, tShrink, 13, 190);

  return (
    <g>
      <LabBackdrop benchY={960} />
      {/* Frozen outer armor */}
      <RupertsDrop x={445} y={580} scale={1.32} fill="url(#e17Glass)" stroke={C.cyan} coreFill="#ef4444" coreScale={coreScale} />

      {/* Inward tension lines pulling against outer shell */}
      {shrinkU > 0.1 && (
        <g opacity={shrinkU} filter="url(#e17Blur)">
          {[
            { x1: 350, y1: 495, x2: 410, y2: 535 },
            { x1: 525, y1: 485, x2: 495, y2: 535 },
            { x1: 350, y1: 665, x2: 410, y2: 625 },
            { x1: 525, y1: 675, x2: 495, y2: 625 },
          ].map((l, i) => (
            <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={C.crimson} strokeWidth={6} strokeDasharray="8 6" />
          ))}
        </g>
      )}

      <HudPill x={540} y={240} label="CORE COOLS & SHRINKS INWARD" color={C.crimson} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

const Scene5OppositeForces: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tOuter = at(line, "outer", 3.68);
  const tCore = at(line, "stretched", 6.17);
  const outerU = easeOut(ramp(t, tOuter - 0.3, 0.6));
  const coreU = easeOut(ramp(t, tCore - 0.3, 0.6));
  const pulse = 1 + 0.04 * Math.sin(t * 7);

  return (
    <g>
      <LabBackdrop benchY={970} />
      <RupertsDrop
        x={445}
        y={590}
        scale={1.34}
        fill="url(#e17Glass)"
        stroke={C.cyan}
        coreFill={coreU > 0.1 ? "#f43f5e" : "#fb7185"}
        coreScale={0.54}
      />

      {/* Outer compression vectors (Cyan) */}
      <g opacity={0.35 + 0.65 * outerU} transform={`scale(${pulse})`} style={{ transformOrigin: "445px 590px" }}>
        <path d="M 305 440 L 348 470 M 455 395 L 455 442 M 305 740 L 348 710 M 455 785 L 455 738" stroke={C.cyan} strokeWidth={10} strokeLinecap="round" />
      </g>

      {/* Inner tension vectors (Crimson) */}
      <g opacity={0.25 + 0.75 * coreU}>
        <line x1={380} y1={590} x2={520} y2={590} stroke={C.gold} strokeWidth={7} strokeDasharray="10 8" />
        <polygon points="362,590 390,576 390,604" fill={C.gold} />
        <polygon points="538,590 510,576 510,604" fill={C.gold} />
      </g>

      <HudPill x={320} y={240} label="OUTER: COMPRESSED" color={C.cyan} scale={0.9 + 0.1 * pop(fps, t, tOuter)} />
      <HudPill x={760} y={240} label="CORE: STRETCHED" color={C.crimson} scale={0.9 + 0.1 * pop(fps, t, tCore)} />
    </g>
  );
};

const Scene6BulletCrushed: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSlam = at(line, "slams", 0.96);
  const tCrush = at(line, "crushes", 5.36);
  const slamU = easeOut(ramp(t, 0.05, tSlam));
  const impactU = ramp(t, tSlam, 0.45);
  const crushU = easeOut(ramp(t, tCrush - 0.6, 0.8));
  const bulletX = impactU > 0 ? 395 : lerp(120, 390, slamU);
  const pillPop = pop(fps, t, tCrush - 0.5, 12, 195);

  return (
    <g>
      <LabBackdrop benchY={930} />
      <LabClamp x={800} y={560} benchY={930} />
      <RupertsDrop x={545} y={560} scale={0.98} stroke={C.cyan} />

      {/* Compression shockwave arcs absorbing the blow */}
      {impactU > 0 && (
        <g opacity={1 - impactU * 0.4}>
          <path d="M 450 475 C 495 510 495 610 450 645" fill="none" stroke={C.cyan} strokeWidth={8} />
          <path d="M 485 455 C 540 500 540 620 485 665" fill="none" stroke={C.sky} strokeWidth={6} opacity={0.7} />
        </g>
      )}

      <Bullet x={bulletX} y={560} scale={1.15} crushed={Math.max(impactU * 0.6, crushU)} />
      {impactU > 0 && <DebrisBurst cx={415} cy={560} progress={Math.max(impactU, crushU)} count={22} color="#fbbf24" spread={240} />}

      <HudPill x={540} y={240} label="COMPRESSION CRUSHES LEAD" color={C.emerald} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

const Scene7SupersonicCrack: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tCrack = at(line, "crack", 1.93);
  const tSpeed = at(line, "1,400", 5.69);
  const raceU = easeOut(ramp(t, tCrack, 2.2));
  const pillPop = pop(fps, t, tSpeed - 0.4, 12, 200);

  return (
    <g>
      <LabBackdrop benchY={940} />
      <RupertsDrop x={460} y={560} scale={1.08} stroke={C.cyan} coreFill="#f43f5e" coreScale={0.56} />

      {/* Steel nipper nicking the tail */}
      <polygon points="925,450 960,552 985,450" fill="url(#e17Steel)" stroke="#1e293b" strokeWidth={3} />
      <polygon points="925,670 960,568 985,670" fill="url(#e17Steel)" stroke="#1e293b" strokeWidth={3} />

      {/* Supersonic fracture wave racing right-to-left from tail to head */}
      {raceU > 0 && (
        <g filter="url(#e17Blur)">
          <path
            d={`M 960 560 L ${lerp(960, 380, raceU)} ${560 + Math.sin(raceU * 28) * 18} L ${lerp(960, 360, raceU)} ${
              560 - Math.cos(raceU * 22) * 22
            }`}
            fill="none"
            stroke="#fef08a"
            strokeWidth={9}
            strokeLinecap="round"
          />
          <circle cx={lerp(960, 380, raceU)} cy={560} r={28} fill="url(#e17GlowOrange)" />
        </g>
      )}

      <HudPill x={540} y={240} label="CRACK SPEED: 1,400+ M/S" color={C.gold} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

const Scene8InsideOutDust: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRips = at(line, "rips", 1.36);
  const tDust = at(line, "dust.", 6.36);
  const ripU = ramp(t, tRips - 0.2, 1.4);
  const pillPop = pop(fps, t, Math.min(3.5, tDust - 1.2), 12, 195);

  return (
    <g>
      <LabBackdrop benchY={940} />
      {ripU < 0.35 && <RupertsDrop x={510} y={560} scale={1.04} opacity={1 - ripU * 2.8} />}

      {/* Expanding internal explosion & fine glass dust */}
      <circle cx={520} cy={560} r={70 + easeOut(ripU) * 320} fill="url(#e17GlowCyan)" opacity={1 - ripU * 0.7} />
      <DebrisBurst cx={520} cy={560} progress={Math.max(0.08, ripU)} count={42} color="#e0f2fe" spread={420} />
      <DebrisBurst cx={610} cy={560} progress={Math.max(0.05, ripU * 0.9)} count={24} color="#38bdf8" spread={290} />

      <HudPill x={540} y={240} label="BULLETPROOF GLASS → DUST" color={C.crimson} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE17: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1TailPinch t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2MoltenQuench t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3FrozenShell t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4CoreShrinks t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5OppositeForces t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6BulletCrushed t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 7 && <Scene7SupersonicCrack t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 8 && <Scene8InsideOutDust t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e17",
  component: EpisodeE17,
  flags: { progress: true, chapters: true },
};

export default def;
