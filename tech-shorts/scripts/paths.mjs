// Shared project-local path helper and installed Chrome/FFmpeg locator for tech-shorts scripts.
import { existsSync } from "node:fs";
import { join } from "node:path";
import ffmpegPath from "ffmpeg-static";
import {
  ROOT, TECH_SHORTS_DIR, CACHE_DIR, TEMP_DIR, OUTPUTS_DIR,
  resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath, isApprovedExternalExecutable,
} from "../../lib/paths.mjs";

export { ROOT, TECH_SHORTS_DIR, CACHE_DIR, TEMP_DIR, OUTPUTS_DIR, resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath };

export function findChromeForRemotion() {
  const candidates = process.platform === "win32"
    ? [
        process.env.BITSLOGIC_CHROME_BIN,
        process.env.ProgramFiles && join(process.env.ProgramFiles, "Google", "Chrome", "Application", "chrome.exe"),
        process.env["ProgramFiles(x86)"] && join(process.env["ProgramFiles(x86)"], "Google", "Chrome", "Application", "chrome.exe"),
        process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Google", "Chrome", "Application", "chrome.exe"),
      ]
    : [
        process.env.BITSLOGIC_CHROME_BIN,
        "/opt/google/chrome/chrome",
        "/usr/bin/google-chrome",
        "/usr/bin/google-chrome-stable",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/snap/bin/chromium",
      ];
  for (const c of candidates.filter(Boolean)) {
    if (existsSync(c) && isApprovedExternalExecutable(c)) return c;
  }
  return undefined;
}

export function getLocalFfmpeg() {
  if (!ffmpegPath) throw new Error("ffmpeg-static binary missing inside tech-shorts/node_modules.");
  return resolveInsideRoot(ffmpegPath, { requireSubdir: "tech-shorts" });
}

export function getRemotionGpuOptions() {
  // On Linux with a hardware DRI render node, use ANGLE + headless=new instead of CPU SwiftShader
  if (process.platform === "linux" && existsSync("/dev/dri/renderD128")) {
    return {
      chromeMode: "chrome-for-testing",
      chromiumOptions: { gl: "angle", enableMultiProcessOnLinux: true },
    };
  }
  return {};
}
