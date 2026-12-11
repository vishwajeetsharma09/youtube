import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at, clamp01 } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps, LineTiming } from "../types.ts";

const PALETTE = {
  whatsapp: "#25d366",
  emerald: "#4ade80",
  cyan: "#38bdf8",
  cyanBright: "#22d3ee",
  violet: "#a78bfa",
  amber: "#fbbf24",
  gold: "#fde047",
  rose: "#f43f5e",
  crimson: "#ef4444",
  panel: "#0b1326",
  panelDark: "#070c18",
  panelTwist: "#1c0d19",
  twistBackdrop: "#140814",
  card: "#131e36",
  borderMuted: "#334155",
  text: "#f8fafc",
  subtext: "#cbd5e1",
  muted: "#94a3b8",
};

const SVG_FONT = '"Segoe UI", Inter, system-ui, sans-serif';

interface SceneVisual {
  tag: string;
  tagColor: string;
  twistMode?: boolean;
  footerLeft: string;
  footerRight: string;
  svg: React.ReactNode;
}

function ramp(t: number, start: number, dur = 0.35): number {
  return clamp01((t - start) / Math.max(0.05, dur));
}

function scaleAround(cx: number, cy: number, s: number): string {
  return `translate(${cx}, ${cy}) scale(${s}) translate(${-cx}, ${-cy})`;
}

