import { describe, expect, it } from "vitest";
import {
  decideApply,
  decideApprove,
  decideCancel,
  decideReject,
  type LeaveRefusal,
  type LeaveSnapshot,
  type RequestRow,
} from "@/lib/domain/leave-decisions";
import type { Allocation, LeaveType } from "@/lib/domain/leave-balance";
import type { EmployeeStatus } from "@/lib/types";

// One pure decision per leave change: a refusal, or exactly what to write and log
// (contracts/changes.md §1 "leave-decisions.ts"; data-model.md "leave_requests: what each change
// sets", "Leave rules" and "activity_log"; FR-007 to FR-014; LV-2 to LV-4). Cancel: FR-026 and
// FR-027, LV-6 (tasks T035 and T036). Approve and reject: FR-019 to FR-025, FR-041, LV-5 (tasks
// T026 and T027).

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

// Leave across New Year (006 Story 10 check 18; LV-2 red line of 5 Dec 2026; task T083): sent as
// one request, saved as one request per year. Each part has its own day count, overlap and balance
// check against its own year, and its own log row. Either part failing refuses the whole.
describe("decideApply: across New Year", () => {
  const SPLIT = { ...ctx, secondId: "req-new-2" };

  it("Tue 29 Dec 2026 to Sat 2 Jan 2027 → two pending rows, 29–31 Dec and 1–2 Jan, each with its log", () => {
    const result = accepted(decideApply(form("annual", "2026-12-29", "2027-01-02", { reason: "Trip" }), snapshot(), SPLIT));
    expect(result.row).toMatchObject({ id: "req-new", startDate: "2026-12-29", endDate: "2026-12-31", status: "pending", reason: "Trip" });
    expect(result.next?.row).toMatchObject({ id: "req-new-2", startDate: "2027-01-01", endDate: "2027-01-02", status: "pending", reason: "Trip" });
    expect(result.log).toMatchObject({ action: "leave.apply", entityId: "req-new", after: { start_date: "2026-12-29", end_date: "2026-12-31" } });
    expect(result.next?.log).toMatchObject({ action: "leave.apply", entityId: "req-new-2", after: { start_date: "2027-01-01", end_date: "2027-01-02" } });
  });

  it("dates inside one year → one row and no second part", () => {
    expect(accepted(decideApply(form("annual", "2026-12-07", "2026-12-08"), snapshot(), SPLIT)).next).toBeUndefined();
  });

  it("the 2027 part has no working day (1 Jan a holiday, then a weekend) → no_working_days for 2027, nothing saved", () => {
    const snap = { ...snapshot(), holidays: new Set([...holidays, "2027-01-01"]) };
    expect(refusal(decideApply(form("annual", "2026-12-30", "2027-01-03"), snap, SPLIT))).toEqual({
      ok: false,
      fieldErrors: { startDate: "no_working_days" },
      details: { year: 2027, ...YEARS },
    });
  });

  it("the 2027 part is over 2027's balance while 2026's part fits → over_balance for 2027", () => {
    const allocations: Allocation[] = [
      { leaveTypeId: "annual", year: 2026, days: 18 },
      { leaveTypeId: "annual", year: 2027, days: 1 },
    ];
    // 2027 part: Fri 1, Mon 4, Tue 5 Jan = 3 days, against 1.
    expect(refusal(decideApply(form("annual", "2026-12-30", "2027-01-05"), snapshot([], allocations), SPLIT))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 1, needed: 3, typeName: "Annual", year: 2027, ...YEARS },
    });
  });

  it("the 2026 part is over 2026's balance → over_balance for 2026", () => {
    const used = earlier("u17", "annual", "2026-03-02", "2026-03-24", "approved"); // 17 days
    // 2026 part: Wed 30, Thu 31 Dec = 2 days, against 1 left.
    expect(refusal(decideApply(form("annual", "2026-12-30", "2027-01-01"), snapshot([used]), SPLIT))).toMatchObject({
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 1, needed: 2, year: 2026 },
    });
  });

  it("an overlap in the 2027 part → overlap, nothing saved", () => {
    const taken = earlier("o1", "sick", "2027-01-04", "2027-01-04", "approved");
    expect(refusal(decideApply(form("annual", "2026-12-30", "2027-01-05"), snapshot([taken]), SPLIT)).fieldErrors).toEqual({
      startDate: "overlap",
    });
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

// decideApprove(request, requester, snapshot, ctx) and decideReject(request, requester, raw, ctx):
// Arjun decides one of Sara's requests (contracts/changes.md §1, "decideApprove" and
// "decideReject"; data-model.md "leave_requests: what each change sets", "Leave rules" and
// "activity_log"; FR-019 to FR-025, FR-041). The snapshot is Sara's, as the change function loads
// it: her requests include the one being decided, still pending.
//
// Dates used below: 2026-03-02 to 2026-03-20 → 15 working days; to 2026-03-23 → 16.
// 2026-06-08 (Monday) to 2026-06-09 → 2 working days. 2026-12-24 to 2026-12-28 → 2 working days
// with the 25 December holiday, 3 without it.

const DECIDE = { deciderId: "arjun", now: "2026-12-04T10:30:00.000Z" };
const SARA: { status: EmployeeStatus; fullName: string } = { status: "active", fullName: "Sara Ahmed" };

function requester(status: EmployeeStatus, fullName = "Sara Ahmed") {
  return { status, fullName };
}

/** The request being decided: Sara's two Annual days, Monday 8 and Tuesday 9 June 2026. */
function twoDays(id = "req-1", status: RequestRow["status"] = "pending"): RequestRow {
  return earlier(id, "annual", "2026-06-08", "2026-06-09", status);
}

const fifteenUsed = earlier("u15", "annual", "2026-03-02", "2026-03-20", "approved");
const sixteenUsed = earlier("u16", "annual", "2026-03-02", "2026-03-23", "approved");
const eighteenUsed = earlier("u18", "annual", "2026-03-02", "2026-03-25", "approved");
/** An approved Annual half day, Wednesday 1 April 2026. */
const halfUsed = earlier("uh", "annual", "2026-04-01", "2026-04-01", "approved", true);

function decided<T extends { ok: boolean }>(result: T): Exclude<T, { ok: false }> {
  if (!result.ok) {
    throw new Error(`expected ok, got a refusal: ${JSON.stringify(result)}`);
  }
  return result as Exclude<T, { ok: false }>;
}

function refused(result: { ok: boolean }): LeaveRefusal {
  if (result.ok) {
    throw new Error(`expected a refusal, got ok: ${JSON.stringify(result)}`);
  }
  return result as LeaveRefusal;
}

describe("decideApprove: steps 1 to 4, before the balance", () => {
  it("refuses a request that is not there with not_found (empty snapshot, as the change function passes)", () => {
    const empty: LeaveSnapshot = { leaveTypes: [], allocations: [], requests: [], holidays: new Set() };
    expect(refused(decideApprove(null, null, empty, DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it.each(["approved", "rejected", "cancelled"] as const)("refuses a %s request with not_pending", (status) => {
    const request = twoDays("req-1", status);
    expect(refused(decideApprove(request, SARA, snapshot([request]), DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_pending",
    });
  });

  it("refuses when the requester has exited, with their first name", () => {
    const request = twoDays();
    expect(refused(decideApprove(request, requester("exited"), snapshot([request]), DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "requester_exited",
      details: { firstName: "Sara" },
    });
  });

  it("takes the first word of the full name as the first name", () => {
    const request = twoDays();
    expect(
      refused(decideApprove(request, requester("exited", "  Sara   Ahmed Khan "), snapshot([request]), DECIDE)).details,
    ).toEqual({ firstName: "Sara" });
  });

  it("refuses when the requester is not there, with not_found and no details", () => {
    const request = twoDays();
    expect(refused(decideApprove(request, null, snapshot([request]), DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it("accepts a requester who is active or onboarding", () => {
    const request = twoDays();
    expect(decideApprove(request, requester("active"), snapshot([request]), DECIDE).ok).toBe(true);
    expect(decideApprove(request, requester("onboarding"), snapshot([request]), DECIDE).ok).toBe(true);
  });

  it("refuses when the decider is the requester, with no_access", () => {
    const request = twoDays();
    expect(refused(decideApprove(request, SARA, snapshot([request]), { ...DECIDE, deciderId: "sara" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "no_access",
    });
  });

  it("checks in order: not_found, then not_pending, then requester_exited, then no_access, then the balance", () => {
    const approved = twoDays("req-1", "approved");
    expect(refused(decideApprove(approved, requester("exited"), snapshot([approved]), { ...DECIDE, deciderId: "sara" })).formError).toBe(
      "not_pending",
    );
    const pending = twoDays();
    expect(
      refused(decideApprove(pending, requester("exited"), snapshot([pending, eighteenUsed]), { ...DECIDE, deciderId: "sara" })).formError,
    ).toBe("requester_exited");
    expect(refused(decideApprove(pending, SARA, snapshot([pending, eighteenUsed]), { ...DECIDE, deciderId: "sara" })).formError).toBe(
      "no_access",
    );
  });
});

describe("decideApprove: a request that fits", () => {
  it("sets approved, the decider and now, all from ctx", () => {
    const request = twoDays();
    expect(decided(decideApprove(request, SARA, snapshot([request]), DECIDE)).set).toEqual({
      status: "approved",
      decidedBy: "arjun",
      decidedAt: "2026-12-04T10:30:00.000Z",
    });
  });

  it("gives a leave.approve log entry with status, decided_by and decided_at, before and after", () => {
    const request = twoDays("req-9");
    expect(decided(decideApprove(request, SARA, snapshot([request]), DECIDE)).log).toEqual({
      action: "leave.approve",
      entityType: "leave_request",
      entityId: "req-9",
      before: { status: "pending", decided_by: null, decided_at: null },
      after: { status: "approved", decided_by: "arjun", decided_at: "2026-12-04T10:30:00.000Z" },
    });
  });

  it("does not change the request or the snapshot it was given", () => {
    const request = twoDays();
    const snap = snapshot([request, sixteenUsed]);
    const copy = JSON.stringify({ ...snap, holidays: [...snap.holidays] });
    decideApprove(request, SARA, snap, DECIDE);
    expect(JSON.stringify({ ...snap, holidays: [...snap.holidays] })).toBe(copy);
  });
});

// An optional note with an approval (006 Story 10 check 14; LV-5 red line of 5 Dec 2026; task
// T078). It is kept in decision_comment, as a rejection's comment is, and logged with the approval.
describe("decideApprove: an optional note", () => {
  it("with a note: decisionComment is the trimmed note, and the log holds it before and after", () => {
    const request = twoDays("req-9");
    const result = decided(decideApprove(request, SARA, snapshot([request]), { ...DECIDE, note: "  Enjoy the break  " }));
    expect(result.set).toEqual({
      status: "approved",
      decidedBy: "arjun",
      decidedAt: "2026-12-04T10:30:00.000Z",
      decisionComment: "Enjoy the break",
    });
    expect(result.log.before).toEqual({ status: "pending", decided_by: null, decided_at: null, decision_comment: null });
    expect(result.log.after).toEqual({
      status: "approved",
      decided_by: "arjun",
      decided_at: "2026-12-04T10:30:00.000Z",
      decision_comment: "Enjoy the break",
    });
  });

  it.each([["missing", undefined], ["empty", ""], ["only spaces", "   "]])(
    "a %s note is no note: the set and the log are as for one click",
    (_name, note) => {
      const request = twoDays("req-9");
      const result = decided(decideApprove(request, SARA, snapshot([request]), { ...DECIDE, note }));
      expect(result.set).toEqual({ status: "approved", decidedBy: "arjun", decidedAt: "2026-12-04T10:30:00.000Z" });
      expect(result.log.after).toEqual({ status: "approved", decided_by: "arjun", decided_at: "2026-12-04T10:30:00.000Z" });
    },
  );

  it("a note over 500 characters is refused with note_too_long; 500 is accepted", () => {
    const request = twoDays();
    expect(refused(decideApprove(request, SARA, snapshot([request]), { ...DECIDE, note: "x".repeat(501) }))).toEqual({
      ok: false,
      fieldErrors: { comment: "note_too_long" },
    });
    expect(decideApprove(request, SARA, snapshot([request]), { ...DECIDE, note: "x".repeat(500) }).ok).toBe(true);
  });
});

describe("decideApprove: step 5, the balance (used + this request against allocated)", () => {
  it("accepts exactly the allocation (used 16, allocated 18, request 2)", () => {
    const request = twoDays();
    expect(decideApprove(request, SARA, snapshot([request, sixteenUsed]), DECIDE).ok).toBe(true);
  });

  it("refuses 0.5 over the allocation (used 16.5, allocated 18, request 2), with what the message needs", () => {
    const request = twoDays();
    expect(refused(decideApprove(request, SARA, snapshot([request, sixteenUsed, halfUsed]), DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "approve_over_balance",
      details: { firstName: "Sara", typeName: "Annual", year: 2026, available: 1.5, needed: 2 },
    });
  });

  it("uses used, not available: other pending requests do not count (used 16, 2 more pending, request 2 → ok)", () => {
    const request = twoDays();
    const otherPending = earlier("req-2", "annual", "2026-07-06", "2026-07-07", "pending");
    expect(decideApprove(request, SARA, snapshot([request, otherPending, sixteenUsed]), DECIDE).ok).toBe(true);
  });

  it("two pending requests of 2 days with 3 days left: the first is approved, then the second is refused", () => {
    const first = twoDays("req-1");
    const second = earlier("req-2", "annual", "2026-07-06", "2026-07-07", "pending");
    // Approve the first with the snapshot as it is: 15 used + 2 = 17, within 18.
    expect(decideApprove(first, SARA, snapshot([first, second, fifteenUsed]), DECIDE).ok).toBe(true);
    // Approve the second with a snapshot where the first is now approved: 17 used + 2 = 19.
    const firstApproved = { ...first, status: "approved" as const, decidedBy: "arjun", decidedAt: DECIDE.now };
    expect(refused(decideApprove(second, SARA, snapshot([firstApproved, second, fifteenUsed]), DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "approve_over_balance",
      details: { firstName: "Sara", typeName: "Annual", year: 2026, available: 1, needed: 2 },
    });
  });

  it("accepts a no-limit type whatever is used", () => {
    const request = earlier("req-1", "unpaid", "2026-06-08", "2026-06-26", "pending");
    const usedUnpaid = earlier("u1", "unpaid", "2026-03-02", "2026-05-29", "approved");
    expect(decideApprove(request, SARA, snapshot([request, usedUnpaid]), DECIDE).ok).toBe(true);
  });

  it("refuses when the allocation was lowered after the request was made (allocated 17, used 16, request 2)", () => {
    const request = twoDays();
    const lowered = ownAllocations.map((a) =>
      a.leaveTypeId === "annual" && a.year === 2026 ? { ...a, days: 17 } : a,
    );
    expect(refused(decideApprove(request, SARA, snapshot([request, sixteenUsed], lowered), DECIDE)).details).toEqual({
      firstName: "Sara",
      typeName: "Annual",
      year: 2026,
      available: 1,
      needed: 2,
    });
  });

  it("refuses when a holiday was removed after the request was made, so it needs one more day than is left", () => {
    // 24 to 28 December 2026: 2 working days with the 25th a holiday, 3 without it.
    const request = earlier("req-1", "annual", "2026-12-24", "2026-12-28", "pending");
    expect(decideApprove(request, SARA, snapshot([request, sixteenUsed]), DECIDE).ok).toBe(true);
    const noHoliday: LeaveSnapshot = { ...snapshot([request, sixteenUsed]), holidays: new Set(["2027-01-26"]) };
    expect(refused(decideApprove(request, SARA, noHoliday, DECIDE)).details).toEqual({
      firstName: "Sara",
      typeName: "Annual",
      year: 2026,
      available: 2,
      needed: 3,
    });
  });

  it("approves a request with 0 working days (a holiday was added), even with nothing left", () => {
    const request = earlier("req-1", "annual", "2026-12-25", "2026-12-25", "pending");
    expect(decideApprove(request, SARA, snapshot([request, eighteenUsed]), DECIDE).ok).toBe(true);
  });

  it("uses the request's own year: a 2027 request is checked against 2027 even when 2026 is used up", () => {
    const request = earlier("req-1", "annual", "2027-03-01", "2027-03-05", "pending");
    expect(decideApprove(request, SARA, snapshot([request, eighteenUsed]), DECIDE).ok).toBe(true);
    const used2027 = earlier("u27", "annual", "2027-01-04", "2027-01-27", "approved"); // 17 days (26 Jan a holiday)
    expect(refused(decideApprove(request, SARA, snapshot([request, used2027]), DECIDE)).details).toEqual({
      firstName: "Sara",
      typeName: "Annual",
      year: 2027,
      available: 1,
      needed: 5,
    });
  });

  it("uses the request's own leave type: another type's days do not count", () => {
    const request = twoDays();
    const sickUsed = earlier("s1", "sick", "2026-03-02", "2026-03-25", "approved");
    expect(decideApprove(request, SARA, snapshot([request, sickUsed]), DECIDE).ok).toBe(true);
  });

  it("uses the type's days when the person has no own allocation, and an own allocation when they do", () => {
    const request = twoDays();
    expect(decideApprove(request, SARA, snapshot([request, sixteenUsed], []), DECIDE).ok).toBe(true);
    const own: Allocation[] = [{ leaveTypeId: "annual", year: 2026, days: 1 }];
    expect(refused(decideApprove(request, SARA, snapshot([request], own), DECIDE)).details).toEqual({
      firstName: "Sara",
      typeName: "Annual",
      year: 2026,
      available: 1,
      needed: 2,
    });
  });
});

describe("decideReject: steps 1 to 4, as for approve", () => {
  const COMMENT = { comment: "Team is short that week" };

  it("refuses a request that is not there with not_found", () => {
    expect(refused(decideReject(null, null, COMMENT, DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it.each(["approved", "rejected", "cancelled"] as const)("refuses a %s request with not_pending", (status) => {
    expect(refused(decideReject(twoDays("req-1", status), SARA, COMMENT, DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_pending",
    });
  });

  it("refuses when the requester has exited, with their first name", () => {
    expect(refused(decideReject(twoDays(), requester("exited"), COMMENT, DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "requester_exited",
      details: { firstName: "Sara" },
    });
  });

  it("refuses when the requester is not there, with not_found and no details", () => {
    expect(refused(decideReject(twoDays(), null, COMMENT, DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it("accepts a requester who is active or onboarding", () => {
    expect(decideReject(twoDays(), requester("active"), COMMENT, DECIDE).ok).toBe(true);
    expect(decideReject(twoDays(), requester("onboarding"), COMMENT, DECIDE).ok).toBe(true);
  });

  it("refuses when the decider is the requester, with no_access", () => {
    expect(refused(decideReject(twoDays(), SARA, COMMENT, { ...DECIDE, deciderId: "sara" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "no_access",
    });
  });

  it("checks steps 1 to 4 before the comment: a missing comment gives the form error only", () => {
    expect(refused(decideReject(twoDays("req-1", "approved"), SARA, {}, DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_pending",
    });
    expect(refused(decideReject(twoDays(), SARA, {}, { ...DECIDE, deciderId: "sara" }))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "no_access",
    });
  });
});

describe("decideReject: the comment", () => {
  it("refuses no comment with comment_required, and no set", () => {
    const result = refused(decideReject(twoDays(), SARA, {}, DECIDE));
    expect(result).toEqual({ ok: false, fieldErrors: { comment: "comment_required" } });
    expect(result).not.toHaveProperty("set");
  });

  it("refuses an empty comment and one of spaces only with comment_required", () => {
    expect(refused(decideReject(twoDays(), SARA, { comment: "" }, DECIDE)).fieldErrors).toEqual({
      comment: "comment_required",
    });
    expect(refused(decideReject(twoDays(), SARA, { comment: "   " }, DECIDE)).fieldErrors).toEqual({
      comment: "comment_required",
    });
  });

  it("accepts a comment of 500 characters, and refuses 501 with comment_too_long", () => {
    expect(decideReject(twoDays(), SARA, { comment: "a".repeat(500) }, DECIDE).ok).toBe(true);
    expect(refused(decideReject(twoDays(), SARA, { comment: "a".repeat(501) }, DECIDE))).toEqual({
      ok: false,
      fieldErrors: { comment: "comment_too_long" },
    });
  });

  it("sets rejected, the decider, now and the trimmed comment", () => {
    expect(decided(decideReject(twoDays(), SARA, { comment: "  Team is short that week  " }, DECIDE)).set).toEqual({
      status: "rejected",
      decidedBy: "arjun",
      decidedAt: "2026-12-04T10:30:00.000Z",
      decisionComment: "Team is short that week",
    });
  });

  it("gives a leave.reject log entry with status, decided_by, decided_at and decision_comment, before and after", () => {
    expect(decided(decideReject(twoDays("req-9"), SARA, { comment: " Busy week " }, DECIDE)).log).toEqual({
      action: "leave.reject",
      entityType: "leave_request",
      entityId: "req-9",
      before: { status: "pending", decided_by: null, decided_at: null, decision_comment: null },
      after: {
        status: "rejected",
        decided_by: "arjun",
        decided_at: "2026-12-04T10:30:00.000Z",
        decision_comment: "Busy week",
      },
    });
  });

  it("can still reject a request that is over the balance (it takes no snapshot)", () => {
    // 19 Annual days asked, 18 allocated: approving would be refused; rejecting is fine.
    const tooLong = earlier("req-1", "annual", "2026-03-02", "2026-03-26", "pending");
    expect(refused(decideApprove(tooLong, SARA, snapshot([tooLong]), DECIDE)).formError).toBe("approve_over_balance");
    expect(decideReject(tooLong, SARA, { comment: "Too long" }, DECIDE).ok).toBe(true);
  });

  it("does not change the request it was given", () => {
    const request = twoDays();
    const copy = JSON.stringify(request);
    decideReject(request, SARA, { comment: "No" }, DECIDE);
    expect(JSON.stringify(request)).toBe(copy);
  });
});

// Late joiners and days set by HR in the apply and approve balance checks (006 Story 9 check 4;
// PRD LV-7 red line of 5 Dec 2026; specs/006-ui-polish/contracts/balances.md; task T056).
// Sara joined on 15 July 2026: 6 months left, so Annual 18 → 9 in 2026, and the full 18 in 2027.

describe("late joiners in decideApply and decideApprove", () => {
  const JOINED_JULY = "2026-07-15";
  // 2026-08-03 (Mon) to 2026-08-13 (Thu) is 9 working days; to 2026-08-14 is 10.
  const nine = form("annual", "2026-08-03", "2026-08-13");
  const ten = form("annual", "2026-08-03", "2026-08-14");

  function joined(
    joinDate: string | null,
    requests: RequestRow[] = [],
    allocations: Allocation[] = [],
  ): LeaveSnapshot {
    return { ...snapshot(requests, allocations), joinDate };
  }

  it("apply: a July joiner with no row has 9 Annual days in 2026: 9 accepted, 10 refused", () => {
    expect(decideApply(nine, joined(JOINED_JULY), ctx).ok).toBe(true);
    expect(refusal(decideApply(ten, joined(JOINED_JULY), ctx))).toEqual({
      ok: false,
      fieldErrors: { leaveTypeId: "over_balance" },
      details: { available: 9, needed: 10, typeName: "Annual", ...YEARS },
    });
  });

  it("apply: the set-for-everyone row (18, no reason) is cut too", () => {
    expect(refusal(decideApply(ten, joined(JOINED_JULY, [], ownAllocations), ctx)).details?.available).toBe(9);
  });

  it("apply: the next year is not cut (2027: the full 18)", () => {
    // 2027-03-01 (Mon) to 2027-03-12 (Fri) is 10 working days.
    expect(decideApply(form("annual", "2027-03-01", "2027-03-12"), joined(JOINED_JULY), ctx).ok).toBe(true);
  });

  it("apply: a company row of 24 is cut too for a July joiner (24 × 6 ÷ 12 = 12), so 10 days fit", () => {
    const own: Allocation[] = [{ leaveTypeId: "annual", year: 2026, days: 24 }];
    expect(decideApply(ten, joined(JOINED_JULY, [], own), ctx).ok).toBe(true);
  });

  it("apply: with no join date in the snapshot nothing is cut", () => {
    expect(decideApply(ten, joined(null), ctx).ok).toBe(true);
  });

  it("approve: 10 days for a July joiner are refused against 9, with available 9", () => {
    const request = earlier("req-1", "annual", "2026-08-03", "2026-08-14", "pending");
    expect(refused(decideApprove(request, SARA, joined(JOINED_JULY, [request], ownAllocations), DECIDE))).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "approve_over_balance",
      details: { firstName: "Sara", typeName: "Annual", year: 2026, available: 9, needed: 10 },
    });
  });

  it("approve: 9 days for a July joiner are approved", () => {
    const request = earlier("req-1", "annual", "2026-08-03", "2026-08-13", "pending");
    expect(decideApprove(request, SARA, joined(JOINED_JULY, [request], ownAllocations), DECIDE).ok).toBe(true);
  });

  it("approve: a company row of 24 is cut to 12 for a July joiner: 10 days approved", () => {
    const request = earlier("req-1", "annual", "2026-08-03", "2026-08-14", "pending");
    const own: Allocation[] = [{ leaveTypeId: "annual", year: 2026, days: 24 }];
    expect(decideApprove(request, SARA, joined(JOINED_JULY, [request], own), DECIDE).ok).toBe(true);
  });
});
