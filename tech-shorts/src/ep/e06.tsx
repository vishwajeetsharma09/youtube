import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const PALETTE = {
  cyan: "#38bdf8",
  cyanBright: "#22d3ee",
  emerald: "#4ade80",
  emeraldDeep: "#10b981",
  amber: "#fbbf24",
  gold: "#fde047",
  crimson: "#f43f5e",
  scarlet: "#ef4444",
  violet: "#a78bfa",
  panel: "#0b1326",
  panelDark: "#060b17",
  panelCrimson: "#1f0914",
  panelAmber: "#1c1306",
  panelEmerald: "#061c14",
  muted: "#64748b",
  subtext: "#cbd5e1",
  text: "#f8fafc",
};

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

interface SceneVisual {
  tag: string;
  accent: string;
  panelBg: string;
  footerLeft: string;
  footerRight: string;
  svg: React.ReactNode;
}

/** Crisp keyword-synced spring pop settling in ~0.2s. */
function pop(fps: number, sceneTime: number, triggerSec: number, damping = 12, stiffness = 210): number {
  if (sceneTime < triggerSec) return 0;
  return spring({
    frame: Math.max(0, Math.round((sceneTime - triggerSec) * fps)),
    fps,
    config: { damping, stiffness },
  });
}

function ramp(t: number, start: number, dur = 0.28): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

function scaleCenter(cx: number, cy: number, s: number): string {
  return `translate(${cx}, ${cy}) scale(${s}) translate(${-cx}, ${-cy})`;
}

function GlowFrame({
  x,
  y,
  w,
  h,
  rx = 32,
  stroke,
  fill = PALETTE.panel,
  strokeWidth = 5,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  stroke: string;
  fill?: string;
  strokeWidth?: number;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill="none" stroke={stroke} strokeWidth={strokeWidth + 10} opacity={0.14} />
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
    </g>
  );
}

/** Oversized animated toggle switch hero component. */
function HeroToggle({
  cx,
  cy,
  w = 500,
  h = 210,
  progress,
  offColor = PALETTE.crimson,
  onColor = PALETTE.emerald,
  offLabel = "OFF",
  onLabel = "ON",
}: {
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  progress: number;
  offColor?: string;
  onColor?: string;
  offLabel?: string;
  onLabel?: string;
}) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const r = h / 2;
  const pad = 20;
  const knobR = r - pad;
  const knobTravel = w - h;
  const knobX = x + r + knobTravel * clamp01(progress);
  const active = progress > 0.5;
  const trackColor = active ? onColor : offColor;

  return (
    <g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={r + 10} fill="none" stroke={trackColor} strokeWidth={12} opacity={0.22} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={active ? "rgba(16, 185, 129, 0.22)" : "rgba(244, 63, 94, 0.18)"} stroke={trackColor} strokeWidth={7} />
      <text
        x={active ? x + w * 0.34 : x + w * 0.66}
        y={cy + 20}
        textAnchor="middle"
        fill={trackColor}
        fontSize={56}
        fontWeight={900}
      >
        {active ? onLabel : offLabel}
      </text>
      <circle cx={knobX} cy={cy} r={knobR + 8} fill={trackColor} opacity={0.25} />
      <circle cx={knobX} cy={cy} r={knobR} fill={PALETTE.text} stroke={trackColor} strokeWidth={6} />
      <circle cx={knobX} cy={cy} r={knobR * 0.36} fill={trackColor} />
    </g>
  );
}

/** Stylized AI neural core orb with orbiting rings. */
function AiCoreOrb({
  cx,
  cy,
  r = 120,
  color,
  t,
  crossed = false,
}: {
  cx: number;
  cy: number;
  r?: number;
  color: string;
  t: number;
  crossed?: boolean;
}) {
  const spin = t * 55;
  const pulse = 1 + 0.05 * Math.sin(t * 5);
  return (
    <g transform={scaleCenter(cx, cy, pulse)}>
      <circle cx={cx} cy={cy} r={r + 24} fill="none" stroke={color} strokeWidth={3} strokeDasharray="18 14" transform={`rotate(${spin}, ${cx}, ${cy})`} opacity={0.6} />
      <circle cx={cx} cy={cy} r={r} fill="rgba(11, 19, 38, 0.94)" stroke={color} strokeWidth={7} />
      <circle cx={cx} cy={cy} r={r * 0.65} fill={color} opacity={0.18} />
      <text x={cx} y={cy + 28} textAnchor="middle" fill={color} fontSize={r * 0.72} fontWeight={900}>
        AI
      </text>
      {crossed ? (
        <g stroke={PALETTE.crimson} strokeWidth={16} strokeLinecap="round">
          <line x1={cx - r * 0.78} y1={cy - r * 0.78} x2={cx + r * 0.78} y2={cy + r * 0.78} />
          <line x1={cx + r * 0.78} y1={cy - r * 0.78} x2={cx - r * 0.78} y2={cy + r * 0.78} />
        </g>
      ) : null}
    </g>
  );
}

