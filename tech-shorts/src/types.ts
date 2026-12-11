import type { ComponentType } from "react";

export interface ScriptEntry {
  slug: string;
  title: string;
  lines: string[];
}

export interface WordTiming {
  word: string;
  spoken: string;
  s: number;
  e: number;
}

export interface LineTiming {
  index: number;
  text: string;
  spoken: string;
  s: number;
  e: number;
  words: WordTiming[];
}

export interface EpisodeTiming {
  episode: string;
  voice: string;
  sampleRate: number;
  duration: number;
  lines: LineTiming[];
}

export interface StyleFlags {
  neon?: boolean;
  progress?: boolean;
  chapters?: boolean;
}

export interface EpisodeProps {
  episode: string;
  script: ScriptEntry;
  timing: EpisodeTiming;
  flags?: StyleFlags;
}

export interface EpisodeDef {
  id: string;
  component: ComponentType<EpisodeProps>;
  flags?: StyleFlags;
}
