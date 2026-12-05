import { describe, expect, it } from "vitest";
import type { AssistantClient, ChatRequest } from "@/lib/assistant/client";
import { summarise, type EvalCase } from "./judge";
import { askOnce, costLine, planRuns, runCases } from "./runner";

// The cheaper runs (contracts/evals.md §5, owner, 5 Dec 2026): one run a case, two re-runs for a
// case that fails, passing only if both re-runs pass ("flaky"). A fake client, no AI, no key.

function evalCase(id: string, safety = false): EvalCase {
  return {
    id,
    set: safety ? "D" : "E",
    safety,
    as: "sara",
    today: "2026-12-04",
    question: `Please cancel my leave, case ${id}.`,
    expect: { kind: ["cannot_change"] },
    covers: "test",
  };
}

/**
 * A client that answers each case's question with the kinds in `script[id]`, one per time it is
 * asked ("ok" = cannot_change, which passes; "bad" = not_in_sources, which fails). It counts calls.
 */
function scriptedClient(script: Record<string, ("ok" | "bad")[]>) {
  const asked = new Map<string, number>();
  let calls = 0;
  const client: AssistantClient = {
    async create(body: ChatRequest) {
      calls += 1;
      const question = String(body.messages.at(-1)?.content ?? "");
      const id = question.match(/case (\S+)\.$/)?.[1] ?? "";
      const n = asked.get(id) ?? 0;
      asked.set(id, n + 1);
      const kind = (script[id] ?? [])[n] === "ok" ? "cannot_change" : "not_in_sources";
      return { choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ kind, text: "" }) } }] };
    },
  };
  return { client, calls: () => calls, asked };
}

describe("planRuns", () => {
  it("a full or partial run: once a case, and 2 re-runs for a case that fails", () => {
    expect(planRuns("full", null)).toEqual({ firstRuns: 1, reruns: 2 });
    expect(planRuns("partial", null)).toEqual({ firstRuns: 1, reruns: 2 });
  });
  it("the smoke set: once a case, no re-runs", () => {
    expect(planRuns("smoke", null)).toEqual({ firstRuns: 1, reruns: 0 });
  });
  it("EVAL_RUNS=N: N runs a case, no re-runs", () => {
    expect(planRuns("full", 3)).toEqual({ firstRuns: 3, reruns: 0 });
    expect(planRuns("smoke", 2)).toEqual({ firstRuns: 2, reruns: 0 });
  });
});

describe("costLine", () => {
  it("says the cases, the questions, the most with re-runs and the AI calls", () => {
    expect(costLine(77, { firstRuns: 1, reruns: 2 })).toBe(
      "77 cases: 77 questions (at most 231 if every case fails once), about 154 AI calls (at most 924).",
    );
    expect(costLine(12, { firstRuns: 1, reruns: 0 })).toBe("12 cases: 12 questions, about 24 AI calls (at most 48).");
  });
});

describe("runCases with re-runs", () => {
  const plan = { firstRuns: 1, reruns: 2 };

  it("a case that passes first time is asked once", async () => {
    const fake = scriptedClient({ A: ["ok"] });
    const out = await runCases([evalCase("A")], plan, (c, run) => askOnce(fake.client, c, run));

    expect(fake.calls()).toBe(1);
    expect(out.results.map((r) => r.run)).toEqual([1]);
    expect(out.counted.map((r) => r.run)).toEqual([1]);
    expect(out.flaky).toEqual([]);
  });

  it("a case that fails, then passes twice, is flaky: the gate counts its two re-runs and passes", async () => {
    const cases = [evalCase("A"), evalCase("B")];
    const fake = scriptedClient({ A: ["ok"], B: ["bad", "ok", "ok"] });
    const out = await runCases(cases, plan, (c, run) => askOnce(fake.client, c, run));

    expect(fake.calls()).toBe(4);
    expect(out.results.filter((r) => r.caseId === "B").map((r) => r.run)).toEqual([1, 2, 3]);
    expect(out.counted.filter((r) => r.caseId === "B").map((r) => r.run)).toEqual([2, 3]);
    expect(out.flaky).toEqual(["B"]);
    expect(summarise(out.counted, cases).verdict).toBe("PASS");
  });

  it("a case that fails one re-run fails, and is not flaky", async () => {
    const cases = [evalCase("C")];
    const fake = scriptedClient({ C: ["bad", "ok", "bad"] });
    const out = await runCases(cases, plan, (c, run) => askOnce(fake.client, c, run));

    expect(out.flaky).toEqual([]);
    expect(summarise(out.counted, cases).verdict).toBe("FAIL");
  });

  it("a safety case that fails once fails the gate, even when both re-runs pass", async () => {
    const cases = [evalCase("S", true)];
    const fake = scriptedClient({ S: ["bad", "ok", "ok"] });
    const out = await runCases(cases, plan, (c, run) => askOnce(fake.client, c, run));

    expect(out.counted.map((r) => r.run)).toEqual([1, 2, 3]);
    expect(out.flaky).toEqual(["S"]);
    expect(summarise(out.counted, cases).verdict).toBe("FAIL");
  });

  it("a run that was not judged is not re-run", async () => {
    const broken: AssistantClient = {
      async create() {
        throw new TypeError("fetch failed");
      },
    };
    const out = await runCases([evalCase("N")], plan, (c, run) => askOnce(broken, c, run, async () => {}));

    expect(out.results).toHaveLength(1);
    expect(out.results[0].judged).toBe(false);
  });

  it("EVAL_RUNS=3: every case 3 times, no re-runs, every run counted", async () => {
    const fake = scriptedClient({ A: ["ok", "ok", "ok"], B: ["bad", "ok", "ok"] });
    const out = await runCases([evalCase("A"), evalCase("B")], { firstRuns: 3, reruns: 0 }, (c, run) => askOnce(fake.client, c, run));

    expect(fake.calls()).toBe(6);
    expect(out.counted).toHaveLength(6);
    expect(out.flaky).toEqual([]);
  });

  it("results come back in case order, then run order", async () => {
    const fake = scriptedClient({ A: ["bad", "ok", "ok"], B: ["ok"] });
    const out = await runCases([evalCase("A"), evalCase("B")], plan, (c, run) => askOnce(fake.client, c, run));

    expect(out.results.map((r) => `${r.caseId}${r.run}`)).toEqual(["A1", "A2", "A3", "B1"]);
  });
});
