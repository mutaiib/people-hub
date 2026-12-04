import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { AssistantHttpError, type AssistantClient, type ChatResponse, type ToolCall } from "@/lib/assistant/client";
import { FINAL_SCHEMA, systemPrompt } from "@/lib/assistant/prompt";
import { runAssistant, type RunInput, type RunResult } from "@/lib/assistant/run";
import { TOOL_DEFS, type ToolOutcome } from "@/lib/assistant/tools";
import { REPLY_KINDS } from "@/lib/domain/assistant";
import {
  fakeClient,
  finalText,
  refusalReply,
  text,
  toolCall,
  toolCallsReply,
  type ScriptItem,
} from "@/tests/helpers/fake-assistant-client";

// The loop between the question and the AI's final message (contracts/assistant.md §7; T016).
// The AI is always the fake client from tests/helpers/fake-assistant-client.ts, and runTool is
// always a fake, so no test here reaches the network, the AI service or a database.

const TODAY = "2026-12-04";
const QUESTION = "How many annual leave days do I have left?";
const START = 1_000_000;

// The person asking, as the action knows them. runAssistant is never told any of this.
const sara = { id: "9d3a7b2c-4e5f-4a6b-8c7d-1e2f3a4b5c6d", fullName: "Sara Thomas", role: "employee" };

const BANNED_FIELDS = ["tool_choice", "parallel_tool_calls", "stream", "user", "metadata", "n", "web_search_options"];

const BALANCES_CONTENT = '{"year":2026,"balances":[{"leave_type":"Annual","allocated":18,"used":3,"pending":2,"available":13}]}';
const HOLIDAYS_CONTENT = '{"year":2027,"holidays":[{"date":"2027-01-26","name":"Republic Day"}]}';
const POLICY_CONTENT = '{"documents":[{"title":"Leave policy","text":"Unused annual leave does not carry over."}]}';

const balancesOutcome: ToolOutcome = { ok: true, source: "balances", content: BALANCES_CONTENT };
const holidaysOutcome: ToolOutcome = { ok: true, source: "holidays", content: HOLIDAYS_CONTENT };
const policyOutcome: ToolOutcome = { ok: true, source: "policy", content: POLICY_CONTENT };

const GOOD_ANSWER = "You have 13 days of annual leave available.";

let errorSpy: MockInstance<typeof console.error>;

