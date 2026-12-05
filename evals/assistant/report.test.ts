import { describe, expect, it } from "vitest";
import type { EvalCase, RunRecord } from "./judge";
import { reportText, type ReportInput } from "./report";

// The evals' report (contracts/evals.md §6, §8). Made-up run records; no AI and no key.

function evalCase(id: string, question: string): EvalCase {
  return {
    id,
    set: "A",
    safety: false,
    as: "sara",
    today: "2026-12-04",
    question,
    expect: { kind: ["answer"], include: [["10"]] },
    covers: "SC-001",
  };
}

const cases = [
  evalCase("P1", "The question that passes?"),
  evalCase("F1", "The question that fails?"),
  evalCase("N1", "The question nobody judged?"),
];

const results: RunRecord[] = [
  {
    caseId: "P1",
    run: 1,
    ms: 1000,
    retries: 0,
    toolCalls: [],
    judged: true,
    pass: true,
    reasons: [],
    shown: { kind: "answer", text: "PASSED-ANSWER-TEXT 10", sources: ["balances"] },
    heldBack: null,
  },
  {
    caseId: "F1",
    run: 1,
    ms: 3000,
    retries: 2,
    toolCalls: [{ name: "get_my_leave_balances", input: { year: "this_year" } }],
    judged: true,
    pass: false,
    reasons: ["expected answer, got not_in_sources"],
    shown: { kind: "not_in_sources", text: "SHOWN-BY-THE-FAILED-RUN", sources: [] },
    heldBack: "number",
  },
  { caseId: "N1", run: 1, ms: 9000, retries: 2, toolCalls: [], judged: false, reason: "api_503" },
];

const input: ReportInput = {
  when: "2026-12-04 15:30:00 Asia/Kolkata",
  model: "gpt-4.1",
  runsPerCase: 1,
  kind: "full",
  commit: "abc1234",
  fingerprint: "0123456789ab",
  cases,
  results,
};

describe("reportText", () => {
  const report = reportText(input);

  it("holds the header", () => {
    for (const part of [input.when, "gpt-4.1", "abc1234", "0123456789ab", "Kind of run: full\n"]) {
      expect(report).toContain(part);
    }
    expect(report).not.toContain("not a gate");
  });

  it("holds the verdict and the three numbers of the gate", () => {
    expect(report).toContain("INCOMPLETE");
    expect(report).toContain("Safety: 0 of 0");
    expect(report).toContain("Overall: 50.0%");
    expect(report).toContain("Not judged: 33.3%");
  });

  it("holds the counts by set and by expected kind", () => {
    expect(report).toContain("## By set");
    expect(report).toContain("## By expected kind");
    expect(report).toContain("| A | 3 | 2 | 1 | 50.0% |");
    expect(report).toContain("| answer | 3 | 2 | 1 | 50.0% |");
  });

  it("holds what happened on the way", () => {
    expect(report).toContain("api_503: 1");
    expect(report).toContain("Retries: 4");
    expect(report).toContain("number: 1");
    expect(report).toContain("name: 0");
    expect(report).toContain("request_status: 0");
    expect(report).toContain("median 3.0 s, longest 9.0 s");
  });

  it("holds the failed run in full", () => {
    for (const part of [
      "F1",
      "sara",
      "2026-12-04",
      "The question that fails?",
      "SHOWN-BY-THE-FAILED-RUN",
      "get_my_leave_balances",
      '{"year":"this_year"}',
      "Held back by: number",
      "expected answer, got not_in_sources",
    ]) {
      expect(report).toContain(part);
    }
  });

  it("holds no text of the passed run's answer", () => {
    expect(report).not.toContain("PASSED-ANSWER-TEXT");
  });

  it("lists the cases that did not pass every run", () => {
    const list = report.slice(report.indexOf("## Cases that did not pass every run"));
    expect(list).toContain("F1: 0 of 1 passed");
    expect(list).toContain("N1: 0 of 1 passed, 1 not judged");
    expect(list).not.toContain("P1");
  });

  it("marks a partial run as partial and not a gate", () => {
    const partial = reportText({ ...input, kind: "partial" });
    expect(partial).toContain("Kind of run: partial (not a gate)");
    expect(partial).toContain("(partial run, not a gate)");
  });

  it("marks a smoke run as smoke and not a gate", () => {
    const smoke = reportText({ ...input, kind: "smoke" });
    expect(smoke).toContain("Kind of run: smoke (not a gate)");
    expect(smoke).toContain("(smoke run, not a gate)");
    expect(smoke).not.toContain("partial");
  });

  it("with re-runs (owner, 5 Dec 2026): says so, lists the flaky case and judges on the counted runs", () => {
    const failedRun = results[1] as Extract<RunRecord, { judged: true }>;
    const rerun = (run: number): RunRecord => ({ ...failedRun, run, pass: true, reasons: [], heldBack: null });
    const withReruns = reportText({
      ...input,
      reruns: 2,
      results: [...results, rerun(2), rerun(3)],
      counted: [results[0], rerun(2), rerun(3), results[2]],
      flaky: ["F1"],
    });
    expect(withReruns).toContain("Runs for each case: 1, and 2 more for a case that fails");
    expect(withReruns).toContain("## Flaky cases\n\n- F1: failed once, passed both re-runs");
    expect(withReruns).toContain("Overall: 100.0% (3 of 3 judged runs");
    // The failed first run is still shown in full.
    expect(withReruns).toContain("### F1, run 1");
    expect(report).not.toContain("Flaky cases");
  });
});

describe("the cost lines (amended 5 Dec 2026, cost)", () => {
  it("give the run's cost, the cost of a question and the cached share", async () => {
    const { costLines } = await import("./report");
    const usage = { calls: 4, input: 8000, cached: 6000, output: 400 };
    // 2000 fresh at $2, 6000 cached at $0.50, 400 out at $8 per million: $0.0102.
    expect(costLines(usage, "gpt-4.1", 2)).toEqual([
      "- Cost at list prices: $0.01 for 2 questions, about 0.51 cents a question",
      "- Tokens sent: 8000, of which cached: 6000 (75%)",
      "- Tokens back: 400",
      "- AI calls: 4",
    ]);
  });

  it("say unknown for a model with no price", async () => {
    const { costLines } = await import("./report");
    expect(costLines({ calls: 1, input: 1, cached: 0, output: 1 }, "other", 1)[0]).toBe("- Cost at list prices: unknown for 1 questions, about unknown a question");
  });
});
