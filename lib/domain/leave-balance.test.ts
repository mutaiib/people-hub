import { describe, expect, it } from "vitest";
import {
  allocatedDays,
  balance,
  buildCards,
  daysGiven,
  daysLeftAfter,
  decisionDaysLeft,
  lateJoinerDays,
  monthsLeftInJoinYear,
  type Allocation,
  type BalanceRequest,
  type LeaveType,
} from "@/lib/domain/leave-balance";
import { decideApprove, type RequestRow } from "@/lib/domain/leave-decisions";

// Allocated, used, pending and available, and one card per leave type
// (contracts/changes.md §1 "leave-balance.ts"; data-model.md "Worked-out values";
// research.md 5; FR-001 to FR-004, FR-041, FR-043; LV-1).
//
// Dates are real 2026 dates. 2 March 2026 is a Monday:
//
//   Mon 2 Mar · Tue 3 · Wed 4 · Thu 5 · Fri 6 · Sat 7 · Sun 8 · Mon 9 · Tue 10

const NONE: ReadonlySet<string> = new Set();

function request(
  status: BalanceRequest["status"],
  startDate: string,
  endDate: string,
  extra: Partial<BalanceRequest> = {},
): BalanceRequest {
  return { leaveTypeId: "annual", startDate, endDate, halfDay: false, status, ...extra };
}

describe("allocatedDays", () => {
  it("uses the person's own allocation: own 20, type 18 → 20", () => {
    expect(allocatedDays(20, 18)).toBe(20);
  });

  it("falls back to the type's days: own none, type 18 → 18", () => {
    expect(allocatedDays(null, 18)).toBe(18);
  });

  it("counts an own allocation of 0: own 0, type 18 → 0", () => {
    expect(allocatedDays(0, 18)).toBe(0);
  });

  it("gives no limit when both are empty: own none, type none → null", () => {
    expect(allocatedDays(null, null)).toBeNull();
  });

  it("uses the own allocation when the type has no limit: own 5, type none → 5", () => {
    expect(allocatedDays(5, null)).toBe(5);
  });
});

