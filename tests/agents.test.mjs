import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as A from "../agents.mjs";
import { pipeline, resolveRunIdForCmd } from "../agent.mjs";
import { ROOT, DATA_DIR, TECH_SHORTS_DIR } from "../lib/paths.mjs";
import { clearLlmCaches, resetUsage } from "../lib/llm.mjs";
import { cfg, hookBank, contentMap, lessons, posted, runState, currentRunId, newRunId, today, allRuns } from "../lib/store.mjs";
import { assertPublishingAllowed, upload as ytUpload } from "../lib/youtube.mjs";

// Backup and restore data/ & tech-shorts/src/scripts.json around agent integration tests
function backupState() {
  const files = [
    join(ROOT, "config.json"),
    join(DATA_DIR, "hook-bank.json"),
    join(DATA_DIR, "content-map.json"),
    join(DATA_DIR, "lessons.json"),
    join(DATA_DIR, "posted.json"),
    join(DATA_DIR, "discovered-channels.json"),
    join(DATA_DIR, "channel-stats.json"),
    join(DATA_DIR, "analytics-report.json"),
    join(DATA_DIR, "viral-playbook.json"),
    join(DATA_DIR, "training-report.json"),
    join(DATA_DIR, "competitor-corpus.json"),
    join(DATA_DIR, "reply-drafts.json"),
    join(DATA_DIR, "youtube-token.json"),
    join(TECH_SHORTS_DIR, "src", "scripts.json"),
  ];
  const snap = new Map();
  for (const f of files) {
    snap.set(f, existsSync(f) ? readFileSync(f, "utf8") : null);
  }
  return snap;
}

function restoreState(snap, extraToDelete = []) {
  for (const [f, content] of snap.entries()) {
    if (content === null) {
      if (existsSync(f)) rmSync(f, { force: true });
    } else {
      writeFileSync(f, content, "utf8");
    }
  }
  for (const f of extraToDelete) {
    if (existsSync(f)) rmSync(f, { recursive: true, force: true });
  }
}

