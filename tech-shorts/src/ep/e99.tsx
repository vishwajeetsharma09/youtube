import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  ice: "#a5f3fc",
  sky: "#38bdf8",
  amber: "#f59e0b",
  gold: "#fde047",
  coral: "#fb7185",
  crimson: "#e11d48",
  marrow: "#991b1b",
  emerald: "#4ade80",
  magenta: "#e879f9",
  steel: "#cbd5e1",
  slate: "#475569",
  white: "#f8fafc",
  boneLight: "#f5efe6",
  boneMid: "#d6cbb8",
  boneDark: "#8c7d6b",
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
/* Shared Gradients (NO <filter> / <feGaussianBlur>)                  */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e99Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="45%" stopColor="#09152b" />
      <stop offset="80%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e99BoneCortical" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#8c7d6b" />
      <stop offset="28%" stopColor="#e7dfd1" />
      <stop offset="55%" stopColor="#f8f4ec" />
      <stop offset="85%" stopColor="#c7baa5" />
      <stop offset="100%" stopColor="#6b5e4e" />
    </linearGradient>
    <linearGradient id="e99Marrow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#450a0a" />
      <stop offset="35%" stopColor="#991b1b" />
      <stop offset="65%" stopColor="#b91c1c" />
      <stop offset="100%" stopColor="#450a0a" />
    </linearGradient>
    <linearGradient id="e99Titanium" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="28%" stopColor="#94a3b8" />
      <stop offset="52%" stopColor="#f1f5f9" />
      <stop offset="78%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e99LiquidBone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.85} />
      <stop offset="100%" stopColor="#fb7185" stopOpacity={0.78} />
    </linearGradient>
    <linearGradient id="e99Muscle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#881337" stopOpacity={0.75} />
      <stop offset="50%" stopColor="#e11d48" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#4c0519" stopOpacity={0.8} />
    </linearGradient>
    <linearGradient id="e99Skin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.08} />
      <stop offset="50%" stopColor="#94a3b8" stopOpacity={0.14} />
      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.08} />
    </linearGradient>
    <radialGradient id="e99MagAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.75} />
      <stop offset="48%" stopColor="#e879f9" stopOpacity={0.28} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e99PanicAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.75} />
      <stop offset="52%" stopColor="#f43f5e" stopOpacity={0.32} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e99SparkAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#38bdf8" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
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
  const w = Math.max(300, label.length * 14.8 + 76);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-26}
        width={w}
        height={52}
        rx={26}
        fill="rgba(2, 6, 23, 0.9)"
        stroke={color}
        strokeWidth={3}
      />
      <circle cx={-w / 2 + 25} cy={0} r={7} fill={color} />
      <text
        x={10}
        y={7}
        textAnchor="middle"
        fill={C.white}
        fontFamily={FONT}
        fontSize={21}
        fontWeight={800}
        letterSpacing={1}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Full-Bleed Surgical X-Ray Lab Backdrop (0..1920)                   */
/* ------------------------------------------------------------------ */

const SurgicalBackdrop: React.FC<{ t: number; panicGlow: number }> = ({ t, panicGlow }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e99Bg)" />
    {/* Subtle diagnostic X-ray calibration grid */}
    {[220, 380, 540, 700, 860, 1020, 1180].map((gy) => (
      <line key={gy} x1={0} y1={gy} x2={1080} y2={gy} stroke="#1e293b" strokeWidth={1.5} opacity={0.45} />
    ))}
    {[180, 360, 540, 720, 900].map((gx) => (
      <line key={gx} x1={gx} y1={140} x2={gx} y2={1220} stroke="#1e293b" strokeWidth={1.5} opacity={0.35} />
    ))}
    {/* Ambient surgical spotlight behind femur */}
    <ellipse
      cx={540}
      cy={650}
      rx={430}
      ry={460}
      fill={panicGlow > 0.2 ? "url(#e99PanicAura)" : "url(#e99MagAura)"}
      opacity={0.14 + panicGlow * 0.14 + Math.sin(t * 2.2) * 0.03}
    />
  </g>
);

/* ------------------------------------------------------------------ */
/* Everyday Scale Cue (Human Leg Silhouette + Precision Steel Ruler)  */
/* ------------------------------------------------------------------ */

