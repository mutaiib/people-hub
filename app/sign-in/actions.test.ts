import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDemoData, signIn, switchUser } from "@/app/sign-in/actions";
import type { Company } from "@/lib/seed/generate";
const realGenerate = (await vi.importActual<typeof import("@/lib/seed/generate")>("@/lib/seed/generate")).generateCompany;
import type { EmployeeStatus } from "@/lib/types";
import { can } from "@/lib/domain/permissions";
import { assertPublicGrant } from "@/lib/auth/guard";

// The sign-in actions (contracts/routes.md "Actions", research.md section 1; T050, phase-us1 R1).
// The session, the sign-in list and redirect() are mocked. checkSignIn is the real one.
// The point: a session is set only after checkSignIn says yes, and Switch user ends it.

const mocks = vi.hoisted(() => {
  // redirect() never returns: it throws this marker, so a test can see where it sent the visitor.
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
    readSessionEmployeeId: vi.fn(),
    listDemoUsers: vi.fn<() => Promise<{ id: string; status: EmployeeStatus }[]>>(),
    getSessionUser: vi.fn(),
    resetSampleData: vi.fn<(grant: unknown, makeCompany: () => Company) => Promise<{ outcome: "done" } | { outcome: "too_soon"; waitSeconds: number }>>(),
    generateCompany: vi.fn(),
  };
});

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

// The real rule, watched, so a test can see each action ask it (006 Story 12 check 18).
vi.mock("@/lib/domain/permissions", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/domain/permissions")>();
  return { ...real, can: vi.fn(real.can) };
});

vi.mock("@/lib/auth/session", () => ({
  setSession: mocks.setSession,
  clearSession: mocks.clearSession,
  readSessionEmployeeId: mocks.readSessionEmployeeId,
}));

vi.mock("@/lib/data/employees", () => ({
  listDemoUsers: mocks.listDemoUsers,
  getSessionUser: mocks.getSessionUser,
}));

// The reset's database work is mocked: no test here touches a database.
vi.mock("@/lib/data/write", () => ({ resetSampleData: mocks.resetSampleData }));

// The real generator, watched, so a test can see whether the reset made the company at all.
vi.mock("@/lib/seed/generate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/seed/generate")>();
  return { ...actual, generateCompany: mocks.generateCompany };
});

/** A stand-in for the database's reset that allows it: it makes the company, as the real one does. */
async function allowReset(_grant: unknown, makeCompany: () => Company): Promise<{ outcome: "done" }> {
  makeCompany();
  return { outcome: "done" };
}

const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
// On the list but Exited (the list query leaves Exited people out; checkSignIn refuses them too).
const EXITED_ID = "f5a7c9e1-4f6b-4d8e-b0a2-5b7c9d1e3f55";
// A UUID that is not on the list.
const UNLISTED_ID = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c66";

const REFUSED = "/sign-in?error=cant_sign_in";

function form(employeeId?: string): FormData {
  const data = new FormData();
  if (employeeId !== undefined) data.set("employeeId", employeeId);
  return data;
}

/** Runs the action and returns where redirect() sent the visitor. */
async function redirectedTo(action: Promise<unknown>): Promise<string> {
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
  vi.resetAllMocks();
  mocks.redirect.mockImplementation(mocks.throwRedirect);
  mocks.generateCompany.mockImplementation(realGenerate);
  mocks.listDemoUsers.mockResolvedValue([
    { id: PRIYA_ID, status: "active" },
    { id: SARA_ID, status: "active" },
    { id: EXITED_ID, status: "exited" },
  ]);
});

