import "server-only";

import { getAssistantKey } from "@/lib/config";

// The AI service's client (contracts/assistant.md §6). OpenAI's Chat Completions API over plain
// HTTP, with no AI package. The request and reply types are written by hand and hold only the
// fields the contract uses.

export type ToolDef = {
  type: "function";
  function: { name: string; description: string; parameters: object; strict: true };
};

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export type ChatMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ChatRequest = {
  model: string;
  max_completion_tokens: number;
  temperature: number;
  store: false;
  messages: ChatMessage[];
  /** Left out for small talk, which has no tools (006 check 39). */
  tools?: ToolDef[];
  response_format: { type: "json_schema"; json_schema: { name: string; strict: true; schema: object } };
};

/** Only the parts of OpenAI's reply that the loop reads. Any of them may be missing. */
export type ChatResponse = {
  choices?: {
    finish_reason?: string | null;
    message?: { content?: string | null; refusal?: string | null; tool_calls?: ToolCall[] };
  }[];
  /** Token counts, read by lib/assistant/usage.ts. */
  usage?: { prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } | null };
};

/**
 * The AI service answered with an error status. It holds the status and the wait the service
 * asked for, and nothing else: never the key, the request or the reply's body.
 */
export class AssistantHttpError extends Error {
  /** The HTTP status OpenAI answered with. */
  readonly status: number;
  /** From the Retry-After header, in milliseconds; null if it was absent or unreadable. */
  readonly retryAfterMs: number | null;

  constructor(status: number, retryAfterMs: number | null = null) {
    super(`AI service answered ${status}`);
    this.name = "AssistantHttpError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/**
 * The AI account has run out of credits (owner, 5 Dec 2026): OpenAI answered 429 or 402 with the
 * code "insufficient_quota" or "billing_not_active". It is not an AssistantHttpError, so the loop
 * does not try again. It holds nothing: never the key, the request or the reply's body.
 */
export class AssistantOutOfCreditsError extends Error {
  constructor() {
    super("AI service is out of credits");
    this.name = "AssistantOutOfCreditsError";
  }
}

/** The codes OpenAI gives when the account has no credits left or its billing is off. */
const OUT_OF_CREDITS_CODES: ReadonlySet<string> = new Set(["insufficient_quota", "billing_not_active"]);

/**
 * True when an error reply's body says the account is out of credits: `error.code` or
 * `error.type` is one of the codes above. Reads only those two fields. Never throws: a body that
 * is not JSON, or has another shape, gives false.
 */
export function isOutOfCreditsBody(text: string): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return false;
  }
  if (typeof parsed !== "object" || parsed === null) return false;
  const error = (parsed as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return false;
  const { code, type } = error as { code?: unknown; type?: unknown };
  return (typeof code === "string" && OUT_OF_CREDITS_CODES.has(code)) || (typeof type === "string" && OUT_OF_CREDITS_CODES.has(type));
}

/**
 * Only for a 429 or a 402: reads the body to tell "out of credits" from "too many requests".
 * Nothing from the body is kept or logged. A body that can't be read counts as not out of credits.
 */
async function isOutOfCredits(res: Response): Promise<boolean> {
  if (res.status !== 429 && res.status !== 402) return false;
  try {
    return isOutOfCreditsBody(await res.text());
  } catch {
    return false;
  }
}

/** A number of seconds, whole or decimal, not below 0. */
const SECONDS = /^\d+(\.\d+)?$/;
/** An HTTP date, as servers send it: "Fri, 04 Dec 2026 10:00:03 GMT". */
const HTTP_DATE = /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/;

/**
 * The wait a Retry-After header asks for, in milliseconds: a number of seconds (rounded up to a
 * whole millisecond), or the time from `nowMs` to an HTTP date (0 if it has passed). Null for no
 * header or anything else. Never throws.
 */
export function retryAfterMs(header: string | null, nowMs: number): number | null {
  if (header === null) return null;
  // Through whole microseconds first, so that "2.007" gives 2007 and not 2008.
  if (SECONDS.test(header)) return Math.ceil(Math.round(Number(header) * 1_000_000) / 1000);
  if (HTTP_DATE.test(header)) {
    const at = Date.parse(header);
    if (Number.isNaN(at)) return null;
    return Math.max(0, at - nowMs);
  }
  return null;
}

export const API_URL = "https://api.openai.com/v1/chat/completions";

export type AssistantClient = {
  /** `timeout` is in milliseconds. */
  create(body: ChatRequest, options: { timeout: number }): Promise<ChatResponse>;
};

/**
 * The client, or null when there is no key. Each create() makes one request and never retries.
 * The key goes only in the Authorization header. Nothing here is logged. An error reply's body
 * is read only for a 429 or a 402, and only to find the out-of-credits code (owner, 5 Dec 2026).
 */
export function getAssistantClient(): AssistantClient | null {
  const key = getAssistantKey();
  if (key === null) return null;

  return {
    async create(body, options) {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(options.timeout),
        cache: "no-store",
      });
      if (!res.ok && (await isOutOfCredits(res))) throw new AssistantOutOfCreditsError();
      if (!res.ok) throw new AssistantHttpError(res.status, retryAfterMs(res.headers.get("retry-after"), Date.now()));
      return (await res.json()) as ChatResponse;
    },
  };
}
