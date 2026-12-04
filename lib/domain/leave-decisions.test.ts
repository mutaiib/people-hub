import { describe, expect, it } from "vitest";
import {
  decideApply,
  decideCancel,
  type LeaveRefusal,
  type LeaveSnapshot,
  type RequestRow,
} from "@/lib/domain/leave-decisions";
import type { Allocation, LeaveType } from "@/lib/domain/leave-balance";

// One pure decision per leave change: a refusal, or exactly what to write and log
// (contracts/changes.md §1 "leave-decisions.ts"; data-model.md "leave_requests: what each change
// sets", "Leave rules" and "activity_log"; FR-007 to FR-014; LV-2 to LV-4). Cancel: FR-026 and
// FR-027, LV-6 (tasks T035 and T036).

// A small snapshot, built by hand. Sara asks; today is Friday 4 December 2026.
//
//   Leave types: Annual 18, Sick 10, Unpaid (no limit), Study 5 (inactive).
//   Sara's own allocations: Annual 18 and Sick 10, for 2026 and for 2027.
//   Holidays: Friday 25 December 2026 and Tuesday 26 January 2027.
//
// Dates used below (2 March 2026 is a Monday):
//   2026-03-02 to 2026-03-23 → 16 working days; 2026-03-02 to 2026-03-25 → 18.
//   2026-06-06 is a Saturday, 2026-06-07 a Sunday, 2026-06-08 a Monday.

const TODAY = "2026-12-04";
const ctx = { employeeId: "sara", newId: "req-new", today: TODAY };

const leaveTypes: LeaveType[] = [
  { id: "annual", name: "Annual", daysPerYear: 18, isActive: true, sortOrder: 1 },
  { id: "sick", name: "Sick", daysPerYear: 10, isActive: true, sortOrder: 2 },
  { id: "unpaid", name: "Unpaid", daysPerYear: null, isActive: true, sortOrder: 3 },
  { id: "study", name: "Study", daysPerYear: 5, isActive: false, sortOrder: 4 },
];

const ownAllocations: Allocation[] = [
  { leaveTypeId: "annual", year: 2026, days: 18 },
  { leaveTypeId: "sick", year: 2026, days: 10 },
  { leaveTypeId: "annual", year: 2027, days: 18 },
  { leaveTypeId: "sick", year: 2027, days: 10 },
];

const holidays: ReadonlySet<string> = new Set(["2026-12-25", "2027-01-26"]);

function snapshot(
  requests: RequestRow[] = [],
  allocations: Allocation[] = ownAllocations,
): LeaveSnapshot {
  return { leaveTypes, allocations, requests, holidays };
}

/** One of Sara's earlier requests. */
function earlier(
  id: string,
  leaveTypeId: string,
  startDate: string,
  endDate: string,
  status: RequestRow["status"],
  halfDay = false,
): RequestRow {
  return {
    id,
    employeeId: "sara",
    leaveTypeId,
    startDate,
    endDate,
    halfDay,
    reason: null,
    status,
    decidedBy: status === "pending" ? null : "arjun",
    decidedAt: status === "pending" ? null : "2026-02-01T09:00:00.000Z",
    decisionComment: status === "rejected" ? "Busy week" : null,
  };
}

/** The apply form as it arrives: text values, half day as "on" or missing. */
function form(
  leaveTypeId: string,
  startDate: string,
  endDate: string,
  extra: Record<string, string | undefined> = {},
): Record<string, string | undefined> {
  return { leaveTypeId, startDate, endDate, ...extra };
}

const HALF_DAY = { halfDay: "on" };

/** Every refusal from decideApply carries this year and next year (contracts/changes.md §1). */
const YEARS = { thisYear: 2026, nextYear: 2027 };

function refusal(result: ReturnType<typeof decideApply>): LeaveRefusal {
  if (result.ok) {
    throw new Error(`expected a refusal, got ok: ${JSON.stringify(result)}`);
  }
  return result;
}

