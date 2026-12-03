import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertGrant, authorize, getCurrentUser, requireUser, type Grant } from "@/lib/auth/guard";
import type { CurrentUser } from "@/lib/types";

// The guard (research.md section 3; tasks T024 and T025). The session and the employee lookup are
// mocked, so no test reads a cookie, a setting or the database. can() is the real one.
// People are the sign-in users from data-model.md.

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
    readSessionEmployeeId: vi.fn<() => Promise<string | null>>(),
    setSession: vi.fn<(employeeId: string) => Promise<void>>(),
    clearSession: vi.fn<() => Promise<void>>(),
    getSessionUser: vi.fn<(id: string) => Promise<CurrentUser | null>>(),
    listDemoUsers: vi.fn(),
  };
});

vi.mock("@/lib/auth/session", () => ({
  readSessionEmployeeId: mocks.readSessionEmployeeId,
  setSession: mocks.setSession,
  clearSession: mocks.clearSession,
}));

vi.mock("@/lib/data/employees", () => ({
  getSessionUser: mocks.getSessionUser,
  listDemoUsers: mocks.listDemoUsers,
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

// React's cache() shares a result within one server request. Here it hands the function back
// unchanged, so no result is kept from one test to the next.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => fn,
}));

const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";

const priya: CurrentUser = {
  id: "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11",
  fullName: "Priya Nair",
  role: "hr_admin",
  status: "active",
  managerId: null,
};
const sara: CurrentUser = {
  id: "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33",
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
};
const kabir: CurrentUser = {
  id: "e4f6b8d0-3e5a-4c7d-a9f1-4a6b8c0d2e44",
  fullName: "Kabir Das",
  role: "employee",
  status: "onboarding",
  managerId: ARJUN_ID,
};
// An Exited person whose cookie is still valid (FR-012).
const exited: CurrentUser = {
  id: "f5a7c9e1-4f6b-4d8e-b0a2-5b7c9d1e3f55",
  fullName: "Exited Person",
  role: "employee",
  status: "exited",
  managerId: ARJUN_ID,
};
// A valid id with no employee behind it.
const UNKNOWN_ID = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c66";

const activityLog = { kind: "section", section: "activity_log" } as const;

/** The cookie holds this id (or there is no cookie), and the lookup finds this person (or no one). */
function session(id: string | null, person: CurrentUser | null) {
  mocks.readSessionEmployeeId.mockResolvedValue(id);
  mocks.getSessionUser.mockResolvedValue(person);
}

function signedInAs(person: CurrentUser) {
  session(person.id, person);
}

/** A grant for section.view of activity_log, made the only way there is: through authorize(). */
async function priyasGrant() {
  signedInAs(priya);
  const result = await authorize("section.view", activityLog);
  if (!result.ok) throw new Error("Priya should be allowed to view the activity log");
  return result.grant;
}

beforeEach(() => {
  // No answer or call is left over from an earlier test.
  vi.resetAllMocks();
  mocks.redirect.mockImplementation(mocks.throwRedirect);
});

