import React from "react";
import { Composition } from "remotion";
import scriptsData from "./scripts.json";
import EPISODES from "./ep/index.ts";
import type { EpisodeTiming, ScriptEntry } from "./types.ts";

declare const require: {
  context?: (
    directory: string,
    useSubdirectories: boolean,
    regExp: RegExp
  ) => {
    keys: () => string[];
    (id: string): EpisodeTiming | { default: EpisodeTiming };
  };
};

function loadBundledTimings(): Record<string, EpisodeTiming> {
  const out: Record<string, EpisodeTiming> = {};
  try {
    // Webpack requires non-optional `require.context(...)` syntax to statically bundle JSON timings
    const ctx = require.context!("./timing", false, /\.json$/);
    for (const key of ctx.keys()) {
      const m = key.match(/\/(e\d+)\.json$/);
      if (!m) continue;
      const mod = ctx(key);
      out[m[1]] = ("default" in mod ? mod.default : mod) as EpisodeTiming;
    }
  } catch {
    // Fallback when evaluated outside Webpack
  }
  return out;
}

function loadTimingFallback(ep: string, script: ScriptEntry): EpisodeTiming {
  let cursor = 0;
  const lines = script.lines.map((line, index) => {
    const clean = line.replace(/\[([^|\]]+)\|[^\]]+\]/g, "$1");
    const wc = Math.max(3, clean.split(/\s+/).filter(Boolean).length);
    const dur = +(wc * 0.36).toFixed(2);
    const s = +cursor.toFixed(2);
    const e = +(cursor + dur).toFixed(2);
    cursor = e + 0.12;
    const shown = line.replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2").split(/\s+/).filter(Boolean);
    const step = dur / Math.max(1, shown.length);
    return {
      index,
      text: line,
      spoken: clean,
      s,
      e,
      words: shown.map((word, wi) => ({
        word,
        spoken: word,
        s: +(s + wi * step).toFixed(2),
        e: +(s + (wi + 1) * step).toFixed(2),
      })),
    };
  });
  return { episode: ep, voice: "af_heart", sampleRate: 24000, duration: +cursor.toFixed(2), lines };
}

export const RemotionRoot: React.FC = () => {
  const scripts = scriptsData as Record<string, ScriptEntry>;
  const bundledTimings = loadBundledTimings();

  return (
    <>
      {Object.entries(EPISODES).map(([ep, def]) => {
        const script = scripts[ep];
        if (!script) return null;

        const timing = bundledTimings[ep] || loadTimingFallback(ep, script);
        const fps = 60;
        const durationInFrames = Math.max(fps, Math.ceil((timing.duration || 15) * fps));

        return (
          <Composition
            key={ep}
            id={`${ep}-${script.slug}`}
            component={def.component as unknown as React.ComponentType<Record<string, unknown>>}
            durationInFrames={durationInFrames}
            fps={fps}
            width={1080}
            height={1920}
            defaultProps={{
              episode: ep,
              script,
              timing,
              flags: def.flags || {},
            }}
          />
        );
      })}
    </>
  );
};