describe("signIn", () => {
  it.each([
    ["no employeeId", form()],
    ["an empty employeeId", form("")],
    ["a value that is not a UUID", form("not-a-uuid")],
    ["a UUID that is not on the list", form(UNLISTED_ID)],
    ["an Exited person", form(EXITED_ID)],
  ])("refuses %s: back to the list with the error, and no session", async (_case, data) => {
    await expect(redirectedTo(signIn(data))).resolves.toBe(REFUSED);
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  it("refuses a file sent as employeeId", async () => {
    const data = new FormData();
    data.set("employeeId", new Blob([PRIYA_ID]), "id.txt");
    await expect(redirectedTo(signIn(data))).resolves.toBe(REFUSED);
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  it("signs in a listed person: sets the session for that id, then goes to /", async () => {
    await expect(redirectedTo(signIn(form(SARA_ID)))).resolves.toBe("/");

    expect(mocks.setSession).toHaveBeenCalledTimes(1);
    expect(mocks.setSession).toHaveBeenCalledWith(SARA_ID);
    expect(mocks.setSession.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.redirect.mock.invocationCallOrder[0],
    );
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });
});

describe("switchUser", () => {
  it("with no session: ends it anyway, then goes to /sign-in", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(null);

    await expect(redirectedTo(switchUser())).resolves.toBe("/sign-in");

    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearSession.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.redirect.mock.invocationCallOrder[0],
    );
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  // 006 Story 11 check 5 (task T098 a): the sign-in page can say "Signed out of Priya Nair." It reads
  // who was signed in before it ends the session, and puts only their id in the address. The page
  // shows a name only when that id is on its own sign-in list.
  it("reads who was signed in, ends the session, then goes to /sign-in naming them", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(PRIYA_ID);

    await expect(redirectedTo(switchUser())).resolves.toBe(`/sign-in?notice=signed_out&who=${PRIYA_ID}`);

    expect(mocks.readSessionEmployeeId.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.clearSession.mock.invocationCallOrder[0],
    );
    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.setSession).not.toHaveBeenCalled();
  });

  it("puts nothing but a well-formed id in the address", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue("not-an-id&notice=reset_done");

    await expect(redirectedTo(switchUser())).resolves.toBe("/sign-in");
  });
});

// Reset demo data (006 Story 9 check 1, T061; PRD §5 sign-in line added 5 Dec 2026). Open to
// anyone on the sign-in page, so it takes no grant and needs no session.
describe("resetDemoData", () => {
  // 23:30 on 5 Dec 2026 in India.
  const NOW = new Date("2026-12-05T18:00:00Z");

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("puts back exactly what the seed generator makes today (150 people, India's date)", async () => {
    mocks.resetSampleData.mockImplementation(allowReset);
    await redirectedTo(resetDemoData());

    expect(mocks.resetSampleData).toHaveBeenCalledTimes(1);
    expect(mocks.generateCompany).toHaveBeenCalledTimes(1);
    expect(mocks.resetSampleData.mock.calls[0][1]()).toEqual(realGenerate({ size: 150, today: "2026-12-05" }));
  });

  it("uses India's date when it is already tomorrow there", async () => {
    vi.setSystemTime(new Date("2026-12-05T19:00:00Z")); // 00:30 on the 6th in India
    mocks.resetSampleData.mockImplementation(allowReset);
    await redirectedTo(resetDemoData());

    expect(mocks.resetSampleData.mock.calls[0][1]()).toEqual(realGenerate({ size: 150, today: "2026-12-06" }));
  });

  it("after a reset, goes back to the sign-in page with the notice", async () => {
    mocks.resetSampleData.mockResolvedValue({ outcome: "done" });
    await expect(redirectedTo(resetDemoData())).resolves.toBe("/sign-in?notice=reset_done");
  });

  it("refused within a minute: says how long to wait, and goes nowhere", async () => {
    mocks.resetSampleData.mockResolvedValue({ outcome: "too_soon", waitSeconds: 42 });
    await expect(resetDemoData()).resolves.toEqual({ formError: "too_soon", waitSeconds: 42 });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("refused: never makes or checks the sample company (the expensive part)", async () => {
    // The database's reset refuses before it asks for the company.
    mocks.resetSampleData.mockResolvedValue({ outcome: "too_soon", waitSeconds: 42 });
    await resetDemoData();
    expect(mocks.generateCompany).not.toHaveBeenCalled();
  });

  it("when the sample data fails its checks: says it didn't work, and goes nowhere", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.generateCompany.mockReturnValue({ ...realGenerate({ size: 150, today: "2026-12-05" }), employees: [] });
    mocks.resetSampleData.mockImplementation(allowReset);
    await expect(resetDemoData()).resolves.toEqual({ formError: "failed" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("when the database fails: says it didn't work, and goes nowhere", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.resetSampleData.mockRejectedValue(new Error("connection lost"));
    await expect(resetDemoData()).resolves.toEqual({ formError: "failed" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("never signs anyone in or out", async () => {
    mocks.resetSampleData.mockResolvedValue({ outcome: "done" });
    await redirectedTo(resetDemoData());
    expect(mocks.setSession).not.toHaveBeenCalled();
    expect(mocks.clearSession).not.toHaveBeenCalled();
  });
});

// Every request goes through can() (006 Story 12 check 18; constitution Principle II). The public
// actions ask it too, as a visitor, each for its own action, before they act; a refusal does nothing.
describe("the sign-in actions ask can() first", () => {
  it("signIn asks for session.start before it reads the list or sets a session, and the list read gets that grant", async () => {
    await redirectedTo(signIn(form(SARA_ID)));
    expect(vi.mocked(can)).toHaveBeenCalledWith(null, "session.start", { kind: "none" });
    expect(vi.mocked(can).mock.invocationCallOrder[0]).toBeLessThan(mocks.listDemoUsers.mock.invocationCallOrder[0]);
    const [grant] = mocks.listDemoUsers.mock.calls[0] as unknown as [Parameters<typeof assertPublicGrant>[0]];
    expect(() => assertPublicGrant(grant, "session.start")).not.toThrow();
  });

  it("switchUser asks for session.end before it ends the session", async () => {
    mocks.readSessionEmployeeId.mockResolvedValue(null);
    await redirectedTo(switchUser());
    expect(vi.mocked(can)).toHaveBeenCalledWith(null, "session.end", { kind: "none" });
    expect(vi.mocked(can).mock.invocationCallOrder[0]).toBeLessThan(mocks.clearSession.mock.invocationCallOrder[0]);
  });

  it("resetDemoData asks for demo.reset and hands its grant to the reset", async () => {
    mocks.resetSampleData.mockResolvedValue({ outcome: "done" });
    await redirectedTo(resetDemoData());
    expect(vi.mocked(can)).toHaveBeenCalledWith(null, "demo.reset", { kind: "none" });
    const [grant] = mocks.resetSampleData.mock.calls[0] as unknown as [Parameters<typeof assertPublicGrant>[0]];
    expect(() => assertPublicGrant(grant, "demo.reset")).not.toThrow();
  });

  it("refused by can(): no session, no reset", async () => {
    vi.mocked(can).mockReturnValue(false);
    try {
      await expect(redirectedTo(signIn(form(SARA_ID)))).resolves.toBe(REFUSED);
      expect(mocks.listDemoUsers).not.toHaveBeenCalled();
      expect(mocks.setSession).not.toHaveBeenCalled();

      await expect(redirectedTo(switchUser())).resolves.toBe("/sign-in");
      expect(mocks.clearSession).not.toHaveBeenCalled();

      await expect(resetDemoData()).resolves.toEqual({ formError: "failed" });
      expect(mocks.resetSampleData).not.toHaveBeenCalled();
    } finally {
      vi.mocked(can).mockReset();
    }
  });
});
