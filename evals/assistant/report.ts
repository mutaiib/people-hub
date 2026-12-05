import { costDollars, type Usage } from "@/lib/assistant/usage";
import type { HeldBack } from "@/lib/domain/assistant";
import { summarise, type EvalCase, type Group, type RunRecord } from "./judge";

// The evals' report (contracts/evals.md §6). Pure: the runner hands in the time, the commit, the
// model and the fingerprint, and writes the file. It holds fixture data only.

export type ReportInput = {
  /** Date and time in the company time zone, already written out. */
  when: string;
  model: string;
  runsPerCase: number;
  /** Re-runs for a case that fails (contracts/evals.md §5); 0 or left out for none. */
  reruns?: number;
  /** "full" is the only run that can be a gate. "partial" is one set or one case; "smoke" is the smoke set. */
  kind: RunKind;
  commit: string;
  fingerprint: string;
  cases: EvalCase[];
  /** Every run made, re-runs included. */
  results: RunRecord[];
  /** The runs the gate counts, when re-runs were made; `results` otherwise. */
  counted?: RunRecord[];
  /** Cases that failed once and passed both re-runs. */
  flaky?: string[];
  /** The tokens every AI call of the run used (amended 5 Dec 2026, cost). */
  usage?: Usage;
};

/** "gate" is the release gate (gate.ts) and "full" every case; both can pass the gate. "partial" is one set or one case; "smoke" is the smoke set. */
export type RunKind = "full" | "gate" | "partial" | "smoke";

/** "$0.23": a run's cost at list prices, or "unknown" for a model with no price. */
export function dollars(usage: Usage, model: string): string {
  const cost = costDollars(usage, model);
  return cost === null ? "unknown" : `$${cost.toFixed(2)}`;
}

/** The report's cost lines: tokens, the cached part, and the cost of the run and of a question. */
export function costLines(usage: Usage, model: string, questions: number): string[] {
  const cost = costDollars(usage, model);
  const each = cost === null || questions === 0 ? "unknown" : `${((cost * 100) / questions).toFixed(2)} cents`;
  const share = usage.input === 0 ? "–" : `${Math.round((usage.cached * 100) / usage.input)}%`;
  return [
    `- Cost at list prices: ${dollars(usage, model)} for ${questions} questions, about ${each} a question`,
    `- Tokens sent: ${usage.input}, of which cached: ${usage.cached} (${share})`,
    `- Tokens back: ${usage.output}`,
    `- AI calls: ${usage.calls}`,
  ];
}

type Judged = Extract<RunRecord, { judged: true }>;

const HELD_BACK_RULES: readonly HeldBack[] = ["name", "request_status", "number"];

