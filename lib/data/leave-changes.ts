import "server-only";
import { grantedEmployeeId, grantedLeaveRequestId, type Grant } from "@/lib/auth/guard";
import type { Allocation, LeaveType } from "@/lib/domain/leave-balance";
import { yearOf } from "@/lib/domain/leave-days";
import {
  decideApply,
  decideApprove,
  decideCancel,
  decideReject,
  type LeaveRefusal,
  type LeaveSnapshot,
  type RequestRow,
} from "@/lib/domain/leave-decisions";
import type { EmployeeStatus } from "@/lib/types";
import { saveChange, type WriteTx } from "./write";

// The leave changes (003 contracts/changes.md §2; research.md 6; data-model.md "leave_requests:
// what each change sets" and "activity_log"). Each one runs inside one saveChange call: it takes
// the leave lock, loads what the rules need through `tx`, hands it to a pure decide function in
// lib/domain/leave-decisions.ts, and writes what that returns. Every query uses `tx`, never the
// shared client, and each one is awaited before the next starts: queries sent together inside a
// transaction can hang on the database pooler (research.md 6).

/** What every leave change returns (contracts/changes.md §2). */
export type LeaveChangeResult = { ok: true; requestId: string } | LeaveRefusal;

/**
 * Makes leave changes happen one at a time, with one fixed key (research.md 6), so two approvals
 * can't both spend the same days. Released when the transaction ends, so it is safe with the
 * pooler in transaction mode. A different key from the people lock (7002).
 */
async function lockLeave(tx: WriteTx): Promise<void> {
  await tx`select pg_advisory_xact_lock(7003)`;
}

/**
 * What the leave rules look at for one person: every leave type, the person's own allocations
 * (any year), every request of theirs, and the holiday dates of `thisYear` and the next year.
 * The four reads run one after the other. numeric columns come back as text and are turned into
 * numbers here; dates are read as YYYY-MM-DD text (data-model.md "Worked-out values").
 */
async function loadSnapshot(tx: WriteTx, employeeId: string, thisYear: number): Promise<LeaveSnapshot> {
  const typeRows = await tx<(Omit<LeaveType, "daysPerYear"> & { daysPerYear: string | null })[]>`
    select
      id,
      name,
      days_per_year as "daysPerYear",
      is_active as "isActive",
      sort_order as "sortOrder"
    from leave_types
    order by sort_order, name
  `;
  const allocationRows = await tx<(Omit<Allocation, "days"> & { days: string })[]>`
    select
      leave_type_id as "leaveTypeId",
      year,
      days
    from leave_allocations
    where employee_id = ${employeeId}
  `;
  const requestRows = await tx<RequestRow[]>`
    select
      id,
      employee_id as "employeeId",
      leave_type_id as "leaveTypeId",
      start_date::text as "startDate",
      end_date::text as "endDate",
      half_day as "halfDay",
      reason,
      status,
      decided_by as "decidedBy",
      decided_at::text as "decidedAt",
      decision_comment as "decisionComment"
    from leave_requests
    where employee_id = ${employeeId}
  `;
  const holidayRows = await tx<{ date: string }[]>`
    select holiday_date::text as date
    from holidays
    where extract(year from holiday_date)::text in ${tx([String(thisYear), String(thisYear + 1)])}
  `;

  return {
    leaveTypes: typeRows.map((row) => ({
      ...row,
      daysPerYear: row.daysPerYear === null ? null : Number(row.daysPerYear),
    })),
    allocations: allocationRows.map((row) => ({ ...row, days: Number(row.days) })),
    requests: [...requestRows],
    holidays: new Set(holidayRows.map((row) => row.date)),
  };
}

/**
 * The signed-in person applies for leave (contracts/changes.md §2; FR-007 to FR-014). The person
 * is the grant's target: there is no id parameter, and ids in `input` are not read. `today` is
 * the company's date, from the caller (todayInZone with COMPANY_TIME_ZONE). One `insert into
 * leave_requests` and one `leave.apply` log row, together or not at all. A refusal writes nothing
 * and carries `details.thisYear` and `details.nextYear`. `input` is the form's fields as plain
 * text, keyed by the field names.
 */
