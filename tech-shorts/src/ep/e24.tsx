import React from "react";
import { spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const FONT = '"Segoe UI", Inter, system-ui, sans-serif';

const C = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  cobalt: "#2563eb",
  amber: "#f59e0b",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  copper: "#ea580c",
  steel: "#cbd5e1",
  slate: "#475569",
  white: "#f8fafc",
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
    <linearGradient id="e24Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="55%" stopColor="#0b1730" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e24Concrete" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e24Hull" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="55%" stopColor="#cbd5e1" />
      <stop offset="85%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e24Stripe" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0ea5e9" />
      <stop offset="60%" stopColor="#2563eb" />
      <stop offset="100%" stopColor="#1d4ed8" />
    </linearGradient>
    <linearGradient id="e24Steel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e2e8f0" />
      <stop offset="50%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e24Copper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fed7aa" />
      <stop offset="45%" stopColor="#ea580c" />
      <stop offset="100%" stopColor="#7c2d12" />
    </linearGradient>
    <linearGradient id="e24Cryo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="55%" stopColor="#06b6d4" stopOpacity={0.75} />
      <stop offset="100%" stopColor="#0e7490" stopOpacity={0.95} />
    </linearGradient>
    <radialGradient id="e24GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#06b6d4" stopOpacity={0.35} />
      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e24GlowAmber" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fde047" stopOpacity={0.9} />
      <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.38} />
      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e24GlowCrimson" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fca5a5" stopOpacity={0.9} />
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
  const w = Math.max(320, label.length * 16 + 76);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-27} width={w} height={54} rx={27} fill="rgba(2, 6, 23, 0.92)" stroke={color} strokeWidth={3} />
      <circle cx={-w / 2 + 26} cy={0} r={7} fill={color} />
      <text x={10} y={8} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={22} fontWeight={800} letterSpacing={1}>
        {label}
      </text>
    </g>
  );
};

const HumanScale: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <circle cx={0} cy={-56} r={9} fill="#e2e8f0" />
    <path d="M-12,-44 L12,-44 L9,-18 L-9,-18 Z" fill="#f59e0b" />
    <rect x={-9} y={-18} width={7} height={22} rx={3} fill="#334155" />
    <rect x={2} y={-18} width={7} height={22} rx={3} fill="#334155" />
  </g>
);

