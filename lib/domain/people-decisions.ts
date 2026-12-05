// One pure decision per people change: it puts the smaller rules together and returns either a
// refusal or exactly what to write and log (002 contracts/changes.md §2 and §3
// "people-decisions.ts"; data-model.md "employees: what each change sets", "onboarding_tasks" and
// "activity_log", "Who counts as a direct report"; research.md 5; FR-012 to FR-018, FR-023 to
// FR-025, FR-027, FR-036; ER-1, ER-3, ER-4, OB-1, DA-2).
// Pure: no database, clock or network. It never reads the clock or makes ids: the caller passes
// them in. The change functions in lib/data/people-changes.ts load the snapshot, call these and
// write the answer.

import { diffFields, type LogEntry } from "@/lib/domain/change-log";
import {
  checkContactInput,
  checkEmployeeInput,
  readManagerId,
  type FieldErrors,
  type MessageKey,
  type RawInput,
} from "@/lib/domain/employee-input";
import { asksNewHireOrWorking } from "@/lib/domain/onboarding";
import { buildChecklist, type ChecklistTask, type TemplateTask } from "@/lib/domain/onboarding-copy";
import {
  checkExit,
  checkManager,
  checkRoleChange,
  countDirectReports,
  managerToPromote,
  type Person,
} from "@/lib/domain/reporting";
import { isCalendarDate } from "@/lib/domain/dates";
import { checkExitInput, type ExitReason } from "@/lib/domain/exit-input";
import type { EmployeeStatus, Role } from "@/lib/types";

/** What the change function loads, under the people lock, for the rules to look at. */
export type Snapshot = {
  /** Every employee, Exited people included. */
  people: (Person & { workEmail: string })[];
  departmentIds: string[];
  /** The onboarding template rows. Used by decideAdd only. */
  template: TemplateTask[];
};

/**
 * What one message needs. Every name is a full name as stored, never one typed in the same save;
 * the screen text cuts a first name where the message wants one (contracts/changes.md §3, B6).
 */
export type MessageNames = { first?: string; last?: string; count?: number };

/**
 * A refused change. `names` is keyed by message key, so two messages in one refusal each get their
 * own values (contracts/changes.md §3, B6). Keys with nothing to name have no entry.
 */