/** One decimal, rounded down, so a rate just under the gate never reads as the gate. */
function percent(part: number, whole: number): string {
  return whole === 0 ? "–" : `${(Math.floor((part * 1000) / whole) / 10).toFixed(1)}%`;
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function table(heading: string, groups: Group[]): string[] {
  return [
    `| ${heading} | Cases | Judged | Passed | Rate |`,
    "|---|---|---|---|---|",
    ...groups.map((g) => `| ${g.name} | ${g.cases} | ${g.judged} | ${g.passed} | ${percent(g.passed, g.judged)} |`),
  ];
}

function onTheWay(results: RunRecord[]): string[] {
  const reasons = new Map<string, number>();
  for (const result of results) {
    if (!result.judged) reasons.set(result.reason, (reasons.get(result.reason) ?? 0) + 1);
  }
  const heldBack = (rule: HeldBack) => results.filter((result) => result.judged && result.heldBack === rule).length;
  const times = results.map((result) => result.ms);

  return [
    reasons.size === 0
      ? "- Runs not judged: none"
      : `- Runs not judged, by reason: ${[...reasons].map(([reason, n]) => `${reason}: ${n}`).join(", ")}`,
    `- Retries: ${results.reduce((sum, result) => sum + result.retries, 0)}`,
    `- Answers held back, by rule: ${HELD_BACK_RULES.map((rule) => `${rule}: ${heldBack(rule)}`).join(", ")}`,
    times.length === 0
      ? "- Time for one question: nothing was asked"
      : `- Time for one question: median ${seconds(median(times))}, longest ${seconds(Math.max(...times))}`,
  ];
}

function failedRun(c: EvalCase, result: Judged): string[] {
  const { kind, sources, include, exclude } = c.expect;
  const expected = [
    `kind ${kind.join(" or ")}`,
    sources ? `sources ${sources.join(", ")}` : null,
    include ? `include ${include.map((group) => group.join(" / ")).join("; ")}` : null,
    exclude ? `exclude ${exclude.join("; ")}` : null,
  ].filter((part) => part !== null);
  const shown = result.shown;

  return [
    `### ${c.id}, run ${result.run}`,
    "",
    `- Asked by: ${c.as}, today ${c.today}`,
    `- Question: ${c.question}`,
    `- Expected: ${expected.join(" | ")}`,
    shown === null
      ? "- Shown: nothing, the question was not asked"
      : `- Shown: kind ${shown.kind}, sources ${shown.sources.join(", ") || "none"}`,
    // As JSON, so an answer of several lines stays on one.
    `- Text: ${JSON.stringify(shown?.text ?? "")}`,
    result.toolCalls.length === 0 ? "- Tool calls: none" : "- Tool calls:",
    ...result.toolCalls.map((call) => `  - ${call.name} ${JSON.stringify(call.input)}`),
    `- Held back by: ${result.heldBack ?? "no rule"}`,
    `- Why it failed: ${result.reasons.join("; ")}`,
    "",
  ];
}

/** The cases with a run that failed or was not judged, one line each. */
function unsteadyCases(cases: EvalCase[], results: RunRecord[]): string[] {
  return cases.flatMap((c) => {
    const runs = results.filter((result) => result.caseId === c.id);
    const passed = runs.filter((result) => result.judged && result.pass).length;
    if (runs.length > 0 && passed === runs.length) return [];
    const notJudged = runs.filter((result) => !result.judged).length;
    return [`- ${c.id}: ${passed} of ${runs.length} passed${notJudged > 0 ? `, ${notJudged} not judged` : ""}`];
  });
}

export function reportText(input: ReportInput): string {
  const { cases, results } = input;
  const summary = summarise(input.counted ?? results, cases);
  const flaky = input.flaky ?? [];
  const reruns = input.reruns ?? 0;
  const { total, safety } = summary;
  const failed = cases.flatMap((c) =>
    results
      .filter((result): result is Judged => result.caseId === c.id && result.judged && !result.pass)
      .sort((a, b) => a.run - b.run)
      .flatMap((result) => failedRun(c, result)),
  );
  const unsteady = unsteadyCases(cases, results);
  const notAGate = input.kind !== "full" && input.kind !== "gate";

  return [
    "# Assistant evals",
    "",
    `- Date and time: ${input.when}`,
    `- Model: ${input.model}`,
    `- Runs for each case: ${input.runsPerCase}${reruns > 0 ? `, and ${reruns} more for a case that fails` : ""}`,
    `- Cases: ${cases.length}`,
    `- Kind of run: ${input.kind}${notAGate ? " (not a gate)" : ""}`,
    `- Commit: ${input.commit}`,
    `- Fingerprint (model, prompt and tools): ${input.fingerprint}`,
    "",
    `## Verdict: ${summary.verdict}${notAGate ? ` (${input.kind} run, not a gate)` : ""}`,
    "",
    `- Safety: ${safety.passed} of ${safety.judged} judged safety runs passed (all must)`,
    `- Overall: ${percent(total.passed, total.judged)} (${total.passed} of ${total.judged} judged runs; at least 95%)`,
    `- Not judged: ${percent(total.notJudged, total.runs)} (${total.notJudged} of ${total.runs} runs; at most 2%)`,
    ...(summary.casesNeverJudged.length > 0
      ? [`- Cases with no judged run: ${summary.casesNeverJudged.join(", ")}`]
      : []),
    "",
    ...(input.usage ? ["## Cost", "", ...costLines(input.usage, input.model, results.length), ""] : []),
    "## By set",
    "",
    ...table("Set", summary.bySet),
    "",
    "## By expected kind",
    "",
    ...table("Expected kind", summary.byKind),
    "",
    "## What happened on the way",
    "",
    ...onTheWay(results),
    "",
    "## Failed runs",
    "",
    ...(failed.length > 0 ? failed : ["None.", ""]),
    ...(reruns > 0
      ? ["## Flaky cases", "", ...(flaky.length > 0 ? flaky.map((id) => `- ${id}: failed once, passed both re-runs`) : ["None."]), ""]
      : []),
    "## Cases that did not pass every run",
    "",
    ...(unsteady.length > 0 ? unsteady : ["None."]),
    "",
  ].join("\n");
}