function Card({
  x,
  y,
  w,
  h,
  rx = 26,
  stroke,
  fill = PALETTE.panel,
  strokeWidth = 4,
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
  opacity?: number;
}) {
  return (
    <g opacity={opacity}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth + 7}
        opacity={0.14}
      />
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

function PhoneBody({
  x,
  y,
  w,
  h,
  accent,
  headerText,
  headerColor = PALETTE.subtext,
  statusText,
  statusColor = PALETTE.cyan,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  headerText?: string;
  headerColor?: string;
  statusText?: string;
  statusColor?: string;
  children?: React.ReactNode;
}) {
  const pad = 18;
  const sx = x + pad;
  const sy = y + 48;
  const sw = w - pad * 2;
  const sh = h - 72;

  return (
    <g>
      <Card x={x} y={y} w={w} h={h} rx={40} stroke={accent} fill="#080f1f" strokeWidth={5} />
      <rect x={x + w / 2 - 46} y={y + 18} width={92} height={10} rx={5} fill="#334155" />
      <rect x={sx} y={sy} width={sw} height={sh} rx={24} fill="#101b33" stroke="#28354f" strokeWidth={2} />

      {headerText ? (
        <g>
          <rect x={sx + 16} y={sy + 18} width={sw - 32} height={46} rx={14} fill="#182747" />
          <text
            x={x + w / 2}
            y={sy + 49}
            textAnchor="middle"
            fill={headerColor}
            fontSize={22}
            fontWeight={900}
          >
            {headerText}
          </text>
        </g>
      ) : null}

      {children}

      {statusText ? (
        <g>
          <rect
            x={sx + 16}
            y={sy + sh - 70}
            width={sw - 32}
            height={52}
            rx={14}
            fill="rgba(7, 12, 24, 0.94)"
            stroke={statusColor}
            strokeWidth={3}
          />
          <text
            x={x + w / 2}
            y={sy + sh - 36}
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

function ChatBubbleIcon({ cx, cy, r = 54, color = PALETTE.whatsapp }: { cx: number; cy: number; r?: number; color?: string }) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle cx={0} cy={0} r={r} fill={color} />
      <path
        d={`M ${-r * 0.42} ${r * 0.44} L ${-r * 0.14} ${r * 0.34} A ${r * 0.48} ${r * 0.48} 0 1 0 ${-r * 0.34} ${r * 0.16} Z`}
        fill="#ffffff"
        opacity={0.95}
      />
      <rect x={-r * 0.22} y={-r * 0.14} width={r * 0.44} height={r * 0.11} rx={4} fill={color} />
      <rect x={-r * 0.22} y={r * 0.05} width={r * 0.30} height={r * 0.11} rx={4} fill={color} />
    </g>
  );
}

function WarnTriangle({ cx, cy, size = 76, color = PALETTE.rose }: { cx: number; cy: number; size?: number; color?: string }) {
  const h = size * 0.88;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <polygon
        points={`0,${-h * 0.58} ${size * 0.56},${h * 0.44} ${-size * 0.56},${h * 0.44}`}
        fill="rgba(244,63,94,0.22)"
        stroke={color}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <rect x={-5} y={-h * 0.24} width={10} height={h * 0.36} rx={5} fill={color} />
      <circle cx={0} cy={h * 0.25} r={6} fill={color} />
    </g>
  );
}

function PadlockIcon({
  cx,
  cy,
  scale = 1,
  color = PALETTE.rose,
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
        d={locked ? "M -22 -14 L -22 -32 A 22 22 0 0 1 22 -32 L 22 -14" : "M -22 -14 L -22 -34 A 22 22 0 0 1 22 -34 L 22 -24"}
        fill="none"
        stroke={color}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <rect x={-34} y={-14} width={68} height={52} rx={14} fill="#0b1326" stroke={color} strokeWidth={5} />
      <circle cx={0} cy={8} r={8} fill={color} />
      <rect x={-4} y={10} width={8} height={15} rx={4} fill={color} />
    </g>
  );
}

function ShieldIcon({
  cx,
  cy,
  scale = 1,
  stroke = PALETTE.emerald,
  fill = "rgba(74, 222, 128, 0.14)",
  cracked = false,
}: {
  cx: number;
  cy: number;
  scale?: number;
  stroke?: string;
  fill?: string;
  cracked?: boolean;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <path
        d="M 0 -56 L 48 -36 L 48 6 C 48 36 22 54 0 64 C -22 54 -48 36 -48 6 L -48 -36 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={5.5}
        strokeLinejoin="round"
      />
      {cracked ? (
        <path
          d="M -6 -42 L 10 -14 L -8 6 L 12 36"
          fill="none"
          stroke={PALETTE.rose}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M -18 4 L -4 18 L 22 -14"
          fill="none"
          stroke={stroke}
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

function GearEngineIcon({
  cx,
  cy,
  r = 56,
  angleDeg = 0,
  color = PALETTE.cyanBright,
}: {
  cx: number;
  cy: number;
  r?: number;
  angleDeg?: number;
  color?: string;
}) {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}>
      {teeth.map((deg) => (
        <rect
          key={deg}
          x={-10}
          y={-r - 12}
          width={20}
          height={20}
          rx={5}
          fill={color}
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx={0} cy={0} r={r} fill="#0b1326" stroke={color} strokeWidth={6} />
      <circle cx={0} cy={0} r={r * 0.45} fill="rgba(56, 189, 248, 0.16)" stroke={color} strokeWidth={4} />
    </g>
  );
}

function LinkChainIcon({ cx, cy, scale = 1, color = PALETTE.rose }: { cx: number; cy: number; scale?: number; color?: string }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale}) rotate(-18)`}>
      <rect x={-52} y={-20} width={58} height={40} rx={20} fill="none" stroke={color} strokeWidth={8} />
      <rect x={-6} y={-20} width={58} height={40} rx={20} fill="none" stroke={color} strokeWidth={8} />
    </g>
  );
}

function renderSceneVisual(lineIndex: number, line: LineTiming, sceneTime: number): SceneVisual {
  switch (lineIndex) {
    // 0: You open WhatsApp every single day — yet why is it blocking outdated iOS versions right now?
    case 0: {
      const tWhatsApp = at(line, "WhatsApp", 0.735);
      const tBlocking = at(line, "blocking", 4.302);
      const tOutdated = at(line, "outdated", 5.142);
      const tIOS = at(line, "iOS", 5.981);

      const appPulse = ramp(sceneTime, tWhatsApp, 0.4);
      const blockHit = ramp(sceneTime, tBlocking, 0.35);
      const oldIos = ramp(sceneTime, tOutdated, 0.35);
      const iosPop = ramp(sceneTime, tIOS, 0.35);
      const ringBeat = (sceneTime * 1.5) % 1;
      const isBlocked = blockHit > 0.25;

      return {
        tag: "01 · iOS LOCKOUT ALERT",
        tagColor: isBlocked ? PALETTE.rose : PALETTE.whatsapp,
        footerLeft: "OPENED EVERY DAY",
        footerRight: isBlocked ? "OLDER iOS BLOCKED!" : "WHY BLOCKING NOW?",
        svg: (
          <g>
            {/* Left hero iPhone visible immediately at t=0.05 */}
            <PhoneBody
              x={50}
              y={45}
              w={345}
              h={690}
              accent={isBlocked ? PALETTE.rose : PALETTE.whatsapp}
              headerText={oldIos > 0.3 ? "OLD iOS VERSION" : "iPHONE · DAILY CHAT"}
              headerColor={oldIos > 0.3 ? PALETTE.amber : PALETTE.whatsapp}
              statusText={isBlocked ? "✕ ACCESS BLOCKED" : "OPENING APP..."}
              statusColor={isBlocked ? PALETTE.rose : PALETTE.whatsapp}
            >
              {/* WhatsApp icon centered inside phone */}
              <circle
                cx={222}
                cy={290}
                r={74 + ringBeat * 22}
                fill="none"
                stroke={isBlocked ? PALETTE.rose : PALETTE.whatsapp}
                strokeWidth={4}
                opacity={0.7 - ringBeat * 0.5}
              />
              <ChatBubbleIcon
                cx={222}
                cy={290}
                r={62 + appPulse * 6}
                color={isBlocked ? "#334155" : PALETTE.whatsapp}
              />

              {/* Crisp swap: normal chat activity early -> solid BLOCKED slam on "blocking" */}
              {isBlocked ? (
                <g transform={scaleAround(222, 476, 0.92 + blockHit * 0.08)}>
                  <rect
                    x={90}
                    y={415}
                    width={264}
                    height={122}
                    rx={20}
                    fill="#260c16"
                    stroke={PALETTE.rose}
                    strokeWidth={4}
                  />
                  <text x={222} y={468} textAnchor="middle" fill={PALETTE.rose} fontSize={36} fontWeight={900}>
                    BLOCKED
                  </text>
                  <text x={222} y={512} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={800}>
                    UPDATE REQUIRED
                  </text>
                </g>
              ) : (
                <g>
                  <rect x={96} y={415} width={252} height={54} rx={16} fill="#14532d" stroke={PALETTE.whatsapp} strokeWidth={2.5} />
                  <text x={222} y={449} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={800}>
                    CHATS ACTIVE ✓
                  </text>
                  <rect x={96} y={484} width={206} height={46} rx={14} fill="#182747" stroke="#334155" strokeWidth={2} />
                  <text x={199} y={515} textAnchor="middle" fill={PALETTE.cyan} fontSize={21} fontWeight={800}>
                    12 NEW MESSAGES
                  </text>
                </g>
              )}
            </PhoneBody>

            {/* Right Top: Giant Mystery Question Badge */}
            <Card
              x={430}
              y={45}
              w={365}
              h={325}
              stroke={isBlocked ? PALETTE.rose : PALETTE.amber}
              fill={isBlocked ? "rgba(244, 63, 94, 0.14)" : PALETTE.panel}
            />
            <text x={612} y={176} textAnchor="middle" fill={PALETTE.gold} fontSize={124} fontWeight={900}>
              ?
            </text>
            <text x={612} y={240} textAnchor="middle" fill={PALETTE.text} fontSize={30} fontWeight={900}>
              WHY BLOCKING
            </text>
            <text x={612} y={280} textAnchor="middle" fill={isBlocked ? PALETTE.rose : PALETTE.amber} fontSize={30} fontWeight={900}>
              OLDER iPHONES?
            </text>
            <rect x={470} y={306} width={285} height={42} rx={12} fill="#070c18" stroke="#1e293b" strokeWidth={2} />
            <text x={612} y={334} textAnchor="middle" fill={PALETTE.whatsapp} fontSize={22} fontWeight={800}>
              USED EVERY DAY
            </text>

            {/* Right Bottom: Outdated iOS Target Card */}
            <Card
              x={430}
              y={395}
              w={365}
              h={340}
              stroke={iosPop > 0.3 ? PALETTE.rose : PALETTE.cyan}
            />
            <text x={612} y={450} textAnchor="middle" fill={PALETTE.muted} fontSize={23} fontWeight={800}>
              TARGETED SYSTEM
            </text>
            <text x={612} y={546} textAnchor="middle" fill={iosPop > 0.3 ? PALETTE.rose : PALETTE.cyanBright} fontSize={84} fontWeight={900}>
              iOS
            </text>
            <rect
              x={468}
              y={584}
              width={288}
              height={54}
              rx={14}
              fill={oldIos > 0.3 ? "rgba(244, 63, 94, 0.22)" : "#131e36"}
              stroke={oldIos > 0.3 ? PALETTE.rose : "#475569"}
              strokeWidth={3}
            />
            <text
              x={612}
              y={619}
              textAnchor="middle"
              fill={oldIos > 0.3 ? PALETTE.rose : PALETTE.subtext}
              fontSize={23}
              fontWeight={900}
            >
              {oldIos > 0.3 ? "OUTDATED VERSIONS" : "CHECK VERSION"}
            </text>
            <text x={612} y={692} textAnchor="middle" fill={PALETTE.amber} fontSize={24} fontWeight={900}>
              HAPPENING RIGHT NOW
            </text>
          </g>
        ),
      };
    }

    // 1: You grab your phone, tap that green icon, and text a friend before coffee.
    case 1: {
      const tTap = at(line, "tap", 1.546);
      const tGreen = at(line, "green", 2.222);
      const tText = at(line, "text", 3.381);
      const tCoffee = at(line, "coffee", 5.120);

      const tapPop = ramp(sceneTime, tTap, 0.35);
      const greenGlow = ramp(sceneTime, tGreen, 0.35);
      const chatPop = ramp(sceneTime, tText, 0.45);
      const coffeeSteam = ramp(sceneTime, tCoffee, 0.45);
      const steamDrift = (sceneTime * 28) % 24;

      return {
        tag: "02 · NORMAL MORNING ROUTINE",
        tagColor: PALETTE.whatsapp,
        footerLeft: "GREEN CHAT ICON",
        footerRight: coffeeSteam > 0.3 ? "BEFORE MORNING COFFEE" : "QUICK TEXT TO FRIEND",
        svg: (
          <g>
            {/* Left Phone showing green icon & chat bubbles */}
            <PhoneBody
              x={55}
              y={45}
              w={365}
              h={690}
              accent={PALETTE.whatsapp}
              headerText="7:15 AM · HOME"
              headerColor={PALETTE.text}
              statusText={chatPop > 0.3 ? "✓ MESSAGE SENT" : "TAP GREEN ICON"}
              statusColor={PALETTE.whatsapp}
            >
              {/* Top app icon row with clean vector icons */}
              <rect x={116} y={152} width={96} height={96} rx={22} fill="#1e293b" stroke="#334155" strokeWidth={2.5} />
              <circle cx={164} cy={200} r={24} fill="none" stroke={PALETTE.cyan} strokeWidth={4} />
              <line x1={164} y1={200} x2={164} y2={185} stroke={PALETTE.cyan} strokeWidth={4} strokeLinecap="round" />
              <line x1={164} y1={200} x2={176} y2={206} stroke={PALETTE.amber} strokeWidth={4} strokeLinecap="round" />

              <rect x={232} y={152} width={96} height={96} rx={22} fill="#1e293b" stroke="#334155" strokeWidth={2.5} />
              <circle cx={280} cy={200} r={22} fill="none" stroke={PALETTE.violet} strokeWidth={4} />
              <circle cx={280} cy={200} r={9} fill={PALETTE.violet} />

              {/* Hero green icon */}
              <g transform={scaleAround(164, 326, 1 + Math.sin(tapPop * Math.PI) * 0.14)}>
                <rect
                  x={116}
                  y={278}
                  width={96}
                  height={96}
                  rx={24}
                  fill={PALETTE.whatsapp}
                  stroke={greenGlow > 0.3 ? "#ffffff" : PALETTE.emerald}
                  strokeWidth={greenGlow > 0.3 ? 5 : 3}
                />
                <ChatBubbleIcon cx={164} cy={326} r={33} color={PALETTE.whatsapp} />
              </g>

              {/* Tap ring */}
              {tapPop > 0.05 ? (
                <circle
                  cx={164}
                  cy={326}
                  r={50 + tapPop * 26}
                  fill="none"
                  stroke={PALETTE.gold}
                  strokeWidth={4}
                  opacity={1 - tapPop * 0.75}
                />
              ) : null}

              {/* Second slot + label */}
              <rect x={232} y={278} width={96} height={96} rx={22} fill="#1e293b" stroke="#334155" strokeWidth={2.5} />
              <text x={280} y={334} textAnchor="middle" fill={PALETTE.muted} fontSize={22} fontWeight={800}>
                MAIL
              </text>

              {/* Chat preview box sliding in */}
              <g opacity={0.3 + chatPop * 0.7} transform={`translate(0, ${(1 - chatPop) * 16})`}>
                <rect x={95} y={422} width={285} height={72} rx={18} fill="#14532d" stroke={PALETTE.whatsapp} strokeWidth={3} />
                <text x={237} y={466} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={900}>
                  &quot;Hey! Coffee soon?&quot;
                </text>
                <rect x={95} y={512} width={225} height={58} rx={16} fill="#1e293b" stroke="#475569" strokeWidth={2.5} />
                <text x={207} y={549} textAnchor="middle" fill={PALETTE.cyan} fontSize={22} fontWeight={800}>
                  &quot;On my way!&quot;
                </text>
              </g>
            </PhoneBody>

            {/* Right Top: Green Icon Callout */}
            <Card x={455} y={45} w={340} h={310} stroke={greenGlow > 0.3 ? PALETTE.whatsapp : PALETTE.emerald} />
            <ChatBubbleIcon cx={625} cy={150} r={58} color={PALETTE.whatsapp} />
            <text x={625} y={256} textAnchor="middle" fill={PALETTE.whatsapp} fontSize={32} fontWeight={900}>
              TAP &amp; CHAT
            </text>
            <text x={625} y={298} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={800}>
              TEXT A FRIEND FAST
            </text>

            {/* Right Bottom: Coffee Cup Card */}
            <Card
              x={455}
              y={385}
              w={340}
              h={350}
              stroke={coffeeSteam > 0.3 ? PALETTE.amber : "#475569"}
              fill={coffeeSteam > 0.3 ? "rgba(251, 191, 36, 0.10)" : PALETTE.panel}
            />
            <g transform="translate(625, 535)">
              {[-28, 0, 28].map((sx, idx) => (
                <path
                  key={idx}
                  d={`M ${sx} -64 Q ${sx - 10} -84 ${sx} -102`}
                  fill="none"
                  stroke={PALETTE.amber}
                  strokeWidth={5}
                  strokeLinecap="round"
                  opacity={0.35 + coffeeSteam * 0.65}
                  transform={`translate(0, ${-steamDrift * 0.35})`}
                />
              ))}
              <path d="M -56 -48 L 56 -48 L 44 38 Q 0 54 -44 38 Z" fill="#1e293b" stroke={PALETTE.amber} strokeWidth={5} />
              <path d="M 52 -32 C 84 -32 84 18 48 18" fill="none" stroke={PALETTE.amber} strokeWidth={6} />
              <rect x={-72} y={44} width={144} height={14} rx={7} fill={PALETTE.amber} />
            </g>
            <text x={625} y={648} textAnchor="middle" fill={PALETTE.gold} fontSize={30} fontWeight={900}>
              BEFORE COFFEE
            </text>
            <text x={625} y={690} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={800}>
              EVERYDAY HABIT
            </text>
          </g>
        ),
      };
    }

    // 2: Then a warning hits — update [eye oh ess|iOS], or lose access.
    case 2: {
      const tWarn = at(line, "warning", 0.533);
      const tHits = at(line, "hits", 1.155);
      const tIOS = at(line, "iOS", 2.221);
      const tLose = at(line, "lose", 3.287);

      const warnPop = ramp(sceneTime, tWarn, 0.35);
      const slam = ramp(sceneTime, tHits, 0.3);
      const iosPop = ramp(sceneTime, tIOS, 0.35);
      const lockout = ramp(sceneTime, tLose, 0.35);

      return {
        tag: "03 · SUDDEN LOCKOUT WARNING",
        tagColor: PALETTE.rose,
        footerLeft: "WARNING POPUP HITS",
        footerRight: lockout > 0.3 ? "UPDATE OR LOSE ACCESS" : "iOS UPDATE REQUIRED",
        svg: (
          <g>
            {/* Big Center-Left Phone with Modal Slam */}
            <PhoneBody
              x={55}
              y={45}
              w={370}
              h={690}
              accent={PALETTE.rose}
              headerText="WHATSAPP ALERT"
              headerColor={PALETTE.rose}
              statusText={lockout > 0.3 ? "LOCKED UNTIL UPDATE" : "ACTION REQUIRED"}
              statusColor={PALETTE.rose}
            >
              <g transform={scaleAround(240, 380, 0.92 + slam * 0.08)}>
                <rect
                  x={92}
                  y={195}
                  width={296}
                  height={370}
                  rx={26}
                  fill="#190e19"
                  stroke={PALETTE.rose}
                  strokeWidth={4.5}
                />
                <WarnTriangle cx={240} cy={270} size={74} color={warnPop > 0.2 ? PALETTE.rose : PALETTE.amber} />
                <text x={240} y={356} textAnchor="middle" fill={PALETTE.text} fontSize={32} fontWeight={900}>
                  UPDATE iOS
                </text>
                <text x={240} y={396} textAnchor="middle" fill={PALETTE.amber} fontSize={22} fontWeight={800}>
                  VERSION TOO OLD
                </text>
                <rect x={120} y={432} width={240} height={50} rx={14} fill={PALETTE.whatsapp} />
                <text x={240} y={465} textAnchor="middle" fill="#06120c" fontSize={23} fontWeight={900}>
                  UPDATE NOW
                </text>
                <rect x={120} y={494} width={240} height={46} rx={14} fill="rgba(244,63,94,0.18)" stroke={PALETTE.rose} strokeWidth={2.5} />
                <text x={240} y={525} textAnchor="middle" fill={PALETTE.rose} fontSize={21} fontWeight={900}>
                  ✕ NO ACCESS
                </text>
              </g>
            </PhoneBody>

            {/* Right Top Card: Option A */}
            <Card
              x={460}
              y={45}
              w={335}
              h={315}
              stroke={iosPop > 0.3 ? PALETTE.cyanBright : PALETTE.cyan}
              fill={iosPop > 0.3 ? "rgba(34, 211, 238, 0.14)" : PALETTE.panel}
            />
            <text x={627} y={102} textAnchor="middle" fill={PALETTE.cyan} fontSize={24} fontWeight={900}>
              CHOICE A
            </text>
            <text x={627} y={188} textAnchor="middle" fill={PALETTE.gold} fontSize={68} fontWeight={900}>
              iOS ↑
            </text>
            <text x={627} y={248} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
              UPDATE SYSTEM
            </text>
            <text x={627} y={292} textAnchor="middle" fill={PALETTE.emerald} fontSize={23} fontWeight={800}>
              KEEP CHATTING ✓
            </text>

            {/* Right Bottom Card: Option B */}
            <Card
              x={460}
              y={395}
              w={335}
              h={340}
              stroke={PALETTE.rose}
              fill={lockout > 0.3 ? "rgba(244, 63, 94, 0.22)" : PALETTE.panel}
            />
            <text x={627} y={452} textAnchor="middle" fill={PALETTE.rose} fontSize={24} fontWeight={900}>
              CHOICE B
            </text>
            <PadlockIcon cx={627} cy={538} scale={1.15} color={PALETTE.rose} locked={true} />
            <text x={627} y={634} textAnchor="middle" fill={PALETTE.rose} fontSize={34} fontWeight={900}>
              LOSE ACCESS
            </text>
            <text x={627} y={678} textAnchor="middle" fill={PALETTE.subtext} fontSize={23} fontWeight={800}>
              APP LOCKS OUT ✕
            </text>
          </g>
        ),
      };
    }

    // 3: Wait — it gets weirder.
    case 3: {
      const tWait = at(line, "Wait", 0.05);
      const tWeirder = at(line, "weirder", 1.389);
      const waitPop = ramp(sceneTime, tWait, 0.25);
      const weirdFlip = ramp(sceneTime, tWeirder, 0.35);
      const pulse = (sceneTime * 2.2) % 1;

      return {
        tag: "04 · WAIT A SECOND",
        tagColor: PALETTE.amber,
        footerLeft: "NOT JUST AN OLD APP",
        footerRight: weirdFlip > 0.3 ? "IT GETS WEIRDER!" : "LOOK CLOSER...",
        svg: (
          <g>
            {/* Giant Center Focal Card */}
            <Card
              x={65}
              y={55}
              w={710}
              h={670}
              rx={38}
              stroke={weirdFlip > 0.3 ? PALETTE.amber : PALETTE.cyanBright}
              fill={weirdFlip > 0.3 ? "rgba(251, 191, 36, 0.12)" : PALETTE.panel}
              strokeWidth={5}
            />

            {[0, 1, 2].map((i) => {
              const r = 105 + i * 70 + pulse * 30;
              return (
                <circle
                  key={i}
                  cx={420}
                  cy={330}
                  r={r}
                  fill="none"
                  stroke={weirdFlip > 0.3 ? PALETTE.amber : PALETTE.cyanBright}
                  strokeWidth={3.5}
                  opacity={0.35 - i * 0.08}
                  strokeDasharray="16 12"
                />
              );
            })}

            <text
              x={420}
              y={170}
              textAnchor="middle"
              fill={PALETTE.amber}
              fontSize={56}
              fontWeight={900}
              opacity={0.65 + waitPop * 0.35}
            >
              WAIT...
            </text>

            <g transform={scaleAround(420, 330, 1 + weirdFlip * 0.08)}>
              <circle cx={420} cy={330} r={112} fill="#080f1f" stroke={PALETTE.gold} strokeWidth={6} />
              <text x={420} y={376} textAnchor="middle" fill={PALETTE.gold} fontSize={132} fontWeight={900}>
                ?!
              </text>
            </g>

            <rect
              x={130}
              y={492}
              width={580}
              height={102}
              rx={24}
              fill={weirdFlip > 0.3 ? "rgba(244, 63, 94, 0.22)" : "#0b1326"}
              stroke={weirdFlip > 0.3 ? PALETTE.rose : PALETTE.amber}
              strokeWidth={4}
            />
            <text
              x={420}
              y={558}
              textAnchor="middle"
              fill={weirdFlip > 0.3 ? PALETTE.gold : PALETTE.text}
              fontSize={46}
              fontWeight={900}
            >
              IT GETS WEIRDER
            </text>

            <text x={420} y={662} textAnchor="middle" fill={PALETTE.cyan} fontSize={27} fontWeight={800}>
              THIS IS NOT WHAT YOU EXPECT
            </text>
          </g>
        ),
      };
    }

    // 4: Reports show this isn't about a bug inside WhatsApp itself.
    case 4: {
      const tReports = at(line, "Reports", 0.05);
      const tIsnt = at(line, "isn't", 1.446);
      const tBug = at(line, "bug", 2.507);
      const tWhatsApp = at(line, "WhatsApp", 3.375);

      const repIn = ramp(sceneTime, tReports, 0.35);
      const crossOut = ramp(sceneTime, Math.min(tIsnt, tBug), 0.45);
      const appClean = ramp(sceneTime, tWhatsApp, 0.35);

      return {
        tag: "05 · SECURITY REPORTS",
        tagColor: PALETTE.cyan,
        footerLeft: "SECURITY REPORT FINDINGS",
        footerRight: crossOut > 0.3 ? "NOT A WHATSAPP BUG ✕" : "CHECKING APP CODE",
        svg: (
          <g>
            {/* Left: Security Report Card */}
            <Card x={50} y={60} w={350} h={660} stroke={PALETTE.cyan} />
            <text x={225} y={120} textAnchor="middle" fill={PALETTE.cyan} fontSize={27} fontWeight={900}>
              SECURITY REPORT
            </text>
            <rect x={85} y={150} width={280} height={18} rx={9} fill="#1e293b" />
            <rect x={85} y={188} width={235} height={18} rx={9} fill="#1e293b" />

            <g transform={`translate(225, 360) scale(${0.92 + repIn * 0.08})`}>
              <circle cx={0} cy={0} r={104} fill="#080f1f" stroke={crossOut > 0.3 ? PALETTE.rose : PALETTE.amber} strokeWidth={5} />
              <ellipse cx={0} cy={10} rx={36} ry={46} fill={PALETTE.amber} />
              <circle cx={0} cy={-40} r={22} fill={PALETTE.amber} />
              {[-28, 0, 28].map((ly) => (
                <g key={ly}>
                  <line x1={-36} y1={ly + 6} x2={-62} y2={ly - 4} stroke={PALETTE.amber} strokeWidth={6} strokeLinecap="round" />
                  <line x1={36} y1={ly + 6} x2={62} y2={ly - 4} stroke={PALETTE.amber} strokeWidth={6} strokeLinecap="round" />
                </g>
              ))}
              <line
                x1={-78}
                y1={-78}
                x2={78}
                y2={78}
                stroke={PALETTE.rose}
                strokeWidth={14}
                strokeLinecap="round"
                opacity={0.2 + crossOut * 0.8}
              />
            </g>

            <rect
              x={80}
              y={525}
              width={290}
              height={150}
              rx={22}
              fill={crossOut > 0.3 ? "rgba(244, 63, 94, 0.18)" : "#131e36"}
              stroke={PALETTE.rose}
              strokeWidth={3.5}
            />
            <text x={225} y={588} textAnchor="middle" fill={PALETTE.rose} fontSize={32} fontWeight={900}>
              ✕ NOT AN
            </text>
            <text x={225} y={634} textAnchor="middle" fill={PALETTE.text} fontSize={32} fontWeight={900}>
              APP BUG
            </text>

            {/* Right: WhatsApp App Container */}
            <Card
              x={435}
              y={60}
              w={355}
              h={660}
              stroke={appClean > 0.3 ? PALETTE.emerald : PALETTE.whatsapp}
              fill={appClean > 0.3 ? "rgba(74, 222, 128, 0.08)" : PALETTE.panel}
            />
            <text x={612} y={120} textAnchor="middle" fill={PALETTE.whatsapp} fontSize={27} fontWeight={900}>
              WHATSAPP APP
            </text>
            <ChatBubbleIcon cx={612} cy={270} r={74} color={PALETTE.whatsapp} />

            <rect
              x={470}
              y={395}
              width={285}
              height={120}
              rx={22}
              fill="rgba(74, 222, 128, 0.14)"
              stroke={PALETTE.emerald}
              strokeWidth={3.5}
            />
            <text x={612} y={448} textAnchor="middle" fill={PALETTE.emerald} fontSize={29} fontWeight={900}>
              APP CODE: OK ✓
            </text>
            <text x={612} y={488} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={800}>
              BUG IS NOT HERE
            </text>

            <rect x={470} y={545} width={285} height={130} rx={22} fill="#070c18" stroke={PALETTE.amber} strokeWidth={3.5} />
            <text x={612} y={598} textAnchor="middle" fill={PALETTE.amber} fontSize={25} fontWeight={900}>
              THE REAL ISSUE?
            </text>
            <text x={612} y={640} textAnchor="middle" fill={PALETTE.gold} fontSize={25} fontWeight={900}>
              OUTSIDE THE APP →
            </text>
          </g>
        ),
      };
    }

    // 5: Web-based malware is spreading through links — no app download required.
    case 5: {
      const tMalware = at(line, "malware", 0.711);
      const tSpread = at(line, "spreading", 1.512);
      const tLinks = at(line, "links", 2.935);
      const tNoDownload = at(line, "no", 3.557);

      const malOn = ramp(sceneTime, tMalware, 0.35);
      const spreadOn = ramp(sceneTime, tSpread, 0.5);
      const linkPop = ramp(sceneTime, tLinks, 0.35);
      const zeroDown = ramp(sceneTime, tNoDownload, 0.4);
      const dotShift = (sceneTime * 110) % 140;

      return {
        tag: "06 · ZERO-DOWNLOAD ATTACK",
        tagColor: PALETTE.rose,
        footerLeft: "WEB MALWARE LINKS",
        footerRight: zeroDown > 0.3 ? "DOWNLOADS NEEDED: 0" : "SPREADING VIA LINKS",
        svg: (
          <g>
            {/* Top Banner: Malicious URL Link Source */}
            <Card x={50} y={45} w={740} h={175} stroke={PALETTE.rose} fill="rgba(244, 63, 94, 0.14)" />
            <LinkChainIcon cx={135} cy={132} scale={1.15} color={PALETTE.rose} />
            <text x={455} y={114} textAnchor="middle" fill={PALETTE.rose} fontSize={31} fontWeight={900}>
              WEB-BASED MALWARE
            </text>
            <rect x={225} y={136} width={480} height={54} rx={14} fill="#070c18" stroke={linkPop > 0.3 ? PALETTE.amber : "#475569"} strokeWidth={3} />
            <text x={465} y={172} textAnchor="middle" fill={PALETTE.amber} fontSize={24} fontWeight={800}>
              https://evil-link.example/...
            </text>

            {/* Spreading animated paths into 3 Link Nodes */}
            {[165, 420, 675].map((tx, idx) => (
              <g key={tx}>
                <line
                  x1={420}
                  y1={220}
                  x2={tx}
                  y2={315}
                  stroke={spreadOn > 0.2 ? PALETTE.rose : "#475569"}
                  strokeWidth={5}
                  strokeDasharray="12 10"
                />
                <circle
                  cx={interpolate(dotShift / 140, [0, 1], [420, tx])}
                  cy={interpolate(dotShift / 140, [0, 1], [220, 315])}
                  r={10}
                  fill={malOn > 0.2 ? PALETTE.gold : PALETTE.rose}
                />
                <Card
                  x={tx - 105}
                  y={320}
                  w={210}
                  h={155}
                  rx={22}
                  stroke={spreadOn > 0.3 ? PALETTE.rose : PALETTE.cyan}
                />
                <LinkChainIcon cx={tx} cy={375} scale={0.75} color={PALETTE.amber} />
                <text x={tx} y={445} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={900}>
                  {`LINK #${idx + 1}`}
                </text>
              </g>
            ))}

            {/* Bottom Giant Counter: NO APP DOWNLOAD REQUIRED */}
            <Card
              x={50}
              y={515}
              w={740}
              h={220}
              stroke={zeroDown > 0.3 ? PALETTE.gold : PALETTE.rose}
              fill={zeroDown > 0.3 ? "rgba(251, 191, 36, 0.12)" : PALETTE.panel}
            />
            <rect x={85} y={550} width={165} height={150} rx={24} fill="#070c18" stroke={PALETTE.gold} strokeWidth={4} />
            <text x={167} y={646} textAnchor="middle" fill={PALETTE.gold} fontSize={92} fontWeight={900}>
              0
            </text>
            <text x={167} y={684} textAnchor="middle" fill={PALETTE.amber} fontSize={21} fontWeight={900}>
              DOWNLOADS
            </text>

            <text x={515} y={602} textAnchor="middle" fill={PALETTE.text} fontSize={35} fontWeight={900}>
              NO APP DOWNLOAD
            </text>
            <text x={515} y={652} textAnchor="middle" fill={PALETTE.rose} fontSize={31} fontWeight={900}>
              REQUIRED TO INFECT!
            </text>
            <text x={515} y={698} textAnchor="middle" fill={PALETTE.subtext} fontSize={22} fontWeight={800}>
              SPREADS JUST BY OPENING LINKS
            </text>
          </g>
        ),
      };
    }

    // 6: Watch what happens next.
    case 6: {
      const tWatch = at(line, "Watch", 0.05);
      const tHappens = at(line, "happens", 1.057);
      const tNext = at(line, "next", 1.880);

      const step1 = ramp(sceneTime, tWatch, 0.35);
      const step2 = ramp(sceneTime, tHappens, 0.35);
      const step3 = ramp(sceneTime, tNext, 0.35);

      const steps = [
        { num: "01", title: "TAP LINK", sub: "Inside chat", color: PALETTE.cyan, on: step1 },
        { num: "02", title: "ENGINE LOADS", sub: "Hidden iOS core", color: PALETTE.amber, on: step2 },
        { num: "03", title: "BREACH?!", sub: "Watch closely", color: PALETTE.rose, on: step3 },
      ];

      return {
        tag: "07 · CHAIN REACTION",
        tagColor: PALETTE.amber,
        footerLeft: "3-STEP ATTACK CHAIN",
        footerRight: step3 > 0.3 ? "NEXT: SYSTEM ENGINE" : "WATCH CLOSELY →",
        svg: (
          <g>
            <Card x={65} y={45} w={710} h={160} stroke={PALETTE.gold} fill="rgba(251, 191, 36, 0.12)" />
            <text x={420} y={120} textAnchor="middle" fill={PALETTE.gold} fontSize={52} fontWeight={900}>
              WATCH WHAT HAPPENS
            </text>
            <text x={420} y={172} textAnchor="middle" fill={PALETTE.text} fontSize={30} fontWeight={900}>
              THE INSTANT YOU TAP A LINK
            </text>

            {steps.map((st, idx) => {
              const cy = 245 + idx * 170;
              return (
                <g key={st.num}>
                  <Card
                    x={65}
                    y={cy}
                    w={710}
                    h={136}
                    rx={26}
                    stroke={st.on > 0.25 ? st.color : "#334155"}
                    fill={st.on > 0.25 ? "rgba(19, 30, 54, 0.96)" : PALETTE.panel}
                  />
                  <rect x={92} y={cy + 23} width={110} height={90} rx={20} fill="#070c18" stroke={st.color} strokeWidth={3.5} />
                  <text x={147} y={cy + 84} textAnchor="middle" fill={st.color} fontSize={44} fontWeight={900}>
                    {st.num}
                  </text>
                  <text x={240} y={cy + 65} fill={PALETTE.text} fontSize={34} fontWeight={900}>
                    {st.title}
                  </text>
                  <text x={240} y={cy + 106} fill={PALETTE.subtext} fontSize={24} fontWeight={800}>
                    {st.sub}
                  </text>
                  <circle
                    cx={715}
                    cy={cy + 68}
                    r={22}
                    fill={st.on > 0.3 ? st.color : "#1e293b"}
                  />
                </g>
              );
            })}
          </g>
        ),
      };
    }

    // 7: Tap any link, and your iPhone loads Apple's built-in system web engine.
    case 7: {
      const tTap = at(line, "Tap", 0.05);
      const tIPhone = at(line, "iPhone", 1.685);
      const tLoads = at(line, "loads", 2.279);
      const tEngine = at(line, "engine", 4.955);

      const tapOn = ramp(sceneTime, tTap, 0.3);
      const phoneGlow = ramp(sceneTime, tIPhone, 0.35);
      const loadFlow = ramp(sceneTime, tLoads, 0.5);
      const engineSpin = ramp(sceneTime, tEngine, 0.4);
      const gearDeg = (sceneTime * 55) % 360;

      return {
        tag: "08 · APPLE'S WEB ENGINE",
        tagColor: PALETTE.cyanBright,
        footerLeft: "TAP LINK IN ANY APP",
        footerRight: engineSpin > 0.2 ? "LOADS APPLE ENGINE" : "SYSTEM CORE LOADING",
        svg: (
          <g>
            {/* Left: Chat App with Blue Tapped Link */}
            <PhoneBody
              x={45}
              y={50}
              w={320}
              h={680}
              accent={phoneGlow > 0.3 ? PALETTE.cyanBright : PALETTE.cyan}
              headerText="iPHONE · APP"
              headerColor={PALETTE.cyan}
              statusText="LINK TRIGGERED"
              statusColor={PALETTE.cyanBright}
            >
              <rect x={84} y={175} width={242} height={150} rx={20} fill="#132240" stroke="#334155" strokeWidth={2.5} />
              <text x={205} y={220} textAnchor="middle" fill={PALETTE.subtext} fontSize={21} fontWeight={800}>
                MESSAGE RECEIVED
              </text>
              <rect
                x={102}
                y={244}
                width={206}
                height={58}
                rx={14}
                fill={tapOn > 0.2 ? "rgba(34, 211, 238, 0.25)" : "#0f172a"}
                stroke={PALETTE.cyanBright}
                strokeWidth={3.5}
              />
              <text x={205} y={282} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={23} fontWeight={900}>
                TAP ANY LINK
              </text>

              <path
                d="M 205 335 L 205 425"
                stroke={PALETTE.gold}
                strokeWidth={6}
                strokeDasharray="10 8"
              />
              <polygon points="190,418 220,418 205,442" fill={PALETTE.gold} />
              <rect x={88} y={452} width={234} height={96} rx={18} fill="#070c18" stroke={PALETTE.violet} strokeWidth={3} />
              <text x={205} y={495} textAnchor="middle" fill={PALETTE.violet} fontSize={22} fontWeight={900}>
                HANDS OFF TO
              </text>
              <text x={205} y={528} textAnchor="middle" fill={PALETTE.text} fontSize={22} fontWeight={900}>
                iOS SYSTEM →
              </text>
            </PhoneBody>

            {/* Connecting Power Bridge */}
            <path
              d="M 365 390 L 430 390"
              stroke={loadFlow > 0.2 ? PALETTE.cyanBright : "#475569"}
              strokeWidth={8}
              strokeDasharray="12 8"
            />
            <polygon points="424,372 454,390 424,408" fill={PALETTE.cyanBright} />

            {/* Right: Apple Built-in System Web Engine */}
            <Card
              x={455}
              y={50}
              w={340}
              h={680}
              stroke={engineSpin > 0.2 ? PALETTE.violet : PALETTE.cyan}
              fill="rgba(167, 139, 250, 0.10)"
            />
            <text x={625} y={114} textAnchor="middle" fill={PALETTE.muted} fontSize={23} fontWeight={900}>
              APPLE BUILT-IN
            </text>
            <text x={625} y={160} textAnchor="middle" fill={PALETTE.cyanBright} fontSize={34} fontWeight={900}>
              SYSTEM WEB
            </text>
            <text x={625} y={204} textAnchor="middle" fill={PALETTE.violet} fontSize={34} fontWeight={900}>
              ENGINE
            </text>

            {/* Spinning Dual Gears */}
            <GearEngineIcon cx={590} cy={355} r={58} angleDeg={gearDeg} color={PALETTE.cyanBright} />
            <GearEngineIcon cx={686} cy={435} r={38} angleDeg={-gearDeg * 1.3} color={PALETTE.violet} />

            {/* Widened Engine Badges box with generous padding */}
            <rect x={473} y={530} width={304} height={156} rx={22} fill="#070c18" stroke={PALETTE.cyan} strokeWidth={3} />
            <text x={625} y={578} textAnchor="middle" fill={PALETTE.gold} fontSize={22} fontWeight={900}>
              SHARED BY ALL APPS
            </text>
            <text x={625} y={620} textAnchor="middle" fill={PALETTE.subtext} fontSize={21} fontWeight={800}>
              RENDERS EVERY LINK
            </text>
            <text x={625} y={658} textAnchor="middle" fill={PALETTE.emerald} fontSize={21} fontWeight={800}>
              BUILT INTO iOS CORE
            </text>
          </g>
        ),
      };
    }

    // 8: Hackers exploit that hidden engine, turning one normal webpage into a silent backdoor.
    case 8: {
      const tHackers = at(line, "Hackers", 0.05);
      const tExploit = at(line, "exploit", 0.645);
      const tWebpage = at(line, "webpage", 4.238);
      const tBackdoor = at(line, "backdoor", 5.988);

      const hackOn = ramp(sceneTime, tHackers, 0.3);
      const exploitHit = ramp(sceneTime, tExploit, 0.4);
      const pageSwap = ramp(sceneTime, tWebpage, 0.4);
      const doorOpen = ramp(sceneTime, tBackdoor, 0.35);
      const pulseShift = (sceneTime * 90) % 100;

      return {
        tag: "09 · SILENT BACKDOOR EXPLOIT",
        tagColor: PALETTE.rose,
        footerLeft: "HIDDEN ENGINE EXPLOITED",
        footerRight: doorOpen > 0.3 ? "SILENT BACKDOOR OPEN!" : "PAGE -> BREACH",
        svg: (
          <g>
            {/* Top Card: Normal Webpage -> Exploit */}
            <Card
              x={55}
              y={45}
              w={730}
              h={205}
              stroke={exploitHit > 0.3 ? PALETTE.rose : PALETTE.cyan}
              fill={exploitHit > 0.3 ? "rgba(244, 63, 94, 0.14)" : PALETTE.panel}
            />
            <rect x={85} y={84} width={275} height={126} rx={20} fill="#101b33" stroke={PALETTE.cyan} strokeWidth={3.5} />
            <text x={222} y={136} textAnchor="middle" fill={PALETTE.cyan} fontSize={28} fontWeight={900}>
              1 NORMAL
            </text>
            <text x={222} y={176} textAnchor="middle" fill={PALETTE.text} fontSize={28} fontWeight={900}>
              WEBPAGE
            </text>

            <path d="M 378 147 L 444 147" stroke={PALETTE.amber} strokeWidth={7} strokeLinecap="round" />
            <polygon points="438,129 468,147 438,165" fill={PALETTE.amber} />

            <rect
              x={480}
              y={84}
              width={275}
              height={126}
              rx={20}
              fill={hackOn > 0.2 ? "rgba(244, 63, 94, 0.24)" : "#131e36"}
              stroke={PALETTE.rose}
              strokeWidth={4}
            />
            <text x={617} y={136} textAnchor="middle" fill={PALETTE.rose} fontSize={28} fontWeight={900}>
              HACKER CODE
            </text>
            <text x={617} y={176} textAnchor="middle" fill={PALETTE.gold} fontSize={25} fontWeight={900}>
              {pageSwap > 0.3 ? "HIJACKS ENGINE!" : "EXPLOITS ENGINE"}
            </text>

            <path d="M 420 250 L 420 302" stroke={PALETTE.rose} strokeWidth={8} />
            <polygon points="400,294 440,294 420,322" fill={PALETTE.rose} />

            {/* Bottom Stage: Hidden Engine -> Silent Backdoor */}
            <Card
              x={55}
              y={328}
              w={730}
              h={405}
              stroke={doorOpen > 0.3 ? PALETTE.rose : PALETTE.violet}
              fill="#120d1a"
              strokeWidth={4.5}
            />

            <GearEngineIcon cx={215} cy={495} r={68} angleDeg={sceneTime * 45} color={exploitHit > 0.3 ? PALETTE.rose : PALETTE.violet} />
            <text x={215} y={626} textAnchor="middle" fill={PALETTE.violet} fontSize={26} fontWeight={900}>
              HIDDEN ENGINE
            </text>
            <text x={215} y={666} textAnchor="middle" fill={PALETTE.rose} fontSize={24} fontWeight={800}>
              COMPROMISED ✕
            </text>

            {/* Animated crimson breach beam */}
            <path d="M 330 495 L 430 495" stroke={PALETTE.rose} strokeWidth={8} strokeDasharray="14 10" strokeDashoffset={-pulseShift} />
            <polygon points="424,476 456,495 424,514" fill={PALETTE.rose} />

            <rect x={485} y={372} width={235} height={240} rx={22} fill="#070c18" stroke={PALETTE.rose} strokeWidth={4} />
            <polygon
              points={`520,396 ${624 - doorOpen * 30},420 ${624 - doorOpen * 30},574 520,594`}
              fill="rgba(244, 63, 94, 0.36)"
              stroke={PALETTE.gold}
              strokeWidth={4}
            />
            <circle cx={602 - doorOpen * 24} cy={496} r={7} fill={PALETTE.gold} />
            <text x={602} y={660} textAnchor="middle" fill={PALETTE.rose} fontSize={29} fontWeight={900}>
              SILENT BACKDOOR
            </text>
            <text x={602} y={698} textAnchor="middle" fill={PALETTE.amber} fontSize={22} fontWeight={800}>
              NO PROMPT · NO WARNING
            </text>
          </g>
        ),
      };
    }

    // 9: But here's the part almost everybody misses. (TWIST START - high-contrast color shift!)
    case 9: {
      const tPart = at(line, "part", 1.092);
      const tMisses = at(line, "misses", 2.979);

      const partPop = ramp(sceneTime, tPart, 0.35);
      const missPop = ramp(sceneTime, tMisses, 0.35);
      const sweep = (sceneTime * 1.4) % 1;

      return {
        tag: "10 · THE BIG TWIST",
        tagColor: PALETTE.gold,
        twistMode: true,
        footerLeft: "BLINDSPOT REVEAL",
        footerRight: missPop > 0.3 ? "EVERYBODY MISSES THIS" : "WHO CONTROLS IT?",
        svg: (
          <g>
            {/* Full-canvas high-contrast twist backdrop */}
            <rect x={16} y={14} width={808} height={752} rx={34} fill={PALETTE.twistBackdrop} opacity={0.9} />
            <Card
              x={55}
              y={50}
              w={730}
              h={680}
              rx={38}
              stroke={PALETTE.gold}
              fill={PALETTE.panelTwist}
              strokeWidth={5}
            />

            <rect x={155} y={96} width={530} height={68} rx={20} fill="rgba(253, 224, 71, 0.16)" stroke={PALETTE.gold} strokeWidth={3.5} />
            <text x={420} y={142} textAnchor="middle" fill={PALETTE.gold} fontSize={32} fontWeight={900}>
              HERE IS THE TWIST
            </text>

            <circle cx={420} cy={356} r={148} fill="#0b0812" stroke={PALETTE.amber} strokeWidth={5} />
            <circle
              cx={420}
              cy={356}
              r={88 + sweep * 52}
              fill="none"
              stroke={PALETTE.rose}
              strokeWidth={4}
              opacity={0.8 - sweep * 0.6}
            />
            <WarnTriangle cx={420} cy={344} size={118} color={partPop > 0.3 ? PALETTE.gold : PALETTE.amber} />

            <rect
              x={85}
              y={542}
              width={670}
              height={146}
              rx={26}
              fill={missPop > 0.3 ? "rgba(244, 63, 94, 0.24)" : "rgba(251, 191, 36, 0.14)"}
              stroke={missPop > 0.3 ? PALETTE.rose : PALETTE.gold}
              strokeWidth={4}
            />
            <text x={420} y={606} textAnchor="middle" fill={PALETTE.text} fontSize={37} fontWeight={900}>
              EVERYBODY MISSES THIS
            </text>
            <text x={420} y={656} textAnchor="middle" fill={PALETTE.gold} fontSize={25} fontWeight={900}>
              WHO ACTUALLY CONTROLS THAT ENGINE?
            </text>
          </g>
        ),
      };
    }

    // 10: Because Apple controls that engine, WhatsApp can't patch it alone.
    case 10: {
      const tApple = at(line, "Apple", 0.642);
      const tControls = at(line, "controls", 1.100);
      const tWhatsApp = at(line, "WhatsApp", 2.750);
      const tCant = at(line, "can't", 3.483);

      const appleLock = ramp(sceneTime, tApple, 0.35);
      const ctrlOn = ramp(sceneTime, tControls, 0.35);
      const waOn = ramp(sceneTime, tWhatsApp, 0.35);
      const wallSlam = ramp(sceneTime, tCant, 0.35);

      return {
        tag: "11 · PERMISSION LOCKDOWN",
        tagColor: PALETTE.amber,
        twistMode: true,
        footerLeft: "APPLE CONTROLS ENGINE",
        footerRight: wallSlam > 0.3 ? "WHATSAPP CAN'T PATCH" : "APP SANDBOX WALL",
        svg: (
          <g>
            <rect x={16} y={14} width={808} height={752} rx={34} fill={PALETTE.twistBackdrop} opacity={0.9} />

            {/* Top Card: APPLE CONTROLS THE ENGINE */}
            <Card
              x={55}
              y={45}
              w={730}
              h={275}
              stroke={ctrlOn > 0.3 ? PALETTE.gold : PALETTE.cyan}
              fill={PALETTE.panelTwist}
              strokeWidth={4.5}
            />
            <text x={255} y={108} textAnchor="middle" fill={PALETTE.gold} fontSize={34} fontWeight={900}>
              APPLE (iOS)
            </text>
            <rect x={90} y={136} width={330} height={64} rx={16} fill="rgba(253, 224, 71, 0.16)" stroke={PALETTE.gold} strokeWidth={3} />
            <text x={255} y={178} textAnchor="middle" fill={PALETTE.text} fontSize={25} fontWeight={900}>
              FULL CONTROL ✓
            </text>
            <text x={255} y={248} textAnchor="middle" fill={PALETTE.subtext} fontSize={23} fontWeight={800}>
              OWNS SYSTEM WEB ENGINE
            </text>
            <text x={255} y={284} textAnchor="middle" fill={PALETTE.emerald} fontSize={23} fontWeight={900}>
              ONLY APPLE CAN PATCH
            </text>

            <GearEngineIcon cx={600} cy={182} r={66} angleDeg={appleLock * 40 + sceneTime * 30} color={PALETTE.gold} />

            {/* Middle Hard Sandbox Barrier */}
            <rect
              x={55}
              y={355}
              width={730}
              height={74}
              rx={18}
              fill={wallSlam > 0.3 ? "rgba(244, 63, 94, 0.32)" : "rgba(244, 63, 94, 0.16)"}
              stroke={PALETTE.rose}
              strokeWidth={4}
            />
            <text x={420} y={402} textAnchor="middle" fill={PALETTE.rose} fontSize={28} fontWeight={900}>
              ✕ iOS SANDBOX WALL · NO ACCESS ✕
            </text>

            {/* Bottom Card: WHATSAPP CANNOT PATCH */}
            <Card
              x={55}
              y={465}
              w={730}
              h={270}
              stroke={wallSlam > 0.3 ? PALETTE.rose : PALETTE.whatsapp}
              fill={PALETTE.panel}
              strokeWidth={4.5}
            />
            <ChatBubbleIcon cx={170} cy={600} r={66} color={waOn > 0.2 ? PALETTE.whatsapp : "#334155"} />

            <text x={515} y={536} textAnchor="middle" fill={PALETTE.whatsapp} fontSize={34} fontWeight={900}>
              WHATSAPP
            </text>
            <rect
              x={285}
              y={564}
              width={460}
              height={80}
              rx={18}
              fill={wallSlam > 0.3 ? "rgba(244, 63, 94, 0.24)" : "#131e36"}
              stroke={PALETTE.rose}
              strokeWidth={3.5}
            />
            <text x={515} y={615} textAnchor="middle" fill={PALETTE.rose} fontSize={30} fontWeight={900}>
              CAN&apos;T PATCH ALONE ✕
            </text>
            <text x={515} y={688} textAnchor="middle" fill={PALETTE.amber} fontSize={23} fontWeight={800}>
              BLOCKED BY APPLE&apos;S OS BOUNDARY
            </text>
          </g>
        ),
      };
    }

    // 11: Zero shady downloads — just one bad link, and unpatched phones stay exposed.
    case 11: {
      const tZero = at(line, "Zero", 0.05);
      const tOne = at(line, "one", 2.381);
      const tUnpatched = at(line, "unpatched", 3.671);
      const tExposed = at(line, "exposed", 5.556);

      const zeroOn = ramp(sceneTime, tZero, 0.35);
      const oneOn = ramp(sceneTime, tOne, 0.35);
      const unpOn = ramp(sceneTime, tUnpatched, 0.4);
      const expOn = ramp(sceneTime, tExposed, 0.35);

      return {
        tag: "12 · UNPATCHED RISK",
        tagColor: PALETTE.rose,
        twistMode: true,
        footerLeft: "0 DOWNLOADS · 1 LINK",
        footerRight: expOn > 0.3 ? "UNPATCHED = EXPOSED!" : "SYSTEM VULNERABLE",
        svg: (
          <g>
            <rect x={16} y={14} width={808} height={752} rx={34} fill={PALETTE.twistBackdrop} opacity={0.9} />

            {/* Top Left Giant Stat: 0 SHADY DOWNLOADS */}
            <Card x={50} y={45} w={355} h={285} stroke={PALETTE.emerald} fill="#0c1a18" strokeWidth={4.5} />
            <text x={227} y={175} textAnchor="middle" fill={PALETTE.emerald} fontSize={114} fontWeight={900} opacity={0.7 + zeroOn * 0.3}>
              0
            </text>
            <text x={227} y={240} textAnchor="middle" fill={PALETTE.text} fontSize={27} fontWeight={900}>
              SHADY DOWNLOADS
            </text>
            <text x={227} y={282} textAnchor="middle" fill={PALETTE.emerald} fontSize={22} fontWeight={800}>
              NOTHING INSTALLED ✓
            </text>

            {/* Top Right Giant Stat: 1 BAD LINK */}
            <Card
              x={435}
              y={45}
              w={355}
              h={285}
              stroke={oneOn > 0.3 ? PALETTE.rose : PALETTE.amber}
              fill={PALETTE.panelTwist}
              strokeWidth={4.5}
            />
            <text x={612} y={175} textAnchor="middle" fill={PALETTE.gold} fontSize={114} fontWeight={900}>
              1
            </text>
            <text x={612} y={240} textAnchor="middle" fill={PALETTE.rose} fontSize={27} fontWeight={900}>
              BAD WEB LINK
            </text>
            <text x={612} y={282} textAnchor="middle" fill={PALETTE.amber} fontSize={22} fontWeight={800}>
              ALL IT TAKES ⚠
            </text>

            {/* Bottom Full-Width Exposed Phone Alert */}
            <Card
              x={50}
              y={365}
              w={740}
              h={365}
              stroke={PALETTE.rose}
              fill={expOn > 0.3 ? "rgba(244, 63, 94, 0.22)" : "#140b14"}
              strokeWidth={5}
            />
            <ShieldIcon cx={195} cy={548} scale={1.55} stroke={PALETTE.rose} fill="rgba(244, 63, 94, 0.16)" cracked={true} />

            <text x={535} y={454} textAnchor="middle" fill={PALETTE.amber} fontSize={30} fontWeight={900}>
              {unpOn > 0.3 ? "UNPATCHED iPHONES" : "OLDER iOS PHONES"}
            </text>
            <rect
              x={340}
              y={488}
              width={395}
              height={102}
              rx={22}
              fill="#070c18"
              stroke={PALETTE.rose}
              strokeWidth={4}
            />
            <text x={537} y={554} textAnchor="middle" fill={PALETTE.rose} fontSize={46} fontWeight={900}>
              STAY EXPOSED
            </text>
            <text x={537} y={644} textAnchor="middle" fill={PALETTE.subtext} fontSize={23} fontWeight={800}>
              OLD WEB ENGINE HAS NO SHIELD
            </text>
            <text x={537} y={684} textAnchor="middle" fill={PALETTE.gold} fontSize={22} fontWeight={900}>
              EVEN WITHOUT INSTALLING APPS
            </text>
          </g>
        ),
      };
    }

    // 12: So WhatsApp has to force an Apple system update — or cut unpatched phones off.
    case 12: {
      const tForce = at(line, "force", 1.377);
      const tUpdate = at(line, "update", 3.030);
      const tCut = at(line, "cut", 3.947);
      const tOff = at(line, "off", 5.600);

      const forceOn = ramp(sceneTime, tForce, 0.35);
      const updGlow = ramp(sceneTime, tUpdate, 0.35);
      const cutSlam = ramp(sceneTime, tCut, 0.35);
      const offHit = ramp(sceneTime, tOff, 0.3);

      return {
        tag: "13 · FORCED SAFETY CUTOFF",
        tagColor: cutSlam > 0.3 ? PALETTE.rose : PALETTE.amber,
        twistMode: true,
        footerLeft: "TWO POSSIBLE OUTCOMES",
        footerRight: offHit > 0.3 ? "UNPATCHED CUT OFF" : "UPDATE iOS NOW",
        svg: (
          <g>
            <rect x={16} y={14} width={808} height={752} rx={34} fill={PALETTE.twistBackdrop} opacity={0.9} />

            {/* Wide Top Gate with generous spacing */}
            <Card x={55} y={45} w={730} h={148} stroke={forceOn > 0.3 ? PALETTE.gold : PALETTE.whatsapp} fill={PALETTE.panelTwist} />
            <ChatBubbleIcon cx={135} cy={119} r={44} color={PALETTE.whatsapp} />
            <text x={470} y={110} textAnchor="middle" fill={PALETTE.gold} fontSize={34} fontWeight={900}>
              WHATSAPP HAS TO ACT
            </text>
            <text x={470} y={154} textAnchor="middle" fill={PALETTE.text} fontSize={24} fontWeight={800}>
              FORCE UPDATE OR CUT PHONES OFF
            </text>

            {/* Fork Arrows */}
            <path d="M 320 193 L 220 265" stroke={PALETTE.emerald} strokeWidth={7} strokeLinecap="round" />
            <path d="M 520 193 L 620 265" stroke={PALETTE.rose} strokeWidth={7} strokeLinecap="round" />

            {/* Left Path: UPDATE iOS */}
            <Card
              x={45}
              y={275}
              w={360}
              h={455}
              stroke={PALETTE.emerald}
              fill={updGlow > 0.3 ? "rgba(74, 222, 128, 0.14)" : PALETTE.panel}
              strokeWidth={4.5}
            />
            <text x={225} y={338} textAnchor="middle" fill={PALETTE.emerald} fontSize={30} fontWeight={900}>
              OPTION 1
            </text>
            <ShieldIcon cx={225} cy={450} scale={1.3} stroke={PALETTE.emerald} />
            <text x={225} y={584} textAnchor="middle" fill={PALETTE.text} fontSize={33} fontWeight={900}>
              UPDATE iOS
            </text>
            <rect x={80} y={620} width={290} height={68} rx={16} fill="rgba(74, 222, 128, 0.20)" stroke={PALETTE.emerald} strokeWidth={3} />
            <text x={225} y={664} textAnchor="middle" fill={PALETTE.emerald} fontSize={24} fontWeight={900}>
              ENGINE PATCHED ✓
            </text>

            {/* Right Path: CUT UNPATCHED PHONES OFF */}
            <Card
              x={435}
              y={275}
              w={360}
              h={455}
              stroke={PALETTE.rose}
              fill={cutSlam > 0.3 ? "rgba(244, 63, 94, 0.22)" : PALETTE.panelTwist}
              strokeWidth={4.5}
            />
            <text x={615} y={338} textAnchor="middle" fill={PALETTE.rose} fontSize={30} fontWeight={900}>
              OPTION 2
            </text>
            <PadlockIcon cx={615} cy={448} scale={1.3} color={PALETTE.rose} locked={true} />
            <text x={615} y={584} textAnchor="middle" fill={PALETTE.rose} fontSize={33} fontWeight={900}>
              CUT OFF ✕
            </text>
            <rect x={470} y={620} width={290} height={68} rx={16} fill="#070c18" stroke={PALETTE.rose} strokeWidth={3} />
            <text x={615} y={664} textAnchor="middle" fill={PALETTE.gold} fontSize={23} fontWeight={900}>
              {offHit > 0.3 ? "BLOCKED TO PROTECT" : "UNPATCHED BLOCKED"}
            </text>
          </g>
        ),
      };
    }

    // 13: Because even if you never install a single shady app,
    default: {
      const tNever = at(line, "never", 1.491);
      const tInstall = at(line, "install", 1.957);
      const tShady = at(line, "shady", 3.355);

      const neverOn = ramp(sceneTime, tNever, 0.35);
      const instOn = ramp(sceneTime, tInstall, 0.35);
      const shadyOn = ramp(sceneTime, tShady, 0.35);

      return {
        tag: "14 · THE LOOP WARNING",
        tagColor: PALETTE.emerald,
        footerLeft: "0 SHADY APPS",
        footerRight: shadyOn > 0.3 ? "STILL NEEDS iOS PATCH →" : "ONE LINK CAN HIT →",
        svg: (
          <g>
            <Card x={55} y={50} w={730} h={310} stroke={neverOn > 0.3 ? PALETTE.emerald : PALETTE.cyan} />
            <ShieldIcon cx={165} cy={205} scale={1.3} stroke={PALETTE.emerald} />
            <text x={515} y={142} textAnchor="middle" fill={PALETTE.emerald} fontSize={38} fontWeight={900}>
              ZERO SHADY APPS
            </text>
            <text x={515} y={198} textAnchor="middle" fill={PALETTE.text} fontSize={31} fontWeight={900}>
              {instOn > 0.3 ? "NEVER INSTALLED ONE ✓" : "CLEAN APP LIST ✓"}
            </text>
            <rect x={280} y={236} width={470} height={68} rx={18} fill="#070c18" stroke={PALETTE.amber} strokeWidth={3} />
            <text x={515} y={279} textAnchor="middle" fill={PALETTE.amber} fontSize={23} fontWeight={900}>
              YET SYSTEM LINKS STILL RUN...
            </text>

            {/* Bottom Loop Banner tying seamlessly back to Line 0 */}
            <Card
              x={55}
              y={405}
              w={730}
              h={325}
              stroke={shadyOn > 0.3 ? PALETTE.rose : PALETTE.gold}
              fill={shadyOn > 0.3 ? "rgba(244, 63, 94, 0.16)" : PALETTE.panelTwist}
              strokeWidth={4.5}
            />
            <ChatBubbleIcon cx={165} cy={565} r={64} color={PALETTE.whatsapp} />
            <text x={510} y={498} textAnchor="middle" fill={PALETTE.gold} fontSize={38} fontWeight={900}>
              EVEN WITH ZERO APPS
            </text>
            <text x={510} y={556} textAnchor="middle" fill={PALETTE.rose} fontSize={31} fontWeight={900}>
              OLD iOS STAYS EXPOSED ⚠
            </text>
            <rect x={275} y={602} width={475} height={74} rx={20} fill="#070c18" stroke={PALETTE.whatsapp} strokeWidth={3.5} />
            <text x={512} y={648} textAnchor="middle" fill={PALETTE.whatsapp} fontSize={23} fontWeight={900}>
              WHY WHATSAPP BLOCKS OLD iOS →
            </text>
          </g>
        ),
      };
    }
  }
}

export const EpisodeE05: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
              gap: 16,
              transform: `scale(${0.97 + 0.03 * enter})`,
              opacity: 0.92 + 0.08 * enter,
            }}
          >
            {/* Top Scene Header Pill */}
            <div
              style={{
                flexShrink: 0,
                padding: "13px 30px",
                borderRadius: 18,
                border: `2.5px solid ${visual.tagColor}`,
                backgroundColor: visual.twistMode ? "rgba(28, 13, 25, 0.94)" : "rgba(2, 6, 23, 0.88)",
                fontSize: 30,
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
                style={{ width: "100%", height: "100%", display: "block", fontFamily: SVG_FONT }}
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
                padding: "13px 24px",
                borderRadius: 16,
                backgroundColor: visual.twistMode ? "rgba(28, 13, 25, 0.92)" : "rgba(2, 6, 23, 0.84)",
                border: `1.5px solid ${visual.tagColor}55`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                fontSize: 21,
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
  id: "e05",
  component: EpisodeE05,
  flags: { progress: true, chapters: true },
};

export default def;
