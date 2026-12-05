// One pure decision per leave change: it puts the smaller leave rules together and returns either
// a refusal or exactly what to write and log (contracts/changes.md §1 "leave-decisions.ts";
// data-model.md "leave_requests: what each change sets", "Leave rules" and "activity_log";
// FR-007 to FR-014; LV-2 to LV-4; approve and reject: FR-019 to FR-025, FR-041, LV-5; cancel:
// FR-026, FR-027, LV-6).
// Pure: no database, clock or network. It never reads the clock or makes ids: `today`, `now`,
// `newId`, `employeeId` and `deciderId` come from the caller. The change functions in lib/data/leave-changes.ts load the
// snapshot under the leave lock, call these and write the answer.

import type { LogEntry } from "@/lib/domain/change-log";
import { balance, daysGiven, type Allocation, type LeaveType } from "@/lib/domain/leave-balance";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import {
  checkLeaveInput,
  checkRejectInput,
  type LeaveField,
  type LeaveMessageKey,
} from "@/lib/domain/leave-input";
import { findOverlap } from "@/lib/domain/leave-overlap";
import type { EmployeeStatus, LeaveRequestStatus } from "@/lib/types";

/** A `leave_requests` row as the rules see it. */
export type RequestRow = {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  reason: string | null;
  status: LeaveRequestStatus;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionComment: string | null;
};

/** What the change function loads, under the leave lock, for the rules to look at. */
export type LeaveSnapshot = {
  /** Every leave type. */
  leaveTypes: LeaveType[];
  /** The requester's own allocations, any year. */
  allocations: Allocation[];
  /** Every request of the requester. */
  requests: RequestRow[];
  /** Holiday dates of this year and next year. */
  holidays: ReadonlySet<string>;
  /** The requester's join date (YYYY-MM-DD): a late joiner's days are cut in the join year (006 T057). */
  joinDate?: string | null;
};

/** A refused change. `details` holds what the message needs (contracts/routes.md "Messages"). */
export type LeaveRefusal = {
  ok: false;
  fieldErrors: Partial<Record<LeaveField | "comment", LeaveMessageKey>>;
  formError?: LeaveMessageKey;
  details?: {
    available?: number;
    needed?: number;
    typeName?: string;
    start?: string;
    end?: string;
    firstName?: string;
    year?: number;
    thisYear?: number;
    nextYear?: number;
  };
};

type RawInput = Record<string, string | undefined>;

/** One saved request and its log entry. */
export type AppliedPart = { row: RequestRow; log: LogEntry };

/**
 * Apply for leave, in the six steps of contracts/changes.md §1, in order; steps 3 to 5 stop at the
 * first refusal. Every refusal carries `details.thisYear` and `details.nextYear` (from `today`).
 * The person is `ctx.employeeId`: any id in `raw` is ignored. The `leave.apply` log has `before`
 * null and no day count (data-model.md "activity_log").
 *
 * Across New Year (006 Story 10 check 18; LV-2 red line of 5 Dec 2026): the dates are split at
 * 31 December into one part per year. `row` and `log` are the first year's part and `next` the
 * second's, with the id `ctx.secondId`. Each part needs a working day and fits its own year's
 * balance; a part that fails refuses the whole, with `details.year` naming that part's year.
 */
