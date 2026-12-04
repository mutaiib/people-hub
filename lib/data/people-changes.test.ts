import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { addEmployee } from "@/lib/data/people-changes";
import type { FakeHelper } from "@/tests/helpers/fake-tx";
import type { Action, CurrentUser } from "@/lib/types";

// addEmployee(grant, input): HR adds a person, with their onboarding checklist and one log row, in
// one transaction (contracts/changes.md section 2 "addEmployee"; tasks T032 and T033). The database
// client is the fake in tests/helpers/fake-tx.ts, so no test reaches a database. The grant is a
// real one from authorize(), with the session and the employee lookup mocked as in
// lib/auth/guard.test.ts (contracts/changes.md section 5, "Grants in tests").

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
