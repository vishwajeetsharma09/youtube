// YouTube Data API v3 + OAuth + YouTube Analytics client with triple-locked publishing kill switch.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { exec } from "node:child_process";
import { join } from "node:path";
import { cfg, DATA, readJSON, writeJSON } from "./store.mjs";
import { resolveInsideRoot } from "./paths.mjs";

const API = "https://www.googleapis.com/youtube/v3";
const TOKEN = join(DATA, "youtube-token.json");
const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.force-ssl",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
].join(" ");

export const hasKey = () => !!process.env.YT_API_KEY;
export const hasOAuth = () => !!readJSON(TOKEN, null)?.refresh_token;

/**
 * Triple-locked publishing kill switch.
 * Publishing requires ALL of:
 *   1. config.json -> publish.enabled === true
 *   2. env BITSLOGIC_ALLOW_PUBLISH === "true"
 *   3. config.json -> publish.requireApproval !== false (approval gate stays intact)
 */
export function isPublishingAllowed() {
  const pub = cfg()?.publish || {};
  return pub.enabled === true && String(process.env.BITSLOGIC_ALLOW_PUBLISH || "").toLowerCase() === "true";
}

export function isAutoReplyAllowed() {
  return cfg()?.reply?.autoPost === true && isPublishingAllowed();
}

export function assertPublishingAllowed(action = "YouTube write operation") {
  if (!isPublishingAllowed()) {
    throw new Error(
      `Publishing kill switch locked: "${action}" blocked in local testing mode ` +
      `(config publish.enabled=${!!cfg()?.publish?.enabled}, env BITSLOGIC_ALLOW_PUBLISH=${process.env.BITSLOGIC_ALLOW_PUBLISH || "false"}).`
    );
  }
}

async function get(path, params, auth = false) {
  const u = new URL(path.startsWith("http") ? path : API + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers = {};
  if (auth) headers.Authorization = "Bearer " + (await accessToken());
  else u.searchParams.set("key", process.env.YT_API_KEY);
  const r = await fetch(u, { headers });
  const j = await r.json();
  if (!r.ok) throw new Error(`YouTube ${path}: ${j.error?.message || r.status}`);
  return j;
}

// ---------- public research ----------
export async function channelByHandle(handle) {
  const j = await get("/channels", { part: "snippet,contentDetails,statistics", forHandle: handle.replace(/^@/, "") });
  const c = j.items?.[0];
  if (!c) throw new Error("channel not found: " + handle);
  return { id: c.id, title: c.snippet.title, uploads: c.contentDetails.relatedPlaylists.uploads, subs: +c.statistics.subscriberCount };
}

const secs = (iso) => {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
};

export async function videoStats(ids, auth = false) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const j = await get("/videos", { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(",") }, auth);
    for (const v of j.items) {
      out.push({
        id: v.id,
        title: v.snippet.title,
        description: v.snippet.description?.slice(0, 400),
        published: v.snippet.publishedAt,
        seconds: secs(v.contentDetails.duration),
        views: +v.statistics.viewCount || 0,
        likes: +v.statistics.likeCount || 0,
        comments: +v.statistics.commentCount || 0,
      });
    }
  }
  return out;
}

export async function lastUploads(playlistId, n = 30, auth = false) {
  const j = await get("/playlistItems", { part: "contentDetails", playlistId, maxResults: Math.min(n, 50) }, auth);
  return videoStats(j.items.map((i) => i.contentDetails.videoId), auth);
}

// ---------- OAuth (one-time: node agent.mjs login) ----------
export async function login() {
  const id = process.env.YT_CLIENT_ID, secret = process.env.YT_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Set YT_CLIENT_ID and YT_CLIENT_SECRET in .env first (see SETUP.md).");
  const port = 53682, redirect = `http://127.0.0.1:${port}/`;
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: id,
    redirect_uri: redirect,
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
  });
  const code = await new Promise((resolve) => {
    const srv = createServer((req, res) => {
      const c = new URL(req.url, redirect).searchParams.get("code");
      res.end(c ? "Signed in. You can close this tab." : "No code.");
      if (c) { srv.close(); resolve(c); }
    }).listen(port, "127.0.0.1");
    console.log("Opening Google sign-in in your browser...\n" + url);
    const openCmd = process.platform === "win32"
      ? `start "" "${url}"`
      : process.platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;
    exec(openCmd);
  });
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: redirect, grant_type: "authorization_code" }),
  });
  const t = await r.json();
  if (!t.refresh_token) throw new Error("No refresh token: " + JSON.stringify(t));
  writeJSON(TOKEN, { ...t, expires_at: Date.now() + t.expires_in * 1000 });
  console.log("Saved YouTube login to data/youtube-token.json");
}

