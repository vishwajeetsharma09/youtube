import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TECH_SHORTS_DIR, ROOT } from "../lib/paths.mjs";
import { parseLineTokens, generateVoiceForEpisode, isPiperVoice } from "../tech-shorts/scripts/make-voice.mjs";
import { synthesizeAmbientBed, synthesizeSfxTrack, buildAudioForEpisode } from "../tech-shorts/scripts/make-audio.mjs";

test("video-engine: parseLineTokens handles English & Hindi [spoken|SHOWN] markup cleanly", () => {
  const res = parseLineTokens("Your [G P S|GPS] checks [nineteen eighty one|1981] clocks.");
  assert.equal(res.spoken, "Your G P S checks nineteen eighty one clocks.");
  assert.deepEqual(res.tokens.map((t) => t.word), ["Your", "GPS", "checks", "1981", "clocks."]);

  const hi = parseLineTokens("आज [ए आई|AI] से आपका फोन और स्मार्ट हो गया है।");
  assert.equal(hi.spoken, "आज ए आई से आपका फोन और स्मार्ट हो गया है।");
  assert.deepEqual(hi.tokens.map((t) => t.word), ["आज", "AI", "से", "आपका", "फोन", "और", "स्मार्ट", "हो", "गया", "है।"]);
});

test("video-engine: Piper male Hindi voice (hi_IN-pratham-medium) synthesizes audio and Devanagari word timing", async () => {
  assert.equal(isPiperVoice("hi_IN-pratham-medium", "auto"), true);
  assert.equal(isPiperVoice("af_heart", "auto"), false);
  assert.equal(isPiperVoice("am_michael", "kokoro"), false);

  const scriptsFile = join(TECH_SHORTS_DIR, "src", "scripts.json");
  const prevScripts = readFileSync(scriptsFile, "utf8");
  const ep = "e99";
  const voiceFile = join(TECH_SHORTS_DIR, "public", "audio", `${ep}-voice.wav`);
  const timingFile = join(TECH_SHORTS_DIR, "src", "timing", `${ep}.json`);
  const mirrorVoice = join(ROOT, "outputs", "audio", `${ep}-voice.wav`);

  try {
    const scripts = JSON.parse(prevScripts);
    scripts[ep] = {
      slug: "hindi-test",
      title: "Hindi TTS Test",
      lines: [
        "कभी सोचा है कि आपका [वाई फाई|Wi-Fi] इतनी तेज़ कैसे चलता है?",
        "चलिए आज इसके पीछे का असली सच समझते हैं।",
      ],
    };
    writeFileSync(scriptsFile, JSON.stringify(scripts, null, 2));

    const res = await generateVoiceForEpisode(ep, { voice: "hi_IN-pratham-medium", ttsEngine: "piper" });
    assert.equal(res.voice, "hi_IN-pratham-medium");
    assert.ok(res.duration > 2.5, `Expected real audio > 2.5s, got ${res.duration}`);
    assert.ok(statSync(voiceFile).size > 20000);
    const timing = JSON.parse(readFileSync(timingFile, "utf8"));
    assert.equal(timing.lines.length, 2);
    assert.ok(timing.lines[0].words.some((w) => w.word === "Wi-Fi"));
    assert.ok(timing.lines[0].words.every((w) => w.e > w.s));
  } finally {
    writeFileSync(scriptsFile, prevScripts);
    for (const f of [voiceFile, timingFile, mirrorVoice]) {
      if (existsSync(f)) rmSync(f, { force: true });
    }
  }
});

