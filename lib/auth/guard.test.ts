import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertGrant,
  authorize,
  employeeTarget,
  getCurrentUser,
  grantedEmployeeId,
  requireUser,
  type Grant,
} from "@/lib/auth/guard";
import type { Action, CurrentUser, Target } from "@/lib/types";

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
    getEmployeeFacts: vi.fn<(id: string) => Promise<{ id: string; managerId: string | null } | null>>(),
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

// employeeTarget(): the guard loads whose record it is and who their manager is, before can() is
// asked (contracts/changes.md section 5; tasks T005 and T006).
describe("employeeTarget", () => {
  it("calls redirect('/sign-in') when there is no user, and looks nobody up", async () => {
    session(null, null);
    await expect(employeeTarget(sara.id)).rejects.toBeInstanceOf(mocks.RedirectCalled);
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
    expect(mocks.getEmployeeFacts).not.toHaveBeenCalled();
  });

  it.each([
    ["a word", "sara"],
    ["an empty string", ""],
    ["a UUID with an extra character", `${sara.id}0`],
    ["a UUID with no dashes", sara.id.replaceAll("-", "")],
    ["text that tries to change the query", `${sara.id}' or '1'='1`],
  ])("returns null for %s, with no lookup", async (_name, id) => {
    signedInAs(priya);
    await expect(employeeTarget(id)).resolves.toBeNull();
    expect(mocks.getEmployeeFacts).not.toHaveBeenCalled();
  });

  it("returns null for a UUID with no employee behind it", async () => {
    signedInAs(priya);
    mocks.getEmployeeFacts.mockResolvedValue(null);
    await expect(employeeTarget(UNKNOWN_ID)).resolves.toBeNull();
    expect(mocks.getEmployeeFacts).toHaveBeenCalledWith(UNKNOWN_ID);
  });

  it("returns the employee target with the person's manager", async () => {
    signedInAs(priya);
    mocks.getEmployeeFacts.mockResolvedValue({ id: sara.id, managerId: ARJUN_ID });
    await expect(employeeTarget(sara.id)).resolves.toEqual({
      kind: "employee",
      employeeId: sara.id,
      managerId: ARJUN_ID,
    });
    expect(mocks.getEmployeeFacts).toHaveBeenCalledWith(sara.id);
  });

  it("returns managerId null for a person with no manager", async () => {
    signedInAs(sara);
    mocks.getEmployeeFacts.mockResolvedValue({ id: priya.id, managerId: null });
    await expect(employeeTarget(priya.id)).resolves.toEqual({
      kind: "employee",
      employeeId: priya.id,
      managerId: null,
    });
    expect(mocks.getEmployeeFacts).toHaveBeenCalledWith(priya.id);
  });

  it("gives the id as stored, not as typed, for a known id typed in upper case (B1)", async () => {
    signedInAs(priya);
    const typed = sara.id.toUpperCase();
    mocks.getEmployeeFacts.mockResolvedValue({ id: sara.id, managerId: ARJUN_ID });
    await expect(employeeTarget(typed)).resolves.toEqual({
      kind: "employee",
      employeeId: sara.id,
      managerId: ARJUN_ID,
    });
    expect(mocks.getEmployeeFacts).toHaveBeenCalledWith(typed);
  });
});

