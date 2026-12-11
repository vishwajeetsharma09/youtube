// Local TTS voice generator supporting Piper ONNX (e.g., Hindi male hi_IN-pratham-medium)
// and Kokoro ONNX (English voices). Downloads/caches models strictly inside <root>/.cache/tools/.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";
import {
  ROOT, TECH_SHORTS_DIR, CACHE_DIR, TEMP_DIR, OUTPUTS_DIR, resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath,
} from "./paths.mjs";

const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
const DEFAULT_KOKORO_SR = 24000;
const PAUSE_SEC = 0.045;
const BEAT_PAUSE_SEC = 0.09;

export function readProjectVideoConfig() {
  try {
    const cfgPath = resolveInsideRoot(join(ROOT, "config.json"), { allowRootItself: false });
    if (existsSync(cfgPath)) {
      const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
      return cfg.video || {};
    }
  } catch {}
  return {};
}

export function decodeWavPcm16(buf) {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF") {
    throw new Error("Invalid WAV output from Piper TTS");
  }
  const channels = buf.readUInt16LE(22) || 1;
  const sampleRate = buf.readUInt32LE(24) || 22050;
  let offset = 12;
  let dataOffset = -1;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === "data") {
      dataOffset = offset + 8;
      dataSize = Math.min(sz, buf.length - dataOffset);
      break;
    }
    offset += 8 + sz + (sz % 2);
  }
  if (dataOffset < 0) throw new Error("Missing data chunk in WAV output");
  const totalSamples = Math.floor(dataSize / (2 * channels));
  const out = new Float32Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    out[i] = buf.readInt16LE(dataOffset + i * 2 * channels) / 32768;
  }
  return { pcm: out, sampleRate };
}

export function isPiperVoice(voice, ttsEngine) {
  if (ttsEngine === "piper") return true;
  if (ttsEngine === "kokoro") return false;
  return typeof voice === "string" && (/^hi_/i.test(voice) || voice.endsWith(".onnx") || /^[a-z]{2}_[A-Z]{2}-/.test(voice));
}

export function encodeWavPcm16(samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20);  // PCM format
  buf.writeUInt16LE(1, 22);  // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), 44 + i * 2);
  }
  return buf;
}

/**
 * Parse a script line with optional [spoken|SHOWN] spans into spoken text and aligned shown tokens.
 */
export function parseLineTokens(line) {
  const tokens = [];
  let cursor = 0;
  const re = /\[([^|\]]+)\|([^\]]+)\]/g;
  let m;
  while ((m = re.exec(line)) !== null) {
    if (m.index > cursor) {
      const plain = line.slice(cursor, m.index).trim();
      for (const w of plain.split(/\s+/).filter(Boolean)) {
        tokens.push({ word: w, spoken: w });
      }
    }
    tokens.push({ word: m[2].trim(), spoken: m[1].trim() });
    cursor = m.index + m[0].length;
  }
  if (cursor < line.length) {
    const tail = line.slice(cursor).trim();
    for (const w of tail.split(/\s+/).filter(Boolean)) {
      tokens.push({ word: w, spoken: w });
    }
  }
  const spoken = line.replace(/\[([^|\]]+)\|[^\]]+\]/g, "$1").replace(/\s+/g, " ").trim();
  return { spoken, tokens };
}

