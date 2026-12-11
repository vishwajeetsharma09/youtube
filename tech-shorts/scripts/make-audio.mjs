// Procedural local energetic tech-Short BGM synthesizer + project-local FFmpeg audio mixer.
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { encodeWavPcm16 } from "./make-voice.mjs";
import {
  ROOT, TECH_SHORTS_DIR, TEMP_DIR, OUTPUTS_DIR, getLocalFfmpeg,
  resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath,
} from "./paths.mjs";

export const MOODS = {
  e01: { seed: 101, bpm: 108, rootHz: 220, style: "groove" },
  e02: { seed: 207, bpm: 114, rootHz: 247, style: "groove" },
  e03: { seed: 313, bpm: 116, rootHz: 233, style: "groove" },
  e04: { seed: 419, bpm: 116, rootHz: 233, style: "groove" },
  e05: { seed: 521, bpm: 118, rootHz: 196, style: "groove" },
  e06: { seed: 631, bpm: 120, rootHz: 208, style: "groove" },
  e07: { seed: 743, bpm: 112, rootHz: 220, style: "groove" },
  e08: { seed: 857, bpm: 116, rootHz: 196, style: "groove" },
  e09: { seed: 971, bpm: 118, rootHz: 208, style: "groove" },
  e10: { seed: 1087, bpm: 114, rootHz: 196, style: "groove" },
  e11: { seed: 1193, bpm: 116, rootHz: 220, style: "groove" },
  e12: { seed: 1301, bpm: 112, rootHz: 233, style: "groove" },
  e13: { seed: 1409, bpm: 110, rootHz: 185, style: "groove" },
  e14: { seed: 1523, bpm: 108, rootHz: 208, style: "groove" },
};

function readAudioMixConfig() {
  try {
    const cfgPath = resolveInsideRoot(join(ROOT, "config.json"), { allowRootItself: false });
    if (existsSync(cfgPath)) {
      const c = JSON.parse(readFileSync(cfgPath, "utf8"));
      return {
        bgmVolume: typeof c?.video?.bgmVolume === "number" ? Math.max(0.05, Math.min(0.8, c.video.bgmVolume)) : 0.26,
        sfxVolume: typeof c?.video?.sfxVolume === "number" ? Math.max(0.05, Math.min(1.0, c.video.sfxVolume)) : 0.52,
      };
    }
  } catch {}
  return { bgmVolume: 0.26, sfxVolume: 0.52 };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Synthesize an intriguing, smooth cinematic synth pulse bed (inspired by Things Opened / Blame Physics).
 */
export function synthesizeAmbientBed(durationSec, mood = { seed: 42, bpm: 110, rootHz: 196 }, sampleRate = 24000) {
  const len = Math.max(sampleRate, Math.ceil(durationSec * sampleRate));
  const out = new Float32Array(len);
  const rand = mulberry32(mood.seed || 42);
  const bpm = mood.bpm || 110;
  const beatSec = 60 / bpm;
  const eighthSec = beatSec / 2;
  const scaleRatios = [1, 1.1892, 1.3348, 1.4983, 1.7818];
  const chordRoots = [1, 0.8909, 0.7937, 0.8909];
  const stepCount = Math.ceil(durationSec / eighthSec) + 4;
  const pattern = Array.from({ length: stepCount }, (_, idx) => {
    if (idx % 4 === 3 && rand() < 0.4) return 0;
    return scaleRatios[Math.floor(rand() * scaleRatios.length)];
  });

  let peak = 0;
  let lpHat = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sampleRate;
    const beatIdx = Math.floor(t / beatSec);
    const beatPos = (t % beatSec) / beatSec;
    const beatTime = t % beatSec;

    const eighthIdx = Math.floor(t / eighthSec);
    const eighthPos = (t % eighthSec) / eighthSec;

    const barIdx = Math.floor(beatIdx / 4);
    const rootMult = chordRoots[barIdx % chordRoots.length];
    const baseRoot = (mood.rootHz || 196) * rootMult;

    // 1. Soft muted heartbeat thump on quarter beats
    const kickEnv = Math.exp(-beatTime * 15) * (1 - Math.exp(-beatTime * 180));
    const kickFreq = 46 + 68 * Math.exp(-beatTime * 30);
    const kick = Math.sin(2 * Math.PI * kickFreq * beatTime) * kickEnv * 0.34;

    // 2. Smooth muted analog marimba / tech tick (clean sinusoidal partials)
    const ratio = pattern[eighthIdx] || 0;
    const noteHz = baseRoot * ratio;
    const pluckEnv = ratio ? Math.exp(-eighthPos * 5.2) * (1 - Math.exp(-eighthPos * 90)) : 0;
    const pluck = (Math.sin(2 * Math.PI * noteHz * t) + 0.22 * Math.sin(4 * Math.PI * noteHz * t)) * pluckEnv * 0.25;

    // 3. Soft filtered micro-shaker tick on off-beats
    const tickEnv = eighthIdx % 2 === 1 ? Math.exp(-eighthPos * 18) : 0;
    lpHat = lpHat * 0.72 + (rand() * 2 - 1) * 0.28;
    const softTick = lpHat * tickEnv * 0.05;

    // 4. Warm deep analog pad + pumping sub-bass
    const pump = Math.min(1, beatPos * 1.8);
    const bassFreq = baseRoot * 0.25;
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * pump * 0.28;
    const pad = Math.sin(2 * Math.PI * (baseRoot * 0.5) * t) * 0.16 + Math.sin(2 * Math.PI * (baseRoot * 0.749) * t) * 0.09;

    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 0.5));
    const sample = (kick + pluck + softTick + bass + pad) * fadeIn * fadeOut;
    out[i] = sample;
    const a = Math.abs(sample);
    if (a > peak) peak = a;
  }

  if (peak > 0.001) {
    const scale = 0.75 / peak;
    for (let i = 0; i < len; i++) out[i] = Math.max(-1, Math.min(1, out[i] * scale));
  }
  return out;
}

