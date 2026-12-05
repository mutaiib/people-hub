import { describe, expect, it } from "vitest";
import { decideEndEarly, decideRecord, decideUndoApprove } from "@/lib/domain/leave-corrections";
import type { LeaveRefusal, LeaveSnapshot, RequestRow } from "@/lib/domain/leave-decisions";
import type { Allocation, LeaveType } from "@/lib/domain/leave-balance";

// Two corrections to leave (006 Story 10; PRD LV-5 and LV-6 red lines of 5 Dec 2026; tasks T071 and
// T072). Pure: no database, clock or network.
// - decideUndoApprove: the approver takes back their own approval while the leave has not started.
//   The request goes back to waiting; its days move from used back to pending.
// - decideRecord: HR records leave for someone. Approved at once, with a required reason, under the
//   same form, overlap, working-day and balance rules as applying.
//
// Today is Friday 4 December 2026: yesterday is the 3rd, tomorrow the 5th.

const TODAY = "2026-12-04";
const YESTERDAY = "2026-12-03";
const TOMORROW = "2026-12-05";
const NOW = "2026-12-04T10:00:00.000Z";

const leaveTypes: LeaveType[] = [
  { id: "annual", name: "Annual", daysPerYear: 18, isActive: true, sortOrder: 1 },
  { id: "sick", name: "Sick", daysPerYear: 10, isActive: true, sortOrder: 2 },
  { id: "unpaid", name: "Unpaid", daysPerYear: null, isActive: true, sortOrder: 3 },
  { id: "study", name: "Study", daysPerYear: 5, isActive: false, sortOrder: 4 },
];

const allocations: Allocation[] = [
  { leaveTypeId: "annual", year: 2026, days: 18 },
  { leaveTypeId: "sick", year: 2026, days: 10 },
  { leaveTypeId: "annual", year: 2027, days: 18 },
];

const holidays: ReadonlySet<string> = new Set(["2026-12-25", "2027-01-26"]);

function snapshot(requests: RequestRow[] = []): LeaveSnapshot {
  return { leaveTypes, allocations, requests, holidays };
}

function request(overrides: Partial<RequestRow> = {}): RequestRow {
  return {
    id: "req-1",
    employeeId: "sara",
    leaveTypeId: "annual",
    startDate: "2026-12-07",
    endDate: "2026-12-09",
    halfDay: false,
    reason: "Family visit",
    status: "approved",
    decidedBy: "arjun",
    decidedAt: "2026-12-04T09:00:00.000Z",
    decisionComment: null,
    ...overrides,
  };
}

function refusal<T extends { ok: boolean }>(result: T): LeaveRefusal {
  if (result.ok) throw new Error(`expected a refusal, got ok: ${JSON.stringify(result)}`);
  return result as unknown as LeaveRefusal;
}

// ---------------------------------------------------------------------------------------------
// decideUndoApprove(request, ctx)
// ---------------------------------------------------------------------------------------------

describe("decideUndoApprove: who and when", () => {
  const ctx = { deciderId: "arjun", today: TODAY, recorded: false };

  it("refuses a request that is not there with not_found", () => {
    expect(decideUndoApprove(null, ctx)).toEqual({ ok: false, fieldErrors: {}, formError: "not_found" });
  });

  it.each(["pending", "rejected", "cancelled"] as const)("refuses a %s request with not_approved", (status) => {
    expect(refusal(decideUndoApprove(request({ status }), ctx)).formError).toBe("not_approved");
  });

  it("refuses someone who did not approve it, even HR: only the approver can undo", () => {
    expect(refusal(decideUndoApprove(request(), { deciderId: "priya", today: TODAY, recorded: false })).formError).toBe(
      "not_your_approval",
    );
  });

  it("refuses an approval with no decider recorded", () => {
    expect(refusal(decideUndoApprove(request({ decidedBy: null, decidedAt: null }), ctx)).formError).toBe(
      "not_your_approval",
    );
  });

  it("refuses when the leave starts today: it has started", () => {
    expect(refusal(decideUndoApprove(request({ startDate: TODAY, endDate: TOMORROW }), ctx)).formError).toBe(
      "undo_leave_started",
    );
  });

  it("refuses when the leave started yesterday", () => {
    expect(
      refusal(decideUndoApprove(request({ startDate: YESTERDAY, endDate: TOMORROW }), ctx)).formError,
    ).toBe("undo_leave_started");
  });

  it("accepts when the leave starts tomorrow", () => {
    expect(decideUndoApprove(request({ startDate: TOMORROW, endDate: TOMORROW }), ctx).ok).toBe(true);
  });

  // Leave HR recorded (LV-6) is saved approved with HR as the decider. Undo would turn it into a
  // waiting request the person never sent, so it is refused, even for the HR user who recorded it.
  it("refuses leave HR recorded with undo_recorded_leave, even for the HR user who recorded it", () => {
    const recorded = request({ decidedBy: "priya" });
    expect(refusal(decideUndoApprove(recorded, { deciderId: "priya", today: TODAY, recorded: true })).formError).toBe(
      "undo_recorded_leave",
    );
  });

  it("the earlier refusals still win over recorded leave: not there, not approved", () => {
    const hr = { deciderId: "priya", today: TODAY, recorded: true };
    expect(refusal(decideUndoApprove(null, hr)).formError).toBe("not_found");
    expect(refusal(decideUndoApprove(request({ status: "cancelled", decidedBy: "priya" }), hr)).formError).toBe(
      "not_approved",
    );
  });
});