/** Bold geometric security shield. */
function ShieldHero({
  cx,
  cy,
  scale = 1,
  color = PALETTE.emerald,
  check = true,
}: {
  cx: number;
  cy: number;
  scale?: number;
  color?: string;
  check?: boolean;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <path
        d="M 0 -130 L 115 -84 L 115 18 C 115 90 55 130 0 152 C -55 130 -115 90 -115 18 L -115 -84 Z"
        fill="rgba(74, 222, 128, 0.14)"
        stroke={color}
        strokeWidth={10}
        strokeLinejoin="round"
      />
      {check ? (
        <path d="M -46 8 L -12 42 L 54 -34" fill="none" stroke={color} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
    </g>
  );
}

/** Heavy padlock icon for privacy & bundling scenes. */
function PadlockHero({
  cx,
  cy,
  scale = 1,
  color = PALETTE.crimson,
  locked = true,
}: {
  cx: number;
  cy: number;
  scale?: number;
  color?: string;
  locked?: boolean;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <path
        d={locked ? "M -48 -28 L -48 -72 A 48 48 0 0 1 48 -72 L 48 -28" : "M -48 -28 L -48 -76 A 48 48 0 0 1 48 -76 L 48 -52"}
        fill="none"
        stroke={color}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <rect x={-76} y={-28} width={152} height={116} rx={28} fill="#0b1326" stroke={color} strokeWidth={10} />
      <circle cx={0} cy={20} r={17} fill={color} />
      <rect x={-9} y={24} width={18} height={34} rx={8} fill={color} />
    </g>
  );
}

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number, globalTime: number, fps: number): SceneVisual {
  const floatY = Math.sin(globalTime * 3.2) * 8;
  const pulseSlow = 1 + 0.03 * Math.sin(globalTime * 4.2);

  switch (lineIndex) {
    // 0: You use Google every day — would you flip one hidden switch?
    case 0: {
      const tGoogle = at(line, "Google", 0.52);
      const tFlip = at(line, "flip", 2.6);
      const tHidden = at(line, "hidden", 3.21);
      const tSwitch = at(line, "switch", 3.73);

      const searchPop = pop(fps, sceneTime, tGoogle);
      const flipPop = pop(fps, sceneTime, tFlip);
      const hiddenPop = pop(fps, sceneTime, tHidden);
      const switchProg = ramp(sceneTime, tFlip + 0.15, 0.55);
      const dailyCount = Math.round(interpolate(sceneTime, [0.05, 3.8], [1, 365], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
      const daysLabel = dailyCount === 1 ? "1 DAY" : `${dailyCount} DAYS`;

      return {
        tag: "01 · HIDDEN SWITCH",
        accent: switchProg > 0.4 ? PALETTE.gold : PALETTE.cyanBright,
        panelBg: PALETTE.panelDark,
        footerLeft: "DAILY GOOGLE",
        footerRight: switchProg > 0.4 ? "FLIP SWITCH?" : "1 HIDDEN SETTING",
        svg: (
          <g>
            {/* Top Search Bar Hero */}
            <g transform={scaleCenter(420, 155, 0.96 + 0.04 * searchPop)}>
              <GlowFrame x={46} y={62} w={748} h={176} rx={88} stroke={PALETTE.cyanBright} fill="#09152b" strokeWidth={6} />
              <circle cx={136} cy={150} r={34} fill="none" stroke={PALETTE.cyanBright} strokeWidth={10} />
              <line x1={160} y1={174} x2={192} y2={206} stroke={PALETTE.cyanBright} strokeWidth={12} strokeLinecap="round" />
              <text x={208} y={170} fill={PALETTE.text} fontSize={60} fontWeight={900}>
                GOOGLE
              </text>
              <rect x={516} y={104} width={250} height={92} rx={46} fill="rgba(34,211,238,0.16)" stroke={PALETTE.cyanBright} strokeWidth={4} />
              <text x={641} y={165} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={44} fontWeight={900}>
                {daysLabel}
              </text>
            </g>

            {/* Giant Hero Switch in Center */}
            <g transform={`translate(0, ${floatY}) ${scaleCenter(420, 505, 0.92 + 0.1 * flipPop)}`}>
              <HeroToggle
                cx={420}
                cy={490}
                w={560}
                h={230}
                progress={switchProg}
                offColor={PALETTE.cyan}
                onColor={PALETTE.gold}
                offLabel="HIDDEN"
                onLabel="FLIP!"
              />
            </g>

            {/* Giant Punch Label */}
            <g transform={scaleCenter(420, 745, 0.92 + 0.1 * Math.max(hiddenPop, ramp(sceneTime, tSwitch, 0.25)))}>
              <text x={420} y={762} textAnchor="middle" fill={switchProg > 0.4 ? PALETTE.gold : PALETTE.text} fontSize={92} fontWeight={900}>
                1 SWITCH
              </text>
            </g>
          </g>
        ),
      };
    }

    // 1: Wait — one tap stops AI from learning your searches.
    case 1: {
      const tTap = at(line, "tap", 0.8);
      const tStops = at(line, "stops", 1.07);
      const tAI = at(line, "AI", 1.52);

      const tapPop = pop(fps, sceneTime, tTap);
      const stopPop = pop(fps, sceneTime, tStops);
      const aiPop = pop(fps, sceneTime, tAI);
      const waveR = 85 + ((sceneTime * 145) % 135);
      const isStopped = stopPop > 0.3;

      return {
        tag: "02 · ONE TAP STOP",
        accent: isStopped ? PALETTE.emerald : PALETTE.cyanBright,
        panelBg: isStopped ? PALETTE.panelEmerald : PALETTE.panelDark,
        footerLeft: "1 TAP",
        footerRight: isStopped ? "AI STOPPED" : "SHIELD READY",
        svg: (
          <g>
            {/* Expanding Tap Shockwave centered on Shield */}
            <circle cx={240} cy={415} r={waveR} fill="none" stroke={isStopped ? PALETTE.emerald : PALETTE.cyanBright} strokeWidth={5} opacity={Math.max(0.1, 0.75 - (waveR - 85) / 160)} />

            {/* Top Hero Stat */}
            <g transform={scaleCenter(420, 120, 0.94 + 0.08 * tapPop)}>
              <text x={420} y={145} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={106} fontWeight={900}>
                1 TAP
              </text>
            </g>

            {/* Giant Shield cleanly separated from AI Orb */}
            <g transform={`translate(0, ${floatY * 0.7})`}>
              {/* Blocked data pulse stopped at shield wall */}
              <line
                x1={446}
                y1={415}
                x2={382}
                y2={415}
                stroke={isStopped ? PALETTE.crimson : PALETTE.cyanBright}
                strokeWidth={8}
                strokeDasharray="10 10"
                strokeLinecap="round"
                opacity={0.75}
              />
              {isStopped ? (
                <line x1={380} y1={330} x2={380} y2={500} stroke={PALETTE.emerald} strokeWidth={8} strokeLinecap="round" opacity={0.9} />
              ) : null}
              <g transform={scaleCenter(595, 415, 0.92 + 0.08 * aiPop)}>
                <AiCoreOrb cx={595} cy={415} r={118} color={isStopped ? PALETTE.crimson : PALETTE.cyan} t={globalTime} crossed={isStopped} />
              </g>
              <g transform={scaleCenter(240, 415, 0.9 + 0.12 * Math.max(tapPop, stopPop))}>
                <ShieldHero cx={240} cy={415} scale={1.06} color={PALETTE.emerald} check={true} />
              </g>
            </g>

            {/* Bottom Impact Word */}
            <g transform={scaleCenter(420, 745, 0.92 + 0.1 * stopPop)}>
              <GlowFrame x={110} y={660} w={620} h={132} rx={36} stroke={isStopped ? PALETTE.emerald : PALETTE.cyanBright} fill="#07121e" />
              <text x={420} y={750} textAnchor="middle" fill={isStopped ? PALETTE.emerald : PALETTE.text} fontSize={72} fontWeight={900}>
                {isStopped ? "AI BLOCKED" : "STOP AI"}
              </text>
            </g>
          </g>
        ),
      };
    }

    // 2: Check your phone, because you're probably feeding it right now.
    case 2: {
      const tPhone = at(line, "phone", 0.71);
      const tFeeding = at(line, "feeding", 2.7);
      const tNow = at(line, "now", 3.81);

      const phonePop = pop(fps, sceneTime, tPhone);
      const feedPop = pop(fps, sceneTime, tFeeding);
      const nowPop = pop(fps, sceneTime, tNow);
      const beamPhase = (globalTime * 2.1) % 1;
      const scanY = 532 + Math.sin(globalTime * 4.5) * 140;

      return {
        tag: "03 · LIVE DATA FEED",
        accent: PALETTE.crimson,
        panelBg: PALETTE.panelCrimson,
        footerLeft: "PHONE ACTIVE",
        footerRight: feedPop > 0.2 ? "FEEDING AI" : "CHECK NOW",
        svg: (
          <g>
            {/* Top Hungry Crimson AI Core */}
            <g transform={scaleCenter(590, 200, 0.94 + 0.08 * feedPop)}>
              <AiCoreOrb cx={590} cy={200} r={118} color={PALETTE.crimson} t={globalTime * 1.4} />
            </g>

            {/* Pulsing Crimson Data Stream Laser + Packets shooting from Phone right edge -> AI */}
            <line
              x1={365}
              y1={390}
              x2={482}
              y2={290}
              stroke={PALETTE.crimson}
              strokeWidth={10}
              strokeDasharray="16 14"
              strokeDashoffset={-globalTime * 140}
              opacity={0.65}
            />
            {[0, 1, 2].map((idx) => {
              const p = (beamPhase + idx * 0.33) % 1;
              const px = interpolate(p, [0, 1], [365, 482]);
              const py = interpolate(p, [0, 1], [390, 290]);
              return <circle key={idx} cx={px} cy={py} r={16} fill={PALETTE.gold} stroke={PALETTE.crimson} strokeWidth={4} opacity={0.95 - p * 0.35} />;
            })}

            {/* Left Tilted Smartphone Hero */}
            <g transform={`rotate(-7, 230, 520) ${scaleCenter(230, 520, 0.94 + 0.08 * phonePop)}`}>
              <GlowFrame x={90} y={300} w={280} h={450} rx={44} stroke={PALETTE.crimson} fill="#140710" strokeWidth={7} />
              <rect x={185} y={322} width={90} height={12} rx={6} fill="#475569" />
              <rect x={118} y={356} width={224} height={352} rx={24} fill="#240a18" stroke={PALETTE.crimson} strokeWidth={3} />
              {/* Active Red Laser Scan Line (behind text so labels stay crisp) */}
              <line x1={124} y1={scanY} x2={336} y2={scanY} stroke={PALETTE.gold} strokeWidth={5} opacity={0.42} />
              <text x={230} y={480} textAnchor="middle" fill={PALETTE.text} fontSize={44} fontWeight={900}>
                SEARCH
              </text>
              <text x={230} y={555} textAnchor="middle" fill={PALETTE.crimson} fontSize={42} fontWeight={900}>
                LEAKING
              </text>
            </g>

            {/* Right Bold Impact Stat */}
            <g transform={scaleCenter(600, 610, 0.92 + 0.1 * nowPop)}>
              <text x={600} y={575} textAnchor="middle" fill={PALETTE.crimson} fontSize={84} fontWeight={900}>
                LIVE
              </text>
              <text x={600} y={665} textAnchor="middle" fill={PALETTE.gold} fontSize={68} fontWeight={900}>
                FEEDING
              </text>
            </g>
          </g>
        ),
      };
    }

    // 3: Be honest — you never open privacy settings, do you?
    case 3: {
      const tNever = at(line, "never", 1.26);
      const tPrivacy = at(line, "privacy", 2.13);

      const neverPop = pop(fps, sceneTime, tNever);
      const privPop = pop(fps, sceneTime, tPrivacy);
      const wobble = Math.sin(globalTime * 8) * (neverPop > 0.2 ? 2.5 : 1);
      const lockPulseR = 114 + 18 * privPop * (0.5 + 0.5 * Math.sin(globalTime * 6));

      return {
        tag: "04 · BURIED MENU",
        accent: PALETTE.crimson,
        panelBg: PALETTE.panelCrimson,
        footerLeft: "PRIVACY MENU",
        footerRight: privPop > 0.2 ? "NEVER OPENED" : "0 OPENS",
        svg: (
          <g>
            {/* Giant Zero Stat */}
            <g transform={scaleCenter(420, 140, 0.94 + 0.1 * neverPop)}>
              <text x={420} y={182} textAnchor="middle" fill={PALETTE.crimson} fontSize={134} fontWeight={900}>
                0 OPENS
              </text>
            </g>

            {/* Buried Privacy Settings Drawer Locked Shut */}
            <g transform={`translate(0, ${floatY * 0.6}) ${scaleCenter(420, 445, 0.95 + 0.05 * privPop)}`}>
              <GlowFrame x={100} y={236} w={640} h={410} rx={36} stroke={PALETTE.crimson} fill="#14070e" strokeWidth={6} />
              {/* Settings Menu Header Row */}
              <circle cx={175} cy={306} r={24} fill="none" stroke={PALETTE.muted} strokeWidth={8} strokeDasharray="10 7" />
              <circle cx={175} cy={306} r={8} fill={PALETTE.muted} />
              <text x={222} y={322} textAnchor="start" fill={PALETTE.subtext} fontSize={42} fontWeight={900}>
                PRIVACY SETTINGS
              </text>
              <line x1={136} y1={356} x2={704} y2={356} stroke={PALETTE.crimson} strokeWidth={3} opacity={0.35} />

              {/* Dimmed Buried Toggle Rows behind Padlock */}
              <rect x={140} y={394} width={560} height={74} rx={20} fill="#1f0a15" stroke={PALETTE.muted} strokeWidth={2} opacity={0.55} />
              <rect x={170} y={423} width={220} height={16} rx={8} fill={PALETTE.muted} opacity={0.45} />
              <rect x={580} y={413} width={88} height={36} rx={18} fill={PALETTE.crimson} opacity={0.35} />

              <rect x={140} y={494} width={560} height={74} rx={20} fill="#1f0a15" stroke={PALETTE.muted} strokeWidth={2} opacity={0.55} />
              <rect x={170} y={523} width={270} height={16} rx={8} fill={PALETTE.muted} opacity={0.45} />
              <rect x={580} y={513} width={88} height={36} rx={18} fill={PALETTE.crimson} opacity={0.35} />

              {/* Center Locking Padlock over Settings Rows */}
              <g transform={`rotate(${wobble}, 420, 495)`}>
                <circle cx={420} cy={495} r={lockPulseR} fill="none" stroke={PALETTE.gold} strokeWidth={4} opacity={0.38 * privPop} />
                <PadlockHero cx={420} cy={498} scale={1.06} color={PALETTE.crimson} locked={true} />
              </g>
            </g>

            {/* Bold Bottom Tag */}
            <g transform={scaleCenter(420, 750, 0.94 + 0.08 * privPop)}>
              <GlowFrame x={90} y={684} w={660} h={126} rx={34} stroke={privPop > 0.2 ? PALETTE.gold : PALETTE.crimson} fill="#180812" />
              <text x={420} y={768} textAnchor="middle" fill={privPop > 0.2 ? PALETTE.gold : PALETTE.text} fontSize={66} fontWeight={900}>
                {privPop > 0.2 ? "NEVER OPENED" : "PRIVACY LOCK"}
              </text>
            </g>
          </g>
        ),
      };
    }

    // 4: Most people leave default tracking running for years without thinking.
    case 4: {
      const tDefault = at(line, "default", 1.22);
      const tTracking = at(line, "tracking", 1.79);
      const tYears = at(line, "years", 3.25);

      const defPop = pop(fps, sceneTime, tDefault);
      const trkPop = pop(fps, sceneTime, tTracking);
      const yrsPop = pop(fps, sceneTime, tYears);
      const yrCount = Math.max(1, Math.round(interpolate(sceneTime, [0.1, tYears + 0.45], [1, 5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
      const streamOffset = (globalTime * 180) % 120;

      return {
        tag: "05 · DEFAULT TRACKING",
        accent: PALETTE.scarlet,
        panelBg: PALETTE.panelCrimson,
        footerLeft: "DEFAULT: ON",
        footerRight: `${yrCount}+ YEARS`,
        svg: (
          <g>
            {/* Moving Horizontal Red Data Bars in Background */}
            {[170, 290, 560, 680].map((by, idx) => (
              <g key={by} opacity={0.38}>
                <line
                  x1={40}
                  y1={by}
                  x2={800}
                  y2={by}
                  stroke={PALETTE.scarlet}
                  strokeWidth={10}
                  strokeDasharray="48 42"
                  strokeDashoffset={idx % 2 === 0 ? -streamOffset : streamOffset}
                  strokeLinecap="round"
                />
              </g>
            ))}

            {/* Top Default Badge */}
            <g transform={scaleCenter(420, 125, 0.94 + 0.08 * defPop)}>
              <GlowFrame x={100} y={56} w={640} h={132} rx={36} stroke={PALETTE.scarlet} fill="#200810" />
              <text x={420} y={145} textAnchor="middle" fill={PALETTE.scarlet} fontSize={68} fontWeight={900}>
                DEFAULT: ON
              </text>
            </g>

            {/* Giant Ticking Odometer Years Counter */}
            <g transform={scaleCenter(420, 425, 0.92 + 0.1 * yrsPop)}>
              <GlowFrame x={120} y={270} w={600} h={310} rx={50} stroke={PALETTE.crimson} fill="#14060d" strokeWidth={8} />
              <text x={420} y={445} textAnchor="middle" fill={PALETTE.text} fontSize={132} fontWeight={900}>
                {yrCount}+ YRS
              </text>
              <text x={420} y={530} textAnchor="middle" fill={PALETTE.gold} fontSize={42} fontWeight={900}>
                NON-STOP
              </text>
            </g>

            {/* Bottom Tracking Active Pill */}
            <g transform={scaleCenter(420, 735, 0.94 + 0.08 * trkPop)}>
              <text x={420} y={760} textAnchor="middle" fill={PALETTE.scarlet} fontSize={78} fontWeight={900}>
                RUNNING SILENT
              </text>
            </g>
          </g>
        ),
      };
    }

    // 5: Hold on — it gets way crazier when you opt out.
    case 5: {
      const tHold = at(line, "Hold", 0.05);
      const tCrazier = at(line, "crazier", 1.69);
      const tOpt = at(line, "opt", 3.08);

      const holdPop = pop(fps, sceneTime, tHold);
      const crazePop = pop(fps, sceneTime, tCrazier);
      const optPop = pop(fps, sceneTime, tOpt);
      const opted = optPop > 0.25;
      const pressY = opted ? 8 : 0;

      return {
        tag: "06 · PLOT TWIST",
        accent: opted ? PALETTE.crimson : PALETTE.gold,
        panelBg: opted ? PALETTE.panelCrimson : PALETTE.panelAmber,
        footerLeft: "HOLD ON",
        footerRight: opted ? "OPTED OUT!" : "GETS CRAZIER",
        svg: (
          <g>
            {/* Top Kinetic Alert Headline */}
            <g transform={scaleCenter(420, 120, 0.94 + 0.08 * holdPop)}>
              <polygon points="74,116 122,84 122,148" fill={PALETTE.gold} opacity={0.85} />
              <polygon points="766,116 718,84 718,148" fill={PALETTE.gold} opacity={0.85} />
              <text x={420} y={145} textAnchor="middle" fill={PALETTE.gold} fontSize={88} fontWeight={900}>
                HOLD ON!
              </text>
            </g>

            {/* Center Interactive OPT OUT Trigger Card */}
            <g transform={`translate(0, ${pressY}) ${scaleCenter(420, 388, 0.94 + 0.08 * optPop)}`}>
              {/* Shock Lightning Chevrons on Opt Out */}
              {opted ? (
                <g stroke={PALETTE.gold} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <polyline points="82,250 116,282 72,306" />
                  <polyline points="758,250 724,282 768,306" />
                  <polyline points="82,526 116,494 72,470" />
                  <polyline points="758,526 724,494 768,470" />
                </g>
              ) : null}
              <GlowFrame
                x={124}
                y={236}
                w={592}
                h={304}
                rx={42}
                stroke={opted ? PALETTE.crimson : PALETTE.gold}
                fill={opted ? "#270a14" : "#221605"}
                strokeWidth={8}
              />
              <text x={420} y={376} textAnchor="middle" fill={opted ? PALETTE.gold : PALETTE.text} fontSize={82} fontWeight={900}>
                {opted ? "OPTED OUT!" : "OPT OUT"}
              </text>
              <rect
                x={170}
                y={422}
                width={500}
                height={74}
                rx={37}
                fill={opted ? "rgba(244, 63, 94, 0.24)" : "rgba(253, 224, 71, 0.16)"}
                stroke={opted ? PALETTE.crimson : PALETTE.amber}
                strokeWidth={4}
              />
              <text x={420} y={473} textAnchor="middle" fill={opted ? PALETTE.crimson : PALETTE.amber} fontSize={38} fontWeight={900}>
                {opted ? "TRAP TRIGGERED!" : "FLIP TO OPT OUT"}
              </text>
            </g>

            {/* Bottom Open Impact Callout between Hazard Bars */}
            <g transform={scaleCenter(420, 715, 0.92 + 0.1 * crazePop)}>
              <line x1={120} y1={624} x2={720} y2={624} stroke={opted ? PALETTE.crimson : PALETTE.amber} strokeWidth={8} strokeDasharray="34 20" strokeLinecap="round" opacity={0.7} />
              <text x={420} y={744} textAnchor="middle" fill={crazePop > 0.2 ? PALETTE.gold : PALETTE.amber} fontSize={86} fontWeight={900}>
                {crazePop > 0.2 ? "GETS CRAZIER!" : "WAIT FOR IT..."}
              </text>
              <line x1={120} y1={798} x2={720} y2={798} stroke={opted ? PALETTE.crimson : PALETTE.amber} strokeWidth={8} strokeDasharray="34 20" strokeLinecap="round" opacity={0.7} />
            </g>
          </g>
        ),
      };
    }

    // 6: For months, blocking AI training felt like a total trap.
    case 6: {
      const tBlock = at(line, "blocking", 0.88);
      const tTrap = at(line, "trap", 4.08);

      const blockPop = pop(fps, sceneTime, tBlock);
      const trapPop = pop(fps, sceneTime, tTrap);
      const creep = ramp(sceneTime, tBlock, 2.8);
      const jawClose = interpolate(Math.max(creep * 0.85, trapPop), [0, 1], [58, 10], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const isTrapped = creep > 0.55 || trapPop > 0.2;

      return {
        tag: "07 · THE OLD TRAP",
        accent: PALETTE.crimson,
        panelBg: PALETTE.panelCrimson,
        footerLeft: "FOR MONTHS",
        footerRight: "TOTAL TRAP",
        svg: (
          <g>
            {/* Top Steel Jaw */}
            <g transform={`translate(0, ${-jawClose})`}>
              <GlowFrame x={90} y={76} w={660} h={112} rx={24} stroke={PALETTE.amber} fill="#26120a" strokeWidth={7} />
              {[150, 270, 390, 510, 630].map((tx) => (
                <polygon key={tx} points={`${tx},188 ${tx + 40},254 ${tx + 80},188`} fill={PALETTE.crimson} />
              ))}
            </g>

            {/* Trapped Center AI Block Pill */}
            <g transform={scaleCenter(420, 355, 0.94 + 0.06 * blockPop)}>
              <GlowFrame x={160} y={282} w={520} h={146} rx={34} stroke={PALETTE.crimson} fill="#14060d" strokeWidth={7} />
              <text x={420} y={380} textAnchor="middle" fill={PALETTE.text} fontSize={78} fontWeight={900}>
                BLOCK AI
              </text>
            </g>

            {/* Bottom Steel Jaw */}
            <g transform={`translate(0, ${jawClose})`}>
              {[150, 270, 390, 510, 630].map((tx) => (
                <polygon key={tx} points={`${tx},522 ${tx + 40},456 ${tx + 80},522`} fill={PALETTE.crimson} />
              ))}
              <GlowFrame x={90} y={522} w={660} h={112} rx={24} stroke={PALETTE.amber} fill="#26120a" strokeWidth={7} />
            </g>

            {/* Impact Word */}
            <g transform={scaleCenter(420, 775, 0.92 + 0.1 * trapPop)}>
              <text x={420} y={795} textAnchor="middle" fill={isTrapped ? PALETTE.crimson : PALETTE.amber} fontSize={isTrapped ? 88 : 76} fontWeight={900}>
                {isTrapped ? "TOTAL TRAP" : "FOR MONTHS..."}
              </text>
            </g>
          </g>
        ),
      };
    }

    // 7: Comment KEEP if you stayed in just to keep saving new searches.
    case 7: {
      const tKeep = at(line, "KEEP", 0.6);
      const tSaving = at(line, "saving", 2.9);

      const keepPop = pop(fps, sceneTime, tKeep);
      const savePop = pop(fps, sceneTime, tSaving);

      return {
        tag: "08 · COMMENT BELOW",
        accent: PALETTE.gold,
        panelBg: PALETTE.panelAmber,
        footerLeft: "COMMENT NOW",
        footerRight: "SAVE SEARCHES",
        svg: (
          <g>
            {/* Giant Glowing Comment Speech Bubble */}
            <g transform={`translate(0, ${floatY}) ${scaleCenter(420, 345, 0.92 + 0.12 * keepPop)}`}>
              <path
                d="M 110 110 H 730 A 56 56 0 0 1 786 166 V 470 A 56 56 0 0 1 730 526 H 330 L 210 626 V 526 H 110 A 56 56 0 0 1 54 470 V 166 A 56 56 0 0 1 110 110 Z"
                fill="rgba(253, 224, 71, 0.14)"
                stroke={PALETTE.gold}
                strokeWidth={10}
                strokeLinejoin="round"
              />
              <text x={420} y={240} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={46} fontWeight={900}>
                COMMENT
              </text>
              <text x={420} y={425} textAnchor="middle" fill={PALETTE.gold} fontSize={140} fontWeight={900}>
                KEEP
              </text>
            </g>

            {/* Bottom Bookmark Hero Strip */}
            <g transform={scaleCenter(420, 735, 0.94 + 0.12 * savePop)}>
              <GlowFrame x={90} y={670} w={660} h={132} rx={36} stroke={savePop > 0.2 ? PALETTE.emerald : PALETTE.cyanBright} fill="#081629" />
              <text x={420} y={758} textAnchor="middle" fill={savePop > 0.2 ? PALETTE.emerald : PALETTE.text} fontSize={68} fontWeight={900}>
                {savePop > 0.2 ? "KEEP SAVING ✓" : "SAVE SEARCHES"}
              </text>
            </g>
          </g>
        ),
      };
    }

    // 8: Here's the sneaky twist almost nobody realizes until right now.
    case 8: {
      const tTwist = at(line, "twist", 1.39);
      const tNobody = at(line, "nobody", 2.49);
      const tRight = at(line, "right", 4.38);

      const twistPop = pop(fps, sceneTime, tTwist);
      const nobPop = pop(fps, sceneTime, tNobody);
      const rightPop = pop(fps, sceneTime, tRight);
      const sweepAngle = Math.sin(globalTime * 2.5) * 20;
      const isRightNow = rightPop > 0.2;
      const isNobody = nobPop > 0.2;

      return {
        tag: "09 · SNEAKY TWIST",
        accent: isRightNow ? PALETTE.gold : PALETTE.violet,
        panelBg: PALETTE.panelDark,
        footerLeft: "ALMOST NOBODY",
        footerRight: isRightNow ? "RIGHT NOW!" : isNobody ? "NOBODY KNOWS" : "WAIT FOR IT",
        svg: (
          <g>
            {/* Sweeping Violet-Gold Spotlight Cone */}
            <g transform={`rotate(${sweepAngle}, 420, 40)`} opacity={0.2}>
              <polygon points="420,30 40,780 800,780" fill={isRightNow ? PALETTE.gold : PALETTE.violet} />
            </g>

            {/* Top Open Title */}
            <g transform={scaleCenter(420, 115, 0.94 + 0.1 * twistPop)}>
              <text x={420} y={142} textAnchor="middle" fill={isRightNow ? PALETTE.gold : PALETTE.violet} fontSize={82} fontWeight={900}>
                SNEAKY TWIST
              </text>
            </g>

            {/* Giant Reveal Eye Emblem */}
            <g transform={`translate(0, ${floatY * 0.7}) ${scaleCenter(420, 400, 0.94 + 0.08 * Math.max(twistPop, rightPop))}`}>
              <path
                d="M 72 400 Q 420 112 768 400 Q 420 688 72 400 Z"
                fill="#120c26"
                stroke={isRightNow ? PALETTE.gold : PALETTE.violet}
                strokeWidth={10}
                strokeLinejoin="round"
              />
              <circle cx={420} cy={400} r={108} fill="rgba(167, 139, 250, 0.14)" stroke={PALETTE.gold} strokeWidth={8} />
              <circle cx={420} cy={400} r={84} fill="none" stroke={PALETTE.violet} strokeWidth={4} strokeDasharray="16 12" transform={`rotate(${globalTime * 48}, 420, 400)`} />
              <circle cx={420} cy={400} r={52} fill={isRightNow ? PALETTE.gold : PALETTE.violet} />
              <text x={420} y={426} textAnchor="middle" fill="#0b091a" fontSize={74} fontWeight={900}>
                {isRightNow ? "!" : "?"}
              </text>
            </g>

            {/* Bottom Punch Badge */}
            <g transform={scaleCenter(420, 745, 0.92 + 0.1 * Math.max(nobPop, rightPop))}>
              <GlowFrame x={76} y={670} w={688} h={132} rx={36} stroke={isRightNow ? PALETTE.gold : PALETTE.violet} fill="#110c24" />
              <text x={420} y={756} textAnchor="middle" fill={isRightNow ? PALETTE.gold : PALETTE.text} fontSize={64} fontWeight={900}>
                {isRightNow ? "RIGHT NOW!" : isNobody ? "NOBODY KNOWS" : "HIDDEN TWIST"}
              </text>
            </g>
          </g>
        ),
      };
    }

    // 9: Google finally split AI training from your saved search history.
    case 9: {
      const tSplit = at(line, "split", 1.1);
      const tHistory = at(line, "history", 3.96);

      const splitPop = pop(fps, sceneTime, tSplit);
      const histPop = pop(fps, sceneTime, tHistory);
      const sep = interpolate(splitPop, [0, 1], [8, 60], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

      return {
        tag: "10 · THE BIG SPLIT",
        accent: PALETTE.emerald,
        panelBg: PALETTE.panelDark,
        footerLeft: "GOOGLE SPLIT",
        footerRight: "2 CONTROLS",
        svg: (
          <g>
            {/* Top Bold Announcement */}
            <g transform={scaleCenter(420, 108, 0.94 + 0.1 * splitPop)}>
              <text x={420} y={138} textAnchor="middle" fill={PALETTE.gold} fontSize={102} fontWeight={900}>
                SPLIT IN 2!
              </text>
            </g>

            {/* Left Half: AI Training (Crimson) sliding Left */}
            <g transform={`translate(${-sep * 0.45}, 0)`}>
              <GlowFrame x={64} y={240} w={346} h={420} rx={40} stroke={PALETTE.crimson} fill="#1d0913" strokeWidth={7} />
              <AiCoreOrb cx={237} cy={400} r={96} color={PALETTE.crimson} t={globalTime} crossed={true} />
              <text x={237} y={595} textAnchor="middle" fill={PALETTE.crimson} fontSize={52} fontWeight={900}>
                AI TRAIN
              </text>
            </g>

            {/* Right Half: Search History (Emerald) sliding Right */}
            <g transform={`translate(${sep * 0.45}, 0) ${scaleCenter(603, 450, 0.96 + 0.05 * histPop)}`}>
              <GlowFrame x={430} y={240} w={346} h={420} rx={40} stroke={PALETTE.emerald} fill="#071e15" strokeWidth={7} />
              <ShieldHero cx={603} cy={400} scale={0.78} color={PALETTE.emerald} check={true} />
              <text x={603} y={595} textAnchor="middle" fill={PALETTE.emerald} fontSize={52} fontWeight={900}>
                HISTORY
              </text>
            </g>

            {/* Center Laser Crack */}
            <path
              d="M 420 200 L 402 360 L 438 460 L 412 690"
              fill="none"
              stroke={PALETTE.gold}
              strokeWidth={12}
              strokeLinecap="round"
              opacity={0.4 + 0.6 * splitPop}
            />

            <text x={420} y={785} textAnchor="middle" fill={PALETTE.text} fontSize={58} fontWeight={900}>
              NO LONGER LINKED
            </text>
          </g>
        ),
      };
    }

    // 10: Before, both controls were bundled into one frustrating package.
    case 10: {
      const tBoth = at(line, "both", 0.54);
      const tBundled = at(line, "bundled", 1.97);
      const tFrust = at(line, "frustrating", 3.22);

      const bothPop = pop(fps, sceneTime, tBoth);
      const bundPop = pop(fps, sceneTime, tBundled);
      const frustPop = pop(fps, sceneTime, tFrust);
      const shakeX = Math.sin(globalTime * 24) * (frustPop > 0.15 ? 7 : 2);

      return {
        tag: "11 · OLD BUNDLE",
        accent: PALETTE.amber,
        panelBg: PALETTE.panelCrimson,
        footerLeft: "BEFORE",
        footerRight: "1 PACKAGE",
        svg: (
          <g>
            {/* Top Context */}
            <text x={420} y={110} textAnchor="middle" fill={PALETTE.amber} fontSize={68} fontWeight={900}>
              BEFORE:
            </text>

            {/* Tight Symmetric Chained Package */}
            <g transform={`translate(${shakeX}, 0) ${scaleCenter(420, 390, 0.94 + 0.08 * bundPop)}`}>
              <GlowFrame x={68} y={156} w={704} h={470} rx={42} stroke={PALETTE.crimson} fill="#190810" strokeWidth={9} />
              {/* Top & Mid Binding Straps */}
              <line x1={68} y1={198} x2={772} y2={198} stroke={PALETTE.amber} strokeWidth={12} opacity={0.75} />
              <line x1={68} y1={414} x2={772} y2={414} stroke={PALETTE.amber} strokeWidth={12} opacity={0.85} />
              <circle cx={104} cy={198} r={7} fill={PALETTE.gold} />
              <circle cx={736} cy={198} r={7} fill={PALETTE.gold} />
              <circle cx={104} cy={414} r={7} fill={PALETTE.gold} />
              <circle cx={736} cy={414} r={7} fill={PALETTE.gold} />

              {/* Left Bundled Pill: HISTORY */}
              <g transform={scaleCenter(237, 306, 0.94 + 0.06 * bothPop)}>
                <GlowFrame x={100} y={234} w={274} h={144} rx={28} stroke={PALETTE.cyanBright} fill="#091829" strokeWidth={5} />
                <text x={237} y={322} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={46} fontWeight={900}>
                  HISTORY
                </text>
              </g>

              <text x={420} y={326} textAnchor="middle" fill={PALETTE.gold} fontSize={64} fontWeight={900}>
                +
              </text>

              {/* Right Bundled Pill: AI TRAIN */}
              <g transform={scaleCenter(603, 306, 0.94 + 0.06 * bothPop)}>
                <GlowFrame x={466} y={234} w={274} h={144} rx={28} stroke={PALETTE.crimson} fill="#240914" strokeWidth={5} />
                <text x={603} y={322} textAnchor="middle" fill={PALETTE.crimson} fontSize={45} fontWeight={900}>
                  AI TRAIN
                </text>
              </g>

              {/* Center Padlock Clamping the Lower Chamber */}
              <PadlockHero cx={420} cy={532} scale={0.78} color={PALETTE.amber} locked={true} />
            </g>

            {/* Impact Word */}
            <g transform={scaleCenter(420, 745, 0.92 + 0.1 * frustPop)}>
              <text x={420} y={765} textAnchor="middle" fill={frustPop > 0.2 ? PALETTE.gold : PALETTE.crimson} fontSize={84} fontWeight={900}>
                {frustPop > 0.2 ? "FRUSTRATING!" : "1 BUNDLE"}
              </text>
            </g>
          </g>
        ),
      };
    }

    // 11: Now? Keep your history, and block future searches from AI training.
    case 11: {
      const tKeep = at(line, "Keep", 0.27);
      const tBlock = at(line, "block", 1.88);
      const tAI = at(line, "AI", 3.93);

      const keepPop = pop(fps, sceneTime, tKeep);
      const blockPop = pop(fps, sceneTime, tBlock);
      const aiPop = pop(fps, sceneTime, tAI);
      const isBlocked = blockPop > 0.2;

      return {
        tag: "12 · NOW SEPARATE",
        accent: PALETTE.emerald,
        panelBg: PALETTE.panelEmerald,
        footerLeft: "HISTORY KEPT",
        footerRight: isBlocked ? "AI BLOCKED" : "BLOCK FUTURE",
        svg: (
          <g>
            {/* Top Emerald Win Row */}
            <g transform={scaleCenter(420, 210, 0.94 + 0.08 * keepPop)}>
              <GlowFrame x={56} y={74} w={728} h={280} rx={42} stroke={PALETTE.emerald} fill="#072116" strokeWidth={7} />
              <ShieldHero cx={186} cy={214} scale={0.74} color={PALETTE.emerald} check={true} />
              <text x={516} y={196} textAnchor="middle" fill={PALETTE.emerald} fontSize={68} fontWeight={900}>
                KEEP
              </text>
              <text x={516} y={278} textAnchor="middle" fill={PALETTE.text} fontSize={68} fontWeight={900}>
                HISTORY
              </text>
            </g>

            {/* Glowing Green Divider */}
            <line x1={80} y1={422} x2={760} y2={422} stroke={PALETTE.emerald} strokeWidth={6} strokeDasharray="20 14" opacity={0.6} />

            {/* Bottom Crimson Blocked Row */}
            <g transform={scaleCenter(420, 625, 0.94 + 0.08 * Math.max(blockPop, aiPop))}>
              <GlowFrame x={56} y={484} w={728} h={280} rx={42} stroke={PALETTE.crimson} fill="#1f0812" strokeWidth={7} />
              <AiCoreOrb cx={186} cy={624} r={88} color={PALETTE.crimson} t={globalTime} crossed={isBlocked} />
              <text x={516} y={604} textAnchor="middle" fill={PALETTE.crimson} fontSize={68} fontWeight={900}>
                {isBlocked ? "BLOCKED!" : "BLOCK"}
              </text>
              <text x={516} y={688} textAnchor="middle" fill={PALETTE.text} fontSize={64} fontWeight={900}>
                AI TRAIN
              </text>
            </g>
          </g>
        ),
      };
    }

    // 12: Keep your personalization and saved searches — just flip one toggle.
    case 12: {
      const tKeep = at(line, "Keep", 0.05);
      const tSaved = at(line, "saved", 2.27);
      const tFlip = at(line, "flip", 3.94);
      const tToggle = at(line, "toggle", 4.55);

      const keepPop = pop(fps, sceneTime, tKeep);
      const savedPop = pop(fps, sceneTime, tSaved);
      const flipProg = ramp(sceneTime, tFlip, 0.34);
      const togPop = pop(fps, sceneTime, tToggle);
      const isSafe = flipProg > 0.4;

      return {
        tag: "13 · ONE TOGGLE",
        accent: PALETTE.emerald,
        panelBg: PALETTE.panelEmerald,
        footerLeft: "SAVED SEARCHES",
        footerRight: isSafe ? "PROTECTED ✓" : "FLIP TOGGLE",
        svg: (
          <g>
            {/* Unified Settings Checklist & Toggle Control Card */}
            <GlowFrame
              x={56}
              y={44}
              w={728}
              h={752}
              rx={44}
              stroke={isSafe ? PALETTE.emerald : PALETTE.cyanBright}
              fill="#071812"
              strokeWidth={6}
            />

            {/* Row 1: PERSONALIZATION (Kept Safe) */}
            <g transform={scaleCenter(420, 148, 0.95 + 0.05 * keepPop)}>
              <GlowFrame x={92} y={84} w={656} h={128} rx={28} stroke={PALETTE.emerald} fill="#0a291d" strokeWidth={5} />
              <circle cx={148} cy={148} r={30} fill="rgba(74, 222, 128, 0.2)" stroke={PALETTE.emerald} strokeWidth={5} />
              <path d="M 132 148 L 143 160 L 166 135" fill="none" stroke={PALETTE.emerald} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
              <text x={200} y={164} textAnchor="start" fill={PALETTE.text} fontSize={44} fontWeight={900}>
                PERSONALIZATION
              </text>
            </g>

            {/* Row 2: SAVED SEARCHES (Synced Check) */}
            <g transform={scaleCenter(420, 300, 0.95 + 0.05 * savedPop)}>
              <GlowFrame
                x={92}
                y={236}
                w={656}
                h={128}
                rx={28}
                stroke={savedPop > 0.2 ? PALETTE.emerald : PALETTE.cyanBright}
                fill={savedPop > 0.2 ? "#0a291d" : "#081c28"}
                strokeWidth={5}
              />
              <circle
                cx={148}
                cy={300}
                r={30}
                fill={savedPop > 0.2 ? "rgba(74, 222, 128, 0.2)" : "rgba(34, 211, 238, 0.14)"}
                stroke={savedPop > 0.2 ? PALETTE.emerald : PALETTE.cyanBright}
                strokeWidth={5}
              />
              {savedPop > 0.2 ? (
                <path d="M 132 300 L 143 312 L 166 287" fill="none" stroke={PALETTE.emerald} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <circle cx={148} cy={300} r={10} fill={PALETTE.cyanBright} />
              )}
              <text x={200} y={316} textAnchor="start" fill={savedPop > 0.2 ? PALETTE.text : PALETTE.subtext} fontSize={44} fontWeight={900}>
                SAVED SEARCHES
              </text>
            </g>

            <line x1={108} y1={402} x2={732} y2={402} stroke={PALETTE.emerald} strokeWidth={4} strokeDasharray="16 12" opacity={0.45} />

            {/* Lower Control Row: 1 TOGGLE */}
            <g transform={scaleCenter(420, 462, 0.95 + 0.06 * togPop)}>
              <text x={420} y={472} textAnchor="middle" fill={isSafe ? PALETTE.emerald : PALETTE.gold} fontSize={48} fontWeight={900}>
                {isSafe ? "AI TRAINING: OFF" : "JUST 1 TOGGLE"}
              </text>
            </g>

            <g transform={scaleCenter(420, 622, 0.94 + 0.06 * togPop)}>
              <HeroToggle
                cx={420}
                cy={622}
                w={520}
                h={194}
                progress={flipProg}
                offColor={PALETTE.amber}
                onColor={PALETTE.emerald}
                offLabel="FLIP"
                onLabel="SAFE!"
              />
            </g>

            {/* Emerald Victory Sparkles cleanly outside toggle */}
            {isSafe
              ? [
                  [118, 520],
                  [722, 520],
                  [118, 725],
                  [722, 725],
                ].map(([sx, sy], idx) => (
                  <circle
                    key={`${sx}-${sy}`}
                    cx={sx}
                    cy={sy}
                    r={13 * pulseSlow}
                    fill={idx % 2 === 0 ? PALETTE.emerald : PALETTE.gold}
                    opacity={0.85}
                  />
                ))
              : null}
          </g>
        ),
      };
    }

    // 13: And the wildest part? Even though...
    default: {
      const tWild = at(line, "wildest", 0.65);
      const tEven = at(line, "Even", 1.84);

      const wildPop = pop(fps, sceneTime, tWild);
      const evenPop = pop(fps, sceneTime, tEven);
      const loopRot = globalTime * 90;

      return {
        tag: "14 · WILDEST PART",
        accent: PALETTE.cyanBright,
        panelBg: PALETTE.panelDark,
        footerLeft: "WAIT FOR IT",
        footerRight: "EVEN THOUGH...",
        svg: (
          <g>
            {/* Spinning Loop Portal with Directional Arrows */}
            <g transform={`rotate(${loopRot}, 420, 356)`}>
              <path d="M 162 401 A 262 262 0 0 1 420 94" fill="none" stroke={PALETTE.cyanBright} strokeWidth={12} strokeLinecap="round" />
              <polygon points="438,94 406,76 406,112" fill={PALETTE.cyanBright} />
              <path d="M 678 311 A 262 262 0 0 1 420 618" fill="none" stroke={PALETTE.cyanBright} strokeWidth={12} strokeLinecap="round" />
              <polygon points="402,618 434,600 434,636" fill={PALETTE.cyanBright} />
              <circle cx={420} cy={356} r={224} fill="none" stroke={PALETTE.gold} strokeWidth={9} strokeDasharray="80 48" strokeLinecap="round" />
            </g>

            {/* Inner Hero Text */}
            <g transform={scaleCenter(420, 356, 0.92 + 0.1 * Math.max(wildPop, evenPop))}>
              <circle cx={420} cy={356} r={186} fill="#0a1224" stroke={PALETTE.emerald} strokeWidth={6} />
              <text x={420} y={338} textAnchor="middle" fill={PALETTE.gold} fontSize={68} fontWeight={900}>
                {evenPop > 0.25 ? "EVEN" : "WILDEST"}
              </text>
              <text x={420} y={416} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={52} fontWeight={900}>
                {evenPop > 0.25 ? "THOUGH..." : "PART?"}
              </text>
            </g>

            {/* Bottom Loop Cue */}
            <g transform={scaleCenter(420, 755, 0.95 + 0.05 * evenPop)}>
              <GlowFrame x={100} y={690} w={640} h={124} rx={34} stroke={PALETTE.cyanBright} fill="#09152b" />
              <text x={420} y={774} textAnchor="middle" fill={PALETTE.gold} fontSize={64} fontWeight={900}>
                KEEP WATCHING →
              </text>
            </g>
          </g>
        ),
      };
    }
  }
}

export const EpisodeE06: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, globalTime }) => {
        const enter = spring({
          frame: Math.max(0, Math.round((sceneTime - 0.05) * fps)),
          fps,
          config: { damping: 14, stiffness: 180 },
        });
        const visual = renderSceneVisual(lineIndex, line, sceneTime, globalTime, fps);

        return (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              transform: `scale(${0.96 + 0.04 * enter})`,
              opacity: 1,
            }}
          >
            {/* Top Scene Header Pill (>= 32px) */}
            <div
              style={{
                flexShrink: 0,
                padding: "12px 30px",
                borderRadius: 18,
                border: `3px solid ${visual.accent}`,
                backgroundColor: visual.panelBg,
                fontSize: 32,
                fontWeight: 900,
                letterSpacing: "0.04em",
                color: visual.accent,
              }}
            >
              {visual.tag}
            </div>

            {/* Central Safe Art Stage (strictly above y=1380) */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                viewBox="0 0 840 860"
                preserveAspectRatio="xMidYMid meet"
                style={{ width: "100%", height: "100%", display: "block", fontFamily: SVG_FONT }}
              >
                {visual.svg}
              </svg>
            </div>

            {/* Bottom Safe Status Strip inside stage (>= 32px) */}
            <div
              style={{
                flexShrink: 0,
                boxSizing: "border-box",
                width: "100%",
                padding: "12px 24px",
                borderRadius: 16,
                backgroundColor: visual.panelBg,
                border: `2px solid ${visual.accent}66`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                fontSize: 32,
                fontWeight: 900,
                color: PALETTE.subtext,
              }}
            >
              <span style={{ whiteSpace: "nowrap" }}>{visual.footerLeft}</span>
              <span style={{ color: visual.accent, whiteSpace: "nowrap" }}>{visual.footerRight}</span>
            </div>
          </div>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e06",
  component: EpisodeE06,
  flags: {},
};

export default def;