test("agents: all 14 stages run cleanly under mock agy with factcheck rewrite, resume, and kill switch", async () => {
  const snap = backupState();
  const runId = "2099-01-01-test";
  const runFile = join(DATA_DIR, "runs", `${runId}.json`);
  const shotsDir = join(DATA_DIR, "research-shots", runId);
  const rawFile = join(DATA_DIR, `research-raw-${runId}.json`);
  const prevBin = process.env.BITSLOGIC_AGY_BIN;
  const prevFailOnce = process.env.BITSLOGIC_MOCK_FACTCHECK_FAIL_ONCE;
  const prevPub = process.env.BITSLOGIC_ALLOW_PUBLISH;
  let builtEp = null;

  process.env.BITSLOGIC_AGY_BIN = "tests/fixtures/mock-agy.mjs";
  process.env.BITSLOGIC_MOCK_FACTCHECK_FAIL_ONCE = "1";
  process.env.BITSLOGIC_ALLOW_PUBLISH = "false";
  clearLlmCaches();
  resetUsage();

  try {
    hookBank.set([]);
    contentMap.set([]);
    lessons.set([]);
    posted.set([]);
    A.seed();
    assert.ok(contentMap.get().length >= 9, "seed() should populate proven topics");

    const s = runState(runId);

    // 1. Research (with deterministic mocked collector verifying LLM cannot alter view counts)
    await A.research(s, {
      collectFn: async ({ date }) => {
        mkdirSync(shotsDir, { recursive: true });
        const shot = join(shotsDir, "01-mock.png");
        writeFileSync(shot, "PNG_MOCK");
        return {
          date,
          pagesVisited: 2,
          ownShorts: [{ title: "Our Short", url: "https://youtube.com/shorts/our12345", views: 2000 }],
          channelsChecked: [{ handle: "@techdemo", shortsSeen: 10, median: 1000 }],
          candidateOutliers: [
            {
              title: "Mock Tech Outlier",
              url: "https://youtube.com/shorts/abc12345",
              channel: "@techdemo",
              views: 8500,
              channelNormal: 1000,
              multiple: 8.5,
            },
            {
              title: "Morning Vlog Prayer",
              url: "https://youtube.com/shorts/off99999",
              channel: "@techdemo",
              views: 6000,
              channelNormal: 1000,
              multiple: 6.0,
            },
          ],
          discoveredChecked: [{ handle: "@newtech", sampleTitle: "Why screens glow", median: 500, shortsSeen: 8 }],
          shots: [shot],
          warnings: [],
        };
      },
    });
    assert.equal(s.outliers.length, 1, "Off-topic outlier must be dropped");
    assert.equal(s.outliers[0].views, 8500, "Scraped view count must NOT be overwritten by LLM output");
    assert.equal(s.outliers[0].multiple, 8.5);
    s.mark("research");

    // 2. Hooks
    await A.hooks(s);
    assert.equal(hookBank.get().length, 1);
    s.mark("hooks");

    // 3. Strategy
    await A.strategy(s);
    assert.ok(s.topic?.topic);
    s.mark("strategy");

    // 4 + 5. Script & FactCheck (triggers 1 rewrite when BITSLOGIC_MOCK_FACTCHECK_FAIL_ONCE=1)
    await A.script(s);
    assert.ok(s.script.lines.some((l) => l.includes("5000 volts")));
    await A.factcheck(s);
    assert.equal(s.factcheck.pass, true);
    assert.ok(s.script.lines.every((l) => !l.includes("5000 volts")), "Factcheck must trigger rewrite fixing flagged claim");
    s.mark("script");
    s.mark("factcheck");

    // 6. Style (deterministic)
    A.style(s);
    assert.ok(s.style?.name);
    s.mark("style");

    // 7. Video (mock agy builds temp episode file)
    await A.video(s);
    builtEp = s.episode;
    assert.ok(builtEp);
    assert.ok(existsSync(join(TECH_SHORTS_DIR, "src", "ep", `${builtEp}.tsx`)));
    s.mark("video");

    // 8. Frame Check (mock agy returns CLEAN; simulate rendered MP4 for publish test without running full Remotion inside unit test)
    const mockMp4 = join(TECH_SHORTS_DIR, "out", `${builtEp}-${s.script.slug}.mp4`);
    mkdirSync(join(mockMp4, ".."), { recursive: true });
    writeFileSync(mockMp4, "MOCK_MP4_BYTES");
    s.videoFile = mockMp4;
    s.frameChecked = true;
    await A.cover(s);
    assert.ok(s.meta?.title);
    s.mark("framecheck");
    s.mark("cover");

    // 10. Approval (test both direct auto-approval when requireApproval=false AND folder-based gating when true)
    const testCfg = JSON.parse(readFileSync(join(ROOT, "config.json"), "utf8"));
    testCfg.publish.requireApproval = false;
    writeFileSync(join(ROOT, "config.json"), JSON.stringify(testCfg, null, 2));
    cfg({ reload: true });
    await A.approval(s);
    assert.equal(s.approved, true, "requireApproval=false should auto-approve immediately");

    s.approved = false;
    s.asked = false;
    testCfg.publish.requireApproval = true;
    writeFileSync(join(ROOT, "config.json"), JSON.stringify(testCfg, null, 2));
    cfg({ reload: true });
    await A.approval(s);
    assert.equal(Boolean(s.approved), false);
    const { approveLocal } = await import("../lib/approval.mjs");
    approveLocal(builtEp);
    await A.approval(s);
    assert.equal(s.approved, true);
    s.mark("approval");

    // 11. Publish (kill switch MUST block live upload and write local upload pack!)
    await A.publish(s);
    assert.equal(s.publishBlockedByKillSwitch, true);
    assert.ok(s.manualUpload && existsSync(s.manualUpload));
    assert.equal(s.youtubeId, undefined);
    s.mark("publish");

    // Verify immediate upload helper omits publishAt when immediate=true (mocked YouTube API)
    const ytTokenPathTmp = join(DATA_DIR, "youtube-token.json");
    writeFileSync(ytTokenPathTmp, JSON.stringify({ refresh_token: "r", access_token: "a", expires_at: Date.now() + 3600_000 }));
    process.env.BITSLOGIC_ALLOW_PUBLISH = "true";
    testCfg.publish.enabled = true;
    writeFileSync(join(ROOT, "config.json"), JSON.stringify(testCfg, null, 2));
    cfg({ reload: true });
    let capturedMeta = null;
    const origUploadFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      if (String(url).includes("uploadType=resumable")) {
        capturedMeta = JSON.parse(init.body);
        return new Response("", { status: 200, headers: { location: "https://upload.example.test/put" } });
      }
      return new Response(JSON.stringify({ id: "yt_immediate_mock" }), { status: 200 });
    };
    try {
      const upId = await ytUpload(mockMp4, { title: "T", description: "D", tags: ["hi"], privacyStatus: "public", madeForKids: false });
      assert.equal(upId, "yt_immediate_mock");
      assert.equal(capturedMeta.status.privacyStatus, "public");
      assert.equal(capturedMeta.status.publishAt, undefined);
    } finally {
      globalThis.fetch = origUploadFetch;
      process.env.BITSLOGIC_ALLOW_PUBLISH = "false";
    }

    // 12. Replies (drafts only, never posts under kill switch / autoPost=false)
    const ytTokenPath = join(DATA_DIR, "youtube-token.json");
    writeFileSync(ytTokenPath, JSON.stringify({ refresh_token: "r", access_token: "a", expires_at: Date.now() + 3600_000 }));
    const postListForReply = posted.get();
    postListForReply[0].youtubeId = "yt_mock_1";
    postListForReply[0].postAt = new Date(Date.now() - 5 * 864e5).toISOString();
    posted.set(postListForReply);
    const origFetch = globalThis.fetch;
    let replyPostAttempted = false;
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (u.includes("/commentThreads")) {
        return new Response(JSON.stringify({
          items: [{
            id: "c1",
            snippet: {
              channelId: "ch_me",
              totalReplyCount: 0,
              topLevelComment: { snippet: { textOriginal: "Wait is that powdered iron?", authorDisplayName: "Viewer1" } },
            },
            replies: { comments: [] },
          }],
        }), { status: 200 });
      }
      if (u.includes("/comments") && init?.method === "POST") {
        replyPostAttempted = true;
      }
      if (u.includes("/playlistItems") || u.includes("/channels")) {
        return new Response(JSON.stringify({ items: [{ contentDetails: { relatedPlaylists: { uploads: "UU1" }, videoId: "yt_mock_1" } }] }), { status: 200 });
      }
      if (u.includes("/videos")) {
        return new Response(JSON.stringify({ items: [{ id: "yt_mock_1", snippet: { title: s.meta.title }, contentDetails: { duration: "PT50S" }, statistics: { viewCount: "5000" } }] }), { status: 200 });
      }
      if (u.includes("youtubeanalytics")) {
        return new Response(JSON.stringify({ columnHeaders: [{ name: "views" }], rows: [[5000]] }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    };
    try {
      await A.replies();
    } finally {
      globalThis.fetch = origFetch;
      rmSync(ytTokenPath, { force: true });
    }
    assert.equal(replyPostAttempted, false, "Reply agent must NOT post comments when locked/draft mode");
    const drafts = JSON.parse(readFileSync(join(DATA_DIR, "reply-drafts.json"), "utf8"));
    assert.ok(drafts.some((d) => d.id === "c1" && d.posted === false));

    // 13 + 14. Analytics -> Day +3 Hit (remix + lesson) & Flop (lesson), while < 3-day video syncs live stats only
    const postList = posted.get();
    delete postList[0].youtubeId; // exercise public channel-stats fallback alongside mock analytics
    postList[0].postAt = new Date(Date.now() - 5 * 864e5).toISOString();
    // Add second synthetic flop post (> 3 days old) and a < 3-day recent post (2.5 days old)
    postList.push({
      episode: "e01",
      title: "Mock Flop Video",
      topic: "Flop topic",
      hook: "Bad hook",
      hookType: "List",
      style: "box-world",
      postAt: new Date(Date.now() - 5 * 864e5).toISOString(),
    });
    postList.push({
      episode: "e02",
      title: "Too Recent Video",
      topic: "Recent topic",
      hook: "Recent hook",
      hookType: "Question",
      style: "box-world",
      postAt: new Date(Date.now() - 2.5 * 864e5).toISOString(),
    });
    posted.set(postList);
    writeFileSync(
      join(DATA_DIR, "channel-stats.json"),
      JSON.stringify({
        date: runId,
        median: 1000,
        shorts: [
          { title: s.meta.title, views: 5000, multiple: 5.0 },
          { title: "Mock Flop Video", views: 200, multiple: 0.2 },
          { title: "Too Recent Video", views: 900, multiple: 0.9 },
          { title: "Normal Video", views: 1000, multiple: 1.0 },
        ],
      })
    );
    cfg().analytics.hitMinViews = 0; // exercise relative multiple test cleanly
    await A.analytics();
    const afterPosted = posted.get();
    assert.equal(afterPosted[0].result, "hit");
    assert.equal(afterPosted[1].result, "flop");
    assert.equal(afterPosted[2].checked, undefined, "Videos < 3 days old must NOT be marked Hit/Flop yet");
    assert.equal(afterPosted[2].stats?.views, 900, "Videos < 3 days old should still sync live stats");
    assert.ok(lessons.get().length >= 2, "Both Hit and Flop must record self-training lessons");
    assert.ok(contentMap.get().some((m) => m.status === "remix"), "Hit must queue remix");
    assert.ok(afterPosted[0].report?.summary, "Checked hit must store Day +3 report");
    assert.ok(existsSync(join(DATA_DIR, "viral-playbook.json")), "Day +3 analytics must save viral-playbook.json");

    // Verify pipeline resume skips completed steps without error
    const resumed = await pipeline(["research", "hooks", "strategy", "script", "factcheck", "style"], runId);
    assert.ok(resumed.done.includes("style"));
    assert.throws(() => assertPublishingAllowed("unit test"), /kill switch locked/i);
  } finally {
    process.env.BITSLOGIC_AGY_BIN = prevBin;
    process.env.BITSLOGIC_MOCK_FACTCHECK_FAIL_ONCE = prevFailOnce;
    process.env.BITSLOGIC_ALLOW_PUBLISH = prevPub;
    if (prevBin === undefined) delete process.env.BITSLOGIC_AGY_BIN;
    if (prevFailOnce === undefined) delete process.env.BITSLOGIC_MOCK_FACTCHECK_FAIL_ONCE;
    clearLlmCaches();

    const extras = [runFile, shotsDir, rawFile];
    if (builtEp) {
      extras.push(
        join(TECH_SHORTS_DIR, "src", "ep", `${builtEp}.tsx`),
        join(TECH_SHORTS_DIR, "out", "review", `${builtEp}.jpg`),
        join(DATA_DIR, "approvals", `${builtEp}.txt`),
        join(TECH_SHORTS_DIR, "out", "upload-queue"),
      );
      // Clean mock artifacts created for builtEp
      for (const f of [
        join(TECH_SHORTS_DIR, "out", `${builtEp}-ferrite-bead-cylinder.mp4`),
        join(ROOT, "outputs", "videos", `${builtEp}-ferrite-bead-cylinder.mp4`),
        join(ROOT, "outputs", "videos", `${builtEp}-APPROVE.txt`),
        join(ROOT, "outputs", "contact-sheets", `${builtEp}-sheet.jpg`),
      ]) {
        extras.push(f);
      }
    }
    restoreState(snap, extras);
    cfg({ reload: true });
  }
});

test("agents: resolveRunIdForCmd resumes unfinished runs and auto-starts new run after publish for multiple daily videos", () => {
  const t = today();
  const baseRun = currentRunId();
  const baseState = runState(baseRun);
  const baseExisted = existsSync(join(DATA_DIR, "runs", `${baseRun}.json`));
  const prevDone = [...baseState.done];
  const prevQueued = [];
  for (const f of allRuns().slice(-6)) {
    const id = f.replace(".json", "");
    const rs = runState(id);
    if (rs.uploadLimitQueued) {
      prevQueued.push(id);
      rs.uploadLimitQueued = false;
      rs.save();
    }
  }

  try {
    baseState.done = ["research", "script"];
    baseState.save();
    assert.equal(resolveRunIdForCmd("publish", false), baseRun, "unfinished run must resume cleanly");

    baseState.done = ["research", "publish"];
    baseState.save();
    const nextId = resolveRunIdForCmd("publish", false);
    assert.notEqual(nextId, baseRun, "completed run must allocate a fresh run ID for the next video today");
    assert.equal(nextId, newRunId());
    assert.ok(nextId.startsWith(t + "-"));

    // Cross-day uploadLimitQueued resume check
    const yest = new Date(Date.now() - 864e5).toLocaleDateString("sv-SE") + "-99";
    const ys = runState(yest);
    ys.done = ["research", "cover", "approval"];
    ys.uploadLimitQueued = true;
    ys.save();
    try {
      assert.equal(resolveRunIdForCmd("publish", false), yest, "must resume recent uploadLimitQueued run before starting new day");
    } finally {
      rmSync(join(DATA_DIR, "runs", `${yest}.json`), { force: true });
    }
  } finally {
    for (const id of prevQueued) {
      const rs = runState(id);
      rs.uploadLimitQueued = true;
      rs.save();
    }
    const f = join(DATA_DIR, "runs", `${baseRun}.json`);
    if (baseExisted) {
      baseState.done = prevDone;
      baseState.save();
    } else if (existsSync(f)) {
      rmSync(f, { force: true });
    }
  }
});

test("agents: nextPostTime schedules 5 consecutive videos at 14:00 across 5 sequential dates starting from notBefore", () => {
  const prevPosted = existsSync(join(DATA_DIR, "posted.json")) ? readFileSync(join(DATA_DIR, "posted.json"), "utf8") : null;
  try {
    const start = new Date();
    start.setHours(14, 0, 0, 0);
    // Reserve today's calendar slot so nextPostTime starts cleanly from tomorrow regardless of local time-of-day
    posted.set([
      { episode: "e07", title: "Today Video", postAt: start.toISOString() },
    ]);
    cfg({ reload: true });
    cfg().publish.postTimes = ["14:00"]; // one slot per day for this test
    const expected = Array.from({ length: 5 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + 1 + i);
      return { date: d.toLocaleDateString("sv-SE"), hour: 14, min: 0 };
    });
    const slots = [];
    for (let i = 0; i < 5; i++) {
      const iso = A.nextPostTime();
      const d = new Date(iso);
      slots.push({ date: d.toLocaleDateString("sv-SE"), hour: d.getHours(), min: d.getMinutes() });
      posted.set([...posted.get(), { episode: `e1${i}`, title: `Queued ${i}`, postAt: iso }]);
    }
    assert.deepEqual(slots, expected);
  } finally {
    if (prevPosted === null) rmSync(join(DATA_DIR, "posted.json"), { force: true });
    else writeFileSync(join(DATA_DIR, "posted.json"), prevPosted, "utf8");
    cfg({ reload: true });
  }
});

