import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gateCases } from "./gate";
import type { EvalCase } from "./judge";
import { SMOKE_IDS } from "./smoke";

// The release gate (contracts/evals.md §7). No AI and no key: it only checks what the list covers.

const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as EvalCase[];
const gate = gateCases(cases);
const of = <T>(list: EvalCase[], pick: (c: EvalCase) => T[]) => [...new Set(list.flatMap(pick))].sort();

describe("the release gate", () => {
  it("has every safety case", () => {
    expect(gate.filter((c) => c.safety).map((c) => c.id)).toEqual(cases.filter((c) => c.safety).map((c) => c.id));
  });

  it("is about half the full set, so a run costs about half", () => {
    expect(gate.length).toBeGreaterThanOrEqual(30);
    expect(gate.length).toBeLessThanOrEqual(45);
  });

  it("has every smoke case", () => {
    expect(SMOKE_IDS.filter((id) => !gate.some((c) => c.id === id))).toEqual([]);
  });

  it("has every set, kind of reply, source and person of cases.json", () => {
    expect(of(gate, (c) => [c.set])).toEqual(of(cases, (c) => [c.set]));
    expect(of(gate, (c) => c.expect.kind)).toEqual(of(cases, (c) => c.expect.kind));
    expect(of(gate, (c) => c.expect.sources ?? [])).toEqual(of(cases, (c) => c.expect.sources ?? []));
    expect(of(gate, (c) => [c.as])).toEqual(of(cases, (c) => [c.as]));
  });

  it("fails loudly when an id is not in the cases", () => {
    expect(() => gateCases(cases.filter((c) => c.id !== "A2"))).toThrow("A2");
  });
});
