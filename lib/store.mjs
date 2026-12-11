// Project-local JSON database: config, hook bank, content map, lessons, and daily resumable runs.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, isAbsolute } from "node:path";
import {
  ROOT, DATA_DIR, CACHE_DIR, OUTPUTS_DIR, LOGS_DIR, TEMP_DIR,
  resolveInsideRoot, assertSafeWritePath,
} from "./paths.mjs";

export { ROOT, DATA_DIR as DATA, CACHE_DIR, OUTPUTS_DIR, LOGS_DIR, TEMP_DIR };

mkdirSync(join(DATA_DIR, "runs"), { recursive: true });
mkdirSync(LOGS_DIR, { recursive: true });
mkdirSync(TEMP_DIR, { recursive: true });

export function readJSON(filePath, fallback) {
  const safePath = resolveInsideRoot(filePath, { allowRootItself: false });
  return existsSync(safePath) ? JSON.parse(readFileSync(safePath, "utf8")) : fallback;
}

export function writeJSON(filePath, v) {
  const safePath = assertSafeWritePath(filePath, { allowRootItself: false });
  mkdirSync(join(safePath, ".."), { recursive: true });
  writeFileSync(safePath, JSON.stringify(v, null, 1));
}

let _cfg;
export function cfg({ reload = false } = {}) {
  if (!_cfg || reload) _cfg = readJSON(join(ROOT, "config.json"));
  return _cfg;
}

// .env (KEY=VALUE lines) -> process.env, keeping cache paths strictly project-local.
export function loadEnv() {
  const envFile = resolveInsideRoot(".env", { allowRootItself: false });
  if (existsSync(envFile)) {
    for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  }
  // Force Playwright & npm caches inside project root even if overridden with relative paths
  for (const [key, fallbackSubdir] of [
    ["PLAYWRIGHT_BROWSERS_PATH", ".cache/playwright"],
    ["npm_config_cache", ".cache/npm"],
  ]) {
    const raw = process.env[key];
    if (!raw || !isAbsolute(raw)) {
      process.env[key] = resolveInsideRoot(raw || fallbackSubdir, { allowRootItself: false });
    } else {
      try {
        process.env[key] = resolveInsideRoot(raw, { allowRootItself: false });
      } catch {
        process.env[key] = resolveInsideRoot(fallbackSubdir, { allowRootItself: false });
      }
    }
  }
}
loadEnv();

// Shared collections
const col = (name, fallback) => ({
  path: join(DATA_DIR, name + ".json"),
  get() { return readJSON(this.path, fallback); },
  set(v) { writeJSON(this.path, v); },
});

export const hookBank = col("hook-bank", []);       // [{hook, type, sourceTitle, topic, views, multiple, added}]
export const contentMap = col("content-map", []);   // [{topic, status: idea|proven|made|today|remix, proof, episode, added}]
export const lessons = col("lessons", []);          // [{lesson, from, date}]
export const posted = col("posted", []);            // [{episode, title, youtubeId, postAt, checked, result}]

// One state file per daily run, so a crashed run resumes where it stopped.
export const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD local

export function runState(date = today()) {
  const path = join(DATA_DIR, "runs", date + ".json");
  const s = readJSON(path, { date, done: [], log: [] });
  s.save = () => writeJSON(path, { ...s, save: undefined, mark: undefined, note: undefined });
  s.mark = (step) => { if (!s.done.includes(step)) s.done.push(step); s.save(); };
  s.note = (msg) => {
    const line = `${new Date().toLocaleTimeString()} ${msg}`;
    s.log.push(line);
    console.log("  " + msg);
    s.save();
  };
  return s;
}

// Sorted oldest -> newest; "2026-11-28" < "2026-11-28-2" < "2026-11-28-10".
const runKey = (f) => {
  const m = f.replace(".json", "").match(/^(\d{4}-\d{2}-\d{2})(?:-(\d+))?$/) || [];
  return [m[1] || f, +(m[2] || 1)];
};
export const allRuns = () => readdirSync(join(DATA_DIR, "runs"))
  .filter((f) => f.endsWith(".json"))
  .sort((a, b) => {
    const [x, i] = runKey(a), [y, j] = runKey(b);
    return x < y ? -1 : x > y ? 1 : i - j;
  });

const todays = () => allRuns().map((f) => f.replace(".json", "")).filter((r) => r.startsWith(today()));
export const currentRunId = () => todays().at(-1) || today();
export const newRunId = () => {
  const existing = todays();
  if (!existing.length) return today();
  const maxNum = Math.max(...existing.map((id) => runKey(id + ".json")[1]));
  return `${today()}-${maxNum + 1}`;
};