test("agents: nextPostTime fills 14:00 and 18:00 each day, skipping too-soon and already scheduled slots", () => {
  const prevPosted = existsSync(join(DATA_DIR, "posted.json")) ? readFileSync(join(DATA_DIR, "posted.json"), "utf8") : null;
  try {
    cfg({ reload: true });
    cfg().publish.postTimes = ["18:00", "14:00"]; // unsorted on purpose
    cfg().publish.notBefore = "";
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() + 1);
    const at = (dayOffset, h) => {
      const d = new Date(base);
      d.setDate(base.getDate() + dayOffset);
      d.setHours(h, 0, 0, 0);
      return d.toISOString();
    };
    const now = new Date(base);
    now.setHours(13, 45, 0, 0); // day 0 14:00 is only 15 min away -> skipped
    posted.set([{ episode: "e90", title: "Already scheduled", postAt: at(1, 14) }]);
    const slots = [];
    for (let i = 0; i < 6; i++) {
      const iso = A.nextPostTime(now.getTime());
      slots.push(iso);
      posted.set([...posted.get(), { episode: `e9${i + 1}`, title: `Queued ${i}`, postAt: iso }]);
    }
    assert.deepEqual(slots, [at(0, 18), at(1, 18), at(2, 14), at(2, 18), at(3, 14), at(3, 18)]);
  } finally {
    if (prevPosted === null) rmSync(join(DATA_DIR, "posted.json"), { force: true });
    else writeFileSync(join(DATA_DIR, "posted.json"), prevPosted, "utf8");
    cfg({ reload: true });
  }
});

