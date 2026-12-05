import { describe, expect, it } from "vitest";
import {
  decideAdd,
  decideEdit,
  decideExit,
  decideMoveBack,
  decideMoveReports,
  decideOwnContact,
  type EmployeeRow,
  type Snapshot,
} from "@/lib/domain/people-decisions";
import type { TemplateTask } from "@/lib/domain/onboarding-copy";

// One pure decision per people change: the errors, or exactly what to write and log
// (002 contracts/changes.md §3 "people-decisions.ts"; data-model.md "employees: what each change
// sets", "onboarding_tasks" and "activity_log"; FR-012 to FR-014; ER-1, ER-4, OB-1, DA-2).

// A small company, built by hand:
//
//   Priya (HR Admin)
//   ├── Arjun (Manager)
//   │   └── Sara (Employee)
//   └── Ravi (Manager, Exited)

type SnapshotPerson = Snapshot["people"][number];

function person(
  id: string,
  fullName: string,
  workEmail: string,
  managerId: string | null,
  role: SnapshotPerson["role"],
  status: SnapshotPerson["status"] = "active",
): SnapshotPerson {
  return { id, fullName, workEmail, managerId, role, status };
}

const people: SnapshotPerson[] = [
  person("priya", "Priya Sharma", "priya.sharma@company.com", null, "hr_admin"),
  person("arjun", "Arjun Mehta", "arjun.mehta@company.com", "priya", "manager"),
  person("sara", "Sara Khan", "sara.khan@company.com", "arjun", "employee"),
  person("ravi", "Ravi Nair", "ravi.nair@company.com", "priya", "manager", "exited"),
];

const departmentIds = ["dept-eng", "dept-hr"];

// Eight template rows, given out of order on purpose. The join date below is 2026-12-28, so some
// due dates fall before it and some cross the year end.
const template: TemplateTask[] = [
  { title: "Meet your team", owner: "manager", sortOrder: 5, dueOffsetDays: 1 },
  { title: "Send the offer pack", owner: "hr", sortOrder: 1, dueOffsetDays: -3 },
  { title: "Set up a laptop", owner: "it", sortOrder: 2, dueOffsetDays: -1 },
  { title: "Create the work email", owner: "it", sortOrder: 3, dueOffsetDays: 0 },
  { title: "Sign the contract", owner: "new_hire", sortOrder: 4, dueOffsetDays: 0 },
  { title: "Read the handbook", owner: "new_hire", sortOrder: 6, dueOffsetDays: 3 },
  { title: "Agree first goals", owner: "manager", sortOrder: 7, dueOffsetDays: 7 },
  { title: "First month check-in", owner: "hr", sortOrder: 8, dueOffsetDays: 30 },
];

const snapshot: Snapshot = { people, departmentIds, template };

const goodInput = {
  fullName: "Asha Verma",
  workEmail: "asha.verma@company.com",
  jobTitle: "Software Engineer",
  departmentId: "dept-eng",
  managerId: "arjun",
  role: "employee",
  joinDate: "2026-12-28",
};

const NEW_ID = "new-employee-1";

/** The company's date, passed in. The good input's join date is after it. */
const TODAY = "2026-12-05";

