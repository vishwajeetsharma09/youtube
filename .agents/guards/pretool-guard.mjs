// PreToolUse hook guard for headless Antigravity CLI (agy) invocations.
// Only enforces restrictions when BITSLOGIC_AGENT_PROFILE is set by lib/llm.mjs.
// Input: { toolCall: { name, args }, cwd }  Output: { decision, reason? }
import { readFileSync } from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { ROOT, TECH_SHORTS_DIR, resolveInsideRoot } from "../../lib/paths.mjs";

function respond(decision, reason) {
  process.stdout.write(JSON.stringify(reason ? { decision, reason } : { decision }));
  process.exit(0);
}

function deny(reason) {
  respond("deny", reason);
}

function allow() {
  respond("allow");
}

function extractPathCandidates(args = {}, toolName = "") {
  const keys = [
    "Path", "path",
    "TargetFile", "target_file", "targetFile",
    "AbsolutePath", "absolute_path", "absolutePath",
    "FilePath", "file_path", "filePath",
    "DirectoryPath", "directory_path", "directoryPath",
    "SearchDirectory", "search_directory",
    "SearchPath", "search_path",
    "cwd", "Cwd",
  ];
  const out = [];
  for (const k of keys) {
    if (typeof args[k] === "string" && args[k].trim()) out.push(args[k].trim());
  }
  return out;
}

