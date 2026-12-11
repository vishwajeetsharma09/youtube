# Security, Project-Local Dependencies, Testing & Troubleshooting

## Single-Folder Path Containment (`lib/paths.mjs`)

Every project write, copy, delete, and media read validates paths through `resolveInsideRoot()`, `assertSafeWritePath()`, and `assertSafeDeletePath()`:
- Rejects `..` traversal, external absolute paths, UNC network shares (`\\...`), mismatched drive letters, Windows drive-relative paths (`C:foo`), null bytes, and URL schemes.
- Walks directory components via `lstatSync()` and `realpathSync()` to block symlinks and Windows NTFS junctions escaping the root.
- Protects core files (`agent.mjs`, `agents.mjs`, `lib/`, `prompts/`, `.agents/`, `.git/`) from deletion.

Project caches and downloads remain inside the root via `.npmrc` (`cache=.cache/npm`), `PLAYWRIGHT_BROWSERS_PATH=.cache/playwright`, `TEMP`/`TMP` -> `temp/`, and `env.cacheDir` -> `.cache/tools/kokoro-models/`.

## Antigravity Permission Profiles (`.agents/hooks.json`)

Headless calls inject `BITSLOGIC_AGENT_PROFILE` (`textOnly`, `factcheck`, `videoBuild`, `frameCheck`), enforced both by `--settings` `permissions.deny` and `.agents/guards/pretool-guard.mjs`:
- `textOnly`: Denies all tools (`run_command`, file writes/edits, MCP).
- `factcheck`: Permits `search_web` only.
- `videoBuild`: `--mode accept-edits` scoped strictly to `tech-shorts/src/`, `tech-shorts/out/`, and `tech-shorts/scripts/make-audio.mjs`, with an explicit `run_command` allowlist (`node scripts/...`, `npx tsc --noEmit`, `npx remotion ...`) and chained-shell rejection.
- `frameCheck`: Scoped strictly to `tech-shorts/src/ep/<episode>.tsx` (plus `src/scripts.json` only when `allowScriptEdit` is enabled during `applyEdit`).
- When `BITSLOGIC_AGENT_PROFILE` is unset (interactive Antigravity IDE/GUI development), the hook passes through `{}` so normal developer editing works unimpeded.

**Residual Limitation:** A `PreToolUse` command allowlist cannot inspect arbitrary code inside an allowed script if that script were itself modified; therefore `make-voice.mjs`, `sheet.mjs`, `render.mjs`, `package.json`, and `.agents/` are write-locked against agent edits.

## Triple-Locked Local Testing Mode

Publishing, automated replies, and Windows Task Scheduler remain locked off by default:
1. `config.json`: `publish.enabled = false`, `publish.requireApproval = true`, `reply.autoPost = false`.
2. `.env`: `BITSLOGIC_ALLOW_PUBLISH=false`.
3. Runtime checks in `lib/youtube.mjs`, `agents.mjs`, and `agent.mjs` block `yt.upload()`, `yt.setThumbnail()`, `yt.reply()`, and `schtasks`. Approved episodes emit local upload packs in `tech-shorts/out/upload-queue/`.

## Configuration & Testing

Run the full zero-quota test suite:
```powershell
npm test
```
Run bounded real Antigravity smoke tests:
```powershell
$env:BITSLOGIC_RUN_LIVE_AGY="1"
node --test tests/integration-agy.test.mjs
```

## Troubleshooting

- **`agy` fails with invalid model:** Verify `config.json -> models` entries appear in `agy models` (`gemini-4-hydrogen-low|medium|high|xhigh`).
- **Remotion / Chrome errors:** Ensure Google Chrome exists at `C:\Program Files\Google\Chrome\Application\chrome.exe` and `temp/` is writable.
- **Kokoro TTS first-run delay:** First voice generation downloads quantized ONNX weights (~90 MB) into `.cache/tools/kokoro-models/`; subsequent runs use the local cache offline.
- **No YouTube credentials:** Leave `.env` blank; the pipeline operates in local browser research + folder approval (`outputs/videos/`) + local upload-pack mode automatically.
