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
  steelLight: "#cbd5e1",
  steelMid: "#64748b",
  steelDark: "#1e293b",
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
/* Shared Defs & Reusable Macro Components                             */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e18Sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#050914" />
      <stop offset="55%" stopColor="#0f1b33" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e18Road" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="18%" stopColor="#0f172a" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <linearGradient id="e18GlassTower" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="32%" stopColor="#94a3b8" />
      <stop offset="52%" stopColor="#e2e8f0" />
      <stop offset="72%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#1e293b" />
    </linearGradient>
    <linearGradient id="e18SteelCap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="35%" stopColor="#334155" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e18RamChrome" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#64748b" />
      <stop offset="45%" stopColor="#f8fafc" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <linearGradient id="e18Concrete" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#94a3b8" />
      <stop offset="50%" stopColor="#64748b" />
      <stop offset="100%" stopColor="#334155" />
    </linearGradient>
    <radialGradient id="e18GlowOrange" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#f97316" stopOpacity={0.5} />
      <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e18GlowCyan" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
      <stop offset="55%" stopColor="#0284c7" stopOpacity={0.25} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
    </radialGradient>
    <filter id="e18Blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="b" />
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
  const w = Math.max(260, label.length * 20 + 68);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="rgba(5, 10, 24, 0.86)" stroke={color} strokeWidth={2.5} />
      <circle cx={-w / 2 + 26} cy={0} r={7} fill={color} />
      <text
        x={8}
        y={9}
        textAnchor="middle"
        fill="#f8fafc"
        fontFamily={FONT}
        fontSize={25}
        fontWeight={800}
        letterSpacing={1.1}
      >
        {label}
      </text>
    </g>
  );
};

const TokyoSkylineBackdrop: React.FC<{ t: number; streetY?: number }> = ({ t, streetY = 1110 }) => {
  const car1X = ((t * 140) % 1320) - 120;
  const car2X = 1180 - ((t * 110) % 1320);
  const bgTowers = [
    { x: 40, w: 120, h: 420 },
    { x: 185, w: 95, h: 310 },
    { x: 790, w: 110, h: 360 },
    { x: 925, w: 130, h: 470 },
  ];
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#e18Sky)" />
      {/* Distant Tokyo towers */}
      {bgTowers.map((b, i) => (
        <g key={i} opacity={0.42}>
          <rect x={b.x} y={streetY - b.h} width={b.w} height={b.h} fill="#0f172a" stroke="#334155" strokeWidth={2} />
          {[0, 1, 2, 3, 4].map((row) => (
            <rect
              key={row}
              x={b.x + 14}
              y={streetY - b.h + 26 + row * 54}
              width={b.w - 28}
              height={10}
              fill="#38bdf8"
              opacity={0.22}
            />
          ))}
        </g>
      ))}
      {/* Street & traffic for 139m scale */}
      <rect x={0} y={streetY} width={1080} height={1920 - streetY} fill="url(#e18Road)" />
      <line x1={0} y1={streetY + 38} x2={1080} y2={streetY + 38} stroke="#475569" strokeWidth={3} strokeDasharray="32 24" />
      <g transform={`translate(${car1X}, ${streetY + 14})`}>
        <rect x={0} y={0} width={54} height={18} rx={5} fill="#38bdf8" />
        <circle cx={52} cy={9} r={6} fill="#fef08a" opacity={0.85} />
      </g>
      <g transform={`translate(${car2X}, ${streetY + 52})`}>
        <rect x={0} y={0} width={68} height={20} rx={5} fill="#f59e0b" />
        <circle cx={2} cy={10} r={6} fill="#f43f5e" opacity={0.85} />
      </g>
    </g>
  );
};