function accepted(result: ReturnType<typeof decideApply>) {
  if (!result.ok) {
    throw new Error(`expected ok, got a refusal: ${JSON.stringify(result)}`);
  }
  return result;
}

describe("decideApply: a good request", () => {
  it("gives a pending row with the id and employee id from ctx, and empty decision fields", () => {
    const result = accepted(
      decideApply(form("annual", "2026-12-07", "2026-12-09", { reason: "Family visit" }), snapshot(), ctx),
    );
    expect(result.row).toEqual({
      id: "req-new",
      employeeId: "sara",
      leaveTypeId: "annual",
      startDate: "2026-12-07",
      endDate: "2026-12-09",
      halfDay: false,
      reason: "Family visit",
      status: "pending",
      decidedBy: null,
      decidedAt: null,
      decisionComment: null,
    });
  });

  it("gives a leave.apply log entry with before null, column names, and no day count", () => {
    const result = accepted(
      decideApply(form("annual", "2026-12-07", "2026-12-09", { reason: "Family visit" }), snapshot(), ctx),
    );
    expect(result.log).toEqual({
      action: "leave.apply",
      entityType: "leave_request",
      entityId: "req-new",
      before: null,
      after: {
        employee_id: "sara",
        leave_type_id: "annual",
        start_date: "2026-12-07",
        end_date: "2026-12-09",
        half_day: false,
        reason: "Family visit",
        status: "pending",
      },
    });
  });

  it("uses the checked values: trimmed text, half day on, an empty reason as null", () => {
    const result = accepted(
      decideApply(
        form(" annual ", " 2026-12-08 ", "2026-12-08", { halfDay: "on", reason: "   " }),
        snapshot(),
        ctx,
      ),
    );
    expect(result.row).toMatchObject({
      leaveTypeId: "annual",
      startDate: "2026-12-08",
      endDate: "2026-12-08",
      halfDay: true,
      reason: null,
    });
    expect(result.log.after).toMatchObject({ half_day: true, reason: null });
  });

  it("ignores an employeeId (and any id) in raw: the person comes from ctx only", () => {
    const result = accepted(
      decideApply(
        form("annual", "2026-12-07", "2026-12-07", { employeeId: "priya", id: "forged-id" }),
        snapshot(),
        ctx,
      ),
    );
    expect(result.row.employeeId).toBe("sara");
    expect(result.row.id).toBe("req-new");
    expect(result.log.entityId).toBe("req-new");
    expect(result.log.after).toMatchObject({ employee_id: "sara" });
  });

  it("does not change the snapshot it was given", () => {
    const requests = [earlier("r1", "annual", "2026-06-08", "2026-06-12", "pending")];
    const snap = snapshot(requests);
    const copy = JSON.stringify({ ...snap, holidays: [...snap.holidays] });
    decideApply(form("annual", "2026-12-07", "2026-12-09"), snap, ctx);
    expect(JSON.stringify({ ...snap, holidays: [...snap.holidays] })).toBe(copy);
  });
});

describe("decideApply: step 1, the form checks", () => {
  it("refuses an empty form with the three required keys together", () => {
    expect(refusal(decideApply({}, snapshot(), ctx))).toEqual({
      ok: false,
      fieldErrors: {
        leaveTypeId: "leave_type_required",
        startDate: "start_date_required",
        endDate: "end_date_required",
      },
      details: YEARS,
    });
  });

  it("refuses a year that is not this year or next, with thisYear and nextYear in details", () => {
    expect(refusal(decideApply(form("annual", "2028-01-03", "2028-01-03"), snapshot(), ctx))).toEqual({
      ok: false,
      fieldErrors: { startDate: "year_not_allowed" },
      details: YEARS,
    });
  });

  it("stops at the form checks before it looks at the leave type (an unknown type and a bad end date)", () => {
    expect(refusal(decideApply(form("nope", "2026-12-09", "2026-12-07"), snapshot(), ctx))).toEqual({
      ok: false,
      fieldErrors: { endDate: "end_before_start" },
      details: YEARS,
    });
  });
});

