import type { LineTiming, WordTiming } from "../types.ts";

export const SAFE_ART_BOTTOM_Y = 1380;

/**
 * Convert "[spoken|SHOWN]" markup into display text ("SHOWN") or spoken text ("spoken").
 */
export function toShownText(line: string): string {
  return line.replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2");
}

export function toSpokenText(line: string): string {
  return line.replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$1");
}

/**
 * Find the start offset (in seconds relative to the line start) for a target word.
 * Useful inside Remotion scene components: `const tPop = at(lineTiming, "electrons");`
 */
export function at(line: LineTiming | undefined, targetWord: string, fallbackSec = 0.05): number {
  if (!line || !line.words?.length) return fallbackSec;
  const cleanStr = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  const norm = cleanStr(targetWord);
  if (!norm) return fallbackSec;
  const match =
    line.words.find((w: WordTiming) => cleanStr(w.word) === norm) ||
    line.words.find((w: WordTiming) => cleanStr(w.word).includes(norm)) ||
    line.words.find((w: WordTiming) => {
      const spoken = cleanStr(w.spoken || "");
      return spoken === norm || spoken.includes(norm);
    });
  if (!match) return fallbackSec;
  return Math.max(0.05, +(match.s - line.s).toFixed(3));
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
