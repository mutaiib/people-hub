import "server-only";
import {
  AssistantHttpError,
  type AssistantClient,
  type ChatMessage,
  type ChatRequest,
  type ToolCall,
} from "@/lib/assistant/client";
import { FINAL_SCHEMA, systemPrompt } from "@/lib/assistant/prompt";
import { TOOL_DEFS, type ToolOutcome } from "@/lib/assistant/tools";
import { parseFinal, type ModelFinal, type SourceKey } from "@/lib/domain/assistant";

// The loop between the question and the AI's final message (contracts/assistant.md §7).
// One question, one new message list: the system prompt and the question, nothing earlier.
// The AI is never told who is asking. Every failure becomes "unavailable" with a reason, and
// that reason is the only thing logged: never the question, the reply, a person or the key.

export const MODEL = "gpt-4.1-mini";
export const MAX_TOKENS = 4096;
export const MAX_ROUNDS = 4;
export const TOTAL_BUDGET_MS = 25_000;
export const CALL_TIMEOUT_MS = 20_000;
const MIN_CALL_MS = 1_000;

const BAD_TOOL_INPUT = "The tool input was not valid JSON.";

export type RunInput = {
  client: AssistantClient;
  runTool: (name: string, input: unknown) => Promise<ToolOutcome>;
  /** Already checked by checkQuestion. */
  question: string;
  today: string;
  /** Date.now in the action; a fake clock in tests. */
  now: () => number;
};

export type RunResult =
  | { outcome: "final"; final: ModelFinal; read: SourceKey[] }
  | { outcome: "unavailable"; reason: string };

/** The AI declined, or the AI service held the reply back: the same as "not in the sources". */
const DECLINED: RunResult = { outcome: "final", final: { kind: "not_in_sources", text: "" }, read: [] };

function unavailable(reason: string): RunResult {
  return { outcome: "unavailable", reason };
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

/** Runs one tool call and gives the content of its tool message. Adds a source to `read` if one was read. */
async function runCall(call: ToolCall, runTool: RunInput["runTool"], read: SourceKey[]): Promise<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(call.function.arguments);
  } catch {
    return BAD_TOOL_INPUT;
  }
  const outcome = await runTool(call.function.name, parsed);
  if (outcome.ok && outcome.source !== null) read.push(outcome.source);
  return outcome.content;
}

/** Steps 1 to 3 of the contract. May throw; runAssistant catches it. */
async function loop({ client, runTool, question, today, now }: RunInput): Promise<RunResult> {
  const deadline = now() + TOTAL_BUDGET_MS;
  const read: SourceKey[] = [];
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt({ today }) },
    { role: "user", content: question },
  ];

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const left = deadline - now();
    if (left < MIN_CALL_MS) return unavailable("timeout");

    const response = await client.create(requestBody(messages), { timeout: Math.min(CALL_TIMEOUT_MS, left) });
    const choice = response.choices?.[0];
    if (!choice || !choice.message) return unavailable("bad_reply");
    const message = choice.message;

    switch (choice.finish_reason) {
      case "tool_calls": {
        const calls = message.tool_calls ?? [];
        if (calls.length === 0) return unavailable("bad_reply");
        messages.push({ role: "assistant", content: message.content ?? null, tool_calls: calls });
        // One tool message for each call, in the order the calls came.
        for (const call of calls) {
          const content = await runCall(call, runTool, read);
          messages.push({ role: "tool", tool_call_id: call.id, content });
        }
        break;
      }
      case "stop": {
        if (typeof message.refusal === "string" && message.refusal !== "") return DECLINED;
        const final = parseFinal(message.content ?? "");
        if (final === null) return unavailable("bad_reply");
        return { outcome: "final", final, read };
      }
      case "content_filter":
        return DECLINED;
      default:
        return unavailable(`stopped_${choice.finish_reason}`);
    }
  }

  return unavailable("too_many_rounds");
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
  try {
    const result = await loop(input);
    if (result.outcome === "unavailable") console.error("assistant unavailable:", result.reason);
    return result;
  } catch (error) {
    const reason = reasonFor(error);
    console.error("assistant unavailable:", reason);
    return unavailable(reason);
  }
}