describe("balance", () => {
  it("allocated 18, approved 3 days, pending 2 days → 18, 3, 2, 13", () => {
    const requests = [
      request("approved", "2026-03-02", "2026-03-04"),
      request("pending", "2026-03-09", "2026-03-10"),
    ];
    expect(balance(18, requests, "annual", 2026, NONE)).toEqual({
      allocated: 18,
      used: 3,
      pending: 2,
      available: 13,
    });
  });

  it("with no requests → 18, 0, 0, 18", () => {
    expect(balance(18, [], "annual", 2026, NONE)).toEqual({
      allocated: 18,
      used: 0,
      pending: 0,
      available: 18,
    });
  });

  it("counts rejected and cancelled requests for nothing", () => {
    const requests = [
      request("rejected", "2026-03-02", "2026-03-04"),
      request("cancelled", "2026-03-09", "2026-03-10"),
    ];
    expect(balance(18, requests, "annual", 2026, NONE)).toEqual({
      allocated: 18,
      used: 0,
      pending: 0,
      available: 18,
    });
  });

  it("counts a request of another leave type for nothing", () => {
    const requests = [
      request("approved", "2026-03-02", "2026-03-04", { leaveTypeId: "sick" }),
      request("pending", "2026-03-09", "2026-03-10", { leaveTypeId: "sick" }),
    ];
    expect(balance(18, requests, "annual", 2026, NONE)).toEqual({
      allocated: 18,
      used: 0,
      pending: 0,
      available: 18,
    });
  });

  it("counts a request in 2027 for 2027 and not for 2026", () => {
    // Mon 4 to Wed 6 January 2027: 3 working days.
    const requests = [request("approved", "2027-01-04", "2027-01-06")];
    expect(balance(18, requests, "annual", 2027, NONE)).toEqual({
      allocated: 18,
      used: 3,
      pending: 0,
      available: 15,
    });
    expect(balance(18, requests, "annual", 2026, NONE)).toEqual({
      allocated: 18,
      used: 0,
      pending: 0,
      available: 18,
    });
  });

  it("counts a half day as 0.5", () => {
    const requests = [
      request("approved", "2026-03-04", "2026-03-04", { halfDay: true }),
      request("pending", "2026-03-05", "2026-03-05", { halfDay: true }),
    ];
    expect(balance(18, requests, "annual", 2026, NONE)).toEqual({
      allocated: 18,
      used: 0.5,
      pending: 0.5,
      available: 17,
    });
  });

  it("counts only the working days of a request across a weekend and a holiday", () => {
    // Thu 5 to Tue 10 March, with Mon 9 a holiday: Thu, Fri and Tue → 3.
    const requests = [request("approved", "2026-03-05", "2026-03-10")];
    expect(balance(18, requests, "annual", 2026, new Set(["2026-03-09"]))).toEqual({
      allocated: 18,
      used: 3,
      pending: 0,
      available: 15,
    });
  });

  it("with no limit gives no available, and still counts used and pending", () => {
    const requests = [
      request("approved", "2026-03-02", "2026-03-04"),
      request("pending", "2026-03-09", "2026-03-10"),
    ];
    expect(balance(null, requests, "annual", 2026, NONE)).toEqual({
      allocated: null,
      used: 3,
      pending: 2,
      available: null,
    });
  });

  it("gives a negative available when used is above allocated: allocated 2, approved 3 → −1", () => {
    const requests = [request("approved", "2026-03-02", "2026-03-04")];
    expect(balance(2, requests, "annual", 2026, NONE)).toEqual({
      allocated: 2,
      used: 3,
      pending: 0,
      available: -1,
    });
  });

  it("lowers used by 1 when a holiday is added inside an approved request", () => {
    const requests = [request("approved", "2026-03-02", "2026-03-06")];
    const before = balance(18, requests, "annual", 2026, NONE);
    const after = balance(18, requests, "annual", 2026, new Set(["2026-03-04"]));
    expect(before.used).toBe(5);
    expect(after.used).toBe(4);
    expect(after.available).toBe(14);
  });
});