describe("decideUndoApprove: what it sets and logs", () => {
  it("puts the request back to waiting and clears who decided, when, and any approval note (T078)", () => {
    const result = decideUndoApprove(request({ decisionComment: null }), { deciderId: "arjun", today: TODAY, recorded: false });
    expect(result).toEqual({
      ok: true,
      set: { status: "pending", decidedBy: null, decidedAt: null, decisionComment: null },
      log: {
        action: "leave.undo_approve",
        entityType: "leave_request",
        entityId: "req-1",
        before: { status: "approved", decided_by: "arjun", decided_at: "2026-12-04T09:00:00.000Z", decision_comment: null },
        after: { status: "pending", decided_by: null, decided_at: null, decision_comment: null },
      },
    });
  });
});

// ---------------------------------------------------------------------------------------------
// decideRecord(raw, snapshot, person, ctx)
// ---------------------------------------------------------------------------------------------

const recordCtx = { employeeId: "sara", deciderId: "priya", newId: "req-new", today: TODAY, now: NOW };
const sara = { status: "active" as const, fullName: "Sara Khan" };

/** Annual, Monday 7 to Wednesday 9 December 2026: 3 working days. */
const good = { leaveTypeId: "annual", startDate: "2026-12-07", endDate: "2026-12-09", reason: "Called in sick" };

describe("decideRecord: a good record", () => {
  it("is approved at once, by HR, now, with the reason; one leave.record log row", () => {
    const result = decideRecord(good, snapshot(), sara, recordCtx);
    expect(result).toEqual({
      ok: true,
      row: {
        id: "req-new",
        employeeId: "sara",
        leaveTypeId: "annual",
        startDate: "2026-12-07",
        endDate: "2026-12-09",
        halfDay: false,
        reason: "Called in sick",
        status: "approved",
        decidedBy: "priya",
        decidedAt: NOW,
        decisionComment: null,
      },
      log: {
        action: "leave.record",
        entityType: "leave_request",
        entityId: "req-new",
        before: null,
        after: {
          employee_id: "sara",
          leave_type_id: "annual",
          start_date: "2026-12-07",
          end_date: "2026-12-09",
          half_day: false,
          reason: "Called in sick",
          status: "approved",
          decided_by: "priya",
          decided_at: NOW,
        },
      },
    });
  });

  it("takes the person from ctx, never from the form", () => {
    const result = decideRecord({ ...good, employeeId: "someone-else" }, snapshot(), sara, recordCtx);
    if (!result.ok) throw new Error("expected ok");
    expect(result.row.employeeId).toBe("sara");
  });

  it("may record leave that already started this year (sick day yesterday), as applying may", () => {
    const result = decideRecord({ ...good, startDate: YESTERDAY, endDate: YESTERDAY }, snapshot(), sara, recordCtx);
    expect(result.ok).toBe(true);
  });

  it("uses the exact balance: 18 days of 18 is accepted", () => {
    // 2 March 2026 to 25 March 2026: 18 working days.
    const result = decideRecord({ ...good, startDate: "2026-03-02", endDate: "2026-03-25" }, snapshot(), sara, recordCtx);
    expect(result.ok).toBe(true);
  });
});

// Across New Year (T083): two rows, both approved by HR now, each with its own leave.record log.
describe("decideRecord: across New Year", () => {
  it("Tue 29 Dec 2026 to Sat 2 Jan 2027 → two approved rows, one per year", () => {
    const result = decideRecord(
      { leaveTypeId: "annual", startDate: "2026-12-29", endDate: "2027-01-02", reason: "Called in" },
      snapshot(),
      { status: "active", fullName: "Sara Khan" },
      { ...recordCtx, secondId: "req-new-2" },
    );
    if (!result.ok) throw new Error(JSON.stringify(result));
    expect(result.row).toMatchObject({ endDate: "2026-12-31", status: "approved", decidedBy: "priya", decidedAt: NOW });
    expect(result.next?.row).toMatchObject({ id: "req-new-2", startDate: "2027-01-01", status: "approved", decidedBy: "priya" });
    expect(result.next?.log).toMatchObject({ action: "leave.record", entityId: "req-new-2", before: null });
  });
});

