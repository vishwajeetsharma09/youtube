// Inspect pronunciation phonemes for an episode via local phonemizer package.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { phonemize } from "phonemizer";
import { TECH_SHORTS_DIR, resolveInsideRoot } from "./paths.mjs";

const ep = process.argv[2] || "e01";
const scriptsFile = resolveInsideRoot(join(TECH_SHORTS_DIR, "src", "scripts.json"), { requireSubdir: "tech-shorts" });
const scripts = JSON.parse(readFileSync(scriptsFile, "utf8"));
const entry = scripts[ep];
if (!entry) throw new Error(`Episode ${ep} not found in src/scripts.json`);

for (let i = 0; i < entry.lines.length; i++) {
  const spoken = entry.lines[i].replace(/\[([^|\]]+)\|[^\]]+\]/g, "$1");
  const p = await phonemize(spoken, "en-us");
  console.log(`${i}: ${spoken}\n   /${p.join(" ")}/`);
}
