import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { EpisodeTiming, LineTiming, ScriptEntry, StyleFlags } from "../types.ts";
import { SAFE_ART_BOTTOM_Y, toShownText } from "./timing.ts";

interface SceneShellProps {
  episode: string;
  script: ScriptEntry;
  timing: EpisodeTiming;
  flags?: StyleFlags;
  hasAudio?: boolean;
  audioFile?: string;
  renderScene: (ctx: {
    lineIndex: number;
    line: LineTiming;
    sceneTime: number;
    sceneDuration: number;
    globalTime: number;
    neon: boolean;
  }) => React.ReactNode;
}

export const SceneShell: React.FC<SceneShellProps> = ({
  episode,
  script,
  timing,
  flags = {},
  hasAudio = true,
  audioFile,
  renderScene,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const globalTime = frame / fps;
  const neon = !!flags.neon;
  const resolvedAudioFile = audioFile || (episode ? `audio/${episode}-mix.wav` : "");

  const lines = timing.lines;
  let activeIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (globalTime >= lines[i].s) activeIdx = i;
  }
  const activeLine = lines[activeIdx];
  const nextStart = lines[activeIdx + 1]?.s ?? timing.duration ?? (activeLine?.e ?? 1);
  const sceneTime = Math.max(0, globalTime - (activeLine?.s ?? 0));
  const sceneDuration = Math.max(0.5, nextStart - (activeLine?.s ?? 0));

  const accent = neon ? "#22d3ee" : "#38bdf8";
  const accent2 = neon ? "#f472b6" : "#818cf8";
  const bg = "#070b14";
  const progressPct = Math.min(100, Math.max(0, (frame / Math.max(1, durationInFrames - 1)) * 100));
  const totalSec = timing.duration || durationInFrames / Math.max(1, fps);
  const punchZoom = interpolate(sceneTime, [0, 0.2], [1.06, 1.0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dollyZoom = interpolate(sceneTime, [0, sceneDuration], [1.0, 1.048], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cutFlash = interpolate(sceneTime, [0, 0.15], [0.18, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const subCtaReveal = interpolate(globalTime, [Math.max(0, totalSec - 3.2), Math.max(0.1, totalSec - 2.7)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const subPulse = 0.72 + 0.28 * Math.sin(globalTime * 7.5);

  // Group words into punchy 2-3 word bursts matching viral Shorts caption pacing
  const rawWords = activeLine?.words?.length
    ? activeLine.words
    : toShownText(activeLine?.text || script.title)
        .split(/\s+/)
        .map((word) => ({ word, spoken: word, s: 0, e: 999 }));
  const chunks: typeof rawWords[] = [];
  for (let i = 0; i < rawWords.length; i += 3) {
    const rem = rawWords.length - i;
    if (rem === 4) {
      chunks.push(rawWords.slice(i, i + 2), rawWords.slice(i + 2, i + 4));
      break;
    }
    chunks.push(rawWords.slice(i, i + 3));
  }
  const activeChunk =
    chunks.find((ch) => globalTime >= ch[0].s && globalTime <= ch[ch.length - 1].e) ||
    chunks.find((ch) => globalTime < ch[0].s) ||
    chunks[chunks.length - 1] ||
    [];

  void episode;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        color: "#f8fafc",
        fontFamily: '"Segoe UI", "Inter", "Nirmala UI", system-ui, sans-serif',
        overflow: "hidden",
      }}
    >
      {/* Audio track */}
      {hasAudio && resolvedAudioFile ? <Audio src={staticFile(resolvedAudioFile)} /> : null}

      {/* Top kinetic progress & subtle brand stamp */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: flags.progress ? 7 : 5,
          backgroundColor: "rgba(255,255,255,0.12)",
          zIndex: 30,
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${accent}, ${accent2})`,
            boxShadow: `0 0 12px ${accent}`,
          }}
        />
      </div>

      {/* Full-bleed 1080x1920 cinematic stage with punchy cut zoom + continuous drift */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          transform: `scale(${+(punchZoom * dollyZoom).toFixed(4)})`,
          transformOrigin: "center 45%",
        }}
      >
        {activeLine
          ? renderScene({
              lineIndex: activeIdx,
              line: activeLine,
              sceneTime,
              sceneDuration,
              globalTime,
              neon,
            })
          : null}
      </div>

      {/* Subtle studio edge vignette framing center cutaway cleanly */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at 50% 42%, transparent 56%, rgba(2, 6, 23, 0.42) 100%)",
          pointerEvents: "none",
          zIndex: 15,
        }}
      />

      {/* Subtle frame-cut energy flash on transitions */}
      {cutFlash > 0.005 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(circle at 50% 45%, rgba(255,255,255,${cutFlash.toFixed(3)}), transparent 68%)`,
            pointerEvents: "none",
            zIndex: 20,
          }}
        />
      ) : null}

      {/* Subtle top channel identity watermark (above y=160 art zone, grows followers on shares/reposts) */}
      <div
        style={{
          position: "absolute",
          top: 24,
          left: 36,
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 14px",
          borderRadius: 999,
          backgroundColor: "rgba(5, 10, 22, 0.55)",
          border: "1px solid rgba(56, 189, 248, 0.28)",
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: "0.04em",
          color: "rgba(226, 232, 240, 0.78)",
          pointerEvents: "none",
          zIndex: 26,
        }}
      >
        <span style={{ color: accent }}>●</span>
        <span>@BodyLabSecrets</span>
      </div>

      {/* Punchy 2-3 word floating kinetic captions (clean stroke + shadow, generous gap so active scale never collides) */}
      <div
        style={{
          position: "absolute",
          top: 1210,
          left: 48,
          right: 48,
          height: 280,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          pointerEvents: "none",
          zIndex: 25,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            gap: "14px 30px",
          }}
        >
          {activeChunk.map((w, idx) => {
            const active = globalTime >= w.s && globalTime <= w.e;
            const cleanWord = String(w.word || "");
            const isShock = /\d|^(NEVER|ONLY|DEAD|MELTS|BURNS|SHATTERS|EXPLODES|EXPLODING|FREEZES|CRUSHES|TRAPPED|BURIED|SLICES|VAPORIZES|BOILS|TEARS|SEALS|FLOODS|STRETCHES|SUFFOCATES|PARALYZES|RUPTURES|HEART|BRAIN|LUNGS|BLOOD|ACID|NERVE|PAIN|DEATH|FATAL|DEADLY|HIDDEN|SECRET|WITHOUT|INSTEAD|ACTUALLY|TRUTH|BLIND|TRAP|STOP|WAIT|ZERO|INSIDE|SECOND|SECONDS|MILLISECONDS|PERCENT|VOLT|VOLTS|MILLION|BILLION)$/i.test(cleanWord.replace(/[^a-zA-Z0-9]/g, ""));
            return (
              <span
                key={`${activeIdx}-${w.s}-${idx}`}
                style={{
                  display: "inline-block",
                  padding: "0 6px",
                  fontSize: 62,
                  fontWeight: 900,
                  lineHeight: 1.16,
                  letterSpacing: "0.02em",
                  textTransform: "uppercase",
                  color: active ? "#fde047" : isShock ? "#38bdf8" : "#ffffff",
                  transform: active ? "scale(1.09)" : "scale(1)",
                  transformOrigin: "center center",
                  WebkitTextStroke: "3px rgba(2, 6, 23, 0.94)",
                  paintOrder: "stroke fill",
                  textShadow: active
                    ? "0 6px 0 rgba(2,6,23,0.95), 0 0 28px rgba(250,204,21,0.65)"
                    : "0 6px 0 rgba(2,6,23,0.95), 0 10px 24px rgba(0,0,0,0.78)",
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      </div>

      {/* Subtle subscriber & engagement loop cue during final 3.2s (never overlaps hero y=160..1180 or captions y=1210..1490) */}
      {subCtaReveal > 0.02 ? (
        <div
          style={{
            position: "absolute",
            top: 1515,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            opacity: subCtaReveal,
            transform: `translateY(${((1 - subCtaReveal) * 14).toFixed(1)}px)`,
            pointerEvents: "none",
            zIndex: 28,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 24px",
              borderRadius: 999,
              backgroundColor: "rgba(15, 23, 42, 0.9)",
              border: "2px solid rgba(244, 63, 94, 0.72)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.04em",
              color: "#f8fafc",
            }}
          >
            <span style={{ color: "#f43f5e", opacity: +subPulse.toFixed(2) }}>●</span>
            <span>SUBSCRIBE FOR DAILY 3D BODY SECRETS</span>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
