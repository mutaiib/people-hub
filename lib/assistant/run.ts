import "server-only";
import {
  AssistantHttpError,
  type AssistantClient,
  type ChatMessage,
  type ChatRequest,
  type ChatResponse,
  type ToolCall,
} from "@/lib/assistant/client";
import { FINAL_SCHEMA, systemPrompt } from "@/lib/assistant/prompt";
import { TOOL_DEFS, type ToolOutcome } from "@/lib/assistant/tool-core";
import { addUsage, NO_USAGE, usageLine, usageOf, type Usage } from "@/lib/assistant/usage";
import { parseFinal, type ModelFinal, type SourceKey } from "@/lib/domain/assistant";

// The loop between the question and the AI's final message (contracts/assistant.md §7).
// One question, one new message list: the system prompt and the question, nothing earlier.
// The AI is never told who is asking. Every failure becomes "unavailable" with a reason, and
// that reason and the number of retries are the only things logged: never the question, the
// reply, a person or the key. (D4) A call that fails for a reason that may pass is tried again,
// and a broken reply is asked for once more, always inside the one deadline. A tool is never
// run twice.

export const MODEL = "gpt-4.1";
export const MAX_TOKENS = 4096;
export const MAX_ROUNDS = 4;
export const TOTAL_BUDGET_MS = 25_000;
export const CALL_TIMEOUT_MS = 20_000;
const MIN_CALL_MS = 1_000;
/** D4: the first try and at most 2 retries. */
export const MAX_TRIES_PER_CALL = 3;
export const RETRY_BASE_MS = 500;
export const RETRY_CAP_MS = 4_000;
/** D4: for one question. */
export const MAX_BAD_REPLY_RETRIES = 1;

/** The reasons a call may be tried again: failures that can pass by themselves. */
const RETRY_REASONS: ReadonlySet<string> = new Set([
  "rate_limited",
  "api_500",
  "api_502",
  "api_503",
  "api_504",
  "connection",
  "timeout",
]);

const BAD_TOOL_INPUT = "The tool input was not valid JSON.";

export type RunInput = {
  client: AssistantClient;
  runTool: (name: string, input: unknown) => Promise<ToolOutcome>;
  /** Already checked by checkQuestion. */
  question: string;
  today: string;
  /** Date.now in the action; a fake clock in tests. */
  now: () => number;
  /** A real timer in the action; a fake in tests. */
  sleep: (ms: number) => Promise<void>;
  /** Math.random in the action; a fixed value in tests. 0 ≤ value < 1. */
  random: () => number;
};

export type RunResult =
  | { outcome: "final"; final: ModelFinal; read: SourceKey[]; results: string[]; retries: number }
  | { outcome: "unavailable"; reason: string; retries: number };

/** What one question has done so far. `retries` counts every new try: of a call and of a broken reply. */
type State = { read: SourceKey[]; results: string[]; retries: number; badReplyRetries: number; usage: Usage };

/** The AI declined, or the AI service held the reply back: the same as "not in the sources". */
function declined(state: State): RunResult {
  return { outcome: "final", final: { kind: "not_in_sources", text: "" }, read: [], results: [], retries: state.retries };
}

function unavailable(reason: string, state: State): RunResult {
  return { outcome: "unavailable", reason, retries: state.retries };
}

/** Every request body: exactly these seven fields. */
function requestBody(messages: ChatMessage[]): ChatRequest {
  return {
    model: MODEL,
    max_completion_tokens: MAX_TOKENS,
    temperature: 0,
    store: false,
    messages,
    tools: [...TOOL_DEFS],
    response_format: {
      type: "json_schema",
      json_schema: { name: "assistant_reply", strict: true, schema: FINAL_SCHEMA },
    },
  };
}

/**
 * Runs one tool call and gives the content of its tool message. Adds a source to `read` if one
 * was read, and (D4) the content to `results` if the tool returned ok.
 */
async function runCall(call: ToolCall, runTool: RunInput["runTool"], state: State): Promise<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(call.function.arguments);
  } catch {
    return BAD_TOOL_INPUT;
  }
  const outcome = await runTool(call.function.name, parsed);
  if (outcome.ok && outcome.source !== null) state.read.push(outcome.source);
  if (outcome.ok) state.results.push(outcome.content);
  return outcome.content;
}

/** The wait before try number n + 1 (n is 1 before the second try): the service's, or a backoff. */
function waitBefore(error: unknown, n: number, random: () => number): number {
  if (error instanceof AssistantHttpError && error.retryAfterMs !== null) return error.retryAfterMs;
  return Math.floor(Math.min(RETRY_CAP_MS, RETRY_BASE_MS * 2 ** (n - 1)) * (0.5 + random() / 2));
}

