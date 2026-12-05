import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PET_LOOKS, petVoiceFor } from "@/components/shell/pet-look";
import { chatPrompt } from "@/lib/assistant/chat";
import { systemPrompt } from "@/lib/assistant/prompt";
import { MODEL } from "@/lib/assistant/run";
import { TOOL_DEFS } from "@/lib/assistant/tool-core";

// The eval guard (contracts/evals.md §10; 006 T162). A passing smoke, gate or full run writes its
// fingerprint to evals/last-run.json, which is committed. A normal test (last-run.test.ts) fails
// when anything the evals cover no longer matches the last passing run.

/** evals/last-run.json, next to this folder. */
export const LAST_RUN_FILE = new URL("../last-run.json", import.meta.url);

export const STALE_MESSAGE =
  "The assistant's prompts, tools, model, date rules, answer checks, retry rules or eval cases changed since the last passing eval run. Run npm run eval:smoke and update evals/last-run.json";

/** Every file of contracts/evals.md §7, whole, from the repository's root. */
const COVERED_FILES = [
  "lib/assistant/prompt.ts", // the prompt
  "lib/assistant/chat.ts", // the small-talk prompt
  "lib/assistant/run.ts", // the model and the loop's retry rules
  "lib/assistant/tool-core.ts", // each tool's name, description, input and result
  "lib/domain/assistant-dates.ts", // the date rules
  "evals/assistant/cases.json", // the cases
  "evals/assistant/fixtures.ts", // the fixtures
];

/** lib/domain/assistant.ts holds parseFinal, buildReply, checkAnswer and decideReply above this line. */
const RULES_FILE = "lib/domain/assistant.ts";
const RULES_END = "// --- End of the reply rules the evals cover";

function source(path: string): string {
  return readFileSync(new URL(`../../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
}

/** The part of lib/domain/assistant.ts with the reply rules. Throws if the marker is gone. */
function replyRules(): string {
  const text = source(RULES_FILE);
  const end = text.indexOf(RULES_END);
  if (end < 0) throw new Error(`${RULES_FILE} has lost the line "${RULES_END}".`);
  return text.slice(0, end);
}

/**
 * The first 12 characters of the SHA-256 of MODEL, the system prompt on a fixed date, the
 * small-talk prompt in every look's voice, the tool definitions, the text of every file the evals
 * cover and the reply rules, joined by line breaks. The same fingerprint means the evals would try the same thing.
 */
export function assistantFingerprint(): string {
  const tried = [
    MODEL,
    systemPrompt({ today: "2026-12-04" }),
    ...PET_LOOKS.map(({ value }) => chatPrompt(petVoiceFor(value))),
    JSON.stringify(TOOL_DEFS),
    ...COVERED_FILES.map(source),
    replyRules(),
  ].join("\n");
  return createHash("sha256").update(tried).digest("hex").slice(0, 12);
}

/** One passing run: its fingerprint, when it ran (company time), and its counts. */
/** `runs` counts every question asked, re-runs included; `flaky` lists the cases passed on re-runs. */
/** `model` is the model the run asked (amended 5 Dec 2026): a full run must have asked today's. */
export type RunEntry = { fingerprint: string; when: string; cases: number; runs: number; passed: number; flaky?: string[]; model?: string };
export type LastRun = { smoke?: RunEntry; gate?: RunEntry; full?: RunEntry };
export type RecordedKind = "smoke" | "gate" | "full";

export function readLastRun(text: string): LastRun {
  return JSON.parse(text) as LastRun;
}

/** The file's contents after a passing run of this kind; the other kinds' entries stay. */
export function withRun(previous: LastRun, kind: RecordedKind, entry: RunEntry): LastRun {
  const next: LastRun = { ...previous, [kind]: entry };
  // Keys in one order, and no empty ones, so the file reads the same after every run.
  return Object.fromEntries((["smoke", "gate", "full"] as const).filter((k) => next[k]).map((k) => [k, next[k]])) as LastRun;
}
