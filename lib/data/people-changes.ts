import "server-only";
import { assertGrant, type Grant } from "@/lib/auth/guard";
import type { RawInput } from "@/lib/domain/employee-input";
import { decideAdd, type Refusal, type Snapshot } from "@/lib/domain/people-decisions";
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

/** What the rules look at: every employee (Exited people included), the departments and the template. */
async function loadSnapshot(tx: WriteTx): Promise<Snapshot> {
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
