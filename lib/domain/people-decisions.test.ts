import { describe, expect, it } from "vitest";
import { decideAdd, decideEdit, type EmployeeRow, type Snapshot } from "@/lib/domain/people-decisions";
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

describe("decideAdd", () => {
  it("accepts a good input: status onboarding, one task per template row, and the log entry", () => {
    const decision = decideAdd(goodInput, snapshot, NEW_ID);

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
    expect(decideAdd({}, snapshot, NEW_ID)).toEqual({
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
    expect(decideAdd({ ...goodInput, workEmail: "Arjun.MEHTA@Company.com" }, snapshot, NEW_ID)).toEqual({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });
  });

  it("refuses an email that an Exited person has", () => {
    expect(decideAdd({ ...goodInput, workEmail: "ravi.nair@company.com" }, snapshot, NEW_ID)).toEqual({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });
  });

  it("refuses a department that does not exist", () => {
    expect(decideAdd({ ...goodInput, departmentId: "dept-nowhere" }, snapshot, NEW_ID)).toEqual({
      ok: false,
      fieldErrors: { departmentId: "department_required" },
    });
  });

  it("refuses a manager whose role is Employee", () => {
    expect(decideAdd({ ...goodInput, managerId: "sara" }, snapshot, NEW_ID)).toEqual({
      ok: false,
      fieldErrors: { managerId: "manager_not_allowed" },
    });
  });

  it('accepts "No manager"', () => {
    const decision = decideAdd({ ...goodInput, managerId: "none" }, snapshot, NEW_ID);

    expect(decision.ok).toBe(true);
    if (!decision.ok) return;
    expect(decision.employee.manager_id).toBeNull();
    expect(decision.log.after).toMatchObject({ manager_id: null });
  });

  it("accepts an empty template: no tasks and checklist_tasks 0", () => {
    const decision = decideAdd(goodInput, { ...snapshot, template: [] }, NEW_ID);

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
      managerId: "sara",
    };

    expect(decideAdd(raw, snapshot, NEW_ID)).toEqual({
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

// A second small company for edits. The add tests above keep their own.
//
//   Priya (HR Admin, on the sign-in list)
//   ├── Arjun (Manager)
//   │   ├── Sara (Employee)
//   │   └── Kabir (Manager)
//   ├── Meera (Manager)
//   │   ├── Kiran (Employee)
//   │   ├── Lina (Employee)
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
      names: { first: "Ravi Nair" },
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
      names: { first: "Kabir Singh", last: "Priya Sharma" },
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

  it("refuses a role change to Employee while people report to the person: role_has_reports with the count", () => {
    // Arjun, Meera and Tara report to Priya. Ravi has exited, so he is not counted.
    expect(decideEdit(priya, { ...form(priya), role: "employee" }, editSnapshot)).toEqual({
      ok: false,
      fieldErrors: { role: "role_has_reports" },
      names: { first: "Priya", count: 3 },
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
      names: { first: "Meera", count: 2 },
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
      managerId: "kiran",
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
