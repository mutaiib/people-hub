import "server-only";
import { grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import type { Allocation, LeaveType } from "@/lib/domain/leave-balance";
import { yearOf } from "@/lib/domain/leave-days";
import { decideApply, type LeaveRefusal, type LeaveSnapshot, type RequestRow } from "@/lib/domain/leave-decisions";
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
