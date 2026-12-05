import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODEL } from "@/lib/assistant/run";
import { assistantFingerprint, LAST_RUN_FILE, readLastRun, STALE_MESSAGE, withRun, type LastRun } from "./last-run";

// The guard (006 T162): the assistant's prompts, model and tools are tested against the fixed
// eval set before each change. A passing smoke, gate or full run records the fingerprint in
// evals/last-run.json (committed). Change anything contracts/evals.md §7 lists (the prompts, a
// tool, the model, the date rules, the answer checks, the retry rules, a case or a fixture), and
// this test fails until the evals pass again on the new text.

describe("the eval guard", () => {
  it("the last passing eval run tried today's prompts, model and tools", () => {
    const last = readLastRun(readFileSync(LAST_RUN_FILE, "utf8"));
    const tried = [last.smoke?.fingerprint, last.gate?.fingerprint, last.full?.fingerprint];

    expect(tried.includes(assistantFingerprint()), STALE_MESSAGE).toBe(true);
  });

  it("the last full run asked today's model: a new model needs npm run eval:full (amended 5 Dec 2026)", () => {
    const last = readLastRun(readFileSync(LAST_RUN_FILE, "utf8"));

    expect(last.full?.model, `The model is now ${MODEL}. Run npm run eval:full on it and update evals/last-run.json`).toBe(MODEL);
  });
});

describe("assistantFingerprint", () => {
  it("covers the reply rules of lib/domain/assistant.ts: the end-of-rules line is there, after decideReply", () => {
    const text = readFileSync(new URL("../../lib/domain/assistant.ts", import.meta.url), "utf8");
    const end = text.indexOf("// --- End of the reply rules the evals cover");

    expect(end).toBeGreaterThan(text.indexOf("export function decideReply"));
    expect(text.indexOf("export function checkAnswer")).toBeLessThan(end);
  });

  it("is 12 hex characters and the same on every call", () => {
    expect(assistantFingerprint()).toMatch(/^[0-9a-f]{12}$/);
    expect(assistantFingerprint()).toBe(assistantFingerprint());
  });
});

describe("withRun", () => {
  const entry = { fingerprint: "aaaaaaaaaaaa", when: "2026-12-05 20:40:23 (Asia/Kolkata)", cases: 12, runs: 12, passed: 12 };

  it("records a smoke pass and keeps the full one", () => {
    const before: LastRun = { full: { ...entry, fingerprint: "bbbbbbbbbbbb", cases: 77, runs: 231, passed: 229 } };

    expect(withRun(before, "smoke", entry)).toEqual({ smoke: entry, full: before.full });
  });

  it("records a full pass and keeps the smoke one", () => {
    const before: LastRun = { smoke: entry };
    const full = { ...entry, cases: 77, runs: 231, passed: 230 };

    expect(withRun(before, "full", full)).toEqual({ smoke: entry, full });
  });

  it("records a gate pass and keeps the others, in the order smoke, gate, full", () => {
    const before: LastRun = { full: { ...entry, cases: 77 }, smoke: entry };
    const gate = { ...entry, cases: 38, model: "gpt-4.1" };

    expect(Object.keys(withRun(before, "gate", gate))).toEqual(["smoke", "gate", "full"]);
    expect(withRun(before, "gate", gate).gate).toEqual(gate);
  });

  it("reads an empty file as no runs", () => {
    expect(readLastRun("{}")).toEqual({});
  });
});