/**
 * Synthesize timeline-synced tactile SFX (soft transition whooshes, stat pops, and twist sub-drops).
 */
export function synthesizeSfxTrack(timing, durationSec, sampleRate = 24000) {
  const len = Math.max(sampleRate, Math.ceil(durationSec * sampleRate));
  const out = new Float32Array(len);
  const rand = mulberry32(9001);

  const addWhoosh = (tSec, dur = 0.24, amp = 0.22) => {
    const start = Math.max(0, Math.floor((tSec - 0.06) * sampleRate));
    const count = Math.floor(dur * sampleRate);
    let lp = 0;
    for (let k = 0; k < count && start + k < len; k++) {
      const u = k / count;
      const env = Math.sin(Math.PI * u) * Math.sin(Math.PI * u);
      const alpha = 0.06 + 0.28 * Math.sin(Math.PI * u);
      lp = lp * (1 - alpha) + (rand() * 2 - 1) * alpha;
      out[start + k] += lp * env * amp;
    }
  };

  const addPop = (tSec, pitchHz = 660, amp = 0.24) => {
    const start = Math.max(0, Math.floor(tSec * sampleRate));
    const count = Math.floor(0.11 * sampleRate);
    for (let k = 0; k < count && start + k < len; k++) {
      const dt = k / sampleRate;
      const f = pitchHz + 260 * Math.exp(-dt * 45);
      const env = Math.exp(-dt * 32) * (1 - Math.exp(-dt * 400));
      out[start + k] += Math.sin(2 * Math.PI * f * dt) * env * amp;
    }
  };

  const addSubDrop = (tSec, amp = 0.45) => {
    const start = Math.max(0, Math.floor(tSec * sampleRate));
    const count = Math.floor(0.48 * sampleRate);
    for (let k = 0; k < count && start + k < len; k++) {
      const dt = k / sampleRate;
      const f = 32 + 54 * Math.exp(-dt * 9);
      const env = Math.exp(-dt * 5.2) * (1 - Math.exp(-dt * 140));
      out[start + k] += Math.sin(2 * Math.PI * f * dt) * env * amp;
    }
  };

  const addRiser = (tSec, dur = 0.42, amp = 0.2) => {
    const start = Math.max(0, Math.floor((tSec - dur) * sampleRate));
    const count = Math.floor(dur * sampleRate);
    let lp = 0;
    for (let k = 0; k < count && start + k < len; k++) {
      const u = k / Math.max(1, count);
      const env = u * u * (1 - Math.exp(-(1 - u) * 24));
      const alpha = 0.04 + 0.34 * u;
      lp = lp * (1 - alpha) + (rand() * 2 - 1) * alpha;
      out[start + k] += lp * env * amp;
    }
  };

  // Opener impact
  addWhoosh(0.06, 0.28, 0.26);
  addSubDrop(0.01, 0.4);

  const lines = timing?.lines || [];
  const twistIdx = lines.length >= 4 ? Math.floor(lines.length * 0.55) : -1;
  let popsAdded = 0;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const spoken = String(ln.spoken || ln.text || "");
    if (i > 0) addWhoosh(ln.s, 0.22, 0.18);
    if (i === twistIdx && ln.s > 0.5) addRiser(ln.s, 0.42, 0.22);
    if (/\b(twist|actually|dies|melts|wrong|blind|guessing|screams|impossible|nobody|explodes|shatters|buried|trapped|crushes)\b/i.test(spoken)) {
      addSubDrop(ln.s, 0.44);
    }
    for (const w of ln.words || []) {
      if (popsAdded < 10 && (/[\d%$₹]/.test(w.word) || /\b(million|billion|percent|times|zero|never|only|volts|tons|dead|freezes|burns)\b/i.test(w.word))) {
        addPop(w.s, 620 + (popsAdded % 3) * 90, 0.23);
        popsAdded++;
      }
    }
  }

  for (let i = 0; i < len; i++) {
    out[i] = Math.max(-0.9, Math.min(0.9, out[i]));
  }
  return out;
}

