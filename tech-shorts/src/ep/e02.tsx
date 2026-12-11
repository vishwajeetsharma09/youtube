import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const PALETTE = {
  cyan: "#38bdf8",
  cyanBright: "#22d3ee",
  violet: "#a78bfa",
  emerald: "#4ade80",
  amber: "#fbbf24",
  gold: "#fde047",
  rose: "#f43f5e",
  slateDark: "#0f172a",
  slateMid: "#1e293b",
  slateLight: "#94a3b8",
  text: "#f8fafc",
  subtext: "#cbd5e1",
  skin: "#f3b38c",
  skinShade: "#d98b64",
  nail: "#fde6d8",
  wool: "#ea580c",
  woolDark: "#9a3412",
  woolCuff: "#fed7aa",
  hotdog: "#dc6843",
  hotdogShade: "#b44a2a",
};

function ramp(t: number, start: number, dur = 0.35): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

function PhoneMock({
  x,
  y,
  w,
  h,
  accent,
  unlocked = false,
  scrollOffset = 0,
  statusText,
  statusColor = PALETTE.slateLight,
  spot,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  unlocked?: boolean;
  scrollOffset?: number;
  statusText?: string;
  statusColor?: string;
  spot?: { cx: number; cy: number; color: string; pulse?: number };
}) {
  const pad = 18;
  const sx = x + pad;
  const sy = y + 48;
  const sw = w - pad * 2;
  const sh = h - 76;

  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={36} fill="#0b1222" stroke={accent} strokeWidth={5} />
      <rect x={x + w / 2 - 44} y={y + 16} width={88} height={10} rx={5} fill="#334155" />
      <rect x={sx} y={sy} width={sw} height={sh} rx={20} fill="#131c31" stroke="#334155" strokeWidth={2} />

      {unlocked ? (
        <g>
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => {
              const bx = sx + 24 + col * 86;
              const by = sy + 40 + row * 82 - (scrollOffset % 90);
              const tileColors = [PALETTE.cyan, PALETTE.emerald, PALETTE.violet, PALETTE.amber];
              const fill = tileColors[(row * 3 + col) % tileColors.length];
              if (by < sy + 16 || by + 56 > sy + sh - 76) return null;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={bx}
                  y={by}
                  width={68}
                  height={56}
                  rx={14}
                  fill={fill}
                  opacity={0.88}
                />
              );
            })
          )}
        </g>
      ) : (
        <g>
          <text
            x={x + w / 2}
            y={sy + 95}
            textAnchor="middle"
            fill="#e2e8f0"
            fontSize={52}
            fontWeight={900}
          >
            12:00
          </text>
          <rect x={sx + 34} y={sy + 130} width={sw - 68} height={12} rx={6} fill="#334155" />
          <rect x={sx + 54} y={sy + 156} width={sw - 108} height={12} rx={6} fill="#1e293b" />
        </g>
      )}

      {spot ? (
        <g>
          <circle
            cx={spot.cx}
            cy={spot.cy}
            r={28 + (spot.pulse ?? 0) * 26}
            fill="none"
            stroke={spot.color}
            strokeWidth={4}
            opacity={0.85 - (spot.pulse ?? 0) * 0.55}
          />
          <circle cx={spot.cx} cy={spot.cy} r={13} fill={spot.color} opacity={0.92} />
        </g>
      ) : null}

      {statusText ? (
        <g>
          <rect
            x={sx + 14}
            y={sy + sh - 66}
            width={sw - 28}
            height={48}
            rx={12}
            fill="rgba(2, 6, 23, 0.92)"
            stroke={statusColor}
            strokeWidth={2.5}
          />
          <text
            x={x + w / 2}
            y={sy + sh - 34}
            textAnchor="middle"
            fill={statusColor}
            fontSize={21}
            fontWeight={900}
          >
            {statusText}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function WoolGloveFinger({
  tipX,
  tipY,
  angleDeg = 0,
  scale = 1,
}: {
  tipX: number;
  tipY: number;
  angleDeg?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${tipX}, ${tipY}) rotate(${angleDeg}) scale(${scale})`}>
      <rect x={0} y={-40} width={200} height={80} rx={40} fill={PALETTE.wool} stroke={PALETTE.woolDark} strokeWidth={5} />
      {[40, 80, 120, 160].map((kx) => (
        <path
          key={kx}
          d={`M ${kx} -22 L ${kx + 16} 0 L ${kx} 22`}
          fill="none"
          stroke={PALETTE.woolCuff}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.75}
        />
      ))}
      <rect
        x={-5}
        y={-46}
        width={212}
        height={92}
        rx={46}
        fill="none"
        stroke={PALETTE.woolCuff}
        strokeWidth={2.5}
        strokeDasharray="7 9"
        opacity={0.8}
      />
      <rect x={170} y={-46} width={50} height={92} rx={12} fill={PALETTE.woolCuff} stroke={PALETTE.woolDark} strokeWidth={4} />
    </g>
  );
}

function BareFinger({
  tipX,
  tipY,
  angleDeg = 0,
  scale = 1,
  showIons = false,
}: {
  tipX: number;
  tipY: number;
  angleDeg?: number;
  scale?: number;
  showIons?: boolean;
}) {
  return (
    <g transform={`translate(${tipX}, ${tipY}) rotate(${angleDeg}) scale(${scale})`}>
      <rect x={0} y={-32} width={220} height={64} rx={32} fill={PALETTE.skin} stroke={PALETTE.skinShade} strokeWidth={4} />
      <rect x={14} y={-20} width={40} height={40} rx={15} fill={PALETTE.nail} opacity={0.92} />
      <path d="M 100 -18 Q 106 0 100 18" fill="none" stroke={PALETTE.skinShade} strokeWidth={3.5} strokeLinecap="round" />
      <path d="M 152 -18 Q 158 0 152 18" fill="none" stroke={PALETTE.skinShade} strokeWidth={3.5} strokeLinecap="round" />
      {showIons ? (
        <g>
          {[38, 84, 132, 178].map((ix, i) => (
            <circle
              key={ix}
              cx={ix}
              cy={i % 2 === 0 ? -9 : 11}
              r={7.5}
              fill={PALETTE.cyanBright}
              stroke="#082f49"
              strokeWidth={2}
            />
          ))}
        </g>
      ) : null}
    </g>
  );
}

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number): {
  tag: string;
  tagColor: string;
  footerLeft: string;
  footerRight: string;
  svg: React.ReactNode;
} {
  switch (lineIndex) {
    // 0: You touch your phone over [twenty-six hundred|2,600] times a day—so why does a winter glove completely break it?
    case 0: {
      const t2600 = at(line, "2600", 1.51);
      const tGlove = at(line, "glove", 4.6);
      const tBreak = at(line, "break", 5.67);
      const count = Math.round(interpolate(sceneTime, [0.05, t2600 + 0.35], [180, 2600], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }));
      const gloveSlide = ramp(sceneTime, tGlove, 0.45);
      const broken = ramp(sceneTime, tBreak, 0.3);
      const tapPulse = (sceneTime * 1.4) % 1;

      return {
        tag: "01 · THE WINTER PUZZLE",
        tagColor: PALETTE.cyan,
        footerLeft: "BARE SKIN: 2,600+ TAPS/DAY",
        footerRight: broken > 0.4 ? "WINTER GLOVE: BLOCKED" : "WINTER GLOVE: ???",
        svg: (
          <g>
            <PhoneMock
              x={80}
              y={100}
              w={330}
              h={590}
              accent={broken > 0.5 ? PALETTE.rose : PALETTE.cyan}
              unlocked={broken < 0.5}
              statusText={broken > 0.5 ? "✕ NO RESPONSE" : "TOUCH ACTIVE"}
              statusColor={broken > 0.5 ? PALETTE.rose : PALETTE.emerald}
              spot={{
                cx: 280,
                cy: 425,
                color: broken > 0.5 ? PALETTE.rose : PALETTE.cyanBright,
                pulse: tapPulse,
              }}
            />
            {/* Daily counter card */}
            <rect
              x={455}
              y={100}
              width={335}
              height={205}
              rx={28}
              fill={PALETTE.slateDark}
              stroke={PALETTE.cyan}
              strokeWidth={4}
            />
            <text x={622} y={148} textAnchor="middle" fill={PALETTE.slateLight} fontSize={23} fontWeight={800}>
              DAILY TOUCHES
            </text>
            <text x={622} y={234} textAnchor="middle" fill={PALETTE.gold} fontSize={76} fontWeight={900}>
              {count.toLocaleString("en-US")}
            </text>
            <text x={622} y={278} textAnchor="middle" fill={PALETTE.cyan} fontSize={22} fontWeight={800}>
              TIMES PER DAY
            </text>

            {/* Horizontal label above glove zone */}
            <rect x={505} y={335} width={235} height={42} rx={12} fill="rgba(234,88,12,0.18)" stroke={PALETTE.woolCuff} strokeWidth={2.5} />
            <text x={622} y={364} textAnchor="middle" fill={PALETTE.woolCuff} fontSize={22} fontWeight={900}>
              WINTER GLOVE
            </text>

            {/* Winter glove moving toward phone */}
            <WoolGloveFinger tipX={515 - gloveSlide * 115} tipY={450} angleDeg={6} scale={0.95} />

            {/* Mystery / Break badge */}
            <rect
              x={455}
              y={585}
              width={335}
              height={100}
              rx={22}
              fill={broken > 0.4 ? "rgba(244,63,94,0.18)" : "rgba(56,189,248,0.12)"}
              stroke={broken > 0.4 ? PALETTE.rose : PALETTE.amber}
              strokeWidth={3.5}
            />
            <text
              x={622}
              y={645}
              textAnchor="middle"
              fill={broken > 0.4 ? PALETTE.rose : PALETTE.amber}
              fontSize={27}
              fontWeight={900}
            >
              {broken > 0.4 ? "GLOVE BREAKS IT!" : "WHY DOES IT FAIL?"}
            </text>
          </g>
        ),
      };
    }

    // 1: Tap, tap, tap. You poke the glass with your wool glove, and nothing happens.
    case 1: {
      const tPoke = at(line, "poke", 0.99);
      const tNothing = at(line, "nothing", 3.62);
      const tapBounce = Math.abs(Math.sin(Math.min(sceneTime, 2.8) * Math.PI * 2.2));
      const pokeNudge = sceneTime >= tPoke ? tapBounce * 18 : tapBounce * 10;
      const failReveal = ramp(sceneTime, tNothing, 0.3);

      return {
        tag: "02 · WOOL GLOVE TEST",
        tagColor: PALETTE.rose,
        footerLeft: "THICK WOOL BARRIER",
        footerRight: "TOUCH EVENTS: 0",
        svg: (
          <g>
            <PhoneMock
              x={85}
              y={100}
              w={340}
              h={600}
              accent={failReveal > 0.4 ? PALETTE.rose : PALETTE.slateLight}
              unlocked={false}
              statusText={failReveal > 0.4 ? "0 TAPS DETECTED" : "IDLE · 0 TAPS"}
              statusColor={failReveal > 0.4 ? PALETTE.rose : PALETTE.slateLight}
              spot={{ cx: 345, cy: 425, color: "#64748b", pulse: 0 }}
            />

            {/* Status counter top right */}
            <rect
              x={460}
              y={100}
              width={330}
              height={165}
              rx={26}
              fill={failReveal > 0.4 ? "rgba(244,63,94,0.16)" : PALETTE.slateDark}
              stroke={failReveal > 0.4 ? PALETTE.rose : "#475569"}
              strokeWidth={4}
            />
            <text x={625} y={148} textAnchor="middle" fill={PALETTE.slateLight} fontSize={23} fontWeight={800}>
              SCREEN RESPONSE
            </text>
            <text
              x={625}
              y={222}
              textAnchor="middle"
              fill={failReveal > 0.4 ? PALETTE.rose : PALETTE.subtext}
              fontSize={42}
              fontWeight={900}
            >
              {failReveal > 0.4 ? "NOTHING!" : "TAP... TAP..."}
            </text>

            {/* Horizontal wool label well above glove */}
            <rect x={510} y={300} width={230} height={42} rx={12} fill="rgba(234,88,12,0.18)" stroke={PALETTE.woolCuff} strokeWidth={2.5} />
            <text x={625} y={329} textAnchor="middle" fill={PALETTE.woolCuff} fontSize={22} fontWeight={900}>
              WOOL GLOVE
            </text>

            {/* Glove poking glass */}
            <WoolGloveFinger tipX={415 - pokeNudge} tipY={425} angleDeg={4} scale={0.94} />

            {/* Dead ripple bars well below glove */}
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <rect
                  x={465 + i * 112}
                  y={555}
                  width={96}
                  height={50}
                  rx={14}
                  fill="#1e293b"
                  stroke="#475569"
                  strokeWidth={3}
                />
                <text
                  x={513 + i * 112}
                  y={588}
                  textAnchor="middle"
                  fill={PALETTE.slateLight}
                  fontSize={21}
                  fontWeight={800}
                >
                  {`TAP ${i + 1}`}
                </text>
              </g>
            ))}

            <rect
              x={465}
              y={630}
              width={320}
              height={60}
              rx={16}
              fill={failReveal > 0.4 ? "rgba(244,63,94,0.16)" : PALETTE.slateDark}
              stroke={failReveal > 0.4 ? PALETTE.rose : "#475569"}
              strokeWidth={3}
            />
            <text
              x={625}
              y={668}
              textAnchor="middle"
              fill={failReveal > 0.4 ? PALETTE.rose : PALETTE.subtext}
              fontSize={23}
              fontWeight={900}
            >
              {failReveal > 0.4 ? "✕ GLASS IGNORES WOOL" : "PHYSICAL POKE ONLY"}
            </text>
          </g>
        ),
      };
    }

    // 2: Pull the glove off, touch the exact same spot with bare skin—zing, it opens.
    case 2: {
      const tTouch = at(line, "touch", 1.35);
      const tZing = at(line, "zing", 3.95);
      const pullOut = ramp(sceneTime, 0.05, 0.9);
      const fingerIn = ramp(sceneTime, tTouch, 0.65);
      const zing = ramp(sceneTime, tZing, 0.35);

      return {
        tag: "03 · BARE SKIN TEST",
        tagColor: PALETTE.emerald,
        footerLeft: "EXACT SAME GLASS SPOT",
        footerRight: zing > 0.4 ? "ZING · UNLOCKED!" : "GLOVE REMOVED",
        svg: (
          <g>
            <PhoneMock
              x={85}
              y={100}
              w={340}
              h={600}
              accent={zing > 0.4 ? PALETTE.emerald : PALETTE.cyan}
              unlocked={zing > 0.4}
              statusText={zing > 0.4 ? "✓ UNLOCKED!" : "SPOT READY"}
              statusColor={zing > 0.4 ? PALETTE.emerald : PALETTE.cyan}
              spot={{
                cx: 345,
                cy: 425,
                color: zing > 0.4 ? PALETTE.emerald : PALETTE.cyanBright,
                pulse: zing > 0.4 ? (sceneTime * 2) % 1 : 0.1,
              }}
            />

            {/* Target label on phone */}
            <rect x={150} y={472} width={210} height={40} rx={10} fill="rgba(15,23,42,0.92)" stroke={PALETTE.cyan} strokeWidth={2} />
            <text x={255} y={499} textAnchor="middle" fill={PALETTE.cyan} fontSize={19} fontWeight={800}>
              EXACT SAME SPOT
            </text>

            {/* Glove pulling away safely inside right margin */}
            <g opacity={Math.max(0.25, 1 - pullOut * 0.65)} transform={`translate(${pullOut * 55}, ${-pullOut * 30})`}>
              <WoolGloveFinger tipX={500} tipY={175} angleDeg={-6} scale={0.78} />
            </g>
            <text x={630} y={260} textAnchor="middle" fill={PALETTE.amber} fontSize={24} fontWeight={900}>
              GLOVE OFF ↑
            </text>

            {/* Horizontal Bare Skin label outside phone */}
            <rect x={515} y={325} width={225} height={42} rx={12} fill="rgba(74,222,128,0.16)" stroke={PALETTE.emerald} strokeWidth={2.5} />
            <text x={627} y={354} textAnchor="middle" fill={PALETTE.emerald} fontSize={22} fontWeight={900}>
              BARE SKIN
            </text>

            {/* Bare finger touching target */}
            <BareFinger
              tipX={interpolate(fingerIn, [0, 1], [520, 385])}
              tipY={425}
              angleDeg={4}
              scale={0.98}
              showIons={zing > 0.2}
            />

            {/* Zing burst badge */}
            <rect
              x={465}
              y={575}
              width={325}
              height={110}
              rx={24}
              fill={zing > 0.4 ? "rgba(74,222,128,0.18)" : PALETTE.slateDark}
              stroke={zing > 0.4 ? PALETTE.emerald : PALETTE.cyan}
              strokeWidth={4}
            />
            <text
              x={627}
              y={640}
              textAnchor="middle"
              fill={zing > 0.4 ? PALETTE.emerald : PALETTE.subtext}
              fontSize={31}
              fontWeight={900}
            >
              {zing > 0.4 ? "⚡ ZING! IT OPENS" : "SKIN TOUCHES GLASS"}
            </text>
          </g>
        ),
      };
    }

    // 3: Peel back that top layer of glass, and you find two invisible sheets of clear metal.
    case 3: {
      const tGlass = at(line, "glass", 1.78);
      const tTwo = at(line, "two", 3.0);
      const tMetal = at(line, "metal", 5.02);
      const peel = ramp(sceneTime, 0.08, Math.max(0.8, tGlass - 0.1));
      const sheetsGlow = ramp(sceneTime, tTwo, 0.5);
      const metalBadge = ramp(sceneTime, tMetal, 0.35);
      const glassLift = peel * 54;

      const isoSlab = (cy: number, fill: string, stroke: string, opacity = 0.9) => (
        <g>
          <polygon
            points={`100,${cy} 430,${cy - 48} 540,${cy + 34} 210,${cy + 82}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={4}
            opacity={opacity}
          />
          <polygon
            points={`100,${cy} 210,${cy + 82} 210,${cy + 98} 100,${cy + 16}`}
            fill={stroke}
            opacity={0.45}
          />
          <polygon
            points={`210,${cy + 82} 540,${cy + 34} 540,${cy + 50} 210,${cy + 98}`}
            fill={stroke}
            opacity={0.3}
          />
        </g>
      );

      return {
        tag: "04 · INSIDE THE SCREEN",
        tagColor: PALETTE.cyan,
        footerLeft: "CLEAR METAL = INDIUM TIN OXIDE",
        footerRight: "4 STACKED LAYERS",
        svg: (
          <g>
            {/* Layer 4: Base Display */}
            {isoSlab(590, "#1e293b", "#64748b", 0.95)}
            <line x1={540} y1={624} x2={600} y2={624} stroke="#64748b" strokeWidth={3} />
            <text x={612} y={620} fill={PALETTE.slateLight} fontSize={24} fontWeight={800}>
              OLED DISPLAY
            </text>
            <text x={612} y={650} fill="#64748b" fontSize={20} fontWeight={700}>
              Bottom pixels
            </text>

            {/* Layer 3: Clear Metal Sheet 2 */}
            {isoSlab(452, "rgba(167,139,250,0.28)", sheetsGlow > 0.3 ? PALETTE.violet : "#6366f1", 0.95)}
            <line x1={540} y1={486} x2={600} y2={486} stroke={PALETTE.violet} strokeWidth={3} />
            <text x={612} y={480} fill={PALETTE.violet} fontSize={24} fontWeight={900}>
              CLEAR METAL #2
            </text>
            <text x={612} y={510} fill={PALETTE.subtext} fontSize={20} fontWeight={700}>
              Invisible sheet
            </text>

            {/* Layer 2: Clear Metal Sheet 1 */}
            {isoSlab(314, "rgba(56,189,248,0.28)", sheetsGlow > 0.3 ? PALETTE.cyanBright : PALETTE.cyan, 0.95)}
            <line x1={540} y1={348} x2={600} y2={348} stroke={PALETTE.cyanBright} strokeWidth={3} />
            <text x={612} y={342} fill={PALETTE.cyanBright} fontSize={24} fontWeight={900}>
              CLEAR METAL #1
            </text>
            <text x={612} y={372} fill={PALETTE.subtext} fontSize={20} fontWeight={700}>
              Invisible sheet
            </text>

            {/* Layer 1: Top Glass */}
            <g transform={`translate(0, ${-glassLift})`}>
              {isoSlab(170, "rgba(226,232,240,0.16)", "#e2e8f0", 0.92)}
              <line x1={540} y1={203} x2={600} y2={203} stroke="#e2e8f0" strokeWidth={3} />
              <text x={612} y={196} fill={PALETTE.text} fontSize={24} fontWeight={900}>
                TOP GLASS
              </text>
              <text x={612} y={226} fill={PALETTE.amber} fontSize={20} fontWeight={800}>
                Peeling open ↑
              </text>
            </g>

            {/* Highlight callout badge centered */}
            <rect
              x={70}
              y={700}
              width={700}
              height={66}
              rx={18}
              fill={metalBadge > 0.3 ? "rgba(56,189,248,0.18)" : PALETTE.slateDark}
              stroke={PALETTE.cyan}
              strokeWidth={3}
            />
            <text x={420} y={742} textAnchor="middle" fill={PALETTE.gold} fontSize={26} fontWeight={900}>
              2 TRANSPARENT CONDUCTIVE METAL SHEETS
            </text>
          </g>
        ),
      };
    }

    // 4: One sheet runs vertical wires, the other runs horizontal wires, forming a microscopic electrical grid.
    case 4: {
      const tVert = at(line, "vertical", 1.04);
      const tHoriz = at(line, "horizontal", 3.2);
      const tMicro = at(line, "microscopic", 5.28);
      const vertOn = ramp(sceneTime, tVert, 0.5);
      const horizOn = ramp(sceneTime, tHoriz, 0.5);
      const gridOn = ramp(sceneTime, tMicro, 0.5);

      const cols = [90, 152, 214, 276, 338, 400];
      const rows = [135, 197, 259, 321, 383, 445];

      return {
        tag: "05 · CAPACITIVE SENSOR GRID",
        tagColor: PALETTE.cyan,
        footerLeft: "X-ROWS + Y-COLUMNS",
        footerRight: "MICROSCOPIC MATRIX",
        svg: (
          <g>
            {/* Main Sensor Matrix Box */}
            <rect x={45} y={85} width={415} height={415} rx={28} fill={PALETTE.slateDark} stroke="#475569" strokeWidth={4} />

            {/* Vertical wires */}
            {cols.map((cx, i) => (
              <line
                key={`v-${i}`}
                x1={cx}
                y1={110}
                x2={cx}
                y2={472}
                stroke={PALETTE.cyanBright}
                strokeWidth={vertOn > 0.2 ? 6 : 3}
                opacity={0.35 + vertOn * 0.65}
              />
            ))}

            {/* Horizontal wires */}
            {rows.map((ry, i) => (
              <line
                key={`h-${i}`}
                x1={68}
                y1={ry}
                x2={432}
                y2={ry}
                stroke={PALETTE.violet}
                strokeWidth={horizOn > 0.2 ? 6 : 3}
                opacity={0.3 + horizOn * 0.7}
              />
            ))}

            {/* Intersection nodes */}
            {cols.map((cx, ci) =>
              rows.map((ry, ri) => (
                <circle
                  key={`n-${ci}-${ri}`}
                  cx={cx}
                  cy={ry}
                  r={4 + gridOn * 5}
                  fill={gridOn > 0.3 ? PALETTE.gold : PALETTE.slateLight}
                  opacity={0.35 + gridOn * 0.65}
                />
              ))
            )}

            {/* Right Legend Cards (wider 310px for clean text fit) */}
            <rect
              x={485}
              y={85}
              width={310}
              height={125}
              rx={22}
              fill={vertOn > 0.3 ? "rgba(34,211,238,0.16)" : PALETTE.slateDark}
              stroke={PALETTE.cyanBright}
              strokeWidth={vertOn > 0.3 ? 4 : 2.5}
            />
            <text x={640} y={136} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={23} fontWeight={900}>
              SHEET 1 · VERTICAL
            </text>
            <text x={640} y={178} textAnchor="middle" fill={PALETTE.subtext} fontSize={21} fontWeight={700}>
              Column wires (Y)
            </text>

            <rect
              x={485}
              y={230}
              width={310}
              height={125}
              rx={22}
              fill={horizOn > 0.3 ? "rgba(167,139,250,0.18)" : PALETTE.slateDark}
              stroke={PALETTE.violet}
              strokeWidth={horizOn > 0.3 ? 4 : 2.5}
            />
            <text x={640} y={281} textAnchor="middle" fill={PALETTE.violet} fontSize={23} fontWeight={900}>
              SHEET 2 · HORIZONTAL
            </text>
            <text x={640} y={323} textAnchor="middle" fill={PALETTE.subtext} fontSize={21} fontWeight={700}>
              Row wires (X)
            </text>

            <rect
              x={485}
              y={375}
              width={310}
              height={125}
              rx={22}
              fill={gridOn > 0.3 ? "rgba(253,224,71,0.14)" : PALETTE.slateDark}
              stroke={gridOn > 0.3 ? PALETTE.gold : "#475569"}
              strokeWidth={gridOn > 0.3 ? 4 : 2.5}
            />
            <text x={640} y={426} textAnchor="middle" fill={PALETTE.gold} fontSize={23} fontWeight={900}>
              MICROSCOPIC GRID
            </text>
            <text x={640} y={468} textAnchor="middle" fill={PALETTE.subtext} fontSize={21} fontWeight={700}>
              1,000s of crossings
            </text>

            {/* Bottom Summary Bar */}
            <rect x={45} y={545} width={750} height={160} rx={24} fill={PALETTE.slateDark} stroke={PALETTE.cyan} strokeWidth={3} />
            <text x={420} y={612} textAnchor="middle" fill={PALETTE.text} fontSize={30} fontWeight={900}>
              EVERY CROSSING = A TINY CAPACITOR NODE
            </text>
            <text x={420} y={662} textAnchor="middle" fill={PALETTE.cyan} fontSize={24} fontWeight={700}>
              Vertical + Horizontal wires never physically touch
            </text>
          </g>
        ),
      };
    }

    // 5: Your phone pumps a tiny voltage through those wires, projecting an invisible electric field above the glass.
    case 5: {
      const tPumps = at(line, "pumps", 0.72);
      const tVoltage = at(line, "voltage", 1.59);
      const tField = at(line, "field", 5.79);
      const pump = ramp(sceneTime, tPumps, 0.55);
      const volt = ramp(sceneTime, tVoltage, 0.55);
      const field = ramp(sceneTime, tField, 0.55);
      const waveShift = (sceneTime * 60) % 40;

      return {
        tag: "06 · ELECTRIC FIELD PROJECTION",
        tagColor: PALETTE.cyan,
        footerLeft: "TINY VOLTAGE PUMPED",
        footerRight: "FIELD PROJECTS ABOVE GLASS",
        svg: (
          <g>
            {/* Top label in air zone */}
            <rect
              x={155}
              y={65}
              width={530}
              height={68}
              rx={20}
              fill={field > 0.3 ? "rgba(34,211,238,0.18)" : PALETTE.slateDark}
              stroke={PALETTE.cyanBright}
              strokeWidth={3.5}
            />
            <text x={420} y={109} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={27} fontWeight={900}>
              INVISIBLE ELECTRIC FIELD (AIR)
            </text>

            {/* Arching electric field lines ABOVE glass */}
            {[0, 1, 2, 3].map((arcIdx) => {
              const peakY = 165 + arcIdx * 54;
              const spread = 195 - arcIdx * 28;
              return (
                <path
                  key={arcIdx}
                  d={`M ${420 - spread} 428 Q 420 ${peakY} ${420 + spread} 428`}
                  fill="none"
                  stroke={arcIdx % 2 === 0 ? PALETTE.cyanBright : PALETTE.violet}
                  strokeWidth={5 + field * 2}
                  strokeDasharray="18 14"
                  strokeDashoffset={-waveShift}
                  opacity={0.55 + Math.max(pump, field) * 0.45}
                />
              );
            })}

            {/* Protective glass slab */}
            <rect x={85} y={425} width={670} height={95} rx={16} fill="rgba(148,163,184,0.22)" stroke="#e2e8f0" strokeWidth={4} />
            <text x={420} y={482} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
              TOP PROTECTIVE GLASS
            </text>

            {/* Electrodes under glass (wider 190px boxes) */}
            <rect x={165} y={535} width={190} height={60} rx={14} fill="rgba(251,191,36,0.2)" stroke={PALETTE.amber} strokeWidth={3.5} />
            <text x={260} y={574} textAnchor="middle" fill={PALETTE.amber} fontSize={24} fontWeight={900}>
              TX WIRE (+)
            </text>

            <rect x={485} y={535} width={190} height={60} rx={14} fill="rgba(56,189,248,0.2)" stroke={PALETTE.cyan} strokeWidth={3.5} />
            <text x={580} y={574} textAnchor="middle" fill={PALETTE.cyan} fontSize={24} fontWeight={900}>
              RX WIRE (-)
            </text>

            {/* Phone voltage pump box at bottom */}
            <rect x={125} y={630} width={590} height={110} rx={24} fill={PALETTE.slateDark} stroke={PALETTE.amber} strokeWidth={4} />
            <text x={275} y={696} textAnchor="middle" fill={PALETTE.gold} fontSize={32} fontWeight={900}>
              +3.3V PUMP
            </text>
            <line x1={420} y1={652} x2={420} y2={718} stroke="#334155" strokeWidth={3} />
            <text x={570} y={696} textAnchor="middle" fill={volt > 0.3 ? PALETTE.cyanBright : PALETTE.subtext} fontSize={26} fontWeight={800}>
              {volt > 0.3 ? "FIELD ACTIVE ⚡" : "CHARGING GRID"}
            </text>

            {/* Charge arrows going from pump to TX */}
            <path d="M 260 630 L 260 598" stroke={PALETTE.amber} strokeWidth={6} />
            <path d="M 580 598 L 580 630" stroke={PALETTE.cyan} strokeWidth={6} />
          </g>
        ),
      };
    }

    // 6: Your body is mostly salty water, which means your bare finger naturally conducts electricity.
    case 6: {
      const tSalty = at(line, "salty", 1.28);
      const tConducts = at(line, "conducts", 4.73);
      const salty = ramp(sceneTime, tSalty, 0.5);
      const conducts = ramp(sceneTime, tConducts, 0.45);
      const bob = Math.sin(sceneTime * 3) * 8;

      return {
        tag: "07 · HUMAN CONDUCTOR",
        tagColor: PALETTE.emerald,
        footerLeft: "~60% SALTY WATER",
        footerRight: "CARRIES ELECTRIC CHARGE",
        svg: (
          <g>
            {/* Left panel: Salty water composition */}
            <rect x={55} y={90} width={330} height={605} rx={30} fill={PALETTE.slateDark} stroke={PALETTE.cyan} strokeWidth={4} />
            <text x={220} y={148} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
              YOUR BODY
            </text>

            {/* Tank filled with salty water */}
            <rect x={105} y={185} width={230} height={370} rx={28} fill="#0b1222" stroke="#334155" strokeWidth={4} />
            <rect x={111} y={295} width={218} height={254} rx={22} fill="rgba(56,189,248,0.32)" />
            <text x={220} y={252} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={40} fontWeight={900}>
              ~60%
            </text>
            <text x={220} y={632} textAnchor="middle" fill={PALETTE.cyan} fontSize={26} fontWeight={900}>
              SALTY WATER
            </text>

            {/* Floating Na+ and Cl- ions */}
            {[
              { x: 165, y: 365 + bob, txt: "Na+", c: PALETTE.amber },
              { x: 270, y: 405 - bob, txt: "Cl-", c: PALETTE.cyanBright },
              { x: 175, y: 475 - bob, txt: "Cl-", c: PALETTE.cyanBright },
              { x: 265, y: 495 + bob, txt: "Na+", c: PALETTE.amber },
            ].map((ion, idx) => (
              <g key={idx} opacity={0.5 + salty * 0.5}>
                <circle cx={ion.x} cy={ion.y} r={28} fill={PALETTE.slateDark} stroke={ion.c} strokeWidth={3.5} />
                <text x={ion.x} y={ion.y + 8} textAnchor="middle" fill={ion.c} fontSize={22} fontWeight={900}>
                  {ion.txt}
                </text>
              </g>
            ))}

            {/* Middle bridge arrow */}
            <path
              d="M 402 395 L 448 395"
              stroke={conducts > 0.3 ? PALETTE.emerald : PALETTE.cyan}
              strokeWidth={8}
              strokeLinecap="round"
            />
            <polygon
              points="444,375 478,395 444,415"
              fill={conducts > 0.3 ? PALETTE.emerald : PALETTE.cyan}
            />

            {/* Right panel: Upright Bare Finger cross-section (no overlap!) */}
            <rect
              x={490}
              y={90}
              width={295}
              height={605}
              rx={30}
              fill={conducts > 0.3 ? "rgba(74,222,128,0.12)" : PALETTE.slateDark}
              stroke={conducts > 0.3 ? PALETTE.emerald : "#475569"}
              strokeWidth={4}
            />
            <text x={637} y={148} textAnchor="middle" fill={PALETTE.emerald} fontSize={28} fontWeight={900}>
              BARE FINGER
            </text>

            {/* Upright clean finger silhouette strictly between y=195 and y=525 */}
            <rect x={577} y={195} width={120} height={325} rx={60} fill={PALETTE.skin} stroke={PALETTE.skinShade} strokeWidth={5} />
            <rect x={602} y={214} width={70} height={46} rx={18} fill={PALETTE.nail} opacity={0.92} />
            {/* Internal conductive path */}
            <path
              d="M 637 500 L 637 290"
              stroke={conducts > 0.3 ? PALETTE.emerald : PALETTE.cyanBright}
              strokeWidth={8}
              strokeDasharray="14 10"
              strokeLinecap="round"
            />
            {[315, 385, 455].map((iy, idx) => (
              <circle
                key={iy}
                cx={idx % 2 === 0 ? 616 : 658}
                cy={iy}
                r={12}
                fill={PALETTE.cyanBright}
                stroke="#082f49"
                strokeWidth={2.5}
              />
            ))}

            {/* Conducts badge cleanly below finger */}
            <rect
              x={515}
              y={558}
              width={245}
              height={102}
              rx={20}
              fill={conducts > 0.3 ? "rgba(74,222,128,0.22)" : "#1e293b"}
              stroke={PALETTE.emerald}
              strokeWidth={3.5}
            />
            <text x={637} y={602} textAnchor="middle" fill={PALETTE.emerald} fontSize={24} fontWeight={900}>
              ⚡ CONDUCTS
            </text>
            <text x={637} y={638} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={800}>
              ELECTRICITY
            </text>
          </g>
        ),
      };
    }

    // 7: The instant your skin touches the screen, you steal a tiny drop of charge from that spot.
    case 7: {
      const tTouches = at(line, "touches", 1.44);
      const tSteal = at(line, "steal", 2.96);
      const touchProgress = ramp(sceneTime, tTouches, 0.55);
      const stealProgress = ramp(sceneTime, tSteal, 0.6);
      const fingerBottomY = interpolate(touchProgress, [0, 1], [235, 390]);
      const nodePct = Math.round(interpolate(stealProgress, [0, 1], [100, 82]));
      const dropRise = (sceneTime * 75) % 110;

      return {
        tag: "08 · STEALING LOCAL CHARGE",
        tagColor: PALETTE.amber,
        footerLeft: "SKIN SIPHONS TINY CHARGE",
        footerRight: `SPOT CHARGE: ${nodePct}%`,
        svg: (
          <g>
            {/* Clean descending finger anchored from top y=35 down to fingerBottomY */}
            <rect
              x={362}
              y={35}
              width={116}
              height={Math.max(160, fingerBottomY - 35)}
              rx={58}
              fill={PALETTE.skin}
              stroke={PALETTE.skinShade}
              strokeWidth={5}
            />
            <rect x={386} y={fingerBottomY - 62} width={68} height={42} rx={16} fill={PALETTE.nail} opacity={0.9} />
            {stealProgress > 0.2 ? (
              <g>
                {[0, 1, 2].map((i) => (
                  <circle
                    key={i}
                    cx={i % 2 === 0 ? 402 : 438}
                    cy={fingerBottomY - 95 - i * 44}
                    r={9}
                    fill={PALETTE.gold}
                    stroke={PALETTE.amber}
                    strokeWidth={2}
                  />
                ))}
              </g>
            ) : null}

            {/* Horizontal Bare Finger pill beside finger */}
            <rect x={545} y={135} width={220} height={54} rx={16} fill={PALETTE.slateDark} stroke={PALETTE.emerald} strokeWidth={3} />
            <text x={655} y={170} textAnchor="middle" fill={PALETTE.emerald} fontSize={23} fontWeight={900}>
              BARE FINGER
            </text>
            <line x1={485} y1={162} x2={545} y2={162} stroke={PALETTE.emerald} strokeWidth={3} strokeDasharray="6 6" />

            {/* Field lines coupling into finger */}
            {[-125, 125].map((dx, i) => (
              <path
                key={i}
                d={`M ${420 + dx} 395 Q ${420 + dx * 0.45} ${325 + touchProgress * 22} 420 ${fingerBottomY}`}
                fill="none"
                stroke={stealProgress > 0.3 ? PALETTE.amber : PALETTE.cyanBright}
                strokeWidth={4.5}
                strokeDasharray="10 8"
              />
            ))}

            {/* Glass layer */}
            <rect x={85} y={390} width={670} height={86} rx={16} fill="rgba(148,163,184,0.22)" stroke="#e2e8f0" strokeWidth={4} />
            <text x={210} y={442} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={800}>
              GLASS SURFACE
            </text>

            {/* Stolen charge droplets moving up from spot into skin */}
            {stealProgress > 0.15 ? (
              <g>
                {[0, 1, 2].map((d) => {
                  const dy = 490 - ((dropRise + d * 36) % 130);
                  return (
                    <g key={d}>
                      <circle cx={420} cy={dy} r={14} fill={PALETTE.gold} stroke={PALETTE.amber} strokeWidth={3} />
                      <text x={420} y={dy + 6} textAnchor="middle" fill="#0f172a" fontSize={18} fontWeight={900}>
                        -
                      </text>
                    </g>
                  );
                })}
                <rect x={545} y={295} width={220} height={54} rx={16} fill="rgba(251,191,36,0.16)" stroke={PALETTE.amber} strokeWidth={3} />
                <text x={655} y={330} textAnchor="middle" fill={PALETTE.gold} fontSize={22} fontWeight={900}>
                  -ΔQ SIPHONED ↑
                </text>
              </g>
            ) : null}

            {/* Grid nodes underneath */}
            {[
              { x: 185, pct: 100, hot: false },
              { x: 420, pct: nodePct, hot: stealProgress > 0.25 },
              { x: 655, pct: 100, hot: false },
            ].map((node, idx) => (
              <g key={idx}>
                <rect
                  x={node.x - 95}
                  y={525}
                  width={190}
                  height={165}
                  rx={22}
                  fill={node.hot ? "rgba(251,191,36,0.16)" : PALETTE.slateDark}
                  stroke={node.hot ? PALETTE.amber : PALETTE.cyan}
                  strokeWidth={4}
                />
                <text x={node.x} y={568} textAnchor="middle" fill={PALETTE.slateLight} fontSize={20} fontWeight={800}>
                  {node.hot ? "TOUCHED SPOT" : "NEIGHBOR NODE"}
                </text>
                <text
                  x={node.x}
                  y={635}
                  textAnchor="middle"
                  fill={node.hot ? PALETTE.amber : PALETTE.cyan}
                  fontSize={44}
                  fontWeight={900}
                >
                  {node.pct}%
                </text>
                <text x={node.x} y={670} textAnchor="middle" fill={node.hot ? PALETTE.rose : PALETTE.emerald} fontSize={20} fontWeight={800}>
                  {node.hot ? "-ΔQ STOLEN!" : "FULL CHARGE"}
                </text>
              </g>
            ))}
          </g>
        ),
      };
    }

    // 8: A chip measures that voltage drop across the grid and pinpoints your finger in [five|5] milliseconds.
    case 8: {
      const tDrop = at(line, "drop", 1.94);
      const tPinpoints = at(line, "pinpoints", 3.49);
      const tFive = at(line, "5", 5.11);
      const dropOn = ramp(sceneTime, tDrop, 0.4);
      const lockOn = ramp(sceneTime, tPinpoints, 0.4);
      const fiveOn = ramp(sceneTime, tFive, 0.35);

      const cols = [110, 175, 240, 305, 370, 435];
      const rows = [145, 210, 275, 340, 405, 470];
      const targetX = cols[3];
      const targetY = rows[2];

      return {
        tag: "09 · CHIP PINPOINTS LOCATION",
        tagColor: PALETTE.violet,
        footerLeft: "DETECTED DROP AT (X4, Y3)",
        footerRight: "SPEED: 5 MILLISECONDS",
        svg: (
          <g>
            {/* Sensor matrix */}
            <rect x={55} y={85} width={445} height={445} rx={28} fill={PALETTE.slateDark} stroke={PALETTE.cyan} strokeWidth={4} />
            {cols.map((cx, i) => (
              <line
                key={`vc-${i}`}
                x1={cx}
                y1={115}
                x2={cx}
                y2={500}
                stroke={i === 3 && lockOn > 0.3 ? PALETTE.emerald : "#334155"}
                strokeWidth={i === 3 && lockOn > 0.3 ? 5 : 4}
              />
            ))}
            {rows.map((ry, i) => (
              <line
                key={`hr-${i}`}
                x1={80}
                y1={ry}
                x2={470}
                y2={ry}
                stroke={i === 2 && lockOn > 0.3 ? PALETTE.emerald : "#334155"}
                strokeWidth={i === 2 && lockOn > 0.3 ? 5 : 4}
              />
            ))}

            {/* Nodes */}
            {cols.map((cx, ci) =>
              rows.map((ry, ri) => {
                const isTarget = ci === 3 && ri === 2;
                return (
                  <circle
                    key={`m-${ci}-${ri}`}
                    cx={cx}
                    cy={ry}
                    r={isTarget ? 16 : 7}
                    fill={isTarget ? (dropOn > 0.3 ? PALETTE.rose : PALETTE.amber) : PALETTE.cyan}
                    opacity={isTarget ? 1 : 0.65}
                  />
                );
              })
            )}

            {/* Crosshair on (X4, Y3) */}
            <g opacity={0.45 + lockOn * 0.55}>
              <circle cx={targetX} cy={targetY} r={34} fill="none" stroke={PALETTE.emerald} strokeWidth={5} />
              <line x1={targetX - 48} y1={targetY} x2={targetX + 48} y2={targetY} stroke={PALETTE.emerald} strokeWidth={3} />
              <line x1={targetX} y1={targetY - 48} x2={targetX} y2={targetY + 48} stroke={PALETTE.emerald} strokeWidth={3} />
            </g>

            {/* Trace from grid to IC Chip */}
            <path d="M 500 275 L 555 275" stroke={PALETTE.amber} strokeWidth={6} strokeDasharray="10 6" />

            {/* Touch Controller Chip */}
            <rect x={555} y={120} width={235} height={240} rx={24} fill="#111827" stroke={PALETTE.violet} strokeWidth={5} />
            {[-70, -25, 25, 70].map((dy) => (
              <rect key={`p-${dy}`} x={538} y={235 + dy} width={17} height={12} rx={3} fill={PALETTE.amber} />
            ))}
            <text x={672} y={185} textAnchor="middle" fill={PALETTE.violet} fontSize={26} fontWeight={900}>
              TOUCH IC
            </text>
            <path
              d="M 590 250 L 635 250 L 655 305 L 678 250 L 755 250"
              fill="none"
              stroke={dropOn > 0.3 ? PALETTE.rose : PALETTE.cyan}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <text x={672} y={338} textAnchor="middle" fill={PALETTE.amber} fontSize={22} fontWeight={800}>
              ΔV MEASURED
            </text>

            {/* 5 ms speed badge */}
            <rect
              x={555}
              y={390}
              width={235}
              height={140}
              rx={24}
              fill={fiveOn > 0.3 ? "rgba(74,222,128,0.18)" : PALETTE.slateDark}
              stroke={PALETTE.emerald}
              strokeWidth={4}
            />
            <text x={672} y={468} textAnchor="middle" fill={PALETTE.gold} fontSize={62} fontWeight={900}>
              5 ms
            </text>
            <text x={672} y={508} textAnchor="middle" fill={PALETTE.emerald} fontSize={22} fontWeight={800}>
              PINPOINT TIME
            </text>

            {/* Bottom coordinates bar */}
            <rect x={55} y={570} width={735} height={140} rx={24} fill={PALETTE.slateDark} stroke={PALETTE.emerald} strokeWidth={3.5} />
            <text x={422} y={630} textAnchor="middle" fill={PALETTE.text} fontSize={32} fontWeight={900}>
              COORDINATE LOCKED: (X = 4, Y = 3)
            </text>
            <text x={422} y={678} textAnchor="middle" fill={PALETTE.subtext} fontSize={24} fontWeight={700}>
              200 scans every second across the entire grid
            </text>
          </g>
        ),
      };
    }

    // 9: But here's the part everybody gets wrong: your screen isn't feeling pressure or body heat.
    case 9: {
      const tWrong = at(line, "wrong", 2.28);
      const tPressure = at(line, "pressure", 4.39);
      const tHeat = at(line, "heat", 5.53);
      const wrongHint = ramp(sceneTime, tWrong, 0.35);
      const pCross = ramp(sceneTime, tPressure, 0.35);
      const hCross = ramp(sceneTime, tHeat, 0.35);

      return {
        tag: "10 · WHAT IT DOES NOT FEEL",
        tagColor: PALETTE.rose,
        footerLeft: "MYTHS BUSTED",
        footerRight: "ELECTRICITY ONLY",
        svg: (
          <g>
            {/* Card 1: Pressure */}
            <rect x={55} y={85} width={730} height={245} rx={28} fill={PALETTE.slateDark} stroke={pCross > 0.3 ? PALETTE.rose : "#475569"} strokeWidth={4} />
            <rect x={90} y={135} width={140} height={140} rx={24} fill="#1e293b" stroke={PALETTE.slateLight} strokeWidth={3} />
            <path d="M 160 154 L 160 226" stroke={PALETTE.amber} strokeWidth={10} strokeLinecap="round" />
            <polygon points="136,214 184,214 160,250" fill={PALETTE.amber} />
            <line x1={115} y1={260} x2={205} y2={260} stroke={PALETTE.cyan} strokeWidth={6} strokeLinecap="round" />

            <text x={260} y={194} fill={PALETTE.text} fontSize={34} fontWeight={900}>
              PRESSURE
            </text>
            <text x={260} y={238} fill={PALETTE.slateLight} fontSize={22} fontWeight={700}>
              Force / pushing hard
            </text>

            <rect
              x={580}
              y={152}
              width={175}
              height={110}
              rx={20}
              fill={pCross > 0.3 ? "rgba(244,63,94,0.22)" : "rgba(148,163,184,0.1)"}
              stroke={PALETTE.rose}
              strokeWidth={4}
              opacity={0.45 + Math.max(wrongHint, pCross) * 0.55}
            />
            <text x={667} y={205} textAnchor="middle" fill={PALETTE.rose} fontSize={32} fontWeight={900}>
              ✕ NO
            </text>
            <text x={667} y={241} textAnchor="middle" fill={PALETTE.rose} fontSize={20} fontWeight={800}>
              NOT USED
            </text>

            {/* Card 2: Body Heat */}
            <rect x={55} y={365} width={730} height={245} rx={28} fill={PALETTE.slateDark} stroke={hCross > 0.3 ? PALETTE.rose : "#475569"} strokeWidth={4} />
            <rect x={90} y={415} width={140} height={140} rx={24} fill="#1e293b" stroke={PALETTE.slateLight} strokeWidth={3} />
            <rect x={148} y={435} width={24} height={70} rx={12} fill="#334155" stroke="#e2e8f0" strokeWidth={3} />
            <rect x={153} y={460} width={14} height={45} rx={7} fill={PALETTE.rose} />
            <circle cx={160} cy={518} r={21} fill={PALETTE.rose} stroke="#e2e8f0" strokeWidth={3} />

            <text x={260} y={474} fill={PALETTE.text} fontSize={34} fontWeight={900}>
              BODY HEAT
            </text>
            <text x={260} y={518} fill={PALETTE.slateLight} fontSize={22} fontWeight={700}>
              37°C warmth / infrared
            </text>

            <rect
              x={580}
              y={432}
              width={175}
              height={110}
              rx={20}
              fill={hCross > 0.3 ? "rgba(244,63,94,0.22)" : "rgba(148,163,184,0.1)"}
              stroke={PALETTE.rose}
              strokeWidth={4}
              opacity={0.45 + Math.max(wrongHint, hCross) * 0.55}
            />
            <text x={667} y={485} textAnchor="middle" fill={PALETTE.rose} fontSize={32} fontWeight={900}>
              ✕ NO
            </text>
            <text x={667} y={521} textAnchor="middle" fill={PALETTE.rose} fontSize={20} fontWeight={800}>
              NOT USED
            </text>

            {/* Bottom Callout */}
            <rect x={55} y={648} width={730} height={88} rx={22} fill="rgba(56,189,248,0.14)" stroke={PALETTE.cyan} strokeWidth={3.5} />
            <text x={420} y={703} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={30} fontWeight={900}>
              ONLY ONE THING MATTERS: ELECTRICITY ⚡
            </text>
          </g>
        ),
      };
    }

    // 10: It only cares about electricity—so thick wool blocks your body's charge. Nope, dead screen.
    case 10: {
      const tElec = at(line, "electricity", 1.4);
      const tBlocks = at(line, "blocks", 3.33);
      const tNope = at(line, "Nope", 5.17);
      const elec = ramp(sceneTime, tElec, 0.45);
      const block = ramp(sceneTime, tBlocks, 0.45);
      const nope = ramp(sceneTime, tNope, 0.3);

      return {
        tag: "11 · WHY WOOL BREAKS IT",
        tagColor: PALETTE.rose,
        footerLeft: "WOOL = ELECTRICAL INSULATOR",
        footerRight: "CHARGE BLOCKED -> DEAD SCREEN",
        svg: (
          <g>
            {/* Top box: Conductive skin charge */}
            <rect x={95} y={75} width={650} height={155} rx={26} fill={PALETTE.slateDark} stroke={PALETTE.emerald} strokeWidth={4} />
            <text x={285} y={136} textAnchor="middle" fill={PALETTE.emerald} fontSize={30} fontWeight={900}>
              YOUR SKIN CHARGE
            </text>
            <text x={285} y={182} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={700}>
              Conductive salty moisture
            </text>
            {[500, 560, 620, 680].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy={150} r={22} fill={PALETTE.cyanBright} opacity={0.45 + elec * 0.55} />
                <text x={cx} y={158} textAnchor="middle" fill="#0f172a" fontSize={22} fontWeight={900}>
                  ⚡
                </text>
              </g>
            ))}

            {/* Blocked arrows */}
            {[290, 420, 550].map((ax) => (
              <g key={ax}>
                <line x1={ax} y1={232} x2={ax} y2={288} stroke={PALETTE.amber} strokeWidth={6} />
                <polygon points={`${ax - 12},280 ${ax + 12},280 ${ax},302`} fill={PALETTE.amber} />
              </g>
            ))}

            {/* Middle thick wool wall */}
            <rect x={75} y={308} width={690} height={155} rx={26} fill={PALETTE.wool} stroke={PALETTE.woolCuff} strokeWidth={5} />
            {[135, 225, 315, 405, 495, 585, 675].map((kx) => (
              <path
                key={kx}
                d={`M ${kx} 340 L ${kx + 28} 385 L ${kx} 430`}
                fill="none"
                stroke={PALETTE.woolCuff}
                strokeWidth={5}
                opacity={0.45}
              />
            ))}
            <rect x={140} y={342} width={560} height={86} rx={18} fill="rgba(15,23,42,0.88)" stroke={PALETTE.woolCuff} strokeWidth={3} />
            <text x={420} y={395} textAnchor="middle" fill={PALETTE.gold} fontSize={27} fontWeight={900}>
              {block > 0.3 ? "✕ THICK WOOL BLOCKS CHARGE" : "THICK WOOL INSULATOR"}
            </text>

            {/* Bottom box: Dead Screen */}
            <rect
              x={95}
              y={520}
              width={650}
              height={195}
              rx={26}
              fill={nope > 0.3 ? "rgba(244,63,94,0.16)" : PALETTE.slateDark}
              stroke={nope > 0.3 ? PALETTE.rose : "#475569"}
              strokeWidth={4}
            />
            <text x={420} y={585} textAnchor="middle" fill={PALETTE.slateLight} fontSize={26} fontWeight={800}>
              ELECTRIC FIELD BELOW UNTOUCHED
            </text>
            <text
              x={420}
              y={660}
              textAnchor="middle"
              fill={nope > 0.3 ? PALETTE.rose : PALETTE.subtext}
              fontSize={48}
              fontWeight={900}
            >
              {nope > 0.3 ? "NOPE · DEAD SCREEN" : "NO SIGNAL TRANSFER"}
            </text>
          </g>
        ),
      };
    }

    // 11: Meanwhile, a cold hot dog has salt and moisture, so it completes the circuit and scrolls just fine.
    case 11: {
      const tSalt = at(line, "salt", 2.05);
      const tCircuit = at(line, "circuit", 4.69);
      const tScrolls = at(line, "scrolls", 5.55);
      const saltOn = ramp(sceneTime, tSalt, 0.45);
      const circuitOn = ramp(sceneTime, tCircuit, 0.45);
      const scrollPx = sceneTime >= tScrolls ? (sceneTime - tScrolls) * 85 : 0;

      return {
        tag: "12 · THE COLD HOT DOG TEST",
        tagColor: PALETTE.emerald,
        footerLeft: "COLD (4°C) + SALT + MOISTURE",
        footerRight: "COMPLETES CIRCUIT -> SCROLLS!",
        svg: (
          <g>
            {/* Phone on the right */}
            <PhoneMock
              x={440}
              y={95}
              w={340}
              h={605}
              accent={circuitOn > 0.3 ? PALETTE.emerald : PALETTE.cyan}
              unlocked={true}
              scrollOffset={scrollPx}
              statusText={circuitOn > 0.3 ? "✓ SCROLLS FINE" : "CONDUCTIVE TOUCH"}
              statusColor={PALETTE.emerald}
              spot={{
                cx: 492,
                cy: 395,
                color: circuitOn > 0.3 ? PALETTE.emerald : PALETTE.cyanBright,
                pulse: (sceneTime * 1.6) % 1,
              }}
            />

            {/* Cold badge above hot dog */}
            <rect x={55} y={100} width={335} height={115} rx={24} fill={PALETTE.slateDark} stroke={PALETTE.cyanBright} strokeWidth={4} />
            <text x={222} y={148} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={30} fontWeight={900}>
              ❄ COLD: 4°C
            </text>
            <text x={222} y={188} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={700}>
              Zero body heat needed!
            </text>

            {/* Stylized Hot Dog touching the phone screen cleanly between y=260..510 */}
            <g transform="translate(476, 395) rotate(-10)">
              <rect
                x={-315}
                y={-48}
                width={315}
                height={96}
                rx={48}
                fill={PALETTE.hotdog}
                stroke={PALETTE.hotdogShade}
                strokeWidth={5}
              />
              <path d="M -265 -22 L -60 -22" stroke="#fca5a5" strokeWidth={8} strokeLinecap="round" opacity={0.45} />
              {[-235, -158, -80].map((hx, idx) => (
                <g key={hx} opacity={0.4 + saltOn * 0.6}>
                  <circle cx={hx} cy={idx % 2 === 0 ? 8 : -4} r={20} fill={PALETTE.slateDark} stroke={PALETTE.cyanBright} strokeWidth={3} />
                  <text x={hx} y={(idx % 2 === 0 ? 8 : -4) + 7} textAnchor="middle" fill={PALETTE.gold} fontSize={17} fontWeight={900}>
                    {idx === 1 ? "H2O" : "Na+"}
                  </text>
                </g>
              ))}
            </g>

            {/* Salt + moisture label card well below hot dog */}
            <rect
              x={55}
              y={565}
              width={345}
              height={135}
              rx={24}
              fill={circuitOn > 0.3 ? "rgba(74,222,128,0.16)" : PALETTE.slateDark}
              stroke={circuitOn > 0.3 ? PALETTE.emerald : PALETTE.amber}
              strokeWidth={4}
            />
            <text x={227} y={620} textAnchor="middle" fill={PALETTE.gold} fontSize={27} fontWeight={900}>
              SALT + MOISTURE
            </text>
            <text x={227} y={666} textAnchor="middle" fill={PALETTE.emerald} fontSize={23} fontWeight={900}>
              {circuitOn > 0.3 ? "⚡ CIRCUIT COMPLETE ✓" : "NATURAL CONDUCTOR"}
            </text>
          </g>
        ),
      };
    }

    // 12: Which is pretty wild when...
    default: {
      const tWild = at(line, "wild", 1.38);
      const wildPulse = ramp(sceneTime, tWild, 0.4);

      const cards = [
        { x: 50, title: "BARE SKIN", sub: "Salty water", badge: "✓ CONDUCTS", color: PALETTE.emerald },
        { x: 300, title: "WOOL GLOVE", sub: "Insulator", badge: "✕ BLOCKED", color: PALETTE.rose },
        { x: 550, title: "COLD HOT DOG", sub: "Salt + wet", badge: "✓ CONDUCTS", color: PALETTE.emerald },
      ];

      return {
        tag: "13 · IT'S ALL ELECTRICITY",
        tagColor: PALETTE.gold,
        footerLeft: "CAPACITIVE TOUCH GRID",
        footerRight: "2,600+ DAILY TOUCHES ->",
        svg: (
          <g>
            {cards.map((c) => (
              <g key={c.title}>
                <rect x={c.x} y={95} width={230} height={360} rx={26} fill={PALETTE.slateDark} stroke={c.color} strokeWidth={4} />
                <text x={c.x + 115} y={170} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
                  {c.title}
                </text>
                <text x={c.x + 115} y={220} textAnchor="middle" fill={PALETTE.slateLight} fontSize={22} fontWeight={700}>
                  {c.sub}
                </text>
                <rect x={c.x + 22} y={325} width={186} height={74} rx={16} fill="rgba(2,6,23,0.85)" stroke={c.color} strokeWidth={3} />
                <text x={c.x + 115} y={371} textAnchor="middle" fill={c.color} fontSize={23} fontWeight={900}>
                  {c.badge}
                </text>
              </g>
            ))}

            {/* Bottom wild summary box */}
            <rect
              x={50}
              y={505}
              width={730}
              height={195}
              rx={28}
              fill={wildPulse > 0.3 ? "rgba(253,224,71,0.14)" : PALETTE.slateDark}
              stroke={PALETTE.gold}
              strokeWidth={4}
            />
            <text x={415} y={585} textAnchor="middle" fill={PALETTE.gold} fontSize={44} fontWeight={900}>
              PRETTY WILD, RIGHT? ⚡
            </text>
            <text x={415} y={646} textAnchor="middle" fill={PALETTE.cyan} fontSize={28} fontWeight={800}>
              Every tap steals a drop of charge in 5 ms
            </text>
          </g>
        ),
      };
    }
  }
}

