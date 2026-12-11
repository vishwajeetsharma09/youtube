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
  orange: "#fb923c",
  hot: "#fef08a",
  crimson: "#f43f5e",
  emerald: "#4ade80",
  steel: "#cbd5e1",
  slate: "#475569",
  white: "#f8fafc",
  magenta: "#e879f9",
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
/* Shared Gradients & Reusable 3D Cutaway Primitives                   */
/* ------------------------------------------------------------------ */

const SharedDefs: React.FC = () => (
  <defs>
    <linearGradient id="e30Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#020617" />
      <stop offset="42%" stopColor="#0b1326" />
      <stop offset="78%" stopColor="#1a1025" />
      <stop offset="100%" stopColor="#060812" />
    </linearGradient>
    <linearGradient id="e30TileGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fffbeb" />
      <stop offset="30%" stopColor="#fde047" />
      <stop offset="68%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#9a3412" />
    </linearGradient>
    <linearGradient id="e30TileCorner" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#334155" />
      <stop offset="55%" stopColor="#1e293b" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e30Skin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#7c2d12" />
      <stop offset="35%" stopColor="#fdba74" />
      <stop offset="70%" stopColor="#fb923c" />
      <stop offset="100%" stopColor="#9a3412" />
    </linearGradient>
    <linearGradient id="e30Hull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#1e293b" />
      <stop offset="30%" stopColor="#94a3b8" />
      <stop offset="55%" stopColor="#e2e8f0" />
      <stop offset="85%" stopColor="#475569" />
      <stop offset="100%" stopColor="#0f172a" />
    </linearGradient>
    <linearGradient id="e30Plasma" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
      <stop offset="30%" stopColor="#fde047" stopOpacity={0.85} />
      <stop offset="65%" stopColor="#f97316" stopOpacity={0.55} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="e30RcgSkin" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#0f172a" />
      <stop offset="45%" stopColor="#334155" />
      <stop offset="100%" stopColor="#020617" />
    </linearGradient>
    <radialGradient id="e30HeatAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fef08a" stopOpacity={0.88} />
      <stop offset="42%" stopColor="#f97316" stopOpacity={0.44} />
      <stop offset="78%" stopColor="#e11d48" stopOpacity={0.14} />
      <stop offset="100%" stopColor="#e11d48" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e30CoolAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#a5f3fc" stopOpacity={0.75} />
      <stop offset="50%" stopColor="#22d3ee" stopOpacity={0.25} />
      <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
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
  const w = Math.max(330, label.length * 15.2 + 80);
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

/** Full-bleed aerospace thermal lab / upper-atmosphere backdrop spanning 0..1920 */
const SpaceLabBackdrop: React.FC<{ t: number; heat?: number; plasma?: number }> = ({
  t,
  heat = 0.7,
  plasma = 0,
}) => (
  <g>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#e30Bg)" />
    {/* Subtle curvature of Earth's upper atmosphere horizon */}
    <path
      d="M-120,1320 Q540,1150 1200,1320 L1200,1920 L-120,1920 Z"
      fill="#071226"
      opacity={0.72}
    />
    <path
      d="M-120,1320 Q540,1150 1200,1320"
      fill="none"
      stroke={plasma > 0.3 ? C.orange : C.sky}
      strokeWidth={3}
      opacity={0.35 + 0.25 * plasma}
    />
    {/* Subtle technical grid lines */}
    <g stroke="#1e293b" strokeWidth={1.5} opacity={0.42}>
      {[240, 460, 680, 900, 1120].map((gy) => (
        <line key={gy} x1={60} y1={gy} x2={1020} y2={gy} />
      ))}
      {[180, 540, 900].map((gx) => (
        <line key={gx} x1={gx} y1={140} x2={gx} y2={1220} />
      ))}
    </g>
    {/* Ambient central thermal bloom */}
    <ellipse
      cx={540}
      cy={640}
      rx={370 + Math.sin(t * 10) * 16}
      ry={290}
      fill="url(#e30HeatAura)"
      opacity={0.38 * heat}
    />
  </g>
);

/**
 * Hero 3D Glowing Space Shuttle Tile Pinched by Bare Human Fingers
 * Used in Frame 0 (Hook) and morphed back in at final frame (Loop).
 */
const HeroPinchedTile: React.FC<{ t: number; pinch?: number }> = ({ t, pinch = 1 }) => {
  const pulse = 0.92 + 0.08 * Math.sin(t * 9);
  const fingerGap = lerp(24, 0, pinch);

  return (
    <g transform="translate(540, 635)">
      {/* Heat aura around glowing faces */}
      <ellipse cx={0} cy={0} rx={295 * pulse} ry={245 * pulse} fill="url(#e30HeatAura)" opacity={0.85} />

      {/* 3D Isometric Tile: Top face, Front-Left face, Front-Right face */}
      {/* Back/Corner cool dark silica shell */}
      <polygon
        points="0,-165 215,-55 215,95 0,205 -215,95 -215,-55"
        fill="url(#e30TileCorner)"
        stroke="#475569"
        strokeWidth={3}
      />
      {/* Glowing white-hot inner core faces (1,200°C) */}
      <polygon
        points="0,-132 162,-48 0,36 -162,-48"
        fill="url(#e30TileGlow)"
        opacity={0.95}
      />
      <polygon
        points="-162,-48 0,36 0,164 -162,80"
        fill="url(#e30TileGlow)"
        opacity={0.82}
      />
      <polygon
        points="162,-48 0,36 0,164 162,80"
        fill="url(#e30TileGlow)"
        opacity={0.72}
      />

      {/* Crisp isometric edge highlights */}
      <polyline points="-215,-55 0,55 215,-55" fill="none" stroke="#94a3b8" strokeWidth={2.5} opacity={0.75} />
      <line x1={0} y1={55} x2={0} y2={205} stroke="#94a3b8" strokeWidth={2.5} opacity={0.75} />

      {/* Rising heat shimmer arcs */}
      {[-95, 0, 95].map((hx, idx) => {
        const lift = ((t * 75 + idx * 35) % 90);
        return (
          <path
            key={hx}
            d={`M${hx},${-130 - lift} Q${hx + 16},${-160 - lift} ${hx},${-190 - lift}`}
            fill="none"
            stroke={C.hot}
            strokeWidth={4}
            strokeLinecap="round"
            opacity={1 - lift / 90}
          />
        );
      })}

      {/* Left Bare Finger pinching cool corner (-215, 20) */}
      <g transform={`translate(${-215 - fingerGap}, 20)`}>
        <ellipse cx={-95} cy={-12} rx={105} ry={34} fill="url(#e30Skin)" stroke="#fdba74" strokeWidth={2} />
        <ellipse cx={-12} cy={-10} rx={24} ry={22} fill="#fed7aa" />
        {/* Fingernail highlight */}
        <ellipse cx={-14} cy={-16} rx={12} ry={8} fill="#fff7ed" opacity={0.85} />
        <circle cx={0} cy={0} r={34} fill="url(#e30CoolAura)" opacity={0.75} />
      </g>

      {/* Right Bare Thumb/Finger pinching cool corner (+215, 20) */}
      <g transform={`translate(${215 + fingerGap}, 20)`}>
        <ellipse cx={95} cy={-12} rx={105} ry={34} fill="url(#e30Skin)" stroke="#fdba74" strokeWidth={2} />
        <ellipse cx={12} cy={-10} rx={24} ry={22} fill="#fed7aa" />
        <ellipse cx={14} cy={-16} rx={12} ry={8} fill="#fff7ed" opacity={0.85} />
        <circle cx={0} cy={0} r={34} fill="url(#e30CoolAura)" opacity={0.75} />
      </g>

      {/* Scale & Temp Cue Tags pinned inside y=160..1180 */}
      <g transform="translate(-290, -185)">
        <rect x={-110} y={-24} width={220} height={48} rx={24} fill="rgba(2, 6, 23, 0.9)" stroke={C.sky} strokeWidth={2.5} />
        <text x={0} y={7} textAnchor="middle" fill={C.white} fontFamily={FONT} fontSize={18} fontWeight={800}>
          15 cm · 94% AIR
        </text>
      </g>
      <g transform="translate(290, -185)">
        <rect x={-110} y={-24} width={220} height={48} rx={24} fill="rgba(2, 6, 23, 0.9)" stroke={C.orange} strokeWidth={2.5} />
        <text x={0} y={7} textAnchor="middle" fill={C.hot} fontFamily={FONT} fontSize={18} fontWeight={800}>
          CORE: 1,200°C
        </text>
      </g>
      <g transform="translate(0, 265)">
        <rect x={-155} y={-24} width={310} height={48} rx={24} fill="rgba(2, 6, 23, 0.9)" stroke={C.cyan} strokeWidth={2.5} />
        <text x={0} y={7} textAnchor="middle" fill={C.ice} fontFamily={FONT} fontSize={18} fontWeight={800}>
          CORNER SKIN: 24°C COOL
        </text>
      </g>
    </g>
  );
};

/**
 * Continuous 3D Tile Cross-Section Cutaway (Lines 2–6)
 * Sits cleanly inside x=110..970, y=310..1080:
 * - Top: 0.5mm black RCG glass skin (y=350..385)
 * - Middle: 94% air pockets + woven silica fiber lattice (y=385..890)
 * - Bottom: Strain isolation pad + Aluminum orbiter hull (y=890..1020)
 */
const TileMicroCutaway: React.FC<{
  t: number;
  heatAttack?: number;
  choke?: number;
  radiate?: number;
  hullCool?: number;
}> = ({ t, heatAttack = 0, choke = 0, radiate = 0, hullCool = 0 }) => {
  // Silica fiber lattice nodes & air pockets
  const rows = [445, 540, 635, 730, 825];
  const cols = [230, 355, 480, 605, 730, 850];

  return (
    <g>
      {/* Heat wave plasma above outer glass skin */}
      {heatAttack > 0.05 && (
        <g opacity={heatAttack}>
          <ellipse cx={540} cy={325} rx={380} ry={75} fill="url(#e30HeatAura)" opacity={0.75} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const px = 210 + i * 132;
            const py = 250 + ((t * 170 + i * 28) % 95);
            return (
              <g key={i} transform={`translate(${px}, ${py})`}>
                <circle cx={0} cy={0} r={9} fill={C.hot} />
                <line x1={0} y1={-26} x2={0} y2={0} stroke={C.orange} strokeWidth={4} strokeLinecap="round" />
              </g>
            );
          })}
        </g>
      )}

      {/* Outward thermal radiation arcs (Line 5) */}
      {radiate > 0.05 && (
        <g opacity={radiate}>
          {[0, 1, 2, 3, 4].map((i) => {
            const rx = 240 + i * 150;
            const lift = (t * 190 + i * 36) % 130;
            return (
              <g key={i} transform={`translate(${rx}, ${345 - lift})`} opacity={1 - lift / 130}>
                <path d="M-22,12 Q0,-12 22,12" fill="none" stroke={C.hot} strokeWidth={5} strokeLinecap="round" />
                <circle cx={0} cy={-8} r={6} fill={C.white} />
              </g>
            );
          })}
        </g>
      )}

      {/* Outer 3D Cutaway Tile Housing */}
      <rect x={140} y={350} width={800} height={545} rx={22} fill="#090f1e" stroke="#475569" strokeWidth={4} />

      {/* 0.5mm Black RCG Glass Skin (y=350..388) */}
      <rect
        x={140}
        y={350}
        width={800}
        height={38}
        rx={12}
        fill={heatAttack > 0.3 || radiate > 0.3 ? "url(#e30TileGlow)" : "url(#e30RcgSkin)"}
        stroke={radiate > 0.3 ? C.hot : "#64748b"}
        strokeWidth={3}
      />

      {/* 94% Empty Air Pockets (subtle glowing cyan voids) */}
      {rows.slice(0, 4).map((ry, rIdx) =>
        cols.slice(0, 5).map((cx, cIdx) => {
          const pulse = 0.25 + 0.15 * Math.sin(t * 4 + rIdx + cIdx);
          return (
            <ellipse
              key={`${rIdx}-${cIdx}`}
              cx={cx + 62}
              cy={ry + 45}
              rx={42}
              ry={32}
              fill={choke > 0.3 ? "#083344" : "#0c192c"}
              stroke={choke > 0.3 ? C.cyan : "#1e3a5f"}
              strokeWidth={2}
              opacity={0.55 + pulse}
            />
          );
        })
      )}

      {/* Woven Silica Glass Fiber Strands */}
      <g strokeLinecap="round">
        {rows.map((ry, rIdx) => {
          const heatReach = rIdx === 0 ? 1 : rIdx === 1 ? heatAttack * 0.8 : rIdx === 2 ? heatAttack * (1 - choke * 0.75) : 0.1;
          const fiberColor = heatReach > 0.55 ? C.orange : heatReach > 0.25 ? C.amber : "#7dd3fc";
          return (
            <path
              key={ry}
              d={`M165,${ry} Q355,${ry + 24} 540,${ry} T915,${ry}`}
              fill="none"
              stroke={fiberColor}
              strokeWidth={5}
              opacity={0.78}
            />
          );
        })}
        {cols.map((cx, cIdx) => (
          <path
            key={cx}
            d={`M${cx},395 Q${cx + (cIdx % 2 === 0 ? 22 : -22)},635 ${cx},880`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={4}
            opacity={0.62}
          />
        ))}
      </g>

      {/* Sparse Fiber Joints where Heat Stalls Dead */}
      {choke > 0.1 && (
        <g opacity={choke}>
          {[292, 540, 788].map((jx, idx) => (
            <g key={jx} transform={`translate(${jx}, ${540 + (idx % 2) * 95})`}>
              <circle cx={0} cy={0} r={22 + Math.sin(t * 10 + idx) * 4} fill="url(#e30HeatAura)" />
              <circle cx={0} cy={0} r={9} fill={C.crimson} stroke={C.hot} strokeWidth={2} />
              {/* Stall barrier X */}
              <line x1={-12} y1={28} x2={12} y2={28} stroke={C.cyan} strokeWidth={4} strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}

      {/* Heat wave pulses hunting along top fibers then stalling */}
      {heatAttack > 0.15 && (
        <g opacity={heatAttack}>
          {[0, 1, 2, 3].map((i) => {
            const prog = (t * 0.85 + i * 0.25) % 1;
            const maxDepth = choke > 0.3 ? 165 : 290;
            const hy = 390 + prog * maxDepth;
            const hx = 240 + i * 195 + Math.sin(prog * 12) * 18;
            return (
              <circle
                key={i}
                cx={hx}
                cy={hy}
                r={10 * (1 - prog * 0.45)}
                fill={prog > 0.65 && choke > 0.3 ? C.crimson : C.hot}
                opacity={1 - prog * 0.6}
              />
            );
          })}
        </g>
      )}

      {/* Bottom Aluminum Orbiter Hull (y=895..1015) */}
      <rect x={140} y={895} width={800} height={32} fill="#1e293b" stroke="#475569" strokeWidth={2} />
      <rect x={120} y={927} width={840} height={82} rx={12} fill="url(#e30Hull)" stroke={C.cyan} strokeWidth={3} />
      <text x={540} y={977} textAnchor="middle" fill="#0f172a" fontFamily={FONT} fontSize={24} fontWeight={900} letterSpacing={1.5}>
        ALUMINUM ORBITER HULL · {hullCool > 0.3 ? "22°C COOL" : "PROTECTED"}
      </text>

      {/* Right-side 0.5mm Skin Callout Tag */}
      <g transform="translate(815, 368)">
        <line x1={60} y1={0} x2={125} y2={0} stroke={C.hot} strokeWidth={3} />
        <rect x={-30} y={-52} width={205} height={42} rx={21} fill="rgba(2, 6, 23, 0.92)" stroke={C.hot} strokeWidth={2.5} />
        <text x={72} y={-25} textAnchor="middle" fill={C.hot} fontFamily={FONT} fontSize={17} fontWeight={800}>
          0.5mm GLASS SKIN
        </text>
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Continuous Evolving Scenes (Lines 0–7)                              */
/* ------------------------------------------------------------------ */

/** Line 0: 0–2s Hook — Bare fingers pinch glowing 1,200°C Shuttle tile */
const Scene0Hook: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tPinch = at(line, "pinch", 4.1);
  const pinch = ramp(t, 0.05, 0.55) * (1 - 0.08 * ramp(t, tPinch, 0.3));
  const p = pop(fps, t, 0.08);

  return (
    <g>
      <SpaceLabBackdrop t={t} heat={0.9} />
      <HeroPinchedTile t={t} pinch={pinch} />
      <HudPill x={540} y={230} label="NO METAL · 94% AIR · 1,200°C" color={C.orange} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 1: Dive through 1,260°C plasma into the orbiter's black belly */
const Scene1OrbiterDive: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tBelly = at(line, "belly", 4.4);
  const zoom = ramp(t, tBelly - 0.6, 0.9);
  const p = pop(fps, t, 0.12);

  return (
    <g>
      <SpaceLabBackdrop t={t} heat={1} plasma={1} />
      <g transform={`translate(540, 640) scale(${1 + 0.32 * zoom}) translate(-540, -640)`}>
        {/* Re-entry Plasma Bow Shockwave */}
        <path
          d="M150,960 Q540,740 930,960"
          fill="none"
          stroke={C.hot}
          strokeWidth={18}
          opacity={0.75}
        />
        <path
          d="M110,995 Q540,765 970,995"
          fill="none"
          stroke={C.orange}
          strokeWidth={34}
          opacity={0.45}
        />
        {/* Streaming Plasma Particles */}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const px = 190 + i * 115;
          const py = 930 - ((t * 280 + i * 45) % 210);
          return <circle key={i} cx={px} cy={py} r={8} fill={C.hot} opacity={0.85} />;
        })}

        {/* Space Shuttle Orbiter Nose-Up Belly Silhouette */}
        <path
          d="M210,720 L540,340 L870,720 Q720,835 540,845 Q360,835 210,720 Z"
          fill="url(#e30Hull)"
          stroke="#94a3b8"
          strokeWidth={3}
        />
        {/* Black Tile Belly Matrix */}
        <path
          d="M265,735 Q540,825 815,735 L775,650 Q540,715 305,650 Z"
          fill="#0f172a"
          stroke={C.orange}
          strokeWidth={3}
        />
        {/* Highlighted Single Tile on Belly */}
        <rect
          x={485}
          y={695}
          width={110}
          height={75}
          rx={8}
          fill="url(#e30TileGlow)"
          stroke={C.white}
          strokeWidth={3}
        />
      </g>
      <HudPill x={540} y={230} label="RE-ENTRY PLASMA · 1,260°C" color={C.crimson} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 2: Silica fibers weave around 94% empty air pockets */
const Scene2SilicaAir: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tAir = at(line, "94%", 1.9);
  const reveal = ramp(t, 0.05, 0.5);
  const airPop = ramp(t, tAir, 0.45);
  const p = pop(fps, t, 0.1);

  return (
    <g opacity={0.5 + 0.5 * reveal}>
      <SpaceLabBackdrop t={t} heat={0.35} />
      <TileMicroCutaway t={t} heatAttack={0} choke={0.2 + 0.4 * airPop} />
      <HudPill x={540} y={230} label="SILICA FIBERS · 94% EMPTY AIR" color={C.cyan} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 3: Heat waves slam the skin, hunting along thin glass strands */
const Scene3HeatHunt: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tSlam = at(line, "slam", 0.8);
  const attack = ramp(t, tSlam - 0.3, 0.65);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <SpaceLabBackdrop t={t} heat={0.85} />
      <TileMicroCutaway t={t} heatAttack={0.35 + 0.65 * attack} choke={0} />
      <HudPill x={540} y={230} label="HEAT HUNTS GLASS STRANDS" color={C.orange} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 4: Trapped air chokes conduction; sparse fiber joints stall heat dead */
const Scene4ChokeStall: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tStall = at(line, "stall", 3.6);
  const choke = ramp(t, 0.15, 0.8) + 0.25 * ramp(t, tStall, 0.4);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <SpaceLabBackdrop t={t} heat={0.65} />
      <TileMicroCutaway t={t} heatAttack={0.85} choke={clamp01(choke)} />
      <HudPill x={540} y={230} label="TRAPPED AIR CHOKES HEAT" color={C.crimson} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 5: Outer 0.5mm glass skin radiates heat back into space before it soaks */
const Scene5RadiateSpace: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const tRad = at(line, "radiates", 2.6);
  const rad = ramp(t, tRad - 0.5, 0.7);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <SpaceLabBackdrop t={t} heat={0.8} />
      <TileMicroCutaway t={t} heatAttack={0.35} choke={0.8} radiate={0.35 + 0.65 * rad} />
      <HudPill x={540} y={230} label="0.5mm SKIN RADIATES HEAT OUT" color={C.hot} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 6: Your fingers and aluminum hull stay cool */
const Scene6StayCool: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const p = pop(fps, t, 0.1);
  return (
    <g>
      <SpaceLabBackdrop t={t} heat={0.35} />
      <TileMicroCutaway t={t} heatAttack={0.2} choke={0.9} radiate={0.4} hullCool={1} />
      <HudPill x={540} y={230} label="FINGERS & HULL STAY 22°C COOL" color={C.emerald} scale={0.9 + 0.1 * p} />
    </g>
  );
};

/** Line 7: Binary Comment Debate + Seamless Frame-0 Loop */
const Scene7DebateLoop: React.FC<{ t: number; line?: LineTiming; fps: number }> = ({ t, line, fps }) => {
  const dur = line ? Math.max(3.5, line.e - line.s) : 4.55;
  const loopMorph = ramp(t, dur - 1.25, 1.05);
  const p = pop(fps, t, 0.1);

  return (
    <g>
      <SpaceLabBackdrop t={t} heat={0.85} />
      <g opacity={1 - loopMorph}>
        <TileMicroCutaway t={t} heatAttack={0.4} choke={0.85} radiate={0.6} hullCool={1} />
        {/* Left Choice: Air Tiles */}
        <g transform="translate(260, 620)">
          <rect x={-165} y={-48} width={330} height={96} rx={22} fill="rgba(2, 6, 23, 0.92)" stroke={C.cyan} strokeWidth={3.5} />
          <text x={0} y={-8} textAnchor="middle" fill={C.cyan} fontFamily={FONT} fontSize={23} fontWeight={900}>
            94% AIR TILES
          </text>
          <text x={0} y={26} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={18} fontWeight={700}>
            FEATHERLIGHT · FRAGILE
          </text>
        </g>
        {/* Right Choice: Metal Shields */}
        <g transform="translate(820, 620)">
          <rect x={-165} y={-48} width={330} height={96} rx={22} fill="rgba(2, 6, 23, 0.92)" stroke={C.orange} strokeWidth={3.5} />
          <text x={0} y={-8} textAnchor="middle" fill={C.orange} fontFamily={FONT} fontSize={23} fontWeight={900}>
            METAL SHIELDS
          </text>
          <text x={0} y={26} textAnchor="middle" fill={C.steel} fontFamily={FONT} fontSize={18} fontWeight={700}>
            TOUGH · HEAVY MASS
          </text>
        </g>
      </g>

      {/* Seamless Frame-0 Hero Morph */}
      <g opacity={loopMorph}>
        <HeroPinchedTile t={t} pinch={1} />
      </g>

      <HudPill
        x={540}
        y={230}
        label={loopMorph > 0.6 ? "NO METAL · 94% AIR · 1,200°C" : "AIR TILES vs METAL · COMMENT ↓"}
        color={loopMorph > 0.6 ? C.orange : C.magenta}
        scale={0.9 + 0.1 * p}
      />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Episode Component                                                   */
/* ------------------------------------------------------------------ */

export const EpisodeE30: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          {lineIndex === 1 && <Scene1OrbiterDive t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 2 && <Scene2SilicaAir t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 3 && <Scene3HeatHunt t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 4 && <Scene4ChokeStall t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 5 && <Scene5RadiateSpace t={sceneTime} line={line} fps={fps} />}
          {lineIndex === 6 && <Scene6StayCool t={sceneTime} fps={fps} />}
          {lineIndex >= 7 && <Scene7DebateLoop t={sceneTime} line={line} fps={fps} />}
        </svg>
      )}
    />
  );
};

export const def: EpisodeDef = {
  id: "e30",
  component: EpisodeE30,
  flags: { progress: true },
};

export default def;
