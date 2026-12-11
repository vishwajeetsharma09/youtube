import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createDashboardServer } from "../lib/dashboard.mjs";
import * as yt from "../lib/youtube.mjs";
import { DATA_DIR, OUTPUTS_DIR, ROOT } from "../lib/paths.mjs";

test("dashboard: serves UI, Antigravity state API, media containment, and local approval", async () => {
  const testMedia = join(DATA_DIR, "research-shots", "dash-test.png");
  const testApproval = join(DATA_DIR, "approvals", "e999.txt");
  const testFolderApproval = join(OUTPUTS_DIR, "videos", "e999-APPROVE.txt");
  mkdirSync(join(testMedia, ".."), { recursive: true });
  writeFileSync(testMedia, "PNG_TEST_BYTES");

  const srv = createDashboardServer();
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${srv.address().port}`;

  try {
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes("<h1><b>✦</b> Bitsnlogic</h1>"));
    assert.doesNotMatch(html, /claude|anthropic/i);
    assert.match(html, /button\[hidden\]\{display:none!important\}/);
    assert.match(html, /if\(id==="analytics"\)return epPost\?\.checked\?"done":""/);
    assert.match(html, /if\(id==="lesson"\)return \(epPost\?\.result==="flop"\|\|\(/);
    assert.match(html, /Verdict & Lesson/);
    assert.match(html, /id="an-banner"/);
    assert.match(html, /id="b-train"/);
    assert.match(html, /triggerDateAnalytics/);
    assert.doesNotMatch(html, /S\.posted\.some\(p=>p\.checked\|\|p\.stats\)/);

    const stRes = await fetch(`${base}/api/state`);
    assert.equal(stRes.status, 200);
    const st = await stRes.json();
    assert.equal(st.safety.publishAllowed, yt.isPublishingAllowed());
    assert.equal(st.safety.autoReplyAllowed, yt.isAutoReplyAllowed());
    assert.ok("immediate" in st.config);
    assert.ok("checkAfterDays" in st.config);
    assert.ok("analyticsStatus" in st);
    assert.ok("trainingReport" in st);
    assert.ok(st.config.voice);
    assert.ok("usage" in st);

    const badCmdDate = await fetch(`${base}/api/cmd?c=analytics&date=../bad`, { method: "POST" });
    assert.equal(badCmdDate.status, 400);

    const okMedia = await fetch(`${base}/media?p=${encodeURIComponent(testMedia)}`);
    assert.equal(okMedia.status, 200);
    assert.equal(await okMedia.text(), "PNG_TEST_BYTES");

    const blockedEnv = await fetch(`${base}/media?p=${encodeURIComponent(join(ROOT, ".env"))}`);
    assert.equal(blockedEnv.status, 404);

    const blockedExt = await fetch(`${base}/media?p=${encodeURIComponent("C:\\Windows\\win.ini")}`);
    assert.equal(blockedExt.status, 404);

    const badAppr = await fetch(`${base}/api/approve?ep=bad_id`, { method: "POST" });
    assert.equal(badAppr.status, 400);

    const stopRes = await fetch(`${base}/api/stop`, { method: "POST" });
    assert.equal(stopRes.status, 200);
    const stopData = await stopRes.json();
    assert.equal(stopData.ok, true);
    assert.ok(Array.isArray(st.analyticsLogs));

    const goodAppr = await fetch(`${base}/api/approve?ep=e999`, { method: "POST" });
    assert.equal(goodAppr.status, 200);
    assert.ok(existsSync(testApproval));
  } finally {
    srv.close();
    rmSync(testMedia, { force: true });
    rmSync(testApproval, { force: true });
    rmSync(testFolderApproval, { force: true });
  }
});
