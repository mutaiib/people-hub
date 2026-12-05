import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize } from "@/lib/auth/guard";
import { listOffThisMonth } from "@/lib/data/home";
import type { CurrentUser } from "@/lib/types";

// listOffThisMonth: the month of leave Home reads for managers and HR.
// The database client is the fake in tests/helpers/fake-tx.ts. The grant is a real one from
// authorize(), with the session and the lookups mocked as lib/data/leave.test.ts does.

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

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";

const priya: CurrentUser = {
  id: PRIYA_ID,
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
  directReportCount: 1,
};
const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: PRIYA_ID,
  directReportCount: 2,
};
const sara: CurrentUser = {
  id: SARA_ID,
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
  directReportCount: 0,
};

async function grantFor(person: CurrentUser, action: "home.view_company" | "leave.list_off_week" = "leave.list_off_week") {
  mocks.readSessionEmployeeId.mockResolvedValue(person.id);
  mocks.getSessionUser.mockResolvedValue(person);
  const gate = await authorize(action, { kind: "none" });
  if (!gate.ok) throw new Error(`No grant for ${person.fullName}`);
  return gate.grant;
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

const KABIR_ID = "d4f6b8c0-3e5a-4c7d-9e9f-4a6b8c0d2e44";
const VIKRAM_ID = "f7a9c1e3-5b7d-4e8f-8a0b-6c8e0f2a4b55";

/** One leave row as the month query names its columns. */
function offRow(overrides: Record<string, unknown>) {
  return {
    employeeId: SARA_ID,
    managerId: ARJUN_ID,
    fullName: "Sara Khan",
    startDate: "2026-12-14",
    endDate: "2026-12-15",
    halfDay: false,
    status: "approved",
    ...overrides,
  };
}

const MONTH_ROWS = [
  offRow({}),
  offRow({ employeeId: KABIR_ID, fullName: "Kabir Das", startDate: "2026-12-15", endDate: "2026-12-15", status: "pending" }),
  offRow({ employeeId: VIKRAM_ID, managerId: PRIYA_ID, fullName: "Vikram Rao", startDate: "2026-12-15", endDate: "2026-12-15" }),
  offRow({ employeeId: ARJUN_ID, managerId: PRIYA_ID, fullName: "Arjun Mehta", startDate: "2026-12-15", endDate: "2026-12-15" }),
];

function namesOn(days: { date: string; people: { fullName: string }[] }[], date: string): string[] {
  return days.find((d) => d.date === date)?.people.map((p) => p.fullName) ?? [];
}

describe("listOffThisMonth", () => {
  it("refuses a grant for another action, before any query", async () => {
    const grant = await grantFor(priya, "home.view_company");
    await expect(listOffThisMonth(grant, "2026-12", "2026-12-05")).rejects.toThrow(/home\.view_company/);
    expect(fake.queries).toHaveLength(0);
  });

  it("gives an employee no grant at all", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(sara.id);
    mocks.getSessionUser.mockResolvedValue(sara);
    const gate = await authorize("leave.list_off_week", { kind: "none" });
    expect(gate.ok).toBe(false);
  });

  it("refuses a month outside this year and next, before any query", async () => {
    const grant = await grantFor(priya, "leave.list_off_week");
    for (const month of ["2025-12", "2028-01", "2026-13", "bad"]) {
      await expect(listOffThisMonth(grant, month, "2026-12-05"), month).rejects.toThrow(/month/i);
    }
    expect(fake.queries).toHaveLength(0);
  });

  it("reads approved and waiting leave of people not Exited that touches the month", async () => {
    await listOffThisMonth(await grantFor(priya, "leave.list_off_week"), "2026-12", "2026-12-05");
    const [query] = fake.queriesWith("from leave_requests");
    expect(query).toBeDefined();
    expect(query.text).toMatch(/r\.status in \('approved', 'pending'\)/);
    expect(query.text).toContain("e.status <> 'exited'");
    expect(query.values).toContain("2026-12-01");
    expect(query.values).toContain("2026-12-31");
  });

  it("reads the same fields as the week and no more: never a type, reason, comment or contact", async () => {
    await listOffThisMonth(await grantFor(priya, "leave.list_off_week"), "2026-12", "2026-12-05");
    const text = fake.queries.map((q) => q.text).join("\n");
    for (const word of ["reason", "decision_comment", "leave_type", "phone", "emergency_contact", "work_email", "*"]) {
      expect(text, word).not.toContain(word);
    }
  });

  it("gives HR the whole company, waiting marked, and the month's holidays", async () => {
    fake.queueRows("from leave_requests", MONTH_ROWS);
    fake.queueRows("from holidays", [{ date: "2026-12-25", name: "Christmas Day" }]);
    const { month, days } = await listOffThisMonth(await grantFor(priya, "leave.list_off_week"), "2026-12", "2026-12-05");
    expect(month).toEqual({ key: "2026-12", start: "2026-12-01", end: "2026-12-31" });
    expect(days).toHaveLength(31);
    expect(namesOn(days, "2026-12-15")).toEqual(["Arjun Mehta", "Kabir Das", "Sara Khan", "Vikram Rao"]);
    expect(days.find((d) => d.date === "2026-12-15")?.people.find((p) => p.fullName === "Kabir Das")?.waiting).toBe(true);
    expect(days.find((d) => d.date === "2026-12-25")?.holiday).toBe("Christmas Day");
  });

  it("gives a manager only their own reports, never themselves", async () => {
    fake.queueRows("from leave_requests", MONTH_ROWS);
    const { days } = await listOffThisMonth(await grantFor(arjun, "leave.list_off_week"), "2026-12", "2026-12-05");
    expect(namesOn(days, "2026-12-15")).toEqual(["Kabir Das", "Sara Khan"]);
    expect(namesOn(days, "2026-12-14")).toEqual(["Sara Khan"]);
  });
});
