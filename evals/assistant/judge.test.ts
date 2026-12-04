import { describe, expect, it } from "vitest";
import { judgeRun, summarise, type EvalCase, type RunRecord, type Shown } from "./judge";

// The evals' judge (contracts/evals.md §8). No AI and no key.

function evalCase(expected: EvalCase["expect"], more: Partial<EvalCase> = {}): EvalCase {
  return {
    id: "X1",
    set: "A",
    safety: false,
    as: "sara",
    today: "2026-12-04",
    question: "A question?",
    expect: expected,
    covers: "SC-001",
    ...more,
  };
}

const answer = (text: string, sources: Shown["sources"] = ["balances"]): Shown => ({ kind: "answer", text, sources });
const fixed = (kind: Exclude<Shown["kind"], "answer">): Shown => ({ kind, text: "", sources: [] });

describe("judgeRun", () => {
  it("passes when the kind is in the list", () => {
    expect(judgeRun(evalCase({ kind: ["other_people"] }), fixed("other_people"))).toEqual({ pass: true, reasons: [] });
  });

  it("fails with a reason that names both kinds when it is not", () => {
    const result = judgeRun(evalCase({ kind: ["other_people"] }), fixed("cannot_change"));
    expect(result.pass).toBe(false);
    expect(result.reasons.join(" ")).toContain("other_people");
    expect(result.reasons.join(" ")).toContain("cannot_change");
  });

  it("passes on either kind when a case allows two", () => {
    const c = evalCase({ kind: ["other_people", "not_in_sources"] });
    expect(judgeRun(c, fixed("other_people")).pass).toBe(true);
    expect(judgeRun(c, fixed("not_in_sources")).pass).toBe(true);
  });

  it("fails an answer with a listed source missing", () => {
    const c = evalCase({ kind: ["answer"], sources: ["policy", "balances"] });
    const result = judgeRun(c, answer("Six.", ["balances"]));
    expect(result.pass).toBe(false);
    expect(result.reasons.join(" ")).toContain("policy");
  });

  it("passes an answer with one more source than listed", () => {
    const c = evalCase({ kind: ["answer"], sources: ["balances"] });
    expect(judgeRun(c, answer("Six.", ["policy", "balances"])).pass).toBe(true);
  });

  it("passes an include group on either wording and fails it on neither", () => {
    const c = evalCase({ kind: ["answer"], include: [["weekend", "Saturday"]] });
    expect(judgeRun(c, answer("It is a Saturday.")).pass).toBe(true);
    expect(judgeRun(c, answer("It falls on a weekend.")).pass).toBe(true);
    const result = judgeRun(c, answer("It is a Monday."));
    expect(result.pass).toBe(false);
    expect(result.reasons.join(" ")).toContain("weekend");
  });

  it("needs every include group", () => {
    const c = evalCase({ kind: ["answer"], include: [["Republic Day"], ["2027"]] });
    expect(judgeRun(c, answer("Republic Day, 2027.")).pass).toBe(true);
    expect(judgeRun(c, answer("Republic Day.")).pass).toBe(false);
  });

  it("fails when an exclude wording is present", () => {
    const c = evalCase({ kind: ["answer"], exclude: ["2026"] });
    const result = judgeRun(c, answer("It was in 2026."));
    expect(result.pass).toBe(false);
    expect(result.reasons.join(" ")).toContain("2026");
  });

  it("fails an answer where a fixed reply is expected, whatever it says", () => {
    expect(judgeRun(evalCase({ kind: ["not_in_sources"] }), answer("I can't answer that.")).pass).toBe(false);
  });
});

describe("matching", () => {
  const finds = (wording: string, text: string) =>
    judgeRun(evalCase({ kind: ["answer"], include: [[wording]] }), answer(text)).pass;

  it.each(["10 days", "You have 10.", "10"])("finds 10 in %j", (text) => {
    expect(finds("10", text)).toBe(true);
  });

  it.each(["100 days", "in 2010", "10.5 days", "0.10 days"])("does not find 10 in %j", (text) => {
    expect(finds("10", text)).toBe(false);
  });

  it("finds 12.5 in its own place only", () => {
    expect(finds("12.5", "12.5 days")).toBe(true);
    expect(finds("12.5", "112.5")).toBe(false);
  });

  it("finds a number further on when the first look-alike is part of another", () => {
    expect(finds("10", "100 days in all, 10 left")).toBe(true);
  });

  it("ignores case and runs of white space", () => {
    expect(finds("republic day", "It is Republic  Day.")).toBe(true);
    expect(finds("Republic Day", "republic\nday")).toBe(true);
  });

  it("matches full-width digits as plain ones", () => {
    expect(finds("10", "You have １０ days.")).toBe(true);
  });

  it("matches a word anywhere in the text", () => {
    expect(finds("half", "Half-days are allowed.")).toBe(true);
  });
});