describe("getCurrentUser", () => {
  it("returns null when there is no session cookie", async () => {
    session(null, priya);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("returns null when the cookie's id has no employee", async () => {
    session(UNKNOWN_ID, null);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(mocks.getSessionUser).toHaveBeenCalledWith(UNKNOWN_ID);
  });

  it("returns null for an Exited employee", async () => {
    signedInAs(exited);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(mocks.getSessionUser).toHaveBeenCalledWith(exited.id);
  });

  it.each([
    ["Sara (Active)", sara],
    ["Kabir (Onboarding)", kabir],
  ])("returns the person for %s", async (_name, person) => {
    signedInAs(person);
    await expect(getCurrentUser()).resolves.toEqual(person);
    expect(mocks.getSessionUser).toHaveBeenCalledWith(person.id);
  });
});

describe("requireUser", () => {
  it("calls redirect('/sign-in') when there is no user", async () => {
    session(null, null);
    await expect(requireUser()).rejects.toBeInstanceOf(mocks.RedirectCalled);
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("calls redirect('/sign-in') for an Exited employee", async () => {
    signedInAs(exited);
    await expect(requireUser()).rejects.toBeInstanceOf(mocks.RedirectCalled);
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("returns the user when someone is signed in", async () => {
    signedInAs(sara);
    await expect(requireUser()).resolves.toEqual(sara);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("authorize", () => {
  it("calls redirect('/sign-in') when there is no user", async () => {
    session(null, null);
    await expect(authorize("section.view", activityLog)).rejects.toBeInstanceOf(
      mocks.RedirectCalled,
    );
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("returns ok: false when can() refuses (Sara, section.view of activity_log)", async () => {
    signedInAs(sara);
    const result = await authorize("section.view", activityLog);
    expect(result.ok).toBe(false);
    expect(result.user).toEqual(sara);
    expect((result as { grant?: unknown }).grant).toBeUndefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("returns ok: true with a grant when can() allows (Priya, section.view of activity_log)", async () => {
    signedInAs(priya);
    const result = await authorize("section.view", activityLog);
    expect(result.ok).toBe(true);
    expect(result.user).toEqual(priya);
    if (!result.ok) return;
    expect(result.grant).toBeDefined();
    expect(result.grant.user).toEqual(priya);
    expect(result.grant.action).toBe("section.view");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("decides by the target, not only by the person (Sara, section.view of home)", async () => {
    signedInAs(sara);
    const result = await authorize("section.view", { kind: "section", section: "home" });
    expect(result.ok).toBe(true);
  });
});

describe("assertGrant", () => {
  it("passes for a grant of the right action", async () => {
    const grant = await priyasGrant();
    expect(() => assertGrant(grant, "section.view")).not.toThrow();
  });

  it("passes when the grant's action is one of several allowed actions", async () => {
    const grant = await priyasGrant();
    expect(() => assertGrant(grant, "activity_log.view", "section.view")).not.toThrow();
  });

  it("throws for a grant of another action", async () => {
    const grant = await priyasGrant();
    expect(() => assertGrant(grant, "activity_log.view")).toThrow();
  });

  it("throws when none of several allowed actions is the grant's action", async () => {
    const grant = await priyasGrant();
    expect(() => assertGrant(grant, "activity_log.view", "employee.edit")).toThrow();
  });

  // The brand type stops accidents at compile time; a cast gets past it. So assertGrant also checks
  // at run time that authorize() made this very object (T050).
  it("throws for a grant forged with a type cast", async () => {
    const real = await priyasGrant();
    const forged = { [Symbol("grant")]: true, user: priya, action: "section.view" } as unknown as Grant;
    expect(() => assertGrant(forged, "section.view")).toThrow();
    // The real one still passes, so the forged one failed for being forged.
    expect(() => assertGrant(real, "section.view")).not.toThrow();
  });

  it("throws for a copy of a real grant", async () => {
    const copy = { ...(await priyasGrant()) };
    expect(() => assertGrant(copy, "section.view")).toThrow();
  });

  it("throws for something that is not a grant at all", () => {
    expect(() => assertGrant(undefined as unknown as Grant, "section.view")).toThrow();
  });
});

describe("a grant cannot be changed after authorize() makes it (T050)", () => {
  it("is frozen, and so is the user it carries", async () => {
    const grant = await priyasGrant();
    expect(Object.isFrozen(grant)).toBe(true);
    expect(Object.isFrozen(grant.user)).toBe(true);
  });

  it("refuses a new action or a new role", async () => {
    const grant = await priyasGrant();
    // Test files are ES modules, so they run in strict mode: writing to a frozen object throws.
    expect(() => {
      (grant as { action: string }).action = "employee.edit";
    }).toThrow(TypeError);
    expect(() => {
      (grant.user as { role: string }).role = "employee";
    }).toThrow(TypeError);
    expect(grant.action).toBe("section.view");
    expect(grant.user.role).toBe("hr_admin");
  });

  // getCurrentUser() is shared across one request, and every later authorize() in it asks can()
  // about that same person. So the person it hands out cannot be changed either.
  it("the signed-in person is a frozen copy, so a change cannot alter a later decision", async () => {
    const person: CurrentUser = { ...sara };
    signedInAs(person);

    const user = await getCurrentUser();
    expect(user).toEqual(sara);
    expect(Object.isFrozen(user)).toBe(true);
    // A copy: the object the lookup gave back is left as it was.
    expect(Object.isFrozen(person)).toBe(false);

    const result = await authorize("section.view", { kind: "section", section: "home" });
    expect(Object.isFrozen(result.user)).toBe(true);
    expect(() => {
      (result.user as { role: string }).role = "hr_admin";
    }).toThrow(TypeError);
  });

  it("keeps its own copy of the user, so a change to the request's user does not reach it", async () => {
    const person: CurrentUser = { ...sara };
    signedInAs(person);
    const result = await authorize("section.view", { kind: "section", section: "home" });
    if (!result.ok) throw new Error("Sara should be allowed to view home");

    person.role = "hr_admin";
    person.status = "exited";

    expect(result.grant.user.role).toBe("employee");
    expect(result.grant.user.status).toBe("active");
  });
});