describe("decideAdd", () => {
  it("accepts a good input: status onboarding, one task per template row, and the log entry", () => {
    const decision = decideAdd(goodInput, snapshot, NEW_ID, TODAY);

    const employee = {
      id: NEW_ID,
      full_name: "Asha Verma",
      work_email: "asha.verma@company.com",
      job_title: "Software Engineer",
      department_id: "dept-eng",
      manager_id: "arjun",
      role: "employee",
      join_date: "2026-12-28",
      status: "onboarding",
    };
    expect(decision).toEqual({
      ok: true,
      employee,
      tasks: [
        { title: "Send the offer pack", owner: "hr", sortOrder: 1, dueDate: "2026-12-25" },
        { title: "Set up a laptop", owner: "it", sortOrder: 2, dueDate: "2026-12-27" },
        { title: "Create the work email", owner: "it", sortOrder: 3, dueDate: "2026-12-28" },
        { title: "Sign the contract", owner: "new_hire", sortOrder: 4, dueDate: "2026-12-28" },
        { title: "Meet your team", owner: "manager", sortOrder: 5, dueDate: "2026-12-29" },
        { title: "Read the handbook", owner: "new_hire", sortOrder: 6, dueDate: "2026-12-31" },
        { title: "Agree first goals", owner: "manager", sortOrder: 7, dueDate: "2027-01-04" },
        { title: "First month check-in", owner: "hr", sortOrder: 8, dueDate: "2027-01-27" },
      ],
      log: {
        action: "employee.create",
        entityType: "employee",
        entityId: NEW_ID,
        before: null,
        after: { ...employee, checklist_tasks: 8 },
      },
    });
  });

  it("refuses an empty form with every required key at once", () => {
    expect(decideAdd({}, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: {
        fullName: "name_required",
        workEmail: "email_required",
        jobTitle: "job_title_required",
        departmentId: "department_required",
        managerId: "manager_required",
        role: "role_required",
        joinDate: "join_date_required",
      },
    });
  });

  it("refuses an email that is taken, in another letter case", () => {
    expect(decideAdd({ ...goodInput, workEmail: "Arjun.MEHTA@Company.com" }, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });
  });

  it("refuses an email that an Exited person has", () => {
    expect(decideAdd({ ...goodInput, workEmail: "ravi.nair@company.com" }, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });
  });

  it("refuses a department that does not exist", () => {
    expect(decideAdd({ ...goodInput, departmentId: "dept-nowhere" }, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { departmentId: "department_required" },
    });
  });

  it("refuses a manager who is Exited", () => {
    expect(decideAdd({ ...goodInput, managerId: "ravi" }, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_not_allowed" },
    });
  });

  // 006 Story 10 check 9 (ER-1 red line of 5 Dec 2026): an Employee chosen as manager becomes a
  // Manager in the same save, with their own log entry.
  it("accepts a manager whose role is Employee, and makes them a Manager with their own log entry", () => {
    const decision = decideAdd({ ...goodInput, managerId: "sara" }, snapshot, NEW_ID, TODAY);

    expect(decision).toMatchObject({ ok: true, employee: { manager_id: "sara" } });
    if (!decision.ok) return;
    expect(decision.promotion).toEqual({
      id: "sara",
      set: { role: "manager" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "sara",
        before: { role: "employee" },
        after: { role: "manager" },
      },
    });
  });

  it("makes nobody a Manager when the manager already is one", () => {
    const decision = decideAdd(goodInput, snapshot, NEW_ID, TODAY);
    expect(decision.ok && "promotion" in decision).toBe(false);
  });

  it('accepts "No manager"', () => {
    const decision = decideAdd({ ...goodInput, managerId: "none" }, snapshot, NEW_ID, TODAY);

    expect(decision.ok).toBe(true);
    if (!decision.ok) return;
    expect(decision.employee.manager_id).toBeNull();
    expect(decision.log.after).toMatchObject({ manager_id: null });
  });

  it("accepts an empty template: no tasks and checklist_tasks 0", () => {
    const decision = decideAdd(goodInput, { ...snapshot, template: [] }, NEW_ID, TODAY);

    expect(decision.ok).toBe(true);
    if (!decision.ok) return;
    expect(decision.tasks).toEqual([]);
    expect(decision.log.after).toMatchObject({ checklist_tasks: 0 });
  });

  it("lists every field error it finds, not only the first", () => {
    const raw = {
      ...goodInput,
      fullName: "",
      workEmail: "sara.khan@company.com",
      departmentId: "dept-nowhere",
      managerId: "ravi",
    };

    expect(decideAdd(raw, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: {
        fullName: "name_required",
        workEmail: "email_taken",
        departmentId: "department_required",
        managerId: "manager_not_allowed",
      },
    });
  });
});

// 006 Story 10 check 8 (OB-1 red line of 5 Dec 2026): a join date more than 30 days ago asks new
// hire or already working here.
describe("decideAdd: new hire or already working here", () => {
  const longAgo = { ...goodInput, joinDate: "2022-04-01" };

  it("refuses a join date more than 30 days ago with no choice: start_as_required", () => {
    expect(decideAdd(longAgo, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { startAs: "start_as_required" },
    });
  });

  it("refuses a choice that is neither: start_as_required", () => {
    expect(decideAdd({ ...longAgo, startAs: "both" }, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { startAs: "start_as_required" },
    });
  });

  it("lists the missing choice with the other field errors", () => {
    expect(decideAdd({ ...longAgo, fullName: "" }, snapshot, NEW_ID, TODAY)).toEqual({
      ok: false,
      fieldErrors: { fullName: "name_required", startAs: "start_as_required" },
    });
  });

  it("already working here: Active, no checklist, and the log says so", () => {
    const decision = decideAdd({ ...longAgo, startAs: "working" }, snapshot, NEW_ID, TODAY);

    expect(decision).toMatchObject({ ok: true, employee: { status: "active", join_date: "2022-04-01" }, tasks: [] });
    if (!decision.ok) return;
    expect(decision.log).toEqual({
      action: "employee.create",
      entityType: "employee",
      entityId: NEW_ID,
      before: null,
      after: { ...decision.employee, checklist_tasks: 0 },
    });
  });

  it("new hire: Onboarding with the checklist, as for a recent join date", () => {
    const decision = decideAdd({ ...longAgo, startAs: "new_hire" }, snapshot, NEW_ID, TODAY);

    expect(decision).toMatchObject({ ok: true, employee: { status: "onboarding" } });
    if (!decision.ok) return;
    expect(decision.tasks).toHaveLength(8);
  });

  it("a join date 30 days ago or later asks nothing: always a new hire, whatever was sent", () => {
    const decision = decideAdd({ ...goodInput, joinDate: "2026-11-05", startAs: "working" }, snapshot, NEW_ID, TODAY);

    expect(decision).toMatchObject({ ok: true, employee: { status: "onboarding" } });
    if (!decision.ok) return;
    expect(decision.tasks).toHaveLength(8);
  });
});