function validateAllowedVideoCommand(cmd, profile, episode) {
  if (typeof cmd !== "string" || !cmd.trim()) return "Empty command rejected";
  const trimmed = cmd.trim().replace(/\\/g, "/").replace(/\s+\.\//g, " ");
  if (trimmed.includes("..")) {
    return `Path traversal (..) in command is blocked in ${profile}: ${trimmed.slice(0, 120)}`;
  }
  // Reject shell metacharacters, command chaining, redirection, subshells, and multiline payloads.
  if (/[;&|`$><\r\n]/.test(trimmed)) {
    return `Chained/redirected shell syntax is blocked in ${profile}: ${trimmed.slice(0, 120)}`;
  }

  if (/^npx\s+tsc\s+--noEmit(?:\s+--pretty\s+false)?$/i.test(trimmed)) return null;

  if (profile === "videoBuild") {
    if (/^node\s+scripts\/(?:make-voice|make-audio|sheet|render|check-words)\.mjs(?:\s+[a-zA-Z0-9._-]+){0,3}$/.test(trimmed)) {
      return null;
    }
    if (/^npx\s+remotion\s+(?:still|compositions)\s+[a-zA-Z0-9._/\\:-]+(?:\s+[a-zA-Z0-9._/\\:=-]+){0,8}$/.test(trimmed)) {
      return null;
    }
    return `Command not in videoBuild allowlist: ${trimmed}`;
  }

  if (profile === "frameCheck") {
    const epPattern = episode && /^e\d+$/.test(episode) ? episode : "e\\d+";
    const reSheet = new RegExp(`^node\\s+scripts\\/sheet\\.mjs\\s+${epPattern}(?:\\s+\\d+)?$`);
    const reVoice = new RegExp(`^node\\s+scripts\\/make-voice\\.mjs\\s+${epPattern}$`);
    if (reSheet.test(trimmed)) return null;
    if (process.env.BITSLOGIC_ALLOW_SCRIPT_EDIT === "1") {
      if (reVoice.test(trimmed) || /^node\s+scripts\/make-audio\.mjs$/.test(trimmed)) return null;
    }
    return `Command not in frameCheck allowlist: ${trimmed}`;
  }

  return `Command execution blocked in profile "${profile}"`;
}

function main() {
  const profile = process.env.BITSLOGIC_AGENT_PROFILE;
  if (!profile) {
    // Interactive GUI/CLI development session: do not obstruct developer tools.
    process.stdout.write("{}");
    return;
  }

  let payload;
  try {
    const raw = readFileSync(0, "utf8");
    payload = JSON.parse(raw || "{}");
  } catch (e) {
    deny(`pretool-guard failed to parse hook stdin: ${e.message}`);
    return;
  }

  const toolName = String(payload?.toolCall?.name || "").toLowerCase();
  const args = payload?.toolCall?.args || {};
  const hookCwd = payload?.cwd || ROOT;
  const episode = process.env.BITSLOGIC_EPISODE || "";

  // Always allow the finish / reporting step: it touches no files, shell, or network.
  if (toolName === "finish") return allow();

  // 1. textOnly profile: block ALL external/mutating/command/MCP tools
  if (profile === "textOnly") {
    return deny(`Tool "${toolName}" is blocked under textOnly profile.`);
  }

  // 2. factcheck profile: search_web ONLY
  if (profile === "factcheck") {
    if (toolName === "search_web") return allow();
    return deny(`Tool "${toolName}" is blocked under factcheck profile (only search_web permitted).`);
  }

  // Validate CWD stays inside project root (and tech-shorts for video profiles)
  try {
    resolveInsideRoot(hookCwd, { allowRootItself: true });
  } catch (e) {
    return deny(e.message);
  }

  const READ_TOOLS = new Set(["view_file", "read_file", "list_dir", "find_by_name", "grep_search"]);
  const WRITE_TOOLS = new Set([
    "write_to_file", "write_file",
    "replace_file_content", "multi_replace_file_content",
    "edit_file", "sed_file", "notebook_edit",
  ]);
  const BLOCKED_SENSITIVE_NAMES = new Set([".env", ".env.local", "youtube-token.json"]);

  if (profile === "videoBuild" || profile === "frameCheck") {
    if (toolName === "run_command") {
      const err = validateAllowedVideoCommand(args.CommandLine || args.command || "", profile, episode);
      if (err) return deny(err);
      return allow();
    }

    if (READ_TOOLS.has(toolName)) {
      const paths = extractPathCandidates(args, toolName);
      for (const p of paths) {
        try {
          const resolved = resolveInsideRoot(p, { base: hookCwd, requireSubdir: "tech-shorts", allowRootItself: false });
          if (BLOCKED_SENSITIVE_NAMES.has(basename(resolved))) {
            return deny(`Access to sensitive file "${basename(resolved)}" is blocked.`);
          }
        } catch (e) {
          return deny(e.message);
        }
      }
      return allow();
    }

    if (WRITE_TOOLS.has(toolName)) {
      const paths = extractPathCandidates(args, toolName);
      if (!paths.length) return deny(`Write tool "${toolName}" missing target path.`);
      for (const p of paths) {
        let resolved;
        try {
          resolved = resolveInsideRoot(p, { base: hookCwd, requireSubdir: "tech-shorts", allowRootItself: false });
        } catch (e) {
          return deny(e.message);
        }
        if (profile === "videoBuild") {
          const allowedSrc = join(TECH_SHORTS_DIR, "src");
          const allowedOut = join(TECH_SHORTS_DIR, "out");
          const allowedMakeAudio = join(TECH_SHORTS_DIR, "scripts", "make-audio.mjs");
          const inAllowed =
            resolved.toLowerCase().startsWith(allowedSrc.toLowerCase() + sep) ||
            resolved.toLowerCase().startsWith(allowedOut.toLowerCase() + sep) ||
            resolved.toLowerCase() === allowedMakeAudio.toLowerCase();
          if (!inAllowed) {
            return deny(`videoBuild write denied outside tech-shorts/src, out, or scripts/make-audio.mjs: ${resolved}`);
          }
          // Protect existing scripts.json words or core files? scripts.json is already written before videoBuild.
        } else if (profile === "frameCheck") {
          if (!episode || !/^e\d+$/.test(episode)) {
            return deny("frameCheck write denied: missing valid BITSLOGIC_EPISODE.");
          }
          const allowedEp = join(TECH_SHORTS_DIR, "src", "ep", `${episode}.tsx`).toLowerCase();
          const allowedScripts = join(TECH_SHORTS_DIR, "src", "scripts.json").toLowerCase();
          const norm = resolve(resolved).toLowerCase();
          const ok = norm === allowedEp || (process.env.BITSLOGIC_ALLOW_SCRIPT_EDIT === "1" && norm === allowedScripts);
          if (!ok) {
            return deny(`frameCheck write denied outside current episode (${episode}.tsx): ${resolved}`);
          }
        }
      }
      return allow();
    }

    return deny(`Tool "${toolName}" is not permitted in ${profile}.`);
  }

  return deny(`Unknown BITSLOGIC_AGENT_PROFILE "${profile}" blocked tool "${toolName}".`);
}

main();