const SkyscraperTower: React.FC<{
  storiesVisible: number;
  baseY?: number;
  capSinkPx?: number;
  showCap?: boolean;
  capCutaway?: number;
  t?: number;
}> = ({ storiesVisible, baseY = 1110, capSinkPx = 0, showCap = true, capCutaway = 0, t = 0 }) => {
  const storyH = 19.5;
  const towerH = Math.max(0, storiesVisible * storyH);
  const topY = baseY - towerH;
  const visibleRows = Math.floor(storiesVisible);

  return (
    <g>
      {towerH > 4 && (
        <g>
          {/* Main Grand Prince Hotel Akasaka faceted V-wing body */}
          <rect x={410} y={topY} width={260} height={towerH} fill="url(#e18GlassTower)" stroke="#cbd5e1" strokeWidth={2} />
          <polygon
            points={`380,${baseY} 410,${baseY} 410,${topY} 380,${topY + 12}`}
            fill="#475569"
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
          <polygon
            points={`670,${baseY} 700,${baseY} 700,${topY + 12} 670,${topY}`}
            fill="#334155"
            stroke="#64748b"
            strokeWidth={1.5}
          />
          {/* Floor window bands */}
          {Array.from({ length: visibleRows }).map((_, idx) => {
            const wy = baseY - (idx + 1) * storyH + 5;
            const glint = 0.25 + 0.15 * Math.sin(t * 2 + idx * 0.6);
            return (
              <g key={idx}>
                <rect x={422} y={wy} width={236} height={8} fill="#bae6fd" opacity={glint} />
                <line x1={540} y1={wy - 4} x2={540} y2={wy + 12} stroke="#1e293b" strokeWidth={3} />
              </g>
            );
          })}
        </g>
      )}

      {/* Taisei Ecological Reproduction System Steel Cap */}
      {showCap && (
        <g transform={`translate(0, ${capSinkPx})`}>
          <rect
            x={365}
            y={topY - 98}
            width={350}
            height={102}
            rx={8}
            fill="url(#e18SteelCap)"
            stroke="#94a3b8"
            strokeWidth={3}
          />
          {/* Cutaway interior glow when sliced */}
          {capCutaway > 0.02 && (
            <g opacity={capCutaway}>
              <rect x={382} y={topY - 84} width={316 * capCutaway} height={74} rx={4} fill="#090d16" stroke={C.cyan} strokeWidth={2} />
              {[0, 1, 2, 3, 4].map((j) => (
                <rect key={j} x={402 + j * 64} y={topY - 78} width={14} height={64} fill={C.amber} />
              ))}
              <line x1={382 + 316 * capCutaway} y1={topY - 92} x2={382 + 316 * capCutaway} y2={topY - 4} stroke={C.cyan} strokeWidth={4} />
            </g>
          )}
          {/* Roof parapet & warning beacons */}
          <rect x={356} y={topY - 108} width={368} height={14} rx={4} fill="#475569" stroke="#cbd5e1" strokeWidth={2} />
          <circle cx={376} cy={topY - 114} r={6} fill={C.crimson} opacity={0.5 + 0.5 * Math.sin(t * 6)} />
          <circle cx={704} cy={topY - 114} r={6} fill={C.crimson} opacity={0.5 + 0.5 * Math.sin(t * 6)} />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Individual Story Scenes (13 lines: e18[0..12])                      */
/* ------------------------------------------------------------------ */

const Scene0Hook: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tExplode = at(line, "exploding", 4.492);
  const tExcept = at(line, "except", 6.875);
  const tSank = at(line, "sank", 8.433);

  const blastU = t < tExcept ? ramp(t, tExplode, 0.9) : Math.max(0, 1 - ramp(t, tExcept, 0.35));
  const sinkU = easeOut(ramp(t, tSank, 1.1));
  const stories = lerp(40, 39, sinkU);
  const pillPop = pop(fps, t, 0.05, 13, 180);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} />
      {/* Scale ruler */}
      <g opacity={0.85}>
        <line x1={275} y1={330} x2={275} y2={1110} stroke={C.cyan} strokeWidth={2.5} strokeDasharray="8 8" />
        <text x={255} y={720} textAnchor="end" fill={C.cyan} fontFamily={FONT} fontSize={26} fontWeight={800}>
          139 M
        </text>
      </g>

      <SkyscraperTower storiesVisible={stories} showCap={t >= tExcept - 0.2} capCutaway={0} t={t} />

      {/* Mental-image dynamite charges & blast rings (0..except) */}
      {t < tExcept + 0.4 && (
        <g opacity={t < tExcept ? 1 : 1 - ramp(t, tExcept, 0.35)}>
          {[430, 620, 810].map((cy, i) => (
            <g key={i} transform={`translate(540, ${cy})`}>
              <circle
                cx={0}
                cy={0}
                r={55 + 18 * Math.sin(t * 7 + i)}
                fill="none"
                stroke={C.crimson}
                strokeWidth={3}
                strokeDasharray="12 10"
              />
              <rect x={-26} y={-10} width={52} height={20} rx={4} fill="#dc2626" stroke="#fef08a" strokeWidth={2} />
            </g>
          ))}
          {blastU > 0.05 && (
            <g opacity={blastU}>
              <circle cx={540} cy={620} r={80 + blastU * 240} fill="url(#e18GlowOrange)" />
              <circle cx={450} cy={520} r={50 + blastU * 140} fill="#94a3b8" opacity={0.45 * blastU} />
              <circle cx={630} cy={700} r={60 + blastU * 160} fill="#64748b" opacity={0.45 * blastU} />
            </g>
          )}
        </g>
      )}

      <HudPill
        x={540}
        y={210}
        label={t >= tSank ? "SILENT DROP: -1 FLOOR" : "139M TOKYO HOTEL"}
        color={t >= tSank ? C.emerald : C.amber}
        scale={Math.max(0.92, pillPop)}
      />
    </g>
  );
};

const Scene1NoBlast: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBlast = at(line, "blast.", 1.25);
  const calmU = easeOut(ramp(t, 0.15, 0.7));
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} streetY={1140} />
      <SkyscraperTower storiesVisible={39} baseY={1140} showCap t={t} />
      {/* Acoustic zero-blast ripples */}
      {[1, 2, 3].map((ring) => (
        <circle
          key={ring}
          cx={540}
          cy={380}
          r={90 + ring * 70 + ((t * 45) % 40)}
          fill="none"
          stroke={C.cyan}
          strokeWidth={2.5}
          opacity={Math.max(0.08, 0.45 - ring * 0.11)}
        />
      ))}
      {/* Crossed-out blast badge */}
      <g transform={`translate(540, 560) scale(${0.85 + 0.15 * calmU})`} opacity={t >= tBlast - 0.5 ? 1 : 0.85}>
        <circle cx={0} cy={0} r={78} fill="rgba(15, 23, 42, 0.88)" stroke={C.crimson} strokeWidth={5} />
        <path d="M -32 0 L -10 -28 L 8 -8 L 30 -30 L 18 4 L 36 22 L -6 14 L -26 32 Z" fill={C.orange} />
        <line x1={-54} y1={-54} x2={54} y2={54} stroke={C.crimson} strokeWidth={8} strokeLinecap="round" />
      </g>
      <HudPill x={540} y={210} label="0 DB · NO EXPLOSIVES" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene2StreetTraffic: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tTraffic = at(line, "traffic.", 2.64);
  const pillPop = pop(fps, t, 0.15, 13, 190);
  const busX = ((t * 170) % 1300) - 180;
  const sedanX = 1160 - ((t * 210) % 1300);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} streetY={960} />
      {/* Zoomed lower 14 floors right beside busy street */}
      <g transform="translate(0, 60) scale(1.22)" style={{ transformOrigin: "540px 960px" }}>
        <SkyscraperTower storiesVisible={22} baseY={900} showCap={false} t={t} />
      </g>
      {/* Clean street-level sidewalk & barrier */}
      <rect x={0} y={930} width={1080} height={36} fill="#475569" />
      <rect x={280} y={908} width={520} height={22} rx={4} fill="#38bdf8" opacity={0.85} />
      {/* Macro moving city vehicles */}
      <g transform={`translate(${busX}, 1005)`}>
        <rect x={0} y={0} width={190} height={58} rx={10} fill="#e2e8f0" stroke="#334155" strokeWidth={3} />
        <rect x={16} y={12} width={140} height={22} rx={4} fill="#0284c7" />
        <circle cx={38} cy={58} r={14} fill="#0f172a" stroke="#94a3b8" strokeWidth={3} />
        <circle cx={152} cy={58} r={14} fill="#0f172a" stroke="#94a3b8" strokeWidth={3} />
      </g>
      <g transform={`translate(${sedanX}, 1078)`} opacity={t > tTraffic - 3 ? 1 : 0.9}>
        <rect x={0} y={0} width={116} height={38} rx={10} fill={C.amber} stroke="#78350f" strokeWidth={2.5} />
        <circle cx={26} cy={38} r={11} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.5} />
        <circle cx={90} cy={38} r={11} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.5} />
      </g>
      <HudPill x={540} y={210} label="ZERO FALLING RUBBLE" color={C.emerald} scale={pillPop} />
    </g>
  );
};