// A second small company for edits. The add tests above keep their own.
//
//   Priya (HR Admin, on the sign-in list)
//   ├── Arjun (Manager)
//   │   ├── Sara (Employee)
//   │   └── Kabir (Manager)
//   ├── Meera (Manager)
//   │   ├── Kiran (Employee)
//   │   ├── Lina (Employee): old data, someone still reports to her
//   │   │   └── Zoe (Employee)
//   │   └── Omar (Employee, Exited)
//   ├── Tara (Manager)
//   │   └── Uma (Employee, Exited)
//   └── Ravi (Manager, Exited)
//       └── Nina (Employee): her manager no longer qualifies

const editPeople: SnapshotPerson[] = [
  person("priya", "Priya Sharma", "priya.sharma@company.com", null, "hr_admin"),
  person("arjun", "Arjun Mehta", "arjun.mehta@company.com", "priya", "manager"),
  person("sara", "Sara Khan", "sara.khan@company.com", "arjun", "employee"),
  person("kabir", "Kabir Singh", "kabir.singh@company.com", "arjun", "manager"),
  person("meera", "Meera Iyer", "meera.iyer@company.com", "priya", "manager"),
  person("kiran", "Kiran Rao", "kiran.rao@company.com", "meera", "employee"),
  person("lina", "Lina Das", "lina.das@company.com", "meera", "employee"),
  person("zoe", "Zoe Fernandes", "zoe.fernandes@company.com", "lina", "employee"),
  person("omar", "Omar Ali", "omar.ali@company.com", "meera", "employee", "exited"),
  person("tara", "Tara Joshi", "tara.joshi@company.com", "priya", "manager"),
  person("uma", "Uma Patel", "uma.patel@company.com", "tara", "employee", "exited"),
  person("ravi", "Ravi Nair", "ravi.nair@company.com", "priya", "manager", "exited"),
  person("nina", "Nina Roy", "nina.roy@company.com", "ravi", "employee"),
];

const editSnapshot: Snapshot = { people: editPeople, departmentIds, template: [] };

/** The stored row for one person in the edit company. */
function row(id: string, overrides: Partial<EmployeeRow> = {}): EmployeeRow {
  const p = editPeople.find((candidate) => candidate.id === id);
  if (!p) throw new Error(`No person ${id} in the edit company`);
  return {
    id: p.id,
    full_name: p.fullName,
    work_email: p.workEmail,
    job_title: "Team member",
    department_id: "dept-eng",
    manager_id: p.managerId,
    role: p.role,
    status: p.status,
    join_date: "2024-01-15",
    exit_date: p.status === "exited" ? "2026-06-30" : null,
    exit_reason: p.status === "exited" ? "resigned" : null,
    exit_note: null,
    phone: null,
    emergency_contact: null,
    demo_login_order: null,
    demo_login_note: null,
    ...overrides,
  };
}

/** The edit form as it opens: every field filled in from the stored row. */
function form(current: EmployeeRow): Record<string, string> {
  return {
    fullName: current.full_name,
    workEmail: current.work_email,
    jobTitle: current.job_title,
    departmentId: current.department_id,
    managerId: current.manager_id ?? "none",
    role: current.role,
    joinDate: current.join_date,
    phone: current.phone ?? "",
    emergencyContact: current.emergency_contact ?? "",
  };
}

const priya = row("priya", {
  job_title: "HR Director",
  department_id: "dept-hr",
  phone: "+91 98000 00001",
  emergency_contact: "Raj Sharma, +91 98000 00002",
  demo_login_order: 1,
  demo_login_note: "Sees everything",
});
const sara = row("sara", { phone: "+91 98000 00003" });

