#!/usr/bin/env node
// Bitsnlogic content agent — CLI orchestrator (LLM runtime: Antigravity CLI, see lib/llm.mjs).
// Usage:
//   node agent.mjs run              daily pipeline: research -> ... -> asks approval -> local pack / publish
//   node agent.mjs tick             check approvals -> publish/local-pack, replies, analytics
//   node agent.mjs step <name>      run one agent on today's run
//   node agent.mjs plan             research -> style only (no video render)
//   node agent.mjs approve <eNN>    approve an episode locally
//   node agent.mjs replies | analytics | train | seed | status | login | schedule
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as A from "./agents.mjs";
import {
  runState, cfg, ROOT, DATA, readJSON, writeJSON, hookBank, contentMap, lessons, posted, allRuns, currentRunId, newRunId,
} from "./lib/store.mjs";
import { resolveInsideRoot } from "./lib/paths.mjs";
import { work, usageSoFar, resetUsage, findRuntimeBinary, activeRuntime, runtimeLabel } from "./lib/llm.mjs";
import * as yt from "./lib/youtube.mjs";
import * as approvalGate from "./lib/approval.mjs";

const PIPE = ["research", "hooks", "strategy", "script", "factcheck", "style", "video", "framecheck", "cover", "approval", "publish"];
const PLAN = PIPE.slice(0, 6);

function saveUsage(s) {
  const u = usageSoFar();
  if (u.calls > 0 || !s.usage?.calls) s.usage = u;
  s.save();
}

export async function pipeline(steps, id = currentRunId()) {
  resetUsage();
  const s = runState(id);
  if (!contentMap.get().length) A.seed();
  console.log(`Run ${s.date}${s.done.length ? " (resuming after " + s.done.at(-1) + ")" : ""}`);
  for (const step of steps) {
    if (s.done.includes(step)) continue;
    console.log(`> ${step}`);
    s.current = step;
    s.failed = null;
    s.save();
    try {
      await A[step](s);
      s.current = null;
      saveUsage(s);
    } catch (e) {
      s.current = null;
      s.failed = step;
      if (e.uploadLimitExceeded) s.uploadLimitQueued = true;
      saveUsage(s);
      s.note(`${step} FAILED: ${e.message}`);
      await approvalGate.notify(`Content agent stopped at "${step}": ${e.message.slice(0, 300)}`).catch(() => {});
      process.exitCode = 1;
      return s;
    }
    if (step === "approval" && !s.approved) {
      saveUsage(s);
      if (s.editRequest) await applyEdit(s);
      return s;
    }
    s.mark(step);
  }
  const u = usageSoFar();
  console.log(
    `Done. ${runtimeLabel()} usage this run: ${u.calls} calls (${u.failedCalls} failed), ` +
    `${u.total_tokens.toLocaleString()} tokens (in ${u.input_tokens.toLocaleString()}, out ${u.output_tokens.toLocaleString()}, ` +
    `think ${u.thinking_tokens.toLocaleString()}, cache ${u.cache_read_tokens.toLocaleString()})` +
    `${u.cost_usd ? `, ~$${u.cost_usd.toFixed(2)} at API list price` : ""} in ${u.duration_seconds.toFixed(1)}s.`
  );
  return s;
}

export async function applyEdit(s) {
  const note = s.editRequest;
  s.editRequest = null;
  s.asked = false;
  s.save();
  const techDir = resolveInsideRoot(cfg().video.project, { allowRootItself: false });
  await work(
    `The creator asked for this change to episode ${s.episode}: "${note}".
Apply it in src/ep/${s.episode}.tsx (and in src/scripts.json only if they asked to change words; then also rerun node scripts/make-voice.mjs ${s.episode} and node scripts/make-audio.mjs ${s.episode}). Run npx tsc --noEmit, then node scripts/sheet.mjs ${s.episode} 36 and check out/review/${s.episode}.jpg.`,
    {
      cwd: techDir,
      profile: "frameCheck",
      stage: "framecheck",
      episode: s.episode,
      allowScriptEdit: true,
    }
  );
  execFileSync("node", ["scripts/render.mjs", s.episode], { cwd: techDir, stdio: "inherit" });
  s.note("edit applied and re-rendered, asking again");
  await A.approval(s);
}

