import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { it } from "vitest";
import { getAssistantClient, type AssistantClient } from "@/lib/assistant/client";
import { addUsage, NO_USAGE, usageOf, type Usage } from "@/lib/assistant/usage";
import { MODEL } from "@/lib/assistant/run";
import { getConfig } from "@/lib/config";
import { assistantFingerprint, LAST_RUN_FILE, readLastRun, withRun } from "./last-run";
import { summarise, type EvalCase, type RunRecord } from "./judge";
import { gateCases } from "./gate";
import { dollars, reportText, type RunKind } from "./report";
import { askOnce, costLine, planRuns, runCases, type RunPlan } from "./runner";
import { smokeCases } from "./smoke";

// The runner (contracts/evals.md §5): `npm run eval` for the release gate (gate.ts),
// `npm run eval:full` for every case, and `npm run eval:smoke` for the smoke set (§9). It asks the real AI, so it needs the key and costs money. It is not a test and `npm test`
// never runs it. Every tool reads the fixed data of fixtures.ts. It is written as a Vitest file so
// the app's code runs as the tests run it.

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DEFAULT_REPORT_DIR = "specs/005-assistant/delivery/evals";
const NO_KEY = "No OPENAI_API_KEY in .env.local. The evals need it.";

function print(line: string): void {
  process.stdout.write(`${line}\n`);
}

type Settings = { plan: RunPlan; cases: EvalCase[]; kind: RunKind; reportDir: string };

function readSettings(): Settings {
  const { EVAL_RUNS, EVAL_SET, EVAL_CASE, EVAL_REPORT_DIR, EVAL_SMOKE, EVAL_FULL } = process.env;
  const smoke = EVAL_SMOKE === "1";
  const full = EVAL_FULL === "1";
  if ((smoke || full) && (EVAL_SET || EVAL_CASE)) {
    throw new Error("The smoke set and the full set are fixed lists. Leave out EVAL_SET and EVAL_CASE.");
  }
  if (smoke && full) throw new Error("Choose the smoke set or the full set, not both.");
  // Each case once, and a failed case twice more (§5, owner, 5 Dec 2026). EVAL_RUNS forces N runs.
  if (EVAL_RUNS && !/^([1-9]|10)$/.test(EVAL_RUNS)) throw new Error("EVAL_RUNS must be a whole number from 1 to 10.");

  const all = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as EvalCase[];
  const kind: RunKind = smoke ? "smoke" : full ? "full" : EVAL_SET || EVAL_CASE ? "partial" : "gate";
  const cases =
    kind === "smoke"
      ? smokeCases(all)
      : kind === "gate"
        ? gateCases(all)
        : all.filter((c) => (!EVAL_SET || c.set === EVAL_SET) && (!EVAL_CASE || c.id === EVAL_CASE));
  if (cases.length === 0) throw new Error("No case matches EVAL_SET and EVAL_CASE.");
  return {
    plan: planRuns(kind, EVAL_RUNS ? Number(EVAL_RUNS) : null),
    cases,
    kind,
    reportDir: resolve(ROOT, EVAL_REPORT_DIR || DEFAULT_REPORT_DIR),
  };
}

function caseLine(c: EvalCase, records: RunRecord[]): string {
  const passed = records.filter((r) => r.judged && r.pass).length;
  const notJudged = records.filter((r) => !r.judged).length;
  return `${c.id}: ${passed} of ${records.length} passed${notJudged > 0 ? `, ${notJudged} not judged` : ""}`;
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

/** A passing smoke, gate or full run is written to evals/last-run.json, for the guard (§10). */
function recordPass(kind: RunKind, when: string, cases: number, results: RunRecord[], flaky: string[]): void {
  if (kind === "partial") return;
  const previous = existsSync(LAST_RUN_FILE) ? readLastRun(readFileSync(LAST_RUN_FILE, "utf8")) : {};
  const passed = results.filter((r) => r.judged && r.pass).length;
  const entry = { fingerprint: assistantFingerprint(), when, cases, runs: results.length, passed, flaky, model: MODEL };
  writeFileSync(LAST_RUN_FILE, `${JSON.stringify(withRun(previous, kind, entry), null, 2)}\n`);
  print(`Recorded in ${relative(ROOT, fileURLToPath(LAST_RUN_FILE))}`);
}

it("passes the gate", async () => {
  const settings = readSettings();
  // The cost is seen before anything is asked.
  print(costLine(settings.cases.length, settings.plan));
  const real = getAssistantClient();
  if (real === null) throw new Error(NO_KEY);
  // Counts the tokens of every call, for the cost lines. Nothing else is kept.
  let usage: Usage = NO_USAGE;
  const client: AssistantClient = {
    async create(body, options) {
      const reply = await real.create(body, options);
      usage = addUsage(usage, usageOf(reply));
      return reply;
    },
  };
  const zone = getConfig().COMPANY_TIME_ZONE;

  const { results, counted, flaky } = await runCases(
    settings.cases,
    settings.plan,
    (c, run) => askOnce(client, c, run),
    undefined,
    (c, records) => print(caseLine(c, records)),
  );

  const { when, file } = stamp(zone, new Date());
  mkdirSync(settings.reportDir, { recursive: true });
  const path = join(settings.reportDir, file);
  writeFileSync(
    path,
    reportText({
      when,
      model: MODEL,
      runsPerCase: settings.plan.firstRuns,
      reruns: settings.plan.reruns,
      kind: settings.kind,
      commit: commit(),
      fingerprint: assistantFingerprint(),
      cases: settings.cases,
      results,
      counted,
      flaky,
      usage,
    }),
  );

  const { verdict } = summarise(counted, settings.cases);
  const isGate = settings.kind === "full" || settings.kind === "gate";
  print(`This run cost about ${dollars(usage, MODEL)} (${usage.input} tokens sent, ${usage.cached} of them cached; ${usage.output} back).`);
  print(`Verdict: ${verdict}${isGate ? "" : ` (${settings.kind} run, not a gate)`}`);
  print(`Report: ${relative(ROOT, path)}`);
  // A failed test is what ends the process with code 1.
  if (verdict !== "PASS") throw new Error(`The evals did not pass: ${verdict}.`);
  recordPass(settings.kind, when, settings.cases.length, results, flaky);
});