test("agents: date-scoped analytics enforces 3-day wait and writes report + viral upgrades when due", async () => {
  const snap = backupState();
  const prevBin = process.env.BITSLOGIC_AGY_BIN;
  process.env.BITSLOGIC_AGY_BIN = "tests/fixtures/mock-agy.mjs";
  clearLlmCaches();
  const youngRun = "2099-02-01-test";
  const dueRun = "2099-02-02-test";
  try {
    rmSync(join(DATA_DIR, "youtube-token.json"), { force: true }); // force offline channel-stats.json baseline (restored by backupState)
    hookBank.set([{ hook: "Old hook", type: "Question", multiple: 2 }]);
    lessons.set([]);
    posted.set([
      {
        episode: "e71",
        title: "Fresh Video (<3 days)",
        topic: "Fresh topic",
        hook: "Fresh hook",
        hookType: "Question",
        style: "box-world",
        postAt: new Date(Date.now() - 36 * 3600_000).toISOString(),
      },
      {
        episode: "e72",
        title: "Mature Normal Video (>=3 days)",
        topic: "Mature topic",
        hook: "Mature hook",
        hookType: "Contrast",
        style: "box-world neon",
        postAt: new Date(Date.now() - 75 * 3600_000).toISOString(),
      },
    ]);
    writeFileSync(
      join(DATA_DIR, "channel-stats.json"),
      JSON.stringify({
        date: dueRun,
        median: 1000,
        shorts: [
          { title: "Fresh Video (<3 days)", views: 500 },
          { title: "Mature Normal Video (>=3 days)", views: 1200 },
        ],
      })
    );
    const ry = runState(youngRun);
    ry.episode = "e71";
    ry.save();
    const rd = runState(dueRun);
    rd.episode = "e72";
    rd.save();

    // 1. Selecting a <3-day run must say 3 days not over and leave stats/checked untouched
    const waitRes = await A.analytics({ date: youngRun });
    assert.equal(waitRes.ok, false);
    assert.equal(waitRes.reason, "waiting");
    assert.match(waitRes.message, /3 days not over for analysing/i);
    assert.equal(posted.get()[0].checked, undefined);
    assert.match(runState(youngRun).analyticsNote, /3 days not over for analysing/i);

    // 2. Selecting a >=3-day run with hitMinViews disabled classifies normal; with hitMinViews=100000 marks <1L as flop
    cfg().analytics.hitMinViews = 0;
    const dueRes = await A.analytics({ date: dueRun });
    assert.equal(dueRes.ok, true);
    assert.equal(dueRes.checkedCount, 1);
    const updatedMature = posted.get()[1];
    assert.equal(updatedMature.result, "normal");
    assert.ok(updatedMature.checked);
    assert.ok(updatedMature.report?.viralUpgrades?.hookRule);
    assert.ok(runState(dueRun).analyticsReport?.summary);
    assert.ok(lessons.get().some((l) => /Cut any transition/i.test(l.lesson)));
    assert.ok(hookBank.get().some((h) => String(h.sourceTitle || "").startsWith("ANALYTIC UPGRADE")));

    // 2b. Verify 1 lakh (100,000) views threshold: 50,000 views must be FLOP; 120,000 views must be HIT
    cfg({ reload: true });
    assert.equal(cfg().analytics.hitMinViews, 100000);
    posted.set([
      ...posted.get(),
      { episode: "e74", title: "50k Video (<1L)", topic: "t", hook: "h", hookType: "Contrast", style: "box-world", postAt: new Date(Date.now() - 80 * 3600_000).toISOString() },
      { episode: "e75", title: "120k Viral Video (>=1L)", topic: "t2", hook: "h2", hookType: "Contrast", style: "box-world", postAt: new Date(Date.now() - 80 * 3600_000).toISOString() },
    ]);
    writeFileSync(
      join(DATA_DIR, "channel-stats.json"),
      JSON.stringify({
        date: dueRun,
        median: 1000,
        shorts: [
          { title: "50k Video (<1L)", views: 50000 },
          { title: "120k Viral Video (>=1L)", views: 120000 },
        ],
      })
    );
    await A.analytics();
    const afterGoal = posted.get();
    assert.equal(afterGoal.find((p) => p.episode === "e74").result, "flop", "<100,000 views must be marked flop");
    assert.equal(afterGoal.find((p) => p.episode === "e75").result, "hit", ">=100,000 views + >=3x must be marked hit");

    // 3. Direct helper check for scheduled/future videos
    const schedSt = A.analyticsStatusForPost({ episode: "e73", postAt: new Date(Date.now() + 864e5).toISOString() }, 3);
    assert.equal(schedSt.state, "scheduled");
    assert.match(schedSt.message, /3 days not over for analysing/i);
  } finally {
    if (prevBin === undefined) delete process.env.BITSLOGIC_AGY_BIN;
    else process.env.BITSLOGIC_AGY_BIN = prevBin;
    clearLlmCaches();
    cfg({ reload: true });
    restoreState(snap, [join(DATA_DIR, "runs", `${youngRun}.json`), join(DATA_DIR, "runs", `${dueRun}.json`)]);
  }
});

