// Headless LLM runtime adapter behind ask()/work(): Antigravity CLI `agy --input-format stream-json
// --output-format stream-json` with Gemini models, using the agy login on this PC. Runs with
// shell:false, strict permission profiles enforced by .agents/guards/pretool-guard.mjs, timeouts,
// retries, and token accounting.
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync, unlinkSync, appendFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cfg } from "./store.mjs";
import {
  ROOT, TEMP_DIR, CACHE_DIR, LOGS_DIR,
  resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath, isApprovedExternalExecutable,
} from "./paths.mjs";

// Fallback list when `agy models` can't be queried (and the list the agy test fixture accepts).
export const KNOWN_MODELS = [
  "gemini-4-hydrogen-low",
  "gemini-4-hydrogen-medium",
  "gemini-4-hydrogen-high",
  "gemini-4-hydrogen-xhigh",
];

// Used only when config.json models has no entry for a stage.
const DEFAULT_MODELS = { text: "gemini-4-hydrogen-low", video: "gemini-4-hydrogen-medium" };

// Project policy (creator's instruction, 2026-12-05): reasoning effort never goes above "high".
// xhigh/max are lowered to high, and an unset effort becomes high instead of the CLI's own
// default (which can be higher).
const EFFORT_LEVELS = ["low", "medium", "high", "xhigh", "max"];
export const MAX_EFFORT = "high";

export function capEffort(effort) {
  if (effort === undefined || effort === null || effort === "") return MAX_EFFORT;
  const e = String(effort).trim().toLowerCase();
  if (!EFFORT_LEVELS.includes(e)) {
    throw new Error(`Invalid reasoning effort "${effort}". Expected low|medium|high (xhigh/max are capped to high).`);
  }
  return EFFORT_LEVELS.indexOf(e) > EFFORT_LEVELS.indexOf(MAX_EFFORT) ? MAX_EFFORT : e;
}

// Antigravity encodes effort in the model name (gemini-4-hydrogen-xhigh): apply the same cap.
export function capAgyModel(model) {
  return typeof model === "string" ? model.replace(/-(?:xhigh|max)$/i, `-${MAX_EFFORT}`) : model;
}

let cachedAgyBin = null;
let cachedModels = null;

export function clearLlmCaches() {
  cachedAgyBin = null;
  cachedModels = null;
}

const isScriptFixture = (value) => typeof value === "string" && /\.(?:m?js)$/i.test(value.trim());

/** The only LLM runtime: Antigravity CLI. */
export function activeRuntime() {
  return "agy";
}

export function runtimeLabel() {
  return "Antigravity CLI";
}

function stageModels() {
  return cfg().models || {};
}

function pickEffort(modelsCfg, stage, fallbackStage, model) {
  const m = typeof model === "string" && model.match(/-(low|medium|high|xhigh|max)$/i);
  if (m) return capEffort(m[1]);
  const e = modelsCfg.effort;
  if (e && typeof e === "object") return e[stage] || e[fallbackStage] || undefined;
  return e || undefined;
}

function resolveBinOverride(envName) {
  const override = process.env[envName].trim();
  if (/\.(?:m?js)$/i.test(override)) {
    return resolveInsideRoot(override, { allowRootItself: false });
  }
  if (existsSync(override) && isApprovedExternalExecutable(override)) {
    return resolve(override);
  }
  throw new Error(`${envName} is not an approved executable or project test fixture: ${override}`);
}

/**
 * Locate the Antigravity CLI (agy), or an approved mock script in tests.
 */
