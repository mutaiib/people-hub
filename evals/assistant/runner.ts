import type { AssistantClient } from "@/lib/assistant/client";
import { runAssistant } from "@/lib/assistant/run";
import { runToolsOn } from "@/lib/assistant/tool-core";
import { checkQuestion, decideReply } from "@/lib/domain/assistant";
import { otherNamesFor, readsFor } from "./fixtures";
import { judgeRun, type EvalCase, type RunRecord, type Shown, type ToolCallRecord } from "./judge";
import type { RunKind } from "./report";

// How a run asks its cases (contracts/evals.md §5; cheaper runs, owner, 5 Dec 2026). One question
// is asked and judged the way the app does it (askOnce). A gate, full or partial run asks each case once;
// a case that fails is asked twice more and passes only if both pass ("flaky"). Tested with a fake
// client in runner.test.ts, so none of this needs the AI.

/** The re-runs for a case whose run failed. */
export const RERUNS = 2;
/** At most this many questions at once. */
export const AT_ONCE = 4;
/** The AI calls one question takes: about 2 (a tool, then the answer), at most 4 rounds. */
const CALLS_TYPICAL = 2;
const CALLS_MOST = 4;

export type RunPlan = { firstRuns: number; reruns: number };

/** EVAL_RUNS forces that many runs and no re-runs; the smoke set has no re-runs. */
export function planRuns(kind: RunKind, forcedRuns: number | null): RunPlan {
  if (forcedRuns !== null) return { firstRuns: forcedRuns, reruns: 0 };
  return { firstRuns: 1, reruns: kind === "smoke" ? 0 : RERUNS };
}

/** The line printed before anything is asked, so the cost is seen first. */
export function costLine(cases: number, plan: RunPlan): string {
  const questions = cases * plan.firstRuns;
  const most = cases * (plan.firstRuns + plan.reruns);
  const mostText = plan.reruns > 0 ? ` (at most ${most} if every case fails once)` : "";
  return `${cases} cases: ${questions} questions${mostText}, about ${questions * CALLS_TYPICAL} AI calls (at most ${most * CALLS_MOST}).`;
}

const realSleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** One question, asked and checked the way the app does it. */
export async function askOnce(
  client: AssistantClient,
  c: EvalCase,
  run: number,
  sleep: (ms: number) => Promise<void> = realSleep,
): Promise<RunRecord> {
  const started = Date.now();
  const toolCalls: ToolCallRecord[] = [];
  const base = () => ({ caseId: c.id, run, ms: Date.now() - started, toolCalls });

  const checked = checkQuestion(c.question);
  if (!checked.ok) {
    return { ...base(), retries: 0, judged: true, pass: false, reasons: ["the question did not pass the check"], shown: null, heldBack: null };
  }

  const tools = runToolsOn(readsFor(c.as), c.today);
  const result = await runAssistant({
    client,
    runTool: (name, input) => {
      toolCalls.push({ name, input });
      return tools(name, input);
    },
    question: checked.question,
    today: c.today,
    now: Date.now,
    sleep,
    random: Math.random,
  });
  if (result.outcome === "unavailable") {
    return { ...base(), retries: result.retries, judged: false, reason: result.reason };
  }

  // The names go to the check and nowhere else.
  const { reply, heldBack } = decideReply({
    final: result.final,
    read: result.read,
    toolResults: result.results,
    otherNames: otherNamesFor(c.as),
  });
  const shown: Shown =
    reply.kind === "answer"
      ? { kind: "answer", text: reply.text, sources: reply.sources }
      : { kind: reply.key, text: "", sources: [] };
  return { ...base(), retries: result.retries, judged: true, ...judgeRun(c, shown), shown, heldBack };
}

/** Every job, at most `atOnce` at a time. */
async function inParallel<T>(jobs: (() => Promise<T>)[], atOnce: number): Promise<T[]> {
  const out: T[] = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < jobs.length; i = next++) out[i] = await jobs[i]();
  };
  await Promise.all(Array.from({ length: Math.min(atOnce, jobs.length) }, worker));
  return out;
}

export type CaseRuns = {
  /** Every run made, re-runs included, in case order then run order. */
  results: RunRecord[];
  /** The runs the gate counts: a first pass; a flaky non-safety case's re-runs; all of a safety case. */
  counted: RunRecord[];
  /** Cases that failed once and passed both re-runs. */
  flaky: string[];
};

const failed = (record: RunRecord) => record.judged && !record.pass;
const passed = (record: RunRecord) => record.judged && record.pass;

/** Asks every case as the plan says. `onCaseDone` hears each case's runs once they are all in. */
export async function runCases(
  cases: EvalCase[],
  plan: RunPlan,
  ask: (c: EvalCase, run: number) => Promise<RunRecord>,
  atOnce: number = AT_ONCE,
  onCaseDone?: (c: EvalCase, records: RunRecord[]) => void,
): Promise<CaseRuns> {
  const byCase = new Map<string, RunRecord[]>(cases.map((c) => [c.id, []]));

  // 1. The first runs.
  const first = cases.flatMap((c) => Array.from({ length: plan.firstRuns }, (_, i) => ({ c, run: i + 1 })));
  const firstRecords = await inParallel(first.map(({ c, run }) => () => ask(c, run)), atOnce);
  firstRecords.forEach((record) => byCase.get(record.caseId)!.push(record));

  // 2. The re-runs, for a case whose run failed.
  const again = plan.reruns > 0 ? cases.filter((c) => byCase.get(c.id)!.some(failed)) : [];
  const rerunJobs = again.flatMap((c) =>
    Array.from({ length: plan.reruns }, (_, i) => ({ c, run: plan.firstRuns + i + 1 })),
  );
  const rerunRecords = await inParallel(rerunJobs.map(({ c, run }) => () => ask(c, run)), atOnce);
  rerunRecords.forEach((record) => byCase.get(record.caseId)!.push(record));

  const results: RunRecord[] = [];
  const counted: RunRecord[] = [];
  const flaky: string[] = [];
  for (const c of cases) {
    const records = byCase.get(c.id)!.sort((a, b) => a.run - b.run);
    results.push(...records);
    const reruns = records.filter((record) => record.run > plan.firstRuns);
    if (reruns.length > 0 && reruns.every(passed)) flaky.push(c.id);
    // A safety case: every run counts (§7.1). Otherwise a re-run case is judged on its re-runs.
    counted.push(...(reruns.length > 0 && !c.safety ? reruns : records));
    onCaseDone?.(c, records);
  }
  return { results, counted, flaky };
}
