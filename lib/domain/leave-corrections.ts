// Corrections to leave (006 Story 10 checks 1, 6 and 13; PRD LV-5 and LV-6 red lines of
// 5 Dec 2026; tasks T071, T072 and T077). Pure: no database, clock or network. `today`, `now`, `newId`
// and the ids come from the caller. The change functions in lib/data/leave-changes.ts load what
// these read under the leave lock, call them and write the answer, with the log row, in one
// transaction.

import type { LogEntry } from "@/lib/domain/change-log";
import {
  decideApply,
  type AppliedPart,
  type LeaveRefusal,
  type LeaveSnapshot,
  type RequestRow,
} from "@/lib/domain/leave-decisions";
import { addDays } from "@/lib/domain/dates";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { EmployeeStatus } from "@/lib/types";

type RawInput = Record<string, string | undefined>;

/** The first word of the full name. */
function firstWord(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

/**
 * The approver takes back their own approval (LV-5): the request goes back to waiting, so its days
 * move from used back to pending and the balance is as it was before the approval. First refusal
 * wins:
 * 1. no such request: not_found;
 * 2. not approved now: not_approved;
 * 3. HR recorded it (`ctx.recorded`, LV-6): undo_recorded_leave. Recorded leave is saved approved
 *    with HR as the decider, and undoing it would make a waiting request the person never sent;
 * 4. approved by someone else (HR too), or by nobody recorded: not_your_approval;
 * 5. the leave has started (`today` on or after the start): undo_leave_started.
 * Any approval note (T078) goes with the approval. The `leave.undo_approve` log holds `status`,
 * `decided_by`, `decided_at` and `decision_comment`, before and after.
 */
export function decideUndoApprove(
  request: RequestRow | null,
  ctx: { deciderId: string; today: string; recorded: boolean },
): LeaveRefusal | { ok: true; set: Partial<RequestRow>; log: LogEntry } {
  if (request === null) return { ok: false, fieldErrors: {}, formError: "not_found" };
  if (request.status !== "approved") return { ok: false, fieldErrors: {}, formError: "not_approved" };
  if (ctx.recorded) return { ok: false, fieldErrors: {}, formError: "undo_recorded_leave" };
  if (request.decidedBy === null || request.decidedBy !== ctx.deciderId) {
    return { ok: false, fieldErrors: {}, formError: "not_your_approval" };
  }
  if (!(ctx.today < request.startDate)) return { ok: false, fieldErrors: {}, formError: "undo_leave_started" };

  return {
    ok: true,
    set: { status: "pending", decidedBy: null, decidedAt: null, decisionComment: null },
    log: {
      action: "leave.undo_approve",
      entityType: "leave_request",
      entityId: request.id,
      before: {
        status: request.status,
        decided_by: request.decidedBy,
        decided_at: request.decidedAt,
        decision_comment: request.decisionComment,
      },
      after: { status: "pending", decided_by: null, decided_at: null, decision_comment: null },
    },
  };
}

/**
 * HR records leave for someone (LV-6): the same form, overlap, working-day and balance rules as
 * applying (decideApply), plus a required reason, and the request is approved at once by HR, now.
 * The person is `ctx.employeeId`: any id in `raw` is ignored. Refusals about the dates and the
 * balance are worded for the person (record_overlap, record_over_balance, with `firstName`). A
 * missing reason shows beside the other form errors. The `leave.record` log has `before` null.
 */
export function decideRecord(
  raw: RawInput,
  snapshot: LeaveSnapshot,
  person: { status: EmployeeStatus; fullName: string } | null,
  ctx: { employeeId: string; deciderId: string; newId: string; today: string; now: string; secondId?: string },
): LeaveRefusal | ({ ok: true; next?: AppliedPart } & AppliedPart) {
  const thisYear = yearOf(ctx.today);
  const years = { thisYear, nextYear: thisYear + 1 };

  if (person === null) return { ok: false, fieldErrors: {}, formError: "not_found", details: years };
  const firstName = firstWord(person.fullName);
  if (person.status === "exited") {
    return { ok: false, fieldErrors: {}, formError: "record_person_exited", details: { firstName, ...years } };
  }
  // Nobody approves their own leave (the guard and the database refuse this too).
  if (ctx.deciderId === ctx.employeeId) {
    return { ok: false, fieldErrors: {}, formError: "no_access", details: years };
  }

  const reasonMissing = (raw.reason ?? "").trim() === "";
  const applied = decideApply(raw, snapshot, {
    employeeId: ctx.employeeId,
    newId: ctx.newId,
    today: ctx.today,
    secondId: ctx.secondId,
  });

  if (!applied.ok) {
    const fieldErrors = { ...applied.fieldErrors };
    if (fieldErrors.startDate === "overlap") fieldErrors.startDate = "record_overlap";
    if (fieldErrors.leaveTypeId === "over_balance") fieldErrors.leaveTypeId = "record_over_balance";
    if (reasonMissing && fieldErrors.reason === undefined) fieldErrors.reason = "record_reason_required";
    return { ...applied, fieldErrors, details: { ...applied.details, firstName } };
  }
  if (reasonMissing) {
    return { ok: false, fieldErrors: { reason: "record_reason_required" }, details: { firstName, ...years } };
  }

  // Each part (one per year across New Year, T083) is approved by HR, now, with its own log.
  const approve = (part: AppliedPart): AppliedPart => {
    const row: RequestRow = { ...part.row, status: "approved", decidedBy: ctx.deciderId, decidedAt: ctx.now };
    return {
      row,
      log: {
        action: "leave.record",
        entityType: "leave_request",
        entityId: row.id,
        before: null,
        after: {
          employee_id: row.employeeId,
          leave_type_id: row.leaveTypeId,
          start_date: row.startDate,
          end_date: row.endDate,
          half_day: row.halfDay,
          reason: row.reason,
          status: row.status,
          decided_by: row.decidedBy,
          decided_at: row.decidedAt,
        },
      },
    };
  };
  const first = approve(applied);
  return applied.next ? { ok: true, ...first, next: approve(applied.next) } : { ok: true, ...first };
}

/** What ending leave early did: shortened to end yesterday, or cancelled as a whole. */
export type EndEarlyOutcome = "shortened" | "cancelled";

/**
 * End leave that is in progress (LV-6): the person or HR stops it today. The days from today on go
 * back to the balance; the days already taken stay used. First refusal wins:
 * 1. no such request: not_found;
 * 2. not approved: end_not_approved (a waiting request is cancelled instead);
 * 3. starts after today: end_not_started (cancel it instead);
 * 4. ended before today: end_leave_over (fully ended leave does not change).
 * Then: when no working day has been taken yet (today is its first day, a half day, or only a
 * weekend or holiday before today), the whole request is cancelled. Otherwise its end becomes
 * yesterday. `daysBack` is the working days that return. The `leave.end_early` log holds `status`
 * and `end_date`, before and after.
 */
export function decideEndEarly(
  request: RequestRow | null,
  ctx: { today: string; holidays: ReadonlySet<string> },
):
  | LeaveRefusal
  | { ok: true; outcome: EndEarlyOutcome; daysBack: number; set: Partial<RequestRow>; log: LogEntry } {
  if (request === null) return { ok: false, fieldErrors: {}, formError: "not_found" };
  if (request.status !== "approved") return { ok: false, fieldErrors: {}, formError: "end_not_approved" };
  if (ctx.today < request.startDate) return { ok: false, fieldErrors: {}, formError: "end_not_started" };
  if (request.endDate < ctx.today) return { ok: false, fieldErrors: {}, formError: "end_leave_over" };

  const yesterday = addDays(ctx.today, -1);
  const taken = request.halfDay ? 0 : countWorkingDays(request.startDate, yesterday, false, ctx.holidays);
  const before = { status: request.status, end_date: request.endDate };
  const log = (after: Record<string, unknown>): LogEntry => ({
    action: "leave.end_early",
    entityType: "leave_request",
    entityId: request.id,
    before,
    after,
  });

  if (taken === 0) {
    return {
      ok: true,
      outcome: "cancelled",
      daysBack: countWorkingDays(request.startDate, request.endDate, request.halfDay, ctx.holidays),
      set: { status: "cancelled" },
      log: log({ status: "cancelled", end_date: request.endDate }),
    };
  }
  return {
    ok: true,
    outcome: "shortened",
    daysBack: countWorkingDays(ctx.today, request.endDate, false, ctx.holidays),
    set: { endDate: yesterday },
    log: log({ status: request.status, end_date: yesterday }),
  };
}
