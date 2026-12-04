// One pure decision per people change: it puts the smaller rules together and returns either a
// refusal or exactly what to write and log (002 contracts/changes.md §2 and §3
// "people-decisions.ts"; data-model.md "employees: what each change sets", "onboarding_tasks" and
// "activity_log"; research.md 5; FR-012 to FR-014; ER-1, ER-4, OB-1, DA-2).
// Pure: no database, clock or network. It never reads the clock or makes ids: the caller passes
// them in. The change functions in lib/data/people-changes.ts load the snapshot, call these and
// write the answer.

import type { LogEntry } from "@/lib/domain/change-log";
import {
  checkEmployeeInput,
  readManagerId,
  type FieldErrors,
  type MessageKey,
  type RawInput,
} from "@/lib/domain/employee-input";
import { buildChecklist, type ChecklistTask, type TemplateTask } from "@/lib/domain/onboarding-copy";
import { checkManager, type Person } from "@/lib/domain/reporting";
import type { EmployeeStatus, Role } from "@/lib/types";

/** What the change function loads, under the people lock, for the rules to look at. */
export type Snapshot = {
  /** Every employee, Exited people included. */
  people: (Person & { workEmail: string })[];
  departmentIds: string[];
  /** The onboarding template rows. Used by decideAdd only. */
  template: TemplateTask[];
};

/** A refused change. `names` carries what a message needs (contracts/changes.md §3). */
export type Refusal = {
  ok: false;
  fieldErrors: FieldErrors;
  formError?: MessageKey;
  names?: { first?: string; last?: string; count?: number };
};

/**
 * An `employees` row as the rules see it. Keys are the column names, as data-model.md says they
 * appear in the queries and in the log's `before` and `after`. `updated_at` is set by the change
 * function, not here.
 */
export type EmployeeRow = {
  id: string;
  full_name: string;
  work_email: string;
  job_title: string;
  department_id: string;
  manager_id: string | null;
  role: Role;
  status: EmployeeStatus;
  join_date: string;
  exit_date: string | null;
  phone: string | null;
  emergency_contact: string | null;
  demo_login_order: number | null;
  demo_login_note: string | null;
};

/**
 * The columns an add sets (data-model.md "employees: what each change sets"). `exit_date`,
 * `phone`, `emergency_contact` and the two `demo_login` columns stay empty, so they are not here.
 */
export type NewEmployeeRow = Pick<
  EmployeeRow,
  | "id"
  | "full_name"
  | "work_email"
  | "job_title"
  | "department_id"
  | "manager_id"
  | "role"
  | "join_date"
> & { status: "onboarding" };

export type AddDecision =
  | Refusal
  | { ok: true; employee: NewEmployeeRow; tasks: ChecklistTask[]; log: LogEntry };

function trimmed(raw: RawInput, field: "workEmail" | "departmentId" | "managerId"): string {
  return (raw[field] ?? "").trim();
}

/** Whether anyone already has this work email, ignoring letter case. Exited people count. */
function isEmailTaken(workEmail: string, people: Snapshot["people"]): boolean {
  const wanted = workEmail.toLowerCase();
  return people.some((p) => p.workEmail.toLowerCase() === wanted);
}

/**
 * The checks that need the snapshot: email taken, department exists, manager allowed. Each runs
 * only when its field passed checkEmployeeInput, so a refusal holds every error found, one per
 * field. The values are read from `raw` the way checkEmployeeInput reads them (trimmed; `none`
 * is "No manager"), because a failed input check returns no value.
 */
function checkAgainstSnapshot(raw: RawInput, snapshot: Snapshot, fieldErrors: FieldErrors): void {
  if (!fieldErrors.workEmail && isEmailTaken(trimmed(raw, "workEmail"), snapshot.people)) {
    fieldErrors.workEmail = "email_taken";
  }

  if (!fieldErrors.departmentId && !snapshot.departmentIds.includes(trimmed(raw, "departmentId"))) {
    fieldErrors.departmentId = "department_required";
  }

  if (!fieldErrors.managerId) {
    const managerId = readManagerId(trimmed(raw, "managerId"));
    // An add: the new person has no reports yet, so employeeId is null and no loop is possible.
    const manager = checkManager(null, managerId, snapshot.people);
    if (!manager.ok) fieldErrors.managerId = manager.reason;
  }
}

/**
 * Add an employee (contracts/changes.md §2 "addEmployee"). Refuses with every field error found:
 * a field fails its rule, the email is taken (any letter case, Exited people included), the
 * department does not exist, or checkManager refuses the manager. Otherwise returns the new row
 * with status `onboarding`, one checklist task per template row, and the `employee.create` log
 * entry. `newId` is made by the caller.
 */
export function decideAdd(raw: RawInput, snapshot: Snapshot, newId: string): AddDecision {
  const input = checkEmployeeInput(raw);
  const fieldErrors: FieldErrors = input.ok ? {} : { ...input.fieldErrors };
  checkAgainstSnapshot(raw, snapshot, fieldErrors);

  if (!input.ok || Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const value = input.value;
  const employee: NewEmployeeRow = {
    id: newId,
    full_name: value.fullName,
    work_email: value.workEmail,
    job_title: value.jobTitle,
    department_id: value.departmentId,
    manager_id: value.managerId,
    role: value.role,
    join_date: value.joinDate,
    status: "onboarding",
  };
  const tasks = buildChecklist(snapshot.template, value.joinDate);

  return {
    ok: true,
    employee,
    tasks,
    log: {
      action: "employee.create",
      entityType: "employee",
      entityId: newId,
      before: null,
      after: { ...employee, checklist_tasks: tasks.length },
    },
  };
}
