import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser, requireUser } from "@/lib/auth/guard";
import { generateCompany, type Company } from "@/lib/seed/generate";
import type { CurrentUser } from "@/lib/types";

// Sessions after Reset demo data (006 Story 9 check 1, T061). A reset deletes everyone added in the
// app, but a browser may still hold a signed cookie for one of them. The existing session check
// (getCurrentUser, requireUser) must refuse that person, and keep working for the sample people.
// The employee lookup is a fake built from the generated sample data: no database is touched.

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
  readSessionEmployeeId: vi.fn<() => Promise<string | null>>(),
  getSessionUser: vi.fn<(id: string) => Promise<CurrentUser | null>>(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: mocks.readSessionEmployeeId,
  setSession: vi.fn(),
  clearSession: vi.fn(),
}));
vi.mock("@/lib/data/employees", () => ({
  getSessionUser: mocks.getSessionUser,
  getEmployeeFacts: vi.fn(),
  listDemoUsers: vi.fn(),
}));
vi.mock("@/lib/data/leave-facts", () => ({ getLeaveRequestFacts: vi.fn() }));
vi.mock("@/lib/data/onboarding-facts", () => ({ getOnboardingTaskFacts: vi.fn() }));
// React's cache() hands the function back, so no result is kept from one test to the next.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

/** The employees table right after a reset to this data: getSessionUser reads only it. */
function afterResetTo(company: Company) {
  mocks.getSessionUser.mockImplementation(async (id) => {
    const row = company.employees.find((e) => e.id === id);
    if (!row) return null;
    return {
      id: row.id,
      fullName: row.full_name,
      role: row.role,
      status: row.status,
      managerId: row.manager_id,
      directReportCount: company.employees.filter((e) => e.manager_id === row.id && e.status !== "exited").length,
    };
  });
}

function signedInAs(id: string) {
  mocks.readSessionEmployeeId.mockResolvedValue(id);
}

const firstDay = generateCompany({ size: 150, today: "2026-12-03" });
const resetDay = generateCompany({ size: 150, today: "2026-12-05" });
const signInPeople = (company: Company) =>
  company.employees.filter((e) => e.demo_login_order !== null).map((e) => [e.full_name, e.id] as const);

// A person HR added in the app before the reset: never made by the seed generator.
const ADDED_HIRE_ID = "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c77";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.redirect.mockImplementation((url: string): never => {
    throw new Error(`redirect(${url})`);
  });
  afterResetTo(resetDay);
});

describe("sessions after a reset", () => {
  it("the sample people keep the same ids whatever day the reset runs", () => {
    expect(signInPeople(resetDay)).toEqual(signInPeople(firstDay));
    expect(resetDay.employees.map((e) => e.id)).toEqual(firstDay.employees.map((e) => e.id));
  });

  it("refuses a session for a person added in the app: they no longer exist", async () => {
    expect(resetDay.employees.some((e) => e.id === ADDED_HIRE_ID)).toBe(false);
    signedInAs(ADDED_HIRE_ID);

    await expect(getCurrentUser()).resolves.toBeNull();
    await expect(requireUser()).rejects.toThrow("redirect(/sign-in)");
  });

  it("refuses a session for a sample person the reset puts back as Exited", async () => {
    const exited = resetDay.employees.find((e) => e.status === "exited");
    expect(exited).toBeDefined();
    signedInAs(exited!.id);

    await expect(getCurrentUser()).resolves.toBeNull();
    await expect(requireUser()).rejects.toThrow("redirect(/sign-in)");
  });

  it.each(signInPeople(resetDay))("keeps %s signed in, as the person the reset put back", async (_name, id) => {
    signedInAs(id);
    const user = await requireUser();
    expect(user.id).toBe(id);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