describe("decideApply: step 2, the leave type", () => {
  it("refuses a leave type that is not in the snapshot", () => {
    expect(refusal(decideApply(form("nope", "2026-12-07", "2026-12-07"), snapshot(), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "leave_type_not_available" },
      details: YEARS,
    });
  });

  it("refuses an inactive leave type", () => {
    expect(refusal(decideApply(form("study", "2026-12-07", "2026-12-07"), snapshot(), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "leave_type_not_available" },
      details: YEARS,
    });
  });

  it("checks the type before an overlap", () => {
    const requests = [earlier("r1", "annual", "2026-12-07", "2026-12-07", "pending")];
    expect(refusal(decideApply(form("study", "2026-12-07", "2026-12-07"), snapshot(requests), ctx)).fieldErrors).toEqual({
      leaveTypeId: "leave_type_not_available",
    });
  });

  it("accepts an active type with a request of the inactive type on other dates", () => {
    const requests = [earlier("r1", "study", "2026-06-08", "2026-06-08", "approved")];
    expect(decideApply(form("sick", "2026-12-07", "2026-12-07"), snapshot(requests), ctx).ok).toBe(true);
  });
});

describe("decideApply: step 3, overlap", () => {
  // Sara's earlier request runs Tuesday 9 June to Thursday 11 June 2026.
  const TUE = "2026-06-09";
  const THU = "2026-06-11";

  it("refuses an overlap with a pending request, with that request's dates", () => {
    const requests = [earlier("r1", "annual", TUE, THU, "pending")];
    expect(refusal(decideApply(form("annual", "2026-06-10", "2026-06-10"), snapshot(requests), ctx))).toEqual({
      ok: false,
      fieldErrors: { startDate: "overlap" },
      details: { start: TUE, end: THU, ...YEARS },
    });
  });

  it("refuses an overlap with an approved request, with that request's dates", () => {
    const requests = [earlier("r1", "annual", TUE, THU, "approved")];
    expect(refusal(decideApply(form("annual", "2026-06-08", "2026-06-12"), snapshot(requests), ctx))).toEqual({
      ok: false,
      fieldErrors: { startDate: "overlap" },
      details: { start: TUE, end: THU, ...YEARS },
    });
  });

  it("refuses an overlap with a request of another leave type", () => {
    const requests = [earlier("r1", "sick", TUE, THU, "approved")];
    expect(refusal(decideApply(form("unpaid", THU, "2026-06-12"), snapshot(requests), ctx)).fieldErrors).toEqual({
      startDate: "overlap",
    });
  });

  it("refuses one shared day at each end", () => {
    const requests = [earlier("r1", "annual", TUE, THU, "pending")];
    expect(refusal(decideApply(form("annual", "2026-06-08", TUE), snapshot(requests), ctx)).fieldErrors).toEqual({
      startDate: "overlap",
    });
    expect(refusal(decideApply(form("annual", THU, "2026-06-12"), snapshot(requests), ctx)).fieldErrors).toEqual({
      startDate: "overlap",
    });
  });

  it("refuses a half day on the same date as another half day", () => {
    const requests = [earlier("r1", "annual", TUE, TUE, "pending", true)];
    expect(refusal(decideApply(form("annual", TUE, TUE, HALF_DAY), snapshot(requests), ctx)).fieldErrors).toEqual({
      startDate: "overlap",
    });
  });

  it("names the request that starts first when two overlap", () => {
    const requests = [
      earlier("r2", "sick", "2026-06-11", "2026-06-12", "pending"),
      earlier("r1", "annual", "2026-06-08", "2026-06-09", "approved"),
    ];
    expect(refusal(decideApply(form("unpaid", "2026-06-08", "2026-06-12"), snapshot(requests), ctx)).details).toEqual({
      start: "2026-06-08",
      end: "2026-06-09",
      ...YEARS,
    });
  });

  it("accepts the same dates as a rejected request", () => {
    const requests = [earlier("r1", "annual", TUE, THU, "rejected")];
    expect(decideApply(form("annual", TUE, THU), snapshot(requests), ctx).ok).toBe(true);
  });

  it("accepts the same dates as a cancelled request", () => {
    const requests = [earlier("r1", "annual", TUE, THU, "cancelled")];
    expect(decideApply(form("annual", TUE, THU), snapshot(requests), ctx).ok).toBe(true);
  });

  it("accepts dates that touch: ending the day before, and starting the day after", () => {
    const requests = [earlier("r1", "annual", TUE, THU, "pending")];
    expect(decideApply(form("annual", "2026-06-08", "2026-06-08"), snapshot(requests), ctx).ok).toBe(true);
    expect(decideApply(form("annual", "2026-06-12", "2026-06-12"), snapshot(requests), ctx).ok).toBe(true);
  });

  it("checks overlap before the working-day count (a weekend inside an approved request)", () => {
    const requests = [earlier("r1", "annual", "2026-06-05", "2026-06-08", "approved")];
    expect(refusal(decideApply(form("annual", "2026-06-06", "2026-06-07"), snapshot(requests), ctx)).fieldErrors).toEqual({
      startDate: "overlap",
    });
  });
});

