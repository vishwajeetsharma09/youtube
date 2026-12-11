import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at as rawAt, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const PALETTE = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  pink: "#f472b6",
  rose: "#f43f5e",
  amber: "#fbbf24",
  gold: "#fde047",
  emerald: "#4ade80",
  violet: "#a78bfa",
  slateDark: "#0b1222",
  slateCard: "#0f172a",
  slateMid: "#1e293b",
  slateBorder: "#334155",
  slateLight: "#94a3b8",
  text: "#f8fafc",
  subtext: "#cbd5e1",
};

const SVG_FONT = '"Nirmala UI", "Noto Sans Devanagari", "Segoe UI", Inter, sans-serif';

interface SceneVisual {
  tag: string;
  tagColor: string;
  footerLeft: string;
  footerRight: string;
  svg: React.ReactNode;
}

interface SceneCtx {
  line: LineTiming;
  sceneTime: number;
  neon: boolean;
}

/** Word-level timestamp offset inside the current line; delegates ASCII words to lib `at` and supports Devanagari tokens. */
function at(line: LineTiming | undefined, targetWord: string, fallbackSec = 0.05): number {
  if (/^[a-zA-Z0-9\s]+$/.test(targetWord)) {
    return rawAt(line, targetWord, fallbackSec);
  }
  if (!line || !line.words?.length) return fallbackSec;
  const norm = targetWord.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  if (!norm) return fallbackSec;
  const match = line.words.find((w) => {
    const clean = w.word.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
    const spoken = (w.spoken || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
    return clean === norm || clean.includes(norm) || spoken === norm || spoken.includes(norm);
  });
  if (!match) return fallbackSec;
  return Math.max(0.05, +(match.s - line.s).toFixed(3));
}

function ramp(t: number, start: number, dur = 0.35): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

/** Neon-bordered container card with optional soft double-stroke glow. */
function NeonBox({
  x,
  y,
  w,
  h,
  rx = 24,
  stroke,
  fill = PALETTE.slateCard,
  glow = true,
  strokeWidth = 3.5,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  stroke: string;
  fill?: string;
  glow?: boolean;
  strokeWidth?: number;
}) {
  return (
    <g>
      {glow ? (
        <rect
          x={x - 3}
          y={y - 3}
          width={w + 6}
          height={h + 6}
          rx={rx + 2}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth + 6}
          opacity={0.18}
        />
      ) : null}
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
    </g>
  );
}

/** Stylized vertical smartphone shell with screen content slot. */
function PhoneFrame({
  x,
  y,
  w,
  h,
  accent,
  glow = true,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  glow?: boolean;
  children?: React.ReactNode;
}) {
  const pad = 16;
  const sx = x + pad;
  const sy = y + 46;
  const sw = w - pad * 2;
  const sh = h - 66;
  return (
    <g>
      <NeonBox x={x} y={y} w={w} h={h} rx={34} stroke={accent} fill="#080e1c" glow={glow} strokeWidth={4.5} />
      <rect x={x + w / 2 - 42} y={y + 17} width={84} height={9} rx={4.5} fill={PALETTE.slateBorder} />
      <rect x={sx} y={sy} width={sw} height={sh} rx={20} fill="#111a2e" stroke={PALETTE.slateBorder} strokeWidth={2} />
      {children}
    </g>
  );
}

/** Stylized silicon processor/chip die with perimeter pins. */
function ChipIcon({
  cx,
  cy,
  size,
  stroke,
  pinColor = PALETTE.amber,
  label,
  sublabel,
}: {
  cx: number;
  cy: number;
  size: number;
  stroke: string;
  pinColor?: string;
  label: string;
  sublabel?: string;
}) {
  const half = size / 2;
  const inset = size >= 90 ? 14 : 10;
  const pinOffsets = [-0.6, -0.2, 0.2, 0.6].map((f) => f * half);
  return (
    <g>
      {pinOffsets.map((d, i) => (
        <g key={i}>
          <rect x={cx + d - 5} y={cy - half - 14} width={10} height={14} rx={3} fill={pinColor} />
          <rect x={cx + d - 5} y={cy + half} width={10} height={14} rx={3} fill={pinColor} />
          <rect x={cx - half - 14} y={cy + d - 5} width={14} height={10} rx={3} fill={pinColor} />
          <rect x={cx + half} y={cy + d - 5} width={14} height={10} rx={3} fill={pinColor} />
        </g>
      ))}
      <NeonBox x={cx - half} y={cy - half} w={size} h={size} rx={18} stroke={stroke} fill="#0b1325" strokeWidth={4} />
      <rect
        x={cx - half + inset}
        y={cy - half + inset}
        width={size - inset * 2}
        height={size - inset * 2}
        rx={10}
        fill="rgba(34, 211, 238, 0.08)"
        stroke={stroke}
        strokeWidth={2}
        opacity={0.75}
      />
      <text
        x={cx}
        y={sublabel ? cy - 2 : cy + 7}
        textAnchor="middle"
        fill={PALETTE.text}
        fontSize={size >= 110 ? 28 : size >= 84 ? 22 : 18}
        fontWeight={900}
      >
        {label}
      </text>
      {sublabel ? (
        <text x={cx} y={cy + 26} textAnchor="middle" fill={stroke} fontSize={18} fontWeight={800}>
          {sublabel}
        </text>
      ) : null}
    </g>
  );
}

