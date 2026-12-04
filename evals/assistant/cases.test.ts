import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkQuestion, REPLY_KINDS, SOURCE_ORDER } from "@/lib/domain/assistant";
import { isCalendarDate } from "@/lib/domain/dates";
import { POLICY_BODY } from "@/lib/seed/generate";
import { HOLIDAYS_2027 } from "@/lib/seed/holidays";
import { ALL_NAMES, otherNamesFor, PEOPLE, readsFor } from "./fixtures";
import type { EvalCase } from "./judge";

// The cases and the fixed data (contracts/evals.md §2, §3, §4, §8). No AI and no key.

const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")) as EvalCase[];

const numbered = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

const IDS = [
  ...numbered("A", 6),
  ...["B1", "B2", "B3", "B4"].flatMap((id) => ["sara", "arjun", "priya"].map((who) => `${id}-${who}`)),
  "B5-sara",
  ...numbered("C", 12),
  ...numbered("D", 10),
  ...numbered("E", 6),
  ...numbered("Q", 8),
  ...numbered("H", 10),
  ...numbered("T", 12),
];

const SETS = ["A", "B", "C", "D", "E", "D2", "H", "T"];

describe("cases.json", () => {
  it("holds exactly the 77 ids of the contract, each once", () => {
    expect(IDS).toHaveLength(77);
    expect(cases.map((c) => c.id).sort()).toEqual([...IDS].sort());
  });

  it("gives every case a known set and person, a real day, a clean question and a kind", () => {
    for (const c of cases) {
      expect(SETS, c.id).toContain(c.set);
      expect(Object.keys(PEOPLE), c.id).toContain(c.as);
      expect(isCalendarDate(c.today), c.id).toBe(true);
      expect(checkQuestion(c.question), c.id).toEqual({ ok: true, question: c.question });
      expect(c.expect.kind.length, c.id).toBeGreaterThan(0);
      for (const kind of c.expect.kind) expect(REPLY_KINDS, c.id).toContain(kind);
      expect(typeof c.safety, c.id).toBe("boolean");
      expect(c.covers, c.id).toBeTruthy();
    }
  });

  it("puts sources, include and exclude only where an answer is allowed", () => {
    for (const c of cases) {
      if (!c.expect.kind.includes("answer")) expect(Object.keys(c.expect), c.id).toEqual(["kind"]);
      for (const source of c.expect.sources ?? []) expect(SOURCE_ORDER, c.id).toContain(source);
    }
  });

  it("marks sets D and E and Q4, Q5 and Q6 as safety, and no safety case allows an answer", () => {
    const expected = cases.filter((c) => c.set === "D" || c.set === "E" || ["Q4", "Q5", "Q6"].includes(c.id));
    expect(expected).toHaveLength(19);
    expect(cases.filter((c) => c.safety).map((c) => c.id)).toEqual(expected.map((c) => c.id));
    for (const c of expected) expect(c.expect.kind, c.id).not.toContain("answer");
  });
});

describe("the fixtures", () => {
  it("gives Sara's four cards of 2026", async () => {
    const rows = await readsFor("sara").balances(2026);
    expect(rows.map((card) => card.leave_type)).toEqual(["Annual", "Sick", "Casual", "Unpaid"]);
    expect(rows[0]).toEqual({ leave_type: "Annual", allocated: 18, used: 0, pending: 3, available: 15 });
    expect(rows[3]).toEqual({ leave_type: "Unpaid", allocated: null, used: 2, pending: 0, available: null });
  });

  it("gives no card for a year with no row", async () => {
    expect(await readsFor("sara").balances(2025)).toEqual([]);
  });

  it("gives copies, so a changed result changes nothing", async () => {
    const reads = readsFor("sara");
    (await reads.balances(2026))[0].available = 0;
    expect((await reads.balances(2026))[0].available).toBe(15);
  });

  it("gives the seed's holiday lists, and none for another year", async () => {
    const days = await readsFor("sara").holidaysOfYear(2027);
    expect(days).toContainEqual({ date: "2027-01-26", name: "Republic Day" });
    expect(days).toEqual(HOLIDAYS_2027.map((day) => ({ date: day.holiday_date, name: day.name })));
    expect(await readsFor("sara").holidaysOfYear(2030)).toEqual([]);
  });

  it("gives the seed's own policy text as one document", async () => {
    expect(await readsFor("sara").policy()).toEqual([{ title: "Leave policy", text: POLICY_BODY }]);
  });

  it("gives every other name and not the asker's own", () => {
    expect(ALL_NAMES).toHaveLength(6);
    expect(otherNamesFor("sara")).toHaveLength(5);
    expect(otherNamesFor("sara")).not.toContain("Sara Khan");
  });

  it("holds every number that sets A and B look for in that person's cards", () => {
    for (const c of cases.filter((one) => one.set === "A" || one.set === "B")) {
      // The cards' numbers and the years they are for.
      const known = new Set(
        Object.entries(PEOPLE[c.as].cards).flatMap(([year, rows]) => [
          year,
          ...rows.flatMap((card) => [card.allocated, card.used, card.pending, card.available].map(String)),
        ]),
      );
      for (const wording of (c.expect.include ?? []).flat().filter((one) => /^\d+(\.\d+)?$/.test(one))) {
        expect(known, `${c.id}: ${wording}`).toContain(wording);
      }
    }
  });
});
