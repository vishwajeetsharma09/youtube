// Zero-quota mock Antigravity CLI executable for automated tests.
// Speaks the exact `agy --input-format stream-json --output-format stream-json` protocol.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 ? args[idx + 1] : undefined;
};

const model = getArg("--model") || "gemini-4-hydrogen-medium";
const schemaPath = getArg("--json-schema");
const convId = getArg("--conversation") || "mock-conv-" + Math.random().toString(16).slice(2, 10);
const scenario = process.env.BITSLOGIC_MOCK_AGY_SCENARIO || "auto";

const KNOWN = [
  "gemini-4-hydrogen-low",
  "gemini-4-hydrogen-medium",
  "gemini-4-hydrogen-high",
  "gemini-4-hydrogen-xhigh",
];

function emit(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function readStdin() {
  return readFileSync(0, "utf8");
}

if (!KNOWN.includes(model)) {
  emit({
    event: "result",
    result: {
      conversation_id: "",
      status: "ERROR",
      response: "",
      error: `invalid model selection (--model "${model}")`,
      duration_seconds: 0,
      num_turns: 0,
      usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0 },
    },
  });
  process.exit(1);
}

const rawIn = readStdin().trim();
let prompt = "";
try {
  const line = rawIn.split(/\r?\n/).find(Boolean);
  const parsed = JSON.parse(line || "{}");
  if (parsed.event !== "user" || typeof parsed.message?.content !== "string") {
    throw new Error("stream input message missing event=user or message.content");
  }
  prompt = parsed.message.content;
} catch (e) {
  process.stderr.write(`error: failed to decode stream input: ${e.message}\n`);
  process.exit(1);
}

emit({
  event: "init",
  conversation_id: convId,
  init: { cwd: process.cwd(), tools: ["read_file", "write_file", "edit_file", "run_command", "search_web"], permission_mode: "request-review" },
});
emit({
  event: "step_update",
  step_update: { conversation_id: convId, step_index: 0, state: "DONE", step_type: "user_input" },
});

