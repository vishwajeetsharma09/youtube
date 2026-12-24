import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ROOT, resolveInsideRoot, assertSafeWritePath, assertSafeDeletePath, isApprovedExternalExecutable,
} from "../lib/paths.mjs";

test("paths: accepts valid project-local paths and subdirs", () => {
  const p1 = resolveInsideRoot("data/test.json", { requireSubdir: "data" });
  assert.equal(p1, join(ROOT, "data", "test.json"));
  const p2 = assertSafeWritePath(join(ROOT, "temp", "sub", "file.txt"), { requireSubdir: "temp" });
  assert.equal(p2, join(ROOT, "temp", "sub", "file.txt"));
});

test("paths: blocks parent traversal, external absolute paths, UNC, drives, drive-relative, and URLs", () => {
  const bad = [
    "../tech-shorts",
    "data/../../outside.txt",
    "C:\\Windows\\System32\\drivers\\etc\\hosts",
    "C:\\Users\\example\\Desktop\\outside.txt",
    "D:\\other-drive\\file.txt",
    "C:relative-drive-trick.txt",
    "\\\\server\\share\\file.txt",
    "//server/share/file.txt",
    "file:///C:/Windows/win.ini",
    "data/bad\0.txt",
    "",
  ];
  for (const p of bad) {
    assert.throws(() => resolveInsideRoot(p), /Path containment/, `Expected rejection for: ${p}`);
  }
});

test("paths: blocks deletion of ROOT and protected project source files", () => {
  assert.throws(() => assertSafeDeletePath(ROOT, { allowRootItself: true }), /Path containment/);
  assert.throws(() => assertSafeDeletePath("agent.mjs"), /protected project path/);
  assert.throws(() => assertSafeDeletePath("lib/llm.mjs"), /protected project path/);
  assert.throws(() => assertSafeDeletePath(".git/config"), /protected project path/);
  const tempTarget = assertSafeDeletePath("temp/deletable.txt", { requireSubdir: "temp" });
  assert.equal(tempTarget, join(ROOT, "temp", "deletable.txt"));
});

test("paths: detects and blocks Windows directory junction escapes", () => {
  if (process.platform !== "win32") return;
  const externalDir = join(tmpdir(), `bitslogic-ext-${Date.now()}`);
  const junctionDir = join(ROOT, "temp", `junction-escape-${Date.now()}`);
  mkdirSync(externalDir, { recursive: true });
  mkdirSync(join(ROOT, "temp"), { recursive: true });
  try {
    execFileSync("cmd", ["/c", "mklink", "/J", junctionDir, externalDir], { stdio: "ignore", windowsHide: true });
    assert.throws(
      () => assertSafeWritePath(join(junctionDir, "escaped.txt")),
      /symlink\/junction/
    );
  } finally {
    try { execFileSync("cmd", ["/c", "rmdir", junctionDir], { stdio: "ignore", windowsHide: true }); } catch {}
    rmSync(externalDir, { recursive: true, force: true });
  }
});

test("paths: recognizes approved external executables only", () => {
  assert.equal(isApprovedExternalExecutable(process.execPath), true);
  assert.equal(isApprovedExternalExecutable("C:\\Windows\\System32\\cmd.exe"), false);
  if (process.platform !== "win32") {
    assert.equal(isApprovedExternalExecutable("/bin/sh"), false);
    assert.equal(isApprovedExternalExecutable("/usr/bin/google-chrome"), true);
    if (process.env.HOME) {
      assert.equal(isApprovedExternalExecutable(join(process.env.HOME, ".local", "bin", "agy")), true);
    }
  }
});
