import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import {
  parseViewCount, computeMedian, findChromeExecutable, collectYouTubeResearch, extractYouTubeItemsFromPage,
  collectChannelCorpusTraining,
} from "../lib/research-browser.mjs";
import { ROOT, CACHE_DIR, DATA_DIR } from "../lib/paths.mjs";

test("browser: parses YouTube view strings and computes medians accurately", () => {
  assert.equal(parseViewCount("1.2M views"), 1200000);
  assert.equal(parseViewCount("845K"), 845000);
  assert.equal(parseViewCount("12,340 views"), 12340);
  assert.equal(parseViewCount("2.5B views"), 2500000000);
  assert.equal(parseViewCount("no numbers"), null);
  assert.equal(computeMedian([100, 900, 300]), 300);
  assert.equal(computeMedian([]), 0);
});

test("browser: Chrome executable exists at verified Windows location", () => {
  const chrome = findChromeExecutable();
  assert.ok(chrome && existsSync(chrome), "Installed Google Chrome should be detected");
});

test("browser: launches real Chrome via Playwright against local Shorts fixture and saves project-local screenshot", async () => {
  const html = `<!doctype html><html><body>
    <ytd-rich-item-renderer>
      <a id="video-title" href="/shorts/abc12345678">Why SSDs Slow Down When Full</a>
      <span>1.5M views</span>
      <span>2 hours ago</span>
      <a href="/@BitsLogicTest">@BitsLogicTest</a>
    </ytd-rich-item-renderer>
    <ytd-rich-item-renderer>
      <a id="video-title" href="/shorts/def87654321">How QR Codes Recover Damage</a>
      <span>420K views</span>
      <a href="/@BitsLogicTest">@BitsLogicTest</a>
    </ytd-rich-item-renderer>
    <ytd-rich-item-renderer>
      <a id="video-title" href="/shorts/ghi11112222">Normal Tech Clip</a>
      <span>100K views</span>
      <a href="/@BitsLogicTest">@BitsLogicTest</a>
    </ytd-rich-item-renderer>
  </body></html>`;

  const srv = createServer((_, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;

  const { chromium } = await import("playwright");
  const chrome = findChromeExecutable();
  const testProfile = join(CACHE_DIR, "browser", "test-profile");
  const testShotDir = join(DATA_DIR, "research-shots", "unit-test-browser");
  mkdirSync(testProfile, { recursive: true });
  mkdirSync(testShotDir, { recursive: true });

  let ctx;
  try {
    ctx = await chromium.launchPersistentContext(testProfile, {
      headless: true,
      viewport: { width: 1280, height: 1000 },
      executablePath: chrome || undefined,
    });
    const page = ctx.pages()[0] || await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    const items = await extractYouTubeItemsFromPage(page, 10);
    assert.equal(items.length, 3);
    assert.equal(items[0].title, "Why SSDs Slow Down When Full");
    assert.equal(parseViewCount(items[0].viewsText), 1500000);
    assert.equal(items[0].publishedText, "2 hours ago");
    assert.equal(items[0].channel, "@BitsLogicTest");

    const shotFile = join(testShotDir, "fixture.png");
    await page.screenshot({ path: shotFile });
    assert.ok(existsSync(shotFile), "Screenshot should be saved inside project data/research-shots/");
    assert.ok(existsSync(testProfile), "Profile must stay inside .cache/browser/");
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    srv.close();
    rmSync(testShotDir, { recursive: true, force: true });
    rmSync(testProfile, { recursive: true, force: true });
  }
});

test("browser: collectYouTubeResearch computes outliers without inventing numbers on errors", async () => {
  const testDate = "2099-02-02-browser-test";
  const shotsDir = join(DATA_DIR, "research-shots", testDate);
  try {
    const out = await collectYouTubeResearch({
      date: testDate,
      myChannel: "@OwnTest",
      knownChannels: ["@ChanA"],
      searches: ["why tech works"],
      maxDiscover: 1,
      maxPages: 5,
      outlierMultiple: 3,
      browserLauncher: {
        launchPersistentContext: async () => ({
          pages: () => [{}],
          newPage: async () => ({}),
          close: async () => {},
        }),
      },
      visitFn: async (_page, url, shotPath) => {
        mkdirSync(join(shotPath, ".."), { recursive: true });
        return {
          screenshot: shotPath,
          items: url.includes("@OwnTest")
            ? [{ title: "Our Best", url: "https://youtube.com/shorts/our1", channel: "@OwnTest", viewsText: "500 views", views: 500 }]
            : url.includes("@ChanA")
              ? [
                  { title: "Clip 1", url: "https://youtube.com/shorts/a1", channel: "@ChanA", viewsText: "1000 views", views: 1000 },
                  { title: "Clip 2", url: "https://youtube.com/shorts/a2", channel: "@ChanA", viewsText: "1000 views", views: 1000 },
                  { title: "Viral Clip", url: "https://youtube.com/shorts/a3", channel: "@ChanA", viewsText: "5000 views", views: 5000 },
                ]
              : [
                  { title: "Search Discovery", url: "https://youtube.com/shorts/d1", channel: "@NewChan", viewsText: "100K views", views: 100000 },
                ],
        };
      },
    });
    assert.equal(out.ownShorts.length, 1);
    assert.ok(out.candidateOutliers.some((o) => o.title === "Viral Clip" && o.multiple === 5));
    assert.ok(out.discoveredChecked.some((d) => d.handle === "@NewChan"));

    // Verify channel rotation + search reservation works cleanly with a large multi-channel list
    const visited = [];
    const rot = await collectYouTubeResearch({
      date: testDate,
      myChannel: "@OwnTest",
      knownChannels: ["@C1", "@C2", "@C3", "@C4", "@C5", "@C6"],
      channelsPerRun: 3,
      searches: ["viral ai tech", "innovation 2026"],
      maxDiscover: 1,
      maxPages: 8,
      outlierMultiple: 2.5,
      browserLauncher: {
        launchPersistentContext: async () => ({
          pages: () => [{}],
          newPage: async () => ({}),
          close: async () => {},
        }),
      },
      visitFn: async (_page, url, shotPath) => {
        visited.push(url);
        mkdirSync(join(shotPath, ".."), { recursive: true });
        return { screenshot: shotPath, items: [] };
      },
    });
    assert.equal(rot.channelsChecked.length, 3);
    assert.ok(visited.some((u) => u.includes("search_query=viral")), "trending searches must never be starved by knownChannels");
  } finally {
    rmSync(shotsDir, { recursive: true, force: true });
  }
});

test("browser: a busy YouTube profile falls back to a temporary profile and frees the lock", async () => {
  const profileDir = join(CACHE_DIR, "browser", "youtube-profile");
  const dirs = [];
  const out = await collectChannelCorpusTraining({
    knownChannels: [],
    searches: [],
    maxSearchPages: 0,
    maxChannelsToInspect: 0,
    browserLauncher: {
      launchPersistentContext: async (dir) => {
        dirs.push(dir);
        if (dirs.length === 1) {
          throw new Error("browserType.launchPersistentContext: Target page, context or browser has been closed\n<process did exit: exitCode=21, signal=null>");
        }
        return { pages: () => [{}], newPage: async () => ({}), close: async () => {} };
      },
    },
    visitFn: async () => ({ screenshot: null, items: [] }),
  });
  assert.ok(out, "training must still run");
  assert.equal(dirs[0], profileDir, "tries the shared profile first");
  assert.match(dirs[1], /youtube-profile-tmp-\d+-\d+$/, "then a private temporary profile");
  assert.equal(existsSync(dirs[1]), false, "temporary profile is deleted afterwards");
  assert.equal(existsSync(profileDir + ".lock"), false, "profile lock is released");
});
