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
  gold: "#fde047",
  crimson: "#f43f5e",
  red: "#ef4444",
  emerald: "#34d399",
  bone: "#e2e8f0",
  tendon: "#f8fafc",
  copper: "#d97706",
  slate: "#94a3b8",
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
    <linearGradient id="e104Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="38%" stopColor="#091326" />
      <stop offset="78%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e104Titanium" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="28%" stopColor="#64748b" />
      <stop offset="52%" stopColor="#f1f5f9" />
      <stop offset="78%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e104Copper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fbbf24" />
      <stop offset="45%" stopColor="#d97706" />
      <stop offset="100%" stopColor="#78350f" />
    </linearGradient>
    <linearGradient id="e104Skin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fdba74" />
      <stop offset="55%" stopColor="#ea9a66" />
      <stop offset="100%" stopColor="#9a5233" />
    </linearGradient>
    <linearGradient id="e104Muscle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7f1d1d" />
      <stop offset="45%" stopColor="#dc2626" />
      <stop offset="75%" stopColor="#ef4444" />
      <stop offset="100%" stopColor="#7f1d1d" />
    </linearGradient>
    <linearGradient id="e104Egg" x1="0.25" y1="0.1" x2="0.85" y2="0.95">
      <stop offset="0%" stopColor="#fffbeb" />
      <stop offset="55%" stopColor="#fde68a" />
      <stop offset="100%" stopColor="#b45309" />
    </linearGradient>
    <radialGradient id="e104CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="42%" stopColor="#22d3ee" stopOpacity={0.45} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e104AmberGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.9} />
      <stop offset="48%" stopColor="#f59e0b" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e104RedGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fecdd3" stopOpacity={0.85} />
      <stop offset="45%" stopColor="#f43f5e" stopOpacity={0.42} />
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
  const w = Math.max(300, label.length * 15 + 68);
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
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fill={C.white}
        fontSize={24}
        fontWeight={900}
        fontFamily={FONT}
        letterSpacing={1.2}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Left Side: $100K Titanium Bionic Claw + Knuckle Motors             */
/* ------------------------------------------------------------------ */