// A grant carries the target can() said yes to, so a data function about one person gets the id
// from the grant and from nowhere else (contracts/changes.md section 5; research.md 2a; T066).
describe("a grant carries its target", () => {
  /** Sara's own record, as employeeTarget() loads it. */
  const sarasTarget = { kind: "employee", employeeId: sara.id, managerId: ARJUN_ID } as const;

  /** Sara's grant for her own contact details, with the target employeeTarget() gave her. */
  async function sarasContactGrant() {
    signedInAs(sara);
    mocks.getEmployeeFacts.mockResolvedValue({ id: sara.id, managerId: ARJUN_ID });
    const target = await employeeTarget(sara.id);
    if (!target) throw new Error("Sara's record should be found");
    const result = await authorize("employee.view_contact", target);
    if (!result.ok) throw new Error("Sara should be allowed to see her own contact details");
    return { grant: result.grant, target };
  }

  /** grantedEmployeeId refuses this grant. It must exist, so a missing function can't pass as a refusal. */
  function expectNoId(grant: Grant, ...allowedActions: Action[]) {
    expect(grantedEmployeeId).toBeTypeOf("function");
    expect(() => grantedEmployeeId(grant, ...allowedActions)).toThrow(Error);
  }

  it.each([
    ["a section target (Priya, section.view of activity_log)", priya, "section.view", activityLog],
    ["a none target (Sara, employee.list)", sara, "employee.list", { kind: "none" }],
    ["an employee target (Sara, employee.view_contact of herself)", sara, "employee.view_contact", sarasTarget],
  ] as [string, CurrentUser, Action, Target][])(
    "the grant's target equals the target passed to authorize(): %s",
    async (_name, person, action, target) => {
      signedInAs(person);
      const result = await authorize(action, target);
      if (!result.ok) throw new Error("This person should be allowed");
      expect(result.grant.target).toEqual(target);
    },
  );

  it("is frozen with its target: a new action, target or employee id throws, and nothing changes", async () => {
    const { grant } = await sarasContactGrant();
    expect(grant.target).toEqual(sarasTarget);
    expect(Object.isFrozen(grant)).toBe(true);
    expect(Object.isFrozen(grant.target)).toBe(true);

    // Test files are ES modules, so they run in strict mode: writing to a frozen object throws.
    expect(() => {
      (grant as { action: string }).action = "employee.edit";
    }).toThrow(TypeError);
    expect(() => {
      (grant as { target: Target }).target = { kind: "employee", employeeId: priya.id, managerId: null };
    }).toThrow(TypeError);
    expect(() => {
      (grant.target as { employeeId: string }).employeeId = priya.id;
    }).toThrow(TypeError);

    expect(grant.action).toBe("employee.view_contact");
    expect(grant.target).toEqual(sarasTarget);
  });

  it("keeps its own copy of the target, so changing the caller's target does not change the grant", async () => {
    const { grant, target } = await sarasContactGrant();
    // A copy: the caller's object is left as it was, not frozen.
    expect(Object.isFrozen(target)).toBe(false);

    target.employeeId = priya.id;
    target.managerId = null;

    expect(grant.target).toEqual(sarasTarget);
  });

  describe("grantedEmployeeId", () => {
    it("returns Sara's id from Sara's grant for employee.view_contact on herself, never another id", async () => {
      const { grant } = await sarasContactGrant();
      expect(grantedEmployeeId(grant, "employee.view_contact")).toBe(sara.id);
    });

    it("returns the target's id, not the signed-in person's (Priya's grant for Sara's contact)", async () => {
      signedInAs(priya);
      mocks.getEmployeeFacts.mockResolvedValue({ id: sara.id, managerId: ARJUN_ID });
      const target = await employeeTarget(sara.id);
      if (!target) throw new Error("Sara's record should be found");
      const result = await authorize("employee.view_contact", target);
      if (!result.ok) throw new Error("Priya should be allowed to see Sara's contact details");
      expect(grantedEmployeeId(result.grant, "employee.view_contact")).toBe(sara.id);
    });

    it("returns the id when the grant's action is one of several allowed actions", async () => {
      const { grant } = await sarasContactGrant();
      expect(
        grantedEmployeeId(grant, "employee.edit", "employee.view_contact", "employee.edit_own_contact"),
      ).toBe(sara.id);
    });

    it("throws for a grant of another action", async () => {
      const { grant } = await sarasContactGrant();
      expectNoId(grant, "employee.edit_own_contact");
      expectNoId(grant, "employee.edit", "employee.exit");
      // The same grant passes for its own action, so it failed for the action.
      expect(grantedEmployeeId(grant, "employee.view_contact")).toBe(sara.id);
    });

    it.each([
      ["none (Sara, employee.list)", sara, "employee.list", { kind: "none" }],
      ["section (Priya, section.view of activity_log)", priya, "section.view", activityLog],
      // It holds an employee id, but it is not an employee target.
      [
        "leave_request (Priya, leave.approve of Sara's request)",
        priya,
        "leave.approve",
        { kind: "leave_request", employeeId: sara.id, managerId: ARJUN_ID },
      ],
    ] as [string, CurrentUser, Action, Target][])(
      "throws for a grant whose target kind is %s",
      async (_name, person, action, target) => {
        signedInAs(person);
        const result = await authorize(action, target);
        if (!result.ok) throw new Error("This person should be allowed");
        // A real grant for this action: only the target's kind is wrong.
        expect(() => assertGrant(result.grant, action)).not.toThrow();
        expectNoId(result.grant, action);
      },
    );

    it("throws for a grant forged with a type cast, with an employee target", async () => {
      const { grant: real } = await sarasContactGrant();
      const forged = {
        [Symbol("grant")]: true,
        user: sara,
        action: "employee.view_contact",
        target: sarasTarget,
      } as unknown as Grant;
      expectNoId(forged, "employee.view_contact");
      // The real one still gives the id, so the forged one failed for being forged.
      expect(grantedEmployeeId(real, "employee.view_contact")).toBe(sara.id);
    });

    it("throws for a copy of a real grant, with an employee target", async () => {
      const { grant: real } = await sarasContactGrant();
      const copy = { ...real };
      expect(copy.target).toEqual(sarasTarget);
      expectNoId(copy, "employee.view_contact");
      expect(grantedEmployeeId(real, "employee.view_contact")).toBe(sara.id);
    });
  });
});