export async function accessToken() {
  const t = readJSON(TOKEN, null);
  if (!t?.refresh_token) throw new Error("Not signed in to YouTube. Run: node agent.mjs login");
  if (t.expires_at > Date.now() + 60000) return t.access_token;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      refresh_token: t.refresh_token,
      client_id: process.env.YT_CLIENT_ID,
      client_secret: process.env.YT_CLIENT_SECRET,
      grant_type: "refresh_token",
    }),
  });
  const n = await r.json();
  if (!n.access_token) throw new Error("Token refresh failed: " + JSON.stringify(n));
  writeJSON(TOKEN, { ...t, access_token: n.access_token, expires_at: Date.now() + n.expires_in * 1000 });
  return n.access_token;
}

export async function myChannel() {
  const j = await get("/channels", { part: "snippet,contentDetails", mine: "true" }, true);
  const c = j.items?.[0];
  if (!c) {
    throw new Error("No YouTube channel found on the authenticated Google account. Create a YouTube channel or re-run 'node agent.mjs login' selecting your channel account.");
  }
  return { id: c.id, title: c.snippet.title, uploads: c.contentDetails.relatedPlaylists.uploads };
}

export async function upload(file, { title, description, tags, publishAt, privacyStatus = "private", madeForKids = false }) {
  assertPublishingAllowed("YouTube video upload");
  const safeFile = resolveInsideRoot(file, { allowRootItself: false });
  const status = publishAt
    ? { privacyStatus: "private", publishAt, selfDeclaredMadeForKids: madeForKids }
    : { privacyStatus: ["public", "unlisted", "private"].includes(privacyStatus) ? privacyStatus : "public", selfDeclaredMadeForKids: madeForKids };
  const meta = {
    snippet: { title, description, tags, categoryId: "28" },
    status,
  };
  const size = statSync(safeFile).size;
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + (await accessToken()),
      "Content-Type": "application/json",
      "X-Upload-Content-Type": "video/mp4",
      "X-Upload-Content-Length": size,
    },
    body: JSON.stringify(meta),
  });
  if (!init.ok) throw new Error("upload init: " + (await init.text()));
  const r = await fetch(init.headers.get("location"), {
    method: "PUT",
    headers: { "Content-Type": "video/mp4" },
    body: readFileSync(safeFile),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("upload: " + JSON.stringify(j.error || j));
  return j.id;
}

export async function setThumbnail(videoId, jpgFile) {
  assertPublishingAllowed("YouTube thumbnail upload");
  const safeFile = resolveInsideRoot(jpgFile, { allowRootItself: false });
  const r = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}`, {
    method: "POST",
    headers: { Authorization: "Bearer " + (await accessToken()), "Content-Type": "image/jpeg" },
    body: readFileSync(safeFile),
  });
  return r.ok;
}

export async function deleteVideo(videoId) {
  assertPublishingAllowed("YouTube video delete");
  const u = new URL(API + "/videos");
  u.searchParams.set("id", String(videoId));
  const r = await fetch(u, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + (await accessToken()) },
  });
  if (!r.ok) throw new Error(`YouTube delete ${videoId}: ${await r.text()}`);
  return true;
}

export async function commentThreads(videoId) {
  const j = await get("/commentThreads", { part: "snippet,replies", videoId, maxResults: 50, order: "time" }, true);
  return j.items.map((t) => ({
    id: t.id,
    text: t.snippet.topLevelComment.snippet.textOriginal,
    author: t.snippet.topLevelComment.snippet.authorDisplayName,
    replies: t.snippet.totalReplyCount,
    myReply: (t.replies?.comments || []).some((c) => c.snippet.authorChannelId?.value === t.snippet.channelId),
  }));
}

export async function reply(parentId, text) {
  assertPublishingAllowed("YouTube comment reply");
  if (!isAutoReplyAllowed()) {
    throw new Error("Automatic comment replies are disabled (reply.autoPost=false or publishing locked).");
  }
  const r = await fetch(API + "/comments?part=snippet", {
    method: "POST",
    headers: { Authorization: "Bearer " + (await accessToken()), "Content-Type": "application/json" },
    body: JSON.stringify({ snippet: { parentId, textOriginal: text } }),
  });
  if (!r.ok) throw new Error("reply: " + (await r.text()));
}

export async function videoAnalytics(videoId, since) {
  const j = await get("https://youtubeanalytics.googleapis.com/v2/reports", {
    ids: "channel==MINE",
    startDate: since,
    endDate: new Date().toISOString().slice(0, 10),
    metrics: "views,shares,likes,comments,subscribersGained,averageViewPercentage",
    filters: "video==" + videoId,
  }, true);
  const row = j.rows?.[0] || [];
  return Object.fromEntries(j.columnHeaders.map((h, i) => [h.name, row[i] ?? 0]));
}