const BionicClaw: React.FC<{
  t: number;
  opacity: number;
  clampAmt: number;
  crushAmt: number;
  cutawayAmt: number;
  clumsyJitter: number;
}> = ({ t, opacity, clampAmt, crushAmt, cutawayAmt, clumsyJitter }) => {
  if (opacity <= 0.02) return null;

  const jitter = clumsyJitter * Math.sin(t * 28) * 3.5;
  const jawAngle = lerp(18, -6, clampAmt) + jitter;
  const eggSquashX = lerp(1, 0.78, crushAmt);
  const eggSquashY = lerp(1, 1.12, crushAmt);

  return (
    <g opacity={opacity}>
      {/* Workbench pedestal & robotic wrist base */}
      <rect x={165} y={960} width={230} height={155} rx={22} fill="url(#e104Titanium)" stroke="#475569" strokeWidth={3} />
      <rect x={190} y={982} width={180} height={24} rx={8} fill="#0f172a" />
      <text x={280} y={1000} textAnchor="middle" fill={C.amber} fontSize={16} fontWeight={800} fontFamily={FONT}>
        $100,000 ACTUATOR
      </text>
      {/* Status LEDs */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={235 + i * 45}
          cy={1055}
          r={8}
          fill={crushAmt > 0.25 ? C.red : C.amber}
          opacity={0.7 + 0.3 * Math.sin(t * 8 + i)}
        />
      ))}

      {/* Palm chassis */}
      <path
        d="M 190 960 L 175 745 Q 175 705 220 705 L 340 705 Q 385 705 385 745 L 370 960 Z"
        fill="url(#e104Titanium)"
        stroke="#64748b"
        strokeWidth={3}
      />

      {/* Left & Right Articulated Steel Fingers with Crammed Knuckle Motors */}
      {[-1, 1].map((side) => {
        const baseX = side < 0 ? 210 : 350;
        const rot1 = side * jawAngle;
        const rot2 = side * (jawAngle * 1.35 + 14);
        return (
          <g key={side} transform={`translate(${baseX}, 715) rotate(${rot1})`}>
            {/* Proximal titanium link */}
            <rect x={-22} y={-165} width={44} height={165} rx={16} fill="url(#e104Titanium)" stroke="#94a3b8" strokeWidth={2.5} />
            {/* Bulky knuckle motor housing */}
            <circle cx={0} cy={0} r={34} fill="#1e293b" stroke={cutawayAmt > 0.2 ? C.amber : "#94a3b8"} strokeWidth={3.5} />
            {cutawayAmt > 0.1 && (
              <g opacity={cutawayAmt}>
                <circle cx={0} cy={0} r={46} fill="url(#e104AmberGlow)" />
                <circle cx={0} cy={0} r={24} fill="url(#e104Copper)" />
                <circle cx={0} cy={0} r={10} fill="#0f172a" />
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <line
                    key={deg}
                    x1={0}
                    y1={0}
                    x2={Math.cos(((deg + t * 240) * Math.PI) / 180) * 20}
                    y2={Math.sin(((deg + t * 240) * Math.PI) / 180) * 20}
                    stroke="#fef08a"
                    strokeWidth={2.5}
                  />
                ))}
              </g>
            )}

            {/* Distal finger joint */}
            <g transform={`translate(0, -165) rotate(${rot2})`}>
              <rect x={-18} y={-145} width={36} height={145} rx={14} fill="url(#e104Titanium)" stroke="#cbd5e1" strokeWidth={2.5} />
              {/* Second crammed knuckle motor */}
              <circle cx={0} cy={0} r={28} fill="#1e293b" stroke={cutawayAmt > 0.2 ? C.amber : "#94a3b8"} strokeWidth={3} />
              {cutawayAmt > 0.1 && (
                <g opacity={cutawayAmt}>
                  <circle cx={0} cy={0} r={36} fill="url(#e104AmberGlow)" />
                  <circle cx={0} cy={0} r={18} fill="url(#e104Copper)" />
                  <circle cx={0} cy={0} r={7} fill="#0f172a" />
                </g>
              )}
              {/* Sharp steel gripper pad */}
              <path
                d={`M ${-side * 16} -135 L ${-side * 28} -155 L ${side * 12} -155 L ${side * 16} -135 Z`}
                fill="#e2e8f0"
              />
            </g>
          </g>
        );
      })}

      {/* Target Raw Egg inside Claw */}
      <g transform={`translate(280, 480) scale(${eggSquashX}, ${eggSquashY})`}>
        <ellipse cx={0} cy={0} rx={52} ry={68} fill="url(#e104Egg)" stroke="#f59e0b" strokeWidth={2} />
        {/* Crack lines & yolk splatter on crush */}
        {crushAmt > 0.15 && (
          <g opacity={clamp01((crushAmt - 0.15) * 2)}>
            <path
              d="M -18 -58 L -4 -22 L -16 4 L 6 32 L -8 62 M 16 -48 L 4 -10 L 22 18"
              fill="none"
              stroke="#451a03"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <ellipse cx={0} cy={30} rx={26 * crushAmt} ry={18 * crushAmt} fill="#facc15" opacity={0.85} />
            {/* Flying shell shards */}
            {[
              [-58, -32, -1],
              [62, -24, 1],
              [-48, 36, -1],
              [54, 42, 1],
            ].map(([sx, sy, dir], idx) => (
              <polygon
                key={idx}
                points="0,-10 10,6 -8,8"
                fill="#fef3c7"
                transform={`translate(${sx * crushAmt}, ${sy * crushAmt}) rotate(${dir * crushAmt * 55})`}
              />
            ))}
          </g>
        )}
      </g>

      {/* Force readout pill */}
      <g transform="translate(280, 1020)">
        <rect x={-110} y={-22} width={220} height={44} rx={22} fill="rgba(15,23,42,0.9)" stroke={crushAmt > 0.3 ? C.red : C.amber} strokeWidth={2.5} />
        <text x={0} y={7} textAnchor="middle" fill={C.white} fontSize={20} fontWeight={800} fontFamily={FONT}>
          {crushAmt > 0.3 ? "65 N · CRUSHED" : "RIGID · 180g / JOINT"}
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Right Side: Human Hand, Forearm Muscles, Tendons & Pulleys         */
/* ------------------------------------------------------------------ */