export type Refusal = {
  ok: false;
  fieldErrors: FieldErrors;
  formError?: MessageKey;
  names?: Partial<Record<MessageKey, MessageNames>>;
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
  /** Why they left (006 Story 11 check 36). Null until an exit, and for exits saved before it. */
  exit_reason: ExitReason | null;
  /** HR's note on the exit. Only HR sees it, and the activity log never holds it. */
  exit_note: string | null;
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
> & { status: "onboarding" | "active" };

/**
 * An Employee chosen as someone's manager becomes a Manager in the same save, with their own
 * `employee.edit` log entry (006 Story 10 check 9; ER-1 red line of 5 Dec 2026).
 */
export type Promotion = { id: string; set: { role: "manager" }; log: LogEntry };

export type AddDecision =
  | Refusal
  | { ok: true; employee: NewEmployeeRow; tasks: ChecklistTask[]; log: LogEntry; promotion?: Promotion };

/**
 * The columns an HR edit may set (data-model.md "employees: what each change sets"). Never
 * `status`, `exit_date` or the two `demo_login` columns; `updated_at` is set by the change function.
 */
export type EditableColumns = Pick<
  EmployeeRow,
  | "full_name"
  | "work_email"
  | "job_title"
  | "department_id"
  | "manager_id"
  | "role"
  | "join_date"
  | "phone"
  | "emergency_contact"
>;

/** What an edit sets: only the changed columns. A narrower `Partial<EmployeeRow>`. */
export type EditSet = Partial<EditableColumns>;

export type EditDecision =
  | Refusal
  | { ok: true; changed: false }
  | { ok: true; changed: true; set: EditSet; log: LogEntry; promotion?: Promotion };

/**
 * What an exit sets (data-model.md "employees: what each change sets"; research.md 8; 006 Story 11
 * check 36): always these six columns, together, because the database checks them together
 * (`employees_exit_date_matches_status`, `employees_exited_not_on_sign_in_list`). A narrower
 * `Partial<EmployeeRow>`; `updated_at` is set by the change function.
 */
export type ExitSet = {
  status: "exited";
  /** The last working day HR chose: today or earlier, not before the join date. */
  exit_date: string;
  exit_reason: ExitReason;
  exit_note: string | null;
  demo_login_order: null;
  demo_login_note: null;
};

export type ExitDecision = Refusal | { ok: true; set: ExitSet; log: LogEntry };

/**
 * The only columns a person may set on their own record (data-model.md "employees: what each change
 * sets"; ER-3). `updated_at` is set by the change function.
 */
export type ContactColumns = Pick<EmployeeRow, "phone" | "emergency_contact">;

/** What an own-contact change sets: only the changed columns of the two. A narrower `Partial<EmployeeRow>`. */
export type ContactSet = Partial<ContactColumns>;

export type ContactDecision =
  | Refusal
  | { ok: true; changed: false }
  | { ok: true; changed: true; set: ContactSet; log: LogEntry };

/** The promotion for a chosen manager, if they are an Employee; otherwise nothing. */
export function promotionFor(managerId: string | null, people: Person[]): { promotion?: Promotion } {
  const manager = managerToPromote(managerId, people);
  if (manager === null) return {};
  return {
    promotion: {
      id: manager.id,
      set: { role: "manager" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: manager.id,
        before: { role: manager.role },
        after: { role: "manager" },
      },
    },
  };
}

function isStartAs(text: string): boolean {
  return text === "new_hire" || text === "working";
}

function trimmed(raw: RawInput, field: "workEmail" | "departmentId" | "managerId" | "role"): string {
  return (raw[field] ?? "").trim();
}

/**
 * Whether anyone else already has this work email, ignoring letter case. Exited people count.
 * `ownId` is the person being edited: their own row is ignored. Null for an add.
 */
function isEmailTaken(workEmail: string, people: Snapshot["people"], ownId: string | null): boolean {
  const wanted = workEmail.toLowerCase();
  return people.some((p) => p.id !== ownId && p.workEmail.toLowerCase() === wanted);
}

/**
 * The checks that need the snapshot: email taken, department exists, manager allowed. Each runs
 * only when its field passed checkEmployeeInput, so a refusal holds every error found, one per
 * field. The values are read from `raw` the way checkEmployeeInput reads them (trimmed; `none`
 * is "No manager"), because a failed input check returns no value.
 *
 * `current` is the stored row for an edit, null for an add. For an edit the person's own email is
 * not "taken", and the manager is checked only when it changed (contracts/changes.md §2). Returns
 * the names a `manager_loop` message needs, if there is one.
 */
function checkAgainstSnapshot(
  raw: RawInput,
  snapshot: Snapshot,
  fieldErrors: FieldErrors,
  current: EmployeeRow | null,
): Refusal["names"] {
  let names: Refusal["names"];
  const ownId = current?.id ?? null;

  if (!fieldErrors.workEmail && isEmailTaken(trimmed(raw, "workEmail"), snapshot.people, ownId)) {
    fieldErrors.workEmail = "email_taken";
  }

  if (!fieldErrors.departmentId && !snapshot.departmentIds.includes(trimmed(raw, "departmentId"))) {
    fieldErrors.departmentId = "department_required";
  }

  if (!fieldErrors.managerId) {
    const managerId = readManagerId(trimmed(raw, "managerId"));
    if (current === null || managerId !== current.manager_id) {
      // An add: the new person has no reports yet, so ownId is null and no loop is possible.
      const manager = checkManager(ownId, managerId, snapshot.people);
      if (!manager.ok) {
        fieldErrors.managerId = manager.reason;
        if (manager.reason === "manager_loop" && manager.chain && manager.chain.length > 0) {
          // The chain holds the stored full names, from the chosen manager up to this person.
          names = {
            manager_loop: { first: manager.chain[0], last: manager.chain[manager.chain.length - 1] },
          };
        }
      }
    }
  }

  return names;
}

/**
 * Add an employee (contracts/changes.md §2 "addEmployee"). Refuses with every field error found:
 * a field fails its rule, the email is taken (any letter case, Exited people included), the
 * department does not exist, or checkManager refuses the manager. Otherwise returns the new row
 * with status `onboarding`, one checklist task per template row, and the `employee.create` log
 * entry. `newId` is made by the caller.
 *
 * A join date more than 30 days before `today` (the company's date, passed in) needs `startAs`
 * (006 Story 10 check 8; OB-1 red line of 5 Dec 2026): `new_hire` adds them as above; `working`
 * adds them as Active with no checklist; anything else → `start_as_required`. A more recent join
 * date ignores `startAs`: the person is a new hire.
 */
export function decideAdd(raw: RawInput, snapshot: Snapshot, newId: string, today: string): AddDecision {
  const input = checkEmployeeInput(raw);
  const fieldErrors: FieldErrors = input.ok ? {} : { ...input.fieldErrors };
  checkAgainstSnapshot(raw, snapshot, fieldErrors, null);

  // Asked only about a real join date; a missing or bad one already has its own error.
  const joinDate = (raw.joinDate ?? "").trim();
  const asks = !fieldErrors.joinDate && isCalendarDate(joinDate) && asksNewHireOrWorking(joinDate, today);
  const startAs = (raw.startAs ?? "").trim();
  if (asks && !isStartAs(startAs)) fieldErrors.startAs = "start_as_required";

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
    status: asks && startAs === "working" ? "active" : "onboarding",
  };
  // Someone already working here gets no checklist.
  const tasks = employee.status === "active" ? [] : buildChecklist(snapshot.template, value.joinDate);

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
    ...promotionFor(value.managerId, snapshot.people),
  };
}