describe("buildCards", () => {
  // Given out of order on purpose; sortOrder decides the order of the cards.
  const fourTypes: LeaveType[] = [
    { id: "sick", name: "Sick", daysPerYear: 10, isActive: true, sortOrder: 2 },
    { id: "unpaid", name: "Unpaid", daysPerYear: null, isActive: true, sortOrder: 4 },
    { id: "annual", name: "Annual", daysPerYear: 18, isActive: true, sortOrder: 1 },
    { id: "casual", name: "Casual", daysPerYear: 6, isActive: true, sortOrder: 3 },
  ];

  it("gives four active types four cards, in sortOrder", () => {
    const cards = buildCards(fourTypes, [], [], 2026, NONE);
    expect(cards.map((card) => card.leaveTypeId)).toEqual(["annual", "sick", "casual", "unpaid"]);
    expect(cards[0]).toEqual({
      leaveTypeId: "annual",
      name: "Annual",
      allocated: 18,
      used: 0,
      pending: 0,
      available: 18,
      given: { days: 18, why: "company_default", yearlyDays: 18, monthsLeft: null },
      requests: [],
    });
    expect(cards[3]).toEqual({
      leaveTypeId: "unpaid",
      name: "Unpaid",
      allocated: null,
      used: 0,
      pending: 0,
      available: null,
      given: { days: null, why: "company_default", yearlyDays: null, monthsLeft: null },
      requests: [],
    });
  });

  it("lets an own allocation beat the type's days", () => {
    const allocations: Allocation[] = [{ leaveTypeId: "annual", year: 2026, days: 20 }];
    const requests = [request("approved", "2026-03-02", "2026-03-04")];
    const cards = buildCards(fourTypes, allocations, requests, 2026, NONE);
    expect(cards.find((card) => card.leaveTypeId === "annual")).toEqual({
      leaveTypeId: "annual",
      name: "Annual",
      allocated: 20,
      used: 3,
      pending: 0,
      available: 17,
      given: { days: 20, why: "company_default", yearlyDays: 20, monthsLeft: null },
      requests: [{ startDate: "2026-03-02", endDate: "2026-03-04", halfDay: false, status: "approved", days: 3 }],
    });
    expect(cards.find((card) => card.leaveTypeId === "sick")?.allocated).toBe(10);
  });

  it("gives a person with no allocations each type's days", () => {
    const cards = buildCards(fourTypes, [], [], 2026, NONE);
    expect(cards.map((card) => card.allocated)).toEqual([18, 10, 6, null]);
  });

  it("gives no card for an inactive type with no days used or pending", () => {
    const types: LeaveType[] = [
      ...fourTypes,
      { id: "study", name: "Study", daysPerYear: 5, isActive: false, sortOrder: 5 },
    ];
    const cards = buildCards(types, [], [], 2026, NONE);
    expect(cards.map((card) => card.leaveTypeId)).toEqual(["annual", "sick", "casual", "unpaid"]);
  });

  it("gives a card for an inactive type with a pending request this year", () => {
    const types: LeaveType[] = [
      ...fourTypes,
      { id: "study", name: "Study", daysPerYear: 5, isActive: false, sortOrder: 5 },
    ];
    const requests = [request("pending", "2026-03-09", "2026-03-10", { leaveTypeId: "study" })];
    const cards = buildCards(types, [], requests, 2026, NONE);
    expect(cards.map((card) => card.leaveTypeId)).toEqual([
      "annual",
      "sick",
      "casual",
      "unpaid",
      "study",
    ]);
    expect(cards[4]).toMatchObject({
      leaveTypeId: "study",
      name: "Study",
      allocated: 5,
      used: 0,
      pending: 2,
      available: 3,
    });
  });

  it("gives a card for an inactive type with days used this year", () => {
    const types: LeaveType[] = [
      { id: "study", name: "Study", daysPerYear: 5, isActive: false, sortOrder: 5 },
    ];
    const requests = [request("approved", "2026-03-04", "2026-03-04", { leaveTypeId: "study" })];
    const cards = buildCards(types, [], requests, 2026, NONE);
    expect(cards.map((card) => card.leaveTypeId)).toEqual(["study"]);
    expect(cards[0]?.used).toBe(1);
  });

  it("ignores allocations of another year", () => {
    const allocations: Allocation[] = [
      { leaveTypeId: "annual", year: 2025, days: 25 },
      { leaveTypeId: "annual", year: 2027, days: 30 },
    ];
    const cards = buildCards(fourTypes, allocations, [], 2026, NONE);
    expect(cards.find((card) => card.leaveTypeId === "annual")?.allocated).toBe(18);
  });
});

// Late joiners, days set by HR and the breakdown (006 Story 9 checks 4 and 6; PRD LV-1 and LV-7,
// red lines of 5 Dec 2026; specs/006-ui-polish/contracts/balances.md; task T056).
// Yearly days: Annual 18, Sick 10, Casual 6, Unpaid no limit.

describe("monthsLeftInJoinYear", () => {
  it("joined 15 July 2026, year 2026 → 6 (July counts)", () => {
    expect(monthsLeftInJoinYear("2026-07-15", 2026)).toBe(6);
  });

  it("joined 1 January 2026 → 12; joined 5 December 2026 → 1", () => {
    expect(monthsLeftInJoinYear("2026-01-01", 2026)).toBe(12);
    expect(monthsLeftInJoinYear("2026-12-05", 2026)).toBe(1);
  });

  it("is null in any other year, before or after the join year", () => {
    expect(monthsLeftInJoinYear("2026-07-15", 2027)).toBeNull();
    expect(monthsLeftInJoinYear("2026-07-15", 2025)).toBeNull();
  });

  it("is null with no join date or one that is not YYYY-MM-DD", () => {
    expect(monthsLeftInJoinYear(null, 2026)).toBeNull();
    expect(monthsLeftInJoinYear("2026-13-01", 2026)).toBeNull();
    expect(monthsLeftInJoinYear("July 2026", 2026)).toBeNull();
  });
});