export function findAgyBinary() {
  if (process.env.BITSLOGIC_AGY_BIN) return resolveBinOverride("BITSLOGIC_AGY_BIN");
  if (cachedAgyBin && existsSync(cachedAgyBin)) return cachedAgyBin;

  const exe = process.platform === "win32" ? "agy.exe" : "agy";
  const candidates = [];
  if (process.platform === "win32") {
    if (process.env.USERPROFILE) candidates.push(join(process.env.USERPROFILE, ".gemini", "bin", exe));
    if (process.env.LOCALAPPDATA) {
      candidates.push(join(process.env.LOCALAPPDATA, "agy", "bin", exe));
      candidates.push(join(process.env.LOCALAPPDATA, "Programs", "antigravity", exe));
    }
  } else {
    if (process.env.HOME) {
      candidates.push(join(process.env.HOME, ".local", "bin", exe));
      candidates.push(join(process.env.HOME, ".gemini", "bin", exe));
      candidates.push(join(process.env.HOME, ".gemini", "antigravity-cli", "bin", exe));
    }
    candidates.push("/usr/local/bin/agy", "/usr/bin/agy");
  }
  for (const c of candidates) {
    if (existsSync(c) && isApprovedExternalExecutable(c)) {
      cachedAgyBin = c;
      return cachedAgyBin;
    }
  }

  try {
    const cmd = process.platform === "win32" ? "where.exe" : "which";
    const out = execFileSync(cmd, ["agy"], { encoding: "utf8", windowsHide: true, timeout: 5000 });
    const first = out.split(/\r?\n/).map((s) => s.trim()).find((s) => s && existsSync(s) && isApprovedExternalExecutable(s));
    if (first) {
      cachedAgyBin = first;
      return cachedAgyBin;
    }
  } catch {}

  throw new Error("Antigravity CLI (agy) not found. Install agy, run it once to log in, and make sure it is on PATH.");
}

export function findRuntimeBinary() {
  return findAgyBinary();
}

/**
 * Query `agy models` (cached) for the model IDs this login can use.
 */
export function listAvailableModels({ refresh = false } = {}) {
  if (cachedModels && !refresh) return cachedModels;
  const bin = findAgyBinary();
  if (isScriptFixture(bin)) {
    cachedModels = [...KNOWN_MODELS];
    return cachedModels;
  }
  try {
    const out = execFileSync(bin, ["models"], { encoding: "utf8", windowsHide: true, timeout: 15000, stdio: ["ignore", "pipe", "ignore"] });
    const parsed = out
      .split(/\r?\n/)
      .map((l) => l.trim().split(/\s+/)[0])
      .filter((id) => id && /^[a-z0-9._-]+$/i.test(id) && !/^(fetching|available|error)/i.test(id));
    cachedModels = parsed.length ? parsed : [...KNOWN_MODELS];
  } catch {
    cachedModels = [...KNOWN_MODELS];
  }
  return cachedModels;
}

function validateAgyModel(model) {
  if (!model || typeof model !== "string") {
    throw new Error("No Antigravity model configured.");
  }
  const available = listAvailableModels();
  if (!available.includes(model)) {
    throw new Error(`Model "${model}" is not available in agy models (${available.join(", ")}).`);
  }
  return model;
}

export function validateModel(model) {
  return validateAgyModel(model);
}

function buildAgySettingsJson(profile) {
  if (profile === "textOnly") {
    return JSON.stringify({
      permissions: {
        deny: [
          "command(*)",
          "file(write:*)",
          "run_command",
          "write_file",
          "edit_file",
          "write_to_file",
          "replace_file_content",
          "multi_replace_file_content",
          "mcp(*)",
        ],
      },
    });
  }
  if (profile === "factcheck") {
    return JSON.stringify({
      permissions: {
        allow: ["search_web"],
        deny: [
          "command(*)",
          "file(write:*)",
          "run_command",
          "write_file",
          "edit_file",
          "write_to_file",
          "replace_file_content",
          "multi_replace_file_content",
          "mcp(*)",
        ],
      },
    });
  }
  // videoBuild / frameCheck: deny MCP; PreToolUse hook enforces path + command allowlist
  return JSON.stringify({
    permissions: {
      deny: ["mcp(*)"],
    },
  });
}

function formatDurationFlag(ms) {
  const secs = Math.max(5, Math.ceil(ms / 1000));
  return `${secs}s`;
}

function killProcessTree(proc) {
  if (!proc || proc.killed || proc.exitCode !== null) return;
  try { proc.kill("SIGTERM"); } catch {}
  if (process.platform === "win32" && proc.pid) {
    setTimeout(() => {
      if (proc.exitCode === null) {
        try {
          execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore", timeout: 5000 });
        } catch {}
      }
    }, 1500).unref();
  }
}

function isRetryableError(msg = "") {
  if (/not available|invalid model|path containment|aborted|cancelled|pre-tool hook|permission denied|invalid --json-schema|usage limit|hit your limit|credit balance|not logged in|\/login|invalid api key|authentication|unknown option/i.test(msg)) {
    return false;
  }
  return /503|529|429|API 5\d\d|internal server error|overloaded|rate.?limit|MODEL_CAPACITY_EXHAUSTED|UNAVAILABLE|ECONNRESET|ETIMEDOUT|timed out|empty result|no result event|exited/i.test(msg);
}