/**
 * Edit an employee as HR (contracts/changes.md §2 "editEmployee"; FR-016 to FR-018, FR-023 to
 * FR-025, FR-036). `current` is the stored row, loaded under the people lock; null when there is
 * no such person.
 *
 * Refuses: no row → `not_found`; an Exited person → `exited_read_only` (their record is
 * read-only). Otherwise refuses with every field error found: a field fails its rule; the email is
 * taken by another person; the department does not exist; checkManager refuses the manager (only
 * when it changed, so HR can still edit someone whose manager no longer qualifies);
 * checkRoleChange refuses (only when the role changed, B6: old data may hold an Employee with
 * reports, and HR can still edit that person's other fields), given the count from
 * countDirectReports (Exited reports are not counted, B3).
 *
 * `names` is keyed by message key and holds full names as stored, never a name typed in this save
 * (B6).
 *
 * Then compares the nine editable columns with the stored row. Nothing changed → `changed: false`.
 * Otherwise `set` and the `employee.edit` log hold only the changed columns. `status`, `exit_date`
 * and the `demo_login` columns are never in `set`, whatever `raw` holds.
 */
export function decideEdit(current: EmployeeRow | null, raw: RawInput, snapshot: Snapshot): EditDecision {
  if (current === null) {
    return { ok: false, fieldErrors: {}, formError: "not_found" };
  }
  if (current.status === "exited") {
    return {
      ok: false,
      fieldErrors: {},
      formError: "exited_read_only",
      names: { exited_read_only: { first: current.full_name } },
    };
  }

  const input = checkEmployeeInput(raw);
  const fieldErrors: FieldErrors = input.ok ? {} : { ...input.fieldErrors };
  let names = checkAgainstSnapshot(raw, snapshot, fieldErrors, current);

  // Trusted as a Role only below, behind `!fieldErrors.role`: no role error means
  // checkEmployeeInput found one of the three roles in this text.
  const role = trimmed(raw, "role") as Role;
  if (!fieldErrors.role && role !== current.role) {
    const roleChange = checkRoleChange(role, countDirectReports(current.id, snapshot.people));
    if (!roleChange.ok) {
      fieldErrors.role = roleChange.reason;
      names = { ...names, role_has_reports: { first: current.full_name, count: roleChange.count } };
    }
  }

  if (!input.ok || Object.keys(fieldErrors).length > 0) {
    return names ? { ok: false, fieldErrors, names } : { ok: false, fieldErrors };
  }

  const value = input.value;
  const wanted: EditableColumns = {
    full_name: value.fullName,
    work_email: value.workEmail,
    job_title: value.jobTitle,
    department_id: value.departmentId,
    manager_id: value.managerId,
    role: value.role,
    join_date: value.joinDate,
    phone: value.phone,
    emergency_contact: value.emergencyContact,
  };
  const diff = diffFields(current, wanted);
  if (diff === null) {
    return { ok: true, changed: false };
  }

  return {
    ok: true,
    changed: true,
    set: diff.after as EditSet,
    log: {
      action: "employee.edit",
      entityType: "employee",
      entityId: current.id,
      before: diff.before,
      after: diff.after,
    },
    // Only a manager who changed: an unchanged one was not checked either (B6).
    ...(value.managerId !== current.manager_id && promotionFor(value.managerId, snapshot.people)),
  };
}

