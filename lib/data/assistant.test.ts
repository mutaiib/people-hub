import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize, employeeTarget, type Grant } from "@/lib/auth/guard";
import { listEmployeeNames, listHolidaysOfYear, listPolicyDocuments } from "@/lib/data/assistant";
import type { Action, CurrentUser } from "@/lib/types";

// The reads the HR assistant uses (contracts/assistant.md §4; tasks T011 and T051).
// listPolicyDocuments(grant): every policy document as { title, text }, ordered by title.
// listHolidaysOfYear(grant, year): that year's holidays as { date, name }, ordered by date.
// listEmployeeNames(grant) (D4): every employee's full name, for the check on an answer only.
// The database client is the fake in tests/helpers/fake-tx.ts. Every grant is a real one from
// authorize(), with the session and the employee lookup mocked as in lib/data/people.test.ts. A cast
// grant and a copy appear only in the two tests that prove they are refused.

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

/** A real grant for an action with no target. */
async function grantFor(action: Action): Promise<Grant> {
  const gate = await authorize(action, { kind: "none" });
  if (!gate.ok) throw new Error(`No grant for ${action}`);
  return gate.grant;
}

/** A real leave.view grant for the signed-in person's own record. */
async function ownLeaveViewGrant(): Promise<Grant> {
  mocks.getEmployeeFacts.mockResolvedValue({ id: priya.id, managerId: null, status: "active" });
  const target = await employeeTarget(priya.id);
  if (!target) throw new Error("No target for Priya");
  const gate = await authorize("leave.view", target);
  if (!gate.ok) throw new Error("No grant for leave.view");
  return gate.grant;
}

/** A real section.view grant for the assistant's section. */
async function sectionViewGrant(): Promise<Grant> {
  const gate = await authorize("section.view", { kind: "section", section: "assistant" });
  if (!gate.ok) throw new Error("No grant for section.view");
  return gate.grant;
}

beforeEach(() => {
  fake.reset();
  mocks.getEmployeeFacts.mockReset();
  mocks.readSessionEmployeeId.mockResolvedValue(priya.id);
  mocks.getSessionUser.mockResolvedValue(priya);
});

