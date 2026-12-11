// Final vertical 1080x1920 @ 60fps MP4 renderer via Remotion + project-local Chrome/FFmpeg.
import { existsSync, mkdirSync, readFileSync, rmSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderMedia } from "@remotion/renderer";
import {
  TECH_SHORTS_DIR, TEMP_DIR, OUTPUTS_DIR, findChromeForRemotion,
  resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath,
} from "./paths.mjs";

export async function renderEpisodeVideo(ep) {
  const scriptsFile = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "scripts.json"), { requireSubdir: "tech-shorts" });
  const scripts = JSON.parse(readFileSync(scriptsFile, "utf8"));
  const entry = scripts[ep];
  if (!entry) throw new Error(`Episode ${ep} not found in src/scripts.json`);

  const compId = `${ep}-${entry.slug}`;
  const timingPath = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "timing", `${ep}.json`), { requireSubdir: "tech-shorts" });
  const timing = existsSync(timingPath) ? JSON.parse(readFileSync(timingPath, "utf8")) : undefined;

  const bundleDir = assertSafeWritePath(join(TEMP_DIR, `bundle-render-${ep}`), { requireSubdir: "temp" });
  const remotionTmp = assertSafeWritePath(join(TEMP_DIR, `remotion-${ep}`), { requireSubdir: "temp" });
  mkdirSync(bundleDir, { recursive: true });
  mkdirSync(remotionTmp, { recursive: true });

  // Ensure Remotion temp files remain inside project root temp/
  process.env.TEMP = remotionTmp;
  process.env.TMP = remotionTmp;
  process.env.TMPDIR = remotionTmp;

  const browserExecutable = findChromeForRemotion();
  const entryPoint = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "index.ts"), { requireSubdir: "tech-shorts" });
  const outMp4 = assertSafeWritePath(join(TECH_SHORTS_DIR, "out", `${compId}.mp4`), { requireSubdir: "tech-shorts" });
  mkdirSync(join(outMp4, ".."), { recursive: true });

  try {
    const serveUrl = await bundle({
      entryPoint,
      outDir: bundleDir,
      onProgress: () => {},
    });

    const composition = await selectComposition({
      serveUrl,
      id: compId,
      browserExecutable,
      inputProps: timing ? { episode: ep, script: entry, timing } : undefined,
    });

    let lastPct = -10;
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      outputLocation: outMp4,
      browserExecutable,
      concurrency: 2,
      timeoutInMilliseconds: 60_000,
      inputProps: timing ? { episode: ep, script: entry, timing } : undefined,
      overwrite: true,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (pct >= lastPct + 10) {
          lastPct = pct;
          console.log(`render progress (${ep}): ${pct}%`);
        }
      },
    });

    const mirrorDir = resolveInsideRoot(join(OUTPUTS_DIR, "videos"), { requireSubdir: "outputs" });
    mkdirSync(mirrorDir, { recursive: true });
    copyFileSync(outMp4, assertSafeWritePath(join(mirrorDir, `${compId}.mp4`), { requireSubdir: "outputs" }));

    return outMp4;
  } finally {
    rmSync(assertSafeDeletePath(bundleDir, { requireSubdir: "temp" }), { recursive: true, force: true });
    rmSync(assertSafeDeletePath(remotionTmp, { requireSubdir: "temp" }), { recursive: true, force: true });
  }
}

const isMain = process.argv[1]?.endsWith("render.mjs");
if (isMain) {
  const ep = process.argv[2];
  if (!ep) throw new Error("Usage: node scripts/render.mjs <eNN>");
  const out = await renderEpisodeVideo(ep);
  console.log(`video rendered: ${out}`);
}
