import { beforeEach, describe, expect, it, vi } from "vitest";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getMyChecklistProgress } from "@/lib/data/onboarding";
import type { CurrentUser } from "@/lib/types";

// A new hire's own progress for Home (006 Story 11 check 10; task T098 b): "Your first weeks: 5 of 8
// done", and the next task they do themselves. Only the asker's own checklist: the grant is for
// onboarding.view on the asker's own record, and a grant for anyone else's checklist throws before
// any query, even one the guard allows (HR, or a manager for a report). The database client is the
// fake in tests/helpers/fake-tx.ts; the grants are real ones from authorize().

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

const KABIR_ID = "e4f6b8d0-3e5a-4c7d-a9f1-4a6b8c0d2e44";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const TODAY = "2026-12-07";

const kabir: CurrentUser = { id: KABIR_ID, fullName: "Kabir Das", role: "employee", status: "onboarding", managerId: ARJUN_ID, directReportCount: 0 };
const arjun: CurrentUser = { id: ARJUN_ID, fullName: "Arjun Mehta", role: "manager", status: "active", managerId: PRIYA_ID, directReportCount: 1 };
const priya: CurrentUser = { id: PRIYA_ID, fullName: "Priya Nair", role: "hr_admin", status: "active", managerId: null, directReportCount: 1 };

const MANAGERS: Record<string, string | null> = { [KABIR_ID]: ARJUN_ID, [ARJUN_ID]: PRIYA_ID, [PRIYA_ID]: null };

/** `asker`'s real onboarding.view grant on `whose` record. */
async function viewGrant(asker: CurrentUser, whose: string) {
  mocks.readSessionEmployeeId.mockResolvedValue(asker.id);
  mocks.getSessionUser.mockResolvedValue(asker);
  mocks.getEmployeeFacts.mockImplementation(async (id: string) => ({ id, managerId: MANAGERS[id] ?? null, status: "active" }));
  const target = await employeeTarget(whose);
  if (!target) throw new Error("no target");
  const gate = await authorize("onboarding.view", target);
  if (!gate.ok) throw new Error("no grant");
  return gate.grant;
}

function task(title: string, owner: string, sortOrder: number, dueDate: string, done = false) {
  return {
    id: `t-${sortOrder}`,
    employeeId: KABIR_ID,
    title,
    owner,
    sortOrder,
    dueDate,
    doneBy: done ? PRIYA_ID : null,
    doneAt: done ? new Date("2026-12-01T09:00:00Z") : null,
    doneByName: done ? "Priya Nair" : null,
  };
}

/** Kabir's checklist: 8 tasks, 5 done. Open: an HR task due first, then two of his own. */
function queueKabirsChecklist() {
  fake.queueRows("from employees", [{ id: KABIR_ID, fullName: "Kabir Das", joinDate: "2026-12-01", status: "onboarding", managerId: ARJUN_ID }]);
  fake.queueRows("from onboarding_tasks", [
    task("Sign contract", "hr", 1, "2026-12-01", true),
    task("Set up laptop", "it", 2, "2026-12-02", true),
    task("Meet the team", "manager", 3, "2026-12-03", true),
    task("Order a badge", "hr", 4, "2026-12-08"),
    task("Read the leave policy", "new_hire", 5, "2026-12-10"),
    task("Add contact details", "new_hire", 6, "2026-12-09"),
    task("Book training", "manager", 7, "2026-12-04", true),
    task("Pick a buddy", "manager", 8, "2026-12-05", true),
  ]);
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.reset();
});

describe("getMyChecklistProgress", () => {
  it("gives the asker's tasks done, tasks in all, and the next task they do themselves", async () => {
    queueKabirsChecklist();

    const progress = await getMyChecklistProgress(await viewGrant(kabir, KABIR_ID), TODAY);

    // The HR task is due first, but Kabir can't do it: his own next one is the earliest due of his.
    expect(progress).toEqual({ done: 5, total: 8, nextTitle: "Add contact details", nextOverdue: false });
  });

  it("says when the asker's next task is past its due date", async () => {
    queueKabirsChecklist();

    const progress = await getMyChecklistProgress(await viewGrant(kabir, KABIR_ID), "2026-12-10");

    expect(progress).toMatchObject({ nextTitle: "Add contact details", nextOverdue: true });
  });

  it("reads only the asker's own checklist", async () => {
    queueKabirsChecklist();

    await getMyChecklistProgress(await viewGrant(kabir, KABIR_ID), TODAY);

    expect(fake.queries.length).toBeGreaterThan(0);
    for (const query of fake.queries) expect(query.values).toEqual([KABIR_ID]);
  });

  it("with all their own tasks done: no next task, the count still counts every task", async () => {
    fake.queueRows("from employees", [{ id: KABIR_ID, fullName: "Kabir Das", joinDate: "2026-12-01", status: "onboarding", managerId: ARJUN_ID }]);
    fake.queueRows("from onboarding_tasks", [task("Read the leave policy", "new_hire", 5, "2026-12-10", true), task("Order a badge", "hr", 4, "2026-12-08")]);

    await expect(getMyChecklistProgress(await viewGrant(kabir, KABIR_ID), TODAY)).resolves.toEqual({ done: 1, total: 2, nextTitle: null, nextOverdue: false });
  });

  it("no checklist: null, so Home shows no progress", async () => {
    fake.queueRows("from employees", [{ id: PRIYA_ID, fullName: "Priya Nair", joinDate: "2020-01-01", status: "active", managerId: null }]);

    await expect(getMyChecklistProgress(await viewGrant(priya, PRIYA_ID), TODAY)).resolves.toBeNull();
  });

  it.each([
    ["HR, for a new hire's checklist she may open", priya, KABIR_ID],
    ["a manager, for his report's checklist he may open", arjun, KABIR_ID],
  ])("someone else's checklist throws before any query: %s", async (_case, asker, whose) => {
    const grant = await viewGrant(asker, whose);

    await expect(getMyChecklistProgress(grant, TODAY)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });

  it("a grant for another action throws before any query", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(kabir.id);
    mocks.getSessionUser.mockResolvedValue(kabir);
    const gate = await authorize("onboarding.list_my_tasks", { kind: "none" });
    if (!gate.ok) throw new Error("no grant");

    await expect(getMyChecklistProgress(gate.grant, TODAY)).rejects.toThrow();
    expect(fake.queries).toHaveLength(0);
  });
});
