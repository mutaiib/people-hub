import type { AskResult, NextStep } from "@/lib/domain/assistant";

// What the ask action returns to the chat: AskResult, plus the out-of-credits reply (hotfix 1.1.4,
// owner, 5 Dec 2026). It lives in its own file so the reply rules in lib/domain/assistant.ts, which
// the eval guard checks, stay exactly as they were tested; this status never reaches the AI.

export type ChatResult =
  | AskResult
  /** The AI account has run out of credits: Biscuit says so, and looks sad. */
  | { status: "out_of_credits"; text: string; next?: NextStep[] };
