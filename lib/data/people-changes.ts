import "server-only";
import { assertGrant, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import type { RawInput } from "@/lib/domain/employee-input";
import {
  decideAdd,
  decideEdit,
  type EmployeeRow,
  type Refusal,
  type Snapshot,
} from "@/lib/domain/people-decisions";
import { saveChange, type WriteTx } from "./write";

// The people changes (002 contracts/changes.md section 2; research.md section 4; data-model.md
// "onboarding_tasks" and "activity_log"; FR-012 to FR-014). Each one runs inside one saveChange
// call: it takes the people lock, loads what the rules need through `tx`, hands it to a pure
// decide function in lib/domain/people-decisions.ts, and writes what that returns. Every query
// uses `tx`, never the shared client.

/** What every people change returns (contracts/changes.md section 2). */
export type ChangeResult = { ok: true; employeeId: string; changed: boolean } | Refusal;

/** The database's unique index on lower(work_email): the backstop for a taken email. */
const EMAIL_INDEX = "employees_work_email_lower_key";
const UNIQUE_VIOLATION = "23505";

/**
 * Makes people changes happen one at a time, with one fixed key (research.md section 4).
 * Released when the transaction ends, so it is safe with the pooler in transaction mode.
 */
async function lockPeople(tx: WriteTx): Promise<void> {
  await tx`select pg_advisory_xact_lock(7002)`;
}

/**
 * What the rules look at: every employee (Exited people included), the departments and, for an
 * add, the template. An edit passes `withTemplate` false: decideEdit does not read it.
 */
async function loadSnapshot(tx: WriteTx, withTemplate = true): Promise<Snapshot> {
  const people = await tx<Snapshot["people"]>`
    select
      id,
      manager_id as "managerId",
      role,
      status,
      full_name as "fullName",
      work_email as "workEmail"
    from employees
  `;
  const departments = await tx<{ id: string }[]>`
    select id
    from departments
  `;
  if (!withTemplate) {
    return { people: [...people], departmentIds: departments.map((d) => d.id), template: [] };
  }
  const template = await tx<Snapshot["template"]>`
    select
      title,
      owner,
      sort_order as "sortOrder",
      due_offset_days as "dueOffsetDays"
    from onboarding_tasks
    where employee_id is null
    order by sort_order
  `;
  return { people: [...people], departmentIds: departments.map((d) => d.id), template: [...template] };
}

/**
 * The one employee's stored row, keyed by column name as EmployeeRow is, or null if there is no
 * such person. Dates are read as YYYY-MM-DD text, so they compare with the form's text: a Date
 * object would never equal it, and every save would look like a change.
 */
async function loadEmployeeRow(tx: WriteTx, id: string): Promise<EmployeeRow | null> {
  const rows = await tx<EmployeeRow[]>`
    select
      id,
      full_name,
      work_email,
      job_title,
      department_id,
      manager_id,
      role,
      status,
      join_date::text as join_date,
      exit_date::text as exit_date,
      phone,
      emergency_contact,
      demo_login_order,
      demo_login_note
    from employees
    where id = ${id}
  `;
  return rows[0] ?? null;
}

/** Whether a database error is the unique email index refusing a second copy of an email. */
function isEmailTaken(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, constraint_name } = error as { code?: unknown; constraint_name?: unknown };
  return code === UNIQUE_VIOLATION && constraint_name === EMAIL_INDEX;
}

/**
 * HR adds an employee (contracts/changes.md section 2 "addEmployee"). The person, their checklist
 * copied from the template, and the `employee.create` log row are saved together or not at all.
 * `input` is the form's fields as plain text, keyed by the field names.
 */
export async function addEmployee(grant: Grant, input: RawInput): Promise<ChangeResult> {
  assertGrant(grant, "employee.create");

  return saveChange<ChangeResult>(grant, async (tx) => {
    // 1. Lock, then load what the rules need.
    await lockPeople(tx);
    const snapshot = await loadSnapshot(tx);

    // 2. The rules decide: every field error, or exactly what to write.
    const decision = decideAdd(input, snapshot, crypto.randomUUID());
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. The employee, as Onboarding.
    const { employee, tasks, log } = decision;
    try {
      await tx`
        insert into employees
          (id, full_name, work_email, job_title, department_id, manager_id, role, status, join_date)
        values (
          ${employee.id},
          ${employee.full_name},
          ${employee.work_email},
          ${employee.job_title},
          ${employee.department_id},
          ${employee.manager_id},
          ${employee.role},
          ${employee.status},
          ${employee.join_date}
        )
      `;
    } catch (error) {
      // Someone took the email after the rules looked. The failed insert ends the transaction,
      // so nothing more runs in it; saveChange rolls it back.
      if (isEmailTaken(error)) {
        return { outcome: "refused", result: { ok: false, fieldErrors: { workEmail: "email_taken" } } };
      }
      throw error;
    }

    // 4. The checklist, in one statement, each row with its own new id (the column has no
    // default). With an empty template there is nothing to insert, and an insert with no rows is
    // not valid SQL.
    if (tasks.length > 0) {
      const rows = tasks.map((task) => ({
        id: crypto.randomUUID(),
        employee_id: employee.id,
        title: task.title,
        owner: task.owner,
        sort_order: task.sortOrder,
        due_date: task.dueDate,
      }));
      await tx`
        insert into onboarding_tasks ${tx(rows, "id", "employee_id", "title", "owner", "sort_order", "due_date")}
      `;
    }

    // 5. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, employeeId: employee.id, changed: true }, log };
  });
}

/**
 * HR edits one employee (contracts/changes.md section 2 "editEmployee"; FR-016 to FR-018, FR-023
 * to FR-025, FR-036). The person is the grant's target: there is no id parameter, and ids in
 * `input` are not read. Only the changed columns and `updated_at` are written, with one
 * `employee.edit` log row, together or not at all. A refusal or a save that changes nothing
 * writes nothing. `input` is the form's fields as plain text, keyed by the field names.
 */
export async function editEmployee(grant: Grant, input: RawInput): Promise<ChangeResult> {
  const id = grantedEmployeeId(grant, "employee.edit");

  return saveChange<ChangeResult>(grant, async (tx) => {
    // 1. Lock, then load the person and what the rules need.
    await lockPeople(tx);
    const current = await loadEmployeeRow(tx, id);
    const snapshot = await loadSnapshot(tx, false);

    // 2. The rules decide: a refusal, nothing changed, or exactly which columns to set.
    const decision = decideEdit(current, input, snapshot);
    if (!decision.ok) return { outcome: "refused", result: decision };
    if (!decision.changed) {
      return { outcome: "no_change", result: { ok: true, employeeId: id, changed: false } };
    }

    // 3. Only the changed columns, named by the keys of `set`, and updated_at.
    const { set, log } = decision;
    try {
      await tx`
        update employees
        set ${tx(set, Object.keys(set))}, updated_at = now()
        where id = ${id}
      `;
    } catch (error) {
      // Someone took the email after the rules looked. The failed update ends the transaction;
      // saveChange rolls it back.
      if (isEmailTaken(error)) {
        return { outcome: "refused", result: { ok: false, fieldErrors: { workEmail: "email_taken" } } };
      }
      throw error;
    }

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, employeeId: id, changed: true }, log };
  });
}