test("video-engine: default config uses male Kokoro voice (am_michael) end to end", async () => {
  const scriptsFile = join(TECH_SHORTS_DIR, "src", "scripts.json");
  const prevScripts = readFileSync(scriptsFile, "utf8");
  const ep = "e98";
  const voiceFile = join(TECH_SHORTS_DIR, "public", "audio", `${ep}-voice.wav`);
  const mixFile = join(TECH_SHORTS_DIR, "public", "audio", `${ep}-mix.wav`);
  const timingFile = join(TECH_SHORTS_DIR, "src", "timing", `${ep}.json`);
  const mirrorVoice = join(ROOT, "outputs", "audio", `${ep}-voice.wav`);
  const mirrorMix = join(ROOT, "outputs", "audio", `${ep}-mix.wav`);

  try {
    const scripts = JSON.parse(prevScripts);
    scripts[ep] = {
      slug: "english-male-test",
      title: "Why Phones Cost More",
      lines: [
        "Both cables fit your phone — one costs $70. Why?",
        "Here is the twist: your battery is blind at 63%.",
      ],
    };
    writeFileSync(scriptsFile, JSON.stringify(scripts, null, 2));

    const res = await generateVoiceForEpisode(ep);
    assert.equal(res.voice, "am_michael");
    assert.ok(res.duration > 3.0, `Expected real Kokoro audio > 3.0s, got ${res.duration}`);
    assert.ok(statSync(voiceFile).size > 30000);
    const timing = JSON.parse(readFileSync(timingFile, "utf8"));
    assert.equal(timing.voice, "am_michael");

    const sfx = synthesizeSfxTrack(timing, res.duration, 24000);
    assert.ok(sfx.some((v) => Math.abs(v) > 0.05), "SFX track must contain timed whoosh/pop/drop transients");

    const mixedPath = buildAudioForEpisode(ep);
    assert.ok(existsSync(mixedPath) && statSync(mixedPath).size > 30000);
  } finally {
    writeFileSync(scriptsFile, prevScripts);
    for (const f of [voiceFile, mixFile, timingFile, mirrorVoice, mirrorMix]) {
      if (existsSync(f)) rmSync(f, { force: true });
    }
  }
});

test("video-engine: procedural energetic BGM synth produces bounded audible groove", () => {
  const buf = synthesizeAmbientBed(2.0, { seed: 77, bpm: 120, rootHz: 220 }, 24000);
  assert.equal(buf.length, 48000);
  const maxAbs = buf.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const rms = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length);
  assert.ok(maxAbs > 0.5 && maxAbs <= 1.0, `Expected punchy normalized peak, got ${maxAbs}`);
  assert.ok(rms > 0.08, `Expected audible BGM RMS > 0.08, got ${rms}`);
});

test("video-engine: TypeScript passes and rendered e01 voice, mix, timing, sheet, cover, and MP4 exist", () => {
  execFileSync(process.execPath, [join(TECH_SHORTS_DIR, "node_modules", "typescript", "bin", "tsc"), "--noEmit"], {
    cwd: TECH_SHORTS_DIR,
    windowsHide: true,
  });

  const voice = join(TECH_SHORTS_DIR, "public", "audio", "e01-voice.wav");
  const mix = join(TECH_SHORTS_DIR, "public", "audio", "e01-mix.wav");
  const timing = join(TECH_SHORTS_DIR, "src", "timing", "e01.json");
  const sheet = join(TECH_SHORTS_DIR, "out", "review", "e01.jpg");
  const cover = join(TECH_SHORTS_DIR, "out", "e01-cover.jpg");
  const mp4 = join(TECH_SHORTS_DIR, "out", "e01-cold-phone-battery.mp4");
  const mirrorMp4 = join(ROOT, "outputs", "videos", "e01-cold-phone-battery.mp4");

  for (const f of [voice, mix, timing, sheet, cover, mp4, mirrorMp4]) {
    assert.ok(existsSync(f), `Expected generated video artifact: ${f}`);
    assert.ok(statSync(f).size > 1000, `Artifact should be non-empty: ${f}`);
  }

  const tm = JSON.parse(readFileSync(timing, "utf8"));
  assert.equal(tm.episode, "e01");
  assert.equal(tm.voice, "af_heart");
  assert.equal(tm.lines.length, 13);
  assert.ok(tm.duration > 30);
});
