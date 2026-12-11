<div align="center">

![Bitsnlogic Content Agent](assets/banner.svg)

<br/>

[![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&duration=3000&pause=1000&color=38BDF8&center=true&vCenter=true&width=720&lines=Research+Outliers+%E2%86%92+Extract+Hooks+%E2%86%92+Write+%26+Fact-Check+Script;Build+Video+%E2%86%92+Inspect+Frames+%E2%86%92+Approve+Locally+or+Telegram;Local+Testing+Lock+%E2%86%92+Reply+Drafts+%E2%86%92+Learn+from+Analytics)](https://git.io/typing-svg)

<br/>

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Antigravity CLI](https://img.shields.io/badge/Antigravity_CLI-agy_Runtime-38BDF8?style=for-the-badge&logo=google&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-Chrome_Research-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![Remotion](https://img.shields.io/badge/Remotion-Local_Video_Engine-818CF8?style=for-the-badge&logo=react&logoColor=white)
![YouTube API](https://img.shields.io/badge/YouTube-Data_%26_Analytics_API-FF0000?style=for-the-badge&logo=youtube&logoColor=white)

</div>

---

## Overview

**Bitsnlogic Content Agent** is a single-folder, self-contained YouTube Shorts creation pipeline powered exclusively by **Google Antigravity CLI (`agy`)**, **Node.js**, **direct Playwright Chrome automation**, and a project-local **Remotion + Kokoro TTS** video engine (`./tech-shorts`).

No other LLM CLI, SDK, or API key is used. All dependencies, caches, browser profiles, temporary files, generated media, logs, and reports stay inside `BitsLogicReelAutomation/`.

> **Documentation:** See [`SETUP.md`](SETUP.md) and [`docs/`](docs/ARCHITECTURE.md) for setup, security profiles, and troubleshooting. [`WORKFLOW_SETUP_GUIDE.pdf`](WORKFLOW_SETUP_GUIDE.pdf) is retained as historical workflow reference.

---

## Pipeline Stages (All 14 Agents)

| # | Agent | What It Does | Runtime / Tooling |
|---|-------|--------------|-------------------|
| 1 | **Research** | Direct Playwright Chrome extracts Shorts metadata & screenshots (or `YT_API_KEY` mode); Antigravity scores niche relevance. | Chrome + Playwright / `agy` |
| 2 | **Hooks** | Extracts reusable opening hook patterns into `data/hook-bank.json`. | `agy` (`textOnly`) |
| 3 | **Strategy** | Reviews `data/content-map.json`, `data/lessons.json`, and outliers to pick today's topic. | `agy` (`textOnly`) |
| 4 | **Script** | Writes a 12–16 line loop script (170–210 words) around a proven hook. | `agy` (`textOnly`) |
| 5 | **Fact Check** | Uses `search_web` in headless Antigravity; major issues send the script back for up to 2 rewrites. | `agy` (`factcheck`) |
| 6 | **Style** | Deterministic A/B rotation across `box-world`, `box-world neon`, and `box-world chapters`. | Deterministic (`config.json`) |
| 7 | **Video** | Runs Antigravity (`videoBuild`) inside `./tech-shorts` to synthesize Kokoro voice (`af_heart`), ambient audio, TSX scenes, and a 36-frame contact sheet. | `./tech-shorts` + `agy` |
| 8 | **Frame Check** | Uses a fresh Antigravity (`frameCheck`) session to inspect `out/review/<ep>.jpg`, fix broken scenes, and render the MP4. | `./tech-shorts` + `agy` |
| 9 | **Cover & Caption** | Generates title, description, tags, pinned comment, and extracts a cover JPG via Remotion. | `agy` (`textOnly`) + Remotion |
| 10 | **Approval** | Writes `outputs/videos/<ep>-APPROVE.txt` alongside rendered MP4 for folder/dashboard approval. | Local Folder / UI |
| 11 | **Publish** | **Triple-locked in local testing mode:** saves upload packs to `tech-shorts/out/upload-queue/` without uploading. | Local Pack / YouTube OAuth |
| 12 | **Reply** | Drafts replies in your voice to `data/reply-drafts.json` (`autoPost: false` locked). | `agy` (`textOnly`) |
| 13 | **Analytics** | Evaluates views/metrics 3 days after `postAt` vs. channel median. | YouTube Analytics / Local Stats |
| 14 | **Lesson / Remix** | Hits (`>= 3x`) generate 3 remix hooks; flops (`<= 0.5x`) record a rule in `data/lessons.json`. | `agy` (`textOnly`) |

---

## Prerequisites & Local Setup

- **Windows 11**, **Node.js `20+`** (verified on `v26.7.0`), **Google Chrome**
- **Antigravity CLI (`agy`)** authenticated via your Antigravity / Google AI Pro account (`agy models` showing `gemini-4-hydrogen-*`)

```powershell
# Inside BitsLogicReelAutomation/
npm install
cd tech-shorts
npm install
cd ..
node agent.mjs status
```

All npm caches stay in `.cache/npm/`, Playwright profiles in `.cache/browser/`, Kokoro TTS models in `.cache/tools/`, and temporary files in `temp/`.

---

## CLI Commands

| Command | Description |
|---------|-------------|
| `node agent.mjs dashboard` | Launch local node-graph UI at `http://127.0.0.1:4777` |
| `node agent.mjs status` | Check Antigravity CLI, safety locks, video engine, and keys |
| `node agent.mjs plan` | Run `research` → `style` only (no video render) |
| `node agent.mjs run` | Run full local pipeline (resumes automatically) |
| `node agent.mjs step <name>` | Re-run a single stage (`research`, `script`, `video`, `framecheck`, `cover`, `publish`, etc.) |
| `node agent.mjs approve <eNN>` | Approve an episode locally |
| `node agent.mjs tick` | Process pending approvals (produces local upload pack while locked), reply drafts, and analytics |
| `npm test` | Run automated unit, security, browser, video, dashboard, and integration tests |

---

## Safety Locks (Local Testing Mode Active by Default)

- `config.json`: `publish.enabled = false`, `publish.requireApproval = true`, `reply.autoPost = false`
- `.env`: `BITSLOGIC_ALLOW_PUBLISH=false`
- YouTube uploads, automatic comment posting, and `node agent.mjs schedule` (Windows Task Scheduler) are blocked until explicitly unlocked.
# youtube_automation
