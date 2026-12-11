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
  steel: "#cbd5e1",
  hotdog: "#e06c4e",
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

/* ------------------------------------------------------------------ */
/* Shared Gradients, Filters & Reusable Macro Components               */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e16Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050814" />
      <stop offset="52%" stopColor="#0d1528" />
      <stop offset="100%" stopColor="#070b14" />
    </linearGradient>
    <linearGradient id="e16TableTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#475569" />
      <stop offset="12%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e16SteelBlade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="35%" stopColor="#94a3b8" />
      <stop offset="70%" stopColor="#e2e8f0" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <linearGradient id="e16Aluminum" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="30%" stopColor="#f1f5f9" />
      <stop offset="70%" stopColor="#cbd5e1" />
      <stop offset="100%" stopColor="#64748b" />
    </linearGradient>
    <linearGradient id="e16HotDog" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f79d7e" />
      <stop offset="40%" stopColor="#e06343" />
      <stop offset="85%" stopColor="#a93b22" />
      <stop offset="100%" stopColor="#7c2815" />
    </linearGradient>
    <linearGradient id="e16Copper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fbbf24" />
      <stop offset="50%" stopColor="#d97706" />
      <stop offset="100%" stopColor="#78350f" />
    </linearGradient>
    <radialGradient id="e16CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="55%" stopColor="#06b6d4" stopOpacity={0.25} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e16SparkGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <filter id="e16Glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

const HudPill: React.FC<{
  x: number;
  y: number;
  label: string;
  color?: string;
  scale?: number;
}> = ({ x, y, label, color = C.cyan, scale = 1 }) => {
  const w = Math.max(230, label.length * 19 + 46);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-30}
        width={w}
        height={60}
        rx={30}
        fill="rgba(2, 6, 23, 0.88)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={10}
        textAnchor="middle"
        fill="#f8fafc"
        fontFamily={FONT}
        fontSize={27}
        fontWeight={800}
        letterSpacing={1}
      >
        {label}
      </text>
    </g>
  );
};

const WorkshopBackdrop: React.FC<{ tableY?: number; showCutaway?: boolean }> = ({
  tableY = 820,
  showCutaway = false,
}) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e16Bg)" />
    {/* Subtle workshop grid & ambient bench light */}
    <ellipse cx={540} cy={380} rx={480} ry={260} fill="url(#e16CyanGlow)" opacity={0.14} />
    {Array.from({ length: 7 }).map((_, i) => (
      <line
        key={i}
        x1={i * 180}
        y1={0}
        x2={i * 180}
        y2={tableY}
        stroke="#1e293b"
        strokeWidth={2}
        opacity={0.35}
      />
    ))}
    {/* Cast-iron saw table surface */}
    <rect x={0} y={tableY} width={1080} height={1920 - tableY} fill="url(#e16TableTop)" />
    <line x1={0} y1={tableY} x2={1080} y2={tableY} stroke="#94a3b8" strokeWidth={5} />
    {/* Miter slot & yellow throat plate */}
    <rect x={280} y={tableY - 8} width={520} height={20} rx={6} fill="#eab308" stroke="#713f12" strokeWidth={3} />
    {showCutaway && (
      <rect
        x={110}
        y={tableY + 26}
        width={860}
        height={470}
        rx={28}
        fill="#070b14"
        stroke="#334155"
        strokeWidth={4}
      />
    )}
  </g>
);