describe("decideEdit", () => {
  it("refuses when there is no such person: not_found", () => {
    expect(decideEdit(null, form(sara), editSnapshot)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it("refuses an Exited person: exited_read_only with the full name", () => {
    const ravi = row("ravi");

    expect(decideEdit(ravi, { ...form(ravi), jobTitle: "Head of Sales" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "exited_read_only",
      names: { exited_read_only: { first: "Ravi Nair" } },
    });
  });

  it("reports changed: false when nothing changed", () => {
    expect(decideEdit(priya, form(priya), editSnapshot)).toEqual({ ok: true, changed: false });
    expect(
      decideEdit(priya, { ...form(priya), jobTitle: "  HR Director  " }, editSnapshot),
    ).toEqual({ ok: true, changed: false });
  });

  it("puts only the changed field in set and in the log", () => {
    expect(decideEdit(sara, { ...form(sara), jobTitle: "Senior Engineer" }, editSnapshot)).toEqual({
      ok: true,
      changed: true,
      set: { job_title: "Senior Engineer" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "sara",
        before: { job_title: "Team member" },
        after: { job_title: "Senior Engineer" },
      },
    });
  });

  it("puts every changed field in set and in the log, a cleared phone as null", () => {
    const decision = decideEdit(sara, { ...form(sara), managerId: "kabir", phone: "  " }, editSnapshot);

    expect(decision).toEqual({
      ok: true,
      changed: true,
      set: { manager_id: "kabir", phone: null },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "sara",
        before: { manager_id: "arjun", phone: "+91 98000 00003" },
        after: { manager_id: "kabir", phone: null },
      },
    });
  });

  it("accepts the person's own email, kept as it is", () => {
    const decision = decideEdit(sara, { ...form(sara), jobTitle: "Senior Engineer" }, editSnapshot);

    expect(decision).toMatchObject({ ok: true, changed: true, set: { job_title: "Senior Engineer" } });
  });

  it("accepts the person's own email in another letter case, and saves it as typed", () => {
    const decision = decideEdit(sara, { ...form(sara), workEmail: "Sara.Khan@Company.com" }, editSnapshot);

    expect(decision).toMatchObject({ ok: true, changed: true, set: { work_email: "Sara.Khan@Company.com" } });
  });

  it("refuses the email of another person, in any letter case: email_taken", () => {
    expect(decideEdit(sara, { ...form(sara), workEmail: "ARJUN.mehta@company.com" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });
  });

  it("refuses the email of an Exited person: email_taken", () => {
    expect(decideEdit(sara, { ...form(sara), workEmail: "omar.ali@company.com" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });
  });

  it("refuses the person as their own manager: manager_self", () => {
    const arjun = row("arjun");

    expect(decideEdit(arjun, { ...form(arjun), managerId: "arjun" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_self" },
    });
  });

  it("refuses a reporting loop: manager_loop with the chosen manager's and the person's full names", () => {
    // Kabir reports to Arjun, who reports to Priya.
    expect(decideEdit(priya, { ...form(priya), managerId: "kabir" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_loop" },
      names: { manager_loop: { first: "Kabir Singh", last: "Priya Sharma" } },
    });
  });

  it("accepts a job title change when the manager is unchanged but no longer allowed", () => {
    const nina = row("nina");

    expect(decideEdit(nina, { ...form(nina), jobTitle: "Sales Associate" }, editSnapshot)).toMatchObject({
      ok: true,
      changed: true,
      set: { job_title: "Sales Associate" },
    });
  });

  it("refuses a manager who is not allowed when the manager changed: manager_not_allowed", () => {
    const kiran = row("kiran");

    expect(decideEdit(kiran, { ...form(kiran), managerId: "ravi" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_not_allowed" },
    });
  });

  it("accepts a new manager whose role is Employee, and makes them a Manager (006 Story 10)", () => {
    const decision = decideEdit(sara, { ...form(sara), managerId: "kiran" }, editSnapshot);

    expect(decision).toMatchObject({ ok: true, changed: true, set: { manager_id: "kiran" } });
    if (!decision.ok || !decision.changed) return;
    expect(decision.promotion).toEqual({
      id: "kiran",
      set: { role: "manager" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "kiran",
        before: { role: "employee" },
        after: { role: "manager" },
      },
    });
  });

  it("makes nobody a Manager when the manager did not change, even if they are an Employee (B6)", () => {
    const zoe = row("zoe");
    const decision = decideEdit(zoe, { ...form(zoe), jobTitle: "Lead" }, editSnapshot);

    expect(decision).toMatchObject({ ok: true, changed: true });
    expect("promotion" in decision).toBe(false);
  });

  it("refuses a role change to Employee while people report to the person: role_has_reports with the count", () => {
    // Arjun, Meera and Tara report to Priya. Ravi has exited, so he is not counted.
    expect(decideEdit(priya, { ...form(priya), role: "employee" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { role: "role_has_reports" },
      names: { role_has_reports: { first: "Priya Sharma", count: 3 } },
    });
  });

  it("accepts a role change to Employee when the only reports are Exited (B3)", () => {
    const tara = row("tara");

    expect(decideEdit(tara, { ...form(tara), role: "employee" }, editSnapshot)).toEqual({
      ok: true,
      changed: true,
      set: { role: "employee" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "tara",
        before: { role: "manager" },
        after: { role: "employee" },
      },
    });
  });

  it("counts 2 when 2 Active people and 1 Exited person report to the person (B3)", () => {
    const meera = row("meera");

    expect(decideEdit(meera, { ...form(meera), role: "employee" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { role: "role_has_reports" },
      names: { role_has_reports: { first: "Meera Iyer", count: 2 } },
    });
  });

  it("gives a loop and a role change with reports in one save each their own names (B6)", () => {
    // The Vikram case: Arjun's manager set to Kabir, who reports to Arjun, and his role set to
    // Employee while Sara and Kabir report to him.
    const arjun = row("arjun");

    expect(decideEdit(arjun, { ...form(arjun), managerId: "kabir", role: "employee" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_loop", role: "role_has_reports" },
      names: {
        manager_loop: { first: "Kabir Singh", last: "Arjun Mehta" },
        role_has_reports: { first: "Arjun Mehta", count: 2 },
      },
    });
  });

  it("accepts a job title change for an Employee who already has reports, role unchanged (B6)", () => {
    const lina = row("lina");

    expect(decideEdit(lina, { ...form(lina), jobTitle: "Team Lead" }, editSnapshot)).toEqual({
      ok: true,
      changed: true,
      set: { job_title: "Team Lead" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "lina",
        before: { job_title: "Team member" },
        after: { job_title: "Team Lead" },
      },
    });
  });

  it("names the person by the stored name when a refused save also types a new name (B6)", () => {
    const meera = row("meera");
    const arjun = row("arjun");

    expect(decideEdit(meera, { ...form(meera), fullName: "Meera Menon", role: "employee" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { role: "role_has_reports" },
      names: { role_has_reports: { first: "Meera Iyer", count: 2 } },
    });
    expect(decideEdit(arjun, { ...form(arjun), fullName: "Arjun Kapoor", managerId: "kabir" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_loop" },
      names: { manager_loop: { first: "Kabir Singh", last: "Arjun Mehta" } },
    });
  });

  it("ignores status, exit date and the sign-in list fields in raw", () => {
    const raw = {
      ...form(priya),
      jobTitle: "Chief People Officer",
      status: "exited",
      exitDate: "2026-12-04",
      exit_date: "2026-12-04",
      demoLoginOrder: "",
      demo_login_order: "",
      demoLoginNote: "",
      demo_login_note: "",
    };

    const decision = decideEdit(priya, raw, editSnapshot);

    expect(decision).toMatchObject({ ok: true, changed: true });
    if (!decision.ok || !decision.changed) return;
    expect(decision.set).toEqual({ job_title: "Chief People Officer" });
    expect(decision.log.before).toEqual({ job_title: "HR Director" });
    expect(decision.log.after).toEqual({ job_title: "Chief People Officer" });
  });

  it("lists every field error it finds, not only the first", () => {
    const raw = {
      ...form(sara),
      fullName: "",
      workEmail: "kabir.singh@company.com",
      departmentId: "dept-nowhere",
      managerId: "ravi",
    };

    expect(decideEdit(sara, raw, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: {
        fullName: "name_required",
        workEmail: "email_taken",
        departmentId: "department_required",
        managerId: "manager_not_allowed",
      },
    });
  });
});

// decideExit(current, directReportCount, today, raw): HR exits one person (contracts/changes.md §2
// "exitEmployee" and §3; research.md 8; data-model.md "employees: what each change sets" and
// "activity_log"; FR-019 to FR-022; ER-1, ER-4, DA-2; 006 Story 11 check 36). The count is the one
// countDirectReports gives (Exited reports left out, B3); here it is passed in. `today` is passed in
// too: a date that is not today shows the clock is never read. `raw` is the exit form: why they
// are leaving, the note and the last working day (lib/domain/exit-input.ts).

const EXIT_DAY = "2027-03-15";
/** The exit form with only a reason: the last working day is today. */
const RESIGNED = { exitReason: "resigned" };

describe("decideExit", () => {
  it("refuses when there is no such person: not_found", () => {
    expect(decideExit(null, 0, EXIT_DAY, RESIGNED)).toEqual({ ok: false, fieldErrors: {}, formError: "not_found" });
  });

  it("refuses a person who is already Exited: already_exited with the full name", () => {
    expect(decideExit(row("ravi"), 0, EXIT_DAY, RESIGNED)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "already_exited",
      names: { already_exited: { first: "Ravi Nair" } },
    });
  });

  it("refuses an Exited person with 2 reports as already_exited, not exit_has_reports (B2 order)", () => {
    expect(decideExit(row("ravi"), 2, EXIT_DAY, RESIGNED)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "already_exited",
      names: { already_exited: { first: "Ravi Nair" } },
    });
  });

  it.each([
    ["1 report", "arjun", 1, "Arjun Mehta"],
    ["12 reports", "meera", 12, "Meera Iyer"],
  ])("refuses a person with %s: exit_has_reports with the full name and the count", (_name, id, count, fullName) => {
    expect(decideExit(row(id), count, EXIT_DAY, RESIGNED)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "exit_has_reports",
      names: { exit_has_reports: { first: fullName, count } },
    });
  });

  it("refuses with reports before it looks at the form", () => {
    expect(decideExit(row("arjun"), 1, EXIT_DAY, {})).toMatchObject({ ok: false, fieldErrors: {}, formError: "exit_has_reports" });
  });

  it("exits a person with 0 reports: status, exit date today, the reason, the two sign-in list fields cleared", () => {
    expect(decideExit(sara, 0, EXIT_DAY, RESIGNED)).toEqual({
      ok: true,
      set: {
        status: "exited",
        exit_date: EXIT_DAY,
        exit_reason: "resigned",
        exit_note: null,
        demo_login_order: null,
        demo_login_note: null,
      },
      log: {
        action: "employee.exit",
        entityType: "employee",
        entityId: "sara",
        // Not on the sign-in list: the two cleared fields did not change, so the log leaves them out.
        before: { status: "active", exit_date: null, exit_reason: null },
        after: { status: "exited", exit_date: EXIT_DAY, exit_reason: "resigned" },
      },
    });
  });

  it("the exit date is the last working day HR chose, and the note is saved but never logged", () => {
    const decision = decideExit(sara, 0, EXIT_DAY, { exitReason: "other", exitNote: " Moved abroad ", lastDay: "2027-03-12" });

    expect(decision).toEqual({
      ok: true,
      set: {
        status: "exited",
        exit_date: "2027-03-12",
        exit_reason: "other",
        exit_note: "Moved abroad",
        demo_login_order: null,
        demo_login_note: null,
      },
      log: {
        action: "employee.exit",
        entityType: "employee",
        entityId: "sara",
        before: { status: "active", exit_date: null, exit_reason: null },
        after: { status: "exited", exit_date: "2027-03-12", exit_reason: "other" },
      },
    });
    expect(JSON.stringify(decision.ok && decision.log)).not.toContain("Moved abroad");
    expect(JSON.stringify(decision.ok && decision.log)).not.toContain("exit_note");
  });

  it.each([
    ["no reason", {}, { exitReason: "exit_reason_required" }],
    ["other without a note", { exitReason: "other" }, { exitNote: "exit_note_required" }],
    ["a note over 500 characters", { exitReason: "resigned", exitNote: "a".repeat(501) }, { exitNote: "exit_note_too_long" }],
    ["a day after today", { exitReason: "resigned", lastDay: "2027-03-16" }, { lastDay: "last_day_future" }],
    // sara joined on 2024-01-15 (row()).
    ["a day before the join date", { exitReason: "resigned", lastDay: "2024-01-14" }, { lastDay: "last_day_before_join" }],
  ])("refuses %s with the field error and sets nothing", (_name, raw, fieldErrors) => {
    expect(decideExit(sara, 0, EXIT_DAY, raw)).toEqual({ ok: false, fieldErrors });
  });

  it("logs the sign-in list fields when they were set, and does not change the stored row", () => {
    const current = Object.freeze(row("sara", { demo_login_order: 3, demo_login_note: "Employee" }));
    const copy = { ...current };

    expect(decideExit(current, 0, EXIT_DAY, RESIGNED)).toEqual({
      ok: true,
      set: {
        status: "exited",
        exit_date: EXIT_DAY,
        exit_reason: "resigned",
        exit_note: null,
        demo_login_order: null,
        demo_login_note: null,
      },
      log: {
        action: "employee.exit",
        entityType: "employee",
        entityId: "sara",
        before: { status: "active", exit_date: null, exit_reason: null, demo_login_order: 3, demo_login_note: "Employee" },
        after: { status: "exited", exit_date: EXIT_DAY, exit_reason: "resigned", demo_login_order: null, demo_login_note: null },
      },
    });
    expect(current).toEqual(copy);
  });

  it("exits an Onboarding person with 0 reports", () => {
    const decision = decideExit(row("kiran", { status: "onboarding" }), 0, EXIT_DAY, { exitReason: "contract_ended" });

    expect(decision).toMatchObject({
      ok: true,
      set: { status: "exited", exit_date: EXIT_DAY, exit_reason: "contract_ended" },
      log: {
        before: { status: "onboarding", exit_date: null, exit_reason: null },
        after: { status: "exited", exit_date: EXIT_DAY, exit_reason: "contract_ended" },
      },
    });
  });
});

// decideOwnContact(current, raw): a person changes their own phone and emergency contact, and
// nothing else (contracts/changes.md §2 "editOwnContact" and §3; data-model.md "employees: what
// each change sets", "Field rules" and "activity_log"; FR-027, FR-028, FR-033, FR-035, FR-036; ER-3,
// DA-2). `current` is the person's stored row, loaded under the people lock.

/** The contact form as it opens: the two fields filled in from the stored row. */
function contactForm(current: EmployeeRow): Record<string, string> {
  return { phone: current.phone ?? "", emergencyContact: current.emergency_contact ?? "" };
}

describe("decideOwnContact", () => {
  it("saves a new phone: set and log hold only phone", () => {
    expect(decideOwnContact(sara, { ...contactForm(sara), phone: "+91 98000 00099" })).toEqual({
      ok: true,
      changed: true,
      set: { phone: "+91 98000 00099" },
      log: {
        action: "employee.edit_own_contact",
        entityType: "employee",
        entityId: "sara",
        before: { phone: "+91 98000 00003" },
        after: { phone: "+91 98000 00099" },
      },
    });
  });

  it("saves a new emergency contact: set and log hold only emergency_contact", () => {
    expect(decideOwnContact(sara, { ...contactForm(sara), emergencyContact: "  Ali Khan, +91 98000 00004 " })).toEqual({
      ok: true,
      changed: true,
      set: { emergency_contact: "Ali Khan, +91 98000 00004" },
      log: {
        action: "employee.edit_own_contact",
        entityType: "employee",
        entityId: "sara",
        before: { emergency_contact: null },
        after: { emergency_contact: "Ali Khan, +91 98000 00004" },
      },
    });
  });

  it("an emptied phone is stored as null, and both changes are logged", () => {
    expect(decideOwnContact(priya, { phone: "", emergencyContact: "Raj Sharma, +91 98000 00012" })).toEqual({
      ok: true,
      changed: true,
      set: { phone: null, emergency_contact: "Raj Sharma, +91 98000 00012" },
      log: {
        action: "employee.edit_own_contact",
        entityType: "employee",
        entityId: "priya",
        before: { phone: "+91 98000 00001", emergency_contact: "Raj Sharma, +91 98000 00002" },
        after: { phone: null, emergency_contact: "Raj Sharma, +91 98000 00012" },
      },
    });
  });

  it.each([
    ["the form as it opens", contactForm(sara)],
    ["the same values with spaces around them", { phone: " +91 98000 00003 ", emergencyContact: "  " }],
    ["an empty field where nothing is stored, sent as missing", { phone: "+91 98000 00003" }],
  ])("nothing changed (%s): changed false", (_name, raw) => {
    expect(decideOwnContact(sara, raw)).toEqual({ ok: true, changed: false });
  });

  it("refuses a phone of 31 characters: phone_too_long", () => {
    expect(decideOwnContact(sara, { ...contactForm(sara), phone: "1".repeat(31) })).toEqual({
      ok: false,
      fieldErrors: { phone: "phone_too_long" },
    });
  });

  it("refuses with every field error at once", () => {
    expect(decideOwnContact(sara, { phone: "1".repeat(31), emergencyContact: "x".repeat(201) })).toEqual({
      ok: false,
      fieldErrors: { phone: "phone_too_long", emergencyContact: "emergency_contact_too_long" },
    });
  });

  it("ignores every other key in raw: job title, role, manager, status, name, email and ids", () => {
    const raw = {
      ...contactForm(sara),
      phone: "+91 98000 00099",
      jobTitle: "Chief Executive",
      role: "hr_admin",
      managerId: "none",
      departmentId: "dept-hr",
      status: "exited",
      fullName: "Someone Else",
      workEmail: "priya.sharma@company.com",
      joinDate: "2020-01-01",
      demo_login_order: "1",
      id: "priya",
      employeeId: "priya",
      job_title: "Chief Executive",
      updated_at: "2000-01-01",
    };

    const decision = decideOwnContact(sara, raw);

    expect(decision).toEqual({
      ok: true,
      changed: true,
      set: { phone: "+91 98000 00099" },
      log: {
        action: "employee.edit_own_contact",
        entityType: "employee",
        entityId: "sara",
        before: { phone: "+91 98000 00003" },
        after: { phone: "+91 98000 00099" },
      },
    });
  });

  it("other keys alone change nothing: changed false", () => {
    expect(
      decideOwnContact(sara, { ...contactForm(sara), jobTitle: "Chief Executive", role: "hr_admin", id: "priya" }),
    ).toEqual({ ok: true, changed: false });
  });

  // Amendment B7: HR may exit the person between the guard and the lock. The row read under the
  // lock is the one that counts, and an Exited record is read-only (FR-018).
  it.each([
    ["a real change", { phone: "+91 98000 00099", emergencyContact: "" }],
    ["the form as it opens", { phone: "+91 98000 00003", emergencyContact: "" }],
    ["a phone of 31 characters", { phone: "1".repeat(31), emergencyContact: "x".repeat(201) }],
  ])("refuses an Exited person whatever raw holds (%s): exited_read_only with the full name, no set", (_name, raw) => {
    const exitedSara = { ...sara, status: "exited" as const, exit_date: "2026-06-30" };

    const decision = decideOwnContact(exitedSara, raw);

    expect(decision).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "exited_read_only",
      names: { exited_read_only: { first: "Sara Khan" } },
    });
    expect(decision).not.toHaveProperty("set");
  });

  it("does not change the stored row", () => {
    const current = Object.freeze({ ...sara });
    const copy = { ...current };

    decideOwnContact(current, { phone: "", emergencyContact: "Ali Khan" });

    expect(current).toEqual(copy);
  });
});

// decideMoveReports(current, raw, people): HR moves all of a person's direct reports to one new
// manager before an exit (006 Story 10 check 7; ER-4 red line of 5 Dec 2026). One log entry per
// person moved; an Employee chosen becomes a Manager with their own entry. Uses the edit company:
//
//   Priya ── Arjun ── Sara, Kabir · Meera ── Kiran, Lina ── Zoe, Omar (Exited) · Tara ── Uma (Exited)
//   Ravi (Exited) ── Nina

describe("decideMoveReports", () => {
  const meera = row("meera");
  const moveLog = (id: string, from: string, to: string) => ({
    action: "employee.edit",
    entityType: "employee",
    entityId: id,
    before: { manager_id: from },
    after: { manager_id: to },
  });

  it("moves every direct report who has not exited, each with its own log entry", () => {
    expect(decideMoveReports(meera, { managerId: "arjun" }, editPeople)).toEqual({
      ok: true,
      managerId: "arjun",
      moves: [
        { id: "kiran", log: moveLog("kiran", "meera", "arjun") },
        { id: "lina", log: moveLog("lina", "meera", "arjun") },
      ],
    });
  });

  it("makes an Employee chosen as the new manager a Manager, with their own log entry", () => {
    const decision = decideMoveReports(meera, { managerId: "sara" }, editPeople);

    expect(decision).toMatchObject({ ok: true, managerId: "sara" });
    if (!decision.ok) return;
    expect(decision.promotion).toEqual({
      id: "sara",
      set: { role: "manager" },
      log: { action: "employee.edit", entityType: "employee", entityId: "sara", before: { role: "employee" }, after: { role: "manager" } },
    });
  });

  it("refuses when there is no such person: not_found", () => {
    expect(decideMoveReports(null, { managerId: "arjun" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it("refuses for someone who has exited: already_exited", () => {
    expect(decideMoveReports(row("ravi"), { managerId: "arjun" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "already_exited",
      names: { already_exited: { first: "Ravi Nair" } },
    });
  });

  it("refuses when nobody reports to the person now (Exited reports do not count): move_no_reports", () => {
    expect(decideMoveReports(row("tara"), { managerId: "arjun" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "move_no_reports",
      names: { move_no_reports: { first: "Tara Joshi" } },
    });
  });

  it.each([
    ["nothing chosen", {}],
    ["empty", { managerId: "  " }],
    ["No manager", { managerId: "none" }],
  ])("refuses %s: move_manager_required", (_what, raw) => {
    expect(decideMoveReports(meera, raw, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "move_manager_required" },
    });
  });

  it("refuses the person themselves: move_same_manager", () => {
    expect(decideMoveReports(meera, { managerId: "meera" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "move_same_manager" },
      names: { move_same_manager: { first: "Meera Iyer" } },
    });
  });

  it("refuses one of the people being moved: move_to_report", () => {
    expect(decideMoveReports(meera, { managerId: "lina" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "move_to_report" },
      names: { move_to_report: { first: "Lina Das", last: "Meera Iyer" } },
    });
  });

  it("refuses someone below one of them, which would make a loop: manager_loop", () => {
    // Zoe reports to Lina, so Lina → Zoe would be a loop.
    expect(decideMoveReports(meera, { managerId: "zoe" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_loop" },
      names: { manager_loop: { first: "Zoe Fernandes", last: "Lina Das" } },
    });
  });

  it("refuses an Exited manager: manager_not_allowed", () => {
    expect(decideMoveReports(meera, { managerId: "ravi" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_not_allowed" },
    });
  });

  it("refuses an unknown manager: move_manager_required", () => {
    expect(decideMoveReports(meera, { managerId: "nobody" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "move_manager_required" },
    });
  });
});

// decideMoveBack(current, raw, people): the Undo after Move all, for one person (006 Story 12
// check 14). It puts them back under the manager they had, under the same manager rule as a single
// edit, with one employee.edit log entry. Uses the edit company, where Kiran and Lina report to Meera:
// read as "Kiran was moved from Arjun to Meera, and Undo puts Kiran back under Arjun".

describe("decideMoveBack", () => {
  const kiran = row("kiran");

  it("puts the person back under the manager they had, with one log entry", () => {
    expect(decideMoveBack(kiran, { managerId: "arjun", fromManagerId: "meera" }, editPeople)).toEqual({
      ok: true,
      set: { manager_id: "arjun" },
      log: {
        action: "employee.edit",
        entityType: "employee",
        entityId: "kiran",
        before: { manager_id: "meera" },
        after: { manager_id: "arjun" },
      },
    });
  });

  it("makes an Employee they go back to a Manager, as a single edit does", () => {
    const decision = decideMoveBack(kiran, { managerId: "sara", fromManagerId: "meera" }, editPeople);

    expect(decision).toMatchObject({ ok: true, set: { manager_id: "sara" } });
    if (!decision.ok) return;
    expect(decision.promotion).toMatchObject({ id: "sara", set: { role: "manager" } });
  });

  it("refuses when there is no such person: not_found", () => {
    expect(decideMoveBack(null, { managerId: "arjun", fromManagerId: "meera" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "not_found",
    });
  });

  it("refuses someone who has exited since: exited_read_only", () => {
    expect(decideMoveBack(row("omar"), { managerId: "arjun", fromManagerId: "meera" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "exited_read_only",
      names: { exited_read_only: { first: "Omar Ali" } },
    });
  });

  it("refuses someone whose manager has changed since the move: move_back_changed", () => {
    expect(decideMoveBack(kiran, { managerId: "arjun", fromManagerId: "tara" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: {},
      formError: "move_back_changed",
      names: { move_back_changed: { first: "Kiran Rao" } },
    });
  });

  it.each([
    ["nothing posted", {}],
    ["no manager to go back to", { fromManagerId: "meera" }],
    ["No manager", { managerId: "none", fromManagerId: "meera" }],
  ])("refuses %s: not_found", (_what, raw) => {
    expect(decideMoveBack(kiran, raw, editPeople)).toEqual({ ok: false, fieldErrors: {}, formError: "not_found" });
  });

  it("refuses a manager who has exited since (the person left): manager_not_allowed", () => {
    expect(decideMoveBack(kiran, { managerId: "ravi", fromManagerId: "meera" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_not_allowed" },
    });
  });

  it("refuses a manager below the person, which would make a loop: manager_loop", () => {
    // Zoe reports to Lina, so putting Lina under Zoe would be a loop.
    expect(decideMoveBack(row("lina"), { managerId: "zoe", fromManagerId: "meera" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_loop" },
      names: { manager_loop: { first: "Zoe Fernandes", last: "Lina Das" } },
    });
  });

  it("refuses the person themselves: manager_self", () => {
    expect(decideMoveBack(kiran, { managerId: "kiran", fromManagerId: "meera" }, editPeople)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_self" },
    });
  });

  it("never changes the row it is given", () => {
    const copy = { ...kiran };

    decideMoveBack(kiran, { managerId: "arjun", fromManagerId: "meera" }, editPeople);

    expect(kiran).toEqual(copy);
  });
});