/**
 * Exit one person (contracts/changes.md §2 "exitEmployee" and §3; research.md 8; FR-019 to
 * FR-022; ER-1, ER-4, DA-2; 006 Story 11 check 36). `current` is the stored row, loaded under the
 * people lock; null when there is no such person. `directReportCount` is what countDirectReports
 * gave (Exited reports are not counted, B3). `today` is the company's date, passed in: this never
 * reads the clock. `raw` is the exit form; only `exitReason`, `exitNote` and `lastDay` are read.
 *
 * Refuses: no row → `not_found`; then checkExit, in its order: already Exited → `already_exited`;
 * anyone reporting to them → `exit_has_reports` with the count. `names` holds the full name as
 * stored (B6). Then checkExitInput, against `today` and the stored join date, with every field
 * error it found.
 *
 * Otherwise `set` is the six columns an exit sets: `status`, `exit_date` = the last working day,
 * `exit_reason`, `exit_note`, and the two `demo_login` columns cleared. The `employee.exit` log
 * holds only the ones that changed, so the `demo_login` fields appear only when they were set. The
 * note is never in the log: only HR may read it, and the log is shown more widely.
 */
export function decideExit(
  current: EmployeeRow | null,
  directReportCount: number,
  today: string,
  raw: RawInput,
): ExitDecision {
  if (current === null) {
    return { ok: false, fieldErrors: {}, formError: "not_found" };
  }

  const exit = checkExit(current.status, directReportCount);
  if (!exit.ok) {
    if (exit.reason === "already_exited") {
      return {
        ok: false,
        fieldErrors: {},
        formError: "already_exited",
        names: { already_exited: { first: current.full_name } },
      };
    }
    return {
      ok: false,
      fieldErrors: {},
      formError: "exit_has_reports",
      names: { exit_has_reports: { first: current.full_name, count: exit.count } },
    };
  }

  const input = checkExitInput(raw, { today, joinDate: current.join_date });
  if (!input.ok) return { ok: false, fieldErrors: { ...input.fieldErrors } };

  const { reason, note, lastDay } = input.value;
  const set: ExitSet = {
    status: "exited",
    exit_date: lastDay,
    exit_reason: reason,
    exit_note: note,
    demo_login_order: null,
    demo_login_note: null,
  };
  // The note is left out of what is compared, so it never reaches the log.
  const logged: Omit<ExitSet, "exit_note"> = {
    status: set.status,
    exit_date: set.exit_date,
    exit_reason: set.exit_reason,
    demo_login_order: set.demo_login_order,
    demo_login_note: set.demo_login_note,
  };
  // Never null: the status was not Exited (checkExit), and `set` makes it Exited.
  const diff = diffFields(current, logged) ?? { before: {}, after: {} };

  return {
    ok: true,
    set,
    log: {
      action: "employee.exit",
      entityType: "employee",
      entityId: current.id,
      before: diff.before,
      after: diff.after,
    },
  };
}