const HumanHandForearm: React.FC<{
  t: number;
  opacity: number;
  skinPeel: number;
  muscleFlex: number;
  pulleyGlow: number;
  sensorPulse: number;
  nerveArcAmt: number;
  eggFlexAmt: number;
}> = ({ t, opacity, skinPeel, muscleFlex, pulleyGlow, sensorPulse, nerveArcAmt, eggFlexAmt }) => {
  if (opacity <= 0.02) return null;

  const skinAlpha = lerp(0.95, 0.18, skinPeel);
  const tendonPull = Math.sin(t * 3.5) * 4 + muscleFlex * 6;

  return (
    <g opacity={opacity}>
      {/* Everyday Scale Cue: 15 cm Precision Ruler alongside Hand */}
      <g transform="translate(968, 430)" opacity={lerp(0.9, 0.25, skinPeel)}>
        <rect x={-18} y={0} width={36} height={420} rx={6} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
        {Array.from({ length: 15 }).map((_, i) => (
          <line
            key={i}
            x1={-18}
            y1={20 + i * 27}
            x2={i % 5 === 0 ? 4 : -6}
            y2={20 + i * 27}
            stroke={C.ice}
            strokeWidth={i % 5 === 0 ? 2.5 : 1.5}
          />
        ))}
        <text
          x={0}
          y={446}
          textAnchor="middle"
          fill={C.slate}
          fontSize={18}
          fontWeight={800}
          fontFamily={FONT}
        >
          15 cm
        </text>
      </g>

      {/* Forearm Silhouette + Hidden Deep Muscles */}
      <path
        d="M 690 1120 L 710 830 Q 715 790 735 765 L 845 765 Q 865 790 870 830 L 895 1120 Z"
        fill="url(#e104Skin)"
        opacity={skinAlpha}
        stroke="#fdba74"
        strokeWidth={2.5}
      />

      {/* Forearm Flexor Muscle Bellies (revealed when skin peels or forearm focus) */}
      <g opacity={clamp01(skinPeel * 1.1 + muscleFlex * 0.6)}>
        <ellipse
          cx={760}
          cy={975 + tendonPull * 0.4}
          rx={38 + muscleFlex * 6}
          ry={115}
          fill="url(#e104Muscle)"
          stroke="#fca5a5"
          strokeWidth={2}
        />
        <ellipse
          cx={822}
          cy={965 + tendonPull * 0.4}
          rx={34 + muscleFlex * 5}
          ry={108}
          fill="url(#e104Muscle)"
          stroke="#fca5a5"
          strokeWidth={2}
        />
        {muscleFlex > 0.2 && (
          <circle cx={790} cy={970} r={115} fill="url(#e104RedGlow)" opacity={0.55 * muscleFlex} />
        )}
      </g>

      {/* Palm & Fingers Outer Skin */}
      <path
        d="M 730 770 Q 705 710 705 620 L 705 520 Q 705 470 738 470 Q 765 470 765 520 L 765 620 L 815 620 L 815 510 Q 815 460 850 460 Q 882 460 882 510 L 882 650 Q 882 720 850 770 Z"
        fill="url(#e104Skin)"
        opacity={skinAlpha}
        stroke="#fdba74"
        strokeWidth={2.5}
      />

      {/* Hollow Finger Bones & White Tendon Cables */}
      <g opacity={clamp01(skinPeel * 1.2)}>
        {[735, 848].map((fx, idx) => (
          <g key={idx}>
            {/* Bone phalanges */}
            <rect x={fx - 11} y={485} width={22} height={85} rx={10} fill={C.bone} opacity={0.85} />
            <rect x={fx - 12} y={580} width={24} height={95} rx={10} fill={C.bone} opacity={0.85} />
            {/* White tendon cable running from fingertip to forearm muscle */}
            <path
              d={`M ${fx} 490 L ${fx} 695 Q ${fx} 760 ${760 + idx * 62} 860 L ${760 + idx * 62} 975`}
              fill="none"
              stroke={C.tendon}
              strokeWidth={6}
              strokeLinecap="round"
            />
            {/* Lubricated Pulley Sheaths along finger */}
            {[530, 610, 665].map((py, pIdx) => (
              <g key={pIdx} transform={`translate(${fx}, ${py})`}>
                <rect
                  x={-16}
                  y={-10}
                  width={32}
                  height={20}
                  rx={8}
                  fill="rgba(34, 211, 238, 0.25)"
                  stroke={pulleyGlow > 0.2 ? C.cyan : "#94a3b8"}
                  strokeWidth={2.5}
                />
                {pulleyGlow > 0.1 && (
                  <circle
                    cx={0}
                    cy={((t * 60 + pIdx * 18) % 24) - 12}
                    r={4}
                    fill={C.cyan}
                    opacity={pulleyGlow}
                  />
                )}
              </g>
            ))}
          </g>
        ))}
      </g>

      {/* Cradled Intact Raw Egg */}
      <g
        transform={`translate(792, 465) scale(${1 - eggFlexAmt * 0.03 * Math.sin(t * 14)}, ${
          1 + eggFlexAmt * 0.02 * Math.sin(t * 14)
        })`}
      >
        <ellipse cx={0} cy={0} rx={48} ry={63} fill="url(#e104Egg)" stroke="#fde047" strokeWidth={2.5} />
        {eggFlexAmt > 0.1 && (
          <ellipse
            cx={0}
            cy={0}
            rx={56}
            ry={71}
            fill="none"
            stroke={C.emerald}
            strokeWidth={3}
            strokeDasharray="8 6"
            opacity={eggFlexAmt * 0.85}
          />
        )}
      </g>

      {/* 17,000 Skin Sensors at Fingertip Contact */}
      {sensorPulse > 0.05 && (
        <g opacity={sensorPulse}>
          <circle cx={740} cy={482} r={55} fill="url(#e104CyanGlow)" />
          <circle cx={844} cy={482} r={55} fill="url(#e104CyanGlow)" />
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i / 12) * Math.PI * 2 + t * 2;
            const rad = 16 + (i % 3) * 10;
            return (
              <g key={i}>
                <circle cx={740 + Math.cos(ang) * rad} cy={482 + Math.sin(ang) * rad} r={3.5} fill={C.gold} />
                <circle cx={844 + Math.cos(-ang) * rad} cy={482 + Math.sin(-ang) * rad} r={3.5} fill={C.gold} />
              </g>
            );
          })}
        </g>
      )}

      {/* Glowing Nerve Reflex Arcs */}
      {nerveArcAmt > 0.05 && (
        <g opacity={nerveArcAmt}>
          {[735, 848].map((nx, idx) => {
            const p = (t * 1.8 + idx * 0.3) % 1;
            const py = lerp(490, 950, p);
            return (
              <g key={idx}>
                <path
                  d={`M ${nx} 490 Q ${nx + (idx === 0 ? -24 : 24)} 680 ${765 + idx * 55} 950`}
                  fill="none"
                  stroke={C.cyan}
                  strokeWidth={4}
                  strokeDasharray="12 10"
                  strokeDashoffset={-t * 120}
                />
                <circle cx={nx} cy={py} r={10} fill={C.ice} />
                <circle cx={nx} cy={py} r={22} fill="url(#e104CyanGlow)" />
              </g>
            );
          })}
        </g>
      )}

      {/* Human Force Readout Pill */}
      <g transform="translate(792, 1020)">
        <rect x={-110} y={-22} width={220} height={44} rx={22} fill="rgba(15,23,42,0.9)" stroke={C.emerald} strokeWidth={2.5} />
        <text x={0} y={7} textAnchor="middle" fill={C.white} fontSize={20} fontWeight={800} fontFamily={FONT}>
          {sensorPulse > 0.4 ? "0.8 N · 2 MS REFLEX" : "0 MUSCLES IN FINGERS"}
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                  */
/* ------------------------------------------------------------------ */