describe("decideApply: step 4, zero working days", () => {
  it("refuses a weekend only", () => {
    expect(refusal(decideApply(form("annual", "2026-06-06", "2026-06-07"), snapshot(), ctx))).toEqual({
      ok: false,
      fieldErrors: { startDate: "no_working_days" },
      details: YEARS,
    });
  });

  it("refuses one holiday", () => {
    expect(refusal(decideApply(form("annual", "2026-12-25", "2026-12-25"), snapshot(), ctx)).fieldErrors).toEqual({
      startDate: "no_working_days",
    });
  });

  it("refuses a half day on a holiday", () => {
    expect(refusal(decideApply(form("annual", "2026-12-25", "2026-12-25", HALF_DAY), snapshot(), ctx)).fieldErrors).toEqual({
      startDate: "no_working_days",
    });
  });

  it("refuses a half day on a Saturday", () => {
    expect(refusal(decideApply(form("annual", "2026-06-06", "2026-06-06", HALF_DAY), snapshot(), ctx)).fieldErrors).toEqual({
      startDate: "no_working_days",
    });
  });

  it("refuses a holiday next year on a weekday", () => {
    expect(refusal(decideApply(form("annual", "2027-01-26", "2027-01-26"), snapshot(), ctx)).fieldErrors).toEqual({
      startDate: "no_working_days",
    });
  });

  it("accepts a half day on a working day, and a holiday with one working day beside it", () => {
    expect(decideApply(form("annual", "2026-06-08", "2026-06-08", HALF_DAY), snapshot(), ctx).ok).toBe(true);
    expect(decideApply(form("annual", "2026-12-24", "2026-12-25"), snapshot(), ctx).ok).toBe(true);
    expect(decideApply(form("annual", "2026-06-07", "2026-06-08"), snapshot(), ctx).ok).toBe(true);
  });

  it("checks zero days before the balance (a weekend with no Annual days left)", () => {
    const requests = [earlier("r1", "annual", "2026-03-02", "2026-03-25", "approved")];
    expect(refusal(decideApply(form("annual", "2026-06-06", "2026-06-07"), snapshot(requests), ctx)).fieldErrors).toEqual({
      startDate: "no_working_days",
    });
  });
});

