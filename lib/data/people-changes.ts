import "server-only";
import { assertGrant, grantedEmployeeId, type Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import type { RawInput } from "@/lib/domain/employee-input";
import { decideContactTask } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";
import {
  decideAdd,
  decideEdit,
  decideExit,
  decideMoveBack,
  decideMoveReports,
  decideOwnContact,
  type ContactColumns,
  type EmployeeRow,
  type Promotion,
  type Refusal,
  type Snapshot,
} from "@/lib/domain/people-decisions";
import { countDirectReports, type Person } from "@/lib/domain/reporting";
import type { LogEntry } from "@/lib/domain/change-log";
import { saveChange, type WriteTx } from "./write";

// The people changes (002 contracts/changes.md section 2; research.md section 4; data-model.md
// "onboarding_tasks" and "activity_log"; FR-012 to FR-014). Each one runs inside one saveChange
// call: it takes the people lock, loads what the rules need through `tx`, hands it to a pure
// decide function in lib/domain/people-decisions.ts, and writes what that returns. Every query
// uses `tx`, never the shared client.

/**
 * What every people change returns (contracts/changes.md section 2). `addedAs: "working"` only
 * when Add employee added someone already working here, with no checklist (006 Story 10 check 8).
 */
export type ChangeResult =
  | {
      ok: true;
      employeeId: string;
      changed: boolean;
      addedAs?: "working";
      /**
       * Set only when a contact save also did the person's own contact-details task (006 Story 10
       * check 15): "done", or "all_done" when it was their last open task and they are now Active.
       */
      contactTask?: "done" | "all_done";
      /** Move all only: who moved, for the notice's Undo (006 Story 12 check 23). */
      moved?: string[];
    }
  | Refusal;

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
      exit_reason,
      exit_note,
      phone,
      emergency_contact,
      demo_login_order,
      demo_login_note
    from employees
    where id = ${id}
  `;
  return rows[0] ?? null;
}

/**
 * Everyone whose manager is this person, Exited people included. The query does not filter by
 * status: countDirectReports decides who counts (contracts/changes.md section 2 "exitEmployee",
 * amendment B3).
 */
async function loadPeopleReportingTo(tx: WriteTx, id: string): Promise<Person[]> {
  const rows = await tx<Person[]>`
    select
      id,
      manager_id as "managerId",
      role,
      status,
      full_name as "fullName"
    from employees
    where manager_id = ${id}
  `;
  return [...rows];
}

/**
 * Makes an Employee chosen as someone's manager a Manager (006 Story 10 check 9; ER-1 red line of
 * 5 Dec 2026). Runs after the change it goes with, in the same transaction, under the people lock.
 * The role check in the statement keeps it from touching anyone the rules did not name.
 */
async function promote(tx: WriteTx, promotion: Promotion): Promise<void> {
  await tx`
    update employees
    set role = 'manager', updated_at = now()
    where id = ${promotion.id} and role = 'employee'
  `;
}

/** The log entries of a change, then its promotion's, if there is one. */
function logsOf(log: LogEntry, promotion: Promotion | undefined): LogEntry | [LogEntry, LogEntry] {
  return promotion ? [log, promotion.log] : log;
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
    // The company's date, for the 30-day question (006 Story 10 check 8). Read here so the action
    // passes the form's fields and nothing else.
    const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
    const decision = decideAdd(input, snapshot, crypto.randomUUID(), today);
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. The employee, as Onboarding, or Active when already working here.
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

    // 5. An Employee chosen as manager becomes a Manager.
    if (decision.promotion) await promote(tx, decision.promotion);

    // 6. Saved: saveChange writes the log rows with the same handle.
    return {
      outcome: "saved",
      result: {
        ok: true,
        employeeId: employee.id,
        changed: true,
        ...(employee.status === "active" && { addedAs: "working" as const }),
      },
      log: logsOf(log, decision.promotion),
    };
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

    // 4. An Employee chosen as the new manager becomes a Manager.
    if (decision.promotion) await promote(tx, decision.promotion);

    // 5. Saved: saveChange writes the log rows with the same handle.
    return { outcome: "saved", result: { ok: true, employeeId: id, changed: true }, log: logsOf(log, decision.promotion) };
  });
}

/**
 * HR exits one employee (contracts/changes.md section 2 "exitEmployee"; research.md section 8;
 * FR-019 to FR-022; 006 Story 11 check 36). The person is the grant's target: there is no id
 * parameter. `today` is the company's date, from the caller (todayInZone with COMPANY_TIME_ZONE).
 * `input` is the exit form as plain text; only `exitReason`, `exitNote` and `lastDay` are read. One
 * `update employees` sets the status, the exit date (the last working day), why, the note and the
 * cleared sign-in list fields, with one `employee.exit` log row that carries why but never the
 * note, together or not at all. No other table is touched: leave, allocations and checklist tasks
 * stay (FR-022). A refusal writes nothing.
 */
export async function exitEmployee(grant: Grant, today: string, input: RawInput): Promise<ChangeResult> {
  const id = grantedEmployeeId(grant, "employee.exit");

  return saveChange<ChangeResult>(grant, async (tx) => {
    // 1. Lock, then load the person and, if there is one, everyone who reports to them.
    await lockPeople(tx);
    const current = await loadEmployeeRow(tx, id);
    const reportCount =
      current === null ? 0 : countDirectReports(current.id, await loadPeopleReportingTo(tx, current.id));

    // 2. The rules decide: a refusal, or exactly which columns to set.
    const decision = decideExit(current, reportCount, today, {
      exitReason: input.exitReason,
      exitNote: input.exitNote,
      lastDay: input.lastDay,
    });
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. The six exit columns, named by the keys of `set`, and updated_at.
    const { set, log } = decision;
    await tx`
      update employees
      set ${tx(set, Object.keys(set))}, updated_at = now()
      where id = ${id}
    `;

    // 4. Saved: saveChange writes the log row with the same handle.
    return { outcome: "saved", result: { ok: true, employeeId: id, changed: true }, log };
  });
}

/**
 * HR moves all of one person's direct reports to one new manager, so the person can then be exited
 * (006 Story 10 check 7; ER-4 red line of 5 Dec 2026). The person is the grant's target: there is
 * no id parameter. Only `managerId` is read from `input`. Under the people lock, one update sets the
 * new manager on every report who has not exited, an Employee chosen becomes a Manager, and every
 * one of them gets its own log row: together or not at all. A refusal writes nothing.
 */
export async function moveReports(grant: Grant, input: RawInput): Promise<ChangeResult> {
  const id = grantedEmployeeId(grant, "employee.move_reports");

  return saveChange<ChangeResult>(grant, async (tx) => {
    // 1. Lock, then load the person and everyone.
    await lockPeople(tx);
    const current = await loadEmployeeRow(tx, id);
    const { people } = await loadSnapshot(tx, false);

    // 2. The rules decide: a refusal, or who moves.
    const decision = decideMoveReports(current, { managerId: input.managerId }, people);
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. Every report at once. The manager check in the statement keeps it to the people the rules
    // named, who still report to this person under the lock.
    const { managerId, moves, promotion } = decision;
    await tx`
      update employees
      set manager_id = ${managerId}, updated_at = now()
      where id in ${tx(moves.map((move) => move.id))} and manager_id = ${id}
    `;

    // 4. An Employee chosen as the new manager becomes a Manager.
    if (promotion) await promote(tx, promotion);

    // 5. Saved: one log row per person moved, then the promotion's.
    const [first, ...rest] = [...moves.map((move) => move.log), ...(promotion ? [promotion.log] : [])];
    return { outcome: "saved", result: { ok: true, employeeId: id, changed: true, moved: moves.map((move) => move.id) }, log: [first, ...rest] };
  });
}

/**
 * The Undo after Move all, for one person (006 Story 12 check 23): HR puts them back under the
 * manager they had. The person is the grant's target (employee.edit, as a single manager edit):
 * there is no id parameter. Only `managerId` (back to) and `fromManagerId` (moved to) are read from
 * `input`. One `update employees` sets manager_id, only while they still report to `fromManagerId`,
 * with one `employee.edit` log row (and an Employee gone back to becomes a Manager, with theirs),
 * together or not at all. A refusal writes nothing.
 */
export async function moveBack(grant: Grant, input: RawInput): Promise<ChangeResult> {
  const id = grantedEmployeeId(grant, "employee.edit");

  return saveChange<ChangeResult>(grant, async (tx) => {
    // 1. Lock, then load the person and everyone.
    await lockPeople(tx);
    const current = await loadEmployeeRow(tx, id);
    const { people } = await loadSnapshot(tx, false);

    // 2. The rules decide, as for a single manager edit.
    const decision = decideMoveBack(current, { managerId: input.managerId, fromManagerId: input.fromManagerId }, people);
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. Only the manager, and only while they still report to the one they were moved to.
    const fromManagerId = (input.fromManagerId ?? "").trim();
    await tx`
      update employees
      set manager_id = ${decision.set.manager_id}, updated_at = now()
      where id = ${id} and manager_id = ${fromManagerId}
    `;

    // 4. An Employee gone back to becomes a Manager.
    if (decision.promotion) await promote(tx, decision.promotion);

    // 5. Saved: saveChange writes the log rows with the same handle.
    return { outcome: "saved", result: { ok: true, employeeId: id, changed: true }, log: logsOf(decision.log, decision.promotion) };
  });
}

/**
 * The only columns an own-contact change may write, besides updated_at (data-model.md "employees:
 * what each change sets"). The update names its columns from this list, not from whatever keys
 * reach it.
 */
const CONTACT_COLUMNS = ["phone", "emergency_contact"] as const satisfies readonly (keyof ContactColumns)[];

type ChecklistKeyRow = { id: string; owner: OnboardingOwner; sortOrder: number; doneBy: string | null };

/**
 * Every task of the person's checklist, with the owner and place that give its template key, for
 * the contact save (006 Story 10 check 15). Runs after the people lock, so it can't change before
 * the save ends.
 */
async function loadChecklistKeys(tx: WriteTx, id: string): Promise<ChecklistKeyRow[]> {
  const rows = await tx<ChecklistKeyRow[]>`
    select
      id,
      owner,
      sort_order as "sortOrder",
      done_by as "doneBy"
    from onboarding_tasks
    where employee_id = ${id}
  `;
  return [...rows];
}

/**
 * The contact-details task marked done by its new hire: the task, only if still open, and for the
 * last open task the person, only if still Onboarding (as completeTask in onboarding-changes.ts).
 */
async function writeContactTaskDone(
  tx: WriteTx,
  id: string,
  change: { taskId: string; set: { doneBy: string; doneAt: string }; becomesActive: boolean },
): Promise<void> {
  await tx`
    update onboarding_tasks
    set
      done_by = ${change.set.doneBy},
      done_at = ${change.set.doneAt}
    where id = ${change.taskId} and done_by is null
  `;
  if (change.becomesActive) {
    await tx`
      update employees
      set
        status = 'active',
        updated_at = now()
      where id = ${id} and status = 'onboarding'
    `;
  }
}

/**
 * A person changes their own phone and emergency contact (contracts/changes.md section 2
 * "editOwnContact"; FR-027, FR-028, FR-033, FR-035, FR-036; ER-3). The person is the grant's
 * target, which can() allows only for the signed-in person themselves: there is no id parameter,
 * and ids in `input` are not read. Only `phone`, `emergency_contact` and `updated_at` are ever
 * written, with one `employee.edit_own_contact` log row, together or not at all. A refusal or a
 * save that changes nothing writes nothing. `input` is the form's fields as plain text, keyed by
 * the field names; every key but `phone` and `emergencyContact` is ignored.
 */
export async function editOwnContact(
  grant: Grant,
  input: RawInput,
  now: string = new Date().toISOString(),
): Promise<ChangeResult> {
  const id = grantedEmployeeId(grant, "employee.edit_own_contact");

  return saveChange<ChangeResult>(grant, async (tx) => {
    // 1. Lock, then load the person.
    await lockPeople(tx);
    const current = await loadEmployeeRow(tx, id);
    // The guard found this person a moment ago and nobody is ever deleted, so this is not expected.
    // It gets the same answer as the other changes give for a missing row.
    if (current === null) {
      return { outcome: "refused", result: { ok: false, fieldErrors: {}, formError: "not_found" } };
    }

    // 2. The rules decide: a refusal, nothing changed, or which of the two columns to set.
    const decision = decideOwnContact(current, input);
    if (!decision.ok) return { outcome: "refused", result: decision };

    // 3. An Onboarding person's own contact-details task is done by this save when both fields
    // hold something afterwards (006 Story 10 check 15; OB-3). The same lock covers the checklist.
    let contactTask: ReturnType<typeof decideContactTask> = null;
    if (current.status === "onboarding") {
      const contactAfter = {
        phone: decision.changed && Object.hasOwn(decision.set, "phone") ? (decision.set.phone ?? null) : current.phone,
        emergencyContact:
          decision.changed && Object.hasOwn(decision.set, "emergency_contact")
            ? (decision.set.emergency_contact ?? null)
            : current.emergency_contact,
      };
      const tasks = await loadChecklistKeys(tx, id);
      contactTask = decideContactTask(current, contactAfter, tasks, { doerId: grant.user.id, now });
    }

    if (!decision.changed && contactTask === null) {
      return { outcome: "no_change", result: { ok: true, employeeId: id, changed: false } };
    }

    // 4. Only the changed contact columns, and updated_at. decideOwnContact never sets another
    // column; the column list comes from CONTACT_COLUMNS all the same.
    const logs: LogEntry[] = [];
    if (decision.changed) {
      const { set, log } = decision;
      const columns = CONTACT_COLUMNS.filter((column) => Object.hasOwn(set, column));
      await tx`
        update employees
        set ${tx(set, columns)}, updated_at = now()
        where id = ${id}
      `;
      logs.push(log);
    }

    // 5. The task, and for the last open task the person's status, with the task's own log row.
    if (contactTask !== null) {
      await writeContactTaskDone(tx, id, contactTask);
      logs.push(contactTask.log);
    }

    // 6. Saved: saveChange writes the log rows with the same handle, in order.
    const [first, ...rest] = logs;
    return {
      outcome: "saved",
      result: {
        ok: true,
        employeeId: id,
        changed: true,
        ...(contactTask !== null && { contactTask: contactTask.becomesActive ? "all_done" : "done" }),
      },
      log: rest.length === 0 ? first : [first, ...rest],
    };
  });
}
