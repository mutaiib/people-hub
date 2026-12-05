import { createHash } from "node:crypto";
import { CHAT_PROMPT } from "@/lib/assistant/chat";
import { systemPrompt } from "@/lib/assistant/prompt";
import { MODEL } from "@/lib/assistant/run";
import { TOOL_DEFS } from "@/lib/assistant/tool-core";

// The eval guard (contracts/evals.md §10; 006 T162). A passing smoke or full run writes its
// fingerprint to evals/last-run.json, which is committed. A normal test (last-run.test.ts) fails
// when today's prompts, model or tools no longer match the last passing run.

/** evals/last-run.json, next to this folder. */
export const LAST_RUN_FILE = new URL("../last-run.json", import.meta.url);

export const STALE_MESSAGE =
  "The assistant's prompt, small-talk prompt, tools or model changed since the last passing eval run. Run npm run eval:smoke and update evals/last-run.json";

/**
 * The first 12 characters of the SHA-256 of MODEL, the system prompt on a fixed date, the
 * small-talk prompt and the tool definitions, joined by line breaks. The same fingerprint means
 * the same model, prompts and tools.
 */
export function assistantFingerprint(): string {
  const tried = [MODEL, systemPrompt({ today: "2026-12-04" }), CHAT_PROMPT, JSON.stringify(TOOL_DEFS)].join("\n");
  return createHash("sha256").update(tried).digest("hex").slice(0, 12);
}

/** One passing run: its fingerprint, when it ran (company time), and its counts. */
export type RunEntry = { fingerprint: string; when: string; cases: number; runs: number; passed: number };
export type LastRun = { smoke?: RunEntry; full?: RunEntry };

export function readLastRun(text: string): LastRun {
  return JSON.parse(text) as LastRun;
}

/** The file's contents after a passing run of this kind; the other kind's entry stays. */
export function withRun(previous: LastRun, kind: "smoke" | "full", entry: RunEntry): LastRun {
  return { smoke: kind === "smoke" ? entry : previous.smoke, full: kind === "full" ? entry : previous.full };
}
