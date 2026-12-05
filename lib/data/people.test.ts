import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { listDepartmentCounts, listDirectory } from "@/lib/data/people";
import type { Action, CurrentUser } from "@/lib/types";

// listDirectory(grant, filter): at most the first 50 people who match, and how many match in all,
// from one query. listDepartmentCounts(grant): every department with its number of people
// (002 contracts/changes.md section 4, amendments B11 and B12; tasks T071, T073). The database client
// is the fake in tests/helpers/fake-tx.ts. The grant is a real one from authorize(), with the session
// and the employee lookup mocked as in lib/data/people-changes.test.ts.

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

const priya: CurrentUser = {
  id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11",
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 0,
};

const NO_FILTER = { q: null, departmentId: null, status: null };

async function grantFor(action: Action) {
  const gate = await authorize(action, { kind: "none" });
  if (!gate.ok) throw new Error(`No grant for ${action}`);
  return gate.grant;
}

/** A row as the query gives it, with the count of everyone who matches on it. */
function row(fullName: string, total: number | string) {
  return {
    id: `id-of-${fullName}`,
    fullName,
    jobTitle: "Engineer",
    status: "active",
    departmentName: "Engineering",
    managerId: null,
    managerName: null,
    total,
  };
}

beforeEach(() => {
  fake.reset();
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
});

describe("listDirectory (amendment B11)", () => {
  it("runs one query", async () => {
    await listDirectory(await grantFor("employee.list"), NO_FILTER);

    expect(fake.queries).toHaveLength(1);
  });

  it("counts everyone who matches and cuts at 50 in that query", async () => {
    await listDirectory(await grantFor("employee.list"), NO_FILTER);

    const [query] = fake.queries;
    expect(query.text).toContain("count(*) over");
    expect(query.text).toContain("limit");
    expect(query.values).toContain(50);
  });

  it("gives back the rows and the total, with no total on a row", async () => {
    fake.queueRows("from employees e", [row("Asha", 250), row("Bala", 250), row("Chitra", 250)]);

    const result = await listDirectory(await grantFor("employee.list"), NO_FILTER);

    expect(result.total).toBe(250);
    expect(result.rows).toHaveLength(3);
    expect(result.rows.map((r) => r.fullName)).toEqual(["Asha", "Bala", "Chitra"]);
    for (const r of result.rows) expect(r).not.toHaveProperty("total");
  });

  it("gives the total as a number when the database gives it as text", async () => {
    fake.queueRows("from employees e", [row("Asha", "250")]);

    const result = await listDirectory(await grantFor("employee.list"), NO_FILTER);

    expect(result.total).toBe(250);
  });

  it("gives no rows and a total of 0 when nobody matches", async () => {
    const result = await listDirectory(await grantFor("employee.list"), NO_FILTER);

    expect(result).toEqual({ rows: [], total: 0 });
  });

  it("throws before any query on a grant for another action", async () => {
    const grant = await grantFor("employee.create");

    await expect(listDirectory(grant, NO_FILTER)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });
});

describe("listDepartmentCounts (amendment B12)", () => {
  it("runs one query", async () => {
    await listDepartmentCounts(await grantFor("employee.list"));

    expect(fake.queries).toHaveLength(1);
  });

  it("groups by department and counts Onboarding and Active people only", async () => {
    await listDepartmentCounts(await grantFor("employee.list"));

    const [query] = fake.queries;
    expect(query.text).toContain("group by");
    expect(query.text).toContain("'onboarding'");
    expect(query.text).toContain("'active'");
  });

  it("gives counts as numbers, in the order given", async () => {
    fake.queueRows("from departments", [
      { id: "d1", name: "Engineering", count: "39" },
      { id: "d2", name: "Finance", count: "19" },
    ]);

    const result = await listDepartmentCounts(await grantFor("employee.list"));

    expect(result).toEqual([
      { id: "d1", name: "Engineering", count: 39 },
      { id: "d2", name: "Finance", count: 19 },
    ]);
  });

  it("keeps a department with nobody", async () => {
    fake.queueRows("from departments", [{ id: "d1", name: "Legal", count: "0" }]);

    const result = await listDepartmentCounts(await grantFor("employee.list"));

    expect(result).toEqual([{ id: "d1", name: "Legal", count: 0 }]);
  });

  it("gives an empty list for no rows", async () => {
    expect(await listDepartmentCounts(await grantFor("employee.list"))).toEqual([]);
  });

  it("throws before any query on a grant for another action", async () => {
    const grant = await grantFor("employee.create");

    await expect(listDepartmentCounts(grant)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });
});