export function decideApply(
  raw: RawInput,
  snapshot: LeaveSnapshot,
  ctx: { employeeId: string; newId: string; today: string; secondId?: string },
): LeaveRefusal | ({ ok: true; next?: AppliedPart } & AppliedPart) {
  const thisYear = yearOf(ctx.today);
  const years = { thisYear, nextYear: thisYear + 1 };

  // 1. The form.
  const checked = checkLeaveInput(raw, ctx.today);
  if (!checked.ok) {
    return { ok: false, fieldErrors: checked.fieldErrors, details: years };
  }
  const input = checked.value;

  // 2. The leave type exists and is active.
  const type = snapshot.leaveTypes.find((t) => t.id === input.leaveTypeId);
  if (!type || !type.isActive) {
    return { ok: false, fieldErrors: { leaveTypeId: "leave_type_not_available" }, details: years };
  }

  // 3. No overlap with another pending or approved request (the whole span: both parts at once).
  const other = findOverlap(input.startDate, input.endDate, snapshot.requests);
  if (other) {
    return {
      ok: false,
      fieldErrors: { startDate: "overlap" },
      details: { start: other.startDate, end: other.endDate, ...years },
    };
  }

  // The parts: one, or one per year when the dates cross New Year (the form allows only this year
  // into next).
  const startYear = yearOf(input.startDate);
  const split = yearOf(input.endDate) !== startYear;
  const spans = split
    ? [
        { startDate: input.startDate, endDate: `${startYear}-12-31` },
        { startDate: `${startYear + 1}-01-01`, endDate: input.endDate },
      ]
    : [{ startDate: input.startDate, endDate: input.endDate }];
  if (split && ctx.secondId === undefined) {
    throw new Error("decideApply needs ctx.secondId for leave across New Year.");
  }
  const parts = spans.map((span) => ({
    ...span,
    year: yearOf(span.startDate),
    needed: countWorkingDays(span.startDate, span.endDate, input.halfDay, snapshot.holidays),
  }));
  const yearDetail = (year: number) => (split ? { year } : {});

  // 4. At least one working day, in each part.
  for (const part of parts) {
    if (part.needed === 0) {
      return { ok: false, fieldErrors: { startDate: "no_working_days" }, details: { ...yearDetail(part.year), ...years } };
    }
  }

  // 5. Enough days left in each part's year, when the type has a limit.
  for (const part of parts) {
    const own = snapshot.allocations.find((a) => a.leaveTypeId === type.id && a.year === part.year);
    const allocated = daysGiven(own, type.daysPerYear, snapshot.joinDate ?? null, part.year).days;
    if (allocated === null) continue;
    const { available } = balance(allocated, snapshot.requests, type.id, part.year, snapshot.holidays);
    if (available !== null && part.needed > available) {
      return {
        ok: false,
        fieldErrors: { leaveTypeId: "over_balance" },
        details: { available, needed: part.needed, typeName: type.name, ...yearDetail(part.year), ...years },
      };
    }
  }

  // 6. Ok: a pending row per part, with empty decision fields, and its log entry.
  const made = parts.map((part, i): AppliedPart => {
    const row: RequestRow = {
      id: i === 0 ? ctx.newId : (ctx.secondId as string),
      employeeId: ctx.employeeId,
      leaveTypeId: input.leaveTypeId,
      startDate: part.startDate,
      endDate: part.endDate,
      halfDay: input.halfDay,
      reason: input.reason,
      status: "pending",
      decidedBy: null,
      decidedAt: null,
      decisionComment: null,
    };
    return {
      row,
      log: {
        action: "leave.apply",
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
        },
      },
    };
  });
  const [first, second] = made;
  return second ? { ok: true, ...first, next: second } : { ok: true, ...first };
}

type Requester = { status: EmployeeStatus; fullName: string };
type Decision = LeaveRefusal | { ok: true; set: Partial<RequestRow>; log: LogEntry };

