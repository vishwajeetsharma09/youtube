// Folder-based video approval gate (inside outputs/videos/ and data/approvals/).
// Telegram integration has been removed per creator workflow preference.
import { readFileSync, existsSync, writeFileSync, mkdirSync, appendFileSync } from "node:fs";
import { basename, join } from "node:path";
import { DATA, LOGS_DIR, OUTPUTS_DIR } from "./store.mjs";
import { resolveInsideRoot, assertSafeWritePath } from "./paths.mjs";

const VIDEOS_DIR = () => resolveInsideRoot(join(OUTPUTS_DIR, "videos"), { requireSubdir: "outputs" });
const APPROVALS_DIR = () => resolveInsideRoot(join(DATA, "approvals"), { requireSubdir: "data" });

export async function notify(text) {
  console.log("  [notify] " + text);
  try {
    mkdirSync(LOGS_DIR, { recursive: true });
    const logPath = assertSafeWritePath(join(LOGS_DIR, "notifications.log"), { requireSubdir: "logs" });
    appendFileSync(logPath, `${new Date().toISOString()} ${String(text).replace(/\r?\n/g, " | ")}\n`);
  } catch {}
}

function approvalFiles(ep) {
  return {
    folderPending: assertSafeWritePath(join(VIDEOS_DIR(), `${ep}-APPROVE.txt`), { requireSubdir: "outputs" }),
    folderRenamed: resolveInsideRoot(join(VIDEOS_DIR(), `${ep}-APPROVED.txt`), { requireSubdir: "outputs" }),
    dataRecord: assertSafeWritePath(join(APPROVALS_DIR(), `${ep}.txt`), { requireSubdir: "data" }),
  };
}

/**
 * Create the human review file directly inside outputs/videos/ alongside the rendered MP4.
 */
export async function askApproval(ep, { text, video, cover }) {
  mkdirSync(VIDEOS_DIR(), { recursive: true });
  mkdirSync(APPROVALS_DIR(), { recursive: true });

  const { folderPending, dataRecord } = approvalFiles(ep);
  const videoName = video ? basename(video) : `${ep}.mp4`;
  const coverName = cover ? basename(cover) : "(none)";
  const content =
    `PENDING\n\n` +
    `=== HOW TO APPROVE FROM THIS FOLDER ===\n` +
    `1. Watch: ${videoName} (cover: ${coverName})\n` +
    `2. To APPROVE: replace the first line "PENDING" with "APPROVED" (or rename this file to ${ep}-APPROVED.txt,\n` +
    `   or run: node agent.mjs approve ${ep}, or click Approve in http://127.0.0.1:4777).\n` +
    `3. To REQUEST AN EDIT: replace the first line "PENDING" with "EDIT: <your instructions>".\n\n` +
    `=== DETAILS ===\n${text}\n`;

  writeFileSync(folderPending, content);
  writeFileSync(dataRecord, content);
  console.log(`  Waiting for folder approval in outputs/videos/: watch ${videoName} then mark ${ep}-APPROVE.txt as APPROVED (or run: node agent.mjs approve ${ep})`);
}

function parseApprovalText(raw) {
  const firstLine = String(raw || "").split(/\r?\n/)[0]?.trim() || "";
  if (/^APPROVED\b/i.test(firstLine)) return "ok";
  const editMatch = firstLine.match(/^EDIT\s*:\s*(.+)$/i);
  if (editMatch) return "edit:" + editMatch[1].trim();
  return null;
}

/**
 * Check outputs/videos/<ep>-APPROVED.txt, outputs/videos/<ep>-APPROVE.txt, and data/approvals/<ep>.txt.
 * Returns "ok" | "edit:<note>" | null.
 */
export async function checkApproval(ep) {
  const { folderPending, folderRenamed, dataRecord } = approvalFiles(ep);
  if (existsSync(folderRenamed)) return "ok";
  for (const f of [folderPending, dataRecord]) {
    if (!existsSync(f)) continue;
    const verdict = parseApprovalText(readFileSync(f, "utf8"));
    if (verdict) return verdict;
  }
  return null;
}

export function approveLocal(ep) {
  if (!/^e\d+$/.test(String(ep || ""))) {
    throw new Error(`Invalid episode id "${ep}". Expected format like e01.`);
  }
  mkdirSync(VIDEOS_DIR(), { recursive: true });
  mkdirSync(APPROVALS_DIR(), { recursive: true });
  const { folderPending, dataRecord } = approvalFiles(ep);
  const stamp = `APPROVED ${new Date().toISOString()}\n`;
  writeFileSync(folderPending, stamp);
  writeFileSync(dataRecord, stamp);
}
