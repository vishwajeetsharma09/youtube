import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as yt from "../lib/youtube.mjs";
import * as approvalGate from "../lib/approval.mjs";
import { DATA_DIR, OUTPUTS_DIR, ROOT } from "../lib/paths.mjs";

test("integrations: YouTube kill switch blocks upload, thumbnail, reply, and schedule", async () => {
  const prevAllow = process.env.BITSLOGIC_ALLOW_PUBLISH;
  const prevReply = process.env.BITSLOGIC_ALLOW_AUTO_REPLY;
  process.env.BITSLOGIC_ALLOW_PUBLISH = "false";
  process.env.BITSLOGIC_ALLOW_AUTO_REPLY = "false";
  try {
    assert.equal(yt.isPublishingAllowed(), false);
    assert.equal(yt.isAutoReplyAllowed(), false);
    await assert.rejects(() => yt.upload("tech-shorts/out/x.mp4", { title: "x" }), /kill switch locked/i);
    await assert.rejects(() => yt.setThumbnail("vid1", "tech-shorts/out/x.jpg"), /kill switch locked/i);
    await assert.rejects(() => yt.reply("c1", "hi"), /kill switch locked/i);

    assert.throws(() => {
      execFileSync(process.execPath, [join(ROOT, "agent.mjs"), "schedule"], {
        encoding: "utf8",
        stdio: "pipe",
        env: { ...process.env, BITSLOGIC_ALLOW_PUBLISH: "false", BITSLOGIC_ALLOW_SCHEDULE: "false" },
      });
    }, /blocked in local testing mode/i);
  } finally {
    if (prevAllow === undefined) delete process.env.BITSLOGIC_ALLOW_PUBLISH;
    else process.env.BITSLOGIC_ALLOW_PUBLISH = prevAllow;
    if (prevReply === undefined) delete process.env.BITSLOGIC_ALLOW_AUTO_REPLY;
    else process.env.BITSLOGIC_ALLOW_AUTO_REPLY = prevReply;
  }
});

test("integrations: YouTube OAuth token refresh, empty-channel guard, and analytics parsing work with mocked fetch", async () => {
  const tokenFile = join(DATA_DIR, "youtube-token.json");
  const prevToken = existsSync(tokenFile) ? readFileSync(tokenFile, "utf8") : null;
  const origFetch = globalThis.fetch;
  const prevId = process.env.YT_CLIENT_ID;
  const prevSec = process.env.YT_CLIENT_SECRET;

  process.env.YT_CLIENT_ID = "mock-client-id";
  process.env.YT_CLIENT_SECRET = "mock-client-secret";
  writeFileSync(tokenFile, JSON.stringify({
    refresh_token: "mock-refresh",
    access_token: "expired-token",
    expires_at: Date.now() - 10_000,
  }));

  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("oauth2.googleapis.com/token")) {
      return new Response(JSON.stringify({ access_token: "fresh-token", expires_in: 3600 }), { status: 200 });
    }
    if (u.includes("youtubeanalytics.googleapis.com")) {
      return new Response(JSON.stringify({
        columnHeaders: [{ name: "views" }, { name: "likes" }, { name: "shares" }],
        rows: [[4200, 310, 45]],
      }), { status: 200 });
    }
    if (u.includes("/channels")) {
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    }
    throw new Error("Unexpected URL in mock fetch: " + u);
  };

  try {
    const tok = await yt.accessToken();
    assert.equal(tok, "fresh-token");
    const stats = await yt.videoAnalytics("vid123", "2026-11-01");
    assert.deepEqual(stats, { views: 4200, likes: 310, shares: 45 });
    await assert.rejects(() => yt.myChannel(), /No YouTube channel found/);
  } finally {
    globalThis.fetch = origFetch;
    if (prevId === undefined) delete process.env.YT_CLIENT_ID;
    else process.env.YT_CLIENT_ID = prevId;
    if (prevSec === undefined) delete process.env.YT_CLIENT_SECRET;
    else process.env.YT_CLIENT_SECRET = prevSec;
    if (prevToken === null) rmSync(tokenFile, { force: true });
    else writeFileSync(tokenFile, prevToken, "utf8");
  }
});

test("integrations: folder approval inside outputs/videos/ supports PENDING -> APPROVED, renamed file, and EDIT request", async () => {
  const folderApprove = join(OUTPUTS_DIR, "videos", "e888-APPROVE.txt");
  const folderRenamed = join(OUTPUTS_DIR, "videos", "e888-APPROVED.txt");
  const dataRecord = join(DATA_DIR, "approvals", "e888.txt");

  try {
    await approvalGate.askApproval("e888", { text: "Approve test", video: "outputs/videos/e888-test.mp4" });
    assert.ok(existsSync(folderApprove), "Approval file must be created in outputs/videos/");
    assert.equal(await approvalGate.checkApproval("e888"), null);

    // Edit request via folder file
    writeFileSync(folderApprove, "EDIT: make title shorter\n");
    assert.equal(await approvalGate.checkApproval("e888"), "edit:make title shorter");

    // Approve via file first line
    approvalGate.approveLocal("e888");
    assert.equal(await approvalGate.checkApproval("e888"), "ok");

    // Approve via renaming file to <ep>-APPROVED.txt
    rmSync(folderApprove, { force: true });
    rmSync(dataRecord, { force: true });
    writeFileSync(folderRenamed, "ready");
    assert.equal(await approvalGate.checkApproval("e888"), "ok");
  } finally {
    rmSync(folderApprove, { force: true });
    rmSync(folderRenamed, { force: true });
    rmSync(dataRecord, { force: true });
  }
});