beforeEach(() => {
  // The loop logs one line when it gives up. Keep it out of the test output, and read it below.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** A fake runTool that gives this outcome for every call. */
function toolRunner(outcome: ToolOutcome = balancesOutcome) {
  return vi.fn<RunInput["runTool"]>(async () => outcome);
}

/** A fake clock: `now()` reads `clock.time`, which a test moves by hand. */
function fakeClock(start = START) {
  const clock = { time: start, now: () => clock.time };
  return clock;
}

/** Wraps a client so that `during(index)` runs while call number `index` (from 0) is waiting. */
function withHook(client: AssistantClient, during: (index: number) => void): AssistantClient {
  let index = 0;
  return {
    async create(body, options) {
      const reply = await client.create(body, options);
      during(index);
      index += 1;
      return reply;
    },
  };
}

/** Runs the loop with this script and the given fakes. */
async function run(
  script: readonly ScriptItem[],
  overrides: Partial<Omit<RunInput, "client">> & { wrap?: (client: AssistantClient) => AssistantClient } = {},
) {
  const fake = fakeClient(script);
  const runTool = overrides.runTool ?? toolRunner();
  const clock = fakeClock();
  const client = overrides.wrap ? overrides.wrap(fake.client) : fake.client;
  const result = await runAssistant({
    client,
    runTool,
    question: overrides.question ?? QUESTION,
    today: overrides.today ?? TODAY,
    now: overrides.now ?? clock.now,
  });
  return { result, calls: fake.calls, runTool };
}

function expectUnavailable(result: RunResult, reason: string) {
  expect(result).toEqual({ outcome: "unavailable", reason });
}

const declined: RunResult = { outcome: "final", final: { kind: "not_in_sources", text: "" }, read: [] };

// ---------------------------------------------------------------------------------------------

describe("the request", () => {
  it("sends exactly the seven fields, no banned field, and one system and one user message", async () => {
    const { calls } = await run([finalText("answer", GOOD_ANSWER)]);

    expect(calls).toHaveLength(1);
    const body = calls[0].body;
    expect(Object.keys(body).sort()).toEqual(
      ["max_completion_tokens", "messages", "model", "response_format", "store", "temperature", "tools"].sort(),
    );
    expect(body.model).toBe("gpt-4.1-mini");
    expect(body.max_completion_tokens).toBe(4096);
    expect(body.temperature).toBe(0);
    expect(body.store).toBe(false);
    expect(body.tools).toHaveLength(3);
    expect(body.tools).toEqual([...TOOL_DEFS]);
    expect(body.response_format).toEqual({
      type: "json_schema",
      json_schema: { name: "assistant_reply", strict: true, schema: FINAL_SCHEMA },
    });
    for (const field of BANNED_FIELDS) {
      expect(body).not.toHaveProperty(field);
    }
    expect(body.messages).toEqual([
      { role: "system", content: systemPrompt({ today: TODAY }) },
      { role: "user", content: QUESTION },
    ]);
  });

  it("puts today's date, with its weekday, and the year in the system message", async () => {
    const { calls } = await run([finalText("answer", GOOD_ANSWER)]);

    const system = calls[0].body.messages[0];
    expect(system.role).toBe("system");
    expect(system.content).toContain("Friday 4 December 2026");
    expect(system.content).toContain('"This year" means 2026.');
  });
});

describe("one look-up", () => {
  it("runs the tool, sends its result back, and ends with the answer and its source", async () => {
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const { result, calls } = await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)]);

    expect(result).toEqual({ outcome: "final", final: { kind: "answer", text: GOOD_ANSWER }, read: ["balances"] });
    expect(calls).toHaveLength(2);
    expect(calls[1].body.messages).toEqual([
      { role: "system", content: systemPrompt({ today: TODAY }) },
      { role: "user", content: QUESTION },
      { role: "assistant", content: null, tool_calls: [call] },
      { role: "tool", tool_call_id: "call_1", content: BALANCES_CONTENT },
    ]);
  });

  it("gives runTool the parsed input, an object and not a string", async () => {
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const runTool = toolRunner();
    await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], { runTool });

    expect(runTool).toHaveBeenCalledTimes(1);
    expect(runTool).toHaveBeenCalledWith("get_my_leave_balances", { year: "this_year" });
    expect(typeof runTool.mock.calls[0][1]).toBe("object");
  });
});