describe("lateJoinerDays: yearly days × months left ÷ 12, rounded down to 0.5", () => {
  it.each([
    [18, 6, 9],
    [10, 5, 4], // 4.17
    [6, 7, 3.5],
    [18, 1, 1.5],
    [10, 1, 0.5], // 0.83
    [6, 1, 0.5],
    [18, 12, 18],
    [20, 6, 10],
    [18.5, 7, 10.5], // 10.79
    [7.5, 4, 2.5],
    [0, 6, 0],
  ])("%s days, %s months left → %s", (yearly, months, expected) => {
    expect(lateJoinerDays(yearly, months)).toBe(expected);
  });

  it("never loses a half day to rounding: 9 days × 8 months ÷ 12 = 6 exactly", () => {
    expect(lateJoinerDays(9, 8)).toBe(6);
    expect(lateJoinerDays(1.5, 4)).toBe(0.5);
  });
});

describe("daysGiven", () => {
  it("joined 15 July 2026, no row, Annual 18, year 2026 → 9, joined this year", () => {
    expect(daysGiven(undefined, 18, "2026-07-15", 2026)).toEqual({
      days: 9,
      why: "joined_this_year",
      yearlyDays: 18,
      monthsLeft: 6,
    });
  });

  it("joined 3 August 2026, Sick 10 → 4", () => {
    expect(daysGiven(undefined, 10, "2026-08-03", 2026).days).toBe(4);
  });

  it("joined 1 June 2026, Casual 6 → 3.5", () => {
    expect(daysGiven(undefined, 6, "2026-06-01", 2026).days).toBe(3.5);
  });

  it("a row (set for everyone) is the yearly number and is cut too: 20 → 10", () => {
    const row: Allocation = { leaveTypeId: "annual", year: 2026, days: 20 };
    expect(daysGiven(row, 18, "2026-07-15", 2026)).toEqual({
      days: 10,
      why: "joined_this_year",
      yearlyDays: 20,
      monthsLeft: 6,
    });
  });

  it("only in the join year: joined July 2026, year 2027 → the full 18", () => {
    expect(daysGiven(undefined, 18, "2026-07-15", 2027)).toEqual({
      days: 18,
      why: "company_default",
      yearlyDays: 18,
      monthsLeft: null,
    });
  });

  it("a January joiner keeps the full year, as the company default", () => {
    expect(daysGiven(undefined, 18, "2026-01-10", 2026)).toMatchObject({ days: 18, why: "company_default" });
  });

  it("only for limited types: Unpaid (no limit) stays no limit for a July joiner", () => {
    expect(daysGiven(undefined, null, "2026-07-15", 2026)).toEqual({
      days: null,
      why: "company_default",
      yearlyDays: null,
      monthsLeft: null,
    });
  });

  it("someone who joined in an earlier year gets the row's days", () => {
    const row: Allocation = { leaveTypeId: "annual", year: 2026, days: 18 };
    expect(daysGiven(row, 18, "2025-03-01", 2026)).toMatchObject({ days: 18, why: "company_default" });
  });
});

