import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertPublicGrant, authorizePublic, type PublicGrant } from "@/lib/auth/guard";
import { can } from "@/lib/domain/permissions";

// The public actions through the guard (006 Story 12 check 14; constitution Principle II). The
// sign-in page, signing in and out, Reset demo data and the status page are open to anyone, and
// still ask can() first, like every other request. They ask as a visitor (null): the answer never
// depends on who is signed in, so no session or database is read to give it.

const mocks = vi.hoisted(() => ({
  readSessionEmployeeId: vi.fn(),
  getSessionUser: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ readSessionEmployeeId: mocks.readSessionEmployeeId }));
vi.mock("@/lib/data/employees", () => ({ getSessionUser: mocks.getSessionUser, getEmployeeFacts: vi.fn() }));
vi.mock("@/lib/data/leave-facts", () => ({ getLeaveRequestFacts: vi.fn() }));
vi.mock("@/lib/data/onboarding-facts", () => ({ getOnboardingTaskFacts: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/domain/permissions", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/domain/permissions")>();
  return { ...real, can: vi.fn(real.can) };
});
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

beforeEach(() => vi.clearAllMocks());

describe("authorizePublic", () => {
  it.each(["sign_in.view", "session.start", "session.end", "demo.reset", "status.read"] as const)(
    "asks can() as a visitor for %s, on no record, and gives a grant for it",
    async (action) => {
      const result = await authorizePublic(action);

      expect(vi.mocked(can)).toHaveBeenCalledWith(null, action, { kind: "none" });
      expect(result.ok).toBe(true);
      if (result.ok) expect(() => assertPublicGrant(result.grant, action)).not.toThrow();
      // No session and no database read decide it.
      expect(mocks.readSessionEmployeeId).not.toHaveBeenCalled();
      expect(mocks.getSessionUser).not.toHaveBeenCalled();
    },
  );

  it("refuses when can() says no, and gives no grant", async () => {
    vi.mocked(can).mockReturnValueOnce(false);
    expect(await authorizePublic("demo.reset")).toEqual({ ok: false });
  });
});

describe("assertPublicGrant", () => {
  it("throws for a grant for another action", async () => {
    const result = await authorizePublic("status.read");
    if (!result.ok) throw new Error("status.read should be allowed");
    expect(() => assertPublicGrant(result.grant, "demo.reset")).toThrow(
      'A grant for "status.read" was used where only [demo.reset] is allowed.',
    );
  });

  it("throws for a grant authorizePublic did not make", () => {
    const forged = Object.freeze({ action: "demo.reset", target: { kind: "none" } }) as unknown as PublicGrant;
    expect(() => assertPublicGrant(forged, "demo.reset")).toThrow("This grant was not made by authorizePublic().");
  });
});
