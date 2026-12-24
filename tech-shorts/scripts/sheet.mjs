// Render a 6x6 (36-frame) visual contact sheet for framecheck inspection via sharp + Remotion.
import { existsSync, mkdirSync, readFileSync, rmSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, selectComposition, renderStill } from "@remotion/renderer";
import sharp from "sharp";
import {
  TECH_SHORTS_DIR, TEMP_DIR, OUTPUTS_DIR, findChromeForRemotion, getRemotionGpuOptions,
  resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath,
} from "./paths.mjs";

export async function generateContactSheet(ep, count = 36) {
  const scriptsFile = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "scripts.json"), { requireSubdir: "tech-shorts" });
  const scripts = JSON.parse(readFileSync(scriptsFile, "utf8"));
  const entry = scripts[ep];
  if (!entry) throw new Error(`Episode ${ep} not found in src/scripts.json`);

  const compId = `${ep}-${entry.slug}`;
  const timingPath = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "timing", `${ep}.json`), { requireSubdir: "tech-shorts" });
  const timing = existsSync(timingPath) ? JSON.parse(readFileSync(timingPath, "utf8")) : undefined;

  const tempFramesDir = assertSafeWritePath(join(TEMP_DIR, `sheet-${ep}`), { requireSubdir: "temp" });
  const bundleDir = assertSafeWritePath(join(TEMP_DIR, `bundle-sheet-${ep}`), { requireSubdir: "temp" });
  const remotionTmp = assertSafeWritePath(join(TEMP_DIR, `remotion-sheet-${ep}`), { requireSubdir: "temp" });
  mkdirSync(tempFramesDir, { recursive: true });
  mkdirSync(bundleDir, { recursive: true });
  mkdirSync(remotionTmp, { recursive: true });

  process.env.TEMP = remotionTmp;
  process.env.TMP = remotionTmp;
  process.env.TMPDIR = remotionTmp;

  const browserExecutable = findChromeForRemotion();
  const entryPoint = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "index.ts"), { requireSubdir: "tech-shorts" });
  let browser;

  try {
    const serveUrl = await bundle({
      entryPoint,
      outDir: bundleDir,
      onProgress: () => {},
    });

    const gpuOpts = getRemotionGpuOptions();
    browser = await openBrowser("chrome", { browserExecutable, ...gpuOpts });

    const composition = await selectComposition({
      serveUrl,
      id: compId,
      puppeteerInstance: browser,
      ...gpuOpts,
      inputProps: timing ? { episode: ep, script: entry, timing } : undefined,
    });

    const totalFrames = Math.max(1, composition.durationInFrames);
    const cols = 6;
    const rows = Math.ceil(count / cols);
    const cellW = 270;
    const cellH = 480;

    const composites = [];
    for (let i = 0; i < count; i++) {
      const frame = Math.min(totalFrames - 1, Math.round((i / Math.max(1, count - 1)) * (totalFrames - 1)));
      const framePath = assertSafeWritePath(join(tempFramesDir, `f-${String(i).padStart(2, "0")}.jpg`), { requireSubdir: "temp" });

      await renderStill({
        composition,
        serveUrl,
        frame,
        output: framePath,
        imageFormat: "jpeg",
        puppeteerInstance: browser,
      });

      const thumbBuf = await sharp(framePath).resize(cellW, cellH).toBuffer();
      const labelSvg = Buffer.from(
        `<svg width="110" height="28"><rect width="110" height="28" rx="6" fill="rgba(0,0,0,0.75)"/><text x="10" y="19" fill="#fde047" font-size="14" font-family="Arial" font-weight="bold">#${i + 1} f${frame}</text></svg>`
      );
      const badged = await sharp(thumbBuf)
        .composite([{ input: labelSvg, top: 8, left: 8 }])
        .toBuffer();

      composites.push({
        input: badged,
        left: (i % cols) * cellW,
        top: Math.floor(i / cols) * cellH,
      });
    }

    const outSheet = assertSafeWritePath(join(TECH_SHORTS_DIR, "out", "review", `${ep}.jpg`), { requireSubdir: "tech-shorts" });
    mkdirSync(join(outSheet, ".."), { recursive: true });
    await sharp({
      create: {
        width: cols * cellW,
        height: rows * cellH,
        channels: 3,
        background: { r: 10, g: 12, b: 20 },
      },
    })
      .composite(composites)
      .jpeg({ quality: 86 })
      .toFile(outSheet);

    const mirrorDir = resolveInsideRoot(join(OUTPUTS_DIR, "contact-sheets"), { requireSubdir: "outputs" });
    mkdirSync(mirrorDir, { recursive: true });
    copyFileSync(outSheet, assertSafeWritePath(join(mirrorDir, `${ep}-sheet.jpg`), { requireSubdir: "outputs" }));

    return outSheet;
  } finally {
    if (browser) await browser.close({ silent: true }).catch(() => {});
    rmSync(assertSafeDeletePath(tempFramesDir, { requireSubdir: "temp" }), { recursive: true, force: true });
    rmSync(assertSafeDeletePath(bundleDir, { requireSubdir: "temp" }), { recursive: true, force: true });
    rmSync(assertSafeDeletePath(remotionTmp, { requireSubdir: "temp" }), { recursive: true, force: true });
  }
}

const isMain = process.argv[1]?.endsWith("sheet.mjs");
if (isMain) {
  const ep = process.argv[2];
  const count = Number(process.argv[3] || 36);
  if (!ep) throw new Error("Usage: node scripts/sheet.mjs <eNN> [count=36]");
  const out = await generateContactSheet(ep, count);
  console.log(`contact sheet ready: ${out}`);
}
