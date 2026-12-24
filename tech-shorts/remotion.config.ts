import { existsSync } from "node:fs";
import { join } from "node:path";
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

const chromeCandidates = (
  process.platform === "win32"
    ? [
        process.env.BITSLOGIC_CHROME_BIN,
        process.env.ProgramFiles && join(process.env.ProgramFiles, "Google", "Chrome", "Application", "chrome.exe"),
        process.env["ProgramFiles(x86)"] && join(process.env["ProgramFiles(x86)"], "Google", "Chrome", "Application", "chrome.exe"),
      ]
    : [
        process.env.BITSLOGIC_CHROME_BIN,
        "/opt/google/chrome/chrome",
        "/usr/bin/google-chrome",
        "/usr/bin/google-chrome-stable",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/snap/bin/chromium",
      ]
).filter((p): p is string => typeof p === "string" && p.length > 0);

const installedChrome = chromeCandidates.find((p) => existsSync(p));
if (installedChrome) {
  Config.setBrowserExecutable(installedChrome);
}