describe("decideRecord: the reason is required", () => {
  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["only spaces", "   "],
  ])("a %s reason is refused with record_reason_required", (_name, reason) => {
    const result = refusal(decideRecord({ ...good, reason }, snapshot(), sara, recordCtx));
    expect(result.fieldErrors).toEqual({ reason: "record_reason_required" });
  });

  it("a missing reason shows beside the other form errors, all at once", () => {
    const result = refusal(decideRecord({ leaveTypeId: "", startDate: "", endDate: "" }, snapshot(), sara, recordCtx));
    expect(result.fieldErrors).toEqual({
      leaveTypeId: "leave_type_required",
      startDate: "start_date_required",
      endDate: "end_date_required",
      reason: "record_reason_required",
    });
  });

  it("a reason over 500 characters is refused as for applying", () => {
    const result = refusal(decideRecord({ ...good, reason: "x".repeat(501) }, snapshot(), sara, recordCtx));
    expect(result.fieldErrors).toEqual({ reason: "reason_too_long" });
  });
});

describe("decideRecord: the same rules as applying", () => {
  it("refuses an overlap with the person's own waiting or approved leave, in the person's words", () => {
    const taken = request({ id: "old", startDate: "2026-12-08", endDate: "2026-12-08", status: "pending" });
    const result = refusal(decideRecord(good, snapshot([taken]), sara, recordCtx));
    expect(result.fieldErrors).toEqual({ startDate: "record_overlap" });
    expect(result.details).toMatchObject({ start: "2026-12-08", end: "2026-12-08", firstName: "Sara" });
  });

  it("does not count a cancelled or rejected request as an overlap", () => {
    const old = [
      request({ id: "a", startDate: "2026-12-08", endDate: "2026-12-08", status: "cancelled" }),
      request({ id: "b", startDate: "2026-12-09", endDate: "2026-12-09", status: "rejected" }),
    ];
    expect(decideRecord(good, snapshot(old), sara, recordCtx).ok).toBe(true);
  });

  it("refuses dates with no working days", () => {
    // Saturday 5 and Sunday 6 December 2026.
    const result = refusal(
      decideRecord({ ...good, startDate: "2026-12-05", endDate: "2026-12-06" }, snapshot(), sara, recordCtx),
    );
    expect(result.fieldErrors).toEqual({ startDate: "no_working_days" });
  });

  it("refuses one day over the balance, in the person's words", () => {
    // 2 March 2026 to 26 March 2026: 19 working days, 18 given.
    const result = refusal(
      decideRecord({ ...good, startDate: "2026-03-02", endDate: "2026-03-26" }, snapshot(), sara, recordCtx),
    );
    expect(result.fieldErrors).toEqual({ leaveTypeId: "record_over_balance" });
    expect(result.details).toMatchObject({ available: 18, needed: 19, typeName: "Annual", firstName: "Sara" });
  });

  it("counts half a day as 0.5", () => {
    const result = decideRecord(
      { ...good, startDate: "2026-12-07", endDate: "2026-12-07", halfDay: "on" },
      snapshot(),
      sara,
      recordCtx,
    );
    if (!result.ok) throw new Error("expected ok");
    expect(result.row.halfDay).toBe(true);
  });

  it("refuses an inactive leave type", () => {
    const result = refusal(decideRecord({ ...good, leaveTypeId: "study" }, snapshot(), sara, recordCtx));
    expect(result.fieldErrors).toEqual({ leaveTypeId: "leave_type_not_available" });
  });

  it("refuses a year other than this one or the next", () => {
    const result = refusal(
      decideRecord({ ...good, startDate: "2025-12-01", endDate: "2025-12-01" }, snapshot(), sara, recordCtx),
    );
    expect(result.fieldErrors).toEqual({ startDate: "year_not_allowed" });
  });
});

describe("decideRecord: who", () => {
  it("refuses a person who has exited", () => {
    const result = refusal(decideRecord(good, snapshot(), { status: "exited", fullName: "Sara Khan" }, recordCtx));
    expect(result.formError).toBe("record_person_exited");
    expect(result.details).toMatchObject({ firstName: "Sara" });
  });

  it("refuses a person who is not there", () => {
    expect(refusal(decideRecord(good, snapshot(), null, recordCtx)).formError).toBe("not_found");
  });

  it("refuses HR recording her own leave: nobody approves their own leave", () => {
    const result = refusal(decideRecord(good, snapshot(), sara, { ...recordCtx, deciderId: "sara" }));
    expect(result.formError).toBe("no_access");
  });
});