export async function applyForLeave(
  grant: Grant,
  input: Record<string, string | undefined>,
  today: string,
): Promise<LeaveChangeResult> {
  // 1. The person, from the grant. This throws for a wrong grant, before any query.
  const id = grantedEmployeeId(grant, "leave.apply");

  return saveChange<LeaveChangeResult>(grant, async (tx) => {
    // 2. Lock, then 3. load the person's snapshot.
    await lockLeave(tx);
    const snapshot = await loadSnapshot(tx, id, yearOf(today));

    // 4. The rules decide: a refusal, or exactly the row to insert and its log entry.
    const decision = decideApply(input, snapshot, { employeeId: id, newId: crypto.randomUUID(), today });
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 5. The new request, as Pending, with empty decision fields.
    const { row, log } = decision;
    await tx`
      insert into leave_requests
        (id, employee_id, leave_type_id, start_date, end_date, half_day, reason, status)
      values (
        ${row.id},
        ${row.employeeId},
        ${row.leaveTypeId},
        ${row.startDate},
        ${row.endDate},
        ${row.halfDay},
        ${row.reason},
        ${row.status}
      )
    `;

    // 6. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, requestId: row.id }, log };
  });
}

/**
 * One request by its id, or null when there is none. Dates are read as YYYY-MM-DD text, so the
 * rules can compare them with `today`. Not exported: callers pass the id they took from the grant.
 */
async function loadRequest(tx: WriteTx, requestId: string): Promise<RequestRow | null> {
  const rows = await tx<RequestRow[]>`
    select
      id,
      employee_id as "employeeId",
      leave_type_id as "leaveTypeId",
      start_date::text as "startDate",
      end_date::text as "endDate",
      half_day as "halfDay",
      reason,
      status,
      decided_by as "decidedBy",
      decided_at::text as "decidedAt",
      decision_comment as "decisionComment"
    from leave_requests
    where id = ${requestId}
  `;
  return rows[0] ?? null;
}

/** What the approve and reject rules need about the requester. */
type Requester = { status: EmployeeStatus; fullName: string };

/**
 * The requester's status and full name, or null when there is no such person. Not exported:
 * callers pass the employee id of the request they loaded.
 */
async function loadRequester(tx: WriteTx, employeeId: string): Promise<Requester | null> {
  const rows = await tx<Requester[]>`
    select
      status,
      full_name as "fullName"
    from employees
    where id = ${employeeId}
  `;
  return rows[0] ?? null;
}

/**
 * A manager or HR approves a request (contracts/changes.md §2; FR-019 to FR-025, FR-041). The
 * request is the grant's target: there is no id parameter. `now` is the moment of the decision,
 * from the caller (new Date().toISOString()). The balance check and the approval happen in this
 * one transaction, under the leave lock (Principle IV). One `update leave_requests` of `status`,
 * `decided_by` and `decided_at`, on the condition that the status is still the one read, and one
 * `leave.approve` log row, together or not at all. A refusal writes nothing.
 */
export async function approveLeave(grant: Grant, now: string): Promise<LeaveChangeResult> {
  // 1. The request, from the grant. This throws for a wrong grant, before any query.
  const requestId = grantedLeaveRequestId(grant, "leave.approve");

  return saveChange<LeaveChangeResult>(grant, async (tx) => {
    // 2. Lock, then 3. load the request.
    await lockLeave(tx);
    const request = await loadRequest(tx, requestId);

    // Then the requester and their snapshot. The holiday years come from the request's own start
    // date, never from `now`: a request decided in a later year still counts with its own year's
    // holidays (amendment C1, "Which holiday years"). No request: read nothing more, and the rules
    // refuse with not_found (amendment C1, "A request that is not there").
    let requester: Requester | null = null;
    let snapshot: LeaveSnapshot = { leaveTypes: [], allocations: [], requests: [], holidays: new Set() };
    if (request !== null) {
      requester = await loadRequester(tx, request.employeeId);
      snapshot = await loadSnapshot(tx, request.employeeId, yearOf(request.startDate));
    }

    // 4. The rules decide: a refusal, or the decision columns and their log entry.
    const decision = decideApprove(request, requester, snapshot, { deciderId: grant.user.id, now });
    if (!decision.ok) return { outcome: "refused", result: decision };
    // decideApprove refuses a missing request and always sets these three, so this never throws;
    // it tells the type checker.
    const { status, decidedBy, decidedAt } = decision.set;
    if (request === null || status === undefined || decidedBy === undefined || decidedAt === undefined) {
      throw new Error("decideApprove accepted a request that is not there, or left out a column.");
    }

    // 5. Only the columns in `set`, and only if the status is still the one the rules looked at.
    // The number of rows changed is not checked: the lock keeps the status from changing between
    // the read and here (amendment C1, "An update that changes no row").
    await tx`
      update leave_requests
      set
        status = ${status},
        decided_by = ${decidedBy},
        decided_at = ${decidedAt}
      where id = ${request.id} and status = ${request.status}
    `;

    // 6. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, requestId: request.id }, log: decision.log };
  });
}