const TireWheel: React.FC<{ x: number; y: number; r?: number; spin?: number }> = ({
  x,
  y,
  r = 46,
  spin = 0,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${spin})`}>
    <circle cx={0} cy={0} r={r} fill="#0f172a" stroke="#334155" strokeWidth={5} />
    <circle cx={0} cy={0} r={r * 0.78} fill="#1e293b" stroke="#475569" strokeWidth={2} strokeDasharray="10 8" />
    <circle cx={0} cy={0} r={r * 0.46} fill="url(#e24Steel)" stroke="#94a3b8" strokeWidth={2} />
    {[0, 60, 120, 180, 240, 300].map((deg) => (
      <rect
        key={deg}
        x={-3}
        y={-r * 0.4}
        width={6}
        height={r * 0.28}
        rx={2}
        fill="#0f172a"
        transform={`rotate(${deg})`}
      />
    ))}
    <circle cx={0} cy={0} r={r * 0.14} fill="#cbd5e1" />
  </g>
);

const Figure8Coil: React.FC<{
  x: number;
  y: number;
  scale?: number;
  eddy?: number;
  pulse?: number;
}> = ({ x, y, scale = 1, eddy = 0, pulse = 0 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {eddy > 0.05 && (
      <>
        <circle cx={0} cy={-46} r={54} fill="url(#e24GlowCyan)" opacity={eddy * 0.85} />
        <circle cx={0} cy={46} r={54} fill="url(#e24GlowAmber)" opacity={eddy * 0.85} />
      </>
    )}
    <rect x={-52} y={-92} width={104} height={82} rx={18} fill="none" stroke="url(#e24Copper)" strokeWidth={16} />
    <rect x={-52} y={10} width={104} height={82} rx={18} fill="none" stroke="url(#e24Copper)" strokeWidth={16} />
    <rect x={-52} y={-92} width={104} height={82} rx={18} fill="none" stroke="#fed7aa" strokeWidth={3} opacity={0.55} />
    <rect x={-52} y={10} width={104} height={82} rx={18} fill="none" stroke="#fed7aa" strokeWidth={3} opacity={0.55} />
    {eddy > 0.1 && (
      <>
        <rect
          x={-52}
          y={-92}
          width={104}
          height={82}
          rx={18}
          fill="none"
          stroke={C.cyan}
          strokeWidth={5}
          strokeDasharray="18 12"
          strokeDashoffset={-pulse * 120}
          opacity={eddy}
        />
        <rect
          x={-52}
          y={10}
          width={104}
          height={82}
          rx={18}
          fill="none"
          stroke={C.amber}
          strokeWidth={5}
          strokeDasharray="18 12"
          strokeDashoffset={pulse * 120}
          opacity={eddy}
        />
      </>
    )}
  </g>
);

const ViaductBackdrop: React.FC<{ t: number; speed?: number }> = ({ t, speed = 1 }) => {
  const scroll = (t * 280 * speed) % 180;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e24Sky)" />
      {/* Distant horizon glow */}
      <rect x={0} y={760} width={1080} height={240} fill="url(#e24GlowCyan)" opacity={0.14} />
      {/* Highway deck below viaduct */}
      <rect x={0} y={960} width={1080} height={960} fill="#0f172a" />
      <rect x={0} y={960} width={1080} height={14} fill="#334155" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect
          key={i}
          x={((i * 180 - scroll * 0.65 + 1440) % 1440) - 180}
          y={1045}
          width={92}
          height={10}
          rx={5}
          fill="#64748b"
          opacity={0.7}
        />
      ))}
      {/* Elevated concrete viaduct */}
      <rect x={0} y={840} width={1080} height={74} fill="url(#e24Concrete)" />
      <rect x={0} y={840} width={1080} height={8} fill="#94a3b8" opacity={0.5} />
      <rect x={0} y={914} width={1080} height={20} fill="#1e293b" />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={((i * 360 - scroll * 0.4 + 1440) % 1440) - 160}
          y={934}
          width={64}
          height={190}
          fill="#1e293b"
          stroke="#334155"
          strokeWidth={2}
        />
      ))}
    </g>
  );
};

const MaglevNose: React.FC<{
  x: number;
  y: number;
  wheelDrop?: number;
  spin?: number;
  glow?: number;
}> = ({ x, y, wheelDrop = 0, spin = 0, glow = 0.6 }) => (
  <g transform={`translate(${x}, ${y})`}>
    {/* Magnetic air-gap glow */}
    <ellipse cx={-40} cy={128} rx={240} ry={22} fill="url(#e24GlowCyan)" opacity={glow} />
    {/* Retractable airplane wheels */}
    {wheelDrop > 0.02 && (
      <g opacity={clamp01(wheelDrop * 1.4)}>
        <rect x={-165} y={76} width={16} height={58 * wheelDrop} rx={6} fill="url(#e24Steel)" />
        <rect x={-45} y={76} width={16} height={58 * wheelDrop} rx={6} fill="url(#e24Steel)" />
        <TireWheel x={-157} y={76 + 58 * wheelDrop} r={26} spin={spin} />
        <TireWheel x={-37} y={76 + 58 * wheelDrop} r={26} spin={spin} />
      </g>
    )}
    {/* Aero nose cone body */}
    <path
      d="M-420,-42 L110,-42 C240,-42 350,15 410,64 C422,74 418,92 396,92 L-420,92 Z"
      fill="url(#e24Hull)"
      stroke="#94a3b8"
      strokeWidth={3}
    />
    {/* Cobalt aero stripe */}
    <path d="M-420,24 L310,24 L365,54 L-420,54 Z" fill="url(#e24Stripe)" />
    {/* Cockpit glass */}
    <path d="M90,-26 C175,-26 245,-4 282,20 L115,20 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth={2.5} />
    {/* Bogie skirt */}
    <rect x={-260} y={66} width={290} height={36} rx={12} fill="#1e293b" stroke="#475569" strokeWidth={2.5} />
    {/* Headlight */}
    <ellipse cx={375} cy={70} rx={16} ry={7} fill="#a5f3fc" />
  </g>
);

const HighwayCar: React.FC<{ x: number; y: number; spin?: number }> = ({ x, y, spin = 0 }) => (
  <g transform={`translate(${x}, ${y})`}>
    <path
      d="M-110,10 L-85,-32 L25,-32 L68,2 L112,8 L112,38 L-110,38 Z"
      fill="#ef4444"
      stroke="#fca5a5"
      strokeWidth={2}
    />
    <path d="M-74,-24 L20,-24 L50,0 L-84,0 Z" fill="#0f172a" />
    <TireWheel x={-64} y={38} r={22} spin={spin} />
    <TireWheel x={66} y={38} r={22} spin={spin} />
  </g>
);

/* ------------------------------------------------------------------ */
/* 8 Macro Story Scenes                                               */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const surge = ramp(t, at(line, "outruns", 1.32), 1.4);
  const crashWarn = ramp(t, at(line, "crashes", 3.35), 0.35);
  const gearDrop = ramp(t, at(line, "airplane", 5.12), 0.55);

  const trainX = lerp(350, 560, surge);
  const trainY = lerp(740, 740 + crashWarn * 44 - gearDrop * 32, 1);
  const carX = lerp(420, 145, surge);

  return (
    <g>
      <ViaductBackdrop t={t} speed={1 + surge * 2.2} />
      {/* Speed streak lines */}
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={((i * 310 - t * 900) % 1200 + 1200) % 1200 - 150}
          y={540 + i * 52}
          width={180}
          height={4}
          rx={2}
          fill={C.cyan}
          opacity={0.28 + surge * 0.35}
        />
      ))}

      <MaglevNose x={trainX} y={trainY} wheelDrop={gearDrop} spin={t * 540} glow={1 - crashWarn * 0.7} />

      {/* Warning flash on "crashes" before wheels drop */}
      {crashWarn > 0.1 && gearDrop < 0.8 && (
        <g opacity={crashWarn * (1 - gearDrop * 0.85)}>
          <circle cx={trainX - 80} cy={trainY + 115} r={88} fill="url(#e24GlowCrimson)" />
          <path d={`M${trainX - 80},${trainY + 30} L${trainX - 80},${trainY + 95}`} stroke={C.crimson} strokeWidth={8} strokeLinecap="round" />
        </g>
      )}

      {/* Highway car + human scale reference */}
      <HighwayCar x={carX} y={1025} spin={t * 360} />
      <HumanScale x={150} y={840} scale={1.15} />

      <HudPill
        x={540}
        y={175}
        label={gearDrop > 0.3 ? "600 KM/H MAGLEV · NEEDS AIRPLANE TIRES" : "MAGLEV vs HIGHWAY CAR · 600 KM/H"}
        color={crashWarn > 0.3 && gearDrop < 0.4 ? C.crimson : C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.05)}
      />
    </g>
  );
};

const Scene1EarnshawFlip: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const oppose = ramp(t, at(line, "opposing", 0.51), 0.5);
  const flip = ramp(t, at(line, "flip", 1.78), 0.35);
  const slam = ramp(t, at(line, "rail", 3.39), 0.25);

  const tilt = flip * 78;
  const dropY = lerp(520, 790, flip);
  const slideX = lerp(540, 690, flip);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e24Sky)" />
      {/* Macro steel guideway rail base */}
      <rect x={80} y={900} width={920} height={180} rx={20} fill="url(#e24Concrete)" stroke="#475569" strokeWidth={4} />
      <rect x={220} y={850} width={640} height={54} rx={10} fill="url(#e24Steel)" stroke="#94a3b8" strokeWidth={3} />

      {/* Bottom fixed magnet */}
      <g transform="translate(540, 780)">
        <rect x={-160} y={0} width={320} height={70} rx={12} fill="#ef4444" stroke="#fca5a5" strokeWidth={3} />
        <rect x={-160} y={35} width={320} height={35} rx={8} fill="#2563eb" />
        <text x={0} y={26} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={24} fontWeight={900}>N</text>
      </g>

      {/* Repulsion waves before flip */}
      {oppose > 0.1 && flip < 0.7 && (
        <g opacity={oppose * (1 - flip)}>
          <ellipse cx={540} cy={690} rx={190} ry={40} fill="url(#e24GlowCyan)" />
          {[-90, 0, 90].map((dx) => (
            <path
              key={dx}
              d={`M${540 + dx},750 Q${540 + dx * 1.4},680 ${540 + dx},610`}
              fill="none"
              stroke={C.cyan}
              strokeWidth={6}
              strokeDasharray="10 8"
            />
          ))}
        </g>
      )}

      {/* Top magnet flipping sideways into the rail */}
      <g transform={`translate(${slideX}, ${dropY}) rotate(${tilt})`}>
        <rect x={-160} y={-45} width={320} height={90} rx={14} fill="#2563eb" stroke="#93c5fd" strokeWidth={3} />
        <rect x={-160} y={0} width={320} height={45} rx={10} fill="#ef4444" />
        <text x={0} y={32} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={26} fontWeight={900}>N</text>
      </g>

      {/* Impact burst */}
      {slam > 0.1 && (
        <g opacity={slam}>
          <circle cx={720} cy={835} r={115} fill="url(#e24GlowCrimson)" />
          <text x={720} y={760} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={28} fontWeight={900}>
            SIDEWAYS SLAM!
          </text>
        </g>
      )}

      <HudPill
        x={540}
        y={175}
        label={flip > 0.4 ? "EARNSHAW'S LAW · STATIC = UNSTABLE" : "STATIC OPPOSING MAGNETS"}
        color={flip > 0.4 ? C.crimson : C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

const Scene2CryoCoils: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const chill = ramp(t, at(line, "chills", 2.41), 0.7);
  const superOn = ramp(t, at(line, "superconducting", 2.97), 0.6);
  const temp = Math.round(lerp(20, -269, chill));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e24Sky)" />
      {/* Bogie outer hull cutaway */}
      <rect x={110} y={320} width={860} height={680} rx={48} fill="url(#e24Steel)" stroke="#94a3b8" strokeWidth={5} />
      <rect x={155} y={365} width={770} height={590} rx={36} fill="#09111f" stroke="#334155" strokeWidth={4} />

      {/* Liquid helium bath */}
      <rect x={185} y={420} width={710} height={480} rx={28} fill="url(#e24Cryo)" opacity={0.35 + chill * 0.5} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle
          key={i}
          cx={260 + i * 110}
          cy={820 - ((t * 140 + i * 85) % 340)}
          r={10 + (i % 3) * 5}
          fill="#cffafe"
          opacity={0.45}
        />
      ))}

      {/* Superconducting racetrack coil */}
      <rect
        x={245}
        y={520}
        width={590}
        height={240}
        rx={120}
        fill="none"
        stroke={superOn > 0.3 ? C.cyan : "#64748b"}
        strokeWidth={44}
      />
      <rect
        x={245}
        y={520}
        width={590}
        height={240}
        rx={120}
        fill="none"
        stroke="#e0f2fe"
        strokeWidth={10}
        strokeDasharray="36 22"
        strokeDashoffset={-t * (superOn > 0.2 ? 320 : 40)}
        opacity={0.4 + superOn * 0.6}
      />

      {/* Temperature badge */}
      <rect x={390} y={605} width={300} height={74} rx={20} fill="rgba(2,6,23,0.9)" stroke={C.cyan} strokeWidth={3} />
      <text x={540} y={654} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={40} fontWeight={900}>
        {temp}°C
      </text>

      <HudPill
        x={540}
        y={175}
        label="LIQUID HELIUM CRYOSTAT · -269°C"
        color={C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

const Scene3Figure8Wall: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const sweep = ramp(t, at(line, "sweep", 0.32), 2.8);
  const podX = lerp(-120, 1180, sweep);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e24Sky)" />
      {/* Guideway concrete wall */}
      <rect x={0} y={320} width={1080} height={680} fill="url(#e24Concrete)" />
      <rect x={0} y={320} width={1080} height={16} fill="#94a3b8" opacity={0.5} />
      <rect x={0} y={984} width={1080} height={16} fill="#0f172a" />

      {/* Embedded Figure-8 copper loops */}
      {[180, 420, 660, 900].map((cx) => {
        const dist = Math.abs(podX - cx);
        const active = clamp01(1 - dist / 240);
        return <Figure8Coil key={cx} x={cx} y={660} scale={1.35} eddy={active} pulse={t} />;
      })}

      {/* Sweeping superconducting magnet pod */}
      <g transform={`translate(${podX}, 660)`}>
        <ellipse cx={0} cy={0} rx={170} ry={130} fill="url(#e24GlowCyan)" opacity={0.55} />
        <rect x={-130} y={-75} width={260} height={150} rx={30} fill="url(#e24Steel)" stroke={C.cyan} strokeWidth={5} />
        <text x={0} y={12} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={28} fontWeight={900}>
          SC MAGNET
        </text>
      </g>

      <HudPill
        x={540}
        y={175}
        label="FIGURE-8 COPPER LOOPS IN WALL"
        color={C.amber}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

const Scene4RollOnTires: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const roll = ramp(t, at(line, "roll", 3.31), 2.2);
  const speed = Math.round(lerp(0, 150, roll));
  const roadScroll = (t * roll * 700) % 200;

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e24Sky)" />
      {/* Guideway floor + wall */}
      <rect x={0} y={360} width={1080} height={540} fill="#1e293b" />
      <Figure8Coil x={240} y={600} scale={1.1} eddy={roll * 0.25} pulse={t} />
      <Figure8Coil x={540} y={600} scale={1.1} eddy={roll * 0.25} pulse={t} />
      <Figure8Coil x={840} y={600} scale={1.1} eddy={roll * 0.25} pulse={t} />

      <rect x={0} y={900} width={1080} height={240} fill="url(#e24Concrete)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          key={i}
          x={((i * 200 - roadScroll + 1400) % 1400) - 200}
          y={940}
          width={90}
          height={12}
          rx={6}
          fill="#64748b"
        />
      ))}

      {/* Bogie resting on heavy rubber tires */}
      <g transform="translate(540, 680)">
        <rect x={-350} y={-90} width={700} height={155} rx={32} fill="url(#e24Hull)" stroke="#94a3b8" strokeWidth={4} />
        <rect x={-220} y={-50} width={440} height={75} rx={20} fill="#0f172a" stroke={C.crimson} strokeWidth={3} />
        <text x={0} y={-2} textAnchor="middle" fill={C.crimson} fontFamily={FONT} fontSize={28} fontWeight={900}>
          LIFT: 0 kN (BELOW 150)
        </text>
        {/* Hydraulic struts + chunky tires */}
        <rect x={-230} y={65} width={28} height={95} rx={8} fill="url(#e24Steel)" />
        <rect x={202} y={65} width={28} height={95} rx={8} fill="url(#e24Steel)" />
        <TireWheel x={-216} y={174} r={48} spin={t * roll * 720} />
        <TireWheel x={216} y={174} r={48} spin={t * roll * 720} />
      </g>

      {/* Speedometer pill */}
      <rect x={390} y={290} width={300} height={74} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.amber} strokeWidth={3} />
      <text x={540} y={339} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontSize={36} fontWeight={900}>
        {speed} KM/H
      </text>

      <HudPill
        x={540}
        y={175}
        label={roll > 0.2 ? "ROLLING ON AIRPLANE TIRES → 150 KM/H" : "STOPPED = ZERO MAGNETIC LIFT"}
        color={roll > 0.2 ? C.amber : C.crimson}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

const Scene5EddyCushion: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const eddy = ramp(t, at(line, "eddy", 1.26), 0.7);
  const liftY = lerp(0, -48, ramp(t, at(line, "spring", 4.35), 0.6));

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e24Sky)" />
      {/* Cutaway wall coil */}
      <rect x={120} y={300} width={840} height={690} rx={36} fill="#1e293b" stroke="#475569" strokeWidth={4} />
      <Figure8Coil x={320} y={645} scale={1.65} eddy={eddy} pulse={t} />

      {/* Magnetic spring cushion waves pushing the bogie up */}
      {eddy > 0.15 && (
        <g opacity={eddy}>
          <ellipse cx={640} cy={760} rx={230} ry={55} fill="url(#e24GlowCyan)" />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M450,${780 - i * 26} Q640,${735 - i * 26} 830,${780 - i * 26}`}
              fill="none"
              stroke={C.emerald}
              strokeWidth={7}
              strokeDasharray="16 10"
            />
          ))}
        </g>
      )}

      {/* Superconducting bogie lifting off */}
      <g transform={`translate(680, ${620 + liftY})`}>
        <rect x={-190} y={-90} width={380} height={180} rx={28} fill="url(#e24Steel)" stroke={C.cyan} strokeWidth={5} />
        <text x={0} y={-6} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={28} fontWeight={900}>
          SC POD
        </text>
        <text x={0} y={32} textAnchor="middle" fill={C.emerald} fontFamily={FONT} fontSize={24} fontWeight={800}>
          {liftY < -10 ? "MAGNETIC SPRING" : "OPPOSING EDDY"}
        </text>
      </g>

      <HudPill
        x={540}
        y={175}
        label="EDDY CURRENTS = MAGNETIC SPRING"
        color={C.emerald}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