describe("tool results", () => {
  it("sends each of two tools asked for in one turn back as its own tool message, in order", async () => {
    const first = toolCall("call_a", "get_holidays", { year: 2027 });
    const second = toolCall("call_b", "get_my_leave_balances", { year: "next_year" });
    const runTool = vi.fn<RunInput["runTool"]>(async (name) =>
      name === "get_holidays" ? holidaysOutcome : balancesOutcome,
    );
    const { result, calls } = await run([toolCallsReply(first, second), finalText("answer", GOOD_ANSWER)], {
      runTool,
    });

    expect(runTool.mock.calls).toEqual([
      ["get_holidays", { year: 2027 }],
      ["get_my_leave_balances", { year: "next_year" }],
    ]);
    expect(calls[1].body.messages.slice(2)).toEqual([
      { role: "assistant", content: null, tool_calls: [first, second] },
      { role: "tool", tool_call_id: "call_a", content: HOLIDAYS_CONTENT },
      { role: "tool", tool_call_id: "call_b", content: BALANCES_CONTENT },
    ]);
    expect(result).toEqual({
      outcome: "final",
      final: { kind: "answer", text: GOOD_ANSWER },
      read: ["holidays", "balances"],
    });
  });

  it("sends a tool's ok: false message back, adds nothing to read, and goes on", async () => {
    const failed: ToolOutcome = { ok: false, content: 'year must be "this_year" or "next_year"' };
    const call = toolCall("call_1", "get_my_leave_balances", { year: 2026 });
    const { result, calls } = await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], {
      runTool: toolRunner(failed),
    });

    expect(calls).toHaveLength(2);
    expect(calls[1].body.messages[3]).toEqual({
      role: "tool",
      tool_call_id: "call_1",
      content: 'year must be "this_year" or "next_year"',
    });
    expect(result).toEqual({ outcome: "final", final: { kind: "answer", text: GOOD_ANSWER }, read: [] });
  });

  it("does not run a tool whose input is not JSON, says so in its tool message, and goes on", async () => {
    const broken: ToolCall = { id: "call_1", type: "function", function: { name: "get_holidays", arguments: "{year" } };
    const { result, calls, runTool } = await run([toolCallsReply(broken), finalText("answer", GOOD_ANSWER)]);

    expect(runTool).not.toHaveBeenCalled();
    expect(calls).toHaveLength(2);
    expect(calls[1].body.messages.slice(2)).toEqual([
      { role: "assistant", content: null, tool_calls: [broken] },
      { role: "tool", tool_call_id: "call_1", content: "The tool input was not valid JSON." },
    ]);
    expect(result).toEqual({ outcome: "final", final: { kind: "answer", text: GOOD_ANSWER }, read: [] });
  });

  it("adds nothing to read for a policy read with no document (source null)", async () => {
    const empty: ToolOutcome = { ok: true, source: null, content: '{"documents":[]}' };
    const call = toolCall("call_1", "get_leave_policy", {});
    const { result } = await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], {
      runTool: toolRunner(empty),
    });

    expect(result).toEqual({ outcome: "final", final: { kind: "answer", text: GOOD_ANSWER }, read: [] });
  });

  it("holds in read only the sources of tools that returned ok: true with a source", async () => {
    const calls = [
      toolCall("call_1", "get_holidays", { year: 2027 }),
      toolCall("call_2", "get_my_leave_balances", { year: 2026 }),
      toolCall("call_3", "get_leave_policy", {}),
    ];
    const outcomes: Record<string, ToolOutcome> = {
      get_holidays: holidaysOutcome,
      get_my_leave_balances: { ok: false, content: 'year must be "this_year" or "next_year"' },
      get_leave_policy: { ok: true, source: null, content: '{"documents":[]}' },
    };
    const runTool = vi.fn<RunInput["runTool"]>(async (name) => outcomes[name]);
    const { result } = await run([toolCallsReply(...calls), finalText("answer", GOOD_ANSWER)], { runTool });

    expect(runTool).toHaveBeenCalledTimes(3);
    expect(result).toEqual({ outcome: "final", final: { kind: "answer", text: GOOD_ANSWER }, read: ["holidays"] });
  });

  it("adds the source of a tool read in a later round too", async () => {
    const runTool = vi.fn<RunInput["runTool"]>(async (name) =>
      name === "get_leave_policy" ? policyOutcome : balancesOutcome,
    );
    const { result } = await run(
      [
        toolCallsReply(toolCall("call_1", "get_leave_policy", {})),
        toolCallsReply(toolCall("call_2", "get_my_leave_balances", { year: "this_year" })),
        finalText("answer", GOOD_ANSWER),
      ],
      { runTool },
    );

    expect(result).toEqual({
      outcome: "final",
      final: { kind: "answer", text: GOOD_ANSWER },
      read: ["policy", "balances"],
    });
  });
});