const SawBlade: React.FC<{
  cx: number;
  cy: number;
  r?: number;
  angle: number;
  teeth?: number;
  electric?: number;
  wrecked?: boolean;
}> = ({ cx, cy, r = 240, angle, teeth = 28, electric = 0, wrecked = false }) => {
  const step = 360 / teeth;
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${angle})`}>
      {electric > 0.05 && (
        <circle
          cx={0}
          cy={0}
          r={r + 14}
          fill="none"
          stroke={C.cyan}
          strokeWidth={8}
          opacity={electric * 0.7}
          filter="url(#e16Glow)"
        />
      )}
      {/* Carbide teeth */}
      {Array.from({ length: teeth }).map((_, i) => {
        const deg = i * step;
        const bent = wrecked && (i % 5 === 0 || i % 7 === 0);
        return (
          <g key={i} transform={`rotate(${deg})`}>
            <path
              d={
                bent
                  ? `M -8,${-r + 6} L 18,${-r - 22} L 22,${-r + 10} Z`
                  : `M -10,${-r + 4} L 12,${-r - 26} L 20,${-r + 4} Z`
              }
              fill={bent ? "#f43f5e" : "#e2e8f0"}
              stroke="#334155"
              strokeWidth={2}
            />
          </g>
        );
      })}
      {/* Main steel plate */}
      <circle cx={0} cy={0} r={r} fill="url(#e16SteelBlade)" stroke="#475569" strokeWidth={4} />
      {/* Expansion slots */}
      {[0, 90, 180, 270].map((d) => (
        <line
          key={d}
          x1={0}
          y1={-r * 0.48}
          x2={0}
          y2={-r * 0.85}
          stroke="#1e293b"
          strokeWidth={6}
          strokeLinecap="round"
          transform={`rotate(${d})`}
        />
      ))}
      {wrecked && (
        <path
          d={`M 0,0 L ${r * 0.55},${-r * 0.45} L ${r * 0.72},${-r * 0.25}`}
          stroke="#f43f5e"
          strokeWidth={5}
          fill="none"
        />
      )}
      {/* Arbor flange */}
      <circle cx={0} cy={0} r={48} fill="#334155" stroke="#94a3b8" strokeWidth={5} />
      <circle cx={0} cy={0} r={20} fill="#0f172a" stroke="#cbd5e1" strokeWidth={3} />
    </g>
  );
};

const HotDog: React.FC<{
  x: number;
  y: number;
  rot?: number;
  scale?: number;
  showHand?: boolean;
}> = ({ x, y, rot = 0, scale = 1, showHand = false }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
    <rect
      x={-145}
      y={-42}
      width={290}
      height={84}
      rx={42}
      fill="url(#e16HotDog)"
      stroke="#7c2815"
      strokeWidth={4}
    />
    {/* Glossy casing highlight */}
    <rect x={-110} y={-24} width={220} height={14} rx={7} fill="#fecaca" opacity={0.45} />
    {showHand && (
      <g transform="translate(135, -18)">
        <rect x={-15} y={-28} width={130} height={68} rx={28} fill="#f1c27d" stroke="#8d5524" strokeWidth={3} />
        <rect x={-32} y={-14} width={45} height={26} rx={12} fill="#f1c27d" stroke="#8d5524" strokeWidth={3} />
      </g>
    )}
  </g>
);

/* ------------------------------------------------------------------ */
/* Scenes 0..6 (1 per line in src/scripts.json["e16"])                 */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSlice = at(line, "slicing", 2.8);
  const tStop = at(line, "stops", 5.4);
  const approach = easeOut(ramp(t, 0.2, Math.max(1.8, tSlice - 0.1)));
  const stopped = ramp(t, tStop, 0.12);
  const angle = stopped >= 1 ? tStop * 1450 : t * 1450;
  const dogX = lerp(840, 695, approach);
  const pillPop = pop(fps, t, tStop, 12, 210);

  return (
    <g>
      <WorkshopBackdrop tableY={820} />
      {/* Masking table top over bottom half of blade */}
      <SawBlade cx={450} cy={835} r={255} angle={angle} electric={stopped > 0.2 ? 0.9 : 0.25} />
      <rect x={0} y={820} width={1080} height={1100} fill="url(#e16TableTop)" />
      <line x1={0} y1={820} x2={1080} y2={820} stroke="#94a3b8" strokeWidth={5} />
      <rect x={280} y={812} width={520} height={20} rx={6} fill="#eab308" stroke="#713f12" strokeWidth={3} />

      {/* Motion blur arcs while spinning */}
      {stopped < 0.5 && (
        <path
          d="M 225,705 A 265,265 0 0,1 675,705"
          fill="none"
          stroke={C.cyan}
          strokeWidth={5}
          strokeDasharray="24 18"
          opacity={0.55}
        />
      )}

      {/* Hot dog sliding toward teeth */}
      <HotDog x={dogX} y={695} showHand />

      {/* Electric freeze ring on contact */}
      {stopped > 0.1 && (
        <g transform="translate(555, 695)">
          <circle cx={0} cy={0} r={45 + stopped * 45} fill="none" stroke={C.emerald} strokeWidth={6} opacity={1 - stopped * 0.4} />
          <circle cx={0} cy={0} r={22} fill="url(#e16CyanGlow)" />
        </g>
      )}

      <HudPill
        x={540}
        y={310}
        label={stopped > 0.5 ? "0 RPM · NO SCRATCH" : "4,000 RPM · SPINNING"}
        color={stopped > 0.5 ? C.emerald : C.amber}
        scale={stopped > 0.5 ? Math.max(0.95, pillPop) : 1}
      />
    </g>
  );
};

const Scene1Momentum: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tFail = at(line, "fails,", 9.5 - 7.985);
  const tMom = at(line, "momentum", 14.23 - 7.985);
  const powerOff = ramp(t, tFail, 0.25);
  const momPulse = pop(fps, t, tMom, 13, 180);
  const angle = (t * 1350) % 360;

  return (
    <g>
      <WorkshopBackdrop tableY={640} showCutaway />
      <SawBlade cx={540} cy={650} r={230} angle={angle} />

      {/* Under-table motor & belt */}
      <g transform="translate(260, 930)">
        <rect
          x={-110}
          y={-75}
          width={220}
          height={150}
          rx={18}
          fill="#1e293b"
          stroke={powerOff > 0.5 ? C.crimson : C.emerald}
          strokeWidth={5}
        />
        <circle cx={0} cy={0} r={42} fill="url(#e16Copper)" opacity={1 - powerOff * 0.65} />
        <text x={0} y={10} textAnchor="middle" fill="#f8fafc" fontFamily={FONT} fontSize={26} fontWeight={800}>
          {powerOff > 0.5 ? "OFF" : "ON"}
        </text>
      </g>
      {/* Drive belt */}
      <path d="M 290,895 L 520,650 M 290,965 L 560,675" stroke="#475569" strokeWidth={14} strokeLinecap="round" />

      {/* Heavy rotational momentum arrows */}
      {[0, 120, 240].map((d) => (
        <g key={d} transform={`translate(540, 650) rotate(${d + (t * 320) % 360})`}>
          <path
            d="M -275,0 A 275,275 0 0,1 0,-275"
            fill="none"
            stroke={C.orange}
            strokeWidth={11}
            strokeLinecap="round"
          />
          <polygon points="0,-292 24,-268 -10,-252" fill={C.orange} />
        </g>
      ))}

      <HudPill x={540} y={270} label="POWER CUT · 4,000 RPM" color={C.crimson} />
      {momPulse > 0.02 && (
        <HudPill x={540} y={1085} label="TOO MUCH MOMENTUM" color={C.orange} scale={momPulse} />
      )}
    </g>
  );
};

const Scene2SignalDrain: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tContact = at(line, "contact.", 22.34 - 15.67);
  const tDrain = at(line, "drains", 21.45 - 15.67);
  const drained = easeOut(ramp(t, tDrain, Math.max(0.4, tContact - tDrain + 0.3)));
  const dogX = lerp(820, 625, easeOut(ramp(t, 0.3, Math.max(2.0, tDrain))));
  const pillPop = pop(fps, t, tDrain, 13, 190);
  const angle = (t * 480) % 360;

  return (
    <g>
      <WorkshopBackdrop tableY={840} />
      <SawBlade cx={360} cy={700} r={245} angle={angle} electric={1 - drained * 0.85} />

      {/* Oscillating 5V signal wave along blade rim */}
      {drained < 0.85 && (
        <circle
          cx={360}
          cy={700}
          r={262 + Math.sin(t * 18) * 5}
          fill="none"
          stroke={C.cyan}
          strokeWidth={5}
          strokeDasharray="16 14"
          opacity={1 - drained}
        />
      )}

      {/* Hot dog skin approaching & draining charge */}
      <HotDog x={dogX} y={660} scale={1.08} />

      {/* Flowing cyan charge particles draining into skin */}
      {drained > 0.05 &&
        Array.from({ length: 6 }).map((_, i) => {
          const u = (t * 2.2 + i * 0.16) % 1;
          const px = lerp(585, 760, u);
          const py = 660 + Math.sin(u * Math.PI * 2 + i) * 18;
          return <circle key={i} cx={px} cy={py} r={8} fill={C.cyan} filter="url(#e16Glow)" />;
        })}

      <HudPill
        x={540}
        y={285}
        label={drained > 0.4 ? "SIGNAL DRAINED · 0V" : "5V BLADE SIGNAL"}
        color={drained > 0.4 ? C.crimson : C.cyan}
        scale={drained > 0.4 ? Math.max(0.95, pillPop) : 1}
      />
    </g>
  );
};

const Scene3SpringBrake: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tDrop = at(line, "drop", 23.95 - 23.03);
  const tFire = at(line, "firing", 26.05 - 23.03);
  const fuseSnap = ramp(t, tDrop, 0.25);
  const fire = easeOut(ramp(t, tFire, 0.45));
  const blockY = lerp(940, 745, fire);
  const springTop = blockY + 55;
  const pillPop = pop(fps, t, tFire, 12, 200);

  return (
    <g>
      <WorkshopBackdrop tableY={520} showCutaway />
      <SawBlade cx={540} cy={510} r={240} angle={(t * 900 * (1 - fire * 0.9)) % 360} />

      {/* Heavy coiled spring */}
      <path
        d={Array.from({ length: 7 })
          .map((_, i) => {
            const y0 = lerp(springTop, 1080, i / 7);
            const y1 = lerp(springTop, 1080, (i + 0.5) / 7);
            const y2 = lerp(springTop, 1080, (i + 1) / 7);
            return `${i === 0 ? `M 540,${y0}` : ""} L 485,${y1} L 595,${y2}`;
          })
          .join(" ")}
        fill="none"
        stroke="#cbd5e1"
        strokeWidth={12}
        strokeLinejoin="round"
      />

      {/* Fuse wire snapping on voltage drop */}
      {fuseSnap < 0.9 && (
        <line x1={430} y1={945} x2={650} y2={945} stroke={C.cyan} strokeWidth={6} />
      )}
      {fuseSnap > 0.1 && fuseSnap < 0.85 && (
        <circle cx={540} cy={945} r={45} fill="url(#e16SparkGlow)" />
      )}

      {/* Aluminum brake block firing into teeth */}
      <g transform={`translate(540, ${blockY})`}>
        <rect
          x={-72}
          y={-52}
          width={144}
          height={104}
          rx={12}
          fill="url(#e16Aluminum)"
          stroke="#475569"
          strokeWidth={4}
        />
        <text x={0} y={10} textAnchor="middle" fill="#0f172a" fontFamily={FONT} fontSize={26} fontWeight={900}>
          ALUMINUM
        </text>
      </g>

      <HudPill x={540} y={210} label={fire > 0.3 ? "BRAKE BLOCK FIRED" : "VOLTAGE DROP → LATCH"} color={C.amber} scale={fire > 0.3 ? Math.max(0.95, pillPop) : 1} />
    </g>
  );
};

const Scene4LockIn5ms: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRam = at(line, "rams", 31.77 - 29.96);
  const tLock = at(line, "locking", 34.59 - 29.96);
  const bite = easeOut(ramp(t, tRam, Math.max(0.6, tLock - tRam)));
  const angle = lerp(-18, 12, bite);
  const pillPop = pop(fps, t, tLock, 12, 200);

  return (
    <g>
      <WorkshopBackdrop tableY={980} />
      {/* Macro close-up of blade bottom teeth biting aluminum block */}
      <SawBlade cx={540} cy={430} r={340} angle={angle} teeth={32} />

      {/* Soft aluminum brake block with dynamic tooth gouges */}
      <g transform={`translate(540, ${845 - bite * 45})`}>
        <path
          d={`M -160,-75 L -75,-75 L -55,${-75 + bite * 55} L -35,-75 L 0,${-75 + bite * 65} L 35,-75 L 60,${-75 + bite * 50} L 85,-75 L 160,-75 L 160,95 L -160,95 Z`}
          fill="url(#e16Aluminum)"
          stroke="#334155"
          strokeWidth={5}
        />
        <text x={0} y={40} textAnchor="middle" fill="#0f172a" fontFamily={FONT} fontSize={32} fontWeight={900}>
          SOFT ALUMINUM
        </text>
      </g>

      {/* Impact sparks */}
      {bite > 0.15 && bite < 0.95 && (
        <g transform="translate(540, 765)">
          <circle cx={0} cy={0} r={85} fill="url(#e16SparkGlow)" />
        </g>
      )}

      <HudPill
        x={540}
        y={230}
        label={bite > 0.75 ? "LOCKED IN 5 ms" : "MOMENTUM RAMS TEETH"}
        color={bite > 0.75 ? C.emerald : C.orange}
        scale={bite > 0.75 ? Math.max(0.95, pillPop) : 1}
      />
    </g>
  );
};

const Scene5RetractBelow: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tWreck = at(line, "wrecks", 39.53 - 37.82);
  const tYank = at(line, "yanks", 40.98 - 37.82);
  const wreck = ramp(t, tWreck, 0.35);
  const yank = easeOut(ramp(t, tYank, 0.75));
  const bladeY = lerp(600, 910, yank);
  const pillPop = pop(fps, t, tYank, 13, 185);

  return (
    <g>
      <WorkshopBackdrop tableY={640} showCutaway />

      {/* Pivot arm & retracted wrecked blade + wedged aluminum */}
      <g transform={`translate(0, ${bladeY - 600})`}>
        <line x1={250} y1={720} x2={540} y2={600} stroke="#64748b" strokeWidth={24} strokeLinecap="round" />
        <SawBlade cx={540} cy={600} r={220} angle={18} wrecked={wreck > 0.3} />
        <rect
          x={455}
          y={775}
          width={170}
          height={95}
          rx={10}
          fill="url(#e16Aluminum)"
          stroke="#475569"
          strokeWidth={4}
        />
      </g>

      {/* Downward yank arrow */}
      {yank > 0.1 && (
        <path
          d="M 830,520 L 830,780 M 800,745 L 830,785 L 860,745"
          stroke={C.crimson}
          strokeWidth={12}
          fill="none"
          strokeLinecap="round"
        />
      )}

      <HudPill
        x={540}
        y={270}
        label={yank > 0.5 ? "YANKED BELOW TABLE" : "VIOLENT COLLISION"}
        color={C.crimson}
        scale={yank > 0.5 ? Math.max(0.95, pillPop) : 1}
      />
    </g>
  );
};

const Scene6LoopOutro: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tScratch = at(line, "scratch.", 48.60 - 44.03);
  const reveal = easeOut(ramp(t, 0.25, 0.8));
  const pillPop = pop(fps, t, Math.min(2.2, tScratch - 0.8), 12, 195);

  return (
    <g>
      <WorkshopBackdrop tableY={820} showCutaway />

      {/* Above table: untouched hot dog (matches Frame 0 silhouette) */}
      <HotDog x={540} y={710} scale={1.12} showHand />

      {/* Below table cutaway: sacrificed blade locked in aluminum */}
      <g opacity={0.45 + reveal * 0.55}>
        <SawBlade cx={540} cy={1045} r={185} angle={18} wrecked />
        <rect
          x={465}
          y={1170}
          width={150}
          height={78}
          rx={10}
          fill="url(#e16Aluminum)"
          stroke="#475569"
          strokeWidth={4}
        />
      </g>

      <HudPill x={540} y={300} label="BLADE DESTROYED · 0 SCRATCHES" color={C.emerald} scale={Math.max(0.95, pillPop)} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE16: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1Momentum t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2SignalDrain t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3SpringBrake t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4LockIn5ms t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5RetractBelow t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 6 && <Scene6LoopOutro t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e16",
  component: EpisodeE16,
  flags: { neon: true },
};

export default def;
