> **Active runtime:** every AI step runs on agy. Current models: `gemini-4-hydrogen-high` for every stage; effort is capped at `high` (`-xhigh` model names are lowered to `-high`).

# Antigravity CLI Runtime & Model Configuration

## Runtime Adapter (`lib/llm.mjs`)

`lib/llm.mjs` discovers `agy.exe` (via `BITSLOGIC_AGY_BIN`, `%USERPROFILE%\.gemini\bin\agy.exe`, or `where.exe agy`) and spawns it with `shell: false` and `windowsHide: true`:

```text
agy.exe --input-format stream-json --output-format stream-json --model <id> [--effort <lvl>] [--disable-slash-commands] [--mode accept-edits] --settings <json> --print-timeout <dur> [--json-schema <temp/schema-uuid.json>]
```

Prompts are sent over `stdin` as NDJSON:

```json
{"event":"user","message":{"content":"<system_instructions>...</system_instructions>\n\n<prompt>"}}
```

### Why `stream-json` Stdin?
1. Eliminates Windows `cmd.exe` quoting corruption and `8,191`-character CLI truncation limits.
2. Supports `--json-schema` via temporary schema files written strictly inside `temp/` and deleted in `finally`.
3. Streams structured `init`, `step_update`, and `result` events cleanly separated from `stderr`.
4. Supports multi-turn conversation reuse via `--conversation <id>` (used between `script` and `factcheck` rewrite rounds, while keeping `video` and `framecheck` strictly isolated).

## Verified Models (`config.json`)

Verified via `agy models` on Antigravity CLI `1.5.21`:
- `gemini-4-hydrogen-low`
- `gemini-4-hydrogen-medium` (`text`, `research`)
- `gemini-4-hydrogen-high` (`factcheck`, `video`, `framecheck`)
- `gemini-4-hydrogen-xhigh`: not used (effort is capped at high; lib/llm.mjs maps it to gemini-4-hydrogen-high)

Any model that `agy models` does not list is rejected immediately by `validateModel()`.

## Usage & Telemetry

Every `ask()` and `work()` invocation parses `result.usage` (`input_tokens`, `output_tokens`, `thinking_tokens`, `cache_read_tokens`, `total_tokens`) and `result.duration_seconds`, aggregating totals per run (`s.usage`) and writing runtime diagnostics to `logs/agy-runtime.log`.