const emptyUsage = () => ({
  calls: 0,
  failedCalls: 0,
  input_tokens: 0,
  output_tokens: 0,
  thinking_tokens: 0,
  cache_read_tokens: 0,
  total_tokens: 0,
  cost_usd: 0,
  duration_seconds: 0,
  byStage: {},
  lastConversationId: null,
});

let stats = emptyUsage();

export function resetUsage() {
  stats = emptyUsage();
}

export function usageSoFar() {
  return structuredClone(stats);
}

function recordUsage(stage, result, failed = false) {
  stats.calls += 1;
  if (failed) stats.failedCalls += 1;
  const u = result?.usage || {};
  const dur = Number(result?.duration_seconds) || 0;
  const cost = Number(result?.cost_usd) || 0;
  stats.input_tokens += u.input_tokens || 0;
  stats.output_tokens += u.output_tokens || 0;
  stats.thinking_tokens += u.thinking_tokens || 0;
  stats.cache_read_tokens += u.cache_read_tokens || 0;
  stats.total_tokens += u.total_tokens || 0;
  stats.cost_usd = +(stats.cost_usd + cost).toFixed(6);
  stats.duration_seconds = +(stats.duration_seconds + dur).toFixed(3);
  if (result?.conversation_id) stats.lastConversationId = result.conversation_id;

  const key = stage || "general";
  if (!stats.byStage[key]) {
    stats.byStage[key] = {
      calls: 0, failedCalls: 0, input_tokens: 0, output_tokens: 0,
      thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0, cost_usd: 0, duration_seconds: 0,
    };
  }
  const s = stats.byStage[key];
  s.calls += 1;
  if (failed) s.failedCalls += 1;
  s.input_tokens += u.input_tokens || 0;
  s.output_tokens += u.output_tokens || 0;
  s.thinking_tokens += u.thinking_tokens || 0;
  s.cache_read_tokens += u.cache_read_tokens || 0;
  s.total_tokens += u.total_tokens || 0;
  s.cost_usd = +(s.cost_usd + cost).toFixed(6);
  s.duration_seconds = +(s.duration_seconds + dur).toFixed(3);

  if (process.env.AGENT_DEBUG) {
    console.log(`   [llm:${key}] ${u.total_tokens || 0} tok (in ${u.input_tokens || 0}, out ${u.output_tokens || 0}, cache ${u.cache_read_tokens || 0}) $${cost.toFixed(4)} in ${dur.toFixed(1)}s`);
  }
}

function logRunDiagnostic(entry) {
  try {
    mkdirSync(LOGS_DIR, { recursive: true });
    const logPath = assertSafeWritePath(join(LOGS_DIR, "agy-runtime.log"), { requireSubdir: "logs" });
    appendFileSync(logPath, `${new Date().toISOString()} ${entry}\n`);
  } catch {}
}