const Scene3SliceCap: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSlice = at(line, "slice", 0.25);
  const tVanish = at(line, "vanish", 4.57);
  const sliceU = easeOut(ramp(t, tSlice, 1.4));
  const storiesLeft = Math.round(lerp(40, 36, ramp(t, tVanish, 1.4)));
  const pillPop = pop(fps, t, 0.2, 13, 190);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} />
      {/* Zoomed upper tower + steel cap cutaway */}
      <g transform="translate(0, 170) scale(1.38)" style={{ transformOrigin: "540px 450px" }}>
        <SkyscraperTower storiesVisible={26} baseY={920} showCap capCutaway={sliceU} t={t} />
      </g>
      {/* Glowing laser slice beam */}
      {sliceU > 0.02 && sliceU < 0.98 && (
        <line
          x1={315 + sliceU * 450}
          y1={190}
          x2={315 + sliceU * 450}
          y2={420}
          stroke={C.cyan}
          strokeWidth={6}
          filter="url(#e18Blur)"
        />
      )}
      <HudPill x={540} y={200} label={`TOP-DOWN · ${storiesLeft} FLOORS`} color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene4HydraulicJacks: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tJacks = at(line, "jacks", 1.56);
  const liftU = easeOut(ramp(t, tJacks - 0.2, 1.2));
  const pillPop = pop(fps, t, 0.2, 13, 190);
  const roofY = lerp(470, 390, liftU);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#070b14" />
      {/* Cutaway steel enclosure */}
      <rect x={90} y={roofY - 40} width={900} height={82} rx={10} fill="url(#e18SteelCap)" stroke="#cbd5e1" strokeWidth={3} />
      <rect x={110} y={roofY + 42} width={860} height={540} fill="#0b1120" stroke="#334155" strokeWidth={4} />
      {/* Lower concrete slab */}
      <rect x={100} y={960} width={880} height={110} fill="url(#e18Concrete)" stroke="#94a3b8" strokeWidth={3} />

      {/* 15 hydraulic jacks holding the roof up */}
      {Array.from({ length: 15 }).map((_, i) => {
        const jx = 148 + i * 56;
        const cylH = 220;
        const ramTop = roofY + 42;
        const ramH = 960 - ramTop - cylH + 30;
        return (
          <g key={i}>
            <rect x={jx - 8} y={ramTop} width={16} height={Math.max(40, ramH)} fill="url(#e18RamChrome)" />
            <rect x={jx - 15} y={960 - cylH} width={30} height={cylH} rx={4} fill={C.amber} stroke="#78350f" strokeWidth={2} />
            <circle cx={jx} cy={960 - cylH + 22} r={4} fill={C.cyan} opacity={0.6 + 0.4 * Math.sin(t * 5 + i)} />
          </g>
        );
      })}

      <HudPill x={540} y={210} label="15 HYDRAULIC JACKS" color={C.amber} scale={pillPop} />
    </g>
  );
};