describe("listPolicyDocuments", () => {
  it("throws before any query on a grant for assistant.read_holidays", async () => {
    const grant = await grantFor("assistant.read_holidays");

    await expect(listPolicyDocuments(grant)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("throws before any query on a grant for leave.view", async () => {
    const grant = await ownLeaveViewGrant();

    await expect(listPolicyDocuments(grant)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("throws before any query on a grant for section.view", async () => {
    const grant = await sectionViewGrant();

    await expect(listPolicyDocuments(grant)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("runs one query on policy_documents, ordered by title", async () => {
    await listPolicyDocuments(await grantFor("assistant.read_policy"));

    expect(fake.queries).toHaveLength(1);
    const [query] = fake.queries;
    expect(query.text).toContain("from policy_documents");
    expect(query.text).toContain("order by title");
  });

  it("gives each row { title, body } back as { title, text }", async () => {
    fake.queueRows("from policy_documents", [
      { title: "Annual leave", body: "Everyone gets 18 days a year." },
      { title: "Sick leave", body: "Tell your manager on the first day." },
    ]);

    const result = await listPolicyDocuments(await grantFor("assistant.read_policy"));

    expect(result).toEqual([
      { title: "Annual leave", text: "Everyone gets 18 days a year." },
      { title: "Sick leave", text: "Tell your manager on the first day." },
    ]);
  });

  it("gives an empty list when there is no document", async () => {
    expect(await listPolicyDocuments(await grantFor("assistant.read_policy"))).toEqual([]);
  });
});

describe("listHolidaysOfYear", () => {
  it("throws before any query on a grant for assistant.read_policy", async () => {
    const grant = await grantFor("assistant.read_policy");

    await expect(listHolidaysOfYear(grant, 2027)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("runs one query with the year as a parameter, not in the text", async () => {
    await listHolidaysOfYear(await grantFor("assistant.read_holidays"), 2027);

    expect(fake.queries).toHaveLength(1);
    const [query] = fake.queries;
    expect(query.text).toContain("from holidays");
    expect(query.values).toContain("2027");
    expect(query.text).not.toContain("2027");
  });

  it("reads the date as text and orders by date, as listHolidays does", async () => {
    await listHolidaysOfYear(await grantFor("assistant.read_holidays"), 2027);

    const [query] = fake.queries;
    expect(query.text).toContain("holiday_date::text");
    expect(query.text).toContain("order by holiday_date");
  });

  it("gives the rows back as { date, name }, with date a YYYY-MM-DD string", async () => {
    fake.queueRows("from holidays", [
      { date: "2027-01-26", name: "Republic Day" },
      { date: "2027-08-15", name: "Independence Day" },
    ]);

    const result = await listHolidaysOfYear(await grantFor("assistant.read_holidays"), 2027);

    expect(result).toEqual([
      { date: "2027-01-26", name: "Republic Day" },
      { date: "2027-08-15", name: "Independence Day" },
    ]);
    for (const holiday of result) expect(holiday.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("both reads", () => {
  it("throw before any query on a forged grant (a cast object with the right action)", async () => {
    const forgedPolicy = {
      user: priya,
      action: "assistant.read_policy",
      target: { kind: "none" },
    } as unknown as Grant;
    const forgedHolidays = {
      user: priya,
      action: "assistant.read_holidays",
      target: { kind: "none" },
    } as unknown as Grant;

    await expect(listPolicyDocuments(forgedPolicy)).rejects.toThrow(/not made by authorize/);
    await expect(listHolidaysOfYear(forgedHolidays, 2027)).rejects.toThrow(/not made by authorize/);
    expect(fake.queries).toHaveLength(0);
  });

  it("throw before any query on a copy of a real grant", async () => {
    const policyCopy = { ...(await grantFor("assistant.read_policy")) };
    const holidaysCopy = { ...(await grantFor("assistant.read_holidays")) };

    await expect(listPolicyDocuments(policyCopy)).rejects.toThrow(/not made by authorize/);
    await expect(listHolidaysOfYear(holidaysCopy, 2027)).rejects.toThrow(/not made by authorize/);
    expect(fake.queries).toHaveLength(0);
  });

  it("run their queries on the shared client, never through a transaction", async () => {
    await listPolicyDocuments(await grantFor("assistant.read_policy"));
    await listHolidaysOfYear(await grantFor("assistant.read_holidays"), 2027);

    expect(fake.queries).toHaveLength(2);
    expect(fake.transactions).toEqual([]);
    for (const query of fake.queries) expect(query.handle).toBe(fake.sql);
  });
});

// D4 (task T051). Not a tool: only askAction calls it, after the AI's last message, to check that
// an answer names no other employee. It reads full_name and no other column, of every row.
describe("listEmployeeNames (D4)", () => {
  /** The columns of employees other than full_name (supabase/migrations, foundation). */
  const OTHER_COLUMNS = [
    "id",
    "work_email",
    "job_title",
    "department_id",
    "manager_id",
    "role",
    "status",
    "join_date",
    "exit_date",
    "phone",
    "emergency_contact",
    "demo_login_order",
    "demo_login_note",
    "created_at",
    "updated_at",
  ];

  it("throws before any query on a grant for assistant.read_policy", async () => {
    const grant = await grantFor("assistant.read_policy");

    await expect(listEmployeeNames(grant)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("throws before any query on a grant for leave.view", async () => {
    const grant = await ownLeaveViewGrant();

    await expect(listEmployeeNames(grant)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("throws before any query on a grant for section.view", async () => {
    const grant = await sectionViewGrant();

    await expect(listEmployeeNames(grant)).rejects.toThrow(/grant/);
    expect(fake.queries).toHaveLength(0);
  });

  it("runs one query on employees with no values, naming full_name and no other column", async () => {
    await listEmployeeNames(await grantFor("assistant.ask"));

    expect(fake.queries).toHaveLength(1);
    const [query] = fake.queries;
    expect(query.values).toEqual([]);
    expect(query.text).toContain("from employees");
    expect(query.text).toContain("full_name");
    const selected = /^select (.+?) from employees\b/.exec(query.text)?.[1];
    expect(selected).toBe("full_name");
    const words = query.text.split(/[^a-z_]+/);
    for (const column of OTHER_COLUMNS) expect(words).not.toContain(column);
  });

  it("reads every row, whatever the status, ordered by name", async () => {
    await listEmployeeNames(await grantFor("assistant.ask"));

    const [query] = fake.queries;
    expect(query.text).not.toContain("where");
    expect(query.text).toContain("order by full_name");
  });

  it("gives the rows back as plain strings", async () => {
    fake.queueRows("from employees", [
      { full_name: "Arjun Mehta" },
      { full_name: "Kabir Shah" },
      { full_name: "Priya Nair" },
    ]);

    const result = await listEmployeeNames(await grantFor("assistant.ask"));

    expect(result).toEqual(["Arjun Mehta", "Kabir Shah", "Priya Nair"]);
  });

  it("gives an empty list when there is no row", async () => {
    expect(await listEmployeeNames(await grantFor("assistant.ask"))).toEqual([]);
  });

  it("throws before any query on a forged grant (a cast object with the right action)", async () => {
    const forged = { user: priya, action: "assistant.ask", target: { kind: "none" } } as unknown as Grant;

    await expect(listEmployeeNames(forged)).rejects.toThrow(/not made by authorize/);
    expect(fake.queries).toHaveLength(0);
  });

  it("throws before any query on a copy of a real grant", async () => {
    const copy = { ...(await grantFor("assistant.ask")) };

    await expect(listEmployeeNames(copy)).rejects.toThrow(/not made by authorize/);
    expect(fake.queries).toHaveLength(0);
  });

  it("runs its query on the shared client, never through a transaction", async () => {
    await listEmployeeNames(await grantFor("assistant.ask"));

    expect(fake.queries).toHaveLength(1);
    expect(fake.transactions).toEqual([]);
    expect(fake.queries[0].handle).toBe(fake.sql);
  });
});
