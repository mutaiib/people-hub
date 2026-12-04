import { describe, expect, it } from "vitest";
import { decideAdd, type Snapshot } from "@/lib/domain/people-decisions";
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
