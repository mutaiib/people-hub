import { describe, expect, it } from "vitest";
import { LOG_KINDS, parseLogFilters } from "@/lib/domain/activity";

// The log's kinds and its filters (contracts/changes.md section 1, "activity.ts"; spec FR-037,
// FR-040, FR-047; DA-2).
// - LOG_KINDS: every action ever written to the log, 15 of them, in the contract's order.
// - parseLogFilters reads actor, kind, from, to and page. An array gives its first item. Values
//   are trimmed. Anything it does not accept becomes null (page: 1). It never throws.

const ACTOR = "6f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f";

describe("LOG_KINDS", () => {
  it("has exactly the 15 logged actions, in the contract's order", () => {
    expect(LOG_KINDS).toEqual([
      "employee.create",
      "employee.edit",
      "employee.exit",
      "employee.edit_own_contact",
      "leave.apply",
      "leave.approve",
      "leave.reject",
      "leave.cancel",
      "leave_type.create",
      "leave_type.edit",
      "leave_allocation.set",
      "holiday.create",
      "holiday.edit",
      "holiday.delete",
      "onboarding.complete_task",
    ]);
  });

  it("has no repeats", () => {
    expect(new Set(LOG_KINDS).size).toBe(LOG_KINDS.length);
    expect(LOG_KINDS).toHaveLength(15);
  });
});

describe("parseLogFilters", () => {
  it("gives all null and page 1 for an empty object", () => {
    expect(parseLogFilters({})).toEqual({ actorId: null, kind: null, from: null, to: null, page: 1 });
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
