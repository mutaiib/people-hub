import { describe, expect, it } from "vitest";
import {
  allocatedDays,
  balance,
  buildCards,
  type Allocation,
  type BalanceRequest,
  type LeaveType,
} from "@/lib/domain/leave-balance";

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
    });
    expect(cards[3]).toEqual({
      leaveTypeId: "unpaid",
      name: "Unpaid",
      allocated: null,
      used: 0,
      pending: 0,
      available: null,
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
    expect(cards[4]).toEqual({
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