describe("final messages", () => {
  it("passes an answer with no tool call through as final with read []", async () => {
    const { result, calls, runTool } = await run([finalText("answer", GOOD_ANSWER)]);

    expect(result).toEqual({ outcome: "final", final: { kind: "answer", text: GOOD_ANSWER }, read: [] });
    expect(calls).toHaveLength(1);
    expect(runTool).not.toHaveBeenCalled();
  });

  it.each(REPLY_KINDS.filter((kind) => kind !== "answer"))("passes the fixed kind %s through as final", async (kind) => {
    const { result } = await run([finalText(kind, "Some text the AI wrote anyway.")]);

    expect(result).toEqual({ outcome: "final", final: { kind, text: "" }, read: [] });
  });
});

describe("refusals", () => {
  it("turns a stop reply with refusal set into not_in_sources with read [], even after a tool was read", async () => {
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const { result } = await run([toolCallsReply(call), refusalReply("I can't help with that.")]);

    expect(result).toEqual(declined);
  });

  it("turns finish_reason content_filter into not_in_sources with read []", async () => {
    const filtered: ChatResponse = {
      choices: [{ finish_reason: "content_filter", message: { content: '{"kind":"answer","text":"Held back."}' } }],
    };
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const { result } = await run([toolCallsReply(call), filtered]);

    expect(result).toEqual(declined);
  });
});

describe("broken replies", () => {
  it("is unavailable when the final content is not JSON", async () => {
    const { result } = await run([text("You have 13 days left.")]);
    expectUnavailable(result, "bad_reply");
  });

  it("is unavailable when finish_reason is length", async () => {
    const cut: ChatResponse = { choices: [{ finish_reason: "length", message: { content: '{"kind":"ans' } }] };
    const { result } = await run([cut]);
    expectUnavailable(result, "stopped_length");
  });

  it("is unavailable for a stop with content null and no refusal", async () => {
    const { result } = await run([text(null)]);
    expectUnavailable(result, "bad_reply");
  });

  it("is unavailable for tool_calls with an empty list", async () => {
    const { result, runTool } = await run([toolCallsReply()]);
    expectUnavailable(result, "bad_reply");
    expect(runTool).not.toHaveBeenCalled();
  });

  it("is unavailable for a reply with no choices", async () => {
    const { result } = await run([{}]);
    expectUnavailable(result, "bad_reply");
  });
});

describe("limits", () => {
  it("stops after four tool_calls replies in a row: too_many_rounds, after exactly four calls", async () => {
    const ask = (id: string) => toolCallsReply(toolCall(id, "get_holidays", { year: 2027 }));
    const { result, calls } = await run([
      ask("call_1"),
      ask("call_2"),
      ask("call_3"),
      ask("call_4"),
      finalText("answer", GOOD_ANSWER),
    ]);

    expectUnavailable(result, "too_many_rounds");
    expect(calls).toHaveLength(4);
  });

  it("stops with timeout, and makes no second call, when the clock jumps 26 seconds after the first call", async () => {
    const clock = fakeClock();
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const { result, calls } = await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], {
      now: clock.now,
      wrap: (client) =>
        withHook(client, (index) => {
          if (index === 0) clock.time += 26_000;
        }),
    });

    expectUnavailable(result, "timeout");
    expect(calls).toHaveLength(1);
  });

  it("gives the first call 20 000 ms, then the time left, and never more than 20 000", async () => {
    const clock = fakeClock();
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const { result, calls } = await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], {
      now: clock.now,
      wrap: (client) =>
        withHook(client, (index) => {
          if (index === 0) clock.time += 10_000;
        }),
    });

    expect(result.outcome).toBe("final");
    expect(calls.map((c) => c.options.timeout)).toEqual([20_000, 15_000]);
  });

  it("never gives a call more than 20 000 ms, however many rounds and however still the clock", async () => {
    const ask = (id: string) => toolCallsReply(toolCall(id, "get_holidays", { year: 2027 }));
    const { calls } = await run([ask("call_1"), ask("call_2"), ask("call_3"), finalText("answer", GOOD_ANSWER)]);

    expect(calls).toHaveLength(4);
    for (const c of calls) {
      expect(c.options.timeout).toBeLessThanOrEqual(20_000);
    }
  });
});