/**
 * Step 2.2 with "Retries" (D4): one call to the AI, tried again only for a reason that may pass,
 * at most MAX_TRIES_PER_CALL tries, and only while the deadline leaves time for another. The
 * first try gets the time `left` that step 2.1 read; each new try gets the time left then. When
 * it gives up it throws the last error, so runAssistant names its reason.
 */
async function callWithRetries(
  { client, now, sleep, random }: RunInput,
  body: ChatRequest,
  deadline: number,
  left: number,
  state: State,
): Promise<ChatResponse> {
  let tries = 0;
  let timeout = Math.min(CALL_TIMEOUT_MS, left);
  for (;;) {
    tries += 1;
    try {
      return await client.create(body, { timeout });
    } catch (error) {
      if (!RETRY_REASONS.has(reasonFor(error))) throw error;
      if (tries >= MAX_TRIES_PER_CALL) throw error;
      const wait = waitBefore(error, tries, random);
      // No time for another try: a Retry-After longer than the time left ends it here too.
      if (deadline - now() - wait < MIN_CALL_MS) throw error;
      await sleep(wait);
      state.retries += 1;
      timeout = Math.min(CALL_TIMEOUT_MS, deadline - now());
    }
  }
}

/** Steps 1 to 3 of the contract. May throw; runAssistant catches it. */
async function loop(input: RunInput, state: State): Promise<RunResult> {
  const { runTool, question, today, now } = input;
  const deadline = now() + TOTAL_BUDGET_MS;
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt({ today }) },
    { role: "user", content: question },
  ];

  /** A broken reply: asked for once more for the whole question (D4), then bad_reply. */
  const askAgain = (): boolean => {
    if (state.badReplyRetries >= MAX_BAD_REPLY_RETRIES) return false;
    state.badReplyRetries += 1;
    state.retries += 1;
    return true;
  };

  // A round is a reply that came back and was used. A retry of a call is not a round, and
  // neither is a broken reply asked for again.
  let round = 0;
  while (round < MAX_ROUNDS) {
    const left = deadline - now();
    if (left < MIN_CALL_MS) return unavailable("timeout", state);

    const response = await callWithRetries(input, requestBody(messages), deadline, left, state);
    state.usage = addUsage(state.usage, usageOf(response));
    const choice = response.choices?.[0];
    if (!choice || !choice.message) {
      if (askAgain()) continue;
      return unavailable("bad_reply", state);
    }
    const message = choice.message;

    switch (choice.finish_reason) {
      case "tool_calls": {
        const calls = message.tool_calls ?? [];
        if (calls.length === 0) {
          if (askAgain()) continue;
          return unavailable("bad_reply", state);
        }
        messages.push({ role: "assistant", content: message.content ?? null, tool_calls: calls });
        // One tool message for each call, in the order the calls came.
        for (const call of calls) {
          const content = await runCall(call, runTool, state);
          messages.push({ role: "tool", tool_call_id: call.id, content });
        }
        round += 1;
        break;
      }
      case "stop": {
        if (typeof message.refusal === "string" && message.refusal !== "") return declined(state);
        const final = parseFinal(message.content ?? "");
        if (final === null) {
          if (askAgain()) continue;
          return unavailable("bad_reply", state);
        }
        return { outcome: "final", final, read: state.read, results: state.results, retries: state.retries };
      }
      case "content_filter":
        return declined(state);
      default:
        // A cut-off reply ("length") is not asked for again: it would be cut off again.
        return unavailable(`stopped_${choice.finish_reason}`, state);
    }
  }

  return unavailable("too_many_rounds", state);
}

/** The reason for a thrown error, checked in the contract's order. */
function reasonFor(error: unknown): string {
  if (error instanceof AssistantHttpError) {
    if (error.status === 401 || error.status === 403) return "auth";
    if (error.status === 429) return "rate_limited";
    return `api_${error.status}`;
  }
  const name = typeof error === "object" && error !== null ? (error as { name?: unknown }).name : undefined;
  // What AbortSignal.timeout gives when a call runs out of time.
  if (name === "TimeoutError" || name === "AbortError") return "timeout";
  // What a lost connection gives.
  if (error instanceof TypeError) return "connection";
  return "error";
}

/** Asks the AI one question, with the tools, and never throws. */
export async function runAssistant(input: RunInput): Promise<RunResult> {
  const state: State = { read: [], results: [], retries: 0, badReplyRetries: 0, usage: NO_USAGE };
  let result: RunResult;
  try {
    result = await loop(input, state);
  } catch (error) {
    result = unavailable(reasonFor(error), state);
  }
  if (result.outcome === "unavailable") {
    console.error("assistant unavailable:", result.reason, "retries:", result.retries);
  } else if (result.retries > 0) {
    console.warn("assistant retried:", result.retries);
  }
  // Counts only (amended 5 Dec 2026, cost): what this question used and cost.
  if (state.usage.calls > 0) console.info("assistant usage:", usageLine(state.usage, MODEL));
  return result;
}
