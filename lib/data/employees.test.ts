import { beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/app/sign-in/actions";
import { listDemoUsers } from "@/lib/data/employees";
import { authorizePublic } from "@/lib/auth/guard";

// listDemoUsers(GRANT): the sign-in list (006 Story 8 check 7; PRD §5 sign-in, line added 5 Dec 2026;
// task T053). The seeded people in their set order, then the people added in the app, known by the
// employee.create row their add wrote to the activity log. Exited people never appear. Signing in as
// an added person sets a session for exactly that person, through the same sign-in action.
// The database client is the fake in tests/helpers/fake-tx.ts; the session and redirect() are mocked.

const { fake } = await vi.hoisted(async () => {
  const { createFakeSql } = await import("@/tests/helpers/fake-tx");
  return { fake: createFakeSql() };
});

const mocks = vi.hoisted(() => {
  class RedirectCalled extends Error {
    constructor(readonly url: string) {
      super(`redirect(${url})`);
    }
  }
  const throwRedirect = (url: string): never => {
    throw new RedirectCalled(url);
  };
  return {
    RedirectCalled,
    throwRedirect,
    redirect: vi.fn(throwRedirect),
    setSession: vi.fn<(employeeId: string) => Promise<void>>(),
    clearSession: vi.fn<() => Promise<void>>(),
  };
});

vi.mock("@/lib/data/db", () => ({ sql: fake.sql }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/auth/session", () => ({
  setSession: mocks.setSession,
  clearSession: mocks.clearSession,
  readSessionEmployeeId: vi.fn(),
}));

// The grant the sign-in page gets from can() (006 Story 12 check 14).
const gate = await authorizePublic("sign_in.view");
if (!gate.ok) throw new Error("sign_in.view should be open to anyone");
const GRANT = gate.grant;

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const HIRE_ID = "7b9d1f3a-5c7e-4a9b-8d1f-3a5c7e9b1d44";
const EARLIER_HIRE_ID = "8c0e2a4b-6d8f-4b0c-9e2a-4b6d8f0c2e55";
const SEEDED_OFF_LIST_ID = "9d1f3b5c-7e9a-4c1d-8f3b-5c7e9a1d3f66";

/** One row as the sign-in query names its columns. */
function row(
  id: string,
  fullName: string,
  fields: { demoLoginOrder?: number | null; addedAt?: string | null; status?: string; note?: string | null } = {},
) {
  return {
    id,
    fullName,
    role: "employee",
    status: fields.status ?? "active",
    demoLoginNote: fields.note ?? null,
    demoLoginOrder: fields.demoLoginOrder ?? null,
    addedAt: fields.addedAt ?? null,
    // The record was written with the add, or before it for a seeded person.
    createdAt: fields.addedAt ?? "2026-11-01T08:00:00.000000Z",
  };
}

const ROWS = [
  row(EARLIER_HIRE_ID, "Mina Ortiz", { status: "active", addedAt: "2026-12-02T09:00:00.000000Z" }),
  row(SARA_ID, "Sara Khan", { demoLoginOrder: 3, note: "Employee" }),
  row(HIRE_ID, "Tomas Reed", { status: "onboarding", addedAt: "2026-12-05T10:00:00.000000Z" }),
  row(PRIYA_ID, "Priya Nair", { demoLoginOrder: 1, note: "HR Admin" }),
  row(ARJUN_ID, "Arjun Mehta", { demoLoginOrder: 2, note: "Manager" }),
  // The query leaves such rows out; if one came back, the list would still leave it out.
  row(SEEDED_OFF_LIST_ID, "Seeded Person"),
];

function form(employeeId: string): FormData {
  const data = new FormData();
  data.set("employeeId", employeeId);
  return data;
}

async function redirectedTo(action: Promise<void>): Promise<string> {
  const error = await action.then(
    () => {
      throw new Error("The action finished without calling redirect()");
    },
    (thrown: unknown) => thrown,
  );
  if (!(error instanceof mocks.RedirectCalled)) throw error;
  return error.url;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.redirect.mockImplementation(mocks.throwRedirect);
  fake.reset();
});

describe("listDemoUsers", () => {
  it("reads who was added in the app from the employee.create rows of the activity log", async () => {
    await listDemoUsers(GRANT);
    const [query] = fake.queries;
    expect(fake.queries).toHaveLength(1);
    expect(query.text).toContain("activity_log");
    expect(query.text).toContain("'employee.create'");
    expect(query.text).toContain("status <> 'exited'");
  });

  it("lists the seeded people in their order, then the people added in the app, newest first", async () => {
    fake.queueRows("employee.create", ROWS);
    const people = await listDemoUsers(GRANT);
    expect(people.map((person) => [person.fullName, person.addedInApp])).toEqual([
      ["Priya Nair", false],
      ["Arjun Mehta", false],
      ["Sara Khan", false],
      ["Tomas Reed", true],
      ["Mina Ortiz", true],
    ]);
  });

  it("keeps each person's note and status for the page and for checkSignIn", async () => {
    fake.queueRows("employee.create", ROWS);
    const [first, , , hire] = await listDemoUsers(GRANT);
    expect(first).toMatchObject({ id: PRIYA_ID, role: "employee", status: "active", demoLoginNote: "HR Admin" });
    expect(hire).toMatchObject({ id: HIRE_ID, status: "onboarding", demoLoginNote: null });
  });
});

describe("signing in as a person added in the app", () => {
  it("sets the session for exactly that person, then goes to /", async () => {
    fake.queueRows("employee.create", ROWS);
    await expect(redirectedTo(signIn(form(HIRE_ID)))).resolves.toBe("/");
    expect(mocks.setSession).toHaveBeenCalledTimes(1);
    expect(mocks.setSession).toHaveBeenCalledWith(HIRE_ID);
  });

  it("refuses a seeded person who was never on the list", async () => {
    fake.queueRows("employee.create", ROWS);
    await expect(redirectedTo(signIn(form(SEEDED_OFF_LIST_ID)))).resolves.toBe("/sign-in?error=cant_sign_in");
    expect(mocks.setSession).not.toHaveBeenCalled();
  });
});