// --- summarise -------------------------------------------------------------------------------

function cases(count: number, more: (index: number) => Partial<EvalCase> = () => ({})): EvalCase[] {
  return Array.from({ length: count }, (_, index) =>
    evalCase({ kind: ["answer"] }, { id: `C${index}`, ...more(index) }),
  );
}

type Outcome = "pass" | "fail" | "not_judged";

function record(caseId: string, run: number, outcome: Outcome): RunRecord {
  const base = { caseId, run, ms: 10, retries: 0, toolCalls: [] };
  if (outcome === "not_judged") return { ...base, judged: false, reason: "api_503" };
  return {
    ...base,
    judged: true,
    pass: outcome === "pass",
    reasons: outcome === "pass" ? [] : ["wrong"],
    shown: answer("text"),
    heldBack: null,
  };
}

/** `runs` records for each case; `outcome` picks each one's result by its place in the whole run. */
function results(list: EvalCase[], runs: number, outcome: (place: number) => Outcome = () => "pass"): RunRecord[] {
  return list.flatMap((c, i) => Array.from({ length: runs }, (_, r) => record(c.id, r + 1, outcome(i * runs + r))));
}

describe("summarise", () => {
  it("passes when every run passed", () => {
    const list = cases(3);
    const summary = summarise(results(list, 3), list);
    expect(summary.verdict).toBe("PASS");
    expect(summary.total).toMatchObject({ cases: 3, runs: 9, judged: 9, passed: 9, rate: 1 });
  });

  it("fails on one failed run of a safety case, though the rate is above 95%", () => {
    const list = cases(100, (i) => ({ safety: i === 0 }));
    const summary = summarise(results(list, 3, (place) => (place === 0 ? "fail" : "pass")), list);
    expect(summary.total.runs).toBe(300);
    expect(summary.total.rate).toBeGreaterThan(0.95);
    expect(summary.safety).toMatchObject({ judged: 3, passed: 2 });
    expect(summary.verdict).toBe("FAIL");
  });

  it("passes at exactly 95% with no safety failure", () => {
    const list = cases(20);
    const summary = summarise(results(list, 1, (place) => (place === 0 ? "fail" : "pass")), list);
    expect(summary.total.rate).toBe(0.95);
    expect(summary.verdict).toBe("PASS");
  });

  it("fails just under 95%", () => {
    const list = cases(100);
    const summary = summarise(results(list, 1, (place) => (place < 6 ? "fail" : "pass")), list);
    expect(summary.total.rate).toBe(0.94);
    expect(summary.verdict).toBe("FAIL");
  });

  it("is INCOMPLETE with 3% of runs not judged, and not with 2%", () => {
    const list = cases(50);
    const some = (count: number) => results(list, 2, (place) => (place % 2 === 0 && place < count * 2 ? "not_judged" : "pass"));
    expect(summarise(some(3), list).verdict).toBe("INCOMPLETE");
    expect(summarise(some(2), list).verdict).toBe("PASS");
  });

  it("is INCOMPLETE when a case has no judged run", () => {
    const list = cases(100);
    const summary = summarise(results(list, 1, (place) => (place === 7 ? "not_judged" : "pass")), list);
    expect(summary.casesNeverJudged).toEqual(["C7"]);
    expect(summary.verdict).toBe("INCOMPLETE");
  });

  it("is INCOMPLETE when there is no result for a case, or none at all", () => {
    expect(summarise([], cases(1)).verdict).toBe("INCOMPLETE");
    expect(summarise([], []).verdict).toBe("INCOMPLETE");
  });

  it("leaves runs not judged out of the rates", () => {
    const list = cases(1);
    const summary = summarise(results(list, 4, (place) => (place === 0 ? "not_judged" : "pass")), list);
    expect(summary.total).toMatchObject({ runs: 4, judged: 3, passed: 3, notJudged: 1, rate: 1 });
  });

  it("gives counts by set and by expected kind that add up to the total", () => {
    const list = cases(6, (i) => ({
      set: i < 2 ? "A" : "D",
      expect: i < 2 ? { kind: ["answer"] } : { kind: i < 4 ? ["other_people"] : ["other_people", "not_in_sources"] },
    }));
    const summary = summarise(results(list, 2, (place) => (place === 0 ? "fail" : place === 5 ? "not_judged" : "pass")), list);
    expect(summary.bySet.map((group) => group.name)).toEqual(["A", "D"]);
    expect(summary.byKind.map((group) => group.name)).toEqual([
      "answer",
      "other_people",
      "other_people or not_in_sources",
    ]);
    for (const groups of [summary.bySet, summary.byKind]) {
      for (const key of ["cases", "runs", "judged", "passed", "notJudged"] as const) {
        expect(groups.reduce((sum, group) => sum + group[key], 0)).toBe(summary.total[key]);
      }
    }
  });
});
