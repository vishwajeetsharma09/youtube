# Video Engine, Browser Research & Local Dashboard

## Self-Contained Video Engine (`./tech-shorts`)

Because the external `../tech-shorts` repository is unavailable publicly, a complete self-contained Remotion + Kokoro TTS engine lives inside `./tech-shorts/`:

- **Voice Generation (`scripts/make-voice.mjs`):** Uses local `kokoro-js` (`af_heart`, `onnx-community/Kokoro-82M-v1.0-ONNX` quantized `q8`), caching model weights strictly inside `.cache/tools/kokoro-models/` on Node.js `v26.7.0`. Parses `[spoken|SHOWN]` markup and emits 24 kHz mono PCM WAV (`public/audio/<ep>-voice.wav`) plus word-level timings (`src/timing/<ep>.json`).
- **Audio Mixing (`scripts/make-audio.mjs`):** Synthesizes deterministic mood-based ambient audio (`MOODS` dictionary by episode seed/BPM/rootHz) and mixes it under the voiceover via local `ffmpeg-static` into `public/audio/<ep>-mix.wav` (mirrored to `outputs/audio/`).
- **Compositions (`src/lib/SceneShell.tsx`, `src/ep/*.tsx`):** 1080x1920 @ 60 FPS vertical scenes supporting `box-world`, `neon`, `progress`, and `chapters` experiment flags. Art stays above `y = 1380`; word-synced animated captions render in `y = 1420..1750`.
- **Contact Sheet (`scripts/sheet.mjs`):** Renders 36 evenly spaced Remotion still frames and composites a labeled 6x6 review grid via `sharp` to `tech-shorts/out/review/<ep>.jpg` (mirrored to `outputs/contact-sheets/`).
- **MP4 Render (`scripts/render.mjs`):** Renders H.264 MP4 via Remotion + installed Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) to `tech-shorts/out/<ep>-<slug>.mp4` (mirrored to `outputs/videos/`).

## Direct Playwright Browser Research (`lib/research-browser.mjs`)

- Launches installed Google Chrome directly via project-local `playwright` (no `@playwright/mcp`, no global Antigravity MCP changes).
- Isolates Chrome profile data in `.cache/browser/youtube-profile/` and downloads in `temp/downloads/`.
- Extracts Shorts titles, URLs, and view counts deterministically from DOM, captures PNG screenshots inside `data/research-shots/<date>/`, computes channel medians in Node.js, and passes raw candidates inside `<untrusted_data>` tags to Antigravity (`textOnly`) strictly for `onTopic` filtering and discovery ranking. View counts are re-grounded against the DOM extraction so the model can never alter numbers.

## Local Dashboard (`http://127.0.0.1:4778`)

Launch with:
```powershell
node agent.mjs dashboard
```
Displays all 14 nodes, live run logs, Antigravity token/duration telemetry, Local-Only safety status, screenshots, contact sheets, MP4 previews, and one-click local approval. Media endpoints only serve validated paths inside `tech-shorts/out/`, `data/`, and `outputs/`.