export function resolveRunIdForCmd(doneStep, forceNew = false) {
  if (forceNew) return newRunId();
  const cur = currentRunId();
  const st = runState(cur);
  if (st.done.length && !st.done.includes(doneStep)) return cur;
  if (doneStep === "publish") {
    for (const f of allRuns().slice(-6)) {
      const id = f.replace(".json", "");
      const s = runState(id);
      if (
        s.uploadLimitQueued &&
        Date.now() - new Date(s.date.slice(0, 10)) < 3 * 864e5 &&
        s.done.includes("cover") &&
        !s.done.includes("publish")
      ) {
        return id;
      }
    }
  }
  return st.done.includes(doneStep) ? newRunId() : cur;
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  switch (cmd) {
    case "run": {
      // One click = publish.videosPerRun videos back to back, each taking the next free posting slot.
      // A failed video is resumed once or twice (resolveRunIdForCmd reopens the unfinished run).
      // data/batch.json remembers an unfinished batch (for 24h), so pressing Run again after a stop,
      // crash or usage limit finishes the same batch instead of starting a new set of videos.
      const target = Math.max(1, Math.floor(Number(cfg().publish.videosPerRun) || 1));
      const batchPath = join(DATA, "batch.json");
      const prev = readJSON(batchPath, null);
      const resumable = prev && !prev.finishedAt && Array.isArray(prev.made) && prev.made.length < target
        && Date.now() - new Date(prev.updatedAt || prev.startedAt).getTime() < 48 * 3600e3;
      const batch = resumable && arg !== "--new"
        ? { ...prev, target }
        : { startedAt: new Date().toISOString(), target, made: [] };
      const saveBatch = () => writeJSON(batchPath, { ...batch, updatedAt: new Date().toISOString() });
      if (batch.made.length) console.log(`Continuing batch from ${batch.startedAt}: ${batch.made.length}/${target} already done (${batch.made.join(", ")})`);
      saveBatch();
      let made = batch.made.length;
      let attempts = 0;
      const maxAttempts = target - made + 2;
      let forceNew = arg === "--new";
      while (made < target && attempts < maxAttempts) {
        attempts++;
        cfg({ reload: true }); // config.json edits (models, effort, post times) apply from the next video on
        const id = resolveRunIdForCmd("publish", forceNew);
        forceNew = false;
        if (target > 1) console.log(`\n=== Video ${made + 1}/${target} (run ${id}) ===`);
        const s = await pipeline(PIPE, id);
        if (s.done.includes("publish")) {
          made++;
          if (!batch.made.includes(id)) batch.made.push(id);
          saveBatch();
          continue;
        }
        if (s.uploadLimitQueued) break; // stop batch cleanly when YouTube hits 24h uploadLimitExceeded
        if (!s.failed) break; // waiting for approval: later videos would only queue behind it
      }
      if (made >= target) {
        batch.finishedAt = new Date().toISOString();
        saveBatch();
      }
      if (target > 1) console.log(`\nBatch finished: ${made}/${target} videos published or scheduled.`);
      process.exitCode = made === target ? 0 : 1;
      break;
    }
    case "plan": {
      const s = await pipeline(PLAN, resolveRunIdForCmd("style", arg === "--new"));
      if (s.script) console.log("\n" + s.script.title + "\n" + s.script.lines.map((l, i) => `${i}: ${l}`).join("\n"));
      break;
    }
    case "tick": {
      for (const f of allRuns().slice(-6)) {
        const id = f.replace(".json", "");
        const s = runState(id);
        if (Date.now() - new Date(s.date.slice(0, 10)) < 3 * 864e5 && s.done.includes("cover") && !s.done.includes("publish")) {
          await pipeline(PIPE, id);
        }
      }
      await A.replies().catch((e) => console.log("  reply failed: " + e.message));
      await A.analytics({ force: arg === "--force", syncLive: true }).catch((e) => console.log("  analytics failed: " + e.message));
      break;
    }
    case "step": {
      if (!arg || typeof A[arg] !== "function") {
        throw new Error(`Unknown step "${arg}". Expected one of: ${PIPE.join(", ")}`);
      }
      resetUsage();
      const s = runState(currentRunId());
      s.current = arg;
      s.failed = null;
      s.save();
      try {
        await A[arg](s);
        s.current = null;
        saveUsage(s);
        s.mark(arg);
      } catch (e) {
        s.current = null;
        s.failed = arg;
        saveUsage(s);
        s.note(`${arg} FAILED: ${e.message}`);
        process.exitCode = 1;
      }
      break;
    }
    case "dashboard":
      (await import("./lib/dashboard.mjs")).serve(Number(arg) || 4777);
      break;
    case "approve":
      approvalGate.approveLocal(arg);
      console.log(`Approved ${arg}. ${yt.isPublishingAllowed() ? "The next tick will publish it." : "Local testing kill switch active: next tick will write only a local upload pack."}`);
      break;
    case "replies":
      await A.replies();
      break;
    case "analytics": {
      const rest = process.argv.slice(3);
      const di = rest.indexOf("--date");
      const dateArg = di !== -1 ? rest[di + 1] : null;
      const force = rest.includes("--force");
      if (dateArg) {
        // The selected run first, then every other upload whose 3 days are over, so no video is
        // left unjudged just because its date was never selected in the dashboard.
        const first = await A.analytics({ date: dateArg, force, syncLive: true, trainOnFlop: false });
        const rest2 = await A.analytics({ syncLive: true, trainOnFlop: false }).catch((e) => (console.log("  analytics catch-up failed: " + e.message), null));
        const flops = [...(first?.newFlops || []), ...(rest2?.newFlops || [])];
        const latest = posted.get().filter((p) => flops.includes(p.episode)).sort((x, y) => new Date(x.postAt) - new Date(y.postAt)).at(-1);
        if (latest) {
          console.log(`  analytics: flop detected (${latest.episode}), running wide channel training audit...`);
          await A.train({ flopPost: latest }).catch((e) => console.log(`  train after flop skipped: ${e.message}`));
        }
      } else {
        await A.analytics({ force, syncLive: true });
      }
      break;
    }
    case "train":
      await A.train();
      break;
    case "seed":
      A.seed();
      break;
    case "login":
      await yt.login();
      break;
    case "status": {
      const m = contentMap.get();
      let runtimeBin = "NOT FOUND";
      try { runtimeBin = findRuntimeBinary(); } catch {}
      const techDir = resolveInsideRoot(cfg().video.project, { allowRootItself: false });
      const techReady = existsSync(join(techDir, "scripts", "render.mjs"));
      console.log(`Runtime: ${runtimeLabel()} [${activeRuntime()}] (${runtimeBin}) | Video engine: ${techReady ? "ready" : "incomplete"} (${cfg().video.project})`);
      console.log(`Safety Locks: publish=${yt.isPublishingAllowed() ? "UNLOCKED" : "LOCKED (local-only)"} | requireApproval=${cfg().publish.requireApproval} | autoReply=${yt.isAutoReplyAllowed() ? "UNLOCKED" : "LOCKED (draft-only)"}`);
      console.log(`Approval: outputs/videos/<ep>-APPROVE.txt + dashboard | Hook bank: ${hookBank.get().length} | Content map: ${m.length} (${m.filter((x) => x.status === "proven").length} proven, ${m.filter((x) => x.status === "made").length} made) | Lessons: ${lessons.get().length} | Posted: ${posted.get().length}`);
      console.log(`Keys: YouTube API ${yt.hasKey() ? "yes" : "NO"} | YouTube login ${yt.hasOAuth() ? "yes" : "NO"}`);
      const last = allRuns().at(-1);
      if (last) {
        const s = runState(last.replace(".json", ""));
        console.log(`Last run ${s.date}: done ${s.done.join(" > ") || "-"}\n` + s.log.slice(-8).join("\n"));
      }
      break;
    }
    case "schedule": {
      if (!yt.isPublishingAllowed() || String(process.env.BITSLOGIC_ALLOW_SCHEDULE || "").toLowerCase() !== "true") {
        throw new Error(
          "Scheduled background jobs are blocked in local testing mode. " +
          "To explicitly enable Windows Task Scheduler later, unlock publishing and set BITSLOGIC_ALLOW_SCHEDULE=true."
        );
      }
      const node = process.execPath;
      const here = resolveInsideRoot("agent.mjs");
      const logFile = resolveInsideRoot("logs/scheduled.log", { requireSubdir: "logs" });
      const mk = (name, sched, sub) => execFileSync(
        "schtasks",
        ["/Create", "/F", "/TN", name, "/TR", `cmd /c cd /d "${ROOT}" && "${node}" "${here}" ${sub} >> "${logFile}" 2>&1`, ...sched],
        { stdio: "inherit" }
      );
      mk("Bitsnlogic Agent Daily", ["/SC", "DAILY", "/ST", "06:00"], "run");
      mk("Bitsnlogic Agent Tick", ["/SC", "MINUTE", "/MO", "30"], "tick");
      console.log("Scheduled: daily run at 06:00, tick every 30 min. Log: logs/scheduled.log");
      break;
    }
    default:
      console.log("Commands: run | plan | tick | dashboard | step <name> | approve <eNN> | replies | analytics | train | seed | status | login | schedule");
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((e) => {
    console.error(e.message || e);
    process.exitCode = 1;
  });
}
