import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { ROOT, TECH_SHORTS_DIR } from "../lib/paths.mjs";

const GUARD = join(ROOT, ".agents", "guards", "pretool-guard.mjs");

function runGuard({ profile, episode = "e01", allowScriptEdit = "0", toolName, args, cwd = TECH_SHORTS_DIR }) {
  const payload = JSON.stringify({
    conversationId: "test-conv",
    workspacePaths: [ROOT],
    hookEventName: "PreToolUse",
    cwd,
    toolCall: { id: "tc1", name: toolName, args },
  });
  const res = spawnSync(process.execPath, [GUARD], {
    input: payload,
    encoding: "utf8",
    windowsHide: true,
    env: {
      ...process.env,
      BITSLOGIC_AGENT_PROFILE: profile,
      BITSLOGIC_EPISODE: episode,
      BITSLOGIC_ALLOW_SCRIPT_EDIT: allowScriptEdit,
    },
  });
  assert.equal(res.status, 0, res.stderr);
  return JSON.parse(res.stdout || "{}");
}

test("security-hooks: unset profile passes through for interactive GUI dev", () => {
  const out = runGuard({ profile: "", toolName: "write_to_file", args: { TargetFile: "lib/llm.mjs" } });
  assert.deepEqual(out, {});
});

test("security-hooks: textOnly denies all mutating, shell, and MCP tools", () => {
  for (const t of ["run_command", "write_to_file", "replace_file_content", "edit_file", "call_mcp_tool"]) {
    const out = runGuard({ profile: "textOnly", toolName: t, args: {} });
    assert.equal(out.decision, "deny", `Expected deny for ${t}`);
  }
});

test("security-hooks: factcheck allows search_web and blocks writes and shell", () => {
  assert.equal(runGuard({ profile: "factcheck", toolName: "search_web", args: { query: "test" } }).decision, "allow");
  assert.equal(runGuard({ profile: "factcheck", toolName: "run_command", args: { CommandLine: "echo hi" } }).decision, "deny");
  assert.equal(runGuard({ profile: "factcheck", toolName: "write_to_file", args: { TargetFile: "x.txt" } }).decision, "deny");
});

test("security-hooks: videoBuild restricts writes to tech-shorts/src & make-audio.mjs and allowlists commands", () => {
  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "write_to_file",
    args: { TargetFile: join(TECH_SHORTS_DIR, "src", "ep", "e02.tsx") },
  }).decision, "allow");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "write_to_file",
    args: { TargetFile: join(ROOT, ".env") },
  }).decision, "deny");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "write_to_file",
    args: { TargetFile: join(TECH_SHORTS_DIR, "scripts", "make-voice.mjs") },
  }).decision, "deny");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "run_command",
    args: { CommandLine: "node scripts/make-voice.mjs e02" },
  }).decision, "allow");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "run_command",
    args: { CommandLine: "npx tsc --noEmit" },
  }).decision, "allow");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "run_command",
    args: { CommandLine: "node scripts\\make-voice.mjs e02" },
  }).decision, "allow");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "run_command",
    args: { CommandLine: "node ../evil.mjs" },
  }).decision, "deny");

  assert.equal(runGuard({
    profile: "videoBuild",
    toolName: "run_command",
    args: { CommandLine: "node scripts/make-voice.mjs e02 && del C:\\Users\\example\\secret.txt" },
  }).decision, "deny");
});

test("security-hooks: frameCheck restricts edits to current episode only", () => {
  assert.equal(runGuard({
    profile: "frameCheck",
    episode: "e02",
    toolName: "replace_file_content",
    args: { TargetFile: join(TECH_SHORTS_DIR, "src", "ep", "e02.tsx") },
  }).decision, "allow");

  assert.equal(runGuard({
    profile: "frameCheck",
    episode: "e02",
    toolName: "replace_file_content",
    args: { TargetFile: join(TECH_SHORTS_DIR, "src", "ep", "e01.tsx") },
  }).decision, "deny");

  assert.equal(runGuard({
    profile: "frameCheck",
    episode: "e02",
    toolName: "replace_file_content",
    args: { TargetFile: join(TECH_SHORTS_DIR, "src", "scripts.json") },
  }).decision, "deny");

  assert.equal(runGuard({
    profile: "frameCheck",
    episode: "e02",
    allowScriptEdit: "1",
    toolName: "replace_file_content",
    args: { TargetFile: join(TECH_SHORTS_DIR, "src", "scripts.json") },
  }).decision, "allow");
});