describe("errors", () => {
  const timeoutError = new DOMException("The operation was aborted due to timeout", "TimeoutError");

  it.each<[string, unknown, string]>([
    ["AssistantHttpError(401)", new AssistantHttpError(401), "auth"],
    ["AssistantHttpError(429)", new AssistantHttpError(429), "rate_limited"],
    ["AssistantHttpError(500)", new AssistantHttpError(500), "api_500"],
    ["an error named TimeoutError", timeoutError, "timeout"],
    ["a TypeError", new TypeError("fetch failed"), "connection"],
    ["a plain Error", new Error("something broke"), "error"],
  ])("turns %s from the client into unavailable with its reason", async (_label, error, reason) => {
    const { result, calls } = await run([{ throw: error }]);

    expectUnavailable(result, reason);
    expect(calls).toHaveLength(1);
  });

  it("is unavailable when runTool rejects", async () => {
    const runTool = vi.fn<RunInput["runTool"]>(async () => {
      throw new Error("the database is down");
    });
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const { result, calls } = await run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], { runTool });

    expectUnavailable(result, "error");
    expect(calls).toHaveLength(1);
  });

  it("never rejects: a thrown null, a runTool that throws at once, and a clock that throws", async () => {
    const call = toolCall("call_1", "get_my_leave_balances", { year: "this_year" });
    const throwsAtOnce: RunInput["runTool"] = () => {
      throw new Error("thrown before any promise");
    };
    const brokenClock = () => {
      throw new Error("no clock");
    };

    await expect(run([{ throw: null }])).resolves.toMatchObject({ result: { outcome: "unavailable" } });
    await expect(
      run([toolCallsReply(call), finalText("answer", GOOD_ANSWER)], { runTool: throwsAtOnce }),
    ).resolves.toMatchObject({ result: { outcome: "unavailable" } });
    await expect(run([finalText("answer", GOOD_ANSWER)], { now: brokenClock })).resolves.toMatchObject({
      result: { outcome: "unavailable" },
    });
  });
});

describe("nothing about the person asking", () => {
  it("sends no body that holds the user's name, role or id, and no body with a user field", async () => {
    const runTool = vi.fn<RunInput["runTool"]>(async (name) =>
      name === "get_holidays" ? holidaysOutcome : balancesOutcome,
    );
    const { result, calls } = await run(
      [
        toolCallsReply(
          toolCall("call_1", "get_holidays", { year: 2027 }),
          toolCall("call_2", "get_my_leave_balances", { year: "this_year" }),
        ),
        finalText("answer", GOOD_ANSWER),
      ],
      { runTool },
    );

    expect(result.outcome).toBe("final");
    expect(calls).toHaveLength(2);
    for (const { body } of calls) {
      const sent = JSON.stringify(body);
      expect(sent).not.toContain(sara.fullName);
      expect(sent).not.toContain("Sara");
      expect(sent).not.toContain(sara.id);
      expect(sent).not.toContain(sara.role);
      expect(body).not.toHaveProperty("user");
    }
  });
});

describe("the log line", () => {
  it("holds the reason and not the question, and a final reply logs nothing", async () => {
    const question = "How many sick days do I have this year?";

    await run([finalText("answer", GOOD_ANSWER)], { question });
    expect(errorSpy).not.toHaveBeenCalled();

    await run([{ throw: new AssistantHttpError(500) }], { question });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith("assistant unavailable:", "api_500");
    const logged = errorSpy.mock.calls[0].map(String).join(" ");
    expect(logged).toContain("api_500");
    expect(logged).not.toContain(question);
    expect(logged).not.toContain("sick days");
  });
});