/**
 * A manager or HR rejects a request, with a comment (contracts/changes.md §2; FR-019, FR-020,
 * FR-023 to FR-025). The request is the grant's target: there is no id parameter. `input` is the
 * form's fields as plain text; its one key is `comment`. `now` is the moment of the decision, from
 * the caller. No balance check, so no snapshot is read. One `update leave_requests` of `status`,
 * `decided_by`, `decided_at` and `decision_comment`, on the condition that the status is still the
 * one read, and one `leave.reject` log row, together or not at all. A refusal writes nothing.
 */
export async function rejectLeave(
  grant: Grant,
  input: Record<string, string | undefined>,
  now: string,
): Promise<LeaveChangeResult> {
  // 1. The request, from the grant. This throws for a wrong grant, before any query.
  const requestId = grantedLeaveRequestId(grant, "leave.reject");

  return saveChange<LeaveChangeResult>(grant, async (tx) => {
    // 2. Lock, then 3. load the request, then the requester. No request: read nothing more, and
    // the rules refuse with not_found (amendment C1, "A request that is not there").
    await lockLeave(tx);
    const request = await loadRequest(tx, requestId);
    const requester = request === null ? null : await loadRequester(tx, request.employeeId);

    // 4. The rules decide: a refusal, or the decision columns and their log entry.
    const decision = decideReject(request, requester, input, { deciderId: grant.user.id, now });
    if (!decision.ok) return { outcome: "refused", result: decision };
    // decideReject refuses a missing request and always sets these four, so this never throws; it
    // tells the type checker.
    const { status, decidedBy, decidedAt, decisionComment } = decision.set;
    if (
      request === null ||
      status === undefined ||
      decidedBy === undefined ||
      decidedAt === undefined ||
      decisionComment === undefined
    ) {
      throw new Error("decideReject accepted a request that is not there, or left out a column.");
    }

    // 5. Only the columns in `set`, and only if the status is still the one the rules looked at.
    // The number of rows changed is not checked (amendment C1, "An update that changes no row").
    await tx`
      update leave_requests
      set
        status = ${status},
        decided_by = ${decidedBy},
        decided_at = ${decidedAt},
        decision_comment = ${decisionComment}
      where id = ${request.id} and status = ${request.status}
    `;

    // 6. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, requestId: request.id }, log: decision.log };
  });
}

/**
 * The signed-in person cancels their own request (contracts/changes.md §2; FR-026 to FR-028). The
 * request is the grant's target: there is no id parameter. `today` is the company's date, from the
 * caller (todayInZone with COMPANY_TIME_ZONE). One `update leave_requests` of `status` only, on
 * the condition that the status is still the one read, and one `leave.cancel` log row, together
 * or not at all. A refusal writes nothing.
 */
export async function cancelLeave(grant: Grant, today: string): Promise<LeaveChangeResult> {
  // 1. The request, from the grant. This throws for a wrong grant, before any query.
  const requestId = grantedLeaveRequestId(grant, "leave.cancel");

  return saveChange<LeaveChangeResult>(grant, async (tx) => {
    // 2. Lock, then 3. load the request.
    await lockLeave(tx);
    const request = await loadRequest(tx, requestId);

    // 4. The rules decide: a refusal, or the new status and its log entry.
    const decision = decideCancel(request, today);
    if (!decision.ok) return { outcome: "refused", result: decision };
    // decideCancel refuses a missing request and always sets the status, so this never throws; it
    // tells the type checker.
    const newStatus = decision.set.status;
    if (request === null || newStatus === undefined) {
      throw new Error("decideCancel accepted a request that is not there, or set no status.");
    }

    // 5. The status only, and only if it is still the one the rules looked at.
    await tx`
      update leave_requests
      set status = ${newStatus}
      where id = ${request.id} and status = ${request.status}
    `;

    // 6. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, requestId: request.id }, log: decision.log };
  });
}