describe("buildCards: late joiners and the breakdown", () => {
  const types: LeaveType[] = [
    { id: "annual", name: "Annual", daysPerYear: 18, isActive: true, sortOrder: 1 },
    { id: "sick", name: "Sick", daysPerYear: 10, isActive: true, sortOrder: 2 },
    { id: "unpaid", name: "Unpaid", daysPerYear: null, isActive: true, sortOrder: 3 },
  ];

  it("a July joiner's cards: Annual 9, Sick 5, Unpaid no limit; available follows", () => {
    const requests = [request("approved", "2026-08-03", "2026-08-05")];
    const cards = buildCards(types, [], requests, 2026, NONE, "2026-07-15");
    expect(cards.map((card) => card.allocated)).toEqual([9, 5, null]);
    expect(cards[0]).toMatchObject({ used: 3, pending: 0, available: 6 });
    expect(cards[0]?.given).toEqual({
      days: 9,
      why: "joined_this_year",
      yearlyDays: 18,
      monthsLeft: 6,
    });
  });

  it("with no join date given, nothing is cut (the old behaviour)", () => {
    const cards = buildCards(types, [], [], 2026, NONE);
    expect(cards.map((card) => card.allocated)).toEqual([18, 10, null]);
  });

  it("lists each approved and pending request of that type and year, oldest first, with its days", () => {
    const requests: BalanceRequest[] = [
      request("pending", "2026-03-09", "2026-03-10", { id: "r2" }),
      request("approved", "2026-03-02", "2026-03-04", { id: "r1" }),
      request("pending", "2026-06-08", "2026-06-08", { id: "r3", halfDay: true }),
      request("rejected", "2026-04-06", "2026-04-07", { id: "r4" }),
      request("cancelled", "2026-04-13", "2026-04-14", { id: "r5" }),
      request("approved", "2027-01-04", "2027-01-05", { id: "r6" }),
      request("approved", "2026-05-04", "2026-05-04", { id: "r7", leaveTypeId: "sick" }),
    ];
    const cards = buildCards(types, [], requests, 2026, NONE);
    expect(cards[0]?.requests).toEqual([
      { id: "r1", startDate: "2026-03-02", endDate: "2026-03-04", halfDay: false, status: "approved", days: 3 },
      { id: "r2", startDate: "2026-03-09", endDate: "2026-03-10", halfDay: false, status: "pending", days: 2 },
      { id: "r3", startDate: "2026-06-08", endDate: "2026-06-08", halfDay: true, status: "pending", days: 0.5 },
    ]);
    expect(cards[1]?.requests.map((r) => r.id)).toEqual(["r7"]);
    expect(cards[0]).toMatchObject({ used: 3, pending: 2.5 });
  });

  it("the breakdown adds up: given days − each request's days = available", () => {
    const requests = [
      request("approved", "2026-08-03", "2026-08-05"),
      request("pending", "2026-09-07", "2026-09-07"),
    ];
    const [annual] = buildCards(types, [], requests, 2026, NONE, "2026-07-15");
    const taken = annual!.requests.reduce((sum, r) => sum + r.days, 0);
    expect((annual!.given.days ?? 0) - taken).toBe(annual!.available);
  });
});

