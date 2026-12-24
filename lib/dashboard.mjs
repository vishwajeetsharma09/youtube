// Live dashboard: node agent.mjs dashboard -> http://127.0.0.1:4778
// Reads project-local JSON stores and media strictly inside project root.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, createReadStream, createWriteStream, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
import { spawn, exec, execFileSync } from "node:child_process";
import { ROOT, DATA, LOGS_DIR, OUTPUTS_DIR, cfg, runState, allRuns, hookBank, contentMap, lessons, posted, readJSON, today } from "./store.mjs";
import { resolveInsideRoot, isLexicallyInside } from "./paths.mjs";
import * as yt from "./youtube.mjs";
import { approveLocal } from "./approval.mjs";
import { analyticsStatusForPost } from "../agents.mjs";
import { activeRuntime } from "./llm.mjs";

const PROJECT = () => resolveInsideRoot(cfg().video.project, { allowRootItself: false });
const MIME = { ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".wav": "audio/wav" };
const running = new Map();

function readTail(filePath, lines = 30) {
  try {
    const safe = resolveInsideRoot(filePath, { requireSubdir: "logs" });
    if (!existsSync(safe)) return [];
    return readFileSync(safe, "utf8").trim().split(/\r?\n/).slice(-lines);
  } catch {
    return [];
  }
}

export function getDashboardState(date) {
  const runs = allRuns().map((f) => f.replace(".json", ""));
  const d = date || runs.at(-1) || today();
  const s = runState(d);
  delete s.save;
  delete s.mark;
  delete s.note;
  const ep = s.episode;
  const postedList = posted.get();
  const epPost = ep ? postedList.find((p) => p.episode === ep) : null;
  const checkAfterDays = cfg().analytics?.checkAfterDays ?? 3;
  const analyticsStatus = analyticsStatusForPost(epPost, checkAfterDays);
  const sheet = ep && join(PROJECT(), "out", "review", ep + ".jpg");
  const sheetExists = !!(sheet && existsSync(sheet));

  return {
    date: d,
    runs,
    run: s,
    usage: s.usage || null,
    sheet: sheetExists ? sheet : null,
    sheetTime: sheetExists ? statSync(sheet).mtimeMs : 0,
    hookBank: hookBank.get(),
    contentMap: contentMap.get(),
    lessons: lessons.get(),
    posted: postedList,
    analyticsStatus,
    analyticsReport: readJSON(join(DATA, "analytics-report.json"), null),
    viralPlaybook: readJSON(join(DATA, "viral-playbook.json"), null),
    trainingReport: readJSON(join(DATA, "training-report.json"), null),
    replyDrafts: readJSON(join(DATA, "reply-drafts.json"), []),
    discovered: readJSON(join(DATA, "discovered-channels.json"), []),
    keys: { youtubeKey: yt.hasKey(), youtubeLogin: yt.hasOAuth() },
    safety: {
      publishAllowed: yt.isPublishingAllowed(),
      autoReplyAllowed: yt.isAutoReplyAllowed(),
      requireApproval: !!cfg().publish.requireApproval,
    },
    config: {
      mode: cfg().research.mode || "browser",
      channel: cfg().channel,
      voice: cfg().video.voice,
      immediate: !!cfg().publish.immediate,
      postTime: cfg().publish.postTime,
      checkAfterDays,
      hitMinViews: cfg().analytics?.hitMinViews ?? 0,
      channels: cfg().research.channels,
      requireApproval: cfg().publish.requireApproval,
      runtime: activeRuntime(),
      models: cfg().models || {},
    },
    runtimeLogs: readTail(join(LOGS_DIR, "agy-runtime.log"), 25),
    tickLogs: readTail(join(LOGS_DIR, "dashboard-tick.log"), 25),
    analyticsLogs: readTail(join(LOGS_DIR, "dashboard-analytics.log"), 25),
    busy: [...running.keys()],
  };
}

// Serve media strictly from tech-shorts/out, data/, or outputs/ inside ROOT.
function allowed(p) {
  try {
    const abs = resolveInsideRoot(p, { allowRootItself: false });
    const bases = [join(PROJECT(), "out"), DATA, OUTPUTS_DIR];
    return bases.some((base) => isLexicallyInside(base, abs)) && MIME[extname(abs).toLowerCase()];
  } catch {
    return false;
  }
}

