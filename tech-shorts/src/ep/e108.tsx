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
  pink: "#f472b6",
  crimson: "#f43f5e",
  amber: "#f59e0b",
  gold: "#fbbf24",
  emerald: "#34d399",
  titanium: "#cbd5e1",
  white: "#f8fafc",
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * clamp01(u);
const ramp = (t: number, start: number, dur = 0.4) => clamp01((t - start) / Math.max(0.05, dur));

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
    <linearGradient id="e108Bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#030712" />
      <stop offset="38%" stopColor="#12081c" />
      <stop offset="72%" stopColor="#1c0814" />
      <stop offset="100%" stopColor="#030712" />
    </linearGradient>
    <linearGradient id="e108Wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#9f1239" />
      <stop offset="50%" stopColor="#581c28" />
      <stop offset="100%" stopColor="#2a0812" />
    </linearGradient>
    <linearGradient id="e108Cavity" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#260612" />
      <stop offset="55%" stopColor="#14040c" />
      <stop offset="100%" stopColor="#2d0816" />
    </linearGradient>
    <linearGradient id="e108Leaflet" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="55%" stopColor="#bae6fd" />
      <stop offset="100%" stopColor="#f472b6" stopOpacity={0.85} />
    </linearGradient>
    <linearGradient id="e108Pillar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#be123c" />
      <stop offset="100%" stopColor="#4c0519" />
    </linearGradient>
    <linearGradient id="e108Titanium" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f8fafc" />
      <stop offset="50%" stopColor="#94a3b8" />
      <stop offset="100%" stopColor="#475569" />
    </linearGradient>
    <radialGradient id="e108CyanGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#e0f2fe" stopOpacity={0.95} />
      <stop offset="45%" stopColor="#22d3ee" stopOpacity={0.42} />
      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="e108PinkGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fbcfe8" stopOpacity={0.9} />
      <stop offset="45%" stopColor="#f472b6" stopOpacity={0.4} />
      <stop offset="100%" stopColor="#f472b6" stopOpacity={0} />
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
  const w = Math.max(320, label.length * 14.8 + 68);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect
        x={-w / 2}
        y={-26}
        width={w}
        height={52}
        rx={26}
        fill="rgba(3, 7, 18, 0.92)"
        stroke={color}
        strokeWidth={3}
      />
      <text
        x={0}
        y={9}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={24}
        fontWeight={800}
        letterSpacing={1.4}
        fill={C.white}
      >
        {label}
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Heart Chamber Cutaway + Papillary Muscle Pillars                   */
/* ------------------------------------------------------------------ */