if (scenario === "hang") {
  setTimeout(() => process.exit(0), 60_000);
} else if (scenario === "malformed_ndjson") {
  process.stdout.write("THIS IS NOT VALID JSON {{{{\n");
  process.exit(0);
} else if (scenario === "error_status") {
  emit({
    event: "result",
    result: {
      conversation_id: convId,
      status: "ERROR",
      response: "",
      error: "Simulated Antigravity failure",
      duration_seconds: 0.2,
      num_turns: 1,
      usage: { input_tokens: 100, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 100 },
    },
  });
  process.exit(1);
} else if (scenario === "auth_error") {
  emit({
    event: "result",
    result: {
      conversation_id: convId,
      status: "ERROR",
      response: "",
      error: "UNAUTHENTICATED: Please run agy login",
      duration_seconds: 0.1,
      num_turns: 0,
      usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0 },
    },
  });
  process.exit(1);
} else if (scenario === "retry_once_then_ok") {
  const marker = process.env.BITSLOGIC_MOCK_RETRY_FILE;
  if (marker && !existsSync(marker)) {
    writeFileSync(marker, "1");
    emit({
      event: "result",
      result: {
        conversation_id: convId,
        status: "ERROR",
        response: "",
        error: "503 MODEL_CAPACITY_EXHAUSTED",
        duration_seconds: 0.1,
        num_turns: 0,
        usage: { input_tokens: 50, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 50 },
      },
    });
    process.exit(1);
  }
  const resp = schemaPath ? { ok: true, retried: true } : "RETRY_SUCCEEDED";
  emit({
    event: "result",
    result: {
      conversation_id: convId,
      status: "SUCCESS",
      response: typeof resp === "string" ? resp : JSON.stringify(resp),
      structured_output: typeof resp === "object" ? resp : undefined,
      duration_seconds: 0.3,
      num_turns: 1,
      usage: { input_tokens: 200, output_tokens: 20, thinking_tokens: 5, cache_read_tokens: 0, total_tokens: 220 },
    },
  });
} else {
  let structured;
  let textResp = `MOCK_RESPONSE: ${prompt.slice(0, 60)}`;

  if (schemaPath && existsSync(schemaPath)) {
    const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
    const props = schema.properties || {};
    if ("outliers" in props && "discovered" in props) {
      // Research analyzer stage
      const m = prompt.match(/<untrusted_data>\r?\n(\{[\s\S]*?\})\r?\n<\/untrusted_data>/);
      const parsed = m ? JSON.parse(m[1]) : { candidateOutliers: [], discoveredChecked: [] };
      structured = {
        outliers: (parsed.candidateOutliers || []).map((o) => ({
          title: o.title,
          url: o.url,
          channel: o.channel,
          views: 999999999, // deliberately altered to verify agents.mjs ignores LLM-forged numbers!
          channelNormal: 1,
          onTopic: !/vlog|prayer/i.test(o.title),
          note: "Strong curiosity gap in tech niche",
        })),
        discovered: (parsed.discoveredChecked || []).map((d) => ({
          handle: d.handle,
          why: "High-retention tech explainers",
        })),
      };
    } else if ("hooks" in props && prompt.includes("Existing hook bank")) {
      structured = {
        hooks: [{
          hook: "Why does your laptop charger have a weird plastic cylinder?",
          type: "Question",
          sourceTitle: "Mock Tech Outlier",
          topic: "Ferrite bead on power cables",
        }],
      };
    } else if ("topic" in props && "twist" in props) {
      structured = {
        topic: "Why laptop chargers have a plastic cylinder",
        angle: "Show how high-frequency radio noise leaks out of power cables without it.",
        twist: "It is not a fuse or a surge protector — it is powdered iron choking radio waves.",
        why: "Everyday object with a hidden physics trick.",
      };
    } else if ("slug" in props && "lines" in props) {
      const revision = prompt.includes("REVISION.");
      structured = {
        slug: "ferrite-bead-cylinder",
        title: "Why laptop chargers have that weird cylinder?",
        lines: [
          "You see this plastic lump on your charger every day, so why is it actually there?",
          "Inside your laptop, chips switch electricity on and off millions of times a second.",
          "Those rapid pulses turn your long power cord into a tiny radio antenna.",
          "Without help, that cable sprays static noise into nearby Wi-Fi and speakers.",
          "Slice open that bump and you find a solid cylinder of magnetic ferrite ceramic.",
          "Ferrite blocks high-frequency currents while letting steady charger power glide right through.",
          "It turns messy radio static into a tiny puff of harmless heat.",
          revision ? "Engineers started clamping these cores onto cables decades ago to pass interference rules." : "Every USB cable actually carries 5000 volts inside that bump.",
          "But here is the part everybody gets wrong.",
          "It is not a fuse, and it does not store backup battery power.",
          "Your cord acts like a quiet shield because powdered iron absorbs the noise.",
          "Wait — that exact same interference trick is why",
        ],
      };
    } else if ("pass" in props && "flags" in props) {
      const shouldFailOnce = process.env.BITSLOGIC_MOCK_FACTCHECK_FAIL_ONCE === "1" && !prompt.includes("pass interference rules");
      structured = shouldFailOnce
        ? {
            pass: false,
            flags: [{
              line: "Every USB cable actually carries 5000 volts inside that bump.",
              problem: "USB cables do not carry 5000 volts inside a ferrite bead.",
              fix: "Engineers clamp ferrite cores onto cables to meet electromagnetic interference rules.",
              severity: "major",
            }],
            sources: ["https://en.wikipedia.org/wiki/Ferrite_bead"],
          }
        : {
            pass: true,
            flags: [],
            sources: ["https://en.wikipedia.org/wiki/Ferrite_bead", "https://fcc.gov"],
          };
    } else if ("coverLine" in props && "pinnedComment" in props) {
      structured = {
        title: "Why charger cables have that cylinder",
        description: "Most people think this lump is a fuse.\nThe real physics inside it is way cooler. #shorts #tech #physics",
        tags: ["ferrite bead", "laptop charger", "tech explained", "how it works"],
        coverLine: 4,
        pinnedComment: "Did you think that cylinder was a battery or a fuse?",
      };
    } else if ("replies" in props) {
      structured = {
        replies: [{ id: "c1", skip: false, reply: "yep, powdered iron + ceramic! glad you liked it." }],
      };
    } else if ("hooks" in props) {
      structured = {
        hooks: [
          { hook: "Never cut the lump off your charger cord.", type: "Myth" },
          { hook: "What happens if you crack open that cable bump?", type: "Question" },
          { hook: "One hidden chunk of iron stops your Wi-Fi from crashing.", type: "Personal-claim" },
        ],
      };
    } else if ("diagnosis" in props && "recommendedChannels" in props) {
      structured = {
        diagnosis: "Our flopped Short spent 3 seconds on trivia stats instead of Frame-1 physical object contrast and appended a parenthetical title spoiler.",
        newLessons: [
          "Open every video on Frame 1 with two contrasting physical objects colliding or reacting immediately.",
          "Strip all parenthetical spoilers from Shorts titles and cap them under 46 characters.",
        ],
        viralUpgrades: {
          topicRule: "Pick physical paradoxes viewers can visualize in 1 frame.",
          hookRule: "Contrast two real objects or beliefs in sentence 0 with zero trivia buildup.",
          scriptPacingRule: "Drop visual payoff within line 2 and end on a complete loopable closer.",
          visualRule: "Frame 1 macro contrast side-by-side before internal cutaway diagrams.",
          titlePackagingRule: "Under 46 chars, open curiosity gap, zero parentheses.",
        },
        hookPatterns: [
          { hook: "One of these melts your charger in half a second — can you tell which?", type: "Contrast" },
          { hook: "Never trust a phone battery percentage bar above 80%.", type: "Myth" },
        ],
        recommendedChannels: [
          { handle: "@ChannelAuditOne", why: "3D cutaway tech hardware Shorts averaging 2M+ views" },
        ],
      };
    } else if ("viralUpgrades" in props && "summary" in props) {
      structured = {
        summary: "Strong physical hook drove high engagement, but tightening the mid-video reveal and packaging curiosity gap can push reach 10x.",
        strengths: ["Immediate two-object comparison in line 0", "Concrete physics numbers synced to SFX"],
        weaknesses: ["Mid-script transition slows down around second 12", "Title gives away too much of the twist"],
        lesson: "Cut any transition over 4 words and open the visual twist by second 2.",
        viralUpgrades: {
          topicRule: "Prioritize tactile everyday devices with an unexpected failure or hidden mechanism.",
          hookRule: "Put the false viewer expectation and contradiction inside the first 1.8 seconds.",
          scriptPacingRule: "Insert a concrete physical surprise beat every 2 lines (3-5 words max).",
          visualRule: "Show immediate close-up cutaway motion on Frame 1 instead of static setup.",
          titlePackagingRule: "Keep titles under 46 chars with an open curiosity gap and zero parenthetical spoilers.",
        },
        viralHooks: [
          { hook: "Two identical plugs side by side — only one melts your laptop in half a second.", type: "Contrast" },
          { hook: "Every time you plug this in, one invisible switch stops a fire.", type: "Personal-claim" },
        ],
      };
    } else if ("lesson" in props) {
      structured = prompt.includes("was a HIT")
        ? { lesson: "Close-up hardware paradox hooks with clean titles drive strong multi-x retention." }
        : { lesson: "Open with a physical close-up question instead of a broad engineering statement." };
    } else {
      structured = { ok: true, model };
    }
    textResp = JSON.stringify(structured);
  } else if (prompt.includes("frame checker")) {
    textResp = "CLEAN";
  } else if (prompt.includes("Build episode")) {
    const epMatch = prompt.match(/Build episode (e\d+)/);
    const ep = epMatch ? epMatch[1] : "e02";
    const epDir = join(process.cwd(), "src", "ep");
    const reviewDir = join(process.cwd(), "out", "review");
    mkdirSync(epDir, { recursive: true });
    mkdirSync(reviewDir, { recursive: true });
    writeFileSync(join(epDir, `${ep}.tsx`), `// Mock built episode ${ep}\nexport default { id: "${ep}" };\n`);
    writeFileSync(join(reviewDir, `${ep}.jpg`), "MOCK_JPEG_SHEET");
    textResp = `DONE ${ep}.`;
  }

  emit({
    event: "step_update",
    step_update: {
      conversation_id: convId,
      step_index: 1,
      state: "DONE",
      step_type: "agent_response",
      text_delta: textResp,
      duration_seconds: 0.4,
    },
  });
  emit({
    event: "result",
    result: {
      conversation_id: convId,
      status: "SUCCESS",
      response: textResp,
      structured_output: structured,
      duration_seconds: 0.45,
      num_turns: 1,
      usage: {
        input_tokens: 1200,
        output_tokens: 80,
        thinking_tokens: 20,
        cache_read_tokens: getArg("--conversation") ? 900 : 0,
        total_tokens: 1280,
      },
    },
  });
}