const Scene5SawsCarve: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSaws = at(line, "saws", 2.44);
  const cutU = ramp(t, tSaws - 0.3, 2.8);
  const sawX = lerp(220, 840, cutU);
  const bladeRot = t * 540;
  const pillPop = pop(fps, t, 0.2, 13, 190);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#060911" />
      {/* Dark interior chamber with warm ceiling lights */}
      <rect x={80} y={290} width={920} height={820} rx={12} fill="#0d1322" stroke="#334155" strokeWidth={5} />
      {[260, 540, 820].map((lx, i) => (
        <g key={i}>
          <rect x={lx - 55} y={302} width={110} height={14} rx={4} fill="#fef08a" />
          <polygon points={`${lx - 45},316 ${lx + 45},316 ${lx + 150},920 ${lx - 150},920`} fill="#fef08a" opacity={0.07} />
        </g>
      ))}

      {/* Concrete floor carved into blocks */}
      {[0, 1, 2, 3].map((b) => {
        const bx = 130 + b * 210;
        const carved = sawX > bx + 190;
        return (
          <g key={b}>
            <rect
              x={bx}
              y={840}
              width={196}
              height={160}
              rx={4}
              fill="url(#e18Concrete)"
              stroke={carved ? C.cyan : "#475569"}
              strokeWidth={carved ? 3 : 2}
            />
            {carved && (
              <line x1={bx + 198} y1={840} x2={bx + 198} y2={1000} stroke="#020617" strokeWidth={8} />
            )}
          </g>
        );
      })}

      {/* Traveling diamond saw + sparks */}
      <g transform={`translate(${sawX}, 835)`}>
        <rect x={-42} y={-110} width={84} height={64} rx={8} fill={C.amber} stroke="#fef08a" strokeWidth={2} />
        <g transform={`rotate(${bladeRot})`}>
          <circle cx={0} cy={0} r={58} fill="#cbd5e1" stroke="#475569" strokeWidth={5} />
          <circle cx={0} cy={0} r={58} fill="none" stroke={C.cyan} strokeWidth={4} strokeDasharray="10 10" />
          <circle cx={0} cy={0} r={14} fill="#1e293b" />
        </g>
        {[0, 1, 2, 3, 4].map((s) => (
          <line
            key={s}
            x1={-12}
            y1={12}
            x2={-40 - ((t * 140 + s * 28) % 85)}
            y2={-20 - s * 18}
            stroke={C.gold}
            strokeWidth={3}
            opacity={0.85}
          />
        ))}
      </g>

      <HudPill x={540} y={210} label="DIAMOND SAWS CARVING" color={C.orange} scale={pillPop} />
    </g>
  );
};