const ScaleCue: React.FC<{ gapPx: number; inchesVal: number; mmVal: number }> = ({
  gapPx,
  inchesVal,
  mmVal,
}) => {
  const rulerTop = 360;
  const rulerH = 540;
  const markerY = 630 + gapPx;

  return (
    <g>
      {/* Left: Human leg silhouette scale reference (x=70..205, y=350..960) */}
      <g opacity={0.55}>
        <path
          d="M 110 360 C 90 450, 95 570, 112 680 C 122 760, 118 840, 112 910 L 145 918 L 165 912 C 160 830, 165 750, 174 680 C 190 560, 195 450, 178 360 Z"
          fill="#1e293b"
          stroke={C.sky}
          strokeWidth={2}
        />
        {/* Mini femur indicator inside silhouette */}
        <line x1={143} y1={415} x2={143} y2={620} stroke={C.boneMid} strokeWidth={8} strokeLinecap="round" />
        <line
          x1={143}
          y1={628 + gapPx * 0.35}
          x2={143}
          y2={820 + gapPx * 0.35}
          stroke={C.boneMid}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <text x={143} y={952} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={16} fontWeight={700}>
          FEMUR SCALE
        </text>
      </g>

      {/* Right: Brushed steel surgical ruler (x=865..955, y=360..900) */}
      <g transform="translate(875, 0)">
        <rect x={0} y={rulerTop} width={74} height={rulerH} rx={10} fill="#0f172a" stroke={C.slate} strokeWidth={2.5} />
        {Array.from({ length: 19 }).map((_, idx) => {
          const y = rulerTop + 30 + idx * 26;
          const major = idx % 3 === 0;
          return (
            <g key={idx}>
              <line
                x1={0}
                y1={y}
                x2={major ? 34 : 18}
                y2={y}
                stroke={major ? C.cyan : C.steel}
                strokeWidth={major ? 3 : 1.5}
              />
              {major && (
                <text x={42} y={y + 6} fill={C.steel} fontFamily={FONT} fontSize={16} fontWeight={700}>
                  {(idx / 6).toFixed(1)}"
                </text>
              )}
            </g>
          );
        })}
        {/* Live caliper indicator */}
        <g transform={`translate(-14, ${clamp01((markerY - 380) / 480) * 440 + 390})`}>
          <polygon points="0,0 -18,-10 -18,10" fill={C.gold} />
          <rect x={-115} y={-20} width={92} height={40} rx={10} fill="rgba(2,6,23,0.94)" stroke={C.gold} strokeWidth={2.5} />
          <text x={-69} y={7} textAnchor="middle" fill={C.gold} fontFamily={FONT} fontSize={19} fontWeight={800}>
            {inchesVal >= 0.15 ? `+${inchesVal.toFixed(1)} in` : `${mmVal.toFixed(1)} mm`}
          </text>
        </g>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Cutaway Femur + Titanium Telescopic Rod + Magnetic Gear            */
/* ------------------------------------------------------------------ */

interface CutawayProps {
  t: number;
  gapPx: number;
  sawPulse: number;
  lockSlide: number;
  magnetActive: number;
  spinAngle: number;
  clickBurst: number;
  panicGlow: number;
  osteoblastFlow: number;
  muscleStretch: number;
}

const FemurCutaway: React.FC<CutawayProps> = ({
  t,
  gapPx,
  sawPulse,
  lockSlide,
  magnetActive,
  spinAngle,
  clickBurst,
  panicGlow,
  osteoblastFlow,
  muscleStretch,
}) => {
  const cx = 530;
  const cutY = 635;
  const topY = 275;
  const botBaseY = 955 + gapPx;

  return (
    <g>
      {/* Translucent skin & muscle envelope when active */}
      {muscleStretch > 0.02 && (
        <g opacity={muscleStretch}>
          {/* Outer skin contour */}
          <path
            d={`M ${cx - 178} ${topY + 20} Q ${cx - 196} 620, ${cx - 165} ${botBaseY - 10}
                L ${cx + 165} ${botBaseY - 10} Q ${cx + 196} 620, ${cx + 178} ${topY + 20} Z`}
            fill="url(#e99Skin)"
            stroke={C.sky}
            strokeWidth={2.5}
            strokeDasharray="10 8"
          />
          {/* Striated muscle bundles */}
          {[-128, 128].map((dx, i) => (
            <g key={i}>
              <path
                d={`M ${cx + dx} ${topY + 45} Q ${cx + dx * 1.18} ${cutY + gapPx * 0.5}, ${cx + dx * 0.92} ${botBaseY - 35}`}
                fill="none"
                stroke="url(#e99Muscle)"
                strokeWidth={44}
                strokeLinecap="round"
              />
              {/* Electric-cyan nerve axon stretching smoothly without tearing */}
              <path
                d={`M ${cx + dx * 1.12} ${topY + 50} Q ${cx + dx * 1.24} ${cutY + gapPx * 0.5}, ${cx + dx * 1.02} ${botBaseY - 40}`}
                fill="none"
                stroke={C.cyan}
                strokeWidth={4}
                strokeDasharray="14 8"
                strokeDashoffset={-t * 45}
              />
            </g>
          ))}
        </g>
      )}

      {/* ---------------- UPPER (PROXIMAL) FEMUR ---------------- */}
      <g>
        {/* Outer cortical bone */}
        <path
          d={`M ${cx - 98} ${topY} C ${cx - 108} 340, ${cx - 82} 410, ${cx - 78} ${cutY}
              L ${cx + 78} ${cutY} C ${cx + 82} 410, ${cx + 108} 340, ${cx + 98} ${topY} Z`}
          fill="url(#e99BoneCortical)"
          stroke="#e7dfd1"
          strokeWidth={2.5}
        />
        {/* Cutaway marrow cavity */}
        <path
          d={`M ${cx - 46} ${topY + 48} L ${cx - 44} ${cutY} L ${cx + 44} ${cutY} L ${cx + 46} ${topY + 48} Z`}
          fill="url(#e99Marrow)"
        />
      </g>

      {/* ---------------- LOWER (DISTAL) FEMUR ---------------- */}
      <g transform={`translate(0, ${gapPx})`}>
        <path
          d={`M ${cx - 78} ${cutY} C ${cx - 82} 760, ${cx - 105} 875, ${cx - 104} 955
              L ${cx + 104} 955 C ${cx + 105} 875, ${cx + 82} 760, ${cx + 78} ${cutY} Z`}
          fill="url(#e99BoneCortical)"
          stroke="#e7dfd1"
          strokeWidth={2.5}
        />
        <path
          d={`M ${cx - 44} ${cutY} L ${cx - 46} 908 L ${cx + 46} 908 L ${cx + 44} ${cutY} Z`}
          fill="url(#e99Marrow)"
        />
      </g>

      {/* ---------------- DISTRACTION GAP: LIQUID BONE & OSTEOBLASTS ---------------- */}
      {gapPx > 6 && (
        <g>
          {/* Fracture-healing panic aura */}
          {panicGlow > 0.05 && (
            <ellipse
              cx={cx}
              cy={cutY + gapPx * 0.5}
              rx={135 + Math.sin(t * 7) * 10}
              ry={gapPx * 0.7 + 45}
              fill="url(#e99PanicAura)"
              opacity={panicGlow * 0.85}
            />
          )}
          {/* Soft liquid bone callus bridge */}
          <rect
            x={cx - 74}
            y={cutY - 2}
            width={148}
            height={gapPx + 4}
            rx={10}
            fill="url(#e99LiquidBone)"
            opacity={0.35 + osteoblastFlow * 0.55}
          />
          {/* Striated mineralizing bone columns */}
          {[-50, -25, 25, 50].map((dx, i) => (
            <line
              key={i}
              x1={cx + dx}
              y1={cutY}
              x2={cx + dx}
              y2={cutY + gapPx}
              stroke={C.gold}
              strokeWidth={3}
              strokeDasharray="6 6"
              opacity={0.25 + osteoblastFlow * 0.65}
            />
          ))}
          {/* Osteoblast cells pouring into the widening void */}
          {osteoblastFlow > 0.05 &&
            Array.from({ length: 12 }).map((_, idx) => {
              const phase = (t * 0.85 + idx * 0.17) % 1;
              const side = idx % 2 === 0 ? -1 : 1;
              const px = cx + side * lerp(88, 22 + (idx % 3) * 14, phase);
              const py = cutY + lerp(idx % 2 === 0 ? -15 : gapPx + 15, gapPx * 0.5, phase) + Math.sin(t * 4 + idx) * 6;
              return (
                <g key={idx} opacity={osteoblastFlow * (1 - phase * 0.35)}>
                  <circle cx={px} cy={py} r={11} fill={C.gold} opacity={0.28} />
                  <circle cx={px} cy={py} r={6} fill={idx % 3 === 0 ? C.emerald : C.gold} stroke={C.white} strokeWidth={1.5} />
                </g>
              );
            })}
        </g>
      )}

      {/* ---------------- TITANIUM TELESCOPIC MAGNETIC ROD ---------------- */}
      <g>
        {/* Upper outer barrel */}
        <rect x={cx - 24} y={325} width={48} height={335} rx={8} fill="url(#e99Titanium)" stroke={C.steel} strokeWidth={2} />
        {/* Lower telescoping inner piston + threaded leadscrew */}
        <rect
          x={cx - 15}
          y={585}
          width={30}
          height={295 + gapPx}
          rx={6}
          fill="url(#e99Titanium)"
          stroke={C.ice}
          strokeWidth={1.8}
        />
        {/* Animated helical screw threads inside cutaway window */}
        <clipPath id="e99ScrewClip">
          <rect x={cx - 16} y={540} width={32} height={150 + gapPx * 0.6} rx={6} />
        </clipPath>
        <g clipPath="url(#e99ScrewClip)">
          <rect x={cx - 16} y={540} width={32} height={150 + gapPx * 0.6} fill="#0f172a" />
          {Array.from({ length: 16 }).map((_, idx) => {
            const ty = 535 + idx * 18 + ((spinAngle * 0.25) % 18);
            return (
              <line
                key={idx}
                x1={cx - 16}
                y1={ty}
                x2={cx + 16}
                y2={ty - 8}
                stroke={C.cyan}
                strokeWidth={4}
                opacity={0.85}
              />
            );
          })}
        </g>

        {/* Internal planetary gear + magnetic rotor hub */}
        <g transform={`translate(${cx}, 495)`}>
          <circle cx={0} cy={0} r={34} fill="#0f172a" stroke={C.cyan} strokeWidth={3} />
          <g transform={`rotate(${spinAngle})`}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <rect
                key={deg}
                x={-4}
                y={-28}
                width={8}
                height={12}
                rx={2}
                fill={C.ice}
                transform={`rotate(${deg})`}
              />
            ))}
            {/* North/South internal magnet poles */}
            <path d="M -18 0 A 18 18 0 0 1 18 0 Z" fill={C.crimson} />
            <path d="M -18 0 A 18 18 0 0 0 18 0 Z" fill={C.sky} />
          </g>
          <circle cx={0} cy={0} r={6} fill={C.white} />
        </g>

        {/* Titanium locking bolts (proximal & distal) */}
        <g opacity={lockSlide}>
          {/* Upper locking bolt */}
          <g transform={`translate(${lerp(-140, 0, lockSlide)}, 375)`}>
            <rect x={cx - 92} y={-8} width={184} height={16} rx={4} fill="url(#e99Titanium)" stroke={C.cyan} strokeWidth={2} />
            <rect x={cx - 98} y={-13} width={14} height={26} rx={3} fill={C.steel} />
          </g>
          {/* Lower locking bolt */}
          <g transform={`translate(${lerp(140, 0, lockSlide)}, ${870 + gapPx})`}>
            <rect x={cx - 92} y={-8} width={184} height={16} rx={4} fill="url(#e99Titanium)" stroke={C.cyan} strokeWidth={2} />
            <rect x={cx + 84} y={-13} width={14} height={26} rx={3} fill={C.steel} />
          </g>
        </g>
      </g>

      {/* ---------------- SURGICAL SAW CUT SPARKS (Line 0) ---------------- */}
      {sawPulse > 0.02 && (
        <g opacity={sawPulse}>
          <line x1={cx - 118} y1={cutY} x2={cx + 118} y2={cutY} stroke={C.white} strokeWidth={5} />
          <ellipse cx={cx} cy={cutY} rx={125} ry={14} fill="url(#e99SparkAura)" />
          {[-90, -45, 0, 45, 90].map((dx, i) => (
            <circle
              key={i}
              cx={cx + dx + Math.sin(t * 24 + i) * 12}
              cy={cutY + Math.cos(t * 28 + i) * 10}
              r={4}
              fill={C.gold}
            />
          ))}
        </g>
      )}

      {/* ---------------- EXTERNAL MAGNET CONTROLLER & FLUX ARCS ---------------- */}
      {magnetActive > 0.05 && (
        <g opacity={magnetActive}>
          {/* Handheld External Remote Controller (ERC) */}
          <g transform={`translate(${lerp(90, 225, magnetActive)}, 495)`}>
            <rect x={-52} y={-82} width={104} height={164} rx={22} fill="#0f172a" stroke={C.cyan} strokeWidth={3.5} />
            <circle cx={0} cy={0} r={34} fill="#1e293b" stroke={C.magenta} strokeWidth={3} />
            <g transform={`rotate(${-spinAngle * 1.4})`}>
              <path d="M -22 0 A 22 22 0 0 1 22 0 Z" fill={C.crimson} />
              <path d="M -22 0 A 22 22 0 0 0 22 0 Z" fill={C.sky} />
            </g>
            <text x={0} y={64} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={14} fontWeight={800}>
              EXT. MAGNET
            </text>
          </g>

          {/* Animated glowing magnetic flux arcs passing through skin */}
          {[-38, 0, 38].map((dy, idx) => (
            <path
              key={idx}
              d={`M 278 ${495 + dy * 0.5} Q 385 ${475 + dy * 1.3}, ${cx - 38} ${495 + dy * 0.35}`}
              fill="none"
              stroke={idx === 1 ? C.magenta : C.cyan}
              strokeWidth={4}
              strokeDasharray="12 10"
              strokeDashoffset={-t * 140}
              opacity={0.85}
            />
          ))}
        </g>
      )}

      {/* ---------------- RATCHET CLICK PULSE RING (Line 3) ---------------- */}
      {clickBurst > 0.05 && (
        <g transform={`translate(${cx}, 495)`} opacity={clickBurst}>
          <circle cx={0} cy={0} r={46 + (1 - clickBurst) * 45} fill="none" stroke={C.gold} strokeWidth={4} />
          <text x={0} y={-52} textAnchor="middle" fill={C.gold} fontFamily={FONT} fontSize={20} fontWeight={900}>
            CLICK · +1mm
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE99: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const lt: LineTiming | undefined = line;
        const t = globalTime;

        // Hook & beat triggers synced to spoken words
        const tSaw = at(lt, "saw", 0.6);
        const tGrow = at(lt, "grows", 3.4);
        const tLock = at(lt, "lock", 0.4);
        const tMagnet = at(lt, "magnet", 0.8);
        const tClick = at(lt, "clicks", 0.9);
        const tPanic = at(lt, "panic", 3.5);
        const tPour = at(lt, "pour", 1.0);
        const tDays80 = at(lt, "80", 0.3);

        // Seamless Frame-0 loop blend at the tail of Line 7
        const loopBack = lineIndex === 7 ? ramp(sceneTime, 2.5, 1.35) : 0;

        // Progressive distraction gap in pixels (0 -> 145px = 3.0 inches)
        let gapPx = 22;
        if (lineIndex === 0) {
          gapPx = lerp(18, 95, ramp(sceneTime, tGrow, 1.2));
        } else if (lineIndex === 1) {
          gapPx = 24;
        } else if (lineIndex === 2) {
          gapPx = 32;
        } else if (lineIndex === 3) {
          gapPx = lerp(32, 68, ramp(sceneTime, tClick, 1.8));
        } else if (lineIndex === 4) {
          gapPx = 74;
        } else if (lineIndex === 5) {
          gapPx = lerp(74, 112, ramp(sceneTime, tPour, 2.2));
        } else if (lineIndex === 6) {
          gapPx = lerp(112, 148, ramp(sceneTime, tDays80, 2.4));
        } else if (lineIndex === 7) {
          gapPx = lerp(148, 18, loopBack);
        }

        const inchesVal = (gapPx / 148) * 3.0;
        const mmVal = (gapPx / 148) * 76.2;

        // Saw spark pulse on Line 0
        const sawPulse =
          lineIndex === 0
            ? clamp01(1 - Math.abs(sceneTime - (tSaw + 0.55)) / 0.75)
            : lineIndex === 7
            ? ramp(sceneTime, 0.4, 0.4) * (1 - ramp(sceneTime, 1.5, 0.5))
            : 0;

        // Titanium locking bolts slide in on Line 1+
        const lockSlide =
          lineIndex === 0
            ? 0.85
            : lineIndex === 1
            ? pop(fps, sceneTime, tLock, 12, 160)
            : lineIndex === 7
            ? lerp(1, 0.85, loopBack)
            : 1;

        // External magnet controller visibility
        const magnetActive =
          lineIndex === 2
            ? pop(fps, sceneTime, tMagnet - 0.3, 14, 150)
            : lineIndex === 3
            ? 1
            : lineIndex === 4
            ? 1 - ramp(sceneTime, 0.4, 0.6)
            : 0;

        // Continuous screw/gear spin
        const spinSpeed = lineIndex === 2 || lineIndex === 3 ? 210 : lineIndex === 0 ? 150 : 70;
        const spinAngle = (t * spinSpeed) % 360;

        // Ratchet click burst on Line 3
        const clickPulse =
          lineIndex === 3 && sceneTime > tClick
            ? Math.max(0, 1 - ((sceneTime - tClick) % 0.65) / 0.45)
            : 0;

        // Biological panic & osteoblast flow
        const panicGlow =
          lineIndex === 4
            ? ramp(sceneTime, tPanic - 1.2, 0.9)
            : lineIndex === 5
            ? 0.75
            : lineIndex === 6
            ? 0.35
            : 0;

        const osteoblastFlow =
          lineIndex === 5
            ? ramp(sceneTime, tPour - 0.4, 0.8)
            : lineIndex === 6
            ? 0.85
            : 0;

        const muscleStretch =
          lineIndex === 2
            ? 0.35 * magnetActive
            : lineIndex === 6
            ? ramp(sceneTime, 0.2, 0.7)
            : lineIndex === 7
            ? lerp(1, 0, loopBack)
            : 0;

        // Top HUD pill text & color (kept strictly inside y=170..230)
        const hudByLine: Array<{ label: string; color: string }> = [
          { label: "MAGNETIC FEMUR ROD · +3.0 IN", color: C.cyan },
          { label: "TITANIUM NAIL · MARROW LOCKED", color: C.sky },
          { label: "EXTERNAL MAGNET · NO WIRES", color: C.magenta },
          { label: "DAILY RATCHET · +1.0 MM / DAY", color: C.gold },
          { label: "FRACTURE CALLUS · HIJACKED", color: C.coral },
          { label: "OSTEOBLASTS · NEW BONE BRIDGE", color: C.emerald },
          { label: `DAY ${Math.round(lerp(1, 80, ramp(sceneTime, tDays80, 2.2)))} · +3.0 INCHES`, color: C.cyan },
          { label: "BONE LENGTHENING · 80 DAYS", color: C.amber },
        ];
        const hud = hudByLine[lineIndex] || hudByLine[0];
        const hudScale = 0.92 + 0.08 * pop(fps, sceneTime, 0.05, 14, 180);

        return (
          <svg
            viewBox="0 0 1080 1920"
            width="100%"
            height="100%"
            style={{ display: "block", width: "100%", height: "100%" }}
          >
            <SharedDefs />
            <SurgicalBackdrop t={t} panicGlow={panicGlow} />

            {/* Top HUD Status Pill (y = 200, safely inside y=160..1180) */}
            <HudPill x={540} y={200} label={hud.label} color={hud.color} scale={hudScale} />

            {/* Scale Reference: Human Leg Silhouette + Steel Inch/mm Ruler */}
            <ScaleCue gapPx={gapPx} inchesVal={inchesVal} mmVal={mmVal} />

            {/* Main Hero Cutaway: Femur + Titanium Telescopic Rod + Magnetic Gear */}
            <FemurCutaway
              t={t}
              gapPx={gapPx}
              sawPulse={sawPulse}
              lockSlide={lockSlide}
              magnetActive={magnetActive}
              spinAngle={spinAngle}
              clickBurst={clickPulse}
              panicGlow={panicGlow}
              osteoblastFlow={osteoblastFlow}
              muscleStretch={muscleStretch}
            />
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e99",
  component: EpisodeE99,
  flags: {
    progress: true,
    chapters: true,
  },
};

export default def;