// ---------------------------------------------------------------------------------------------
// decideEndEarly(request, ctx) (006 Story 10 check 13; LV-6 red line of 5 Dec 2026; task T077)
// Today is Friday 4 December 2026. Holidays: 25 December 2026.
// ---------------------------------------------------------------------------------------------

describe("decideEndEarly: when", () => {
  const ctx = { today: TODAY, holidays };

  it("refuses a request that is not there", () => {
    expect(refusal(decideEndEarly(null, ctx)).formError).toBe("not_found");
  });

  it.each(["pending", "rejected", "cancelled"] as const)("refuses a %s request: only approved leave is in progress", (status) => {
    expect(refusal(decideEndEarly(request({ status, startDate: "2026-12-01", endDate: "2026-12-09" }), ctx)).formError).toBe(
      "end_not_approved",
    );
  });

  it("refuses leave that starts tomorrow: it has not started (cancel it instead)", () => {
    expect(refusal(decideEndEarly(request({ startDate: TOMORROW, endDate: "2026-12-09" }), ctx)).formError).toBe(
      "end_not_started",
    );
  });

  it("refuses leave that ended yesterday: fully ended leave does not change", () => {
    expect(refusal(decideEndEarly(request({ startDate: "2026-12-01", endDate: YESTERDAY }), ctx)).formError).toBe(
      "end_leave_over",
    );
  });
});

describe("decideEndEarly: what changes", () => {
  const ctx = { today: TODAY, holidays };

  it("started Monday 30 November, ends Wednesday 9 December: the end becomes yesterday; 4 days come back", () => {
    // Mon 30 Nov to Wed 9 Dec: 8 working days. Mon 30 Nov to Thu 3 Dec: 4. Back: Fri 4, Mon 7, Tue 8, Wed 9.
    const result = decideEndEarly(request({ startDate: "2026-11-30", endDate: "2026-12-09" }), ctx);
    expect(result).toEqual({
      ok: true,
      outcome: "shortened",
      daysBack: 4,
      set: { endDate: YESTERDAY },
      log: {
        action: "leave.end_early",
        entityType: "leave_request",
        entityId: "req-1",
        before: { status: "approved", end_date: "2026-12-09" },
        after: { status: "approved", end_date: YESTERDAY },
      },
    });
  });

  it("today is the last day: the end becomes yesterday, 1 day comes back", () => {
    const result = decideEndEarly(request({ startDate: "2026-11-30", endDate: TODAY }), ctx);
    expect(result).toMatchObject({ ok: true, outcome: "shortened", daysBack: 1, set: { endDate: YESTERDAY } });
  });

  it("today is its first day: the whole request is cancelled, every day comes back", () => {
    const result = decideEndEarly(request({ startDate: TODAY, endDate: "2026-12-09" }), ctx);
    expect(result).toEqual({
      ok: true,
      outcome: "cancelled",
      daysBack: 4,
      set: { status: "cancelled" },
      log: {
        action: "leave.end_early",
        entityType: "leave_request",
        entityId: "req-1",
        before: { status: "approved", end_date: "2026-12-09" },
        after: { status: "cancelled", end_date: "2026-12-09" },
      },
    });
  });

  it("a half day in progress is cancelled: half a day comes back", () => {
    const result = decideEndEarly(request({ startDate: TODAY, endDate: TODAY, halfDay: true }), ctx);
    expect(result).toMatchObject({ ok: true, outcome: "cancelled", daysBack: 0.5, set: { status: "cancelled" } });
  });

  it("started on a Saturday, today Monday: no working day taken yet, so it is cancelled", () => {
    // Sat 5 to Wed 9 December, today Mon 7: Sat 5 to Sun 6 has no working day.
    const result = decideEndEarly(request({ startDate: "2026-12-05", endDate: "2026-12-09" }), {
      today: "2026-12-07",
      holidays,
    });
    expect(result).toMatchObject({ ok: true, outcome: "cancelled", daysBack: 3 });
  });

  it("a holiday in the part that comes back is not counted as a day back", () => {
    // Mon 21 to Thu 31 December, today Thu 24: back Thu 24, Mon 28 to Thu 31 (Fri 25 is a holiday) = 5.
    const result = decideEndEarly(request({ startDate: "2026-12-21", endDate: "2026-12-31" }), {
      today: "2026-12-24",
      holidays,
    });
    expect(result).toMatchObject({ ok: true, outcome: "shortened", daysBack: 5, set: { endDate: "2026-12-23" } });
  });
});