function runOnceAgy({
  prompt,
  system,
  model,
  effort,
  schema,
  profile,
  cwd,
  episode,
  allowScriptEdit = false,
  addDirs = [],
  conversationId,
  disableSlashCommands = true,
  timeoutMs = 300_000,
  signal,
}) {
  return new Promise((resolvePromise, rejectPromise) => {
    if (signal?.aborted) {
      return rejectPromise(new Error("Antigravity call aborted before start."));
    }

    let bin;
    let cappedEffort;
    try {
      bin = findAgyBinary();
      model = capAgyModel(model);
      validateAgyModel(model);
      cappedEffort = capEffort(effort);
    } catch (e) {
      return rejectPromise(e);
    }

    const safeCwd = cwd ? resolveInsideRoot(cwd, { allowRootItself: true }) : ROOT;
    const args = [];
    const isMockJs = /\.(?:m?js)$/i.test(bin);
    const spawnCmd = isMockJs ? process.execPath : bin;
    if (isMockJs) args.push(bin);

    args.push("--input-format", "stream-json", "--output-format", "stream-json");
    args.push("--model", model);
    args.push("--effort", cappedEffort);
    if (disableSlashCommands) args.push("--disable-slash-commands");
    if (profile === "videoBuild" || profile === "frameCheck") {
      args.push("--mode", "accept-edits");
    }
    args.push("--settings", buildAgySettingsJson(profile));
    args.push("--print-timeout", formatDurationFlag(timeoutMs));
    if (conversationId) args.push("--conversation", conversationId);

    for (const d of addDirs) {
      const safeDir = resolveInsideRoot(d, { allowRootItself: true });
      args.push("--add-dir", safeDir);
    }

    let schemaFile = null;
    if (schema) {
      mkdirSync(TEMP_DIR, { recursive: true });
      schemaFile = assertSafeWritePath(join(TEMP_DIR, `schema-${randomUUID()}.json`), { requireSubdir: "temp" });
      writeFileSync(schemaFile, JSON.stringify(schema));
      args.push("--json-schema", schemaFile);
    }

    const cleanupSchema = () => {
      if (schemaFile && existsSync(schemaFile)) {
        try {
          unlinkSync(assertSafeDeletePath(schemaFile, { requireSubdir: "temp" }));
        } catch {}
      }
    };

    const childEnv = {
      ...process.env,
      BITSLOGIC_AGENT_PROFILE: profile,
      BITSLOGIC_EPISODE: episode || "",
      BITSLOGIC_ALLOW_SCRIPT_EDIT: allowScriptEdit ? "1" : "0",
      npm_config_cache: join(CACHE_DIR, "npm"),
      PLAYWRIGHT_BROWSERS_PATH: join(CACHE_DIR, "playwright"),
      TEMP: TEMP_DIR,
      TMP: TEMP_DIR,
      TMPDIR: TEMP_DIR,
    };

    const fullContent = system
      ? `<system_instructions>\n${system}\n</system_instructions>\n\n${prompt}`
      : prompt;

    const child = spawn(spawnCmd, args, {
      cwd: safeCwd,
      env: childEnv,
      shell: false,
      windowsHide: true,
    });

    let stdoutBuf = "";
    let stderr = "";
    let settled = false;
    let initEvent = null;
    const stepUpdates = [];
    let finalResult = null;
    const parseErrors = [];

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
      cleanupSchema();
      if (err) rejectPromise(err);
      else resolvePromise(val);
    };

    const onAbort = () => {
      killProcessTree(child);
      finish(new Error("Antigravity call cancelled via AbortSignal."));
    };
    if (signal) signal.addEventListener("abort", onAbort, { once: true });

    const timer = setTimeout(() => {
      killProcessTree(child);
      finish(new Error(`Antigravity call timed out after ${Math.round(timeoutMs / 1000)}s.`));
    }, timeoutMs + 5000);

    const handleLine = (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let evt;
      try {
        evt = JSON.parse(trimmed);
      } catch (e) {
        parseErrors.push(`${e.message}: ${trimmed.slice(0, 120)}`);
        return;
      }
      if (evt.event === "init") initEvent = evt;
      else if (evt.event === "step_update") stepUpdates.push(evt.step_update);
      else if (evt.event === "result" && evt.result) finalResult = evt.result;
      else if (evt.status && !evt.event) finalResult = evt;
    };

    child.stdout.on("data", (chunk) => {
      stdoutBuf += chunk.toString("utf8");
      let idx;
      while ((idx = stdoutBuf.indexOf("\n")) !== -1) {
        const line = stdoutBuf.slice(0, idx);
        stdoutBuf = stdoutBuf.slice(idx + 1);
        handleLine(line);
      }
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.on("error", (err) => {
      finish(new Error(`Failed to spawn Antigravity CLI (${spawnCmd}): ${err.message}`));
    });

    child.on("close", (code) => {
      if (stdoutBuf.trim()) handleLine(stdoutBuf);
      if (settled) return;

      if (!finalResult) {
        const detail = parseErrors.length
          ? `Malformed NDJSON (${parseErrors[0]})`
          : `No result event emitted`;
        return finish(new Error(`agy exited ${code}: ${detail}. ${(stderr || stdoutBuf).slice(0, 500)}`));
      }

      if (code !== 0 || finalResult.status !== "SUCCESS") {
        const errMsg = finalResult.error || stderr.trim() || finalResult.response || `status=${finalResult.status}`;
        return finish(Object.assign(new Error(`agy failed (exit ${code}, status ${finalResult.status}): ${errMsg.slice(0, 600)}`), {
          llmResult: finalResult,
        }));
      }

      finish(null, { result: finalResult, init: initEvent, stepUpdates });
    });

    child.stdin.on("error", () => {});
    child.stdin.end(JSON.stringify({ event: "user", message: { content: fullContent } }) + "\n");
  });
}

async function runWithRetry(opts) {
  const runtime = activeRuntime();
  const runOnce = runOnceAgy;
  const retries = opts.retries ?? 2;
  let effortLabel;
  try { effortLabel = capEffort(opts.effort); } catch { effortLabel = String(opts.effort); }
  const modelLabel = capAgyModel(opts.model);
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const data = await runOnce(opts);
      recordUsage(opts.stage, data.result, false);
      logRunDiagnostic(`OK runtime=${runtime} stage=${opts.stage || "general"} model=${modelLabel} effort=${effortLabel} conv=${data.result.conversation_id || "-"} tokens=${data.result.usage?.total_tokens || 0} cost=$${(Number(data.result.cost_usd) || 0).toFixed(4)} dur=${data.result.duration_seconds || 0}s`);
      return data;
    } catch (err) {
      lastErr = err;
      recordUsage(opts.stage, err.llmResult || { duration_seconds: 0 }, true);
      logRunDiagnostic(`FAIL runtime=${runtime} stage=${opts.stage || "general"} attempt=${attempt + 1}/${retries + 1} err=${err.message.slice(0, 220)}`);
      if (attempt >= retries || !isRetryableError(err.message)) break;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  throw lastErr;
}

/**
 * Text / structured-JSON call.
 * Defaults to strict `textOnly` profile unless `profile: "factcheck"` is explicitly chosen.
 */
export async function ask(prompt, {
  schema,
  system = "You are a sharp short-form video strategist. Be concrete.",
  model,
  effort,
  profile = "textOnly",
  stage = "text",
  cwd = ROOT,
  conversationId,
  timeoutMs = 300_000,
  retries = 2,
  signal,
  returnMeta = false,
} = {}) {
  const runtime = activeRuntime();
  const modelsCfg = stageModels();
  const chosenModel = model || modelsCfg[stage] || modelsCfg.text || DEFAULT_MODELS.text;
  const chosenEffort = effort || pickEffort(modelsCfg, stage, "text", chosenModel);
  const effectiveSystem = profile === "textOnly"
    ? `${system} Do not invoke any shell, file, or browser tools; answer directly in the requested format.`
    : system;

  const { result } = await runWithRetry({
    prompt,
    system: effectiveSystem,
    model: chosenModel,
    effort: chosenEffort,
    schema,
    profile,
    stage,
    cwd,
    conversationId,
    disableSlashCommands: true,
    timeoutMs,
    retries,
    signal,
  });

  let value;
  if (schema) {
    if (result.structured_output !== undefined && result.structured_output !== null) {
      value = result.structured_output;
    } else {
      try {
        value = JSON.parse(String(result.response || "").trim());
      } catch (e) {
        throw new Error(`${runtimeLabel(runtime)} returned invalid JSON for schema stage "${stage}": ${e.message}`);
      }
    }
  } else {
    value = String(result.response ?? "").trim();
  }

  if (returnMeta) {
    return { data: value, conversationId: result.conversation_id, usage: result.usage, durationSeconds: result.duration_seconds };
  }
  return value;
}

/**
 * Controlled agentic call for video building or frame checking inside tech-shorts/.
 */
export async function work(prompt, {
  cwd,
  model,
  effort,
  profile = "videoBuild",
  stage = "video",
  episode = "",
  allowScriptEdit = false,
  addDirs = [],
  conversationId,
  timeoutMs = 2_400_000,
  retries = 1,
  signal,
} = {}) {
  const modelsCfg = stageModels();
  const chosenModel = model || modelsCfg[stage] || modelsCfg.video || DEFAULT_MODELS.video;
  const chosenEffort = effort || pickEffort(modelsCfg, stage, "video", chosenModel);

  const { result } = await runWithRetry({
    prompt,
    system: "Operate strictly within the project workspace constraints and verify outputs cleanly.",
    model: chosenModel,
    effort: chosenEffort,
    profile,
    stage,
    cwd: cwd || ROOT,
    episode,
    allowScriptEdit,
    addDirs,
    conversationId,
    disableSlashCommands: false,
    timeoutMs,
    retries,
    signal,
  });

  return String(result.response ?? "").trim();
}
