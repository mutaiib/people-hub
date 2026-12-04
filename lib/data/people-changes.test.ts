import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertGrant, authorize, employeeTarget } from "@/lib/auth/guard";
import { addEmployee, editEmployee } from "@/lib/data/people-changes";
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
      { ok: false, fieldErrors: {}, formError: "exited_read_only", names: { first: "Ravi Kumar" } },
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
