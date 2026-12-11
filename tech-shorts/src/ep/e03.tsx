import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const NEON = {
  cyan: "#22d3ee",
  sky: "#38bdf8",
  pink: "#f472b6",
  rose: "#fb7185",
  crimson: "#f43f5e",
  violet: "#a78bfa",
  emerald: "#4ade80",
  amber: "#fbbf24",
  gold: "#fde047",
  panel: "#091022",
  panelAlt: "#0f172a",
  card: "#131e36",
  borderMuted: "#334155",
  text: "#f8fafc",
  subtext: "#cbd5e1",
  muted: "#94a3b8",
};

function ramp(t: number, start: number, dur = 0.35): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

function GlowRect({
  x,
  y,
  w,
  h,
  rx = 24,
  stroke,
  fill = NEON.panel,
  strokeWidth = 3.5,
  glow = true,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  stroke: string;
  fill?: string;
  strokeWidth?: number;
  glow?: boolean;
  opacity?: number;
}) {
  return (
    <g opacity={opacity}>
      {glow ? (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={rx}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth + 8}
          opacity={0.18}
        />
      ) : null}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    </g>
  );
}

function PhoneFrame({
  x,
  y,
  w,
  h,
  accent,
  badge,
  badgeColor = NEON.cyan,
  priceText,
  priceColor = NEON.gold,
  subLabel,
  pulse = 0,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  badge?: string;
  badgeColor?: string;
  priceText?: string;
  priceColor?: string;
  subLabel?: string;
  pulse?: number;
}) {
  const pad = 18;
  const sx = x + pad;
  const sy = y + 48;
  const sw = w - pad * 2;
  const sh = h - 72;

  return (
    <g>
      <GlowRect x={x} y={y} w={w} h={h} rx={38} stroke={accent} fill="#070d1d" strokeWidth={5} />
      <rect x={x + w / 2 - 44} y={y + 18} width={88} height={10} rx={5} fill="#334155" />
      <rect x={sx} y={sy} width={sw} height={sh} rx={22} fill="#101a31" stroke="#293548" strokeWidth={2} />

      {/* Decorative app skeleton header */}
      <rect x={sx + 20} y={sy + 24} width={sw - 40} height={44} rx={12} fill="#182544" stroke="#334155" strokeWidth={2} />
      <circle cx={sx + 44} cy={sy + 46} r={10} fill={accent} opacity={0.85} />
      <rect x={sx + 66} y={sy + 39} width={sw - 108} height={14} rx={7} fill="#334155" />

      {/* Center phone product hero tile */}
      <rect
        x={sx + 22}
        y={sy + 90}
        width={sw - 44}
        height={sh - 216}
        rx={20}
        fill="#0b1326"
        stroke={accent}
        strokeWidth={2.5}
        opacity={0.95}
      />
      {/* Mini phone silhouette inside screen */}
      <rect
        x={x + w / 2 - 48}
        y={sy + 114}
        width={96}
        height={166}
        rx={18}
        fill="#16233f"
        stroke={accent}
        strokeWidth={3}
      />
      <rect x={x + w / 2 - 36} y={sy + 128} width={72} height={124} rx={10} fill="#1e325c" />
      <circle
        cx={x + w / 2}
        cy={sy + 188}
        r={24 + pulse * 10}
        fill="none"
        stroke={accent}
        strokeWidth={2.5}
        opacity={0.7 - pulse * 0.4}
      />

      {priceText ? (
        <text
          x={x + w / 2}
          y={sy + sh - 144}
          textAnchor="middle"
          fill={priceColor}
          fontSize={38}
          fontWeight={900}
        >
          {priceText}
        </text>
      ) : null}

      {subLabel ? (
        <text
          x={x + w / 2}
          y={sy + sh - 90}
          textAnchor="middle"
          fill={NEON.subtext}
          fontSize={21}
          fontWeight={800}
        >
          {subLabel}
        </text>
      ) : null}

      {badge ? (
        <g>
          <rect
            x={sx + 18}
            y={sy + sh - 70}
            width={sw - 36}
            height={50}
            rx={14}
            fill="rgba(7, 13, 29, 0.94)"
            stroke={badgeColor}
            strokeWidth={2.5}
          />
          <text
            x={x + w / 2}
            y={sy + sh - 37}
            textAnchor="middle"
            fill={badgeColor}
            fontSize={22}
            fontWeight={900}
          >
            {badge}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function ChipIcon({
  cx,
  cy,
  size = 90,
  stroke = NEON.cyan,
  label = "CHIP",
  sub = "",
}: {
  cx: number;
  cy: number;
  size?: number;
  stroke?: string;
  label?: string;
  sub?: string;
}) {
  const half = size / 2;
  const pins = [-0.6, -0.2, 0.2, 0.6];
  return (
    <g>
      {pins.map((p, idx) => (
        <g key={idx}>
          <rect x={cx + p * half - 4} y={cy - half - 14} width={8} height={14} rx={2} fill={NEON.amber} />
          <rect x={cx + p * half - 4} y={cy + half} width={8} height={14} rx={2} fill={NEON.amber} />
          <rect x={cx - half - 14} y={cy + p * half - 4} width={14} height={8} rx={2} fill={NEON.amber} />
          <rect x={cx + half} y={cy + p * half - 4} width={14} height={8} rx={2} fill={NEON.amber} />
        </g>
      ))}
      <GlowRect x={cx - half} y={cy - half} w={size} h={size} rx={16} stroke={stroke} fill="#0c152b" strokeWidth={3.5} />
      <rect
        x={cx - half + 12}
        y={cy - half + 12}
        width={size - 24}
        height={size - 24}
        rx={10}
        fill="#13203d"
        stroke={stroke}
        strokeWidth={1.8}
        opacity={0.75}
      />
      <text x={cx} y={sub ? cy - 3 : cy + 8} textAnchor="middle" fill={NEON.text} fontSize={22} fontWeight={900}>
        {label}
      </text>
      {sub ? (
        <text x={cx} y={cy + 23} textAnchor="middle" fill={stroke} fontSize={20} fontWeight={800}>
          {sub}
        </text>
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
    // 0: आप रोज़ नया [स्मार्टफोन|Smartphone] देखते हैं, लेकिन क्या आपने कभी सोचा है कि फोन इतने महंगे क्यों हो गए?
    case 0: {
      const tPhone = at(line, "Smartphone", 0.67);
      const tMahange = at(line, "महंगे", 4.33);
      const tWhy = at(line, "क्यों", 4.7);
      const phonePop = ramp(sceneTime, tPhone, 0.4);
      const hike = ramp(sceneTime, tMahange, 0.55);
      const whyPop = ramp(sceneTime, tWhy, 0.35);
      const priceVal = Math.round(interpolate(hike, [0, 1], [19999, 29999]));
      const pulse = (sceneTime * 1.4) % 1;

      return {
        tag: "01 · THE PRICE SHOCK",
        tagColor: NEON.cyan,
        footerLeft: "NEW SMARTPHONES EVERY DAY",
        footerRight: hike > 0.3 ? "PRICES JUMPING ↑" : "WHY SO EXPENSIVE?",
        svg: (
          <g>
            {/* Left hero Smartphone (visible from t=0.05) */}
            <PhoneFrame
              x={55}
              y={55}
              w={330}
              h={655}
              accent={hike > 0.4 ? NEON.pink : NEON.cyan}
              badge={phonePop > 0.3 ? "NEW SMARTPHONE" : "DAILY LAUNCH"}
              badgeColor={hike > 0.4 ? NEON.pink : NEON.cyan}
              priceText={`₹${priceVal.toLocaleString("en-IN")}`}
              priceColor={hike > 0.4 ? NEON.rose : NEON.gold}
              subLabel={hike > 0.4 ? "PRICE SURGE ↑" : "2026 LINEUP"}
              pulse={pulse}
            />

            {/* Top right price tag tracker */}
            <GlowRect
              x={420}
              y={55}
              w={365}
              h={295}
              rx={28}
              stroke={hike > 0.35 ? NEON.pink : NEON.cyan}
              fill={NEON.panel}
            />
            <text x={602} y={108} textAnchor="middle" fill={NEON.muted} fontSize={23} fontWeight={800}>
              PHONE PRICE TREND
            </text>

            {/* Price bars climbing */}
            {[
              { x: 465, h: 72, yr: "OLD", c: NEON.cyan },
              { x: 535, h: 98, yr: "MID", c: NEON.violet },
              { x: 605, h: 126, yr: "NEW", c: NEON.amber },
              { x: 675, h: 126 + hike * 42, yr: "NOW", c: NEON.pink },
            ].map((b) => (
              <g key={b.yr}>
                <rect x={b.x} y={295 - b.h} width={52} height={b.h} rx={10} fill={b.c} opacity={0.88} />
                <text x={b.x + 26} y={324} textAnchor="middle" fill={NEON.subtext} fontSize={21} fontWeight={800}>
                  {b.yr}
                </text>
              </g>
            ))}

            {/* Bottom right mystery card */}
            <GlowRect
              x={420}
              y={385}
              w={365}
              h={325}
              rx={28}
              stroke={whyPop > 0.3 ? NEON.gold : NEON.violet}
              fill={whyPop > 0.3 ? "rgba(244,114,182,0.12)" : NEON.panel}
            />
            <text x={602} y={485} textAnchor="middle" fill={NEON.gold} fontSize={92} fontWeight={900}>
              ?
            </text>
            <text x={602} y={562} textAnchor="middle" fill={NEON.text} fontSize={31} fontWeight={900}>
              महंगे क्यों हो गए?
            </text>
            <rect
              x={465}
              y={598}
              width={275}
              height={66}
              rx={18}
              fill="#0b1328"
              stroke={hike > 0.35 ? NEON.pink : NEON.cyan}
              strokeWidth={3}
            />
            <text
              x={602}
              y={640}
              textAnchor="middle"
              fill={hike > 0.35 ? NEON.pink : NEON.cyan}
              fontSize={25}
              fontWeight={900}
            >
              {hike > 0.35 ? "UP TO +₹10,000!" : "THE HIDDEN CAUSE"}
            </text>
          </g>
        ),
      };
    }

    // 1: आप [ऑनलाइन|Online] ऐप खोलकर कोई नया फोन देख रहे होते हैं।
    case 1: {
      const tOnline = at(line, "Online", 0.21);
      const tOpen = at(line, "खोलकर", 1.04);
      const tPhone = at(line, "फोन", 2.18);
      const onlineOn = ramp(sceneTime, tOnline, 0.35);
      const appOpen = ramp(sceneTime, tOpen, 0.45);
      const phoneFocus = ramp(sceneTime, tPhone, 0.4);
      const scanY = 230 + ((sceneTime * 95) % 270);

      return {
        tag: "02 · BROWSING ONLINE STORE",
        tagColor: NEON.cyan,
        footerLeft: "ONLINE SHOPPING APP",
        footerRight: phoneFocus > 0.3 ? "VIEWING NEW PHONES" : "OPENING CATALOG",
        svg: (
          <g>
            {/* Wide Tablet/Phone Storefront Window (hero visible at t=0.05) */}
            <GlowRect x={55} y={45} w={470} h={685} rx={36} stroke={NEON.cyan} fill="#080f22" strokeWidth={4.5} />
            {/* Search Bar */}
            <rect x={85} y={80} width={410} height={60} rx={18} fill="#13203d" stroke={onlineOn > 0.2 ? NEON.cyan : "#334155"} strokeWidth={3} />
            <circle cx={118} cy={110} r={12} fill="none" stroke={NEON.cyan} strokeWidth={3.5} />
            <line x1={127} y1={119} x2={138} y2={130} stroke={NEON.cyan} strokeWidth={3.5} strokeLinecap="round" />
            <text x={156} y={118} fill={NEON.text} fontSize={23} fontWeight={800}>
              ONLINE STORE · PHONES
            </text>

            {/* Product Card 1 (Active Highlight) */}
            <GlowRect
              x={85}
              y={170}
              w={410}
              h={245}
              rx={24}
              stroke={phoneFocus > 0.3 ? NEON.pink : NEON.cyan}
              fill="#101a34"
              strokeWidth={3.5}
              glow={appOpen > 0.2}
            />
            <rect x={112} y={202} width={108} height={180} rx={18} fill="#18284d" stroke={NEON.cyan} strokeWidth={3} />
            <rect x={126} y={222} width={80} height={134} rx={10} fill="#21386b" />
            <text x={248} y={232} fill={NEON.text} fontSize={27} fontWeight={900}>
              NEW 5G MODEL
            </text>
            <text x={248} y={272} fill={NEON.muted} fontSize={21} fontWeight={700}>
              8GB RAM · 256GB
            </text>
            <text x={248} y={322} fill={NEON.gold} fontSize={36} fontWeight={900}>
              ₹29,999
            </text>
            <rect x={248} y={346} width={196} height={46} rx={12} fill="rgba(34,211,238,0.18)" stroke={NEON.cyan} strokeWidth={2.5} />
            <text x={346} y={377} textAnchor="middle" fill={NEON.cyan} fontSize={21} fontWeight={900}>
              VIEW DETAILS →
            </text>

            {/* Product Card 2 */}
            <rect x={85} y={442} width={410} height={245} rx={24} fill="#0c152b" stroke="#334155" strokeWidth={3} />
            <rect x={112} y={474} width={108} height={180} rx={18} fill="#16223e" stroke={NEON.violet} strokeWidth={2.5} />
            <text x={248} y={512} fill={NEON.subtext} fontSize={26} fontWeight={900}>
              PRO EDITION
            </text>
            <text x={248} y={552} fill={NEON.muted} fontSize={21} fontWeight={700}>
              12GB RAM · AMOLED
            </text>
            <text x={248} y={604} fill={NEON.amber} fontSize={34} fontWeight={900}>
              ₹39,999
            </text>
            <rect x={248} y={626} width={196} height={42} rx={12} fill="#182442" stroke="#475569" strokeWidth={2} />
            <text x={346} y={654} textAnchor="middle" fill={NEON.subtext} fontSize={20} fontWeight={800}>
              CHECK PRICE
            </text>

            {/* Subtle scan/browse bar */}
            <line x1={96} y1={scanY} x2={484} y2={scanY} stroke={NEON.cyan} strokeWidth={2} opacity={0.35} strokeDasharray="8 8" />

            {/* Right Status Cards */}
            <GlowRect x={560} y={85} w={230} h={180} rx={24} stroke={NEON.cyan} fill={NEON.panel} />
            <text x={675} y={146} textAnchor="middle" fill={NEON.cyan} fontSize={24} fontWeight={900}>
              STEP 1
            </text>
            <text x={675} y={194} textAnchor="middle" fill={NEON.text} fontSize={28} fontWeight={900}>
              ONLINE APP
            </text>
            <text x={675} y={236} textAnchor="middle" fill={NEON.muted} fontSize={20} fontWeight={700}>
              Scrolling options
            </text>

            <GlowRect
              x={560}
              y={300}
              w={230}
              h={180}
              rx={24}
              stroke={appOpen > 0.3 ? NEON.violet : "#475569"}
              fill={NEON.panel}
            />
            <text x={675} y={361} textAnchor="middle" fill={NEON.violet} fontSize={24} fontWeight={900}>
              STEP 2
            </text>
            <text x={675} y={409} textAnchor="middle" fill={NEON.text} fontSize={28} fontWeight={900}>
              NEW PHONE
            </text>
            <text x={675} y={451} textAnchor="middle" fill={NEON.muted} fontSize={20} fontWeight={700}>
              Comparing specs
            </text>

            <GlowRect
              x={560}
              y={515}
              w={230}
              h={180}
              rx={24}
              stroke={phoneFocus > 0.3 ? NEON.pink : "#475569"}
              fill={phoneFocus > 0.3 ? "rgba(244,114,182,0.14)" : NEON.panel}
            />
            <text x={675} y={576} textAnchor="middle" fill={NEON.pink} fontSize={24} fontWeight={900}>
              WAIT...
            </text>
            <text x={675} y={624} textAnchor="middle" fill={NEON.gold} fontSize={24} fontWeight={900}>
              CHECK PRICE!
            </text>
            <text x={675} y={666} textAnchor="middle" fill={NEON.subtext} fontSize={20} fontWeight={700}>
              Big jump ahead
            </text>
          </g>
        ),
      };
    }

    // 2: तभी दिखता है कि [सैमसंग|Samsung], [मोटोरोला|Motorola], [वनप्लस|OnePlus] और [पोको|Poco] [दस हज़ार|₹10,000] तक महंगे हो गए।
    case 2: {
      const tSamsung = at(line, "Samsung", 1.17);
      const tMoto = at(line, "Motorola", 1.95);
      const tOnePlus = at(line, "OnePlus", 2.93);
      const tPoco = at(line, "Poco", 3.71);
      const t10k = at(line, "10000", 4.1);
      const tMahange = at(line, "महंगे", 4.98);

      const sOn = ramp(sceneTime, tSamsung, 0.35);
      const mOn = ramp(sceneTime, tMoto, 0.35);
      const oOn = ramp(sceneTime, tOnePlus, 0.35);
      const pOn = ramp(sceneTime, tPoco, 0.35);
      const kOn = ramp(sceneTime, t10k, 0.4);
      const hOn = ramp(sceneTime, tMahange, 0.35);
      const hikeVal = Math.round(interpolate(kOn, [0, 1], [2000, 10000]));

      const brands = [
        { x: 55, y: 45, name: "SAMSUNG", sub: "Galaxy Series", on: sOn, color: NEON.cyan },
        { x: 430, y: 45, name: "MOTOROLA", sub: "Edge / G Series", on: mOn, color: NEON.violet },
        { x: 55, y: 260, name: "ONEPLUS", sub: "Nord & Flagship", on: oOn, color: NEON.pink },
        { x: 430, y: 260, name: "POCO", sub: "X / F Series", on: pOn, color: NEON.amber },
      ];

      return {
        tag: "03 · ACROSS EVERY BRAND",
        tagColor: NEON.pink,
        footerLeft: "4 MAJOR BRANDS",
        footerRight: `UP TO +₹${hikeVal.toLocaleString("en-IN")} ↑`,
        svg: (
          <g>
            {brands.map((b) => (
              <g key={b.name}>
                <GlowRect
                  x={b.x}
                  y={b.y}
                  w={355}
                  h={185}
                  rx={26}
                  stroke={b.on > 0.2 ? b.color : "#475569"}
                  fill={b.on > 0.2 ? "#111b36" : NEON.panel}
                  strokeWidth={b.on > 0.2 ? 4.5 : 3}
                  glow={b.on > 0.2}
                />
                {/* Mini phone icon inside brand card */}
                <rect x={b.x + 24} y={b.y + 38} width={64} height={108} rx={12} fill="#091022" stroke={b.color} strokeWidth={3} />
                <text x={b.x + 56} y={b.y + 102} textAnchor="middle" fill={b.color} fontSize={26} fontWeight={900}>
                  ₹↑
                </text>

                <text x={b.x + 110} y={b.y + 82} fill={b.on > 0.2 ? NEON.text : NEON.subtext} fontSize={29} fontWeight={900}>
                  {b.name}
                </text>
                <text x={b.x + 110} y={b.y + 118} fill={NEON.muted} fontSize={21} fontWeight={700}>
                  {b.sub}
                </text>
                <rect
                  x={b.x + 110}
                  y={b.y + 134}
                  width={212}
                  height={34}
                  rx={10}
                  fill={b.on > 0.2 ? "rgba(244,63,94,0.22)" : "#1e293b"}
                />
                <text x={b.x + 216} y={b.y + 158} textAnchor="middle" fill={b.on > 0.2 ? NEON.rose : NEON.muted} fontSize={20} fontWeight={900}>
                  PRICE JUMPED ↑
                </text>
              </g>
            ))}

            {/* Bottom ₹10,000 Price Shock Banner */}
            <GlowRect
              x={55}
              y={485}
              w={730}
              h={245}
              rx={30}
              stroke={kOn > 0.25 ? NEON.pink : NEON.amber}
              fill={hOn > 0.25 ? "rgba(244,63,94,0.16)" : NEON.panel}
              strokeWidth={5}
            />
            <text x={420} y={548} textAnchor="middle" fill={NEON.subtext} fontSize={26} fontWeight={800}>
              PRICE INCREASE ACROSS MODELS
            </text>
            <text x={420} y={644} textAnchor="middle" fill={NEON.gold} fontSize={84} fontWeight={900}>
              {`+₹${hikeVal.toLocaleString("en-IN")}`}
            </text>
            <text x={420} y={698} textAnchor="middle" fill={NEON.pink} fontSize={28} fontWeight={900}>
              UP TO ₹10,000 COSTLIER ↑
            </text>
          </g>
        ),
      };
    }

    // 3: लोग सोचते हैं कि ये कंपनियों का लालच है या आम महंगाई।
    case 3: {
      const tComp = at(line, "कंपनियों", 1.3);
      const tGreed = at(line, "लालच", 2.16);
      const tInflation = at(line, "महंगाई", 3.02);
      const greedOn = ramp(sceneTime, tGreed, 0.35);
      const compOn = ramp(sceneTime, tComp, 0.35);
      const inflOn = ramp(sceneTime, tInflation, 0.35);

      return {
        tag: "04 · WHAT PEOPLE ASSUME",
        tagColor: NEON.amber,
        footerLeft: "GREED OR INFLATION?",
        footerRight: "NOT THE REAL CAUSE",
        svg: (
          <g>
            {/* Left Card: Company Greed */}
            <GlowRect
              x={55}
              y={55}
              w={330}
              h={410}
              rx={28}
              stroke={greedOn > 0.2 ? NEON.pink : NEON.cyan}
              fill={NEON.panel}
              strokeWidth={4}
            />
            <text x={220} y={114} textAnchor="middle" fill={NEON.amber} fontSize={24} fontWeight={900}>
              MYTH #1
            </text>
            {/* Coin Stack Graphic */}
            {[0, 1, 2, 3].map((ci) => (
              <g key={ci}>
                <ellipse
                  cx={220}
                  cy={264 - ci * 26}
                  rx={82}
                  ry={25}
                  fill="#1e293b"
                  stroke={compOn > 0.2 || greedOn > 0.2 ? NEON.amber : "#64748b"}
                  strokeWidth={4}
                />
              </g>
            ))}
            <text x={220} y={195} textAnchor="middle" fill={NEON.gold} fontSize={30} fontWeight={900}>
              ₹₹₹
            </text>
            <text x={220} y={342} textAnchor="middle" fill={NEON.text} fontSize={29} fontWeight={900}>
              कंपनियों का लालच?
            </text>
            <text x={220} y={382} textAnchor="middle" fill={NEON.muted} fontSize={22} fontWeight={700}>
              Extra profit margin?
            </text>
            <rect x={77} y={404} width={286} height={44} rx={12} fill="rgba(244,63,94,0.18)" stroke={NEON.rose} strokeWidth={2.5} />
            <text x={220} y={433} textAnchor="middle" fill={NEON.rose} fontSize={20} fontWeight={900}>
              ✕ NOT THE FULL STORY
            </text>

            {/* Center OR badge */}
            <circle cx={420} cy={255} r={30} fill="#091022" stroke={NEON.cyan} strokeWidth={4} />
            <text x={420} y={264} textAnchor="middle" fill={NEON.cyan} fontSize={24} fontWeight={900}>
              OR
            </text>

            {/* Right Card: General Inflation */}
            <GlowRect
              x={455}
              y={55}
              w={330}
              h={410}
              rx={28}
              stroke={inflOn > 0.2 ? NEON.violet : NEON.cyan}
              fill={NEON.panel}
              strokeWidth={4}
            />
            <text x={620} y={114} textAnchor="middle" fill={NEON.violet} fontSize={24} fontWeight={900}>
              MYTH #2
            </text>
            {/* Inflation mini graph */}
            <rect x={520} y={150} width={200} height={135} rx={18} fill="#0d152c" stroke="#334155" strokeWidth={2.5} />
            <path
              d="M 542 258 L 584 240 L 620 246 L 664 205 L 700 176"
              fill="none"
              stroke={inflOn > 0.2 ? NEON.pink : NEON.cyan}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polygon points="692,168 712,168 708,188" fill={inflOn > 0.2 ? NEON.pink : NEON.cyan} />
            <text x={620} y={342} textAnchor="middle" fill={NEON.text} fontSize={29} fontWeight={900}>
              आम महंगाई?
            </text>
            <text x={620} y={382} textAnchor="middle" fill={NEON.muted} fontSize={22} fontWeight={700}>
              Routine market inflation?
            </text>
            <rect x={477} y={404} width={286} height={44} rx={12} fill="rgba(244,63,94,0.18)" stroke={NEON.rose} strokeWidth={2.5} />
            <text x={620} y={433} textAnchor="middle" fill={NEON.rose} fontSize={20} fontWeight={900}>
              ✕ NOT JUST INFLATION
            </text>

            {/* Bottom Reveal Teaser */}
            <GlowRect
              x={55}
              y={510}
              w={730}
              h={215}
              rx={28}
              stroke={NEON.cyan}
              fill="rgba(34,211,238,0.10)"
              strokeWidth={4}
            />
            <text x={420} y={588} textAnchor="middle" fill={NEON.gold} fontSize={34} fontWeight={900}>
              REAL REASON IS INSIDE THE PHONE
            </text>
            <text x={420} y={646} textAnchor="middle" fill={NEON.cyan} fontSize={27} fontWeight={800}>
              असली वजह हार्डवेयर के अंदर छुपी है →
            </text>
          </g>
        ),
      };
    }

    // 4: दरअसल आपके फोन के [रैम|RAM] और [प्रोसेसर|Processor] की कीमत तेज़ी से बढ़ी है।
    case 4: {
      const tRam = at(line, "RAM", 1.21);
      const tProc = at(line, "Processor", 1.64);
      const tRise = at(line, "बढ़ी", 3.45);
      const ramOn = ramp(sceneTime, tRam, 0.35);
      const procOn = ramp(sceneTime, tProc, 0.35);
      const riseOn = ramp(sceneTime, tRise, 0.45);

      return {
        tag: "05 · HARDWARE COSTS SURGING",
        tagColor: NEON.cyan,
        footerLeft: "INSIDE YOUR PHONE",
        footerRight: "RAM + PROCESSOR PRICES ↑",
        svg: (
          <g>
            {/* Left Phone X-Ray Motherboard */}
            <GlowRect x={50} y={55} w={290} h={655} rx={36} stroke={NEON.cyan} fill="#081024" strokeWidth={4.5} />
            <text x={195} y={110} textAnchor="middle" fill={NEON.cyan} fontSize={24} fontWeight={900}>
              PHONE X-RAY
            </text>
            {/* PCB traces */}
            <rect x={82} y={140} width={226} height={530} rx={20} fill="#0d1936" stroke="#2c3e66" strokeWidth={3} />
            <path d="M 195 190 L 195 570 M 120 260 L 270 260 M 120 460 L 270 460" stroke="#1f3461" strokeWidth={4} />
            {/* RAM module on PCB */}
            <rect
              x={110}
              y={205}
              width={170}
              height={95}
              rx={14}
              fill="#13264d"
              stroke={ramOn > 0.2 ? NEON.emerald : NEON.cyan}
              strokeWidth={4}
            />
            <text x={195} y={262} textAnchor="middle" fill={NEON.emerald} fontSize={30} fontWeight={900}>
              RAM
            </text>
            {/* Processor on PCB */}
            <rect
              x={120}
              y={380}
              width={150}
              height={150}
              rx={18}
              fill="#171f42"
              stroke={procOn > 0.2 ? NEON.pink : NEON.violet}
              strokeWidth={4}
            />
            <text x={195} y={463} textAnchor="middle" fill={NEON.pink} fontSize={24} fontWeight={900}>
              SoC / CPU
            </text>

            {/* Connector traces to right cards */}
            <path d="M 340 250 L 395 200" stroke={NEON.emerald} strokeWidth={5} strokeDasharray="8 6" />
            <path d="M 340 455 L 395 455" stroke={NEON.pink} strokeWidth={5} strokeDasharray="8 6" />

            {/* Top Right Card: RAM */}
            <GlowRect
              x={395}
              y={55}
              w={395}
              h={235}
              rx={26}
              stroke={ramOn > 0.2 ? NEON.emerald : "#475569"}
              fill={ramOn > 0.2 ? "rgba(74,222,128,0.12)" : NEON.panel}
              strokeWidth={4}
            />
            <text x={592} y={114} textAnchor="middle" fill={NEON.emerald} fontSize={34} fontWeight={900}>
              RAM (LPDDR5X)
            </text>
            {/* RAM Stick visual */}
            <rect x={440} y={136} width={305} height={58} rx={10} fill="#101c38" stroke={NEON.emerald} strokeWidth={3} />
            {[462, 520, 578, 636, 694].map((rx) => (
              <rect key={rx} x={rx} y={148} width={36} height={34} rx={5} fill="#1e3a5f" stroke={NEON.cyan} strokeWidth={2} />
            ))}
            <text x={592} y={246} textAnchor="middle" fill={NEON.gold} fontSize={22} fontWeight={900}>
              MEMORY COST: RISING FAST ↑
            </text>

            {/* Middle Right Card: Processor */}
            <GlowRect
              x={395}
              y={320}
              w={395}
              h={235}
              rx={26}
              stroke={procOn > 0.2 ? NEON.pink : "#475569"}
              fill={procOn > 0.2 ? "rgba(244,114,182,0.12)" : NEON.panel}
              strokeWidth={4}
            />
            <text x={592} y={378} textAnchor="middle" fill={NEON.pink} fontSize={32} fontWeight={900}>
              PROCESSOR (CHIP)
            </text>
            <ChipIcon cx={495} cy={460} size={78} stroke={NEON.pink} label="SoC" />
            <text x={655} y={452} textAnchor="middle" fill={NEON.text} fontSize={26} fontWeight={900}>
              3nm / 4nm
            </text>
            <text x={655} y={490} textAnchor="middle" fill={NEON.rose} fontSize={24} fontWeight={900}>
              PRICE SPIKE ↑
            </text>

            {/* Bottom Right Surge Meter */}
            <GlowRect
              x={395}
              y={585}
              w={395}
              h={125}
              rx={24}
              stroke={riseOn > 0.2 ? NEON.rose : NEON.amber}
              fill={riseOn > 0.2 ? "rgba(244,63,94,0.16)" : NEON.panel}
            />
            <text x={592} y={634} textAnchor="middle" fill={NEON.subtext} fontSize={22} fontWeight={800}>
              COMPONENT BILL IMPACT
            </text>
            <rect x={430} y={652} width={325} height={30} rx={10} fill="#1e293b" />
            <rect
              x={434}
              y={656}
              width={interpolate(riseOn, [0, 1], [160, 317])}
              height={22}
              rx={8}
              fill={riseOn > 0.3 ? NEON.pink : NEON.amber}
            />
          </g>
        ),
      };
    }

    // 5: टेक रिपोर्ट्स के मुताबिक [चिप|Chip] फैक्ट्रियां अब अपना माल कहीं और भेज रही हैं।
    case 5: {
      const tChip = at(line, "Chip", 1.71);
      const tFab = at(line, "फैक्ट्रियां", 1.95);
      const tSend = at(line, "भेज", 4.07);
      const chipOn = ramp(sceneTime, tChip, 0.35);
      const fabOn = ramp(sceneTime, tFab, 0.4);
      const sendOn = ramp(sceneTime, tSend, 0.45);
      const travel = (sceneTime * 120) % 125;

      return {
        tag: "06 · SUPPLY DIVERSION",
        tagColor: NEON.amber,
        footerLeft: "CHIP FACTORIES",
        footerRight: sendOn > 0.2 ? "SHIPMENTS DIVERTED →" : "TECH REPORTS",
        svg: (
          <g>
            {/* Tech Report Header Badge */}
            <GlowRect x={55} y={45} w={730} h={84} rx={20} stroke={NEON.cyan} fill={NEON.panel} />
            <text x={420} y={97} textAnchor="middle" fill={NEON.cyan} fontSize={27} fontWeight={900}>
              TECH REPORTS · SEMICONDUCTOR FAB FLOW
            </text>

            {/* Left Factory Card (hero visible from t=0.05) */}
            <GlowRect
              x={55}
              y={175}
              w={260}
              h={430}
              rx={28}
              stroke={fabOn > 0.2 ? NEON.amber : NEON.cyan}
              fill={NEON.panel}
              strokeWidth={4.5}
            />
            {/* Factory roofline */}
            <polygon points="95,305 95,245 155,280 155,245 215,280 215,245 275,280 275,305" fill="#1b2b4f" stroke={NEON.amber} strokeWidth={3.5} />
            <rect x={95} y={305} width={180} height={110} rx={12} fill="#121d38" stroke={NEON.amber} strokeWidth={3.5} />
            <ChipIcon cx={185} cy={360} size={64} stroke={chipOn > 0.2 ? NEON.cyan : NEON.amber} label="FAB" />
            <text x={185} y={474} textAnchor="middle" fill={NEON.text} fontSize={28} fontWeight={900}>
              CHIP FACTORY
            </text>
            <text x={185} y={514} textAnchor="middle" fill={NEON.muted} fontSize={21} fontWeight={700}>
              Memory & Silicon
            </text>
            <rect x={68} y={536} width={234} height={44} rx={12} fill="rgba(251,191,36,0.16)" stroke={NEON.amber} strokeWidth={2.5} />
            <text x={185} y={565} textAnchor="middle" fill={NEON.gold} fontSize={20} fontWeight={900}>
              OUTPUT REDIRECTED
            </text>

            {/* Routing Paths */}
            {/* Top Dimmed Path to Phones */}
            <path d="M 315 290 C 390 290, 410 225, 485 225" fill="none" stroke="#475569" strokeWidth={7} strokeDasharray="10 10" />
            <polygon points="482,211 510,225 482,239" fill="#475569" />

            {/* Bottom Active Neon Path to Somewhere Else */}
            <path d="M 315 470 C 395 470, 410 535, 485 535" fill="none" stroke={NEON.pink} strokeWidth={9} />
            <polygon points="482,519 514,535 482,551" fill={NEON.pink} />

            {/* Moving chip packet on bottom path */}
            <g opacity={0.6 + sendOn * 0.4}>
              <rect
                x={335 + travel}
                y={465 + (travel / 125) * 52}
                width={32}
                height={32}
                rx={8}
                fill={NEON.gold}
                stroke={NEON.pink}
                strokeWidth={3}
              />
            </g>

            {/* Top Destination: Phone Makers (Starved) */}
            <GlowRect x={515} y={165} w={270} h={175} rx={24} stroke="#475569" fill="#0b1224" glow={false} />
            <text x={650} y={224} textAnchor="middle" fill={NEON.muted} fontSize={27} fontWeight={900}>
              PHONE MAKERS
            </text>
            <text x={650} y={266} textAnchor="middle" fill={NEON.rose} fontSize={25} fontWeight={900}>
              ✕ LESS STOCK
            </text>
            <text x={650} y={306} textAnchor="middle" fill={NEON.muted} fontSize={21} fontWeight={700}>
              Deprioritized lane
            </text>

            {/* Bottom Destination: Elsewhere Mystery */}
            <GlowRect
              x={515}
              y={410}
              w={270}
              h={225}
              rx={26}
              stroke={sendOn > 0.2 ? NEON.pink : NEON.cyan}
              fill="rgba(244,114,182,0.14)"
              strokeWidth={4.5}
            />
            <text x={650} y={474} textAnchor="middle" fill={NEON.gold} fontSize={54} fontWeight={900}>
              ???
            </text>
            <text x={650} y={534} textAnchor="middle" fill={NEON.text} fontSize={27} fontWeight={900}>
              NEW BUYER
            </text>
            <text x={650} y={576} textAnchor="middle" fill={NEON.pink} fontSize={21} fontWeight={900}>
              PRIORITY ORDERS →
            </text>

            {/* Bottom note */}
            <GlowRect x={55} y={655} w={730} h={72} rx={18} stroke={NEON.violet} fill={NEON.panel} />
            <text x={420} y={700} textAnchor="middle" fill={NEON.subtext} fontSize={24} fontWeight={800}>
              WHO IS BUYING UP ALL THE CHIPS?
            </text>
          </g>
        ),
      };
    }

    // 6: वो जगह है बड़े [ए आई|AI] [डेटा सेंटर|Data Centers], जिन्हें लाखों [चिप्स|Chips] चाहिए।
    case 6: {
      const tAi = at(line, "AI", 1.0);
      const tDc = at(line, "Data Centers", 1.27);
      const tLakhs = at(line, "लाखों", 2.91);
      const tChips = at(line, "Chips", 3.36);
      const aiOn = ramp(sceneTime, tAi, 0.35);
      const dcOn = ramp(sceneTime, tDc, 0.4);
      const chipFlood = ramp(sceneTime, tLakhs, 0.55);
      const chipsDone = ramp(sceneTime, tChips, 0.35);
      const blink = Math.floor(sceneTime * 4) % 2;

      return {
        tag: "07 · AI DATA CENTERS",
        tagColor: NEON.pink,
        footerLeft: "AI INFRASTRUCTURE",
        footerRight: chipFlood > 0.2 ? "MILLIONS OF CHIPS NEEDED" : "HYPERSCALE CLUSTERS",
        svg: (
          <g>
            {/* Central AI Brain Core Badge */}
            <GlowRect
              x={120}
              y={35}
              w={600}
              h={112}
              rx={26}
              stroke={aiOn > 0.2 ? NEON.pink : NEON.cyan}
              fill={aiOn > 0.2 ? "rgba(244,114,182,0.18)" : NEON.panel}
              strokeWidth={4.5}
            />
            <text x={420} y={96} textAnchor="middle" fill={NEON.gold} fontSize={40} fontWeight={900}>
              AI DATA CENTERS
            </text>
            <text x={420} y={131} textAnchor="middle" fill={NEON.cyan} fontSize={21} fontWeight={800}>
              POWERING GLOBAL AI MODELS
            </text>

            {/* 3 Towering Server Racks (hero visible at t=0.05) */}
            {[0, 1, 2].map((ri) => {
              const rx = 85 + ri * 235;
              const stroke = ri === 1 ? NEON.pink : NEON.cyan;
              return (
                <g key={ri}>
                  <GlowRect
                    x={rx}
                    y={180}
                    w={200}
                    h={335}
                    rx={22}
                    stroke={dcOn > 0.2 ? stroke : "#475569"}
                    fill="#091125"
                    strokeWidth={4}
                  />
                  {/* Server blades */}
                  {[0, 1, 2, 3, 4].map((bi) => (
                    <g key={bi}>
                      <rect
                        x={rx + 20}
                        y={205 + bi * 58}
                        width={160}
                        height={42}
                        rx={8}
                        fill="#12203f"
                        stroke="#2b3d63"
                        strokeWidth={2}
                      />
                      <circle
                        cx={rx + 40}
                        cy={226 + bi * 58}
                        r={6}
                        fill={(bi + ri + blink) % 2 === 0 ? NEON.emerald : stroke}
                      />
                      <circle
                        cx={rx + 60}
                        cy={226 + bi * 58}
                        r={6}
                        fill={(bi + blink) % 2 === 0 ? NEON.gold : NEON.violet}
                      />
                      <rect x={rx + 82} y={221 + bi * 58} width={80} height={10} rx={5} fill="#253659" />
                    </g>
                  ))}
                </g>
              );
            })}

            {/* Connecting feeder lines from AI core */}
            <path d="M 420 145 L 185 180 M 420 145 L 420 180 M 420 145 L 655 180" stroke={NEON.cyan} strokeWidth={4} />

            {/* Bottom Millions of Chips Demand Banner */}
            <GlowRect
              x={55}
              y={555}
              w={730}
              h={170}
              rx={28}
              stroke={chipsDone > 0.2 ? NEON.gold : NEON.cyan}
              fill={chipFlood > 0.2 ? "rgba(34,211,238,0.14)" : NEON.panel}
              strokeWidth={4.5}
            />
            <ChipIcon cx={145} cy={640} size={86} stroke={NEON.cyan} label="AI" sub="GPU" />
            <text x={470} y={624} textAnchor="middle" fill={NEON.gold} fontSize={44} fontWeight={900}>
              1,000,000+ CHIPS
            </text>
            <text x={470} y={678} textAnchor="middle" fill={NEON.subtext} fontSize={26} fontWeight={800}>
              लाखों चिप्स & हाई-स्पीड RAM की मांग
            </text>
          </g>
        ),
      };
    }

    // 7: जब फैक्ट्रियां [ए आई|AI] के लिए [रैम|RAM] बनाती हैं, तो फोन की सप्लाई घट जाती है।
    case 7: {
      const tAi = at(line, "AI", 1.18);
      const tRam = at(line, "RAM", 1.9);
      const tPhone = at(line, "फोन", 3.08);
      const tDrop = at(line, "घट", 4.08);
      const aiShift = ramp(sceneTime, tAi, 0.45);
      const ramShift = ramp(sceneTime, tRam, 0.45);
      const phoneDrop = ramp(sceneTime, Math.min(tPhone, tDrop), 0.55);

      const aiShare = Math.round(interpolate(Math.max(aiShift, ramShift), [0, 1], [50, 80]));
      const phoneShare = 100 - aiShare;

      return {
        tag: "08 · ZERO-SUM WAFER CAPACITY",
        tagColor: NEON.cyan,
        footerLeft: "FIXED WAFER CAPACITY",
        footerRight: `PHONE SUPPLY: ${phoneShare}% ↓`,
        svg: (
          <g>
            {/* Top Fixed Capacity Factory Bar */}
            <GlowRect x={95} y={45} w={650} h={145} rx={26} stroke={NEON.cyan} fill={NEON.panel} strokeWidth={4} />
            <text x={420} y={102} textAnchor="middle" fill={NEON.text} fontSize={30} fontWeight={900}>
              TOTAL MEMORY FACTORY OUTPUT (100%)
            </text>
            <rect x={140} y={124} width={560} height={38} rx={12} fill="#131f3b" stroke="#334155" strokeWidth={2} />
            <rect x={144} y={128} width={(552 * aiShare) / 100} height={30} rx={10} fill={NEON.pink} />
            <rect x={144 + (552 * aiShare) / 100} y={128} width={(552 * phoneShare) / 100} height={30} rx={10} fill={NEON.cyan} />

            {/* Split Arrows */}
            <path d="M 290 190 L 220 265" stroke={NEON.pink} strokeWidth={7} strokeLinecap="round" />
            <polygon points="205,256 235,274 205,282" fill={NEON.pink} />
            <path d="M 550 190 L 620 265" stroke={NEON.rose} strokeWidth={5} strokeDasharray="8 8" strokeLinecap="round" />
            <polygon points="605,274 635,256 635,282" fill={NEON.rose} />

            {/* Left Card: AI RAM (Growing) */}
            <GlowRect
              x={55}
              y={290}
              w={345}
              h={425}
              rx={28}
              stroke={NEON.pink}
              fill="rgba(244,114,182,0.12)"
              strokeWidth={4.5}
            />
            <text x={227} y={348} textAnchor="middle" fill={NEON.pink} fontSize={30} fontWeight={900}>
              AI SERVER RAM
            </text>
            <text x={227} y={428} textAnchor="middle" fill={NEON.gold} fontSize={70} fontWeight={900}>
              {`${aiShare}%`}
            </text>
            {/* Vertical Gauge */}
            <rect x={182} y={458} width={90} height={175} rx={16} fill="#0a1226" stroke={NEON.pink} strokeWidth={3} />
            <rect
              x={190}
              y={466 + (159 * (100 - aiShare)) / 100}
              width={74}
              height={(159 * aiShare) / 100}
              rx={10}
              fill={NEON.pink}
            />
            <text x={227} y={682} textAnchor="middle" fill={NEON.emerald} fontSize={23} fontWeight={900}>
              PRIORITY HIGH ↑
            </text>

            {/* Right Card: Phone Supply (Shrinking) */}
            <GlowRect
              x={440}
              y={290}
              w={345}
              h={425}
              rx={28}
              stroke={phoneDrop > 0.2 ? NEON.rose : NEON.cyan}
              fill={phoneDrop > 0.2 ? "rgba(244,63,94,0.12)" : NEON.panel}
              strokeWidth={4.5}
            />
            <text x={612} y={348} textAnchor="middle" fill={NEON.cyan} fontSize={30} fontWeight={900}>
              PHONE SUPPLY
            </text>
            <text x={612} y={428} textAnchor="middle" fill={NEON.rose} fontSize={70} fontWeight={900}>
              {`${phoneShare}%`}
            </text>
            {/* Vertical Gauge draining */}
            <rect x={567} y={458} width={90} height={175} rx={16} fill="#0a1226" stroke={NEON.rose} strokeWidth={3} />
            <rect
              x={575}
              y={466 + (159 * (100 - phoneShare)) / 100}
              width={74}
              height={(159 * phoneShare) / 100}
              rx={10}
              fill={NEON.rose}
            />
            <text x={612} y={682} textAnchor="middle" fill={NEON.rose} fontSize={23} fontWeight={900}>
              SHORTAGE ↓
            </text>
          </g>
        ),
      };
    }

    // 8: सप्लाई घटते ही [हार्डवेयर|Hardware] महंगा होता है, और बिल आपका बढ़ता है।
    case 8: {
      const tHw = at(line, "Hardware", 1.07);
      const tCostly = at(line, "महंगा", 1.87);
      const tBill = at(line, "बिल", 3.03);
      const hwOn = ramp(sceneTime, tHw, 0.35);
      const costlyOn = ramp(sceneTime, tCostly, 0.35);
      const billOn = ramp(sceneTime, tBill, 0.45);
      const billAmt = Math.round(interpolate(billOn, [0, 1], [19999, 27999]));

      return {
        tag: "09 · ECONOMICS CHAIN REACTION",
        tagColor: NEON.rose,
        footerLeft: "SUPPLY ↓  →  HARDWARE ↑",
        footerRight: `YOUR BILL: ₹${billAmt.toLocaleString("en-IN")} ↑`,
        svg: (
          <g>
            {/* Step 1: Supply Down */}
            <GlowRect x={45} y={65} w={206} h={310} rx={26} stroke={NEON.amber} fill={NEON.panel} strokeWidth={4} />
            <text x={148} y={120} textAnchor="middle" fill={NEON.amber} fontSize={25} fontWeight={900}>
              1. SUPPLY
            </text>
            <text x={148} y={236} textAnchor="middle" fill={NEON.rose} fontSize={92} fontWeight={900}>
              ↓
            </text>
            <text x={148} y={310} textAnchor="middle" fill={NEON.text} fontSize={24} fontWeight={900}>
              सप्लाई घटी
            </text>
            <text x={148} y={345} textAnchor="middle" fill={NEON.muted} fontSize={20} fontWeight={700}>
              Low stock
            </text>

            {/* Arrow 1 -> 2 */}
            <path d="M 262 220 L 296 220" stroke={NEON.cyan} strokeWidth={6} />
            <polygon points="292,207 312,220 292,233" fill={NEON.cyan} />

            {/* Step 2: Hardware Cost Up */}
            <GlowRect
              x={317}
              y={65}
              w={206}
              h={310}
              rx={26}
              stroke={hwOn > 0.2 ? NEON.pink : NEON.cyan}
              fill={costlyOn > 0.2 ? "rgba(244,114,182,0.14)" : NEON.panel}
              strokeWidth={4}
            />
            <text x={420} y={120} textAnchor="middle" fill={NEON.pink} fontSize={24} fontWeight={900}>
              2. HARDWARE
            </text>
            <text x={420} y={236} textAnchor="middle" fill={NEON.pink} fontSize={92} fontWeight={900}>
              ↑
            </text>
            <text x={420} y={310} textAnchor="middle" fill={NEON.text} fontSize={24} fontWeight={900}>
              चिप महंगी
            </text>
            <text x={420} y={345} textAnchor="middle" fill={NEON.muted} fontSize={20} fontWeight={700}>
              Parts cost up
            </text>

            {/* Arrow 2 -> 3 */}
            <path d="M 534 220 L 568 220" stroke={NEON.pink} strokeWidth={6} />
            <polygon points="564,207 584,220 564,233" fill={NEON.pink} />

            {/* Step 3: Your Bill Up */}
            <GlowRect
              x={589}
              y={65}
              w={206}
              h={310}
              rx={26}
              stroke={billOn > 0.2 ? NEON.gold : NEON.rose}
              fill={billOn > 0.2 ? "rgba(244,63,94,0.18)" : NEON.panel}
              strokeWidth={4.5}
            />
            <text x={692} y={120} textAnchor="middle" fill={NEON.gold} fontSize={24} fontWeight={900}>
              3. YOUR BILL
            </text>
            <text x={692} y={224} textAnchor="middle" fill={NEON.gold} fontSize={34} fontWeight={900}>
              {`₹${billAmt.toLocaleString("en-IN")}`}
            </text>
            <text x={692} y={310} textAnchor="middle" fill={NEON.text} fontSize={24} fontWeight={900}>
              बिल बढ़ता है
            </text>
            <text x={692} y={345} textAnchor="middle" fill={NEON.rose} fontSize={20} fontWeight={800}>
              BUYER PAYS MORE
            </text>

            {/* Bottom Inverse Graph */}
            <GlowRect x={45} y={420} w={750} h={295} rx={28} stroke={NEON.cyan} fill={NEON.panel} />
            <text x={420} y={472} textAnchor="middle" fill={NEON.subtext} fontSize={24} fontWeight={800}>
              SUPPLY VS RETAIL PRICE CURVE
            </text>
            {/* Axes */}
            <line x1={120} y1={505} x2={120} y2={670} stroke="#475569" strokeWidth={3} />
            <line x1={120} y1={670} x2={730} y2={670} stroke="#475569" strokeWidth={3} />
            {/* Falling Supply Line */}
            <path d="M 145 530 Q 420 555 700 645" fill="none" stroke={NEON.cyan} strokeWidth={6} strokeLinecap="round" />
            <text x={515} y={660} fill={NEON.cyan} fontSize={22} fontWeight={900}>
              SUPPLY ↓
            </text>
            {/* Rising Price Line */}
            <path d="M 145 645 Q 420 610 700 525" fill="none" stroke={NEON.pink} strokeWidth={7} strokeLinecap="round" />
            <text x={635} y={508} fill={NEON.pink} fontSize={22} fontWeight={900}>
              BILL ↑
            </text>
          </g>
        ),
      };
    }

    // 9: लेकिन ज़्यादातर लोग नहीं जानते कि असली खेल यहीं छुपा है।
    case 9: {
      const tNotKnow = at(line, "नहीं", 1.31);
      const tReal = at(line, "असली", 2.16);
      const tGame = at(line, "खेल", 2.47);
      const tHidden = at(line, "छुपा", 3.01);
      const blindOn = ramp(sceneTime, tNotKnow, 0.35);
      const revealOn = ramp(sceneTime, Math.min(tReal, tGame), 0.45);
      const hiddenGlow = ramp(sceneTime, tHidden, 0.35);

      return {
        tag: "10 · THE HIDDEN GAME",
        tagColor: NEON.violet,
        footerLeft: "SURFACE VS REALITY",
        footerRight: "असली खेल यहीं छुपा है",
        svg: (
          <g>
            {/* Surface Layer (Above Waterline) */}
            <GlowRect
              x={85}
              y={45}
              w={670}
              h={205}
              rx={26}
              stroke={blindOn > 0.2 ? NEON.amber : NEON.cyan}
              fill={NEON.panel}
              strokeWidth={3.5}
            />
            <text x={420} y={96} textAnchor="middle" fill={NEON.amber} fontSize={24} fontWeight={900}>
              WHAT MOST BUYERS SEE (SURFACE)
            </text>
            <text x={420} y={154} textAnchor="middle" fill={NEON.text} fontSize={31} fontWeight={900}>
              "PHONE GOT ₹10,000 COSTLIER"
            </text>
            <text x={420} y={208} textAnchor="middle" fill={NEON.muted} fontSize={23} fontWeight={700}>
              Sticker shock at checkout
            </text>

            {/* Dashed Divider / Waterline */}
            <line x1={45} y1={288} x2={795} y2={288} stroke={NEON.cyan} strokeWidth={4} strokeDasharray="14 10" />
            <rect x={275} y={266} width={290} height={44} rx={14} fill="#070913" stroke={NEON.cyan} strokeWidth={2.5} />
            <text x={420} y={296} textAnchor="middle" fill={NEON.cyan} fontSize={21} fontWeight={900}>
              HIDDEN BELOW SURFACE ↓
            </text>

            {/* Hidden Layer Vault (Illuminates on असली खेल) */}
            <GlowRect
              x={55}
              y={336}
              w={730}
              h={385}
              rx={30}
              stroke={revealOn > 0.2 ? NEON.pink : NEON.violet}
              fill={hiddenGlow > 0.2 ? "rgba(167,139,250,0.16)" : "#0b1227"}
              strokeWidth={5}
            />
            <text x={420} y={396} textAnchor="middle" fill={NEON.gold} fontSize={32} fontWeight={900}>
              असली खेल · THE HIDDEN GAME
            </text>

            {/* Three interconnected hidden drivers */}
            {[
              { x: 80, title: "AI BOOM", sub: "Buys wafers", c: NEON.pink },
              { x: 322, title: "CHIP BIDDING", sub: "Prices jump", c: NEON.amber },
              { x: 565, title: "RETAIL HIKE", sub: "Passed to you", c: NEON.cyan },
            ].map((item, idx) => (
              <g key={item.title}>
                <GlowRect
                  x={item.x}
                  y={435}
                  w={195}
                  h={175}
                  rx={22}
                  stroke={item.c}
                  fill="#091022"
                  strokeWidth={3.5}
                  opacity={0.75 + revealOn * 0.25}
                />
                <text x={item.x + 97} y={505} textAnchor="middle" fill={item.c} fontSize={22} fontWeight={900}>
                  {item.title}
                </text>
                <text x={item.x + 97} y={555} textAnchor="middle" fill={NEON.subtext} fontSize={21} fontWeight={700}>
                  {item.sub}
                </text>
                {idx < 2 ? (
                  <text x={item.x + 219} y={530} textAnchor="middle" fill={NEON.gold} fontSize={28} fontWeight={900}>
                    →
                  </text>
                ) : null}
              </g>
            ))}

            <text x={420} y={678} textAnchor="middle" fill={NEON.cyan} fontSize={23} fontWeight={900}>
              PHONES COMPETE WITH AI SERVERS FOR SILICON
            </text>
          </g>
        ),
      };
    }

    // 10: [ए आई|AI] की इस दौड़ ने आपके [बजट|Budget] वाले फोन को भी महंगा कर दिया।
    case 10: {
      const tRace = at(line, "दौड़", 0.62);
      const tBudget = at(line, "Budget", 1.51);
      const tMahanga = at(line, "महंगा", 2.75);
      const raceOn = ramp(sceneTime, tRace, 0.45);
      const budgetHit = ramp(sceneTime, tBudget, 0.4);
      const priceUp = ramp(sceneTime, tMahanga, 0.45);
      const rocketX = 140 + raceOn * 430;

      return {
        tag: "11 · EVEN BUDGET PHONES HIT",
        tagColor: NEON.pink,
        footerLeft: "AI ARMS RACE",
        footerRight: "BUDGET PHONES COSTLIER ↑",
        svg: (
          <g>
            {/* Top AI Race Speed Lane (visible at t=0.05) */}
            <GlowRect x={55} y={45} w={730} h={175} rx={26} stroke={NEON.pink} fill={NEON.panel} strokeWidth={4} />
            <text x={420} y={95} textAnchor="middle" fill={NEON.pink} fontSize={27} fontWeight={900}>
              GLOBAL AI RACE (ए आई की दौड़) →
            </text>
            {/* Track */}
            <rect x={95} y={125} width={650} height={58} rx={29} fill="#101a34" stroke="#334155" strokeWidth={2.5} />
            <line x1={120} y1={154} x2={rocketX} y2={154} stroke={NEON.cyan} strokeWidth={8} strokeLinecap="round" />
            <rect x={rocketX - 20} y={133} width={140} height={42} rx={21} fill={NEON.pink} />
            <text x={rocketX + 50} y={161} textAnchor="middle" fill="#070913" fontSize={21} fontWeight={900}>
              AI SPEED ⚡
            </text>

            {/* Downward Shockwaves */}
            {[230, 420, 610].map((ax) => (
              <g key={ax}>
                <line x1={ax} y1={225} x2={ax} y2={295} stroke={NEON.amber} strokeWidth={6} />
                <polygon points={`${ax - 12},285 ${ax + 12},285 ${ax},310`} fill={NEON.amber} />
              </g>
            ))}

            {/* Tier 1: Flagships */}
            <GlowRect x={55} y={325} w={325} h={375} rx={26} stroke={NEON.violet} fill={NEON.panel} strokeWidth={3.5} />
            <text x={217} y={385} textAnchor="middle" fill={NEON.violet} fontSize={28} fontWeight={900}>
              FLAGSHIP PHONES
            </text>
            <rect x={127} y={415} width={180} height={150} rx={24} fill="#131f3d" stroke={NEON.violet} strokeWidth={3.5} />
            <text x={217} y={484} textAnchor="middle" fill={NEON.subtext} fontSize={25} fontWeight={900}>
              ₹80K+
            </text>
            <text x={217} y={524} textAnchor="middle" fill={NEON.pink} fontSize={24} fontWeight={900}>
              → ₹90K+ ↑
            </text>
            <text x={217} y={638} textAnchor="middle" fill={NEON.muted} fontSize={23} fontWeight={800}>
              Expected to rise
            </text>

            {/* Tier 2: Budget Phones (Hero Callout!) */}
            <GlowRect
              x={415}
              y={325}
              w={370}
              h={375}
              rx={28}
              stroke={budgetHit > 0.2 ? NEON.gold : NEON.cyan}
              fill={priceUp > 0.2 ? "rgba(244,63,94,0.16)" : "#101b36"}
              strokeWidth={5}
            />
            <text x={600} y={385} textAnchor="middle" fill={NEON.gold} fontSize={30} fontWeight={900}>
              BUDGET PHONES!
            </text>
            <rect x={490} y={412} width={220} height={155} rx={24} fill="#091022" stroke={NEON.gold} strokeWidth={4} />
            <text x={600} y={480} textAnchor="middle" fill={NEON.subtext} fontSize={25} fontWeight={900}>
              ₹12K - ₹20K
            </text>
            <text x={600} y={525} textAnchor="middle" fill={NEON.rose} fontSize={27} fontWeight={900}>
              COSTLIER ↑
            </text>
            <rect x={455} y={602} width={290} height={58} rx={16} fill="rgba(251,191,36,0.18)" stroke={NEON.amber} strokeWidth={2.5} />
            <text x={600} y={639} textAnchor="middle" fill={NEON.gold} fontSize={23} fontWeight={900}>
              बजट फोन भी महंगा!
            </text>
          </g>
        ),
      };
    }

    // 11: इसलिए नया [मॉडल|Model] लेने से पहले पिछले साल के [डिस्काउंट|Discount] वाले फोन ज़रूर देखें।
    case 11: {
      const tModel = at(line, "Model", 0.64);
      const tPrev = at(line, "पिछले", 1.76);
      const tDiscount = at(line, "Discount", 2.56);
      const modelOn = ramp(sceneTime, tModel, 0.35);
      const prevOn = ramp(sceneTime, tPrev, 0.4);
      const discOn = ramp(sceneTime, tDiscount, 0.4);

      return {
        tag: "12 · SMART BUYER HACK",
        tagColor: NEON.emerald,
        footerLeft: "SKIP LAUNCH TAX",
        footerRight: "LAST-YEAR DISCOUNTS ✓",
        svg: (
          <g>
            {/* Left Card: New Model (Overpriced) */}
            <GlowRect
              x={55}
              y={55}
              w={345}
              h={505}
              rx={28}
              stroke={modelOn > 0.2 ? NEON.rose : "#475569"}
              fill={NEON.panel}
              strokeWidth={4}
            />
            <text x={227} y={114} textAnchor="middle" fill={NEON.rose} fontSize={26} fontWeight={900}>
              NEW MODEL
            </text>
            <rect x={125} y={145} width={204} height={210} rx={24} fill="#141e38" stroke={NEON.rose} strokeWidth={3.5} />
            <text x={227} y={244} textAnchor="middle" fill={NEON.subtext} fontSize={30} fontWeight={900}>
              2026
            </text>
            <text x={227} y={292} textAnchor="middle" fill={NEON.rose} fontSize={20} fontWeight={900}>
              HIGH CHIP COST
            </text>
            <text x={227} y={422} textAnchor="middle" fill={NEON.text} fontSize={42} fontWeight={900}>
              ₹34,999
            </text>
            <rect x={95} y={462} width={265} height={58} rx={16} fill="rgba(244,63,94,0.18)" stroke={NEON.rose} strokeWidth={2.5} />
            <text x={227} y={499} textAnchor="middle" fill={NEON.rose} fontSize={22} fontWeight={900}>
              ⚠ PAYS AI PREMIUM
            </text>

            {/* Right Card: Last Year Discounted Flagship/Model (Winner) */}
            <GlowRect
              x={435}
              y={55}
              w={355}
              h={505}
              rx={28}
              stroke={discOn > 0.2 || prevOn > 0.2 ? NEON.emerald : NEON.cyan}
              fill={discOn > 0.2 ? "rgba(74,222,128,0.14)" : NEON.panel}
              strokeWidth={5}
            />
            <text x={612} y={114} textAnchor="middle" fill={NEON.emerald} fontSize={26} fontWeight={900}>
              LAST YEAR MODEL
            </text>
            <rect x={510} y={145} width={204} height={210} rx={24} fill="#0e2230" stroke={NEON.emerald} strokeWidth={4} />
            <text x={612} y={244} textAnchor="middle" fill={NEON.gold} fontSize={30} fontWeight={900}>
              PRO
            </text>
            <text x={612} y={292} textAnchor="middle" fill={NEON.emerald} fontSize={20} fontWeight={900}>
              GREAT SPECS
            </text>
            <text x={612} y={422} textAnchor="middle" fill={NEON.gold} fontSize={42} fontWeight={900}>
              ₹24,999
            </text>
            <rect
              x={475}
              y={462}
              width={275}
              height={58}
              rx={16}
              fill={discOn > 0.2 ? NEON.emerald : "rgba(74,222,128,0.2)"}
              stroke={NEON.emerald}
              strokeWidth={3}
            />
            <text
              x={612}
              y={499}
              textAnchor="middle"
              fill={discOn > 0.2 ? "#070913" : NEON.emerald}
              fontSize={24}
              fontWeight={900}
            >
              ✓ DISCOUNT DEAL!
            </text>

            {/* Bottom Smart Advice Bar */}
            <GlowRect x={55} y={595} w={735} h={120} rx={24} stroke={NEON.emerald} fill={NEON.panel} />
            <text x={422} y={646} textAnchor="middle" fill={NEON.gold} fontSize={28} fontWeight={900}>
              SAVE UP TO ₹10,000 WITH LAST YEAR'S MODEL
            </text>
            <text x={422} y={688} textAnchor="middle" fill={NEON.subtext} fontSize={23} fontWeight={700}>
              डिस्काउंट वाले पिछले साल के फोन ज़रूर देखें ✓
            </text>
          </g>
        ),
      };
    }

    // 12: और अगली बार जब [शॉपिंग|Shopping] ऐप खोलें, तो याद रखिए कि...
    default: {
      const tShop = at(line, "Shopping", 1.09);
      const tRemember = at(line, "याद", 2.57);
      const shopOn = ramp(sceneTime, tShop, 0.4);
      const remOn = ramp(sceneTime, tRemember, 0.35);

      return {
        tag: "13 · REMEMBER THIS NEXT TIME",
        tagColor: NEON.gold,
        footerLeft: "AI ↔ PHONE PRICES",
        footerRight: "REMEMBER THIS LINK →",
        svg: (
          <g>
            {/* Three Connected Pillars forming the full loop */}
            <GlowRect
              x={55}
              y={65}
              w={204}
              h={235}
              rx={26}
              stroke={shopOn > 0.2 ? NEON.cyan : NEON.sky}
              fill={NEON.panel}
              strokeWidth={4}
            />
            <text x={157} y={128} textAnchor="middle" fill={NEON.cyan} fontSize={24} fontWeight={900}>
              SHOPPING APP
            </text>
            <text x={157} y={195} textAnchor="middle" fill={NEON.gold} fontSize={44} fontWeight={900}>
              ₹↑
            </text>
            <text x={157} y={258} textAnchor="middle" fill={NEON.subtext} fontSize={20} fontWeight={800}>
              Higher price tag
            </text>

            <text x={288} y={195} textAnchor="middle" fill={NEON.amber} fontSize={32} fontWeight={900}>
              ←
            </text>

            <GlowRect x={318} y={65} w={204} h={235} rx={26} stroke={NEON.violet} fill={NEON.panel} strokeWidth={4} />
            <text x={420} y={128} textAnchor="middle" fill={NEON.violet} fontSize={24} fontWeight={900}>
              RAM & CHIPS
            </text>
            <ChipIcon cx={420} cy={195} size={64} stroke={NEON.violet} label="RAM" />
            <text x={420} y={268} textAnchor="middle" fill={NEON.subtext} fontSize={20} fontWeight={800}>
              Tighter supply
            </text>

            <text x={551} y={195} textAnchor="middle" fill={NEON.pink} fontSize={32} fontWeight={900}>
              ←
            </text>

            <GlowRect x={581} y={65} w={204} h={235} rx={26} stroke={NEON.pink} fill={NEON.panel} strokeWidth={4} />
            <text x={683} y={128} textAnchor="middle" fill={NEON.pink} fontSize={24} fontWeight={900}>
              AI CENTERS
            </text>
            <text x={683} y={200} textAnchor="middle" fill={NEON.pink} fontSize={44} fontWeight={900}>
              AI ⚡
            </text>
            <text x={683} y={258} textAnchor="middle" fill={NEON.subtext} fontSize={20} fontWeight={800}>
              Millions of chips
            </text>

            {/* Bottom Loop Callout */}
            <GlowRect
              x={55}
              y={360}
              w={730}
              h={345}
              rx={32}
              stroke={remOn > 0.2 ? NEON.gold : NEON.cyan}
              fill={remOn > 0.2 ? "rgba(253,224,71,0.10)" : NEON.panel}
              strokeWidth={5}
            />
            <text x={420} y={448} textAnchor="middle" fill={NEON.gold} fontSize={42} fontWeight={900}>
              याद रखिए... REMEMBER!
            </text>
            <text x={420} y={518} textAnchor="middle" fill={NEON.text} fontSize={26} fontWeight={800}>
              AI DATA CENTERS ARE WHY YOUR NEXT PHONE
            </text>
            <text x={420} y={564} textAnchor="middle" fill={NEON.cyan} fontSize={27} fontWeight={900}>
              COSTS UP TO ₹10,000 MORE →
            </text>

            <rect x={225} y={606} width={390} height={60} rx={18} fill="#070d1d" stroke={NEON.emerald} strokeWidth={3} />
            <text x={420} y={644} textAnchor="middle" fill={NEON.emerald} fontSize={23} fontWeight={900}>
              SMART BUYER = COMPARE & SAVE
            </text>
          </g>
        ),
      };
    }
  }
}

export const EpisodeE03: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
                backgroundColor: "rgba(2, 6, 23, 0.88)",
                boxShadow: `0 0 24px ${visual.tagColor}33`,
                fontSize: 32,
                fontWeight: 900,
                letterSpacing: "0.04em",
                color: visual.tagColor,
              }}
            >
              {visual.tag}
            </div>

            {/* Central Safe Diagram Stage (strictly above y=1380) */}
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

            {/* Bottom Safe Status Strip inside stage */}
            <div
              style={{
                flexShrink: 0,
                boxSizing: "border-box",
                width: "100%",
                padding: "14px 24px",
                borderRadius: 16,
                backgroundColor: "rgba(2, 6, 23, 0.82)",
                border: "1.5px solid rgba(34, 211, 238, 0.35)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                fontSize: 22,
                fontWeight: 800,
                color: NEON.subtext,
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
  id: "e03",
  component: EpisodeE03,
  flags: { neon: true },
};

export default def;