const Scene6CraneShaft: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tHook = at(line, "hook", 1.21);
  const tDrop = at(line, "drop", 2.94);
  const slideU = easeOut(ramp(t, tHook, 1.3));
  const dropU = ramp(t, tDrop, 1.8);
  const trolleyX = lerp(280, 540, slideU);
  const slabY = t < tDrop ? lerp(740, 620, slideU) : lerp(620, 1080, dropU);
  const pillPop = pop(fps, t, 0.2, 13, 190);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#060911" />
      <rect x={90} y={280} width={900} height={860} fill="#0b1120" stroke="#334155" strokeWidth={4} />
      {/* Internal vertical drop shaft */}
      <rect x={440} y={650} width={200} height={490} fill="#020617" stroke={C.cyan} strokeWidth={3} strokeDasharray="10 8" />
      <rect x={90} y={650} width={350} height={160} fill="url(#e18Concrete)" />
      <rect x={640} y={650} width={350} height={160} fill="url(#e18Concrete)" />

      {/* Overhead gantry rail & crane trolley */}
      <rect x={110} y={340} width={860} height={28} fill={C.amber} />
      <g transform={`translate(${trolleyX}, 340)`}>
        <rect x={-48} y={-22} width={96} height={54} rx={6} fill="#f59e0b" stroke="#fef08a" strokeWidth={2} />
        <line x1={-22} y1={32} x2={-22} y2={slabY - 340} stroke="#cbd5e1" strokeWidth={4} />
        <line x1={22} y1={32} x2={22} y2={slabY - 340} stroke="#cbd5e1" strokeWidth={4} />
      </g>

      {/* Descending concrete block */}
      <rect x={trolleyX - 72} y={slabY} width={144} height={82} rx={6} fill="url(#e18Concrete)" stroke="#e2e8f0" strokeWidth={3} />
      <HudPill x={540} y={210} label="INTERNAL DROP SHAFT" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene7RegenPower: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSpins = at(line, "spins", 1.43);
  const tElec = at(line, "electricity", 5.81);
  const dropU = (t * 0.45) % 1;
  const spinDeg = -t * (t >= tSpins ? 420 : 120);
  const powerU = clamp01(0.3 + 0.7 * ramp(t, tElec - 1.5, 1.5));
  const pillPop = pop(fps, t, 0.2, 13, 190);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#060911" />
      <rect x={90} y={290} width={900} height={830} fill="#0b1120" stroke="#334155" strokeWidth={4} />

      {/* Generator motor + spinning rotor */}
      <g transform="translate(540, 440)">
        <circle cx={0} cy={0} r={96} fill="#1e293b" stroke={C.cyan} strokeWidth={5} />
        <g transform={`rotate(${spinDeg})`}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <rect key={a} x={-10} y={-76} width={20} height={50} rx={4} fill={C.amber} transform={`rotate(${a})`} />
          ))}
        </g>
        <circle cx={0} cy={0} r={24} fill="#e2e8f0" />
      </g>

      {/* Power cables to glowing ceiling work lights */}
      <path d="M 444 440 L 240 440 L 240 330" fill="none" stroke={C.cyan} strokeWidth={5} opacity={powerU} />
      <path d="M 636 440 L 840 440 L 840 330" fill="none" stroke={C.cyan} strokeWidth={5} opacity={powerU} />
      {[240, 840].map((lx, i) => (
        <g key={i}>
          <circle cx={lx} cy={330} r={42 * powerU} fill="url(#e18GlowCyan)" />
          <rect x={lx - 45} y={316} width={90} height={16} rx={6} fill="#fef08a" opacity={powerU} />
        </g>
      ))}

      {/* Falling concrete slab driving the cable */}
      <line x1={540} y1={536} x2={540} y2={lerp(660, 960, dropU)} stroke="#cbd5e1" strokeWidth={5} />
      <rect x={465} y={lerp(660, 960, dropU)} width={150} height={84} rx={6} fill="url(#e18Concrete)" stroke="#e2e8f0" strokeWidth={3} />

      <HudPill x={540} y={210} label="GRAVITY → FREE POWER" color={C.gold} scale={pillPop} />
    </g>
  );
};

