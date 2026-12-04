// One pure decision per leave change: it puts the smaller leave rules together and returns either
// a refusal or exactly what to write and log (contracts/changes.md §1 "leave-decisions.ts";
// data-model.md "leave_requests: what each change sets", "Leave rules" and "activity_log";
// FR-007 to FR-014; LV-2 to LV-4; cancel: FR-026, FR-027, LV-6).
// Pure: no database, clock or network. It never reads the clock or makes ids: `today`, `newId` and
// `employeeId` come from the caller. The change functions in lib/data/leave-changes.ts load the
// snapshot under the leave lock, call these and write the answer.

import type { LogEntry } from "@/lib/domain/change-log";
import { allocatedDays, balance, type Allocation, type LeaveType } from "@/lib/domain/leave-balance";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import { checkLeaveInput, type LeaveField, type LeaveMessageKey } from "@/lib/domain/leave-input";
import { findOverlap } from "@/lib/domain/leave-overlap";
import type { LeaveRequestStatus } from "@/lib/types";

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

/**
 * Apply for leave, in the six steps of contracts/changes.md §1, in order; steps 3 to 5 stop at the
 * first refusal. Every refusal carries `details.thisYear` and `details.nextYear` (from `today`).
 * The person is `ctx.employeeId`: any id in `raw` is ignored. The `leave.apply` log has `before`
 * null and no day count (data-model.md "activity_log").
 */
export function decideApply(
  raw: RawInput,
  snapshot: LeaveSnapshot,
  ctx: { employeeId: string; newId: string; today: string },
): LeaveRefusal | { ok: true; row: RequestRow; log: LogEntry } {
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

  // 3. No overlap with another pending or approved request.
  const other = findOverlap(input.startDate, input.endDate, snapshot.requests);
  if (other) {
    return {
      ok: false,
      fieldErrors: { startDate: "overlap" },
      details: { start: other.startDate, end: other.endDate, ...years },
    };
  }

  // 4. At least one working day.
  const needed = countWorkingDays(input.startDate, input.endDate, input.halfDay, snapshot.holidays);
  if (needed === 0) {
    return { ok: false, fieldErrors: { startDate: "no_working_days" }, details: years };
  }

  // 5. Enough days left in the request's year, when the type has a limit.
  const year = yearOf(input.startDate);
  const own = snapshot.allocations.find((a) => a.leaveTypeId === type.id && a.year === year);
  const allocated = allocatedDays(own ? own.days : null, type.daysPerYear);
  if (allocated !== null) {
    const { available } = balance(allocated, snapshot.requests, type.id, year, snapshot.holidays);
    if (available !== null && needed > available) {
      return {
        ok: false,
        fieldErrors: { leaveTypeId: "over_balance" },
        details: { available, needed, typeName: type.name, ...years },
      };
    }
  }

  // 6. Ok: a pending row with empty decision fields.
  const row: RequestRow = {
    id: ctx.newId,
    employeeId: ctx.employeeId,
    leaveTypeId: input.leaveTypeId,
    startDate: input.startDate,
    endDate: input.endDate,
    halfDay: input.halfDay,
    reason: input.reason,
    status: "pending",
    decidedBy: null,
    decidedAt: null,
    decisionComment: null,
  };
  return {
    ok: true,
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