/**
 * A person changes their own phone and emergency contact (contracts/changes.md §2
 * "editOwnContact" and §3; FR-027, FR-028, FR-036; ER-3). `current` is their stored row, loaded
 * under the people lock.
 *
 * Refuses first an Exited person → `exited_read_only` with their full name, whatever `raw` holds:
 * HR may have exited them after the guard looked, and an Exited record is read-only (FR-018,
 * amendment B7). Then reads only `phone` and `emergencyContact` from `raw` (checkContactInput); every other key, a job
 * title, role, manager, status or id among them, is ignored. Refuses with every field error found:
 * `phone_too_long`, `emergency_contact_too_long`. Then compares the two columns with the stored
 * row. Nothing changed → `changed: false`. Otherwise `set` and the `employee.edit_own_contact` log
 * hold only the changed columns, so `set` can never hold any other column.
 */
export function decideOwnContact(current: EmployeeRow, raw: RawInput): ContactDecision {
  if (current.status === "exited") {
    return {
      ok: false,
      fieldErrors: {},
      formError: "exited_read_only",
      names: { exited_read_only: { first: current.full_name } },
    };
  }

  const input = checkContactInput(raw);
  if (!input.ok) {
    return { ok: false, fieldErrors: { ...input.fieldErrors } };
  }

  const wanted: ContactColumns = {
    phone: input.value.phone,
    emergency_contact: input.value.emergencyContact,
  };
  const diff = diffFields(current, wanted);
  if (diff === null) {
    return { ok: true, changed: false };
  }

  return {
    ok: true,
    changed: true,
    set: diff.after as ContactSet,
    log: {
      action: "employee.edit_own_contact",
      entityType: "employee",
      entityId: current.id,
      before: diff.before,
      after: diff.after,
    },
  };
}

/** One person moved to the new manager, and the log entry for them. */
export type ReportMove = { id: string; log: LogEntry };

export type MoveDecision =
  | Refusal
  | { ok: true; managerId: string; moves: ReportMove[]; promotion?: Promotion };

/**
 * HR moves all of a person's direct reports to one new manager, so the person can then be exited
 * (006 Story 10 check 7; ER-4 red line of 5 Dec 2026). `current` is the person's stored row, loaded
 * under the people lock; null when there is no such person. `people` is every employee. Only
 * `managerId` is read from `raw`.
 *
 * Refuses, in order: no row → `not_found`; an Exited person → `already_exited`; nobody reports to
 * them now (countDirectReports: Exited reports do not count) → `move_no_reports`; then, on the
 * manager field: nothing, No manager or an unknown id → `move_manager_required`; the person
 * themselves → `move_same_manager`; and for each report, checkManager: one of the reports →
 * `move_to_report`; someone below one of them → `manager_loop`; an Exited person →
 * `manager_not_allowed`. Checking each report against today's data is enough: a loop after the
 * move must pass through one of them, and walking up from the new manager finds it.
 *
 * Otherwise each report who has not exited gets the new manager, with one `employee.edit` log entry
 * each, and an Employee chosen becomes a Manager with their own entry (ER-1 red line).
 */