// Days left after, on an approval row (006 Story 11 check 2; task T094): the person's days of that
// type and year once this request is approved: the days given, less the approved days, less this
// request. Waiting requests are not taken off: they are still to be decided, each on its own. It is
// the approval's own balance check written as a number, so it is below 0 exactly when that check
// would refuse the approval, and never a number of days left that the approval would refuse.
describe("daysLeftAfter", () => {
  const thisRequest = { id: "this", leaveTypeId: "annual", startDate: "2026-03-02", endDate: "2026-03-03", halfDay: false };

  it("no limit: null", () => {
    expect(daysLeftAfter(null, [], thisRequest, NONE)).toBeNull();
  });

  it("18 given, none used, 2 working days asked: 16 left after", () => {
    expect(daysLeftAfter(18, [], thisRequest, NONE)).toBe(16);
  });

  it("takes off approved days of the same type and year", () => {
    const used = [request("approved", "2026-03-09", "2026-03-10")];
    expect(daysLeftAfter(18, used, thisRequest, NONE)).toBe(14);
  });

  it("leaves out other waiting requests, other types, other years and closed requests", () => {
    const others = [
      request("pending", "2026-03-09", "2026-03-10"),
      request("approved", "2026-03-09", "2026-03-10", { leaveTypeId: "sick" }),
      request("approved", "2025-03-03", "2025-03-04"),
      request("rejected", "2026-03-04", "2026-03-04"),
      request("cancelled", "2026-03-05", "2026-03-05"),
    ];
    expect(daysLeftAfter(18, others, thisRequest, NONE)).toBe(16);
  });

  it("the request itself is counted once, even when the list holds it", () => {
    const listed = [request("pending", "2026-03-02", "2026-03-03", { id: "this" }), request("approved", "2026-03-02", "2026-03-03", { id: "this" })];
    expect(daysLeftAfter(18, listed, thisRequest, NONE)).toBe(16);
  });

  it("counts working days only: a holiday and the weekend are not taken off", () => {
    const fiveDays = { ...thisRequest, startDate: "2026-03-05", endDate: "2026-03-10" };
    expect(daysLeftAfter(18, [], fiveDays, new Set(["2026-03-09"]))).toBe(15);
  });

  it("a half day takes off 0.5", () => {
    expect(daysLeftAfter(18, [], { ...thisRequest, endDate: "2026-03-02", halfDay: true }, NONE)).toBe(17.5);
  });

  it("an exact balance leaves 0", () => {
    expect(daysLeftAfter(2, [], thisRequest, NONE)).toBe(0);
  });

  it("one day short is below 0", () => {
    expect(daysLeftAfter(1, [], thisRequest, NONE)).toBe(-1);
  });

  it("goes by the year the request starts in", () => {
    const acrossNewYear = { ...thisRequest, startDate: "2026-12-31", endDate: "2026-12-31" };
    const used = [request("approved", "2026-12-30", "2026-12-30"), request("approved", "2027-01-04", "2027-01-04")];
    expect(daysLeftAfter(3, used, acrossNewYear, NONE)).toBe(1);
  });

  describe("agrees with the approval's own balance check", () => {
    const TYPES: LeaveType[] = [
      { id: "annual", name: "Annual", daysPerYear: 18, isActive: true, sortOrder: 1 },
      { id: "unpaid", name: "Unpaid", daysPerYear: null, isActive: true, sortOrder: 2 },
    ];

    function row(id: string, status: RequestRow["status"], startDate: string, endDate: string, halfDay = false, leaveTypeId = "annual"): RequestRow {
      return { id, employeeId: "sara", leaveTypeId, startDate, endDate, halfDay, reason: null, status, decidedBy: null, decidedAt: null, decisionComment: null };
    }

    // [name, days given this year, the request, Sara's other requests]
    const CASES: [string, number, RequestRow, RequestRow[]][] = [
      ["fits with room", 18, row("r", "pending", "2026-03-02", "2026-03-03"), []],
      ["exact balance", 2, row("r", "pending", "2026-03-02", "2026-03-03"), []],
      ["half a day short", 1.5, row("r", "pending", "2026-03-02", "2026-03-03"), []],
      ["half day into the last half", 0.5, row("r", "pending", "2026-03-02", "2026-03-02", true), []],
      ["half day with nothing left", 0, row("r", "pending", "2026-03-02", "2026-03-02", true), []],
      ["approved days fill it", 3, row("r", "pending", "2026-03-02", "2026-03-03"), [row("a", "approved", "2026-03-09", "2026-03-10")]],
      ["approved days leave just enough", 4, row("r", "pending", "2026-03-02", "2026-03-03"), [row("a", "approved", "2026-03-09", "2026-03-10")]],
      ["another waiting request does not block it", 2, row("r", "pending", "2026-03-02", "2026-03-03"), [row("w", "pending", "2026-03-09", "2026-03-10")]],
      ["a weekend-only request takes nothing", 0, row("r", "pending", "2026-03-07", "2026-03-08"), []],
    ];

    it.each(CASES)("%s", (_name, given, req, others) => {
      const snapshot = {
        leaveTypes: TYPES,
        allocations: [{ leaveTypeId: "annual", year: 2026, days: given }],
        requests: [req, ...others],
        holidays: NONE,
      };
      const approval = decideApprove(req, { status: "active", fullName: "Sara Khan" }, snapshot, { deciderId: "arjun", now: "2026-03-01T09:00:00Z" });
      const left = daysLeftAfter(given, [req, ...others], req, NONE);

      expect(left).not.toBeNull();
      expect(left! >= 0).toBe(approval.ok);
      if (!approval.ok) {
        // The refusal's own numbers: what is left, less what this request needs.
        expect(left).toBe(approval.details!.available! - approval.details!.needed!);
      }
    });

    // Review fix (006 T120): across the new year, with a holiday on 1 Jan in the next year.
    it.each([
      ["exactly enough across the new year", 6, true],
      ["half a day short across the new year", 5.5, false],
    ])("%s", (_name, given, fits) => {
      const req = row("r", "pending", "2026-12-28", "2027-01-05");
      const holidays = new Set(["2027-01-01"]);
      const snapshot = { leaveTypes: TYPES, allocations: [{ leaveTypeId: "annual", year: 2026, days: given }], requests: [req], holidays };
      const approval = decideApprove(req, { status: "active", fullName: "Sara Khan" }, snapshot, { deciderId: "arjun", now: "2026-12-01T09:00:00Z" });
      const left = daysLeftAfter(given, [req], req, holidays);

      expect(approval.ok).toBe(fits);
      expect(left! >= 0).toBe(approval.ok);
      expect(left).toBe(given - 6);
    });

    it("a type with no limit: null, and the approval never refuses for days", () => {
      const req = row("r", "pending", "2026-03-02", "2026-03-31", false, "unpaid");
      const approval = decideApprove(req, { status: "active", fullName: "Sara Khan" }, { leaveTypes: TYPES, allocations: [], requests: [req], holidays: NONE }, { deciderId: "arjun", now: "2026-03-01T09:00:00Z" });
      expect(approval.ok).toBe(true);
      expect(daysLeftAfter(null, [req], req, NONE)).toBeNull();
    });
  });
});