export const EpisodeE104: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime, neon }) => {
        const accent = neon ? C.cyan : C.sky;

        // Word-synced triggers
        const tCrush = at(line, "crushes", 2.1);
        const tPeel = at(line, "Peel", 0.2);
        const tMotors = at(line, "motors", 0.9);
        const tForearm = at(line, "forearm", 1.8);
        const tPulleys = at(line, "pulleys", 3.5);
        const tSensors = at(line, "sensors", 1.5);
        const tArcs = at(line, "arcs", 0.9);
        const tFuture = at(line, "cables", 2.2);

        const loopBack = lineIndex === 7 ? ramp(sceneTime, tFuture + 0.5, 1.35) : 0;

        // Continuous Camera Framing (keeps focal objects inside y=160..1180)
        const camScale =
          lineIndex === 0
            ? 1.0
            : lineIndex === 1
            ? lerp(1.0, 1.28, ramp(sceneTime, 0.2, 0.7))
            : lineIndex === 2
            ? lerp(1.28, 1.34, ramp(sceneTime, 0.15, 0.6))
            : lineIndex === 3
            ? lerp(1.34, 1.42, ramp(sceneTime, 0.2, 0.7))
            : lineIndex === 4
            ? lerp(1.42, 1.55, ramp(sceneTime, 0.2, 0.7))
            : lineIndex === 5
            ? lerp(1.55, 1.62, ramp(sceneTime, 0.2, 0.6))
            : lineIndex === 6
            ? lerp(1.62, 1.35, ramp(sceneTime, 0.2, 0.6))
            : lerp(1.35, 1.0, loopBack);

        const camX =
          lineIndex === 0
            ? 0
            : lineIndex === 1
            ? -210
            : lineIndex === 2
            ? 230
            : lineIndex === 3
            ? -220
            : lineIndex === 4
            ? -235
            : lineIndex === 5 || lineIndex === 6
            ? -230
            : lerp(-230, 0, loopBack);

        const camY =
          lineIndex === 0
            ? 0
            : lineIndex === 1
            ? 20
            : lineIndex === 2
            ? 10
            : lineIndex === 3
            ? -180
            : lineIndex === 4
            ? 60
            : lineIndex === 5 || lineIndex === 6
            ? 110
            : lerp(110, 0, loopBack);

        // Physics & Anatomy States
        const clawClamp = lineIndex === 0 ? ramp(sceneTime, 0.1, 1.6) : lineIndex === 7 ? lerp(0.5, 0.9, loopBack) : 0.75;
        const clawCrush = lineIndex === 0 ? ramp(sceneTime, tCrush, 0.45) : lineIndex === 7 ? lerp(0, 0.15, loopBack) : 0;
        const clawCutaway = lineIndex === 2 ? ramp(sceneTime, tMotors - 0.3, 0.4) : 0;
        const clumsyJitter = lineIndex === 2 ? ramp(sceneTime, tMotors, 0.4) : 0;

        const skinPeel =
          lineIndex === 1
            ? ramp(sceneTime, tPeel, 0.8)
            : lineIndex >= 3 && lineIndex <= 6
            ? 0.92
            : lineIndex === 7
            ? lerp(0.92, 0, loopBack)
            : 0;

        const muscleFlex = lineIndex === 3 ? ramp(sceneTime, tForearm - 0.4, 0.6) : 0;
        const pulleyGlow = lineIndex === 4 ? ramp(sceneTime, tPulleys - 1.2, 0.6) : 0;
        const sensorPulse = lineIndex === 5 ? ramp(sceneTime, tSensors - 0.8, 0.5) : lineIndex === 6 ? 0.8 : 0;
        const nerveArcAmt = lineIndex === 6 ? ramp(sceneTime, tArcs - 0.3, 0.4) : 0;
        const eggFlexAmt = lineIndex === 6 ? ramp(sceneTime, tArcs, 0.5) : 0;

        const hudConfig: Record<number, { label: string; color: string; trig: number }> = {
          0: { label: "$100,000 CLAW vs HUMAN HAND", color: C.amber, trig: 0 },
          1: { label: "TENDON CABLES · HOLLOW JOINTS", color: C.cyan, trig: tPeel },
          2: { label: "KNUCKLE MOTORS · HEAVY & CLUMSY", color: C.amber, trig: tMotors },
          3: { label: "HEAVY MOTORS IN FOREARM", color: C.crimson, trig: tForearm },
          4: { label: "0 MUSCLES · LUBRICATED PULLEYS", color: C.cyan, trig: tPulleys - 1.0 },
          5: { label: "17,000 SENSORS · 2 MS REFLEX", color: C.gold, trig: tSensors - 0.5 },
          6: { label: "NERVE ARCS EASE SQUEEZE", color: C.emerald, trig: tArcs },
          7: { label: loopBack > 0.55 ? "$100,000 CLAW vs HUMAN HAND" : "CABLES OR KNUCKLE MOTORS?", color: accent, trig: 0.2 },
        };
        const hud = hudConfig[lineIndex] ?? hudConfig[0];
        const hudScale = lineIndex === 0 ? 1 : 0.92 + 0.08 * pop(fps, sceneTime, hud.trig);

        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ display: "block" }}>
            <SharedDefs />

            {/* Full-Bleed Dark Robotics Lab Backdrop (0..1920) */}
            <rect x={0} y={0} width={1080} height={1920} fill="url(#e104Bg)" />

            {/* Subtle Calibration Grid inside Safe Art Zone */}
            <g opacity={0.09}>
              {[240, 420, 600, 780, 960, 1140].map((gy) => (
                <line key={gy} x1={40} y1={gy} x2={1040} y2={gy} stroke={C.sky} strokeWidth={1.5} />
              ))}
              {[180, 360, 540, 720, 900].map((gx) => (
                <line key={gx} x1={gx} y1={140} x2={gx} y2={1200} stroke={C.sky} strokeWidth={1.5} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Environment (y=160..1180) */}
            <g transform={`translate(${540 + camX}, ${700 + camY}) scale(${camScale}) translate(-540, -700)`}>
              <BionicClaw
                t={globalTime}
                opacity={lineIndex === 0 || lineIndex === 2 || lineIndex === 7 ? 1 : 0.22}
                clampAmt={clawClamp}
                crushAmt={clawCrush}
                cutawayAmt={clawCutaway}
                clumsyJitter={clumsyJitter}
              />
              <HumanHandForearm
                t={globalTime}
                opacity={lineIndex === 2 ? 0.22 : 1}
                skinPeel={skinPeel}
                muscleFlex={muscleFlex}
                pulleyGlow={pulleyGlow}
                sensorPulse={sensorPulse}
                nerveArcAmt={nerveArcAmt}
                eggFlexAmt={eggFlexAmt}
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
  id: "e104",
  component: EpisodeE104,
  flags: { progress: true, chapters: true },
};

export default def;