const Scene8DustTrapped: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const pillPop = pop(fps, t, 0.2, 13, 190);
  return (
    <g>
      <TokyoSkylineBackdrop t={t} streetY={1100} />
      {/* Lower tower clean exterior */}
      <SkyscraperTower storiesVisible={28} baseY={1100} showCap={false} t={t} />
      {/* Sealed cap containing swirling dust clouds */}
      <rect x={335} y={340} width={410} height={240} rx={12} fill="url(#e18SteelCap)" stroke={C.emerald} strokeWidth={5} />
      <rect x={358} y={364} width={364} height={192} rx={8} fill="#1e293b" />
      {[0, 1, 2, 3, 4, 5].map((d) => {
        const dx = 410 + d * 52 + Math.sin(t * 4 + d) * 18;
        const dy = 455 + Math.cos(t * 3.5 + d * 1.3) * 34;
        return <circle key={d} cx={dx} cy={dy} r={24 + (d % 2) * 10} fill="#94a3b8" opacity={0.65} />;
      })}
      {/* Clean air outside */}
      <HudPill x={540} y={210} label="100% DUST SEALED" color={C.emerald} scale={pillPop} />
    </g>
  );
};

const Scene9JacksRetract: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRetract = at(line, "retract.", 4.67);
  const retU = easeOut(ramp(t, tRetract - 0.6, 1.3));
  const pillPop = pop(fps, t, 0.2, 13, 190);
  const pistonTop = lerp(420, 720, retU);

  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill="#070b14" />
      <rect x={100} y={pistonTop - 80} width={880} height={80} rx={10} fill="url(#e18SteelCap)" stroke="#cbd5e1" strokeWidth={3} />
      <rect x={100} y={950} width={880} height={110} fill="url(#e18Concrete)" stroke="#94a3b8" strokeWidth={3} />

      {Array.from({ length: 15 }).map((_, i) => {
        const jx = 148 + i * 56;
        return (
          <g key={i}>
            <rect x={jx - 8} y={pistonTop} width={16} height={Math.max(12, 740 - pistonTop)} fill="url(#e18RamChrome)" />
            <rect x={jx - 15} y={730} width={30} height={220} rx={4} fill={C.amber} stroke="#78350f" strokeWidth={2} />
          </g>
        );
      })}
      <HudPill x={540} y={210} label={retU > 0.1 ? "15 JACKS RETRACTING" : "FLOOR CLEARED"} color={C.crimson} scale={pillPop} />
    </g>
  );
};

