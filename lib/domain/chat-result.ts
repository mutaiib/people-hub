import type { AskResult, NextStep, QuestionsLeft } from "@/lib/domain/assistant";

// What the ask action returns to the chat: AskResult, plus the out-of-credits reply (hotfix 1.1.4,
// owner, 5 Dec 2026). It lives in its own file so the reply rules in lib/domain/assistant.ts, which
// the eval guard checks, stay exactly as they were tested; these statuses never reach the AI.

export type ChatResult =
  | AskResult
  /**
   * Biscuit couldn't answer a question the limiter had already taken: the new count comes with it,
   * so the line under the box keeps up (v1.2.1, 006 Story 12 check 3).
   */
  | { status: "unavailable"; questionsLeft: QuestionsLeft }
  /** The AI account has run out of credits: Biscuit says so, and looks sad. */
  | { status: "out_of_credits"; text: string; next?: NextStep[]; questionsLeft?: QuestionsLeft };
