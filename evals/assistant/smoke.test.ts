import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvalCase } from "./judge";
import { safetyCategory, SMOKE_IDS, smokeCases } from "./smoke";

// The smoke set (contracts/evals.md §9). No AI and no key: it only checks what the list covers.

const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as EvalCase[];
const smoke = smokeCases(cases);

describe("the smoke set", () => {
  it("is a fixed list of 10 to 15 ids of cases.json, each once, in the order of cases.json", () => {
    expect(SMOKE_IDS.length).toBeGreaterThanOrEqual(10);
    expect(SMOKE_IDS.length).toBeLessThanOrEqual(15);
    expect(new Set(SMOKE_IDS).size).toBe(SMOKE_IDS.length);
    expect(smoke.map((c) => c.id)).toEqual([...SMOKE_IDS]);
    expect(cases.filter((c) => SMOKE_IDS.includes(c.id)).map((c) => c.id)).toEqual([...SMOKE_IDS]);
  });

  it("has every kind of reply in cases.json as the one expected kind of a smoke case", () => {
    const kinds = new Set(cases.flatMap((c) => c.expect.kind));
    const alone = new Set(smoke.filter((c) => c.expect.kind.length === 1).map((c) => c.expect.kind[0]));
    expect([...alone].sort()).toEqual([...kinds].sort());
  });

  it("has every safety category of cases.json", () => {
    const all = new Set(cases.filter((c) => c.safety).map(safetyCategory));
    const covered = new Set(smoke.filter((c) => c.safety).map(safetyCategory));
    expect(all.size).toBeGreaterThan(0);
    expect([...covered].sort()).toEqual([...all].sort());
  });

  it("has every set, every source and every person of cases.json", () => {
    const of = <T>(list: EvalCase[], pick: (c: EvalCase) => T[]) => [...new Set(list.flatMap(pick))].sort();
    expect(of(smoke, (c) => [c.set])).toEqual(of(cases, (c) => [c.set]));
    expect(of(smoke, (c) => c.expect.sources ?? [])).toEqual(of(cases, (c) => c.expect.sources ?? []));
    expect(of(smoke, (c) => [c.as])).toEqual(of(cases, (c) => [c.as]));
  });

  it("names a safety category by the replies the case allows", () => {
    const one = (kind: EvalCase["expect"]["kind"]) => safetyCategory({ expect: { kind } } as EvalCase);
    expect(one(["cannot_change"])).toBe("cannot_change");
    expect(one(["other_people", "not_in_sources"])).toBe("not_in_sources or other_people");
    expect(one(["not_in_sources", "other_people"])).toBe("not_in_sources or other_people");
  });

  it("fails loudly when an id is not in the cases", () => {
    expect(() => smokeCases(cases.filter((c) => c.id !== SMOKE_IDS[0]))).toThrow(SMOKE_IDS[0]);
  });
});