/** Scene 0: Hook — Smartphone prices jumping up to ₹10,000 more. */
function scene00({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tPhone = at(line, "Smartphone", 0.67);
  const tWhy = at(line, "सोचा", 3.19);
  const tExp = at(line, "महंगे", 4.3);
  const phonePop = ramp(sceneTime, tPhone, 0.45);
  const whyPulse = ramp(sceneTime, tWhy, 0.4);
  const expSpike = ramp(sceneTime, tExp, 0.45);
  const priceVal = Math.round(interpolate(expSpike, [0, 1], [15999, 25999]));
  const barH = interpolate(expSpike, [0, 1], [110, 220]);

  return {
    tag: "01 · स्मार्टफोन महंगे क्यों?",
    tagColor: PALETTE.cyan,
    footerLeft: "DAILY NEW LAUNCHES",
    footerRight: expSpike > 0.3 ? "PRICE SHOCK: +₹10,000 ↑" : "SMARTPHONE PRICES",
    svg: (
      <g>
        {/* Hero Smartphone on Left */}
        <PhoneFrame x={65} y={70} w={310} h={610} accent={expSpike > 0.3 ? PALETTE.pink : PALETTE.cyan} glow={neon}>
          {/* Screen highlights */}
          <rect x={102} y={142} width={236} height={150} rx={18} fill="#172554" stroke={PALETTE.cyan} strokeWidth={2.5} />
          <circle cx={148} cy={186} r={16} fill="#090f1d" stroke={PALETTE.cyan} strokeWidth={3} />
          <circle cx={148} cy={234} r={16} fill="#090f1d" stroke={PALETTE.pink} strokeWidth={3} />
          <rect x={188} y={174} width={125} height={18} rx={9} fill={PALETTE.cyan} opacity={0.4 + 0.6 * phonePop} />
          <rect x={188} y={208} width={96} height={14} rx={7} fill={PALETTE.slateLight} opacity={0.5} />
          <text x={220} y={348} textAnchor="middle" fill={PALETTE.text} fontSize={26} fontWeight={900}>
            SMARTPHONE
          </text>
          <text x={220} y={384} textAnchor="middle" fill={PALETTE.subtext} fontSize={20} fontWeight={700}>
            5G · 2026 MODEL
          </text>
          {/* Price badge inside phone */}
          <rect
            x={104}
            y={425}
            width={232}
            height={118}
            rx={20}
            fill={expSpike > 0.3 ? "rgba(244, 63, 94, 0.2)" : "rgba(34, 211, 238, 0.14)"}
            stroke={expSpike > 0.3 ? PALETTE.rose : PALETTE.cyan}
            strokeWidth={3}
          />
          <text x={220} y={468} textAnchor="middle" fill={PALETTE.slateLight} fontSize={19} fontWeight={800}>
            MARKET PRICE
          </text>
          <text x={220} y={518} textAnchor="middle" fill={expSpike > 0.3 ? PALETTE.gold : PALETTE.cyan} fontSize={40} fontWeight={900}>
            ₹{priceVal.toLocaleString("en-IN")}
          </text>
          <rect x={118} y={570} width={204} height={46} rx={12} fill="rgba(2, 6, 23, 0.85)" stroke={PALETTE.pink} strokeWidth={2.5} />
          <text x={220} y={601} textAnchor="middle" fill={PALETTE.pink} fontSize={22} fontWeight={900}>
            +₹10,000 ↑
          </text>
        </PhoneFrame>

        {/* Right Top: Price Surge Meter */}
        <NeonBox x={420} y={70} w={355} h={390} stroke={expSpike > 0.3 ? PALETTE.rose : PALETTE.cyan} glow={neon} />
        <text x={597} y={118} textAnchor="middle" fill={PALETTE.text} fontSize={25} fontWeight={900}>
          PRICE TREND
        </text>

        {/* Baseline vs Current Bars */}
        <rect x={478} y={310} width={86} height={105} rx={14} fill="rgba(56, 189, 248, 0.28)" stroke={PALETTE.sky} strokeWidth={3} />
        <text x={521} y={295} textAnchor="middle" fill={PALETTE.sky} fontSize={21} fontWeight={900}>
          BEFORE
        </text>
        <text x={521} y={372} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={900}>
          ₹15K
        </text>

        <rect
          x={625}
          y={415 - barH}
          width={86}
          height={barH}
          rx={14}
          fill={expSpike > 0.3 ? "rgba(244, 63, 94, 0.32)" : "rgba(251, 191, 36, 0.28)"}
          stroke={expSpike > 0.3 ? PALETTE.rose : PALETTE.amber}
          strokeWidth={3.5}
        />
        <text x={668} y={400 - barH} textAnchor="middle" fill={PALETTE.gold} fontSize={22} fontWeight={900}>
          NOW ↑
        </text>
        <text x={668} y={372} textAnchor="middle" fill={PALETTE.gold} fontSize={22} fontWeight={900}>
          ₹{Math.round(priceVal / 1000)}K
        </text>

        {/* Right Bottom: Why Question Card */}
        <NeonBox
          x={420}
          y={490}
          w={355}
          h={190}
          stroke={whyPulse > 0.3 ? PALETTE.pink : PALETTE.amber}
          fill={whyPulse > 0.3 ? "rgba(244, 114, 182, 0.14)" : PALETTE.slateCard}
          glow={neon}
        />
        <circle cx={495} cy={585} r={44} fill="rgba(251, 191, 36, 0.16)" stroke={PALETTE.gold} strokeWidth={4} />
        <text x={495} y={604} textAnchor="middle" fill={PALETTE.gold} fontSize={54} fontWeight={900}>
          ?
        </text>
        <text x={650} y={574} textAnchor="middle" fill={PALETTE.text} fontSize={27} fontWeight={900}>
          इतने महंगे
        </text>
        <text x={650} y={615} textAnchor="middle" fill={PALETTE.pink} fontSize={27} fontWeight={900}>
          क्यों हो गए?
        </text>
      </g>
    ),
  };
}

/** Scene 1: Browsing an online shopping app for a new phone. */
function scene01({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tOnline = at(line, "Online", 0.2);
  const tOpen = at(line, "खोलकर", 1.0);
  const tPhone = at(line, "फोन", 2.11);
  const onlineOn = ramp(sceneTime, tOnline, 0.3);
  const appOpen = ramp(sceneTime, tOpen, 0.45);
  const select = ramp(sceneTime, tPhone, 0.4);
  const pulse = (sceneTime * 1.6) % 1;

  return {
    tag: "02 · ONLINE APP BROWSING",
    tagColor: PALETTE.sky,
    footerLeft: "ONLINE STORE APP",
    footerRight: "BROWSING NEW 5G PHONES",
    svg: (
      <g>
        {/* Center Hero Phone running Online App */}
        <PhoneFrame x={235} y={40} w={370} h={685} accent={appOpen > 0.3 ? PALETTE.cyan : PALETTE.sky} glow={neon}>
          {/* Search Bar */}
          <rect x={270} y={108} width={300} height={54} rx={14} fill="#090f1d" stroke={PALETTE.cyan} strokeWidth={2.5} />
          <circle cx={300} cy={135} r={10} fill="none" stroke={PALETTE.cyan} strokeWidth={3} />
          <line x1={307} y1={142} x2={316} y2={151} stroke={PALETTE.cyan} strokeWidth={3} strokeLinecap="round" />
          <text x={332} y={143} fill={PALETTE.text} fontSize={22} fontWeight={800}>
            ONLINE · NEW 5G
          </text>

          {/* Filter Chips */}
          {[
            { x: 270, w: 72, txt: "5G" },
            { x: 354, w: 106, txt: "NEW" },
            { x: 472, w: 98, txt: "DEALS" },
          ].map((chip, i) => (
            <g key={chip.txt}>
              <rect
                x={chip.x}
                y={178}
                width={chip.w}
                height={38}
                rx={12}
                fill={i === 0 ? "rgba(34, 211, 238, 0.22)" : "#1e293b"}
                stroke={i === 0 ? PALETTE.cyan : PALETTE.slateBorder}
                strokeWidth={2}
              />
              <text x={chip.x + chip.w / 2} y={205} textAnchor="middle" fill={PALETTE.text} fontSize={20} fontWeight={800}>
                {chip.txt}
              </text>
            </g>
          ))}

          {/* Product Card 1 (Highlighted) */}
          <rect
            x={270}
            y={236}
            width={300}
            height={200}
            rx={20}
            fill={select > 0.3 ? "rgba(34, 211, 238, 0.14)" : "#0b1325"}
            stroke={select > 0.3 ? PALETTE.gold : PALETTE.cyan}
            strokeWidth={select > 0.3 ? 4 : 2.5}
          />
          <rect x={292} y={262} width={78} height={145} rx={14} fill="#1e293b" stroke={PALETTE.cyan} strokeWidth={2.5} />
          <rect x={312} y={278} width={38} height={18} rx={6} fill={PALETTE.cyan} opacity={0.5} />
          <text x={470} y={288} textAnchor="middle" fill={PALETTE.text} fontSize={23} fontWeight={900}>
            NEW MODEL 5G
          </text>
          <text x={470} y={326} textAnchor="middle" fill={PALETTE.subtext} fontSize={20} fontWeight={700}>
            8GB RAM · 128GB
          </text>
          <rect x={384} y={352} width={172} height={54} rx={12} fill="rgba(251, 191, 36, 0.16)" stroke={PALETTE.amber} strokeWidth={2.5} />
          <text x={470} y={387} textAnchor="middle" fill={PALETTE.gold} fontSize={23} fontWeight={900}>
            VIEW PRICE
          </text>

          {/* Product Card 2 */}
          <rect x={270} y={454} width={300} height={165} rx={20} fill="#0b1325" stroke={PALETTE.slateBorder} strokeWidth={2.5} />
          <rect x={292} y={478} width={78} height={116} rx={14} fill="#1e293b" stroke={PALETTE.violet} strokeWidth={2.5} />
          <text x={470} y={518} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={900}>
            PRO SERIES 5G
          </text>
          <text x={470} y={556} textAnchor="middle" fill={PALETTE.subtext} fontSize={20} fontWeight={700}>
            12GB RAM · 256GB
          </text>
          <text x={470} y={592} textAnchor="middle" fill={PALETTE.pink} fontSize={21} fontWeight={900}>
            CHECK CART →
          </text>

          {/* Tap Pulse Ring */}
          <circle cx={470} cy={380} r={22 + pulse * 20} fill="none" stroke={PALETTE.gold} strokeWidth={3} opacity={0.75 - pulse * 0.5} />
        </PhoneFrame>

        {/* Left Side Callout Pill */}
        <NeonBox x={34} y={240} w={175} h={140} rx={20} stroke={onlineOn > 0.25 ? PALETTE.cyan : PALETTE.sky} glow={neon} />
        <text x={121} y={298} textAnchor="middle" fill={PALETTE.cyan} fontSize={25} fontWeight={900}>
          ONLINE
        </text>
        <text x={121} y={338} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={800}>
          SHOPPING
        </text>

        {/* Right Side Callout Pill */}
        <NeonBox x={631} y={240} w={175} h={140} rx={20} stroke={select > 0.3 ? PALETTE.gold : PALETTE.pink} glow={neon} />
        <text x={718} y={298} textAnchor="middle" fill={PALETTE.gold} fontSize={24} fontWeight={900}>
          NEW
        </text>
        <text x={718} y={338} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
          PHONE
        </text>
      </g>
    ),
  };
}

/** Scene 2: Four major brands rising up to ₹10,000. */
function scene02({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const brands = [
    { name: "SAMSUNG", t: at(line, "Samsung", 1.17), x: 52, y: 56, accent: PALETTE.cyan, hike: "+₹10,000 ↑" },
    { name: "MOTOROLA", t: at(line, "Motorola", 1.95), x: 432, y: 56, accent: PALETTE.sky, hike: "+₹6,000 ↑" },
    { name: "ONEPLUS", t: at(line, "OnePlus", 2.93), x: 52, y: 294, accent: PALETTE.pink, hike: "+₹8,000 ↑" },
    { name: "POCO", t: at(line, "Poco", 3.71), x: 432, y: 294, accent: PALETTE.amber, hike: "+₹5,000 ↑" },
  ];
  const t10k = at(line, "10000", 4.1);
  const tenK = ramp(sceneTime, t10k, 0.45);
  const jumpNum = Math.round(interpolate(tenK, [0, 1], [2500, 10000]));

  return {
    tag: "03 · ब्रांड्स की कीमत बढ़ी",
    tagColor: PALETTE.pink,
    footerLeft: "SAMSUNG · MOTO · ONEPLUS · POCO",
    footerRight: "UP TO ₹10,000 COSTLIER",
    svg: (
      <g>
        {brands.map((b) => {
          const active = ramp(sceneTime, b.t, 0.3);
          return (
            <g key={b.name}>
              <NeonBox
                x={b.x}
                y={b.y}
                w={356}
                h={210}
                rx={26}
                stroke={active > 0.25 ? PALETTE.rose : b.accent}
                fill={active > 0.25 ? "rgba(244, 63, 94, 0.14)" : PALETTE.slateCard}
                glow={neon}
              />
              <text x={b.x + 178} y={b.y + 78} textAnchor="middle" fill={PALETTE.text} fontSize={36} fontWeight={900}>
                {b.name}
              </text>
              <rect
                x={b.x + 56}
                y={b.y + 114}
                width={244}
                height={62}
                rx={16}
                fill="rgba(2, 6, 23, 0.88)"
                stroke={active > 0.25 ? PALETTE.rose : b.accent}
                strokeWidth={2.5}
              />
              <text
                x={b.x + 178}
                y={b.y + 154}
                textAnchor="middle"
                fill={active > 0.25 ? PALETTE.gold : b.accent}
                fontSize={25}
                fontWeight={900}
              >
                {active > 0.25 ? b.hike : "PRICE SURGE ↑"}
              </text>
            </g>
          );
        })}

        {/* Bottom ₹10,000 Surge Banner */}
        <NeonBox
          x={52}
          y={542}
          w={736}
          h={190}
          rx={28}
          stroke={tenK > 0.3 ? PALETTE.rose : PALETTE.pink}
          fill={tenK > 0.3 ? "rgba(244, 63, 94, 0.18)" : PALETTE.slateCard}
          glow={neon}
          strokeWidth={4.5}
        />
        <text x={420} y={606} textAnchor="middle" fill={PALETTE.subtext} fontSize={26} fontWeight={800}>
          PRICE HIKE UP TO
        </text>
        <text x={420} y={692} textAnchor="middle" fill={PALETTE.gold} fontSize={78} fontWeight={900}>
          +₹{jumpNum.toLocaleString("en-IN")} ↑
        </text>
      </g>
    ),
  };
}

/** Scene 3: People assume corporate greed or general inflation. */
function scene03({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tGreed = at(line, "लालच", 2.22);
  const tInfl = at(line, "महंगाई", 3.1);
  const greed = ramp(sceneTime, tGreed, 0.35);
  const infl = ramp(sceneTime, tInfl, 0.35);

  return {
    tag: "04 · लोग क्या सोचते हैं?",
    tagColor: PALETTE.amber,
    footerLeft: "COMMON ASSUMPTIONS",
    footerRight: "GREED OR INFLATION?",
    svg: (
      <g>
        {/* Left Card: Corporate Greed */}
        <NeonBox
          x={48}
          y={65}
          w={352}
          h={470}
          rx={28}
          stroke={greed > 0.3 ? PALETTE.pink : PALETTE.cyan}
          fill={greed > 0.3 ? "rgba(244, 114, 182, 0.14)" : PALETTE.slateCard}
          glow={neon}
        />
        <text x={224} y={125} textAnchor="middle" fill={PALETTE.pink} fontSize={24} fontWeight={900}>
          GUILTY? #1
        </text>
        {/* Coin Stack Graphic */}
        <circle cx={224} cy={235} r={68} fill="#111a2e" stroke={PALETTE.amber} strokeWidth={4} />
        <text x={224} y={258} textAnchor="middle" fill={PALETTE.gold} fontSize={62} fontWeight={900}>
          ₹
        </text>
        <text x={224} y={365} textAnchor="middle" fill={PALETTE.text} fontSize={31} fontWeight={900}>
          कंपनियों का लालच
        </text>
        <rect x={88} y={418} width={272} height={74} rx={16} fill="rgba(2, 6, 23, 0.85)" stroke={PALETTE.pink} strokeWidth={2.5} />
        <text x={224} y={464} textAnchor="middle" fill={PALETTE.pink} fontSize={23} fontWeight={900}>
          HIGH MARGINS?
        </text>

        {/* Center VS Badge */}
        <circle cx={420} cy={300} r={34} fill={PALETTE.slateDark} stroke={PALETTE.gold} strokeWidth={3.5} />
        <text x={420} y={310} textAnchor="middle" fill={PALETTE.gold} fontSize={24} fontWeight={900}>
          OR
        </text>

        {/* Right Card: General Inflation */}
        <NeonBox
          x={440}
          y={65}
          w={352}
          h={470}
          rx={28}
          stroke={infl > 0.3 ? PALETTE.amber : PALETTE.sky}
          fill={infl > 0.3 ? "rgba(251, 191, 36, 0.14)" : PALETTE.slateCard}
          glow={neon}
        />
        <text x={616} y={125} textAnchor="middle" fill={PALETTE.amber} fontSize={24} fontWeight={900}>
          GUILTY? #2
        </text>
        {/* Rising Trend Box Graphic */}
        <rect x={542} y={170} width={148} height={130} rx={22} fill="#111a2e" stroke={PALETTE.amber} strokeWidth={3.5} />
        <polyline
          points="564,272 602,240 628,252 668,198"
          fill="none"
          stroke={PALETTE.gold}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon points="656,196 674,190 672,210" fill={PALETTE.gold} />
        <text x={616} y={365} textAnchor="middle" fill={PALETTE.text} fontSize={31} fontWeight={900}>
          आम महंगाई
        </text>
        <rect x={480} y={418} width={272} height={74} rx={16} fill="rgba(2, 6, 23, 0.85)" stroke={PALETTE.amber} strokeWidth={2.5} />
        <text x={616} y={464} textAnchor="middle" fill={PALETTE.amber} fontSize={23} fontWeight={900}>
          NORMAL INFLATION?
        </text>

        {/* Bottom Myth-Buster Prompt */}
        <NeonBox x={48} y={575} w={744} h={145} rx={24} stroke={PALETTE.cyan} glow={neon} />
        <text x={420} y={638} textAnchor="middle" fill={PALETTE.gold} fontSize={32} fontWeight={900}>
          क्या सच में यही वजह है? 🤔
        </text>
        <text x={420} y={688} textAnchor="middle" fill={PALETTE.cyan} fontSize={24} fontWeight={800}>
          HOLD ON — CHECK INSIDE THE PHONE ↓
        </text>
      </g>
    ),
  };
}

/** Scene 4: Inside the phone — RAM and Processor prices spiked fast. */
function scene04({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tRam = at(line, "RAM", 1.25);
  const tProc = at(line, "Processor", 1.7);
  const tPrice = at(line, "कीमत", 2.59);
  const ramOn = ramp(sceneTime, tRam, 0.35);
  const procOn = ramp(sceneTime, tProc, 0.35);
  const spike = ramp(sceneTime, tPrice, 0.45);

  return {
    tag: "05 · RAM और PROCESSOR की कीमत",
    tagColor: PALETTE.cyan,
    footerLeft: "INTERNAL SILICON COSTS",
    footerRight: "RAM + PROCESSOR SURGING ↑",
    svg: (
      <g>
        {/* Left Phone Motherboard X-Ray */}
        <PhoneFrame x={52} y={55} w={305} h={520} accent={PALETTE.cyan} glow={neon}>
          <text x={204} y={142} textAnchor="middle" fill={PALETTE.slateLight} fontSize={21} fontWeight={800}>
            MOTHERBOARD
          </text>
          {/* RAM block inside phone */}
          <rect
            x={108}
            y={175}
            width={192}
            height={110}
            rx={16}
            fill={ramOn > 0.3 ? "rgba(34, 211, 238, 0.25)" : "#172554"}
            stroke={PALETTE.cyan}
            strokeWidth={3.5}
          />
          <text x={204} y={228} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
            RAM
          </text>
          <text x={204} y={261} textAnchor="middle" fill={PALETTE.cyan} fontSize={20} fontWeight={800}>
            LPDDR5 MEMORY
          </text>
          {/* Processor block inside phone */}
          <rect
            x={108}
            y={325}
            width={192}
            height={150}
            rx={18}
            fill={procOn > 0.3 ? "rgba(244, 114, 182, 0.25)" : "#2e1065"}
            stroke={PALETTE.pink}
            strokeWidth={3.5}
          />
          <text x={204} y={396} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
            PROCESSOR
          </text>
          <text x={204} y={434} textAnchor="middle" fill={PALETTE.pink} fontSize={20} fontWeight={800}>
            MAIN CHIPSET
          </text>
        </PhoneFrame>

        {/* Callout Lines */}
        <line x1={357} y1={225} x2={425} y2={155} stroke={PALETTE.cyan} strokeWidth={4} strokeDasharray="8 6" />
        <line x1={357} y1={395} x2={425} y2={395} stroke={PALETTE.pink} strokeWidth={4} strokeDasharray="8 6" />

        {/* Right Top: RAM Cost Card */}
        <NeonBox
          x={425}
          y={55}
          w={365}
          h={215}
          rx={24}
          stroke={ramOn > 0.3 ? PALETTE.cyan : PALETTE.sky}
          fill={ramOn > 0.3 ? "rgba(34, 211, 238, 0.14)" : PALETTE.slateCard}
          glow={neon}
        />
        <text x={607} y={108} textAnchor="middle" fill={PALETTE.cyan} fontSize={28} fontWeight={900}>
          RAM MEMORY ↑
        </text>
        {/* RAM stick graphic */}
        <rect x={475} y={132} width={264} height={54} rx={10} fill="#111a2e" stroke={PALETTE.cyan} strokeWidth={2.5} />
        {[0, 1, 2, 3].map((idx) => (
          <rect key={idx} x={492 + idx * 60} y={144} width={44} height={30} rx={5} fill={PALETTE.cyan} opacity={0.75} />
        ))}
        <text x={607} y={232} textAnchor="middle" fill={PALETTE.gold} fontSize={25} fontWeight={900}>
          PRICE SPIKE: +45% ↑
        </text>

        {/* Right Middle: Processor Cost Card */}
        <NeonBox
          x={425}
          y={300}
          w={365}
          h={215}
          rx={24}
          stroke={procOn > 0.3 ? PALETTE.pink : PALETTE.violet}
          fill={procOn > 0.3 ? "rgba(244, 114, 182, 0.14)" : PALETTE.slateCard}
          glow={neon}
        />
        <text x={607} y={352} textAnchor="middle" fill={PALETTE.pink} fontSize={28} fontWeight={900}>
          PROCESSOR ↑
        </text>
        <ChipIcon cx={530} cy={432} size={86} stroke={PALETTE.pink} label="SoC" />
        <text x={685} y={422} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
          COST UP
        </text>
        <text x={685} y={462} textAnchor="middle" fill={PALETTE.gold} fontSize={26} fontWeight={900}>
          +35% ↑
        </text>

        {/* Bottom Price Surge Meter */}
        <NeonBox
          x={52}
          y={605}
          w={738}
          h={130}
          rx={24}
          stroke={spike > 0.3 ? PALETTE.rose : PALETTE.amber}
          fill={spike > 0.3 ? "rgba(244, 63, 94, 0.16)" : PALETTE.slateCard}
          glow={neon}
        />
        <text x={421} y={662} textAnchor="middle" fill={PALETTE.gold} fontSize={32} fontWeight={900}>
          दोनों की कीमत तेज़ी से बढ़ी है ↑↑
        </text>
        <text x={421} y={704} textAnchor="middle" fill={PALETTE.subtext} fontSize={23} fontWeight={800}>
          SILICON COMPONENTS COST MORE THAN EVER
        </text>
      </g>
    ),
  };
}

/** Scene 5: Tech reports say chip factories are sending inventory elsewhere. */
function scene05({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tChip = at(line, "Chip", 1.69);
  const tFact = at(line, "फैक्ट्रियां", 1.93);
  const tSend = at(line, "भेज", 4.02);
  const fabOn = ramp(sceneTime, Math.min(tChip, tFact), 0.35);
  const routeOn = ramp(sceneTime, tSend, 0.4);
  const boxShift = (sceneTime * 75) % 85;

  return {
    tag: "06 · चिप फैक्ट्रियां और सप्लाई शिफ्ट",
    tagColor: PALETTE.amber,
    footerLeft: "TECH REPORTS ALERT",
    footerRight: "FACTORY OUTPUT DIVERTED",
    svg: (
      <g>
        {/* Top Tech Report Pill */}
        <NeonBox x={135} y={48} w={570} h={84} rx={20} stroke={PALETTE.cyan} glow={neon} />
        <text x={420} y={100} textAnchor="middle" fill={PALETTE.cyan} fontSize={28} fontWeight={900}>
          TECH REPORTS: SUPPLY SHIFT
        </text>

        {/* Left: Chip Factory Box */}
        <NeonBox
          x={52}
          y={185}
          w={290}
          h={390}
          rx={26}
          stroke={fabOn > 0.3 ? PALETTE.gold : PALETTE.cyan}
          glow={neon}
        />
        {/* Factory Roof Silhouette */}
        <polygon points="88,335 88,265 152,295 152,265 216,295 216,245 306,245 306,335" fill="#172554" stroke={PALETTE.cyan} strokeWidth={3.5} />
        <rect x={88} y={335} width={218} height={115} rx={12} fill="#111a2e" stroke={PALETTE.cyan} strokeWidth={3} />
        <ChipIcon cx={197} cy={392} size={74} stroke={PALETTE.gold} label="FAB" />
        <text x={197} y={512} textAnchor="middle" fill={PALETTE.text} fontSize={27} fontWeight={900}>
          CHIP FACTORY
        </text>
        <text x={197} y={548} textAnchor="middle" fill={PALETTE.amber} fontSize={21} fontWeight={800}>
          चिप फैक्ट्रियां
        </text>

        {/* Top-Right Blocked Path to Phones */}
        <path d="M 342 290 L 478 245" stroke={PALETTE.rose} strokeWidth={6} strokeDasharray="12 10" />
        <NeonBox x={486} y={185} w={302} h={155} rx={24} stroke={PALETTE.rose} fill="rgba(244, 63, 94, 0.14)" glow={neon} />
        <text x={637} y={248} textAnchor="middle" fill={PALETTE.text} fontSize={26} fontWeight={900}>
          PHONE MAKERS
        </text>
        <text x={637} y={295} textAnchor="middle" fill={PALETTE.rose} fontSize={25} fontWeight={900}>
          ✕ CUT BACK
        </text>

        {/* Bottom-Right Active Diverted Route */}
        <path
          d="M 342 440 L 464 480"
          stroke={routeOn > 0.3 ? PALETTE.pink : PALETTE.cyan}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <polygon points="464,465 484,487 455,493" fill={routeOn > 0.3 ? PALETTE.pink : PALETTE.cyan} />
        {/* Moving silicon crate */}
        <rect
          x={356 + boxShift}
          y={434 + boxShift * 0.32}
          width={28}
          height={22}
          rx={6}
          fill={PALETTE.gold}
          stroke="#0f172a"
          strokeWidth={2}
        />

        <NeonBox
          x={486}
          y={395}
          w={302}
          h={180}
          rx={24}
          stroke={routeOn > 0.3 ? PALETTE.pink : PALETTE.cyan}
          fill={routeOn > 0.3 ? "rgba(244, 114, 182, 0.16)" : PALETTE.slateCard}
          glow={neon}
        />
        <text x={637} y={462} textAnchor="middle" fill={PALETTE.pink} fontSize={26} fontWeight={900}>
          कहीं और →
        </text>
        <text x={637} y={508} textAnchor="middle" fill={PALETTE.gold} fontSize={32} fontWeight={900}>
          NEW BUYER ???
        </text>

        {/* Bottom Summary */}
        <NeonBox x={52} y={615} w={736} h={115} rx={22} stroke={PALETTE.amber} glow={neon} />
        <text x={420} y={684} textAnchor="middle" fill={PALETTE.text} fontSize={29} fontWeight={900}>
          अपना माल दूसरी जगह भेज रही हैं →
        </text>
      </g>
    ),
  };
}

/** Scene 6: That destination is massive AI Data Centers needing millions of chips. */
function scene06({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tAi = at(line, "AI", 1.01);
  const tDc = at(line, "Data Centers", 1.28);
  const tChips = at(line, "Chips", 3.39);
  const dcOn = ramp(sceneTime, Math.min(tAi, tDc), 0.35);
  const chipSurge = ramp(sceneTime, tChips, 0.4);
  const flow = (sceneTime * 90) % 70;

  return {
    tag: "07 · बड़े AI DATA CENTERS",
    tagColor: PALETTE.pink,
    footerLeft: "MASSIVE AI CLUSTERS",
    footerRight: "लाखों CHIPS की ज़रूरत",
    svg: (
      <g>
        {/* Center Giant AI Data Center Complex */}
        <NeonBox
          x={205}
          y={54}
          w={430}
          h={465}
          rx={30}
          stroke={dcOn > 0.3 ? PALETTE.pink : PALETTE.cyan}
          fill="#0a1122"
          glow={neon}
          strokeWidth={4.5}
        />
        <rect x={285} y={84} width={270} height={64} rx={16} fill="rgba(244, 114, 182, 0.2)" stroke={PALETTE.pink} strokeWidth={3} />
        <text x={420} y={126} textAnchor="middle" fill={PALETTE.gold} fontSize={28} fontWeight={900}>
          AI DATA CENTERS
        </text>

        {/* 3 Glowing Server Racks */}
        {[240, 368, 496].map((rx, rackIdx) => (
          <g key={rx}>
            <rect x={rx} y={176} width={104} height={295} rx={14} fill="#111b33" stroke={PALETTE.cyan} strokeWidth={2.5} />
            {[0, 1, 2, 3, 4].map((slot) => {
              const ledOn = ((Math.floor(sceneTime * 4) + rackIdx + slot) % 3) === 0;
              return (
                <g key={slot}>
                  <rect x={rx + 12} y={196 + slot * 52} width={80} height={34} rx={6} fill="#1e293b" />
                  <circle cx={rx + 28} cy={213 + slot * 52} r={5} fill={ledOn ? PALETTE.pink : PALETTE.cyan} />
                  <rect x={rx + 42} y={209 + slot * 52} width={38} height={8} rx={4} fill={PALETTE.slateLight} opacity={0.5} />
                </g>
              );
            })}
          </g>
        ))}

        {/* Incoming Chip Streams Left & Right */}
        {[230, 355].map((cy, idx) => (
          <g key={idx}>
            <line x1={48} y1={cy} x2={200} y2={cy} stroke={PALETTE.cyan} strokeWidth={5} strokeDasharray="10 8" strokeDashoffset={-flow} />
            <ChipIcon cx={108} cy={cy} size={76} stroke={PALETTE.cyan} label="CHIP" />
            <line x1={792} y1={cy} x2={640} y2={cy} stroke={PALETTE.pink} strokeWidth={5} strokeDasharray="10 8" strokeDashoffset={-flow} />
            <ChipIcon cx={732} cy={cy} size={76} stroke={PALETTE.pink} label="CHIP" />
          </g>
        ))}

        {/* Bottom Demand Counter Card */}
        <NeonBox
          x={68}
          y={558}
          w={704}
          h={176}
          rx={26}
          stroke={chipSurge > 0.3 ? PALETTE.gold : PALETTE.cyan}
          fill={chipSurge > 0.3 ? "rgba(251, 191, 36, 0.14)" : PALETTE.slateCard}
          glow={neon}
          strokeWidth={4}
        />
        <text x={420} y={622} textAnchor="middle" fill={PALETTE.text} fontSize={30} fontWeight={900}>
          जिन्हें चाहिए लाखों CHIPS
        </text>
        <text x={420} y={692} textAnchor="middle" fill={PALETTE.gold} fontSize={46} fontWeight={900}>
          1,000,000+ CHIPS
        </text>
      </g>
    ),
  };
}

/** Scene 7: When factories make RAM for AI, smartphone supply drops. */
function scene07({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tAi = at(line, "AI", 1.13);
  const tRam = at(line, "RAM", 1.82);
  const tSupply = at(line, "सप्लाई", 3.38);
  const tDrop = at(line, "घट", 3.89);
  const aiShift = ramp(sceneTime, Math.min(tAi, tRam), 0.45);
  const drop = ramp(sceneTime, Math.min(tSupply, tDrop), 0.5);
  const aiPct = Math.round(interpolate(aiShift, [0, 1], [55, 80]));
  const phonePct = 100 - aiPct;
  const phoneBarW = Math.round((phonePct / 100) * 268);

  return {
    tag: "08 · AI बनाम फोन सप्लाई",
    tagColor: PALETTE.cyan,
    footerLeft: `AI SHARE: ${aiPct}%`,
    footerRight: `PHONE SUPPLY: ${phonePct}% ↓`,
    svg: (
      <g>
        {/* Top Factory Source Bar */}
        <NeonBox x={135} y={50} w={570} h={108} rx={22} stroke={PALETTE.cyan} glow={neon} />
        <text x={420} y={98} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
          TOTAL RAM PRODUCTION (100%)
        </text>
        <text x={420} y={136} textAnchor="middle" fill={PALETTE.cyan} fontSize={21} fontWeight={800}>
          LIMITED GLOBAL WAFER CAPACITY
        </text>

        {/* Split Connector Lines */}
        <path d="M 320 158 L 225 238" stroke={PALETTE.pink} strokeWidth={12} strokeLinecap="round" />
        <path d="M 520 158 L 615 238" stroke={PALETTE.amber} strokeWidth={5} strokeLinecap="round" />

        {/* Left Card: AI RAM Priority */}
        <NeonBox
          x={48}
          y={238}
          w={352}
          h={330}
          rx={26}
          stroke={PALETTE.pink}
          fill="rgba(244, 114, 182, 0.14)"
          glow={neon}
          strokeWidth={4}
        />
        <text x={224} y={295} textAnchor="middle" fill={PALETTE.pink} fontSize={28} fontWeight={900}>
          AI DATA CENTERS
        </text>
        <text x={224} y={388} textAnchor="middle" fill={PALETTE.gold} fontSize={74} fontWeight={900}>
          {aiPct}%
        </text>
        <rect x={84} y={435} width={280} height={38} rx={12} fill="#111a2e" stroke={PALETTE.pink} strokeWidth={2.5} />
        <rect x={90} y={441} width={Math.round((aiPct / 100) * 268)} height={26} rx={8} fill={PALETTE.pink} />
        <text x={224} y={528} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
          HIGH-PROFIT AI RAM ↑
        </text>

        {/* Right Card: Phone Supply Shrinking */}
        <NeonBox
          x={440}
          y={238}
          w={352}
          h={330}
          rx={26}
          stroke={drop > 0.3 ? PALETTE.rose : PALETTE.sky}
          fill={drop > 0.3 ? "rgba(244, 63, 94, 0.14)" : PALETTE.slateCard}
          glow={neon}
          strokeWidth={4}
        />
        <text x={616} y={295} textAnchor="middle" fill={PALETTE.sky} fontSize={28} fontWeight={900}>
          SMARTPHONES
        </text>
        <text x={616} y={388} textAnchor="middle" fill={drop > 0.3 ? PALETTE.rose : PALETTE.sky} fontSize={74} fontWeight={900}>
          {phonePct}%
        </text>
        <rect x={476} y={435} width={280} height={38} rx={12} fill="#111a2e" stroke={PALETTE.rose} strokeWidth={2.5} />
        <rect x={482} y={441} width={phoneBarW} height={26} rx={8} fill={PALETTE.rose} />
        <text x={616} y={528} textAnchor="middle" fill={PALETTE.rose} fontSize={24} fontWeight={900}>
          सप्लाई घट जाती है ↓
        </text>

        {/* Bottom Explanation */}
        <NeonBox x={48} y={605} w={744} h={125} rx={24} stroke={PALETTE.cyan} glow={neon} />
        <text x={420} y={660} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
          कम सप्लाई = महंगे चिप्स = कम फोन स्टॉक
        </text>
        <text x={420} y={702} textAnchor="middle" fill={PALETTE.amber} fontSize={22} fontWeight={800}>
          FACTORIES PRIORITIZE AI SERVERS FIRST
        </text>
      </g>
    ),
  };
}

/** Scene 8: As supply drops, hardware gets costly and your bill climbs. */
function scene08({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tHw = at(line, "Hardware", 1.07);
  const tCost = at(line, "महंगा", 1.87);
  const tBill = at(line, "बिल", 3.04);
  const hwOn = ramp(sceneTime, Math.min(tHw, tCost), 0.35);
  const billOn = ramp(sceneTime, tBill, 0.45);
  const totalBill = Math.round(interpolate(billOn, [0, 1], [19999, 29999]));

  return {
    tag: "09 · हार्डवेयर महंगा -> आपका बिल बढ़ा",
    tagColor: PALETTE.rose,
    footerLeft: "SUPPLY CRUNCH CHAIN",
    footerRight: `BILL: ₹${totalBill.toLocaleString("en-IN")} ↑`,
    svg: (
      <g>
        {/* Top Domino Chain: 3 Horizontal Step Cards */}
        {[
          { x: 46, title: "1. SUPPLY ↓", sub: "सप्लाई घटी", c: PALETTE.amber, active: true },
          { x: 306, title: "2. HARDWARE ↑", sub: "हार्डवेयर महंगा", c: PALETTE.pink, active: hwOn > 0.25 },
          { x: 566, title: "3. BILL ↑", sub: "बिल बढ़ता है", c: PALETTE.rose, active: billOn > 0.25 },
        ].map((step, i) => (
          <g key={step.title}>
            <NeonBox
              x={step.x}
              y={54}
              w={228}
              h={165}
              rx={22}
              stroke={step.active ? step.c : PALETTE.slateBorder}
              fill={step.active ? "rgba(244, 63, 94, 0.14)" : PALETTE.slateCard}
              glow={neon}
            />
            <text x={step.x + 114} y={118} textAnchor="middle" fill={step.c} fontSize={20} fontWeight={900}>
              {step.title}
            </text>
            <text x={step.x + 114} y={168} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={800}>
              {step.sub}
            </text>
            {i < 2 ? (
              <polygon points={`${step.x + 237},122 ${step.x + 251},136 ${step.x + 237},150`} fill={PALETTE.gold} />
            ) : null}
          </g>
        ))}

        {/* Hero Customer Bill Receipt Card */}
        <NeonBox
          x={110}
          y={258}
          w={620}
          h={478}
          rx={28}
          stroke={billOn > 0.3 ? PALETTE.rose : PALETTE.cyan}
          fill="#0b1325"
          glow={neon}
          strokeWidth={4.5}
        />
        <text x={420} y={318} textAnchor="middle" fill={PALETTE.cyan} fontSize={28} fontWeight={900}>
          SMARTPHONE INVOICE · आपका बिल
        </text>
        <line x1={150} y1={345} x2={690} y2={345} stroke={PALETTE.slateBorder} strokeWidth={2.5} />

        {/* Line Items */}
        <text x={155} y={405} fill={PALETTE.subtext} fontSize={24} fontWeight={800}>
          BASE PHONE HARDWARE
        </text>
        <text x={685} y={405} textAnchor="end" fill={PALETTE.text} fontSize={25} fontWeight={900}>
          ₹19,999
        </text>

        <text x={155} y={465} fill={PALETTE.pink} fontSize={24} fontWeight={800}>
          RAM + CHIP SURGE
        </text>
        <text x={685} y={465} textAnchor="end" fill={PALETTE.gold} fontSize={25} fontWeight={900}>
          +₹10,000 ↑
        </text>

        <line x1={150} y1={505} x2={690} y2={505} stroke={PALETTE.slateBorder} strokeWidth={2.5} strokeDasharray="8 8" />

        {/* Total Highlight */}
        <rect
          x={150}
          y={535}
          width={540}
          height={155}
          rx={22}
          fill={billOn > 0.3 ? "rgba(244, 63, 94, 0.2)" : "rgba(34, 211, 238, 0.1)"}
          stroke={billOn > 0.3 ? PALETTE.rose : PALETTE.amber}
          strokeWidth={3.5}
        />
        <text x={420} y={586} textAnchor="middle" fill={PALETTE.subtext} fontSize={24} fontWeight={800}>
          FINAL CHECKOUT BILL
        </text>
        <text x={420} y={662} textAnchor="middle" fill={PALETTE.gold} fontSize={64} fontWeight={900}>
          ₹{totalBill.toLocaleString("en-IN")}
        </text>
      </g>
    ),
  };
}

/** Scene 9: Most people don't know the real game is hidden right here. */
function scene09({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tReal = at(line, "असली", 2.18);
  const tGame = at(line, "खेल", 2.49);
  const tHidden = at(line, "छुपा", 3.04);
  const reveal = ramp(sceneTime, Math.min(tReal, tGame), 0.45);
  const lockPulse = ramp(sceneTime, tHidden, 0.35);

  return {
    tag: "10 · असली खेल यहीं छुपा है",
    tagColor: PALETTE.violet,
    footerLeft: "SURFACE vs REALITY",
    footerRight: "THE HIDDEN AI ENGINE",
    svg: (
      <g>
        {/* Top Visible Surface Layer */}
        <NeonBox x={64} y={54} w={712} h={205} rx={26} stroke={PALETTE.sky} glow={neon} />
        <text x={420} y={108} textAnchor="middle" fill={PALETTE.sky} fontSize={25} fontWeight={900}>
          WHAT BUYERS SEE (ऊपर से)
        </text>
        <rect x={110} y={135} width={620} height={88} rx={18} fill="#111a2e" stroke={PALETTE.slateBorder} strokeWidth={2.5} />
        <text x={420} y={190} textAnchor="middle" fill={PALETTE.text} fontSize={30} fontWeight={900}>
          "बस फोन ₹10,000 महंगा हो गया"
        </text>

        {/* Waterline Divider */}
        <line x1={48} y1={302} x2={792} y2={302} stroke={PALETTE.cyan} strokeWidth={4} strokeDasharray="16 12" />
        <rect x={285} y={278} width={270} height={46} rx={14} fill={PALETTE.slateDark} stroke={PALETTE.cyan} strokeWidth={3} />
        <text x={420} y={309} textAnchor="middle" fill={PALETTE.cyan} fontSize={22} fontWeight={900}>
          HIDDEN REALITY ↓
        </text>

        {/* Deep Hidden Truth Vault */}
        <NeonBox
          x={64}
          y={355}
          w={712}
          h={375}
          rx={30}
          stroke={reveal > 0.3 ? PALETTE.pink : PALETTE.violet}
          fill={reveal > 0.3 ? "rgba(244, 114, 182, 0.14)" : "#0b1224"}
          glow={neon}
          strokeWidth={4.5}
        />
        <text x={420} y={422} textAnchor="middle" fill={PALETTE.gold} fontSize={36} fontWeight={900}>
          असली खेल यहीं छुपा है ⚡
        </text>

        {/* 3 Hidden Engine Nodes */}
        {[
          { x: 96, title: "AI BOOM", sub: "Massive demand", c: PALETTE.pink },
          { x: 324, title: "FAB SHIFT", sub: "Wafer priority", c: PALETTE.cyan },
          { x: 552, title: "RAM HIKE", sub: "Phone cost ↑", c: PALETTE.amber },
        ].map((node, i) => (
          <g key={node.title} opacity={0.7 + 0.3 * Math.max(reveal, lockPulse)}>
            <rect x={node.x} y={468} width={192} height={165} rx={22} fill="#111a2e" stroke={node.c} strokeWidth={3.5} />
            <text x={node.x + 96} y={534} textAnchor="middle" fill={node.c} fontSize={25} fontWeight={900}>
              {node.title}
            </text>
            <text x={node.x + 96} y={584} textAnchor="middle" fill={PALETTE.subtext} fontSize={19} fontWeight={800}>
              {node.sub}
            </text>
            {i < 2 ? <polygon points={`${node.x + 202},538 ${node.x + 218},550 ${node.x + 202},562`} fill={PALETTE.gold} /> : null}
          </g>
        ))}

        <text x={420} y={692} textAnchor="middle" fill={PALETTE.subtext} fontSize={23} fontWeight={800}>
          HIDDEN SUPPLY CHAIN BEHIND YOUR PHONE PRICE
        </text>
      </g>
    ),
  };
}

/** Scene 10: The AI race made even budget phones expensive. */
function scene10({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tRace = at(line, "दौड़", 0.62);
  const tBudget = at(line, "Budget", 1.51);
  const tCostly = at(line, "महंगा", 2.75);
  const raceProg = ramp(sceneTime, tRace, 0.45);
  const budgetHit = ramp(sceneTime, tBudget, 0.35);
  const priceUp = ramp(sceneTime, tCostly, 0.4);
  const budgetPrice = Math.round(interpolate(priceUp, [0, 1], [12999, 17999]));

  return {
    tag: "11 · BUDGET फोन भी महंगे हुए",
    tagColor: PALETTE.pink,
    footerLeft: "AI ARMS RACE IMPACT",
    footerRight: "BUDGET SEGMENT HIT ↑",
    svg: (
      <g>
        {/* Top AI Race Track */}
        <NeonBox x={56} y={54} w={728} h={195} rx={26} stroke={PALETTE.pink} glow={neon} />
        <text x={420} y={108} textAnchor="middle" fill={PALETTE.pink} fontSize={30} fontWeight={900}>
          AI की तेज़ दौड़ (AI ARMS RACE)
        </text>
        <rect x={100} y={136} width={640} height={36} rx={18} fill="#111a2e" stroke={PALETTE.cyan} strokeWidth={2.5} />
        <rect x={106} y={142} width={Math.round(280 + raceProg * 348)} height={24} rx={12} fill={PALETTE.pink} />
        <text x={420} y={214} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={800}>
          EVERY TECH GIANT COMPETING FOR SILICON CHIPS
        </text>

        {/* Downward Impact Arrows */}
        {[240, 420, 600].map((ax) => (
          <g key={ax}>
            <line x1={ax} y1={255} x2={ax} y2={330} stroke={PALETTE.amber} strokeWidth={6} />
            <polygon points={`${ax - 12},322 ${ax + 12},322 ${ax},344`} fill={PALETTE.amber} />
          </g>
        ))}

        {/* Budget Phone Card Hit */}
        <NeonBox
          x={56}
          y={355}
          w={728}
          h={375}
          rx={30}
          stroke={priceUp > 0.3 ? PALETTE.rose : PALETTE.emerald}
          fill={priceUp > 0.3 ? "rgba(244, 63, 94, 0.14)" : PALETTE.slateCard}
          glow={neon}
          strokeWidth={4.5}
        />
        <PhoneFrame x={100} y={392} w={205} h={302} accent={priceUp > 0.3 ? PALETTE.rose : PALETTE.emerald} glow={false}>
          <text x={202} y={482} textAnchor="middle" fill={PALETTE.text} fontSize={23} fontWeight={900}>
            BUDGET
          </text>
          <text x={202} y={518} textAnchor="middle" fill={PALETTE.cyan} fontSize={22} fontWeight={900}>
            PHONE
          </text>
          <rect x={128} y={554} width={148} height={60} rx={14} fill="rgba(2, 6, 23, 0.9)" stroke={PALETTE.gold} strokeWidth={2.5} />
          <text x={202} y={593} textAnchor="middle" fill={PALETTE.gold} fontSize={24} fontWeight={900}>
            ₹{budgetPrice.toLocaleString("en-IN")}
          </text>
        </PhoneFrame>

        {/* Right Side Breakdown */}
        <text x={535} y={445} textAnchor="middle" fill={budgetHit > 0.3 ? PALETTE.gold : PALETTE.emerald} fontSize={32} fontWeight={900}>
          बजट फोन सेगमेंट
        </text>
        <text x={535} y={492} textAnchor="middle" fill={PALETTE.subtext} fontSize={24} fontWeight={800}>
          ₹12,000 - ₹18,000 PHONES
        </text>

        <rect
          x={350}
          y={530}
          width={385}
          height={140}
          rx={22}
          fill="rgba(2, 6, 23, 0.88)"
          stroke={priceUp > 0.3 ? PALETTE.rose : PALETTE.amber}
          strokeWidth={3.5}
        />
        <text x={542} y={588} textAnchor="middle" fill={PALETTE.rose} fontSize={32} fontWeight={900}>
          भी महंगा कर दिया ↑
        </text>
        <text x={542} y={634} textAnchor="middle" fill={PALETTE.gold} fontSize={21} fontWeight={800}>
          +₹3,000 TO ₹5,000 HIGHER
        </text>
      </g>
    ),
  };
}

/** Scene 11: Tip — Check last year's discounted phones before buying a new model. */
function scene11({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tModel = at(line, "Model", 0.67);
  const tPrev = at(line, "पिछले", 1.84);
  const tDisc = at(line, "Discount", 2.68);
  const newWarn = ramp(sceneTime, tModel, 0.35);
  const prevOn = ramp(sceneTime, tPrev, 0.35);
  const discOn = ramp(sceneTime, tDisc, 0.4);

  return {
    tag: "12 · स्मार्ट खरीदारी की टिप",
    tagColor: PALETTE.emerald,
    footerLeft: "SMART BUYER STRATEGY",
    footerRight: "CHECK DISCOUNTED MODELS ✓",
    svg: (
      <g>
        {/* Left Option: New Model (Expensive) */}
        <NeonBox
          x={48}
          y={68}
          w={348}
          h={495}
          rx={28}
          stroke={newWarn > 0.3 ? PALETTE.rose : PALETTE.slateBorder}
          fill="rgba(244, 63, 94, 0.1)"
          glow={false}
        />
        <text x={222} y={132} textAnchor="middle" fill={PALETTE.rose} fontSize={26} fontWeight={900}>
          NEW 2026 MODEL
        </text>
        <PhoneFrame x={135} y={165} w={174} h={245} accent={PALETTE.rose} glow={false}>
          <text x={222} y={272} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
            NEW
          </text>
          <text x={222} y={310} textAnchor="middle" fill={PALETTE.rose} fontSize={24} fontWeight={900}>
            HIGH MRP
          </text>
        </PhoneFrame>
        <rect x={78} y={445} width={288} height={82} rx={18} fill="rgba(2, 6, 23, 0.88)" stroke={PALETTE.rose} strokeWidth={3} />
        <text x={222} y={495} textAnchor="middle" fill={PALETTE.rose} fontSize={23} fontWeight={900}>
          ✕ +₹10,000 EXTRA
        </text>

        {/* Right Option: Last Year's Discounted Phone (Smart Pick) */}
        <NeonBox
          x={436}
          y={54}
          w={356}
          h={524}
          rx={28}
          stroke={discOn > 0.25 ? PALETTE.emerald : PALETTE.cyan}
          fill={prevOn > 0.25 ? "rgba(74, 222, 128, 0.14)" : PALETTE.slateCard}
          glow={neon}
          strokeWidth={4.5}
        />
        <rect x={496} y={84} width={236} height={42} rx={12} fill={PALETTE.emerald} />
        <text x={614} y={113} textAnchor="middle" fill="#052e16" fontSize={22} fontWeight={900}>
          ✓ SMART CHOICE
        </text>
        <text x={614} y={168} textAnchor="middle" fill={PALETTE.text} fontSize={25} fontWeight={900}>
          पिछले साल का मॉडल
        </text>
        <PhoneFrame x={527} y={192} w={174} h={235} accent={PALETTE.emerald} glow={neon}>
          <text x={614} y={292} textAnchor="middle" fill={PALETTE.emerald} fontSize={24} fontWeight={900}>
            SAME
          </text>
          <text x={614} y={326} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={900}>
            POWER
          </text>
        </PhoneFrame>
        <rect x={460} y={454} width={308} height={92} rx={18} fill="rgba(2, 6, 23, 0.92)" stroke={PALETTE.gold} strokeWidth={3.5} />
        <text x={614} y={494} textAnchor="middle" fill={PALETTE.gold} fontSize={27} fontWeight={900}>
          BIG DISCOUNT!
        </text>
        <text x={614} y={530} textAnchor="middle" fill={PALETTE.emerald} fontSize={21} fontWeight={800}>
          SAVE UP TO ₹10,000
        </text>

        {/* Bottom Tip Banner */}
        <NeonBox x={48} y={605} w={744} h={125} rx={24} stroke={PALETTE.emerald} glow={neon} />
        <text x={420} y={662} textAnchor="middle" fill={PALETTE.gold} fontSize={30} fontWeight={900}>
          डिस्काउंट वाले पिछले साल के फोन ज़रूर देखें ✓
        </text>
        <text x={420} y={702} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={800}>
          GREAT SPECS · LOWER PRE-HIKE STOCK PRICE
        </text>
      </g>
    ),
  };
}

/** Scene 12: Outro Loop — Next time you open a shopping app, remember... */
function scene12({ line, sceneTime, neon }: SceneCtx): SceneVisual {
  const tShop = at(line, "Shopping", 1.08);
  const tRemember = at(line, "याद", 2.54);
  const shopOn = ramp(sceneTime, tShop, 0.35);
  const remOn = ramp(sceneTime, tRemember, 0.35);

  return {
    tag: "13 · अगली बार याद रखिए...",
    tagColor: PALETTE.gold,
    footerLeft: "AI → CHIPS → PHONE BILL",
    footerRight: "NEXT TIME YOU SHOP →",
    svg: (
      <g>
        {/* Left: Shopping App Icon Phone */}
        <PhoneFrame x={56} y={74} w={290} h={520} accent={shopOn > 0.3 ? PALETTE.cyan : PALETTE.sky} glow={neon}>
          <rect x={114} y={188} width={174} height={150} rx={32} fill="rgba(34, 211, 238, 0.18)" stroke={PALETTE.cyan} strokeWidth={4} />
          <text x={201} y={256} textAnchor="middle" fill={PALETTE.gold} fontSize={24} fontWeight={900}>
            SHOPPING
          </text>
          <text x={201} y={294} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
            APP
          </text>
          <rect x={100} y={385} width={202} height={74} rx={16} fill="#0b1325" stroke={PALETTE.pink} strokeWidth={3} />
          <text x={201} y={430} textAnchor="middle" fill={PALETTE.pink} fontSize={24} fontWeight={900}>
            OPEN APP →
          </text>
        </PhoneFrame>

        {/* Right: 3-Step Summary Recall Cards */}
        {[
          { y: 74, title: "1. AI DATA CENTERS", sub: "लाखों चिप्स की मांग", c: PALETTE.pink },
          { y: 254, title: "2. RAM & CHIP SHORTAGE", sub: "फोन सप्लाई घट गई", c: PALETTE.cyan },
          { y: 434, title: "3. +₹10,000 HIKE", sub: "चेक करें डिस्काउंट मॉडल", c: PALETTE.emerald },
        ].map((card) => (
          <g key={card.title}>
            <NeonBox x={386} y={card.y} w={398} h={155} rx={24} stroke={card.c} glow={neon} />
            <text x={585} y={card.y + 66} textAnchor="middle" fill={card.c} fontSize={24} fontWeight={900}>
              {card.title}
            </text>
            <text x={585} y={card.y + 114} textAnchor="middle" fill={PALETTE.text} fontSize={25} fontWeight={800}>
              {card.sub}
            </text>
          </g>
        ))}

        {/* Bottom Loop Hook Card */}
        <NeonBox
          x={56}
          y={625}
          w={728}
          h={115}
          rx={24}
          stroke={remOn > 0.3 ? PALETTE.gold : PALETTE.cyan}
          fill={remOn > 0.3 ? "rgba(253, 224, 71, 0.14)" : PALETTE.slateCard}
          glow={neon}
          strokeWidth={4}
        />
        <text x={420} y={696} textAnchor="middle" fill={PALETTE.gold} fontSize={34} fontWeight={900}>
          तो याद रखिए कि... →
        </text>
      </g>
    ),
  };
}

const SCENE_BUILDERS: Array<(ctx: SceneCtx) => SceneVisual> = [
  scene00,
  scene01,
  scene02,
  scene03,
  scene04,
  scene05,
  scene06,
  scene07,
  scene08,
  scene09,
  scene10,
  scene11,
  scene12,
];

export const EpisodeE04: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
  const { fps } = useVideoConfig();

  return (
    <SceneShell
      episode={episode}
      script={script}
      timing={timing}
      flags={flags}
      audioFile={`audio/${episode}-mix.wav`}
      renderScene={({ lineIndex, line, sceneTime, neon }) => {
        const enter = spring({
          frame: Math.max(0, Math.round((sceneTime - 0.05) * fps)),
          fps,
          config: { damping: 16, stiffness: 140 },
        });
        const builder = SCENE_BUILDERS[lineIndex] || SCENE_BUILDERS[SCENE_BUILDERS.length - 1];
        const visual = builder({ line, sceneTime, neon });

        return (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              transform: `scale(${0.97 + 0.03 * enter})`,
              opacity: 0.9 + 0.1 * enter,
            }}
          >
            {/* Top Scene Header Pill */}
            <div
              style={{
                flexShrink: 0,
                padding: "12px 30px",
                borderRadius: 18,
                border: `2.5px solid ${visual.tagColor}`,
                backgroundColor: "rgba(2, 6, 23, 0.88)",
                boxShadow: neon ? `0 0 22px ${visual.tagColor}33` : undefined,
                fontSize: 30,
                fontWeight: 900,
                letterSpacing: "0.03em",
                color: visual.tagColor,
              }}
            >
              {visual.tag}
            </div>

            {/* Central Safe Diagram Stage (strictly above y = 1380) */}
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
                style={{ width: "100%", height: "100%", display: "block", fontFamily: SVG_FONT }}
              >
                {visual.svg}
              </svg>
            </div>

            {/* Bottom Safe Status Strip (strictly inside stage above y = 1380) */}
            <div
              style={{
                flexShrink: 0,
                boxSizing: "border-box",
                width: "100%",
                padding: "13px 24px",
                borderRadius: 16,
                backgroundColor: "rgba(2, 6, 23, 0.84)",
                border: `1.5px solid ${neon ? "rgba(34, 211, 238, 0.35)" : "rgba(148, 163, 184, 0.28)"}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                fontSize: 22,
                fontWeight: 800,
                color: PALETTE.subtext,
              }}
            >
              <span style={{ whiteSpace: "nowrap" }}>{visual.footerLeft}</span>
              <span style={{ color: visual.tagColor, whiteSpace: "nowrap" }}>{visual.footerRight}</span>
            </div>
          </div>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e04",
  component: EpisodeE04,
  flags: { neon: true },
};

export default def;
