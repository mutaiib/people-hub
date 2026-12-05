import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertGrant, authorize, employeeTarget } from "@/lib/auth/guard";
import { addEmployee, editEmployee, editOwnContact, exitEmployee, moveBack, moveReports } from "@/lib/data/people-changes";
import { can } from "@/lib/domain/permissions";
import type { EmployeeRow } from "@/lib/domain/people-decisions";
import type { FakeHelper } from "@/tests/helpers/fake-tx";
import type { Action, CurrentUser } from "@/lib/types";

// addEmployee(grant, input): HR adds a person, with their onboarding checklist and one log row, in
// one transaction (contracts/changes.md section 2 "addEmployee"; tasks T032 and T033).
// editEmployee(grant, input): HR edits one person, the person named by the grant (section 2
// "editEmployee"; tasks T041 and T042). The database client is the fake in
// tests/helpers/fake-tx.ts, so no test reaches a database. The grant is a real one from
// authorize(), with the session and the employee lookup mocked as in lib/auth/guard.test.ts
// (contracts/changes.md section 5, "Grants in tests").

const { fake } = await vi.hoisted(async () => {
  const { createFakeSql } = await import("@/tests/helpers/fake-tx");
  return { fake: createFakeSql() };
});

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
  readSessionEmployeeId: vi.fn<() => Promise<string | null>>(),
  getSessionUser: vi.fn<(id: string) => Promise<CurrentUser | null>>(),
  getEmployeeFacts: vi.fn(),
  listDemoUsers: vi.fn(),
}));

vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));

vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: mocks.readSessionEmployeeId,
  setSession: vi.fn(),
  clearSession: vi.fn(),
}));