export function decideMoveReports(current: EmployeeRow | null, raw: RawInput, people: Person[]): MoveDecision {
  if (current === null) return { ok: false, fieldErrors: {}, formError: "not_found" };
  if (current.status === "exited") {
    return {
      ok: false,
      fieldErrors: {},
      formError: "already_exited",
      names: { already_exited: { first: current.full_name } },
    };
  }

  const reports = people.filter((p) => p.managerId === current.id && p.status !== "exited");
  if (reports.length === 0) {
    return {
      ok: false,
      fieldErrors: {},
      formError: "move_no_reports",
      names: { move_no_reports: { first: current.full_name } },
    };
  }

  const managerId = readManagerId(trimmed(raw, "managerId"));
  const manager = people.find((p) => p.id === managerId);
  if (managerId === null || managerId === "" || !manager) {
    return { ok: false, fieldErrors: { managerId: "move_manager_required" } };
  }
  if (manager.id === current.id) {
    return {
      ok: false,
      fieldErrors: { managerId: "move_same_manager" },
      names: { move_same_manager: { first: current.full_name } },
    };
  }

  for (const report of reports) {
    const check = checkManager(report.id, manager.id, people);
    if (check.ok) continue;
    if (check.reason === "manager_self") {
      return {
        ok: false,
        fieldErrors: { managerId: "move_to_report" },
        names: { move_to_report: { first: manager.fullName, last: current.full_name } },
      };
    }
    if (check.reason === "manager_loop" && check.chain && check.chain.length > 0) {
      return {
        ok: false,
        fieldErrors: { managerId: "manager_loop" },
        names: { manager_loop: { first: check.chain[0], last: check.chain[check.chain.length - 1] } },
      };
    }
    return { ok: false, fieldErrors: { managerId: check.reason } };
  }

  return {
    ok: true,
    managerId: manager.id,
    moves: reports.map((report) => ({
      id: report.id,
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: report.id,
        before: { manager_id: current.id },
        after: { manager_id: manager.id },
      },
    })),
    ...promotionFor(manager.id, people),
  };
}

export type MoveBackDecision = Refusal | { ok: true; set: { manager_id: string }; log: LogEntry; promotion?: Promotion };

/**
 * The Undo after Move all, for one person (006 Story 12 check 23): put them back under the manager
 * they had, under the same manager rule as a single edit (checkManager, and an Employee chosen
 * becomes a Manager). `current` is the person's stored row, loaded under the people lock; null when
 * there is no such person. Only `managerId` (the manager they go back to) and `fromManagerId` (the
 * one they were moved to) are read from `raw`.
 *
 * Refuses, in order: no row, or a manager value that is empty or No manager → `not_found`; an
 * Exited person → `exited_read_only`; someone whose manager is no longer `fromManagerId` (moved
 * again since) → `move_back_changed`; then checkManager's refusal on the manager field (the manager
 * has exited → `manager_not_allowed`, a loop → `manager_loop`, the person → `manager_self`).
 * Otherwise sets `manager_id` only, with one `employee.edit` log entry.
 */
export function decideMoveBack(current: EmployeeRow | null, raw: RawInput, people: Person[]): MoveBackDecision {
  const managerId = readManagerId(trimmed(raw, "managerId"));
  const fromManagerId = (raw.fromManagerId ?? "").trim();
  if (current === null || managerId === null || managerId === "" || fromManagerId === "") {
    return { ok: false, fieldErrors: {}, formError: "not_found" };
  }
  if (current.status === "exited") {
    return {
      ok: false,
      fieldErrors: {},
      formError: "exited_read_only",
      names: { exited_read_only: { first: current.full_name } },
    };
  }
  if (current.manager_id !== fromManagerId) {
    return {
      ok: false,
      fieldErrors: {},
      formError: "move_back_changed",
      names: { move_back_changed: { first: current.full_name } },
    };
  }

  const check = checkManager(current.id, managerId, people);
  if (!check.ok) {
    if (check.reason === "manager_loop" && check.chain && check.chain.length > 0) {
      return {
        ok: false,
        fieldErrors: { managerId: "manager_loop" },
        names: { manager_loop: { first: check.chain[0], last: check.chain[check.chain.length - 1] } },
      };
    }
    return { ok: false, fieldErrors: { managerId: check.reason } };
  }

  return {
    ok: true,
    set: { manager_id: managerId },
    log: {
      action: "employee.edit",
      entityType: "employee",
      entityId: current.id,
      before: { manager_id: fromManagerId },
      after: { manager_id: managerId },
    },
    ...promotionFor(managerId, people),
  };
}