const HeartChamber: React.FC<{ pulse: number; pressureAmt: number }> = ({ pulse, pressureAmt }) => {
  const wallBeat = 1 + pulse * 0.018 + pressureAmt * 0.015;
  return (
    <g transform={`translate(540, 640) scale(${wallBeat}) translate(-540, -640)`}>
      {/* Outer Myocardium Cutaway */}
      <path
        d="M 210 275 C 145 360, 145 505, 195 575 C 125 695, 155 955, 345 1035 C 460 1085, 620 1085, 735 1035 C 925 955, 955 695, 885 575 C 935 505, 935 360, 870 275 Z"
        fill="url(#e108Wall)"
        stroke="#fb7185"
        strokeWidth={4}
        strokeOpacity={0.75}
      />
      {/* Inner Atrium + Ventricle Cavity */}
      <path
        d="M 275 295 C 225 375, 230 495, 290 555 L 355 565 C 260 660, 265 900, 395 975 C 485 1025, 595 1025, 685 975 C 815 900, 820 660, 725 565 L 790 555 C 850 495, 855 375, 805 295 Z"
        fill="url(#e108Cavity)"
        stroke="#be123c"
        strokeWidth={3}
      />
      {/* Valve Annulus Ring Mounts (Left & Right) */}
      <ellipse cx={332} cy={562} rx={42} ry={18} fill="#881337" stroke="#fda4af" strokeWidth={2.5} />
      <ellipse cx={748} cy={562} rx={42} ry={18} fill="#881337" stroke="#fda4af" strokeWidth={2.5} />

      {/* Papillary Muscle Pillars ("heart-wall pillars") */}
      <path
        d="M 338 962 C 335 895, 355 835, 390 808 C 415 835, 425 900, 415 980 Z"
        fill="url(#e108Pillar)"
        stroke="#fb7185"
        strokeWidth={3}
      />
      <path
        d="M 742 962 C 745 895, 725 835, 690 808 C 665 835, 655 900, 665 980 Z"
        fill="url(#e108Pillar)"
        stroke="#fb7185"
        strokeWidth={3}
      />
      {/* Chamber subtle labels */}
      <text x={540} y={342} textAnchor="middle" fontFamily={FONT} fontSize={19} fontWeight={800} fill="#fda4af" opacity={0.7}>
        LEFT ATRIUM
      </text>
      <text x={540} y={992} textAnchor="middle" fontFamily={FONT} fontSize={19} fontWeight={800} fill="#fda4af" opacity={0.7}>
        LEFT VENTRICLE
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Mitral Leaflets, Chordae Tendineae & Swirling Vortexes             */
/* ------------------------------------------------------------------ */

const MitralMechanism: React.FC<{
  t: number;
  openAmt: number;
  vortexAmt: number;
  tautAmt: number;
  zeroMuscleScan: number;
  umbrellaGhost: number;
  shockwaveAmt: number;
}> = ({ t, openAmt, vortexAmt, tautAmt, zeroMuscleScan, umbrellaGhost, shockwaveAmt }) => {
  // Hinge anchors at annulus (355, 562) and (725, 562)
  // Closed tips meet at (540, 616); Open tips swing down to (425, 705) and (655, 705)
  const lx = lerp(537, 425, openAmt);
  const ly = lerp(616, 708, openAmt);
  const rx = lerp(543, 655, openAmt);
  const ry = lerp(616, 708, openAmt);

  // Subtle upward billow under 120 mmHg systolic load
  const billow = tautAmt * (1 - openAmt) * 14;
  const sealFlash = clamp01(1 - openAmt * 3) * (0.45 + 0.55 * tautAmt);

  // Chordae attachment points on leaflets -> papillary pillar tips (390, 812) & (690, 812)
  const leftCords = [
    { fx: lerp(420, 385, openAmt), fy: lerp(590, 632, openAmt), px: 382, py: 816 },
    { fx: lerp(475, 408, openAmt), fy: lerp(602, 668, openAmt), px: 392, py: 812 },
    { fx: lx - 8, fy: ly - 2, px: 404, py: 818 },
  ];
  const rightCords = [
    { fx: lerp(660, 695, openAmt), fy: lerp(590, 632, openAmt), px: 698, py: 816 },
    { fx: lerp(605, 672, openAmt), fy: lerp(602, 668, openAmt), px: 688, py: 812 },
    { fx: rx + 8, fy: ry - 2, px: 676, py: 818 },
  ];

  const renderCord = (
    c: { fx: number; fy: number; px: number; py: number },
    side: -1 | 1,
    idx: number
  ) => {
    const slack = (1 - tautAmt * (1 - openAmt)) * (12 + openAmt * 18);
    const mx = (c.fx + c.px) / 2 + side * slack;
    const my = (c.fy + c.py) / 2;
    const cordColor = tautAmt > 0.5 ? C.cyan : C.ice;
    return (
      <g key={`${side}-${idx}`}>
        {/* Neon tension halo when taut */}
        {tautAmt > 0.2 && (
          <path
            d={`M ${c.fx} ${c.fy} Q ${mx} ${my} ${c.px} ${c.py}`}
            fill="none"
            stroke={C.cyan}
            strokeWidth={10}
            strokeOpacity={0.28 * tautAmt}
            strokeLinecap="round"
          />
        )}
        <path
          d={`M ${c.fx} ${c.fy} Q ${mx} ${my} ${c.px} ${c.py}`}
          fill="none"
          stroke={cordColor}
          strokeWidth={3.8}
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <g>
      {/* Ghosted "Storm-Blown Umbrella" inversion warning arc */}
      {umbrellaGhost > 0.02 && (
        <g opacity={umbrellaGhost * 0.85}>
          <path
            d="M 355 562 Q 540 430 725 562"
            fill="none"
            stroke={C.crimson}
            strokeWidth={4.5}
            strokeDasharray="12 10"
          />
          <text x={540} y={468} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={800} fill={C.crimson}>
            ✕ NO INVERSION
          </text>
        </g>
      )}

      {/* Chordae Tendineae (Collagen Parachute Cords) */}
      {leftCords.map((c, i) => renderCord(c, -1, i))}
      {rightCords.map((c, i) => renderCord(c, 1, i))}

      {/* Anterior & Posterior Mitral Flaps (paper-thin leaflets) */}
      <path
        d={`M 355 562 Q ${lerp(445, 378, openAmt)} ${578 - billow} ${lx} ${ly}`}
        fill="none"
        stroke={C.cyan}
        strokeWidth={18}
        strokeOpacity={0.22 + sealFlash * 0.2}
        strokeLinecap="round"
      />
      <path
        d={`M 355 562 Q ${lerp(445, 378, openAmt)} ${578 - billow} ${lx} ${ly}`}
        fill="none"
        stroke="url(#e108Leaflet)"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        d={`M 725 562 Q ${lerp(635, 702, openAmt)} ${578 - billow} ${rx} ${ry}`}
        fill="none"
        stroke={C.cyan}
        strokeWidth={18}
        strokeOpacity={0.22 + sealFlash * 0.2}
        strokeLinecap="round"
      />
      <path
        d={`M 725 562 Q ${lerp(635, 702, openAmt)} ${578 - billow} ${rx} ${ry}`}
        fill="none"
        stroke="url(#e108Leaflet)"
        strokeWidth={9}
        strokeLinecap="round"
      />

      {/* Coaptation Seal Glow when snapped shut */}
      {sealFlash > 0.05 && (
        <circle cx={540} cy={616 - billow * 0.3} r={24} fill="url(#e108CyanGlow)" opacity={sealFlash} />
      )}

      {/* Zero-Muscle X-Ray Scan Highlight */}
      {zeroMuscleScan > 0.05 && (
        <g opacity={zeroMuscleScan}>
          <rect
            x={365}
            y={542}
            width={350}
            height={110}
            rx={18}
            fill="rgba(34, 211, 238, 0.08)"
            stroke={C.cyan}
            strokeWidth={2.5}
            strokeDasharray="10 8"
          />
          <line
            x1={375 + ((t * 190) % 330)}
            y1={546}
            x2={375 + ((t * 190) % 330)}
            y2={648}
            stroke={C.ice}
            strokeWidth={3}
            strokeOpacity={0.85}
          />
          <text x={540} y={530} textAnchor="middle" fontFamily={FONT} fontSize={20} fontWeight={800} fill={C.cyan}>
            0% MUSCLE FIBERS · PURE COLLAGEN SHEET
          </text>
        </g>
      )}

      {/* Swirling Hydrodynamic Vortexes behind the leaflets */}
      {vortexAmt > 0.04 && (
        <g opacity={vortexAmt}>
          {[-1, 1].map((side) => {
            const vx = 540 + side * 145;
            const vy = 675;
            const rot = t * 240 * side;
            return (
              <g key={side} transform={`translate(${vx}, ${vy}) rotate(${rot})`}>
                <circle cx={0} cy={0} r={54} fill="url(#e108PinkGlow)" opacity={0.45} />
                <path
                  d="M -42 0 A 42 42 0 1 1 28 31"
                  fill="none"
                  stroke={C.cyan}
                  strokeWidth={5}
                  strokeLinecap="round"
                />
                <path
                  d="M 24 -24 A 30 30 0 1 0 -22 20"
                  fill="none"
                  stroke={C.pink}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <polygon points="28,22 36,38 18,35" fill={C.cyan} />
              </g>
            );
          })}
        </g>
      )}

      {/* Upward 120 mmHg Shockwave Rings */}
      {shockwaveAmt > 0.04 && (
        <g opacity={shockwaveAmt}>
          {[0, 1, 2].map((i) => {
            const phase = (t * 1.4 + i * 0.33) % 1;
            const sy = lerp(840, 622, phase);
            const sw = lerp(95, 165, phase);
            const alpha = Math.sin(phase * Math.PI);
            return (
              <path
                key={i}
                d={`M ${540 - sw} ${sy + 26} Q 540 ${sy - 18} ${540 + sw} ${sy + 26}`}
                fill="none"
                stroke={i % 2 === 0 ? C.amber : C.pink}
                strokeWidth={5}
                strokeOpacity={alpha * 0.85}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Rushing Blood Particles + Scale Caliper + Titanium Comparison      */
/* ------------------------------------------------------------------ */

const BloodStream: React.FC<{ t: number; flowAmt: number }> = ({ t, flowAmt }) => {
  if (flowAmt <= 0.04) return null;
  return (
    <g opacity={flowAmt}>
      {Array.from({ length: 14 }).map((_, i) => {
        const u = (t * 1.35 + i / 14) % 1;
        const lane = ((i % 5) - 2) * 28;
        const x = 540 + lane * (0.6 + u * 0.65) + Math.sin(u * 8 + i) * 8;
        const y = lerp(360, 860, u);
        const isCyan = i % 3 === 0;
        return (
          <g key={i} opacity={Math.sin(u * Math.PI)}>
            <ellipse
              cx={x}
              cy={y}
              rx={5.5}
              ry={12}
              fill={isCyan ? C.cyan : C.crimson}
            />
            <circle cx={x - 1.5} cy={y - 3} r={2} fill={C.ice} opacity={0.8} />
          </g>
        );
      })}
    </g>
  );
};

const ScaleCaliper: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.03) return null;
  return (
    <g transform="translate(835, 575)" opacity={opacity}>
      <line x1={-60} y1={18} x2={-18} y2={0} stroke={C.ice} strokeWidth={2.5} strokeDasharray="5 5" />
      <rect x={-16} y={-34} width={164} height={68} rx={14} fill="rgba(3,7,18,0.9)" stroke={C.cyan} strokeWidth={2.5} />
      <line x1={8} y1={-12} x2={8} y2={12} stroke={C.amber} strokeWidth={3} />
      <line x1={22} y1={-12} x2={22} y2={12} stroke={C.amber} strokeWidth={3} />
      <line x1={2} y1={0} x2={28} y2={0} stroke={C.ice} strokeWidth={2.5} />
      <text x={38} y={-2} fontFamily={FONT} fontSize={21} fontWeight={900} fill={C.gold}>
        0.5 mm
      </text>
      <text x={38} y={20} fontFamily={FONT} fontSize={14} fontWeight={700} fill={C.ice} opacity={0.85}>
        TISSUE-THIN
      </text>
    </g>
  );
};

const TitaniumBadge: React.FC<{ opacity: number }> = ({ opacity }) => {
  if (opacity <= 0.03) return null;
  return (
    <g transform="translate(185, 725)" opacity={opacity}>
      <rect x={-95} y={-88} width={190} height={176} rx={22} fill="rgba(3,7,18,0.9)" stroke={C.titanium} strokeWidth={3} />
      {/* Mechanical Titanium Hinge Icon */}
      <circle cx={0} cy={-20} r={24} fill="url(#e108Titanium)" stroke="#f8fafc" strokeWidth={2.5} />
      <circle cx={0} cy={-20} r={9} fill="#0f172a" />
      <rect x={-52} y={-27} width={34} height={14} rx={5} fill="url(#e108Titanium)" />
      <rect x={18} y={-27} width={34} height={14} rx={5} fill="url(#e108Titanium)" />
      <text x={0} y={32} textAnchor="middle" fontFamily={FONT} fontSize={17} fontWeight={800} fill={C.titanium}>
        TITANIUM HINGE
      </text>
      <text x={0} y={56} textAnchor="middle" fontFamily={FONT} fontSize={15} fontWeight={800} fill={C.pink}>
        VS LIVING CORDS
      </text>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Main Episode Component                                             */
/* ------------------------------------------------------------------ */

export const EpisodeE108: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const t100k = at(line, "100,000", 3.4);
        const tOpen = at(line, "blasts", 1.8);
        const tShut = at(line, "snapping", 2.8);
        const tZero = at(line, "zero", 1.2);
        const tCords = at(line, "Collagen", 0.5);
        const t120 = at(line, "120", 0.5);
        const tTaut = at(line, "snap", 3.8);
        const tUmbrella = at(line, "invert", 2.6);
        const tTitanium = at(line, "titanium", 3.0);

        const loopBack = lineIndex === 7 ? ramp(sceneTime, 4.4, 2.2) : 0;

        // Continuous Camera Transform (returns cleanly to Frame 1 at end!)
        const camScale =
          lineIndex === 0
            ? 1.0
            : lineIndex === 1
            ? lerp(1.0, 1.26, ramp(sceneTime, 0.1, 0.9))
            : lineIndex === 2
            ? 1.26
            : lineIndex === 3
            ? lerp(1.26, 1.32, ramp(sceneTime, 0.1, 0.8))
            : lineIndex === 4
            ? lerp(1.32, 1.18, ramp(sceneTime, 0.1, 0.8))
            : lineIndex === 5 || lineIndex === 6
            ? 1.18
            : lerp(1.18, 1.0, loopBack);

        const camY =
          lineIndex === 0
            ? 0
            : lineIndex === 1 || lineIndex === 2 || lineIndex === 3
            ? lerp(0, 20, ramp(sceneTime, 0.1, 0.7))
            : lineIndex === 4 || lineIndex === 5 || lineIndex === 6
            ? lerp(20, -75, ramp(sceneTime, 0.1, 0.8))
            : lerp(-75, 0, loopBack);

        // Valve cycle: Frame 1 is already moving!
        const cycleOpen = 0.5 + 0.5 * Math.sin(globalTime * 4.2);
        const openAmt =
          lineIndex === 0
            ? cycleOpen
            : lineIndex === 1
            ? lerp(0.25, 1.0, ramp(sceneTime, tOpen - 0.5, 0.6))
            : lineIndex === 2
            ? lerp(1.0, 0.0, ramp(sceneTime, tShut - 0.2, 0.35))
            : lineIndex >= 3 && lineIndex <= 6
            ? 0.0
            : lerp(0.0, cycleOpen, loopBack);

        const flowAmt =
          lineIndex === 0
            ? 0.75 * openAmt + 0.2
            : lineIndex === 1
            ? lerp(0.4, 1.0, ramp(sceneTime, tOpen - 0.6, 0.6))
            : lineIndex === 2
            ? lerp(1.0, 0.1, ramp(sceneTime, tShut - 0.1, 0.4))
            : lineIndex === 7
            ? loopBack * (0.75 * openAmt + 0.2)
            : 0;

        const vortexAmt =
          lineIndex === 2
            ? ramp(sceneTime, 0.2, 0.7) * (1 - ramp(sceneTime, tShut + 0.6, 0.6))
            : 0;

        const tautAmt =
          lineIndex === 0
            ? 1 - openAmt
            : lineIndex === 4
            ? ramp(sceneTime, tCords, 0.9)
            : lineIndex === 5
            ? lerp(0.65, 1.0, ramp(sceneTime, tTaut - 0.4, 0.5))
            : lineIndex === 6
            ? 1.0
            : lineIndex === 7
            ? lerp(1.0, 1 - openAmt, loopBack)
            : 0.45;

        const zeroMuscleScan =
          lineIndex === 3 ? ramp(sceneTime, tZero - 0.3, 0.6) : 0;

        const shockwaveAmt =
          lineIndex === 5
            ? ramp(sceneTime, t120, 0.8)
            : lineIndex === 6
            ? 1.0
            : 0;

        const umbrellaGhost =
          lineIndex === 6 ? ramp(sceneTime, tUmbrella - 0.6, 0.6) : 0;

        const caliperOpacity =
          lineIndex === 0
            ? 0.95
            : lineIndex === 3
            ? 0.75
            : lineIndex === 7
            ? loopBack * 0.95
            : 0;

        const titaniumOpacity =
          lineIndex === 7
            ? ramp(sceneTime, tTitanium - 0.6, 0.5) * (1 - loopBack)
            : 0;

        const slamsCount =
          lineIndex === 0
            ? Math.round(lerp(0, 100000, ramp(sceneTime, t100k - 0.8, 2.2)))
            : 100000;

        const mmHg =
          lineIndex === 5
            ? Math.round(lerp(12, 120, ramp(sceneTime, t120 - 0.2, 1.2)))
            : 120;

        const hudMap: Record<number, { label: string; color: string }> = {
          0: { label: "MITRAL VALVE · 0.5 mm THIN", color: C.cyan },
          1: { label: "SYSTOLIC JET · FLAPS OPEN", color: C.pink },
          2: { label: "VORTEX SNAP · SEALED", color: C.cyan },
          3: { label: "ZERO MUSCLES · PASSIVE SHEET", color: C.sky },
          4: { label: "CHORDAE TENDINEAE ANCHORS", color: C.cyan },
          5: { label: "PEAK LOAD · CORDS SNAP TAUT", color: C.amber },
          6: { label: "SHOCKWAVE CAUGHT · NO INVERSION", color: C.emerald },
          7: { label: "LIVING COLLAGEN VS TITANIUM", color: C.cyan },
        };
        const hud = hudMap[lineIndex] ?? hudMap[0];
        const hudScale = 0.88 + 0.12 * pop(fps, sceneTime, 0.04);

        return (
          <svg
            viewBox="0 0 1080 1920"
            style={{ width: "100%", height: "100%", display: "block" }}
          >
            <SharedDefs />
            <rect width={1080} height={1920} fill="url(#e108Bg)" />

            {/* Subtle technical depth grid inside safe art zone */}
            <g opacity={0.07} stroke={C.cyan} strokeWidth={1.5}>
              {[280, 460, 640, 820, 1000].map((y) => (
                <line key={y} x1={40} y1={y} x2={1040} y2={y} />
              ))}
              {[180, 360, 540, 720, 900].map((x) => (
                <line key={x} x1={x} y1={180} x2={x} y2={1120} />
              ))}
            </g>

            {/* Continuous 3D Cutaway Macro Environment (y=160..1180) */}
            <g transform={`translate(540, ${640 + camY}) scale(${camScale}) translate(-540, -640)`}>
              <HeartChamber
                pulse={Math.sin(globalTime * 4.2)}
                pressureAmt={shockwaveAmt}
              />
              <BloodStream t={globalTime} flowAmt={flowAmt} />
              <MitralMechanism
                t={globalTime}
                openAmt={openAmt}
                vortexAmt={vortexAmt}
                tautAmt={tautAmt}
                zeroMuscleScan={zeroMuscleScan}
                umbrellaGhost={umbrellaGhost}
                shockwaveAmt={shockwaveAmt}
              />
              <ScaleCaliper opacity={caliperOpacity} />
              <TitaniumBadge opacity={titaniumOpacity} />
            </g>

            {/* Top HUD Pill inside Safe Art Zone (y=210) */}
            <HudPill x={540} y={210} label={hud.label} color={hud.color} scale={hudScale} />

            {/* Bottom Live Counter Pills (y=1110, inside safe art zone) */}
            {(lineIndex === 0 || lineIndex === 7) && (
              <HudPill
                x={540}
                y={1110}
                label={`SLAMS DAILY: ${slamsCount.toLocaleString()}`}
                color={C.pink}
              />
            )}
            {(lineIndex === 5 || lineIndex === 6) && (
              <HudPill
                x={540}
                y={1110}
                label={`VENTRICLE PRESSURE: ${mmHg} mmHg`}
                color={mmHg >= 110 ? C.amber : C.cyan}
              />
            )}
          </svg>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e108",
  component: EpisodeE108,
  flags: { neon: true },
};

export default def;
