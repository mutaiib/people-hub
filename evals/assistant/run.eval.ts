import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";
import { getAssistantClient, type AssistantClient } from "@/lib/assistant/client";
import { MODEL, runAssistant } from "@/lib/assistant/run";
import { runToolsOn } from "@/lib/assistant/tool-core";
import { getConfig } from "@/lib/config";
import { checkQuestion, decideReply } from "@/lib/domain/assistant";
import { otherNamesFor, readsFor } from "./fixtures";
import { assistantFingerprint, LAST_RUN_FILE, readLastRun, withRun } from "./last-run";
import { judgeRun, summarise, type EvalCase, type RunRecord, type Shown, type ToolCallRecord } from "./judge";
import { reportText, type RunKind } from "./report";
import { smokeCases } from "./smoke";

// The runner (contracts/evals.md §5): `npm run eval`, and `npm run eval:smoke` for the smoke set
// (§9). It asks the real AI, so it needs the key and costs money. It is not a test and `npm test`
// never runs it. Every tool reads the fixed data of fixtures.ts. It is written as a Vitest file so
// the app's code runs as the tests run it.

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DEFAULT_REPORT_DIR = "specs/005-assistant/delivery/evals";
const AT_ONCE = 4;
const NO_KEY = "No OPENAI_API_KEY in .env.local. The evals need it.";

function print(line: string): void {
  process.stdout.write(`${line}\n`);
}

type Settings = { runs: number; cases: EvalCase[]; kind: RunKind; reportDir: string };

function readSettings(): Settings {
  const { EVAL_RUNS, EVAL_SET, EVAL_CASE, EVAL_REPORT_DIR, EVAL_SMOKE } = process.env;
  const smoke = EVAL_SMOKE === "1";
  if (smoke && (EVAL_SET || EVAL_CASE)) {
    throw new Error("The smoke set is a fixed list. Leave out EVAL_SET and EVAL_CASE.");
  }
  // The full set runs each case 3 times. The smoke set runs each once.
  const runs = EVAL_RUNS || (smoke ? "1" : "3");
  if (!/^([1-9]|10)$/.test(runs)) throw new Error("EVAL_RUNS must be a whole number from 1 to 10.");

  const all = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as EvalCase[];
  const cases = smoke
    ? smokeCases(all)
    : all.filter((c) => (!EVAL_SET || c.set === EVAL_SET) && (!EVAL_CASE || c.id === EVAL_CASE));
  if (cases.length === 0) throw new Error("No case matches EVAL_SET and EVAL_CASE.");

  return {
    runs: Number(runs),
    cases,
    kind: smoke ? "smoke" : EVAL_SET || EVAL_CASE ? "partial" : "full",
    reportDir: resolve(ROOT, EVAL_REPORT_DIR || DEFAULT_REPORT_DIR),
  };
}

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** One question, asked and checked the way the app does it. */
async function runOnce(client: AssistantClient, c: EvalCase, run: number): Promise<RunRecord> {
  const started = Date.now();
  const toolCalls: ToolCallRecord[] = [];
  const base = () => ({ caseId: c.id, run, ms: Date.now() - started, toolCalls });
  const failed = (reason: string, retries: number): RunRecord => ({
    ...base(),
    retries,
    judged: true,
    pass: false,
    reasons: [reason],
    shown: null,
    heldBack: null,
  });

  const checked = checkQuestion(c.question);
  if (!checked.ok) return failed("the question did not pass the check", 0);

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

function caseLine(c: EvalCase, records: RunRecord[]): string {
  const passed = records.filter((r) => r.judged && r.pass).length;
  const notJudged = records.filter((r) => !r.judged).length;
  return `${c.id}: ${passed} of ${records.length} passed${notJudged > 0 ? `, ${notJudged} not judged` : ""}`;
}

/** Every case `runs` times, at most AT_ONCE questions at once. */
async function runAll(client: AssistantClient, { cases, runs }: Settings): Promise<RunRecord[]> {
  const waiting = cases.flatMap((c) => Array.from({ length: runs }, (_, i) => ({ c, run: i + 1 })));
  const done = new Map<string, RunRecord[]>(cases.map((c) => [c.id, []]));

  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      const records = done.get(job.c.id)!;
      records.push(await runOnce(client, job.c, job.run));
      if (records.length === runs) print(caseLine(job.c, records));
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  return cases.flatMap((c) => done.get(c.id)!.sort((a, b) => a.run - b.run));
}

/** The date and time in the company time zone: for the report's header, and for its file name. */
function stamp(zone: string, now: Date): { when: string; file: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const { year, month, day, hour, minute, second } = parts;
  return {
    when: `${year}-${month}-${day} ${hour}:${minute}:${second} (${zone})`,
    file: `eval-${year}${month}${day}-${hour}${minute}${second}.md`,
  };
}

function commit(): string {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

/** A passing smoke or full run is written to evals/last-run.json, for the guard (§10). */
function recordPass(kind: RunKind, when: string, cases: number, results: RunRecord[]): void {
  if (kind !== "smoke" && kind !== "full") return;
  const previous = existsSync(LAST_RUN_FILE) ? readLastRun(readFileSync(LAST_RUN_FILE, "utf8")) : {};
  const passed = results.filter((r) => r.judged && r.pass).length;
  const entry = { fingerprint: assistantFingerprint(), when, cases, runs: results.length, passed };
  writeFileSync(LAST_RUN_FILE, `${JSON.stringify(withRun(previous, kind, entry), null, 2)}\n`);
  print(`Recorded in ${relative(ROOT, fileURLToPath(LAST_RUN_FILE))}`);
}

it("passes the gate", async () => {
  const settings = readSettings();
  const client = getAssistantClient();
  if (client === null) throw new Error(NO_KEY);
  const zone = getConfig().COMPANY_TIME_ZONE;

  const results = await runAll(client, settings);

  const { when, file } = stamp(zone, new Date());
  mkdirSync(settings.reportDir, { recursive: true });
  const path = join(settings.reportDir, file);
  writeFileSync(
    path,
    reportText({
      when,
      model: MODEL,
      runsPerCase: settings.runs,
      kind: settings.kind,
      commit: commit(),
      fingerprint: assistantFingerprint(),
      cases: settings.cases,
      results,
    }),
  );

  const { verdict } = summarise(results, settings.cases);
  print(`Verdict: ${verdict}${settings.kind === "full" ? "" : ` (${settings.kind} run, not a gate)`}`);
  print(`Report: ${relative(ROOT, path)}`);
  // A failed test is what ends the process with code 1.
  if (verdict !== "PASS") throw new Error(`The evals did not pass: ${verdict}.`);
  recordPass(settings.kind, when, settings.cases.length, results);
});