describe("decideApply: step 5, the balance", () => {
  // 2026-03-02 to 2026-03-23 is 16 working days.
  const sixteenApproved = earlier("r1", "annual", "2026-03-02", "2026-03-23", "approved");
  const sixteenPending = earlier("r1", "annual", "2026-03-02", "2026-03-23", "pending");

  it("accepts exactly the available days (18 allocated, 16 used, ask 2)", () => {
    const result = decideApply(form("annual", "2026-06-08", "2026-06-09"), snapshot([sixteenApproved]), ctx);
    expect(result.ok).toBe(true);
  });

  it("accepts exactly the available days when a holiday is inside the range (ask 24 to 28 December: 2 days)", () => {
    // 24 Thu, 25 Fri (holiday), 26 Sat, 27 Sun, 28 Mon → 2 working days.
    const result = decideApply(form("annual", "2026-12-24", "2026-12-28"), snapshot([sixteenApproved]), ctx);
    expect(result.ok).toBe(true);
  });

  it("refuses 0.5 more than available, with available, needed and the type's name", () => {
    const allocations = ownAllocations.map((a) =>
      a.leaveTypeId === "annual" && a.year === 2026 ? { ...a, days: 17.5 } : a,
    );
    expect(
      refusal(decideApply(form("annual", "2026-06-08", "2026-06-09"), snapshot([sixteenApproved], allocations), ctx)),
    ).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 1.5, needed: 2, typeName: "Annual", ...YEARS },
    });
  });

  it("accepts a half day with 0.5 left, and refuses one with 0 left", () => {
    const halfPending = earlier("r2", "annual", "2026-04-01", "2026-04-01", "pending", true);
    const ask = form("annual", "2026-06-08", "2026-06-08", HALF_DAY);
    // 16 + 1 used, 0.5 pending → 0.5 left.
    const oneMore = earlier("r3", "annual", "2026-03-24", "2026-03-24", "approved");
    expect(decideApply(ask, snapshot([sixteenApproved, oneMore, halfPending]), ctx).ok).toBe(true);
    // 16 + 2 used → 0 left.
    const twoMore = earlier("r3", "annual", "2026-03-24", "2026-03-25", "approved");
    expect(refusal(decideApply(ask, snapshot([sixteenApproved, twoMore]), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 0, needed: 0.5, typeName: "Annual", ...YEARS },
    });
  });

  it("counts pending days against the balance (18 allocated, 16 pending, ask 3 → refused)", () => {
    expect(
      refusal(decideApply(form("annual", "2026-06-08", "2026-06-10"), snapshot([sixteenPending]), ctx)),
    ).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 2, needed: 3, typeName: "Annual", ...YEARS },
    });
  });

  it("does not count rejected or cancelled days against the balance", () => {
    const requests = [
      earlier("r1", "annual", "2026-03-02", "2026-03-23", "rejected"),
      earlier("r2", "annual", "2026-04-06", "2026-04-10", "cancelled"),
    ];
    expect(decideApply(form("annual", "2026-06-08", "2026-06-26"), snapshot(requests), ctx).ok).toBe(true);
  });

  it("does not count another leave type's days against the balance", () => {
    // 18 Sick days approved; Annual still has all 18.
    const requests = [earlier("r1", "sick", "2026-03-02", "2026-03-25", "approved")];
    expect(decideApply(form("annual", "2026-06-08", "2026-06-12"), snapshot(requests), ctx).ok).toBe(true);
  });

  it("accepts a no-limit type for a 30-day range, whatever is used", () => {
    // 1 to 30 July 2026 is 22 working days.
    const requests = [earlier("r1", "unpaid", "2026-03-02", "2026-03-25", "approved")];
    expect(decideApply(form("unpaid", "2026-07-01", "2026-07-30"), snapshot(requests), ctx).ok).toBe(true);
  });

  it("uses the type's days for a person with no allocation of their own (18: ask 18 ok, ask 19 refused)", () => {
    expect(decideApply(form("annual", "2026-03-02", "2026-03-25"), snapshot([], []), ctx).ok).toBe(true);
    expect(refusal(decideApply(form("annual", "2026-03-02", "2026-03-26"), snapshot([], []), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 18, needed: 19, typeName: "Annual", ...YEARS },
    });
  });

  it("uses the type's days when the person's own allocation is for another year", () => {
    const allocations: Allocation[] = [{ leaveTypeId: "annual", year: 2027, days: 2 }];
    expect(decideApply(form("annual", "2026-06-08", "2026-06-12"), snapshot([], allocations), ctx).ok).toBe(true);
  });

  it("lets an own allocation of 2 beat the type's 18 (ask 2 ok, ask 3 refused)", () => {
    const allocations: Allocation[] = [{ leaveTypeId: "annual", year: 2026, days: 2 }];
    expect(decideApply(form("annual", "2026-06-08", "2026-06-09"), snapshot([], allocations), ctx).ok).toBe(true);
    expect(refusal(decideApply(form("annual", "2026-06-08", "2026-06-10"), snapshot([], allocations), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 2, needed: 3, typeName: "Annual", ...YEARS },
    });
  });

  it("treats an own allocation of 0 as an allocation, not as no limit", () => {
    const allocations: Allocation[] = [{ leaveTypeId: "sick", year: 2026, days: 0 }];
    expect(refusal(decideApply(form("sick", "2026-06-08", "2026-06-08"), snapshot([], allocations), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 0, needed: 1, typeName: "Sick", ...YEARS },
    });
  });

  it("uses the 2027 allocation for a request in 2027, even when 2026 is used up", () => {
    // All 18 Annual days of 2026 used.
    const requests = [earlier("r1", "annual", "2026-03-02", "2026-03-25", "approved")];
    expect(refusal(decideApply(form("annual", "2026-06-08", "2026-06-08"), snapshot(requests), ctx)).fieldErrors).toEqual({
      leaveTypeId: "over_balance",
    });
    // 1 to 5 March 2027, Monday to Friday.
    expect(decideApply(form("annual", "2027-03-01", "2027-03-05"), snapshot(requests), ctx).ok).toBe(true);
  });

  it("counts 2027 requests against the 2027 allocation (16 used in 2027: ask 2 ok, ask 3 refused)", () => {
    const requests = [earlier("r1", "annual", "2027-03-01", "2027-03-22", "approved")]; // 16 days
    expect(decideApply(form("annual", "2027-04-05", "2027-04-06"), snapshot(requests), ctx).ok).toBe(true);
    expect(refusal(decideApply(form("annual", "2027-04-05", "2027-04-07"), snapshot(requests), ctx)).details).toEqual({
      available: 2,
      needed: 3,
      typeName: "Annual",
      ...YEARS,
    });
  });

  it("refuses a half day when available is below zero (allocation lowered to 15, 16 used)", () => {
    const allocations = ownAllocations.map((a) =>
      a.leaveTypeId === "annual" && a.year === 2026 ? { ...a, days: 15 } : a,
    );
    expect(
      refusal(
        decideApply(form("annual", "2026-06-08", "2026-06-08", HALF_DAY), snapshot([sixteenApproved], allocations), ctx),
      ),
    ).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: -1, needed: 0.5, typeName: "Annual", ...YEARS },
    });
  });
});