export function buildAudioForEpisode(ep) {
  const voicePath = resolveInsideRoot(join(TECH_SHORTS_DIR, "public", "audio", `${ep}-voice.wav`), { requireSubdir: "tech-shorts" });
  const timingPath = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "timing", `${ep}.json`), { requireSubdir: "tech-shorts" });
  if (!existsSync(voicePath) || !existsSync(timingPath)) {
    throw new Error(`Missing voice or timing for ${ep}. Run: node scripts/make-voice.mjs ${ep}`);
  }
  const timing = JSON.parse(readFileSync(timingPath, "utf8"));
  const duration = Math.max(1, (timing.duration || 10) + 0.15);
  const sampleRate = timing.sampleRate || 24000;
  const mood = MOODS[ep] || { seed: 100 + (parseInt(ep.slice(1), 10) || 1), bpm: 110, rootHz: 196, style: "groove" };

  mkdirSync(TEMP_DIR, { recursive: true });
  const musicTemp = assertSafeWritePath(join(TEMP_DIR, `${ep}-music-bed.wav`), { requireSubdir: "temp" });
  const sfxTemp = assertSafeWritePath(join(TEMP_DIR, `${ep}-sfx-track.wav`), { requireSubdir: "temp" });
  const bed = synthesizeAmbientBed(duration, mood, sampleRate);
  const sfx = synthesizeSfxTrack(timing, duration, sampleRate);
  writeFileSync(musicTemp, encodeWavPcm16(bed, sampleRate));
  writeFileSync(sfxTemp, encodeWavPcm16(sfx, sampleRate));

  const outMix = assertSafeWritePath(join(TECH_SHORTS_DIR, "public", "audio", `${ep}-mix.wav`), { requireSubdir: "tech-shorts" });
  mkdirSync(join(outMix, ".."), { recursive: true });
  const ffmpeg = getLocalFfmpeg();

  const { bgmVolume, sfxVolume } = readAudioMixConfig();
  try {
    // Studio broadcast voice warmth + sidechain-ducked atmospheric BGM + timeline-synced SFX
    execFileSync(
      ffmpeg,
      [
        "-y",
        "-i", voicePath,
        "-i", musicTemp,
        "-i", sfxTemp,
        "-filter_complex",
        `[0:a]equalizer=f=120:t=q:w=1.2:g=2.5,equalizer=f=3400:t=q:w=1.3:g=2.0,equalizer=f=5500:t=q:w=1.4:g=1.4,acompressor=threshold=-18dB:ratio=2.8:attack=5:release=60,asplit=2[v][sc];[1:a]volume=${bgmVolume}[bg_raw];[bg_raw][sc]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=180[bg];[2:a]volume=${sfxVolume}[sfx];[v][bg][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95`,
        "-ar", String(sampleRate),
        "-ac", "1",
        outMix,
      ],
      { stdio: "pipe", windowsHide: true }
    );
  } finally {
    for (const tmp of [musicTemp, sfxTemp]) {
      if (existsSync(tmp)) {
        unlinkSync(assertSafeDeletePath(tmp, { requireSubdir: "temp" }));
      }
    }
  }

  const audioMirrorDir = resolveInsideRoot(join(OUTPUTS_DIR, "audio"), { requireSubdir: "outputs" });
  mkdirSync(audioMirrorDir, { recursive: true });
  copyFileSync(outMix, assertSafeWritePath(join(audioMirrorDir, `${ep}-mix.wav`), { requireSubdir: "outputs" }));

  return outMix;
}

const isMain = process.argv[1]?.endsWith("make-audio.mjs");
if (isMain) {
  const ep = process.argv[2];
  if (ep) {
    const out = buildAudioForEpisode(ep);
    console.log(`audio mix ready: ${out}`);
  } else {
    const timingDir = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "timing"), { requireSubdir: "tech-shorts" });
    const eps = readdirSync(timingDir).filter((f) => /^e\d+\.json$/.test(f)).map((f) => f.replace(".json", ""));
    if (!eps.length) throw new Error("No episode timings found in src/timing/.");
    for (const id of eps) {
      const out = buildAudioForEpisode(id);
      console.log(`audio mix ready: ${out}`);
    }
  }
}
