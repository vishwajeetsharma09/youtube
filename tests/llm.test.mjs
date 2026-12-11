import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ask, work, usageSoFar, resetUsage, validateModel, findAgyBinary, clearLlmCaches, activeRuntime, capEffort, capAgyModel,
} from "../lib/llm.mjs";
import { ROOT, TEMP_DIR } from "../lib/paths.mjs";

function withMockEnv(vars, fn) {
  const prev = {};
  for (const [k, v] of Object.entries(vars)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  clearLlmCaches();
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(prev)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      clearLlmCaches();
    });
}

test("llm: discovers mock agy binary and rejects models agy does not list", () => {
  return withMockEnv({ BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs" }, () => {
    const bin = findAgyBinary();
    assert.equal(bin, join(ROOT, "tests", "fixtures", "mock-agy.mjs"));
    assert.equal(activeRuntime(), "agy");
    assert.equal(validateModel("gemini-4-hydrogen-medium"), "gemini-4-hydrogen-medium");
    assert.throws(() => validateModel("unknown-model"), /not available/);
  });
});

test("llm: effort is capped at high (xhigh/max lowered, unset becomes high)", () => {
  assert.equal(capEffort(undefined), "high");
  assert.equal(capEffort("low"), "low");
  assert.equal(capEffort("medium"), "medium");
  assert.equal(capEffort("high"), "high");
  assert.equal(capEffort("xhigh"), "high");
  assert.equal(capEffort("MAX"), "high");
  assert.throws(() => capEffort("ultra"), /Invalid reasoning effort/);
  assert.equal(capAgyModel("gemini-4-hydrogen-xhigh"), "gemini-4-hydrogen-high");
  assert.equal(capAgyModel("gemini-4-hydrogen-medium"), "gemini-4-hydrogen-medium");
});

test("llm: config.json uses agy Gemini models only, never above high", () => {
  const raw = JSON.parse(readFileSync(join(ROOT, "config.json"), "utf8"));
  assert.equal(raw.runtime, undefined, "config.json must not offer a runtime switch");
  for (const [stage, m] of Object.entries(raw.models || {})) {
    if (typeof m === "string") assert.match(m, /^gemini-4-hydrogen-(low|medium|high)$/, `config models.${stage}`);
  }
  for (const v of Object.values(raw.models?.effort || {})) assert.match(String(v), /^(low|medium|high)$/);
  assert.doesNotMatch(JSON.stringify(raw), /claude|anthropic|opus|sonnet|haiku/i);
});

test("llm: plain text ask, JSON schema validation, temp schema cleanup, and usage tracking", async () => {
  await withMockEnv({ BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs", BITSLOGIC_MOCK_AGY_SCENARIO: "auto" }, async () => {
    resetUsage();
    const text = await ask("Say hello", { stage: "testText", model: "gemini-4-hydrogen-low" });
    assert.match(text, /MOCK_RESPONSE/);

    const beforeSchemas = new Set(readdirSync(TEMP_DIR).filter((f) => f.startsWith("schema-")));
    const meta = await ask("Return hook", {
      stage: "hooks",
      model: "gemini-4-hydrogen-medium",
      returnMeta: true,
      schema: {
        type: "object",
        required: ["hooks"],
        properties: { hooks: { type: "array" } },
      },
    });
    const leftover = readdirSync(TEMP_DIR).filter((f) => f.startsWith("schema-") && !beforeSchemas.has(f));
    assert.equal(leftover.length, 0, "Temp schema files created by this call must be cleaned up");
    assert.ok(Array.isArray(meta.data.hooks));
    assert.ok(meta.conversationId);

    // Reuse conversationId
    const second = await ask("Follow up", { stage: "script", conversationId: meta.conversationId, returnMeta: true });
    assert.equal(second.conversationId, meta.conversationId);
    assert.equal(second.usage.cache_read_tokens, 900);

    const u = usageSoFar();
    assert.equal(u.calls, 3);
    assert.equal(u.failedCalls, 0);
    assert.equal(u.total_tokens, 3840);
    assert.ok(u.duration_seconds > 0);
    assert.equal(u.byStage.hooks.calls, 1);
  });
});

test("llm: retries recoverable capacity errors and stops immediately on auth error", async () => {
  const marker = join(TEMP_DIR, `retry-marker-${Date.now()}.txt`);
  await withMockEnv({
    BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs",
    BITSLOGIC_MOCK_AGY_SCENARIO: "retry_once_then_ok",
    BITSLOGIC_MOCK_RETRY_FILE: marker,
  }, async () => {
    resetUsage();
    try {
      const out = await ask("Test retry", { retries: 2 });
      assert.equal(out, "RETRY_SUCCEEDED");
      const u = usageSoFar();
      assert.equal(u.calls, 2);
      assert.equal(u.failedCalls, 1);
    } finally {
      if (existsSync(marker)) rmSync(marker);
    }
  });

  await withMockEnv({
    BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs",
    BITSLOGIC_MOCK_AGY_SCENARIO: "auth_error",
  }, async () => {
    resetUsage();
    await assert.rejects(() => ask("Auth fail", { retries: 2 }), /UNAUTHENTICATED/);
    assert.equal(usageSoFar().calls, 1, "Auth errors must not be retried");
  });
});

test("llm: handles malformed NDJSON, ERROR status, timeout, and AbortSignal cancellation", async () => {
  await withMockEnv({
    BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs",
    BITSLOGIC_MOCK_AGY_SCENARIO: "malformed_ndjson",
  }, async () => {
    await assert.rejects(() => ask("Bad JSON", { retries: 0 }), /Malformed NDJSON/);
  });

  await withMockEnv({
    BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs",
    BITSLOGIC_MOCK_AGY_SCENARIO: "error_status",
  }, async () => {
    await assert.rejects(() => ask("Error status", { retries: 0 }), /Simulated Antigravity failure/);
  });

  await withMockEnv({
    BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs",
    BITSLOGIC_MOCK_AGY_SCENARIO: "hang",
  }, async () => {
    await assert.rejects(() => ask("Timeout test", { timeoutMs: 300, retries: 0 }), /timed out/);
    const ac = new AbortController();
    setTimeout(() => ac.abort(), 150);
    await assert.rejects(() => ask("Abort test", { signal: ac.signal, retries: 0 }), /cancelled/i);
  });
});

test("llm: work() rejects cwd outside project root", async () => {
  await withMockEnv({ BITSLOGIC_AGY_BIN: "tests/fixtures/mock-agy.mjs" }, async () => {
    await assert.rejects(() => work("Bad cwd", { cwd: "C:\\Windows" }), /Path containment/);
  });
});