function media(req, res, p) {
  if (!p || !allowed(p) || !existsSync(p)) {
    res.writeHead(404);
    return res.end();
  }
  const abs = resolveInsideRoot(p, { allowRootItself: false });
  const size = statSync(abs).size;
  const type = MIME[extname(abs).toLowerCase()];
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m) {
    const start = +m[1] || 0;
    const end = m[2] ? Math.min(size - 1, +m[2]) : size - 1;
    res.writeHead(206, {
      "Content-Type": type,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
    });
    return createReadStream(abs, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
  createReadStream(abs).pipe(res);
}

const COMMANDS = { plan: ["plan"], run: ["run"], tick: ["tick"], analytics: ["analytics"], train: ["train"] };

function stopRunningJobs() {
  const stopped = [];
  for (const [name, proc] of running.entries()) {
    try {
      if (process.platform === "win32" && proc.pid) {
        execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
      } else {
        proc.kill("SIGTERM");
      }
      stopped.push(name);
    } catch {}
    running.delete(name);
  }
  for (const f of allRuns().slice(-4)) {
    const s = runState(f.replace(".json", ""));
    if (s.current) {
      s.current = null;
      s.failed = "stopped";
      s.note("stopped by user");
    }
  }
  return stopped;
}

export function createDashboardServer() {
  return createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    const json = (v, code = 200) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(v));
    };
    try {
      if (u.pathname === "/") {
        const htmlPath = resolveInsideRoot(join("lib", "dashboard.html"), { requireSubdir: "lib" });
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end(readFileSync(htmlPath));
      }
      if (u.pathname === "/api/state") return json(getDashboardState(u.searchParams.get("date")));
      if (u.pathname === "/media") return media(req, res, u.searchParams.get("p"));
      if (req.method === "POST" && u.pathname === "/api/approve") {
        const ep = u.searchParams.get("ep");
        if (!/^e\d+$/.test(ep || "")) return json({ error: "bad episode" }, 400);
        approveLocal(ep);
        return json({ ok: true });
      }
      if (req.method === "POST" && u.pathname === "/api/stop") {
        const stopped = stopRunningJobs();
        return json({ ok: true, stopped });
      }
      if (req.method === "POST" && u.pathname === "/api/cmd") {
        const c = u.searchParams.get("c");
        const cmdDate = u.searchParams.get("date");
        if (!COMMANDS[c]) return json({ error: "unknown command" }, 400);
        if (cmdDate && !/^\d{4}-\d{2}-\d{2}(?:-\d+)?$/.test(cmdDate)) return json({ error: "bad date" }, 400);
        if (running.has(c)) return json({ error: c + " already running" }, 409);
        const args = [...COMMANDS[c]];
        if (c === "analytics" && cmdDate) args.push("--date", cmdDate);
        mkdirSync(LOGS_DIR, { recursive: true });
        const logOut = createWriteStream(resolveInsideRoot(join("logs", `dashboard-${c}.log`), { requireSubdir: "logs" }), { flags: "a" });
        const p = spawn(process.execPath, [resolveInsideRoot("agent.mjs"), ...args], {
          cwd: ROOT,
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"],
        });
        p.stdout?.pipe(logOut);
        p.stderr?.pipe(logOut);
        running.set(c, p);
        p.on("close", () => {
          running.delete(c);
          logOut.end();
        });
        return json({ ok: true });
      }
      res.writeHead(404);
      res.end();
    } catch (e) {
      json({ error: e.message }, 500);
    }
  });
}

function openBrowser(url) {
  if (process.env.NO_OPEN) return;
  const cmd = process.platform === "win32"
    ? `start "" "${url}"`
    : process.platform === "darwin"
      ? `open "${url}"`
      : `xdg-open "${url}"`;
  exec(cmd);
}

export function serve(port = 4778) {
  const server = createDashboardServer();
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      const url = `http://127.0.0.1:${port}`;
      console.log(`Dashboard is already running at ${url}`);
      openBrowser(url);
      return;
    }
    throw err;
  });
  server.listen(port, "127.0.0.1", () => {
    const addr = server.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    const url = `http://127.0.0.1:${actualPort}`;
    console.log(`Dashboard: ${url}  (Ctrl+C to stop)`);
    openBrowser(url);
  });
  return server;
}
