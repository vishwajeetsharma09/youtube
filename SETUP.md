# Bitsnlogic Content Agent — Setup Guide

This project runs on **Antigravity CLI (`agy`)**, **Node.js**, **Google Chrome (Playwright)**, and the project-local **`./tech-shorts`** Remotion + Kokoro TTS engine inside your project folder (`<project-root>`).

## 0. LLM Runtime: Antigravity (agy) only

Every AI step runs through the Antigravity CLI (`lib/llm.mjs`), billed to the agy login on this PC (`agy usage` shows the remaining quota).

- **Models:** `gemini-4-hydrogen-high` for every stage (`agy models` lists what your login can use).
- **Effort:** never above `high` (`xhigh`/`max` efforts and `-xhigh` model names are lowered to `high`).
- Setup: install agy, run it once and log in. `node agent.mjs status` shows the binary in use (`%USERPROFILE%.geminiinagy.exe` is preferred, then `%LOCALAPPDATA%agyinagy.exe`, then PATH).
- Headless agy runs get strict per-profile tool permissions and go through the `.agents/guards/pretool-guard.mjs` allowlist.

## 1. Local Installation (Single-Folder)

All caches and dependencies are constrained inside the project root via `.npmrc`, `.env`, and `lib/paths.mjs`:

```powershell
cd <project-root>
npm install
cd tech-shorts
npm install
cd ..
```

Verify environment readiness:

```powershell
agy --version
node agent.mjs status
```

## 2. Configuration (`config.json` & `.env`)

- **Models (`config.json -> models`):** `gemini-4-hydrogen-high` for every stage at effort `high`.
- **Effort cap:** `lib/llm.mjs` never runs above `high`. `xhigh`/`max` are lowered to `high`, and an unset effort is sent as `high` rather than left to the CLI default.
- **Video Engine (`config.json -> video.project`):** Configured as `./tech-shorts` (no `../` sibling directories).
- **Local Safety Locks (Default):**
  - `publish.enabled: false` and `BITSLOGIC_ALLOW_PUBLISH=false`
  - `publish.requireApproval: true`
  - `reply.autoPost: false`

## 3. Optional External Credentials (`.env`)

All external keys are optional; missing keys activate local fallbacks:

1. **YouTube (`YT_API_KEY`, `YT_CLIENT_ID`, `YT_CLIENT_SECRET`):**
   - Enable **YouTube Data API v3** and **YouTube Analytics API** in Google Cloud Console.
   - Add OAuth Desktop Client credentials to `.env` and run `node agent.mjs login` (token saves to `data/youtube-token.json`).
   - Note: Unverified Google Cloud projects keep API uploads locked to Private until completing the YouTube API Audit.
2. **Folder Approval (`outputs/videos/`):**
   - Each generated video saves to `outputs/videos/<ep>-<slug>.mp4` alongside `outputs/videos/<ep>-APPROVE.txt`.
   - Watch the video, then edit `PENDING` to `APPROVED` (or rename to `<ep>-APPROVED.txt`, run `node agent.mjs approve <ep>`, or click **Approve** in the dashboard).

## 4. Running & Testing

```powershell
# Run full automated test suite (mock CLIs, zero AI quota). Don't run it while a dashboard Run is active:
# some tests temporarily rewrite today's run file, data/posted.json and tech-shorts/src/scripts.json.
npm test

# Start local dashboard at http://127.0.0.1:4777
node agent.mjs dashboard

# Run Research -> Style dry test with agy + Chrome
node agent.mjs plan

# Run full local pipeline (builds video in ./tech-shorts and outputs/)
node agent.mjs run
```

When you later choose to enable live YouTube publishing, set `publish.enabled: true` in `config.json` and `BITSLOGIC_ALLOW_PUBLISH=true` in `.env` (and `BITSLOGIC_ALLOW_SCHEDULE=true` if registering Task Scheduler).
