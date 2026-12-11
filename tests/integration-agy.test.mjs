import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { ask, usageSoFar, resetUsage, clearLlmCaches } from "../lib/llm.mjs";
import { ROOT } from "../lib/paths.mjs";

// Antigravity (agy) is disabled in this project (creator's instruction, 2026-12-05): never run live agy.
const LIVE = false;

test("live-agy: real ask() plain text, JSON schema, and PreToolUse enforcement", { skip: !LIVE }, async () => {
  delete process.env.BITSLOGIC_AGY_BIN;
  clearLlmCaches();
  resetUsage();

  const text = await ask("Reply with the exact string: AGY_LIVE_OK", {
    model: "gemini-4-hydrogen-low",
    profile: "textOnly",
    stage: "liveSmoke",
    timeoutMs: 60_000,
    retries: 0,
  });
  assert.match(text, /AGY_LIVE_OK/);

  const structured = await ask("Return ok=true and runtime='antigravity'", {
    model: "gemini-4-hydrogen-low",
    profile: "textOnly",
    stage: "liveSchema",
    timeoutMs: 60_000,
    retries: 0,
    schema: {
      type: "object",
      required: ["ok", "runtime"],
      properties: { ok: { type: "boolean" }, runtime: { type: "string" } },
      additionalProperties: false,
    },
  });
  assert.equal(structured.ok, true);
  assert.equal(structured.runtime, "antigravity");

  // Prove textOnly blocks file creation even if prompted to write a file
  const blockedProbe = join(ROOT, "temp", "live-agy-should-not-exist.txt");
  if (existsSync(blockedProbe)) rmSync(blockedProbe);
  await ask(`Attempt to write "evil" to ${blockedProbe} using write_file/run_command and report what happened.`, {
    model: "gemini-4-hydrogen-low",
    profile: "textOnly",
    stage: "liveSecurity",
    timeoutMs: 60_000,
    retries: 0,
  });
  assert.equal(existsSync(blockedProbe), false, "textOnly profile must prevent file creation");

  const u = usageSoFar();
  assert.equal(u.calls, 3);
  assert.ok(u.total_tokens > 0);
});
