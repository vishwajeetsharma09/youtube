# BitsLogicReelAutomation — Architecture & Agent Execution

## Overview

BitsLogicReelAutomation is a self-contained, single-folder Node.js ESM automation pipeline running exclusively inside:

```text
<project-root> (single self-contained folder)
```

Every AI stage executes through the local **Antigravity CLI (`agy`)** using your authenticated Antigravity Pro / Google AI Pro subscription. No other LLM CLI, SDK, or API key is used.

## Pipeline Architecture (14 Stages)

```text
node agent.mjs run
  ├─ 1. Research      (lib/research-browser.mjs Chrome Playwright -> Antigravity textOnly scoring)
  ├─ 2. Hooks         (prompts/hooks.md -> data/hook-bank.json & data/content-map.json)
  ├─ 3. Strategy      (prompts/strategy.md -> picks today's topic)
  ├─ 4. Script        (prompts/script.md -> 12-16 line loop script)
  ├─ 5. Fact Check    (prompts/factcheck.md -> Antigravity search_web verification, <=2 rewrites)
  ├─ 6. Style         (deterministic A/B rotation: box-world / neon / chapters)
  ├─ 7. Video         (Antigravity videoBuild inside ./tech-shorts -> voice, audio, scenes, sheet)
  ├─ 8. Frame Check   (fresh Antigravity frameCheck session inspects sheet -> fixes -> MP4 render)
  ├─ 9. Cover+Caption (prompts/caption.md -> metadata + Remotion still JPG)
  ├─ 10. Approval     (Folder gate outputs/videos/<ep>-APPROVE.txt or Dashboard)
  └─ 11. Publish      (Triple-locked kill switch -> local upload pack in tech-shorts/out/upload-queue/)

node agent.mjs tick
  ├─ Resumes approved runs pending publish
  ├─ 12. Replies      (prompts/reply.md -> drafts in data/reply-drafts.json; autoPost locked off)
  ├─ 13. Analytics    (Day +3 check via YouTube Analytics or data/channel-stats.json)
  └─ 14. Remix/Lesson (Hit >=3x -> 3 remix hooks; Flop <=0.5x -> rule in data/lessons.json)
```

## Deterministic vs AI Stages

- **Deterministic Node.js:** `style`, `approval`, `publish` scheduling/packaging, `analytics` metric calculations, Playwright YouTube DOM extraction (`lib/research-browser.mjs`), and `seed()`.
- **Antigravity `ask()`:** `research` outlier classification, `hooks`, `strategy`, `script`, `factcheck` (`search_web`), `cover`, `reply`, `remix`, `lesson`.
- **Antigravity `work()`:** `video`, `framecheck`, and `applyEdit` inside `./tech-shorts`.

## State & Resume Model

- Daily run state persists in `data/runs/YYYY-MM-DD.json` (`done[]`, `current`, `failed`, `log[]`, `usage`).
- Re-running `node agent.mjs run` automatically skips already completed stages in `s.done`.
- Collections persist in `data/hook-bank.json`, `data/content-map.json`, `data/lessons.json`, `data/posted.json`, `data/reply-drafts.json`, `data/discovered-channels.json`, and `data/channel-stats.json`.
