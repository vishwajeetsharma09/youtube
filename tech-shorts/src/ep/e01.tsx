import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { SceneShell } from "../lib/SceneShell.tsx";
import { at } from "../lib/timing.ts";
import type { EpisodeDef, EpisodeProps } from "../types.ts";

export const EpisodeE01: React.FC<EpisodeProps> = ({ episode, script, timing, flags }) => {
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
          config: { damping: 14, stiffness: 120 },
        });
        const tTrigger = at(line, lineIndex === 0 ? "dies" : lineIndex === 8 ? "wrong" : "ions", 0.2);
        const beat = interpolate(sceneTime, [tTrigger, tTrigger + 0.35], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        const accent = neon ? "#22d3ee" : "#38bdf8";
        const warn = "#f43f5e";
        const ok = "#4ade80";

        const batteryPct =
          lineIndex === 0
            ? Math.round(interpolate(beat, [0, 1], [30, 0]))
            : lineIndex <= 1
            ? 30
            : lineIndex <= 7
            ? 8
            : lineIndex >= 11
            ? 30
            : 28;

        const isCold = lineIndex >= 2 && lineIndex <= 8;
        const barColor = batteryPct <= 10 ? warn : isCold ? accent : ok;

        return (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              transform: `scale(${0.94 + 0.06 * enter})`,
              opacity: Math.max(0.6, enter),
            }}
          >
            {/* Top label box */}
            <div
              style={{
                padding: "14px 28px",
                borderRadius: 16,
                border: `2px solid ${accent}`,
                backgroundColor: "rgba(2, 6, 23, 0.78)",
                fontSize: 34,
                fontWeight: 800,
                color: "#e2e8f0",
              }}
            >
              {isCold ? "TEMP: -5°C · HIGH RESISTANCE" : lineIndex >= 10 ? "WARMED: +22°C · VOLTAGE RECOVERED" : "LITHIUM-ION CELL · 22°C"}
            </div>

            {/* Central box-world schematic */}
            <div
              style={{
                width: 760,
                height: 540,
                borderRadius: 36,
                border: `6px solid ${barColor}`,
                backgroundColor: "rgba(15, 23, 42, 0.92)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 28,
                position: "relative",
              }}
            >
              <div style={{ fontSize: 120, fontWeight: 900, color: barColor }}>{batteryPct}%</div>
              <div
                style={{
                  width: 580,
                  height: 46,
                  borderRadius: 14,
                  backgroundColor: "#1e293b",
                  padding: 6,
                  display: "flex",
                  gap: 10,
                }}
              >
                {[0, 1, 2, 3, 4].map((dot) => (
                  <div
                    key={dot}
                    style={{
                      flex: 1,
                      borderRadius: 8,
                      backgroundColor: dot < Math.ceil((batteryPct / 100) * 5) ? barColor : "#334155",
                      transform: `translateX(${isCold ? 0 : Math.sin(sceneTime * 4 + dot) * 6}px)`,
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 30, fontWeight: 700, color: "#cbd5e1" }}>
                {lineIndex === 7
                  ? "VOLTAGE SAG -> SHUTDOWN CUTOFF"
                  : lineIndex >= 9
                  ? "CHARGE STILL INSIDE CELL"
                  : "ELECTROLYTE ION FLOW"}
              </div>
            </div>

            {/* Bottom status bar inside safe art zone */}
            <div
              style={{
                display: "flex",
                gap: 24,
                fontSize: 28,
                fontWeight: 700,
                color: "#94a3b8",
              }}
            >
              <span>SCENE {lineIndex + 1}/{timing.lines.length}</span>
              <span>·</span>
              <span>{isCold ? "VISCOSITY UP" : "NORMAL FLOW"}</span>
            </div>
          </div>
        );
      }}
    />
  );
};

export const def: EpisodeDef = {
  id: "e01",
  component: EpisodeE01,
  flags: {},
};

export default def;