const Scene6Liftoff600: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const lift = ramp(t, at(line, "lift", 1.57), 0.6);
  const retract = ramp(t, at(line, "retract,", 2.93), 0.7);
  const speedUp = ramp(t, at(line, "600", 4.61), 0.8);

  const speed = Math.round(lerp(160, 600, speedUp));
  const wheelDrop = 1 - retract;
  const trainY = lerp(745, 680, lift);

  return (
    <g>
      <ViaductBackdrop t={t} speed={2.5 + speedUp * 3.5} />
      <MaglevNose x={560} y={trainY} wheelDrop={wheelDrop} spin={t * 900} glow={0.7 + lift * 0.3} />

      {/* 100mm air gap badge */}
      {lift > 0.3 && (
        <g opacity={lift}>
          <rect x={390} y={850} width={300} height={48} rx={16} fill="rgba(2,6,23,0.9)" stroke={C.emerald} strokeWidth={3} />
          <text x={540} y={882} textAnchor="middle" fill={C.emerald} fontFamily={FONT} fontSize={24} fontWeight={900}>
            100mm AIR GAP · 400T
          </text>
        </g>
      )}

      {/* Speed readout */}
      <rect x={370} y={290} width={340} height={74} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.cyan} strokeWidth={3} />
      <text x={540} y={339} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={38} fontWeight={900}>
        {speed} KM/H
      </text>

      <HudPill
        x={540}
        y={175}
        label={retract > 0.4 ? "WHEELS RETRACTED · 600 KM/H" : "400 TONS LIFT OFF"}
        color={C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

const Scene7LoopFinale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const drop = ramp(t, at(line, "drop", 2.75), 0.7);
  const optMag = ramp(t, at(line, "floating", 4.63), 0.35);
  const optRail = ramp(t, at(line, "steel", 6.09), 0.35);

  const trainY = lerp(695, 740, drop);

  return (
    <g>
      <ViaductBackdrop t={t} speed={lerp(2.2, 0.8, drop)} />
      <MaglevNose x={420} y={trainY} wheelDrop={drop} spin={t * 420} glow={1 - drop * 0.5} />
      <HighwayCar x={260} y={1025} spin={t * 280} />
      <HumanScale x={150} y={840} scale={1.15} />

      {/* Binary engineering debate cards */}
      <g transform={`translate(270, 390) scale(${0.92 + 0.08 * optMag})`}>
        <rect x={-195} y={-44} width={390} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.cyan} strokeWidth={optMag > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={27} fontWeight={900}>
          FLOATING MAGNETS
        </text>
      </g>

      <g transform={`translate(810, 390) scale(${0.92 + 0.08 * optRail})`}>
        <rect x={-195} y={-44} width={390} height={88} rx={22} fill="rgba(2,6,23,0.92)" stroke={C.amber} strokeWidth={optRail > 0.3 ? 5 : 3} />
        <text x={0} y={10} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontSize={27} fontWeight={900}>
          STEEL RAILS
        </text>
      </g>

      <HudPill
        x={540}
        y={175}
        label="TRUST MAGNETS OR STEEL RAILS?"
        color={optRail > 0.3 ? C.amber : C.cyan}
        scale={0.9 + 0.1 * pop(fps, t, 0.15)}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE24: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1EarnshawFlip t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2CryoCoils t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3Figure8Wall t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4RollOnTires t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5EddyCushion t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6Liftoff600 t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 7 && <Scene7LoopFinale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e24",
  component: EpisodeE24,
  flags: { neon: true },
};

export default def;