const Scene10CapSinks: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSinks = at(line, "sinks", 1.53);
  const sinkU = easeOut(ramp(t, tSinks, 1.6));
  const pillPop = pop(fps, t, 0.2, 13, 190);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} />
      <g transform="translate(0, 150) scale(1.32)" style={{ transformOrigin: "540px 460px" }}>
        <SkyscraperTower storiesVisible={lerp(36, 35, sinkU)} baseY={940} showCap capCutaway={0.3} t={t} />
      </g>
      <HudPill x={540} y={210} label="ROOF CAP: -1 STORY" color={C.cyan} scale={pillPop} />
    </g>
  );
};

const Scene11Repeat40: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tGone = at(line, "gone.", 6.24);
  const eatU = clamp01(ramp(t, 0.3, Math.max(3.5, tGone - 0.5)));
  const stories = lerp(35, 0, eatU);
  const pillPop = pop(fps, t, 0.15, 13, 190);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} />
      <SkyscraperTower storiesVisible={stories} baseY={1110} showCap={stories > 0.4} t={t} />
      <HudPill x={540} y={210} label={`STORIES LEFT: ${Math.ceil(stories)}`} color={C.amber} scale={pillPop} />
    </g>
  );
};

const Scene12Finale: React.FC<{ t: number; line: LineTiming; fps: number }> = ({ t, fps }) => {
  const eatU = (t * 0.22) % 1;
  const stories = lerp(40, 8, eatU);
  const pillPop = pop(fps, t, 0.1, 13, 190);

  return (
    <g>
      <TokyoSkylineBackdrop t={t} />
      <SkyscraperTower storiesVisible={stories} baseY={1110} showCap t={t} />
      <HudPill x={540} y={210} label="40 STORIES EATEN · 0 BLASTS" color={C.emerald} scale={pillPop} />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE18: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1NoBlast t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2StreetTraffic t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3SliceCap t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4HydraulicJacks t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5SawsCarve t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6CraneShaft t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 7 && <Scene7RegenPower t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 8 && <Scene8DustTrapped t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 9 && <Scene9JacksRetract t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 10 && <Scene10CapSinks t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 11 && <Scene11Repeat40 t={sceneTime} line={line} fps={fps} />}
          {lineIndex >= 12 && <Scene12Finale t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e18",
  component: EpisodeE18,
  flags: { progress: true, chapters: true },
};

export default def;