export const EpisodeE02: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime }) => {
        const enter = spring({
          frame: Math.max(0, Math.round((sceneTime - 0.05) * fps)),
          fps,
          config: { damping: 16, stiffness: 140 },
        });
        const visual = renderSceneVisual(lineIndex, line, sceneTime);

        return (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 18,
              transform: `scale(${0.97 + 0.03 * enter})`,
              opacity: 0.9 + 0.1 * enter,
            }}
          >
            {/* Top Scene Header Pill */}
            <div
              style={{
                flexShrink: 0,
                padding: "14px 32px",
                borderRadius: 18,
                border: `2.5px solid ${visual.tagColor}`,
                backgroundColor: "rgba(2, 6, 23, 0.85)",
                fontSize: 32,
                fontWeight: 900,
                letterSpacing: "0.04em",
                color: visual.tagColor,
              }}
            >
              {visual.tag}
            </div>

            {/* Central Safe Diagram Stage */}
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
                viewBox="0 0 840 780"
                preserveAspectRatio="xMidYMid meet"
                style={{ width: "100%", height: "100%", display: "block" }}
              >
                {visual.svg}
              </svg>
            </div>

            {/* Bottom Safe Status Strip (strictly inside stage above y=1380) */}
            <div
              style={{
                flexShrink: 0,
                width: "100%",
                padding: "14px 26px",
                borderRadius: 16,
                backgroundColor: "rgba(2, 6, 23, 0.78)",
                border: "1.5px solid rgba(148, 163, 184, 0.28)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 24,
                fontWeight: 800,
                color: PALETTE.subtext,
              }}
            >
              <span>{visual.footerLeft}</span>
              <span style={{ color: visual.tagColor }}>{visual.footerRight}</span>
            </div>
          </div>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e02",
  component: EpisodeE02,
  flags: {},
};

export default def;