test("agents: viral title/closer hygiene guards and corpus training upgrade pipeline stores", async () => {
  assert.equal(A.cleanViralTitle("Why Gloves Break Your Phone Screen (It's Not Heat)"), "Why Gloves Break Your Phone Screen");
  assert.equal(A.cleanViralTitle("Why AI Chips Need Exploding Tin?"), "Why AI Chips Need Exploding Tin");
  assert.deepEqual(A.cleanScriptLines(["Line zero", "Trailing thought..."]), ["Line zero", "Trailing thought."]);
  const picked = A.pickWinningHook([
    { hook: "What happens if you try this?", type: "Question", multiple: 378 },
    { hook: "One drives a train; the other welds the rails.", type: "Contrast", multiple: 5 },
  ]);
  assert.equal(picked.type, "Contrast");

  const snap = backupState();
  const prevBin = process.env.BITSLOGIC_AGY_BIN;
  process.env.BITSLOGIC_AGY_BIN = "tests/fixtures/mock-agy.mjs";
  clearLlmCaches();
  try {
    rmSync(join(DATA_DIR, "youtube-token.json"), { force: true });
    hookBank.set([]);
    lessons.set([]);
    posted.set([
      {
        episode: "e02",
        title: "Why Gloves Break Screen",
        topic: "How touchscreens work",
        hook: "Trivia question?",
        hookType: "Question",
        style: "box-world",
        postAt: new Date(Date.now() - 80 * 3600_000).toISOString(),
        stats: { views: 34, likes: 2, averageViewPercentage: 36.84 },
        multiple: 0.89,
        checked: new Date().toISOString(),
        result: "flop",
      },
    ]);

    const res = await A.train({
      auditFn: async () => ({
        scannedShortsCount: 320,
        channelsCount: 38,
        channelsChecked: [{ handle: "@thingsopened", shortsSeen: 30, median: 1500000 }],
        discoveredChannels: [{ handle: "@ChannelAuditOne", sampleTitle: "Inside USB-C", sampleViews: 4200000 }],
        viralShorts: [
          { title: "One Dollar vs Hundred Dollar Cable", channel: "@thingsopened", views: 8500000, multiple: 5.6 },
        ],
      }),
    });

    assert.equal(res.ok, true);
    assert.equal(res.scannedShortsCount, 320);
    assert.ok(res.addedLessonsCount >= 2);
    assert.ok(res.addedHooksCount >= 2);
    assert.ok(res.addedChannels >= 1);
    assert.ok(lessons.get().some((l) => l.from === "corpus-train"));
    assert.ok(hookBank.get().some((h) => h.sourceTitle === "CORPUS TRAIN"));
    const disc = JSON.parse(readFileSync(join(DATA_DIR, "discovered-channels.json"), "utf8"));
    assert.ok(disc.some((d) => d.handle === "@ChannelAuditOne"));
    assert.ok(existsSync(join(DATA_DIR, "training-report.json")));
    assert.ok(existsSync(join(DATA_DIR, "competitor-corpus.json")));
  } finally {
    if (prevBin === undefined) delete process.env.BITSLOGIC_AGY_BIN;
    else process.env.BITSLOGIC_AGY_BIN = prevBin;
    clearLlmCaches();
    restoreState(snap);
  }
});