/** The first word of the full name (contracts/routes.md: "<first name>"). */
function firstWord(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

/**
 * Steps 1 to 4, shared by approve and reject (contracts/changes.md §1 "decideApprove"): the request
 * is there, it is still pending, the requester is there and has not exited, and the decider is not
 * the requester. When every check passes it gives back the request and the requester, no longer
 * null.
 */
function checkDecidable(
  request: RequestRow | null,
  requester: Requester | null,
  deciderId: string,
): LeaveRefusal | { ok: true; request: RequestRow; requester: Requester } {
  // 1. No such request.
  if (request === null) return { ok: false, fieldErrors: {}, formError: "not_found" };

  // 2. Only a pending request can be decided (FR-023).
  if (request.status !== "pending") return { ok: false, fieldErrors: {}, formError: "not_pending" };

  // 3. The requester is there (a guard: no employee is ever deleted), and has not exited (FR-025).
  if (requester === null) return { ok: false, fieldErrors: {}, formError: "not_found" };
  if (requester.status === "exited") {
    return {
      ok: false,
      fieldErrors: {},
      formError: "requester_exited",
      details: { firstName: firstWord(requester.fullName) },
    };
  }

  // 4. Not your own request (FR-020); the guard and the database refuse this too.
  if (request.employeeId === deciderId) return { ok: false, fieldErrors: {}, formError: "no_access" };

  return { ok: true, request, requester };
}

/**
 * Approve a request, in the six steps of contracts/changes.md §1 "decideApprove", in order. The
 * balance check (FR-022) compares `used` plus this request's working days with the allocation for
 * the request's own leave type and year: the request's days are in `pending` while it waits, so
 * `available` would count them twice. A request with 0 working days can be approved. `deciderId`
 * and `now` come from `ctx`. The `leave.approve` log holds `status`, `decided_by` and
 * `decided_at`, before and after.
 */
export function decideApprove(
  request: RequestRow | null,
  requester: Requester | null,
  snapshot: LeaveSnapshot,
  ctx: { deciderId: string; now: string; note?: string },
): Decision {
  // 1 to 4.
  const decidable = checkDecidable(request, requester, ctx.deciderId);
  if (!decidable.ok) return decidable;
  const { request: req, requester: person } = decidable;

  // 4b. The optional note (006 Story 10 check 14, LV-5): trimmed; blank is no note; at most 500.
  const note = (ctx.note ?? "").trim();
  if ([...note].length > NOTE_MAX) return { ok: false, fieldErrors: { comment: "note_too_long" } };

  // 5. Used + this request within the allocation, when the type has a limit.
  const year = yearOf(req.startDate);
  const type = snapshot.leaveTypes.find((t) => t.id === req.leaveTypeId);
  const own = snapshot.allocations.find((a) => a.leaveTypeId === req.leaveTypeId && a.year === year);
  const allocated = daysGiven(own, type ? type.daysPerYear : null, snapshot.joinDate ?? null, year).days;
  if (allocated !== null) {
    const { used } = balance(allocated, snapshot.requests, req.leaveTypeId, year, snapshot.holidays);
    const needed = countWorkingDays(req.startDate, req.endDate, req.halfDay, snapshot.holidays);
    if (used + needed > allocated) {
      return {
        ok: false,
        fieldErrors: {},
        formError: "approve_over_balance",
        details: {
          firstName: firstWord(person.fullName),
          typeName: type?.name,
          year,
          available: allocated - used,
          needed,
        },
      };
    }
  }

  // 6. Ok: approved, by the decider, now. A note is kept in decision_comment and logged with it.
  if (note === "") {
    return {
      ok: true,
      set: { status: "approved", decidedBy: ctx.deciderId, decidedAt: ctx.now },
      log: {
        action: "leave.approve",
        entityType: "leave_request",
        entityId: req.id,
        before: { status: req.status, decided_by: req.decidedBy, decided_at: req.decidedAt },
        after: { status: "approved", decided_by: ctx.deciderId, decided_at: ctx.now },
      },
    };
  }
  return {
    ok: true,
    set: { status: "approved", decidedBy: ctx.deciderId, decidedAt: ctx.now, decisionComment: note },
    log: {
      action: "leave.approve",
      entityType: "leave_request",
      entityId: req.id,
      before: {
        status: req.status,
        decided_by: req.decidedBy,
        decided_at: req.decidedAt,
        decision_comment: req.decisionComment,
      },
      after: { status: "approved", decided_by: ctx.deciderId, decided_at: ctx.now, decision_comment: note },
    },
  };
}

/** The longest approval note, as for a rejection comment. */
const NOTE_MAX = 500;

/**
 * Reject a request (contracts/changes.md §1 "decideReject"): steps 1 to 4 as for approve, then the
 * comment (`checkRejectInput`: required, at most 500 characters, trimmed; FR-019). No balance
 * check, so a request over the balance can still be rejected. `deciderId` and `now` come from
 * `ctx`. The `leave.reject` log holds `status`, `decided_by`, `decided_at` and
 * `decision_comment`, before and after.
 */
export function decideReject(
  request: RequestRow | null,
  requester: Requester | null,
  raw: RawInput,
  ctx: { deciderId: string; now: string },
): Decision {
  // 1 to 4.
  const decidable = checkDecidable(request, requester, ctx.deciderId);
  if (!decidable.ok) return decidable;
  const req = decidable.request;

  // 5. The comment.
  const checked = checkRejectInput(raw);
  if (!checked.ok) return { ok: false, fieldErrors: checked.fieldErrors };

  // 6. Ok: rejected, by the decider, now, with the comment.
  return {
    ok: true,
    set: { status: "rejected", decidedBy: ctx.deciderId, decidedAt: ctx.now, decisionComment: checked.comment },
    log: {
      action: "leave.reject",
      entityType: "leave_request",
      entityId: req.id,
      before: {
        status: req.status,
        decided_by: req.decidedBy,
        decided_at: req.decidedAt,
        decision_comment: req.decisionComment,
      },
      after: {
        status: "rejected",
        decided_by: ctx.deciderId,
        decided_at: ctx.now,
        decision_comment: checked.comment,
      },
    },
  };
}

/**
 * Cancel a request, in the steps of contracts/changes.md §1 "decideCancel" (FR-026, FR-027): a
 * Pending request at any time; an Approved one only while `today` is before its start date (dates
 * compared as YYYY-MM-DD text); never a Rejected or Cancelled one. `today` is the company's date,
 * from the caller. Only the status changes: `decidedBy`, `decidedAt` and `decisionComment` keep
 * their values. The `leave.cancel` log holds `status` only, before and after.
 */
export function decideCancel(
  request: RequestRow | null,
  today: string,
): LeaveRefusal | { ok: true; set: Partial<RequestRow>; log: LogEntry } {
  // 1. No such request.
  if (request === null) return { ok: false, fieldErrors: {}, formError: "not_found" };

  // 2 to 4. Pending: yes. Approved: only before it starts. Rejected or cancelled: no.
  if (request.status === "approved" && !(today < request.startDate)) {
    return { ok: false, fieldErrors: {}, formError: "leave_started" };
  }
  if (request.status !== "pending" && request.status !== "approved") {
    return { ok: false, fieldErrors: {}, formError: "not_cancellable" };
  }

  // 5. Ok: the status only.
  return {
    ok: true,
    set: { status: "cancelled" },
    log: {
      action: "leave.cancel",
      entityType: "leave_request",
      entityId: request.id,
      before: { status: request.status },
      after: { status: "cancelled" },
    },
  };
}
