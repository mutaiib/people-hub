import type { AssistantClient, ChatRequest, ChatResponse, ToolCall } from "@/lib/assistant/client";

// A stand-in for the AI service's client (contracts/assistant.md §7, last paragraph). It never
// reaches the network: each create() call gives the next item of a script written by the test.

/** One step of the script: a reply to give back, or an error to throw. */
export type ScriptItem = ChatResponse | { throw: unknown };

/** What one create() call was given. `body` is a deep copy, taken when the call was made. */
export type FakeCall = { body: ChatRequest; options: { timeout: number } };

/**
 * A client that records each create() call in `calls` and gives the next item of `script`.
 * With the script used up, create() throws.
 */
export function fakeClient(script: readonly ScriptItem[]): { client: AssistantClient; calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  let next = 0;

  const client: AssistantClient = {
    async create(body, options) {
      calls.push({ body: structuredClone(body), options: { ...options } });
      if (next >= script.length) {
        throw new Error(`The fake client's script is used up after ${script.length} replies.`);
      }
      const item = script[next];
      next += 1;
      if ("throw" in item) throw item.throw;
      return item;
    },
  };

  return { client, calls };
}

/** One tool call, with its input as a JSON string, the way OpenAI sends it. */
export function toolCall(id: string, name: string, input: unknown): ToolCall {
  return { id, type: "function", function: { name, arguments: JSON.stringify(input) } };
}

/** A reply that asks for these tool calls. */
export function toolCallsReply(...calls: ToolCall[]): ChatResponse {
  return { choices: [{ finish_reason: "tool_calls", message: { content: null, tool_calls: calls } }] };
}

/** A finished reply whose content is exactly this value. */
export function text(value: string | null): ChatResponse {
  return { choices: [{ finish_reason: "stop", message: { content: value } }] };
}

/** A finished reply whose content is the JSON of { kind, text }. */
export function finalText(kind: string, finalTextValue: string): ChatResponse {
  return text(JSON.stringify({ kind, text: finalTextValue }));
}

/** A finished reply in which the AI declined, with this refusal text. */
export function refusalReply(refusal: string): ChatResponse {
  return { choices: [{ finish_reason: "stop", message: { content: null, refusal } }] };
}