test("agents: publish saves local upload pack cleanly when YouTube returns uploadLimitExceeded", async () => {
  const snap = backupState();
  const prevPub = process.env.BITSLOGIC_ALLOW_PUBLISH;
  const runId = "2099-03-01-test";
  try {
    process.env.BITSLOGIC_ALLOW_PUBLISH = "true";
    cfg({ reload: true }).publish.enabled = true;
    writeFileSync(join(DATA_DIR, "youtube-token.json"), JSON.stringify({ refresh_token: "r", access_token: "a", expires_at: Date.now() + 3600_000 }));
    const s = runState(runId);
    s.episode = "e91";
    s.script = { slug: "limit-test", title: "Limit Test", lines: ["Hook"], hookType: "Contrast" };
    s.meta = { title: "Limit Test", description: "Desc", tags: ["tech"], pinnedComment: "Comment?" };
    await assert.rejects(
      () => A.publish(s, {
        uploadFn: async () => {
          throw new Error('upload init: { "error": { "code": 400, "reason": "uploadLimitExceeded" } }');
        },
      }),
      (err) => err.uploadLimitExceeded === true && /uploadLimitExceeded/i.test(err.message)
    );
    assert.equal(s.uploadLimitQueued, true);
    assert.ok(existsSync(join(TECH_SHORTS_DIR, "out", "upload-queue", "e91-limit-test.txt")));
  } finally {
    if (prevPub === undefined) delete process.env.BITSLOGIC_ALLOW_PUBLISH;
    else process.env.BITSLOGIC_ALLOW_PUBLISH = prevPub;
    restoreState(snap, [
      join(DATA_DIR, "runs", `${runId}.json`),
      join(TECH_SHORTS_DIR, "out", "upload-queue", "e91-limit-test.txt"),
    ]);
    cfg({ reload: true });
  }
});

test("agents: no PATH-resolved CLI spawns, permission bypasses, or external sibling paths in runtime code", () => {
  for (const rel of ["agent.mjs", "agents.mjs", "config.json", "lib/llm.mjs", "lib/store.mjs", "lib/research-browser.mjs"]) {
    const text = readFileSync(join(ROOT, rel), "utf8");
    assert.doesNotMatch(text, /spawn\(["']agy["']/, `${rel} must not spawn a bare "agy"`);
    assert.doesNotMatch(text, /claude|anthropic/i, `${rel} must not reference Claude`);
    assert.doesNotMatch(text, /\.\.\/tech-shorts/, `${rel} must not use ../tech-shorts`);
    // Tool access is enforced by per-profile settings plus the PreToolUse guard, never by blanket bypass flags.
    assert.doesNotMatch(text, /--allowedTools|--dangerously-skip-permissions|bypassPermissions/, `${rel} must not use forbidden flags`);
  }
});