// v1.2.1 (006 Story 12 check 28): the Approve and Reject dialogs show the days left on the
// person's own balance card, so the two never disagree. `available` already has every waiting
// request of that type and year taken off, this one too: approving leaves it as it is, rejecting
// gives this request's days back.
describe("decisionDaysLeft", () => {
  it("no limit: null for both", () => {
    expect(decisionDaysLeft(null, 2, "approve")).toBeNull();
    expect(decisionDaysLeft(null, 2, "reject")).toBeNull();
  });

  it("Approve: the card's number, with nothing after", () => {
    expect(decisionDaysLeft(11, 2, "approve")).toEqual({ left: 11, after: null });
  });

  it("Reject: the card's number, and this request's days back after", () => {
    expect(decisionDaysLeft(11, 2, "reject")).toEqual({ left: 11, after: 13 });
  });

  it("a half day comes back as 0.5", () => {
    expect(decisionDaysLeft(4, 0.5, "reject")).toEqual({ left: 4, after: 4.5 });
  });

  it("an exact balance: 0 left is shown, on both sides", () => {
    expect(decisionDaysLeft(0, 2, "approve")).toEqual({ left: 0, after: null });
    expect(decisionDaysLeft(0, 2, "reject")).toEqual({ left: 0, after: 2 });
  });

  it("below zero (waiting requests that add up to more than is left): no line, never a negative number", () => {
    expect(decisionDaysLeft(-0.5, 2, "approve")).toBeNull();
    expect(decisionDaysLeft(-1, 2, "reject")).toBeNull();
  });

  it("Sara's case: 18 given, 3 approved, this request and another waiting of 2 days each → 11 on her card and in both dialogs", () => {
    const sara = [
      request("approved", "2026-03-02", "2026-03-04"),
      request("pending", "2026-03-05", "2026-03-06", { id: "this" }),
      request("pending", "2026-03-09", "2026-03-10", { id: "other" }),
    ];
    const card = balance(18, sara, "annual", 2026, NONE);
    expect(card.available).toBe(11);
    expect(decisionDaysLeft(card.available, 2, "approve")).toEqual({ left: 11, after: null });
    expect(decisionDaysLeft(card.available, 2, "reject")).toEqual({ left: 11, after: 13 });
    // The approval's own check is unchanged: it counts approved days only, so this one still fits.
    expect(daysLeftAfter(18, sara, { id: "this", leaveTypeId: "annual", startDate: "2026-03-05", endDate: "2026-03-06", halfDay: false }, NONE)).toBe(13);
  });
});
