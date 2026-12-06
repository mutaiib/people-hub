import { describe, expect, it } from "vitest";
import { LOG_KINDS, historyFilters, parseLogFilters } from "@/lib/domain/activity";

// The log's kinds and its filters (contracts/changes.md section 1, "activity.ts"; spec FR-037,
// FR-040, FR-047; DA-2).
// - LOG_KINDS: every action ever written to the log, 16 of them, in the contract's order
//   (demo.reset added for Reset demo data, 006 T061).
// - parseLogFilters reads actor, kind, from, to and page. An array gives its first item. Values
//   are trimmed. Anything it does not accept becomes null (page: 1). It never throws.

const ACTOR = "6f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f";

describe("LOG_KINDS", () => {
  it("has exactly the 20 logged actions, in the contract's order", () => {
    expect(LOG_KINDS).toEqual([
      "employee.create",
      "employee.edit",
      "employee.exit",
      "employee.edit_own_contact",
      "leave.apply",
      "leave.approve",
      "leave.reject",
      "leave.cancel",
      // Undo an approval and record leave for someone (006 Story 10 checks 1 and 6).
      "leave.undo_approve",
      "leave.end_early",
      "leave.record",
      "leave_type.create",
      "leave_type.edit",
      "leave_allocation.set",
      "holiday.create",
      "holiday.edit",
      "holiday.delete",
      "onboarding.complete_task",
      "onboarding.undo_task",
      "onboarding.reopen_task",
      "onboarding.undo_reopen",
      "demo.reset",
    ]);
  });

  it("has no repeats", () => {
    expect(new Set(LOG_KINDS).size).toBe(LOG_KINDS.length);
    expect(LOG_KINDS).toHaveLength(22);
  });
});

describe("parseLogFilters", () => {
  it("gives all null and page 1 for an empty object", () => {
    expect(parseLogFilters({})).toEqual({ actorId: null, aboutId: null, kind: null, from: null, to: null, page: 1 });
  });

  // 006 Story 10 check 11 (DA-2): who a change is about.
  describe("about", () => {
    it("keeps a UUID, trimmed", () => {
      expect(parseLogFilters({ about: `  ${ACTOR} ` }).aboutId).toBe(ACTOR);
    });

    it.each([["abc"], [""], [" "]])("drops %j", (about) => {
      expect(parseLogFilters({ about }).aboutId).toBeNull();
    });
  });

  describe("actor", () => {
    it("keeps a UUID", () => {
      expect(parseLogFilters({ actor: ACTOR }).actorId).toBe(ACTOR);
    });

    it.each([["abc"], [""], [" "]])("drops %j", (actor) => {
      expect(parseLogFilters({ actor }).actorId).toBeNull();
    });

    it("trims a UUID with spaces around it and keeps it", () => {
      expect(parseLogFilters({ actor: `  ${ACTOR} ` }).actorId).toBe(ACTOR);
    });
  });

  describe("kind", () => {
    it("keeps leave.approve", () => {
      expect(parseLogFilters({ kind: "leave.approve" }).kind).toBe("leave.approve");
    });

    it.each([["leave.view"], ["section.view"], ["DROP TABLE"]])("drops %j", (kind) => {
      expect(parseLogFilters({ kind }).kind).toBeNull();
    });
  });

  describe("from and to", () => {
    it("keeps 2026-12-04", () => {
      const filters = parseLogFilters({ from: "2026-12-04", to: "2026-12-04" });
      expect(filters.from).toBe("2026-12-04");
      expect(filters.to).toBe("2026-12-04");
    });

    it.each([["2026-02-30"], ["04/12/2026"], ["tomorrow"]])("drops %j", (date) => {
      const filters = parseLogFilters({ from: date, to: date });
      expect(filters.from).toBeNull();
      expect(filters.to).toBeNull();
    });

    it("keeps both when from is after to (the list is then empty)", () => {
      const filters = parseLogFilters({ from: "2026-12-05", to: "2026-12-01" });
      expect(filters.from).toBe("2026-12-05");
      expect(filters.to).toBe("2026-12-01");
    });
  });

  describe("page", () => {
    it("keeps 2", () => {
      expect(parseLogFilters({ page: "2" }).page).toBe(2);
    });

    it.each([["0"], ["-1"], ["1.5"], ["abc"], ["10001"]])("gives 1 for %j", (page) => {
      expect(parseLogFilters({ page }).page).toBe(1);
    });

    it("takes the first item of an array: ['3', '9'] gives 3", () => {
      expect(parseLogFilters({ page: ["3", "9"] }).page).toBe(3);
    });
  });
});

// A person's History tab (006 Story 12 check 41, T205): the log's rows about that person. The person
// is the page's target (from employeeTarget, never the address); only the page number comes from the
// address. Every other filter is off, so History lists exactly what the log's "About" filter lists.
describe("historyFilters", () => {
  const PERSON = "0d9e8f7a-6b5c-4d3e-8f2a-1b0c9d8e7f6a";

  it("is the log filtered to the person, page 1", () => {
    expect(historyFilters(PERSON, {})).toEqual({ actorId: null, aboutId: PERSON, kind: null, from: null, to: null, page: 1 });
  });

  it("reads only the page from the address", () => {
    expect(historyFilters(PERSON, { page: "3" }).page).toBe(3);
    expect(historyFilters(PERSON, { page: "0" }).page).toBe(1);
    expect(historyFilters(PERSON, { page: ["2", "5"] }).page).toBe(2);
  });

  it("ignores every other filter the address names, the person included", () => {
    expect(historyFilters(PERSON, { about: ACTOR, actor: ACTOR, kind: "leave.apply", from: "2026-01-01", to: "2026-01-31", page: "2" })).toEqual({
      actorId: null,
      aboutId: PERSON,
      kind: null,
      from: null,
      to: null,
      page: 2,
    });
  });
});