vi.mock("@/lib/data/employees", () => ({
  getSessionUser: mocks.getSessionUser,
  getEmployeeFacts: mocks.getEmployeeFacts,
  listDemoUsers: mocks.listDemoUsers,
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

// addEmployee reads the company's date itself, for the 30-day question (006 Story 10 check 8).
// The settings are a stand-in and the clock is fixed below, so no test depends on the real date.
vi.mock("@/lib/config", () => ({ getConfig: () => ({ COMPANY_TIME_ZONE: "Asia/Kolkata" }) }));

// can() is the real one. It is wrapped only so one test can make authorize() issue an
// employee.edit grant for a target that is not an employee, which the real can() never allows.
vi.mock("@/lib/domain/permissions", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/domain/permissions")>();
  return { ...real, can: vi.fn(real.can) };
});

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged, so no result is kept from one test to the next.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const MEERA_ID = "2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c66";
const ENGINEERING_ID = "0d1e2f3a-4b5c-4d6e-8f70-8192a3b4c5d6";
const FINANCE_ID = "7e8f9a0b-1c2d-4e3f-9a4b-5c6d7e8f9a0b";

const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

// The rows the change function's own reads get back, as the queries name their columns.
const EMPLOYEE_ROWS = [
  { id: PRIYA_ID, managerId: null, role: "hr_admin", status: "active", fullName: "Priya Nair", workEmail: "priya@example.com" },
  { id: MEERA_ID, managerId: PRIYA_ID, role: "manager", status: "active", fullName: "Meera Iyer", workEmail: "meera@example.com" },
];
const DEPARTMENT_ROWS = [{ id: ENGINEERING_ID }, { id: FINANCE_ID }];
const TEMPLATE_ROWS = [
  { title: "Send the welcome email", owner: "hr", sortOrder: 1, dueOffsetDays: -3 },
  { title: "Set up a laptop", owner: "it", sortOrder: 2, dueOffsetDays: 0 },
  { title: "First week check-in", owner: "manager", sortOrder: 3, dueOffsetDays: 5 },
];

/** A good Add form, with the field names the form sends (contracts/changes.md section 3). */
const goodInput = {
  fullName: "Asha Rao",
  workEmail: "asha@example.com",
  jobTitle: "Analyst",
  departmentId: FINANCE_ID,
  managerId: MEERA_ID,
  role: "employee",
  joinDate: "2026-12-28",
};

const LOCK = "pg_advisory_xact_lock";
const EMPLOYEE_INSERT = "insert into employees";
const CHECKLIST_INSERT = "insert into onboarding_tasks";
const LOG_INSERT = "insert into activity_log";

/** Priya's grant for an action with no one person as its target, made through authorize(). */
async function priyasGrant(action: Action = "employee.create") {
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
  const result = await authorize(action, { kind: "none" });
  if (!result.ok) throw new Error(`Priya should be allowed ${action}`);
  return result.grant;
}

/** The rows the snapshot reads return: every employee, the departments and the template. */
function queueSnapshot(template: unknown[] = TEMPLATE_ROWS) {
  fake.queueRows("from employees", EMPLOYEE_ROWS);
  fake.queueRows("from departments", DEPARTMENT_ROWS);
  fake.queueRows("from onboarding_tasks", template);
}

/** The rows and column names a helper call such as tx(rows, "id", ...) was given. */
function helperIn(values: unknown[]): { rows: Record<string, unknown>[]; columns: string[] } {
  const found = values.find((v): v is FakeHelper => typeof v === "object" && v !== null && "helper" in v);
  if (!found) throw new Error("The query holds no helper call");
  return {
    rows: found.helper.first as Record<string, unknown>[],
    columns: found.helper.rest.flat() as string[],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
  // 5 December 2026 in Asia/Kolkata. The good input's join date is after it.
  vi.useFakeTimers({ now: new Date("2026-12-05T06:00:00Z"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("addEmployee", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await priyasGrant("employee.list");

    await expect(addEmployee(grant, goodInput)).rejects.toThrow(
      'A grant for "employee.list" was used where only [employee.create] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    ["a good input", goodInput],
    ["a refused input", { ...goodInput, workEmail: "" }],
  ])("%s: the first query is the people lock, in the transaction", async (_name, input) => {
    const grant = await priyasGrant();
    queueSnapshot();

    await addEmployee(grant, input);

    expect(fake.transactions).toHaveLength(1);
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(first.handle).toBe(fake.transactions[0].handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
  });

  it("a refusal runs no insert and no activity_log insert, rolls back, and returns the field errors", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    // Taken by Meera in another letter case, and a department that is not loaded: both are known
    // only from what the change function read.
    const result = await addEmployee(grant, {
      ...goodInput,
      fullName: "",
      workEmail: "MEERA@example.com",
      departmentId: "4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f",
    });

    expect(result).toEqual({
      ok: false,
      fieldErrors: { fullName: "name_required", workEmail: "email_taken", departmentId: "department_required" },
    });
    expect(fake.queries.filter((q) => /\binsert\b/i.test(q.text))).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("a good input: one employee insert, one checklist insert with an id per row, one log insert, all through one handle", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    const result = await addEmployee(grant, goodInput);

    // The new person's id is made here, and it is the id written everywhere.
    expect(result).toEqual({ ok: true, employeeId: expect.stringMatching(UUID), changed: true });
    if (!result.ok) throw new Error("unreachable");
    const newId = result.employeeId;

    const employeeInserts = fake.queriesWith(EMPLOYEE_INSERT);
    expect(employeeInserts).toHaveLength(1);
    const [employeeInsert] = employeeInserts;
    expect(employeeInsert.text).toContain(
      "(id, full_name, work_email, job_title, department_id, manager_id, role, status, join_date)",
    );
    expect(employeeInsert.values).toEqual([
      newId,
      "Asha Rao",
      "asha@example.com",
      "Analyst",
      FINANCE_ID,
      MEERA_ID,
      "employee",
      "onboarding",
      "2026-12-28",
    ]);

    // One statement for every checklist row, each with its own new id (the column has no default).
    const checklistInserts = fake.queriesWith(CHECKLIST_INSERT);
    expect(checklistInserts).toHaveLength(1);
    const { rows, columns } = helperIn(checklistInserts[0].values);
    expect(columns).toEqual(["id", "employee_id", "title", "owner", "sort_order", "due_date"]);
    expect(rows).toEqual([
      { id: expect.stringMatching(UUID), employee_id: newId, title: "Send the welcome email", owner: "hr", sort_order: 1, due_date: "2026-12-25" },
      { id: expect.stringMatching(UUID), employee_id: newId, title: "Set up a laptop", owner: "it", sort_order: 2, due_date: "2026-12-28" },
      { id: expect.stringMatching(UUID), employee_id: newId, title: "First week check-in", owner: "manager", sort_order: 3, due_date: "2027-01-02" },
    ]);
    const ids = rows.map((row) => row.id);
    expect(new Set([...ids, newId]).size).toBe(rows.length + 1);

    // Exactly one log row, for this person, with the number of tasks copied.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values.slice(0, 5)).toEqual([PRIYA_ID, "employee.create", "employee", newId, null]);
    expect(logInserts[0].values[5]).toEqual({
      json: expect.objectContaining({ id: newId, status: "onboarding", checklist_tasks: 3 }),
    });

    // Every query ran through the one transaction's handle, none through the shared client.
    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");

    // Order: lock, reads, the employee, the checklist, then the log.
    const order = fake.queries.map((q) => q.text);
    expect(order.indexOf(employeeInsert.text)).toBeLessThan(order.indexOf(checklistInserts[0].text));
    expect(order.at(-1)).toBe(logInserts[0].text);
  });

  it("an empty template: no checklist insert, and the log says 0 tasks", async () => {
    const grant = await priyasGrant();
    queueSnapshot([]);

    const result = await addEmployee(grant, goodInput);

    expect(result).toMatchObject({ ok: true, changed: true });
    expect(fake.queriesWith(EMPLOYEE_INSERT)).toHaveLength(1);
    expect(fake.queriesWith(CHECKLIST_INSERT)).toHaveLength(0);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[5]).toEqual({ json: expect.objectContaining({ checklist_tasks: 0 }) });
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("error 23505 on employees_work_email_lower_key returns email_taken, and nothing is kept", async () => {
    const grant = await priyasGrant();
    queueSnapshot();
    // Someone else took the email after the rules looked: the database's index is the backstop.
    fake.failOn(EMPLOYEE_INSERT, { code: "23505", constraint_name: "employees_work_email_lower_key" });

    const result = await addEmployee(grant, goodInput);

    expect(result).toEqual({ ok: false, fieldErrors: { workEmail: "email_taken" } });
    expect(fake.queriesWith(CHECKLIST_INSERT)).toHaveLength(0);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("any other database error reaches the caller, and nothing is kept", async () => {
    const grant = await priyasGrant();
    queueSnapshot();
    fake.failOn(EMPLOYEE_INSERT, { code: "23505", constraint_name: "employees_pkey" });

    await expect(addEmployee(grant, goodInput)).rejects.toMatchObject({
      code: "23505",
      constraint_name: "employees_pkey",
    });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// ---------------------------------------------------------------------------------------------
// editEmployee

const RAVI_ID = "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

/** Ravi's stored row, as the load query names its columns (the EmployeeRow keys). */
const RAVI_ROW: EmployeeRow = {
  id: RAVI_ID,
  full_name: "Ravi Kumar",
  work_email: "ravi@example.com",
  job_title: "Developer",
  department_id: ENGINEERING_ID,
  manager_id: MEERA_ID,
  role: "employee",
  status: "active",
  join_date: "2025-04-01",
  exit_date: null,
  exit_reason: null,
  exit_note: null,
  phone: "+91 98765 43210",
  emergency_contact: null,
  demo_login_order: null,
  demo_login_note: null,
};

/** Meera's stored row: she manages Ravi. */
const MEERA_ROW: EmployeeRow = {
  id: MEERA_ID,
  full_name: "Meera Iyer",
  work_email: "meera@example.com",
  job_title: "Engineering Manager",
  department_id: ENGINEERING_ID,
  manager_id: PRIYA_ID,
  role: "manager",
  status: "active",
  join_date: "2024-01-15",
  exit_date: null,
  exit_reason: null,
  exit_note: null,
  phone: null,
  emergency_contact: null,
  demo_login_order: 2,
  demo_login_note: "Manager",
};

/** Every employee, as the snapshot query names its columns. */
const EDIT_PEOPLE_ROWS = [
  ...EMPLOYEE_ROWS,
  { id: RAVI_ID, managerId: MEERA_ID, role: "employee", status: "active", fullName: "Ravi Kumar", workEmail: "ravi@example.com" },
];

/** The Edit form for a stored row, with nothing changed. */
function formFor(row: EmployeeRow): Record<string, string> {
  return {
    fullName: row.full_name,
    workEmail: row.work_email,
    jobTitle: row.job_title,
    departmentId: row.department_id,
    managerId: row.manager_id ?? "none",
    role: row.role,
    joinDate: row.join_date,
    phone: row.phone ?? "",
    emergencyContact: row.emergency_contact ?? "",
  };
}

/** The query that loads the one row being edited. */
const CURRENT_ROW = "from employees where id =";
const EMPLOYEE_UPDATE = "update employees";

/** Priya's grant for an action on one person, through employeeTarget() and authorize(). */
async function priyasGrantFor(row: EmployeeRow, action: Action = "employee.edit") {
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
  mocks.getEmployeeFacts.mockResolvedValue({ id: row.id, managerId: row.manager_id });
  const target = await employeeTarget(row.id);
  if (!target) throw new Error(`${row.full_name}'s record should be found`);
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`Priya should be allowed ${action}`);
  return result.grant;
}

/** The rows the edit's reads return: the person's own row (or none), then the snapshot. */
function queueEdit(current: EmployeeRow | null) {
  fake.queueRows(CURRENT_ROW, current === null ? [] : [current]);
  fake.queueRows("from employees", EDIT_PEOPLE_ROWS);
  fake.queueRows("from departments", DEPARTMENT_ROWS);
}

/** Queries that write: any insert or update. */
function writes() {
  return fake.queries.filter((q) => /\b(insert|update)\b/i.test(q.text));
}

describe("editEmployee", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await priyasGrantFor(RAVI_ROW, "employee.exit");

    await expect(editEmployee(grant, formFor(RAVI_ROW))).rejects.toThrow(
      'A grant for "employee.exit" was used where only [employee.edit] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("a grant whose target is not an employee throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
    mocks.getSessionUser.mockResolvedValue(priya);
    // The real can() refuses employee.edit on any other kind of target. Here it says yes once, so
    // authorize() makes a real employee.edit grant whose only fault is its target.
    vi.mocked(can).mockReturnValueOnce(true);
    const result = await authorize("employee.edit", { kind: "none" });
    if (!result.ok) throw new Error("authorize() should have made the grant");
    expect(() => assertGrant(result.grant, "employee.edit")).not.toThrow();

    await expect(editEmployee(result.grant, formFor(RAVI_ROW))).rejects.toThrow(
      'A grant for a "none" target was used where an employee is needed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    ["a real change", { ...formFor(RAVI_ROW), jobTitle: "Senior Developer" }],
    ["no change", formFor(RAVI_ROW)],
    ["a refused input", { ...formFor(RAVI_ROW), workEmail: "" }],
  ])("%s: the first query is the people lock, in the transaction", async (_name, input) => {
    const grant = await priyasGrantFor(RAVI_ROW);
    queueEdit(RAVI_ROW);

    await editEmployee(grant, input);

    expect(fake.transactions).toHaveLength(1);
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(first.handle).toBe(fake.transactions[0].handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
  });

  it.each([
    ["Ravi", RAVI_ROW],
    ["Meera", MEERA_ROW],
  ])("the row loaded and updated is the grant's target (%s), whatever ids the form holds", async (_name, row) => {
    const grant = await priyasGrantFor(row);
    queueEdit(row);
    // Ids in the form are not fields: they must not choose the person.
    const other = row.id === RAVI_ID ? MEERA_ID : RAVI_ID;
    const input = { ...formFor(row), jobTitle: "Team Lead", id: other, employeeId: other };

    const result = await editEmployee(grant, input);

    expect(result).toEqual({ ok: true, employeeId: row.id, changed: true });

    // Loaded after the lock, through the transaction, by the grant's id only.
    const loads = fake.queriesWith(CURRENT_ROW);
    expect(loads).toHaveLength(1);
    expect(loads[0].values).toEqual([row.id]);
    expect(loads[0].handle).toBe(fake.transactions[0].handle);
    expect(fake.queries.indexOf(loads[0])).toBe(1);

    // Every date is read as YYYY-MM-DD text, so it compares with the form's text (a Date object
    // would make every save look changed).
    expect(loads[0].text).toContain("join_date::text as join_date");
    expect(loads[0].text).toContain("exit_date::text as exit_date");

    // Updated by the same id, and logged against it.
    const [update] = fake.queriesWith(EMPLOYEE_UPDATE);
    expect(update.values.at(-1)).toBe(row.id);
    expect(update.values).not.toContain(other);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[3]).toBe(row.id);
  });

  it.each([
    [
      "field errors",
      RAVI_ROW,
      { ...formFor(RAVI_ROW), jobTitle: "", workEmail: "MEERA@example.com" },
      { ok: false, fieldErrors: { jobTitle: "job_title_required", workEmail: "email_taken" } },
    ],
    [
      "no such person",
      null,
      formFor(RAVI_ROW),
      { ok: false, fieldErrors: {}, formError: "not_found" },
    ],
    [
      "an Exited person",
      { ...RAVI_ROW, status: "exited", exit_date: "2026-11-30" } as EmployeeRow,
      { ...formFor(RAVI_ROW), jobTitle: "Senior Developer" },
      { ok: false, fieldErrors: {}, formError: "exited_read_only", names: { exited_read_only: { first: "Ravi Kumar" } } },
    ],
  ])(
    "a refusal (%s) runs no update and no activity_log insert, rolls back, and returns the refusal",
    async (_name, current, input, expected) => {
      const grant = await priyasGrantFor(RAVI_ROW);
      queueEdit(current);

      const result = await editEmployee(grant, input);

      expect(result).toEqual(expected);
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("a save that changes nothing runs no update and no activity_log insert, and says nothing changed", async () => {
    const grant = await priyasGrantFor(RAVI_ROW);
    queueEdit(RAVI_ROW);

    // The same values, with spaces around them: trimmed, they are what is stored.
    const input = Object.fromEntries(Object.entries(formFor(RAVI_ROW)).map(([k, v]) => [k, ` ${v} `]));
    const result = await editEmployee(grant, input);

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: false });
    expect(writes()).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("a real change: one update employees that sets only the changed columns and updated_at, then one log insert, through one handle", async () => {
    const grant = await priyasGrantFor(RAVI_ROW);
    queueEdit(RAVI_ROW);

    const result = await editEmployee(grant, {
      ...formFor(RAVI_ROW),
      jobTitle: "Senior Developer",
      managerId: "none",
      phone: "",
    });

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: true });

    // One update: the helper gets the changed columns only, and the statement adds updated_at.
    const updates = fake.queriesWith(EMPLOYEE_UPDATE);
    expect(updates).toHaveLength(1);
    const [update] = updates;
    expect(update.text).toBe("update employees set $1, updated_at = now() where id = $2");
    const helper = update.values[0] as FakeHelper;
    expect(helper.helper.first).toEqual({ job_title: "Senior Developer", manager_id: null, phone: null });
    expect(helper.helper.rest.flat()).toEqual(["job_title", "manager_id", "phone"]);
    expect(update.values[1]).toBe(RAVI_ID);
    expect(writes()).toEqual([update, ...fake.queriesWith(LOG_INSERT)]);

    // Exactly one log row: the changed fields, old and new.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      PRIYA_ID,
      "employee.edit",
      "employee",
      RAVI_ID,
      { json: { job_title: "Developer", manager_id: MEERA_ID, phone: "+91 98765 43210" } },
      { json: { job_title: "Senior Developer", manager_id: null, phone: null } },
    ]);

    // Every query ran through the one transaction's handle, in order: lock, reads, update, log.
    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
    const order = fake.queries.map((q) => q.text);
    expect(order.indexOf(update.text)).toBeLessThan(order.indexOf(logInserts[0].text));
    expect(order.at(-1)).toBe(logInserts[0].text);
  });

  it("error 23505 on employees_work_email_lower_key returns email_taken, and nothing is kept", async () => {
    const grant = await priyasGrantFor(RAVI_ROW);
    queueEdit(RAVI_ROW);
    // Someone else took the email after the rules looked: the database's index is the backstop.
    fake.failOn(EMPLOYEE_UPDATE, { code: "23505", constraint_name: "employees_work_email_lower_key" });

    const result = await editEmployee(grant, { ...formFor(RAVI_ROW), workEmail: "ravi.kumar@example.com" });

    expect(result).toEqual({ ok: false, fieldErrors: { workEmail: "email_taken" } });
    expect(fake.queriesWith(EMPLOYEE_UPDATE)).toHaveLength(1);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("any other database error reaches the caller, and nothing is kept", async () => {
    const grant = await priyasGrantFor(RAVI_ROW);
    queueEdit(RAVI_ROW);
    fake.failOn(EMPLOYEE_UPDATE, { code: "23514", constraint_name: "employees_not_own_manager" });

    await expect(
      editEmployee(grant, { ...formFor(RAVI_ROW), jobTitle: "Senior Developer" }),
    ).rejects.toMatchObject({ code: "23514", constraint_name: "employees_not_own_manager" });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// ---------------------------------------------------------------------------------------------
// An Employee chosen as manager becomes a Manager in the same transaction (006 Story 10 check 9;
// ER-1 red line of 5 Dec 2026).

/** The update that makes an Employee a Manager. */
const PROMOTE = "update employees set role = 'manager'";

describe("an Employee chosen as manager (006 Story 10)", () => {
  it("addEmployee: the new person, then the manager's role, then two log rows, in one transaction", async () => {
    const grant = await priyasGrant();
    fake.queueRows("from employees", EDIT_PEOPLE_ROWS);
    fake.queueRows("from departments", DEPARTMENT_ROWS);
    fake.queueRows("from onboarding_tasks", TEMPLATE_ROWS);

    const result = await addEmployee(grant, { ...goodInput, managerId: RAVI_ID });

    expect(result).toMatchObject({ ok: true, changed: true });
    if (!result.ok) throw new Error("unreachable");
    const promotes = fake.queriesWith(PROMOTE);
    expect(promotes).toHaveLength(1);
    expect(promotes[0].text).toBe(
      "update employees set role = 'manager', updated_at = now() where id = $1 and role = 'employee'",
    );
    expect(promotes[0].values).toEqual([RAVI_ID]);

    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts.map((q) => q.values.slice(0, 4))).toEqual([
      [PRIYA_ID, "employee.create", "employee", result.employeeId],
      [PRIYA_ID, "employee.edit", "employee", RAVI_ID],
    ]);
    expect(logInserts[1].values.slice(4)).toEqual([{ json: { role: "employee" } }, { json: { role: "manager" } }]);

    const handle = fake.transactions[0].handle;
    expect(fake.transactions).toHaveLength(1);
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("addEmployee with a Manager as manager: no role update, one log row", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    await addEmployee(grant, goodInput);

    expect(fake.queriesWith(PROMOTE)).toHaveLength(0);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
  });

  it("editEmployee: a loop through an Employee chosen as manager is still refused, and nothing is written", async () => {
    const grant = await priyasGrantFor(MEERA_ROW);
    queueEdit(MEERA_ROW);

    // Meera (a Manager) moves under Ravi, who is an Employee and does not report to her line.
    const result = await editEmployee(grant, { ...formFor(MEERA_ROW), managerId: RAVI_ID });

    // Ravi reports to Meera, so this is a loop: refused, nothing written.
    expect(result).toMatchObject({ ok: false, fieldErrors: { managerId: "manager_loop" } });
    expect(fake.queriesWith(PROMOTE)).toHaveLength(0);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
  });

  it("editEmployee: an Employee from another line as manager is made a Manager, with its own log row", async () => {
    const OMAR_ID = "3c3c3c3c-3333-4333-8333-333333333333";
    const grant = await priyasGrantFor(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);
    fake.queueRows("from employees", [
      ...EDIT_PEOPLE_ROWS,
      { id: OMAR_ID, managerId: PRIYA_ID, role: "employee", status: "active", fullName: "Omar Ali", workEmail: "omar@example.com" },
    ]);
    fake.queueRows("from departments", DEPARTMENT_ROWS);

    const result = await editEmployee(grant, { ...formFor(RAVI_ROW), managerId: OMAR_ID });

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: true });
    const order = fake.queries.map((q) => q.text);
    const [update] = fake.queriesWith("update employees set $1");
    const [promote] = fake.queriesWith(PROMOTE);
    expect(promote.values).toEqual([OMAR_ID]);
    expect(order.indexOf(update.text)).toBeLessThan(order.indexOf(promote.text));
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts.map((q) => q.values.slice(0, 4))).toEqual([
      [PRIYA_ID, "employee.edit", "employee", RAVI_ID],
      [PRIYA_ID, "employee.edit", "employee", OMAR_ID],
    ]);
    expect(fake.transactions[0].state).toBe("committed");
  });
});

// ---------------------------------------------------------------------------------------------
// addEmployee with a join date more than 30 days ago (006 Story 10 check 8; OB-1 red line of
// 5 Dec 2026): HR chooses new hire or already working here.

describe("addEmployee: new hire or already working here", () => {
  const longAgo = { ...goodInput, joinDate: "2022-04-01" };

  it("no choice: refused with start_as_required, nothing written", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    const result = await addEmployee(grant, longAgo);

    expect(result).toEqual({ ok: false, fieldErrors: { startAs: "start_as_required" } });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("already working here: inserted as Active, no checklist, one log row, and the result says so", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    const result = await addEmployee(grant, { ...longAgo, startAs: "working" });

    expect(result).toEqual({ ok: true, employeeId: expect.stringMatching(UUID), changed: true, addedAs: "working" });
    const [insert] = fake.queriesWith(EMPLOYEE_INSERT);
    expect(insert.values[7]).toBe("active");
    expect(insert.values[8]).toBe("2022-04-01");
    expect(fake.queriesWith(CHECKLIST_INSERT)).toHaveLength(0);
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values[5]).toEqual({ json: expect.objectContaining({ status: "active", checklist_tasks: 0 }) });
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("new hire: Onboarding with the checklist", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    const result = await addEmployee(grant, { ...longAgo, startAs: "new_hire" });

    expect(result).toEqual({ ok: true, employeeId: expect.stringMatching(UUID), changed: true });
    expect(fake.queriesWith(EMPLOYEE_INSERT)[0].values[7]).toBe("onboarding");
    expect(fake.queriesWith(CHECKLIST_INSERT)).toHaveLength(1);
  });

  it("the date is the company's today: 30 days before 5 December asks nothing", async () => {
    const grant = await priyasGrant();
    queueSnapshot();

    const result = await addEmployee(grant, { ...goodInput, joinDate: "2026-11-05" });

    expect(result).toMatchObject({ ok: true });
    expect(fake.queriesWith(EMPLOYEE_INSERT)[0].values[7]).toBe("onboarding");
  });
});

// ---------------------------------------------------------------------------------------------
// moveReports (006 Story 10 check 7; ER-4 red line of 5 Dec 2026): all of a person's direct
// reports move to one new manager, each with its own log row, in one transaction.

const KAVYA_ID = "4d4d4d4d-4444-4444-8444-444444444444";

/** Meera's team for the move: Ravi (Employee) and Kavya (Employee), and Lee, who has exited. */
const MOVE_PEOPLE_ROWS = [
  ...EDIT_PEOPLE_ROWS,
  { id: KAVYA_ID, managerId: MEERA_ID, role: "employee", status: "onboarding", fullName: "Kavya Rao", workEmail: "kavya@example.com" },
  { id: "5e5e5e5e-5555-4555-8555-555555555555", managerId: MEERA_ID, role: "employee", status: "exited", fullName: "Lee Wong", workEmail: "lee@example.com" },
];

function queueMove(current: EmployeeRow | null, people: unknown[] = MOVE_PEOPLE_ROWS) {
  fake.queueRows(CURRENT_ROW, current === null ? [] : [current]);
  fake.queueRows("from employees", people);
  fake.queueRows("from departments", DEPARTMENT_ROWS);
}

const MOVE = "update employees set manager_id =";

describe("moveReports", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");

    await expect(moveReports(grant, { managerId: PRIYA_ID })).rejects.toThrow(
      'A grant for "employee.exit" was used where only [employee.move_reports] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
  });

  it("a good move: the lock, one update of the reports who have not exited, one log row each, through one handle", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.move_reports");
    queueMove(MEERA_ROW);

    const result = await moveReports(grant, { managerId: PRIYA_ID });

    // `moved` names who moved, for the notice's Undo (006 Story 12 check 23).
    expect(result).toEqual({ ok: true, employeeId: MEERA_ID, changed: true, moved: [RAVI_ID, KAVYA_ID] });
    expect(fake.queries[0].text).toBe("select pg_advisory_xact_lock(7002)");

    const moves = fake.queriesWith(MOVE);
    expect(moves).toHaveLength(1);
    expect(moves[0].text).toBe(
      "update employees set manager_id = $1, updated_at = now() where id in $2 and manager_id = $3",
    );
    expect(moves[0].values[0]).toBe(PRIYA_ID);
    expect((moves[0].values[1] as FakeHelper).helper.first).toEqual([RAVI_ID, KAVYA_ID]);
    expect(moves[0].values[2]).toBe(MEERA_ID);
    expect(fake.queriesWith(PROMOTE)).toHaveLength(0);

    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts.map((q) => q.values)).toEqual([
      [PRIYA_ID, "employee.edit", "employee", RAVI_ID, { json: { manager_id: MEERA_ID } }, { json: { manager_id: PRIYA_ID } }],
      [PRIYA_ID, "employee.edit", "employee", KAVYA_ID, { json: { manager_id: MEERA_ID } }, { json: { manager_id: PRIYA_ID } }],
    ]);

    const handle = fake.transactions[0].handle;
    expect(fake.transactions).toHaveLength(1);
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("an Employee chosen as the new manager becomes a Manager, with a third log row", async () => {
    const OMAR_ID = "3c3c3c3c-3333-4333-8333-333333333333";
    const grant = await priyasGrantFor(MEERA_ROW, "employee.move_reports");
    queueMove(MEERA_ROW, [
      ...MOVE_PEOPLE_ROWS,
      { id: OMAR_ID, managerId: PRIYA_ID, role: "employee", status: "active", fullName: "Omar Ali", workEmail: "omar@example.com" },
    ]);

    await moveReports(grant, { managerId: OMAR_ID });

    expect(fake.queriesWith(PROMOTE).map((q) => q.values)).toEqual([[OMAR_ID]]);
    expect(fake.queriesWith(LOG_INSERT).map((q) => q.values[3])).toEqual([RAVI_ID, KAVYA_ID, OMAR_ID]);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("a refusal (one of the reports chosen) writes nothing and rolls back", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.move_reports");
    queueMove(MEERA_ROW);

    const result = await moveReports(grant, { managerId: RAVI_ID });

    expect(result).toMatchObject({ ok: false, fieldErrors: { managerId: "move_to_report" } });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// ---------------------------------------------------------------------------------------------
// moveBack (006 Story 12 check 23): the Undo after Move all, for one person. Ravi was moved from
// Meera to Priya; Undo puts him back under Meera, under employee.edit and the manager rule of a
// single edit, with one log row, in one transaction.

/** Ravi after the move: he reports to Priya now. */
const RAVI_MOVED_ROW: EmployeeRow = { ...RAVI_ROW, manager_id: PRIYA_ID };
const RAVI_MOVED_PEOPLE = EDIT_PEOPLE_ROWS.map((person) => (person.id === RAVI_ID ? { ...person, managerId: PRIYA_ID } : person));

function queueMoveBack(current: EmployeeRow | null, people: unknown[] = RAVI_MOVED_PEOPLE) {
  fake.queueRows(CURRENT_ROW, current === null ? [] : [current]);
  fake.queueRows("from employees", people);
  fake.queueRows("from departments", DEPARTMENT_ROWS);
}

describe("moveBack", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await priyasGrantFor(RAVI_MOVED_ROW, "employee.move_reports");

    await expect(moveBack(grant, { managerId: MEERA_ID, fromManagerId: PRIYA_ID })).rejects.toThrow(
      'A grant for "employee.move_reports" was used where only [employee.edit] is allowed.',
    );
    expect(fake.queries).toHaveLength(0);
  });

  it("puts the person back: the lock, one update that still finds them under the new manager, one log row, through one handle", async () => {
    const grant = await priyasGrantFor(RAVI_MOVED_ROW, "employee.edit");
    queueMoveBack(RAVI_MOVED_ROW);

    const result = await moveBack(grant, { managerId: MEERA_ID, fromManagerId: PRIYA_ID });

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: true });
    expect(fake.queries[0].text).toBe("select pg_advisory_xact_lock(7002)");
    const moves = fake.queriesWith(MOVE);
    expect(moves).toHaveLength(1);
    expect(moves[0].text).toBe("update employees set manager_id = $1, updated_at = now() where id = $2 and manager_id = $3");
    expect(moves[0].values).toEqual([MEERA_ID, RAVI_ID, PRIYA_ID]);
    expect(fake.queriesWith(LOG_INSERT).map((q) => q.values)).toEqual([
      [PRIYA_ID, "employee.edit", "employee", RAVI_ID, { json: { manager_id: PRIYA_ID } }, { json: { manager_id: MEERA_ID } }],
    ]);
    const handle = fake.transactions[0].handle;
    expect(fake.transactions).toHaveLength(1);
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("someone moved again since: refused, nothing written, rolled back", async () => {
    const grant = await priyasGrantFor(RAVI_ROW, "employee.edit");
    queueMoveBack(RAVI_ROW, EDIT_PEOPLE_ROWS);

    const result = await moveBack(grant, { managerId: MEERA_ID, fromManagerId: PRIYA_ID });

    expect(result).toMatchObject({ ok: false, formError: "move_back_changed" });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("the manager they had has exited since: refused under the single-edit rule, nothing written", async () => {
    const grant = await priyasGrantFor(RAVI_MOVED_ROW, "employee.edit");
    queueMoveBack(
      RAVI_MOVED_ROW,
      RAVI_MOVED_PEOPLE.map((person) => (person.id === MEERA_ID ? { ...person, status: "exited" } : person)),
    );

    const result = await moveBack(grant, { managerId: MEERA_ID, fromManagerId: PRIYA_ID });

    expect(result).toMatchObject({ ok: false, fieldErrors: { managerId: "manager_not_allowed" } });
    expect(writes()).toEqual([]);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("reads no id from the input other than the two managers: the person is the grant's", async () => {
    const grant = await priyasGrantFor(RAVI_MOVED_ROW, "employee.edit");
    queueMoveBack(RAVI_MOVED_ROW);

    await moveBack(grant, { managerId: MEERA_ID, fromManagerId: PRIYA_ID, id: MEERA_ID, employeeId: MEERA_ID });

    expect(fake.queriesWith(MOVE)[0].values[1]).toBe(RAVI_ID);
  });
});

// ---------------------------------------------------------------------------------------------
// exitEmployee

/** The company's date, passed in by the caller. Not today, so the test shows the clock is not read. */
const EXIT_DAY = "2027-03-15";

/** The exit form as HR sent it (006 Story 11 check 36): why, a note, and the last working day. */
const EXIT_FORM = { exitReason: "resigned", exitNote: "Leaving for a startup", lastDay: "2027-03-12" };

/** The query that loads everyone whose manager is the person being exited, Exited people included. */
const REPORTS = "where manager_id =";

/** A row the reports query returns, as it names its columns. */
function reportRow(id: string, status: "onboarding" | "active" | "exited", managerId = MEERA_ID) {
  return { id, managerId, role: "employee", status, fullName: `Person ${id.slice(0, 4)}` };
}

const ACTIVE_REPORT = reportRow("1a1a1a1a-1111-4111-8111-111111111111", "active");
const EXITED_REPORT = reportRow("2b2b2b2b-2222-4222-8222-222222222222", "exited");

/** The rows the exit's reads return: the person's own row (or none), then their reports. */
function queueExit(current: EmployeeRow | null, reports: unknown[] = []) {
  fake.queueRows(CURRENT_ROW, current === null ? [] : [current]);
  fake.queueRows(REPORTS, reports);
}

describe("exitEmployee", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.edit");

    await expect(exitEmployee(grant, EXIT_DAY, EXIT_FORM)).rejects.toThrow(
      'A grant for "employee.edit" was used where only [employee.exit] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("a grant whose target is not an employee throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
    mocks.getSessionUser.mockResolvedValue(priya);
    // The real can() refuses employee.exit on any other kind of target. Here it says yes once, so
    // authorize() makes a real employee.exit grant whose only fault is its target.
    vi.mocked(can).mockReturnValueOnce(true);
    const result = await authorize("employee.exit", { kind: "none" });
    if (!result.ok) throw new Error("authorize() should have made the grant");
    expect(() => assertGrant(result.grant, "employee.exit")).not.toThrow();

    await expect(exitEmployee(result.grant, EXIT_DAY, EXIT_FORM)).rejects.toThrow(
      'A grant for a "none" target was used where an employee is needed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    ["a good exit", MEERA_ROW, []],
    ["a refusal (reports)", MEERA_ROW, [ACTIVE_REPORT]],
    ["a refusal (already Exited)", { ...MEERA_ROW, status: "exited", exit_date: "2026-11-30", demo_login_order: null, demo_login_note: null } as EmployeeRow, []],
  ])("%s: the first query is the people lock, in the transaction", async (_name, current, reports) => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");
    queueExit(current, reports);

    await exitEmployee(grant, EXIT_DAY, EXIT_FORM);

    expect(fake.transactions).toHaveLength(1);
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(first.handle).toBe(fake.transactions[0].handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
  });

  it.each([
    ["Ravi", RAVI_ROW],
    ["Meera", MEERA_ROW],
  ])("the row loaded and updated is the grant's target (%s)", async (_name, row) => {
    const grant = await priyasGrantFor(row, "employee.exit");
    queueExit(row);

    const result = await exitEmployee(grant, EXIT_DAY, EXIT_FORM);

    expect(result).toEqual({ ok: true, employeeId: row.id, changed: true });
    const handle = fake.transactions[0].handle;

    // The person's row: after the lock, through the transaction, by the grant's id only, with
    // dates read as YYYY-MM-DD text.
    const loads = fake.queriesWith(CURRENT_ROW);
    expect(loads).toHaveLength(1);
    expect(loads[0].values).toEqual([row.id]);
    expect(loads[0].handle).toBe(handle);
    expect(fake.queries.indexOf(loads[0])).toBe(1);
    expect(loads[0].text).toContain("join_date::text as join_date");
    expect(loads[0].text).toContain("exit_date::text as exit_date");
    expect(loads[0].text).toContain("exit_reason");
    expect(loads[0].text).toContain("exit_note");

    // Their reports: after the lock, through the transaction, by the same id.
    const reports = fake.queriesWith(REPORTS);
    expect(reports).toHaveLength(1);
    expect(reports[0].values).toEqual([row.id]);
    expect(reports[0].handle).toBe(handle);
    expect(fake.queries.indexOf(reports[0])).toBeGreaterThan(0);

    // Updated by the same id, and logged against it.
    const [update] = fake.queriesWith(EMPLOYEE_UPDATE);
    expect(update.values.at(-1)).toBe(row.id);
    const [logInsert] = fake.queriesWith(LOG_INSERT);
    expect(logInsert.values[3]).toBe(row.id);
  });

  it("the reports query loads every person whose manager is this person, with no status filter (B3)", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");
    queueExit(MEERA_ROW);

    await exitEmployee(grant, EXIT_DAY, EXIT_FORM);

    const [reports] = fake.queriesWith(REPORTS);
    expect(reports.text).toContain("from employees where manager_id = $1");
    expect(reports.text).not.toMatch(/\bwhere\b.*\bstatus\b/i);
    // The fields countDirectReports reads, named as Person names them.
    for (const column of ['manager_id as "managerId"', "role", "status", 'full_name as "fullName"']) {
      expect(reports.text).toContain(column);
    }
  });

  it.each([
    [
      "one Active and one Exited report: exit_has_reports with count 1 (B3)",
      MEERA_ROW,
      [ACTIVE_REPORT, EXITED_REPORT],
      { ok: false, fieldErrors: {}, formError: "exit_has_reports", names: { exit_has_reports: { first: "Meera Iyer", count: 1 } } },
    ],
    [
      "already Exited",
      { ...MEERA_ROW, status: "exited", exit_date: "2026-11-30", demo_login_order: null, demo_login_note: null } as EmployeeRow,
      [],
      { ok: false, fieldErrors: {}, formError: "already_exited", names: { already_exited: { first: "Meera Iyer" } } },
    ],
    [
      "no such person",
      null,
      [],
      { ok: false, fieldErrors: {}, formError: "not_found" },
    ],
  ])(
    "a refusal (%s) runs no update and no activity_log insert, rolls back, and returns the refusal",
    async (_name, current, reports, expected) => {
      const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");
      queueExit(current, reports);

      const result = await exitEmployee(grant, EXIT_DAY, EXIT_FORM);

      expect(result).toEqual(expected);
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it.each([
    ["no reason", { lastDay: "2027-03-12" }, { exitReason: "exit_reason_required" }],
    ["a day after today", { exitReason: "retired", lastDay: "2027-03-16" }, { lastDay: "last_day_future" }],
    // Meera joined on 2024-01-15.
    ["a day before the join date", { exitReason: "retired", lastDay: "2024-01-14" }, { lastDay: "last_day_before_join" }],
  ])("a form refusal (%s) runs no update and no log insert, rolls back, and returns the field error", async (_name, input, fieldErrors) => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");
    queueExit(MEERA_ROW);

    const result = await exitEmployee(grant, EXIT_DAY, input);

    expect(result).toEqual({ ok: false, fieldErrors });
    expect(writes()).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it("the only report row loaded is Exited: the exit is saved (B3)", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");
    queueExit(MEERA_ROW, [EXITED_REPORT]);

    const result = await exitEmployee(grant, EXIT_DAY, EXIT_FORM);

    expect(result).toEqual({ ok: true, employeeId: MEERA_ID, changed: true });
    expect(fake.queriesWith(EMPLOYEE_UPDATE)).toHaveLength(1);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(1);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it("a good exit: one update employees that sets the six exit columns and updated_at, then one log insert, and no other table", async () => {
    const grant = await priyasGrantFor(MEERA_ROW, "employee.exit");
    queueExit(MEERA_ROW);

    const result = await exitEmployee(grant, EXIT_DAY, EXIT_FORM);

    expect(result).toEqual({ ok: true, employeeId: MEERA_ID, changed: true });

    // One update: the helper gets the six exit columns, and the statement adds updated_at. The
    // exit date is the last working day HR chose, not the day of the save.
    const updates = fake.queriesWith(EMPLOYEE_UPDATE);
    expect(updates).toHaveLength(1);
    const [update] = updates;
    expect(update.text).toBe("update employees set $1, updated_at = now() where id = $2");
    const helper = update.values[0] as FakeHelper;
    expect(helper.helper.first).toEqual({
      status: "exited",
      exit_date: "2027-03-12",
      exit_reason: "resigned",
      exit_note: "Leaving for a startup",
      demo_login_order: null,
      demo_login_note: null,
    });
    expect(helper.helper.rest.flat()).toEqual([
      "status",
      "exit_date",
      "exit_reason",
      "exit_note",
      "demo_login_order",
      "demo_login_note",
    ]);
    expect(update.values[1]).toBe(MEERA_ID);

    // Exactly one log row, in the same transaction. Meera is on the sign-in list, so the cleared
    // fields are in it. It carries the reason, never the note.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].handle).toBe(fake.transactions[0].handle);
    expect(update.handle).toBe(fake.transactions[0].handle);
    expect(fake.transactions[0].state).toBe("committed");
    expect(logInserts[0].values).toEqual([
      PRIYA_ID,
      "employee.exit",
      "employee",
      MEERA_ID,
      { json: { status: "active", exit_date: null, exit_reason: null, demo_login_order: 2, demo_login_note: "Manager" } },
      { json: { status: "exited", exit_date: "2027-03-12", exit_reason: "resigned", demo_login_order: null, demo_login_note: null } },
    ]);
    expect(JSON.stringify(logInserts[0].values)).not.toContain("Leaving for a startup");

    // The only writes are the update and the log row. No other table is read or written: leave
    // requests, allocations and checklist tasks stay as they are (FR-022).
    expect(writes()).toEqual([update, logInserts[0]]);
    for (const query of fake.queries) {
      const allowed =
        query.text === "select pg_advisory_xact_lock(7002)" ||
        query.text.startsWith("update employees ") ||
        query.text.startsWith("insert into activity_log ");
      if (!allowed) {
        // A read: from employees only, and no other table named anywhere in it.
        expect(query.text).toMatch(/\bfrom employees\b/);
        expect(query.text).not.toMatch(/\b(join|departments|leave_\w+|onboarding_tasks|activity_log)\b/);
      }
    }

    // Every query ran through the one transaction's handle, in order: lock, reads, update, log.
    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
    const order = fake.queries.map((q) => q.text);
    expect(order.indexOf(update.text)).toBeLessThan(order.indexOf(logInserts[0].text));
    expect(order.at(-1)).toBe(logInserts[0].text);
  });
});

// ---------------------------------------------------------------------------------------------
// editOwnContact

// editOwnContact(grant, input): a person changes their own phone and emergency contact, and
// nothing else (contracts/changes.md section 2 "editOwnContact"; data-model.md "employees: what
// each change sets"; tasks T053 and T054). can() allows employee.edit_own_contact on yourself
// only, so each grant here is the signed-in person's own, made through employeeTarget() and
// authorize().

/** Who the signed-in person is, as the session lookup returns them, for one stored row. */
function userFor(row: EmployeeRow): CurrentUser {
  return { id: row.id, fullName: row.full_name, role: row.role, status: row.status, managerId: row.manager_id, directReportCount: 0 };
}

/** The signed-in person's grant for an action on their own record. */
async function ownGrant(row: EmployeeRow, action: Action = "employee.edit_own_contact") {
  mocks.readSessionEmployeeId.mockResolvedValue(row.id);
  mocks.getSessionUser.mockResolvedValue(userFor(row));
  mocks.getEmployeeFacts.mockResolvedValue({ id: row.id, managerId: row.manager_id });
  const target = await employeeTarget(row.id);
  if (!target) throw new Error(`${row.full_name}'s record should be found`);
  const result = await authorize(action, target);
  if (!result.ok) throw new Error(`${row.full_name} should be allowed ${action} on their own record`);
  return result.grant;
}

/** The contact form as it opens, from a stored row. */
function contactFormFor(row: EmployeeRow): Record<string, string> {
  return { phone: row.phone ?? "", emergencyContact: row.emergency_contact ?? "" };
}

/** Priya's stored row: an HR Admin edits her own contact here too. */
const PRIYA_ROW: EmployeeRow = {
  id: PRIYA_ID,
  full_name: "Priya Nair",
  work_email: "priya@example.com",
  job_title: "HR Director",
  department_id: FINANCE_ID,
  manager_id: null,
  role: "hr_admin",
  status: "active",
  join_date: "2023-06-01",
  exit_date: null,
  exit_reason: null,
  exit_note: null,
  phone: "+91 98000 00001",
  emergency_contact: "Raj Nair, +91 98000 00002",
  demo_login_order: 1,
  demo_login_note: "Sees everything",
};

describe("editOwnContact", () => {
  it("a grant for another action throws before any query", async () => {
    const grant = await ownGrant(RAVI_ROW, "employee.view_contact");

    await expect(editOwnContact(grant, { ...contactFormFor(RAVI_ROW), phone: "123" })).rejects.toThrow(
      'A grant for "employee.view_contact" was used where only [employee.edit_own_contact] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("HR's employee.edit grant for the same person is refused too: it is not this action", async () => {
    const grant = await priyasGrantFor(RAVI_ROW, "employee.edit");

    await expect(editOwnContact(grant, { phone: "123" })).rejects.toThrow(
      'A grant for "employee.edit" was used where only [employee.edit_own_contact] is allowed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it("a grant whose target is not an employee throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(RAVI_ID);
    mocks.getSessionUser.mockResolvedValue(userFor(RAVI_ROW));
    // The real can() refuses employee.edit_own_contact on any other kind of target. Here it says
    // yes once, so authorize() makes a real grant whose only fault is its target.
    vi.mocked(can).mockReturnValueOnce(true);
    const result = await authorize("employee.edit_own_contact", { kind: "none" });
    if (!result.ok) throw new Error("authorize() should have made the grant");
    expect(() => assertGrant(result.grant, "employee.edit_own_contact")).not.toThrow();

    await expect(editOwnContact(result.grant, { phone: "123" })).rejects.toThrow(
      'A grant for a "none" target was used where an employee is needed.',
    );

    expect(fake.queries).toHaveLength(0);
    expect(fake.transactions).toHaveLength(0);
  });

  it.each([
    ["a real change", { ...contactFormFor(RAVI_ROW), phone: "+91 90000 11111" }],
    ["no change", contactFormFor(RAVI_ROW)],
    ["a refused input", { ...contactFormFor(RAVI_ROW), phone: "1".repeat(31) }],
  ])("%s: the first query is the people lock, in the transaction", async (_name, input) => {
    const grant = await ownGrant(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);

    await editOwnContact(grant, input);

    expect(fake.transactions).toHaveLength(1);
    const [first] = fake.queries;
    expect(first.text).toBe("select pg_advisory_xact_lock(7002)");
    expect(first.handle).toBe(fake.transactions[0].handle);
    expect(fake.queriesWith(LOCK)).toHaveLength(1);
  });

  it.each([
    ["Ravi", RAVI_ROW],
    ["Priya", PRIYA_ROW],
  ])(
    "the row loaded and updated is the grant's target (%s), even when the input holds another id or employeeId",
    async (_name, row) => {
      const grant = await ownGrant(row);
      fake.queueRows(CURRENT_ROW, [row]);
      // Ids in the input are not fields: they must not choose the person.
      const other = row.id === RAVI_ID ? MEERA_ID : RAVI_ID;
      const input = { ...contactFormFor(row), phone: "+91 90000 11111", id: other, employeeId: other };

      const result = await editOwnContact(grant, input);

      expect(result).toEqual({ ok: true, employeeId: row.id, changed: true });

      // Loaded after the lock, through the transaction, by the grant's id only.
      const loads = fake.queriesWith(CURRENT_ROW);
      expect(loads).toHaveLength(1);
      expect(loads[0].values).toEqual([row.id]);
      expect(loads[0].handle).toBe(fake.transactions[0].handle);
      expect(fake.queries.indexOf(loads[0])).toBe(1);

      // Updated by the same id, and logged against it. The other id appears nowhere.
      const [update] = fake.queriesWith(EMPLOYEE_UPDATE);
      expect(update.values.at(-1)).toBe(row.id);
      const [logInsert] = fake.queriesWith(LOG_INSERT);
      expect(logInsert.values[0]).toBe(row.id);
      expect(logInsert.values[3]).toBe(row.id);
      for (const query of fake.queries) {
        expect(JSON.stringify(query.values)).not.toContain(other);
      }
    },
  );

  it("the update sets only phone, emergency_contact and updated_at, whatever else the input holds", async () => {
    const grant = await ownGrant(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);

    const result = await editOwnContact(grant, {
      phone: "",
      emergencyContact: "Anita Kumar, +91 90000 22222",
      // None of these may reach the update, by field name or by column name.
      fullName: "Someone Else",
      workEmail: "someone@example.com",
      jobTitle: "Chief Executive",
      departmentId: FINANCE_ID,
      managerId: "none",
      role: "hr_admin",
      status: "exited",
      joinDate: "2020-01-01",
      job_title: "Chief Executive",
      role_: "hr_admin",
      manager_id: PRIYA_ID,
      demo_login_order: "1",
      updated_at: "2000-01-01",
    });

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: true });

    const updates = fake.queriesWith(EMPLOYEE_UPDATE);
    expect(updates).toHaveLength(1);
    const [update] = updates;
    expect(update.text).toBe("update employees set $1, updated_at = now() where id = $2");
    const helper = update.values[0] as FakeHelper;
    expect(helper.helper.first).toEqual({ phone: null, emergency_contact: "Anita Kumar, +91 90000 22222" });
    expect(helper.helper.rest.flat()).toEqual(["phone", "emergency_contact"]);
    expect(update.values).toHaveLength(2);
    expect(update.values[1]).toBe(RAVI_ID);
  });

  it("a change: exactly one activity_log insert with employee.edit_own_contact, through one handle, after the update", async () => {
    const grant = await ownGrant(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);

    const result = await editOwnContact(grant, { ...contactFormFor(RAVI_ROW), phone: "+91 90000 11111" });

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: true });

    const [update] = fake.queriesWith(EMPLOYEE_UPDATE);
    const helper = update.values[0] as FakeHelper;
    expect(helper.helper.first).toEqual({ phone: "+91 90000 11111" });
    expect(helper.helper.rest.flat()).toEqual(["phone"]);

    // Exactly one log row: Ravi acted on his own record, with the changed field, old and new.
    const logInserts = fake.queriesWith(LOG_INSERT);
    expect(logInserts).toHaveLength(1);
    expect(logInserts[0].values).toEqual([
      RAVI_ID,
      "employee.edit_own_contact",
      "employee",
      RAVI_ID,
      { json: { phone: "+91 98765 43210" } },
      { json: { phone: "+91 90000 11111" } },
    ]);
    expect(writes()).toEqual([update, logInserts[0]]);

    // Every query ran through the one transaction's handle, in order: lock, read, update, log.
    expect(fake.transactions).toHaveLength(1);
    const handle = fake.transactions[0].handle;
    expect(fake.queries.every((q) => q.handle === handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
    expect(fake.queries.map((q) => q.text)).toEqual([
      "select pg_advisory_xact_lock(7002)",
      fake.queriesWith(CURRENT_ROW)[0].text,
      update.text,
      logInserts[0].text,
    ]);
  });

  it("no change: no update and no activity_log insert, and it says nothing changed", async () => {
    const grant = await ownGrant(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);

    // The same values, with spaces around them, and fields that are not on this form.
    const result = await editOwnContact(grant, {
      phone: ` ${RAVI_ROW.phone} `,
      emergencyContact: "  ",
      jobTitle: "Chief Executive",
      role: "hr_admin",
    });

    expect(result).toEqual({ ok: true, employeeId: RAVI_ID, changed: false });
    expect(writes()).toEqual([]);
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });

  it.each([
    [
      "a phone of 31 characters",
      [RAVI_ROW],
      { ...contactFormFor(RAVI_ROW), phone: "1".repeat(31) },
      { ok: false, fieldErrors: { phone: "phone_too_long" } },
    ],
    [
      "no row for the grant's person",
      [],
      { ...contactFormFor(RAVI_ROW), phone: "+91 90000 11111" },
      { ok: false, fieldErrors: {}, formError: "not_found" },
    ],
    [
      // Amendment B7: the guard saw Ravi Active, but HR exited him before the lock.
      "the row loaded under the lock is Exited",
      [{ ...RAVI_ROW, status: "exited", exit_date: "2026-11-30", demo_login_order: null, demo_login_note: null }],
      { ...contactFormFor(RAVI_ROW), phone: "+91 90000 11111" },
      { ok: false, fieldErrors: {}, formError: "exited_read_only", names: { exited_read_only: { first: "Ravi Kumar" } } },
    ],
  ])(
    "a refusal (%s) runs no update and no activity_log insert, rolls back, and returns the refusal",
    async (_name, rows, input, expected) => {
      const grant = await ownGrant(RAVI_ROW);
      fake.queueRows(CURRENT_ROW, rows);

      const result = await editOwnContact(grant, input);

      expect(result).toEqual(expected);
      expect(writes()).toEqual([]);
      expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
      expect(fake.transactions[0].state).toBe("rolled_back");
    },
  );

  it("any database error reaches the caller, and nothing is kept", async () => {
    const grant = await ownGrant(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);
    fake.failOn(EMPLOYEE_UPDATE, { code: "23514", constraint_name: "employees_phone_length" });

    await expect(
      editOwnContact(grant, { ...contactFormFor(RAVI_ROW), phone: "+91 90000 11111" }),
    ).rejects.toMatchObject({ code: "23514", constraint_name: "employees_phone_length" });
    expect(fake.queriesWith(LOG_INSERT)).toHaveLength(0);
    expect(fake.transactions[0].state).toBe("rolled_back");
  });
});

// 006 Story 10 check 15 (OB-3 red line of 5 Dec 2026): a new hire who saves their own phone and
// emergency contact completes their own open contact-details task in the same transaction, with
// its own log row. The task is found by its template key (owner new_hire, place 6), never by title.
describe("editOwnContact: the new hire's contact-details task", () => {
  const ASHA_ID = "4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f";
  const NOW = "2026-12-05T06:00:00.000Z";
  const CHECKLIST_READ = "from onboarding_tasks where employee_id = $1";
  const TASK_UPDATE = "update onboarding_tasks";

  /** Asha, onboarding, with no contact details yet. */
  const ASHA_ROW: EmployeeRow = {
    ...RAVI_ROW,
    id: ASHA_ID,
    full_name: "Asha Rao",
    work_email: "asha@example.com",
    status: "onboarding",
    join_date: "2026-12-01",
    phone: null,
    emergency_contact: null,
  };
  const FILLED = { phone: "+91 90000 11111", emergencyContact: "Anil Rao, +91 90000 22222" };

  /** Asha's 8 tasks, as the read names its columns; `done` are done by someone. */
  function checklist(done: number[] = []) {
    const owners = ["hr", "it", "it", "manager", "new_hire", "new_hire", "manager", "hr"];
    return owners.map((owner, i) => ({
      id: `00000000-0000-4000-8000-00000000000${i + 1}`,
      owner,
      sortOrder: i + 1,
      doneBy: done.includes(i + 1) ? PRIYA_ID : null,
    }));
  }
  const CONTACT_TASK_ID = "00000000-0000-4000-8000-000000000006";

  it("both fields saved: the contact update, the task done by Asha now, and two log rows, in one transaction", async () => {
    const grant = await ownGrant(ASHA_ROW);
    fake.queueRows(CURRENT_ROW, [ASHA_ROW]);
    fake.queueRows(CHECKLIST_READ, checklist([1, 2]));

    const result = await editOwnContact(grant, FILLED, NOW);

    expect(result).toEqual({ ok: true, employeeId: ASHA_ID, changed: true, contactTask: "done" });
    const [checklistRead] = fake.queriesWith(CHECKLIST_READ);
    expect(checklistRead.values).toEqual([ASHA_ID]);
    const [taskUpdate] = fake.queriesWith(TASK_UPDATE);
    expect(taskUpdate.values).toEqual([ASHA_ID, NOW, CONTACT_TASK_ID]);
    expect(taskUpdate.text).toContain("done_by is null");
    const logs = fake.queriesWith(LOG_INSERT);
    expect(logs.map((q) => q.values.slice(0, 4))).toEqual([
      [ASHA_ID, "employee.edit_own_contact", "employee", ASHA_ID],
      [ASHA_ID, "onboarding.complete_task", "onboarding_task", CONTACT_TASK_ID],
    ]);
    expect(logs[1].values.slice(4)).toEqual([
      { json: { done_by: null, done_at: null } },
      { json: { done_by: ASHA_ID, done_at: NOW } },
    ]);
    // No status change: other tasks are open.
    expect(fake.queriesWith(EMPLOYEE_UPDATE)).toHaveLength(1);
    expect(fake.transactions).toHaveLength(1);
    expect(fake.queries.every((q) => q.handle === fake.transactions[0].handle)).toBe(true);
    expect(fake.transactions[0].state).toBe("committed");
    // The lock first, then Asha, then her checklist.
    expect(fake.queries.slice(0, 3).map((q) => q.text)).toEqual([
      "select pg_advisory_xact_lock(7002)",
      fake.queriesWith(CURRENT_ROW)[0].text,
      checklistRead.text,
    ]);
  });

  it("the last open task: Asha becomes Active in the same transaction, and the log says so", async () => {
    const grant = await ownGrant(ASHA_ROW);
    fake.queueRows(CURRENT_ROW, [ASHA_ROW]);
    fake.queueRows(CHECKLIST_READ, checklist([1, 2, 3, 4, 5, 7, 8]));

    const result = await editOwnContact(grant, FILLED, NOW);

    expect(result).toEqual({ ok: true, employeeId: ASHA_ID, changed: true, contactTask: "all_done" });
    const updates = fake.queriesWith(EMPLOYEE_UPDATE);
    expect(updates).toHaveLength(2);
    expect(updates[1].text).toContain("status = 'active'");
    expect(updates[1].text).toContain("status = 'onboarding'");
    expect(updates[1].values).toEqual([ASHA_ID]);
    const logs = fake.queriesWith(LOG_INSERT);
    expect(logs[1].values.slice(4)).toEqual([
      { json: { done_by: null, done_at: null, employee_status: "onboarding" } },
      { json: { done_by: ASHA_ID, done_at: NOW, employee_status: "active" } },
    ]);
  });

  it("both already filled and nothing changed: Save still completes the open task, with its one log row", async () => {
    const grant = await ownGrant({ ...ASHA_ROW, phone: FILLED.phone, emergency_contact: FILLED.emergencyContact });
    fake.queueRows(CURRENT_ROW, [{ ...ASHA_ROW, phone: FILLED.phone, emergency_contact: FILLED.emergencyContact }]);
    fake.queueRows(CHECKLIST_READ, checklist());

    const result = await editOwnContact(grant, FILLED, NOW);

    expect(result).toEqual({ ok: true, employeeId: ASHA_ID, changed: true, contactTask: "done" });
    expect(fake.queriesWith(EMPLOYEE_UPDATE)).toHaveLength(0);
    expect(fake.queriesWith(TASK_UPDATE)).toHaveLength(1);
    expect(fake.queriesWith(LOG_INSERT).map((q) => q.values[1])).toEqual(["onboarding.complete_task"]);
    expect(fake.transactions[0].state).toBe("committed");
  });

  it.each([
    ["only the phone", { ...FILLED, emergencyContact: "" }, checklist()],
    ["the contact task already done", FILLED, checklist([6])],
    ["no contact task on the checklist", FILLED, checklist().filter((t) => t.sortOrder !== 6)],
  ])("%s: the contact saves, the checklist does not change", async (_what, input, tasks) => {
    const grant = await ownGrant(ASHA_ROW);
    fake.queueRows(CURRENT_ROW, [ASHA_ROW]);
    fake.queueRows(CHECKLIST_READ, tasks);

    const result = await editOwnContact(grant, input, NOW);

    expect(result).toEqual({ ok: true, employeeId: ASHA_ID, changed: true });
    expect(fake.queriesWith(TASK_UPDATE)).toHaveLength(0);
    expect(fake.queriesWith(LOG_INSERT).map((q) => q.values[1])).toEqual(["employee.edit_own_contact"]);
  });

  it("an Active person: their checklist is not read at all", async () => {
    const grant = await ownGrant(RAVI_ROW);
    fake.queueRows(CURRENT_ROW, [RAVI_ROW]);

    await editOwnContact(grant, { phone: "+91 90000 11111", emergencyContact: "Anita Kumar" }, NOW);

    expect(fake.queriesWith(CHECKLIST_READ)).toHaveLength(0);
    expect(fake.queriesWith(TASK_UPDATE)).toHaveLength(0);
  });

  it("a refused input: nothing about the checklist is read or written", async () => {
    const grant = await ownGrant(ASHA_ROW);
    fake.queueRows(CURRENT_ROW, [ASHA_ROW]);

    const result = await editOwnContact(grant, { ...FILLED, phone: "1".repeat(31) }, NOW);

    expect(result).toMatchObject({ ok: false });
    expect(fake.queriesWith(CHECKLIST_READ)).toHaveLength(0);
    expect(writes()).toEqual([]);
  });
});
