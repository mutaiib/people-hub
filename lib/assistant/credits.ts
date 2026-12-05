import "server-only";

import { AssistantOutOfCreditsError, type AssistantClient } from "@/lib/assistant/client";

// Out of credits (owner, 5 Dec 2026; contracts/assistant.md §9b). When the AI account has no
// credits left, Biscuit says so at once. The action remembers it for five minutes, in memory only
// (a restart forgets it), so the next questions get the message without calling the AI. Then it
// tries again. The account is one for the whole app, so the memory is not per person.

export const OUT_OF_CREDITS_HOLD_MS = 5 * 60_000;

export function createCreditsMemory({ holdMs }: { holdMs: number }) {
  let outUntil = 0;
  return {
    /** True while the last out-of-credits reply is less than `holdMs` old. */
    isOut(nowMs: number): boolean {
      return nowMs < outUntil;
    },
    /** The AI said the account is out of credits, at `nowMs`. */
    noteOut(nowMs: number): void {
      outUntil = nowMs + holdMs;
    },
    /** Forgets it. For tests. */
    clear(): void {
      outUntil = 0;
    },
  };
}

export const creditsMemory = createCreditsMemory({ holdMs: OUT_OF_CREDITS_HOLD_MS });

/**
 * The same client, watched: `ranOut()` is true once an AssistantOutOfCreditsError has passed
 * through it. The error is thrown on unchanged, so the loop and small talk behave as before.
 */
export function watchCredits(client: AssistantClient): { client: AssistantClient; ranOut: () => boolean } {
  let ranOut = false;
  return {
    client: {
      async create(body, options) {
        try {
          return await client.create(body, options);
        } catch (error) {
          if (error instanceof AssistantOutOfCreditsError) ranOut = true;
          throw error;
        }
      },
    },
    ranOut: () => ranOut,
  };
}