// decideCancel(request, today): Sara cancels one of her own requests (contracts/changes.md §1,
// "decideCancel"; data-model.md "leave_requests: what each change sets" and "activity_log").
// Today is Friday 4 December 2026: yesterday is the 3rd and tomorrow the 5th.
describe("decideCancel", () => {
  const YESTERDAY = "2026-12-03";
  const TOMORROW = "2026-12-05";

  function cancelRefusal(result: ReturnType<typeof decideCancel>): LeaveRefusal {
    if (result.ok) {
      throw new Error(`expected a refusal, got ok: ${JSON.stringify(result)}`);
    }
    return result;
  }

  function cancelAccepted(result: ReturnType<typeof decideCancel>) {
    if (!result.ok) {
      throw new Error(`expected ok, got a refusal: ${JSON.stringify(result)}`);
    }
    return result;
  }

  it("refuses a request that is not there with not_found", () => {
    expect(cancelRefusal(decideCancel(null, TODAY))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it("accepts a pending request whose start date is in the past", () => {
    const request = earlier("r1", "annual", "2026-06-08", "2026-06-10", "pending");
    expect(cancelAccepted(decideCancel(request, TODAY)).set).toEqual({ status: "cancelled" });
  });

  it("accepts a pending request that starts today, and one that starts later", () => {
    expect(decideCancel(earlier("r1", "annual", TODAY, TODAY, "pending"), TODAY).ok).toBe(true);
    expect(decideCancel(earlier("r1", "annual", "2027-01-04", "2027-01-08", "pending"), TODAY).ok).toBe(true);
  });

  it("accepts an approved request that starts tomorrow", () => {
    const request = earlier("r1", "annual", TOMORROW, "2026-12-08", "approved");
    expect(cancelAccepted(decideCancel(request, TODAY)).set).toEqual({ status: "cancelled" });
  });

  it("accepts an approved request that starts next year", () => {
    expect(decideCancel(earlier("r1", "annual", "2027-01-04", "2027-01-04", "approved"), TODAY).ok).toBe(true);
  });

  it("refuses an approved request that starts today with leave_started", () => {
    const request = earlier("r1", "annual", TODAY, "2026-12-08", "approved");
    expect(cancelRefusal(decideCancel(request, TODAY))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "leave_started",
    });
  });

  it("refuses an approved half day that is today with leave_started", () => {
    const request = earlier("r1", "annual", TODAY, TODAY, "approved", true);
    expect(cancelRefusal(decideCancel(request, TODAY)).formError).toBe("leave_started");
  });

  it("refuses an approved request that started yesterday with leave_started, also when it ends later", () => {
    expect(cancelRefusal(decideCancel(earlier("r1", "annual", YESTERDAY, YESTERDAY, "approved"), TODAY))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "leave_started",
    });
    expect(
      cancelRefusal(decideCancel(earlier("r1", "annual", YESTERDAY, "2026-12-08", "approved"), TODAY)).formError,
    ).toBe("leave_started");
  });

  it("refuses an approved request that is over, with leave_started", () => {
    const request = earlier("r1", "annual", "2026-06-08", "2026-06-10", "approved");
    expect(cancelRefusal(decideCancel(request, TODAY)).formError).toBe("leave_started");
  });

  it("refuses a rejected request with not_cancellable, even one that starts later", () => {
    const request = earlier("r1", "annual", TOMORROW, TOMORROW, "rejected");
    expect(cancelRefusal(decideCancel(request, TODAY))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_cancellable",
    });
  });

  it("refuses a cancelled request with not_cancellable, even one that starts later", () => {
    const request = earlier("r1", "annual", TOMORROW, TOMORROW, "cancelled");
    expect(cancelRefusal(decideCancel(request, TODAY))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_cancellable",
    });
  });

  it("keeps decidedBy, decidedAt and decisionComment out of set: only the status changes", () => {
    const request = { ...earlier("r1", "annual", TOMORROW, TOMORROW, "approved"), decisionComment: "Enjoy" };
    const { set } = cancelAccepted(decideCancel(request, TODAY));
    expect(set).toEqual({ status: "cancelled" });
    expect(set).not.toHaveProperty("decidedBy");
    expect(set).not.toHaveProperty("decidedAt");
    expect(set).not.toHaveProperty("decisionComment");
  });

  it("gives a leave.cancel log entry that holds the status only, before and after (from pending)", () => {
    const request = earlier("req-7", "annual", "2026-06-08", "2026-06-10", "pending");
    expect(cancelAccepted(decideCancel(request, TODAY)).log).toEqual({
      action: "leave.cancel",
      entityType: "leave_request",
      entityId: "req-7",
      before: { status: "pending" },
      after: { status: "cancelled" },
    });
  });

  it("gives a leave.cancel log entry that holds the status only, before and after (from approved)", () => {
    const request = earlier("req-8", "annual", TOMORROW, "2026-12-08", "approved");
    expect(cancelAccepted(decideCancel(request, TODAY)).log).toEqual({
      action: "leave.cancel",
      entityType: "leave_request",
      entityId: "req-8",
      before: { status: "approved" },
      after: { status: "cancelled" },
    });
  });

  it("does not change the request it was given", () => {
    const request = earlier("r1", "annual", TOMORROW, TOMORROW, "approved");
    const copy = JSON.stringify(request);
    decideCancel(request, TODAY);
    expect(JSON.stringify(request)).toBe(copy);
  });
});
