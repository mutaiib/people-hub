import "server-only";

// What a question costs (contracts/assistant.md §7 step 5, amended 5 Dec 2026). Counts only:
// never the question, the reply or a person. No I/O, so the app and the evals share it.

/** Tokens over one or more AI calls. `cached` is the part of `input` that OpenAI had cached. */
export type Usage = { calls: number; input: number; cached: number; output: number };

export const NO_USAGE: Usage = { calls: 0, input: 0, cached: 0, output: 0 };

/** OpenAI's list prices in US dollars for a million tokens, checked 5 Dec 2026. */
export const PRICES: Readonly<Record<string, { input: number; cached: number; output: number }>> = {
  "gpt-4.1": { input: 2, cached: 0.5, output: 8 },
  "gpt-4.1-mini": { input: 0.4, cached: 0.1, output: 1.6 },
};

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

/** The usage of one reply. A missing or odd `usage` field counts as nothing, never an error. */
export function usageOf(response: unknown): Usage {
  const usage = typeof response === "object" && response !== null ? (response as { usage?: unknown }).usage : undefined;
  if (typeof usage !== "object" || usage === null) return { ...NO_USAGE, calls: 1 };
  const u = usage as { prompt_tokens?: unknown; completion_tokens?: unknown; prompt_tokens_details?: { cached_tokens?: unknown } | null };
  const input = count(u.prompt_tokens);
  return { calls: 1, input, cached: Math.min(input, count(u.prompt_tokens_details?.cached_tokens)), output: count(u.completion_tokens) };
}

export function addUsage(a: Usage, b: Usage): Usage {
  return { calls: a.calls + b.calls, input: a.input + b.input, cached: a.cached + b.cached, output: a.output + b.output };
}

/** The cost in US dollars at list prices, or null for a model with no price here. */
export function costDollars(usage: Usage, model: string): number | null {
  const price = PRICES[model];
  if (!price) return null;
  const fresh = usage.input - usage.cached;
  return (fresh * price.input + usage.cached * price.cached + usage.output * price.output) / 1_000_000;
}

/** "in 4812 (3584 cached), out 140, 2 calls, 0.47 cents": the one usage log line. */
export function usageLine(usage: Usage, model: string): string {
  const dollars = costDollars(usage, model);
  const cents = dollars === null ? "cost unknown" : `${(dollars * 100).toFixed(2)} cents`;
  return `in ${usage.input} (${usage.cached} cached), out ${usage.output}, ${usage.calls} calls, ${cents}`;
}