export async function generateVoiceForEpisode(
  ep,
  {
    voice,
    ttsEngine,
    lengthScale,
    speed,
    dtype = "q8",
    ttsInstance = null,
  } = {}
) {
  const videoCfg = readProjectVideoConfig();
  const resolvedVoice = voice || process.env.VOICE || videoCfg.voice || "am_michael";
  const resolvedEngine = ttsEngine || process.env.TTS_ENGINE || videoCfg.ttsEngine || "auto";
  const resolvedScale = Number(lengthScale ?? videoCfg.lengthScale ?? 0.96);
  const resolvedSpeed = Number(speed ?? videoCfg.speed ?? 1.0);

  const scriptsFile = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "scripts.json"), { requireSubdir: "tech-shorts" });
  const scripts = JSON.parse(readFileSync(scriptsFile, "utf8"));
  const entry = scripts[ep];
  if (!entry) throw new Error(`Episode ${ep} not found in tech-shorts/src/scripts.json`);

  const parsedLines = entry.lines.map((rawLine) => ({ rawLine, ...parseLineTokens(rawLine) }));
  const lineAudio = [];
  let sampleRate = DEFAULT_KOKORO_SR;

  if (!ttsInstance && isPiperVoice(resolvedVoice, resolvedEngine)) {
    const piperExe = resolveInsideRoot(join(CACHE_DIR, "tools", "piper", "piper", "piper.exe"), { requireSubdir: ".cache" });
    const modelFile = resolvedVoice.endsWith(".onnx")
      ? resolveInsideRoot(resolvedVoice, { requireSubdir: ".cache" })
      : resolveInsideRoot(join(CACHE_DIR, "tools", "piper", "models", `${resolvedVoice}.onnx`), { requireSubdir: ".cache" });
    if (!existsSync(piperExe)) throw new Error(`Piper TTS binary missing at ${piperExe}`);
    if (!existsSync(modelFile)) throw new Error(`Piper voice model missing at ${modelFile}`);

    const batchDir = resolveInsideRoot(join(TEMP_DIR, `piper-${ep}-${Date.now()}`), { requireSubdir: "temp" });
    mkdirSync(batchDir, { recursive: true });
    try {
      const jsonLines = parsedLines.map((ln, idx) => {
        const outWav = assertSafeWritePath(join(batchDir, `${idx}.wav`), { requireSubdir: "temp" });
        return JSON.stringify({ text: ln.spoken, output_file: outWav });
      }).join("\n") + "\n";

      const run = spawnSync(
        piperExe,
        ["--model", modelFile, "--json-input", "--sentence_silence", "0", "--length_scale", String(resolvedScale)],
        { input: jsonLines, encoding: "utf8", windowsHide: true, timeout: 120000 }
      );
      if (run.status !== 0) {
        throw new Error(`Piper TTS failed (exit ${run.status}): ${run.stderr || run.stdout}`);
      }

      for (let i = 0; i < parsedLines.length; i++) {
        const wavPath = resolveInsideRoot(join(batchDir, `${i}.wav`), { requireSubdir: "temp" });
        const decoded = decodeWavPcm16(readFileSync(wavPath));
        sampleRate = decoded.sampleRate;
        lineAudio.push({ pcm: decoded.pcm, sr: decoded.sampleRate });
      }
    } finally {
      if (existsSync(batchDir)) {
        rmSync(assertSafeDeletePath(batchDir, { requireSubdir: "temp" }), { recursive: true, force: true });
      }
    }
  } else {
    const modelCache = resolveInsideRoot(join(CACHE_DIR, "tools", "kokoro-models"), { requireSubdir: ".cache" });
    mkdirSync(modelCache, { recursive: true });
    env.cacheDir = modelCache;
    env.allowLocalModels = true;
    env.allowRemoteModels = true;

    const tts = ttsInstance || await KokoroTTS.from_pretrained(MODEL_ID, { dtype });
    for (const ln of parsedLines) {
      const audio = await tts.generate(ln.spoken, { voice: resolvedVoice, speed: resolvedSpeed });
      const pcm = audio.audio instanceof Float32Array ? audio.audio : Float32Array.from(audio.audio);
      sampleRate = audio.sampling_rate || DEFAULT_KOKORO_SR;
      lineAudio.push({ pcm, sr: sampleRate });
    }
  }

  const chunks = [];
  const lineTimings = [];
  let timeCursor = 0;

  for (let i = 0; i < parsedLines.length; i++) {
    const { rawLine, spoken, tokens } = parsedLines[i];
    const { pcm, sr } = lineAudio[i];
    const lineDur = pcm.length / (sr || sampleRate);

    const s = +timeCursor.toFixed(3);
    const e = +(timeCursor + lineDur).toFixed(3);

    // Distribute word timings inside [s, e] weighted by spoken Unicode letter/digit weight (supports Hindi + English)
    const weights = tokens.map((t) => Math.max(2, t.spoken.replace(/[^\p{L}\p{M}\p{N}]/gu, "").length));
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    let wCursor = s;
    const words = tokens.map((t, idx) => {
      const wDur = (weights[idx] / totalW) * lineDur;
      const ws = +wCursor.toFixed(3);
      const we = idx === tokens.length - 1 ? e : +(wCursor + wDur).toFixed(3);
      wCursor += wDur;
      return { word: t.word, spoken: t.spoken, s: ws, e: we };
    });

    lineTimings.push({ index: i, text: rawLine, spoken, s, e, words });
    chunks.push(pcm);
    timeCursor = e;

    if (i < parsedLines.length - 1) {
      const nextSpoken = parsedLines[i + 1]?.spoken || "";
      const dramaticPause = /[?!]$/.test(spoken) || /^(?:but|actually|wait|so|here's|here is)\b/i.test(nextSpoken);
      const gapSec = dramaticPause ? BEAT_PAUSE_SEC : PAUSE_SEC;
      chunks.push(new Float32Array(Math.round(gapSec * sampleRate)));
      timeCursor += gapSec;
    }
  }

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const wavBuf = encodeWavPcm16(merged, sampleRate);
  const voiceOut = assertSafeWritePath(join(TECH_SHORTS_DIR, "public", "audio", `${ep}-voice.wav`), { requireSubdir: "tech-shorts" });
  mkdirSync(join(voiceOut, ".."), { recursive: true });
  writeFileSync(voiceOut, wavBuf);

  const timingOut = assertSafeWritePath(join(TECH_SHORTS_DIR, "src", "timing", `${ep}.json`), { requireSubdir: "tech-shorts" });
  mkdirSync(join(timingOut, ".."), { recursive: true });
  const timingPayload = {
    episode: ep,
    voice: resolvedVoice,
    sampleRate,
    duration: +timeCursor.toFixed(3),
    lines: lineTimings,
  };
  writeFileSync(timingOut, JSON.stringify(timingPayload, null, 2));

  // Mirror voice file into centralized outputs/audio
  const audioMirrorDir = resolveInsideRoot(join(OUTPUTS_DIR, "audio"), { requireSubdir: "outputs" });
  mkdirSync(audioMirrorDir, { recursive: true });
  copyFileSync(voiceOut, assertSafeWritePath(join(audioMirrorDir, `${ep}-voice.wav`), { requireSubdir: "outputs" }));

  return { voiceOut, timingOut, duration: timingPayload.duration, lines: lineTimings.length, voice: resolvedVoice };
}

const isMain = process.argv[1]?.endsWith("make-voice.mjs");
if (isMain) {
  const ep = process.argv[2];
  if (!ep) throw new Error("Usage: node scripts/make-voice.mjs <eNN>");
  const voiceArg = process.argv.find((a) => a.startsWith("--voice="))?.split("=")[1];
  const res = await generateVoiceForEpisode(ep, { voice: voiceArg });
  console.log(`voice ready (${res.voice}): ${res.voiceOut} (${res.duration}s, ${res.lines} lines)`);
}
