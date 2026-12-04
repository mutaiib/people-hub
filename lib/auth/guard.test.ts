import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertGrant,
  authorize,
  employeeTarget,
  filterDecidable,
  getCurrentUser,
  grantedEmployeeId,
  grantedLeaveRequestId,
  leaveRequestTarget,
  requireUser,
  type Grant,
} from "@/lib/auth/guard";
import type { Action, CurrentUser, EmployeeStatus, Target } from "@/lib/types";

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
    getEmployeeFacts:
      vi.fn<(id: string) => Promise<{ id: string; managerId: string | null; status?: EmployeeStatus } | null>>(),
    listDemoUsers: vi.fn(),
    getLeaveRequestFacts:
      vi.fn<
        (id: string) => Promise<{
          requestId: string;
          employeeId: string;
          managerId: string | null;
          requesterStatus?: EmployeeStatus;
        } | null>
      >(),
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

vi.mock("@/lib/data/leave-facts", () => ({
  getLeaveRequestFacts: mocks.getLeaveRequestFacts,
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

// ---------------------------------------------------------------------------------------------
// 003 Leave: a grant for one request, and Exited people (contracts/permissions.md; T005, T006).
// ---------------------------------------------------------------------------------------------

const arjun: CurrentUser = {
  id: ARJUN_ID,
  fullName: "Arjun Mehta",
  role: "manager",
  status: "active",
  managerId: priya.id,
};

/** Someone who reports to Sara, so a report's report for Arjun. */
const REPORTS_REPORT_ID = "b1c2d3e4-5f6a-4b7c-8d9e-0f1a2b3c4d77";
/** Someone in another team, with another manager. */
const STRANGER_ID = "c2d3e4f5-6a7b-4c8d-9e0f-1a2b3c4d5e88";
const OTHER_MANAGER_ID = "d3e4f5a6-7b8c-4d9e-8f1a-2b3c4d5e6f99";

/** Request ids, stored in lower case. */
const SARAS_REQUEST_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c01";
const ARJUNS_REQUEST_ID = "2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d02";
const REPORTS_REPORT_REQUEST_ID = "3c4d5e6f-7a8b-4c9d-8e1f-2a3b4c5d6e03";
const STRANGERS_REQUEST_ID = "4d5e6f7a-8b9c-4d0e-9f2a-3b4c5d6e7f04";
const PRIYAS_REQUEST_ID = "5e6f7a8b-9c0d-4e1f-8a3b-4c5d6e7f8a05";
/** A valid id with no request behind it. */
const UNKNOWN_REQUEST_ID = "6f7a8b9c-0d1e-4f2a-9b4c-5d6e7f8a9b06";

/** The facts the database holds for Sara's request: she asked, Arjun is her manager. */
const sarasRequestFacts = { requestId: SARAS_REQUEST_ID, employeeId: sara.id, managerId: ARJUN_ID };

describe("leaveRequestTarget", () => {
  it("calls redirect('/sign-in') when there is no user, and looks nothing up", async () => {
    session(null, null);
    await expect(leaveRequestTarget(SARAS_REQUEST_ID)).rejects.toBeInstanceOf(mocks.RedirectCalled);
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
    expect(mocks.getLeaveRequestFacts).not.toHaveBeenCalled();
  });

  it.each([
    ["a word", "request"],
    ["an empty string", ""],
    ["a UUID with an extra character", `${SARAS_REQUEST_ID}0`],
    ["a UUID with no dashes", SARAS_REQUEST_ID.replaceAll("-", "")],
    ["text that tries to change the query", `${SARAS_REQUEST_ID}' or '1'='1`],
  ])("returns null for %s, with no lookup", async (_name, id) => {
    signedInAs(priya);
    await expect(leaveRequestTarget(id)).resolves.toBeNull();
    expect(mocks.getLeaveRequestFacts).not.toHaveBeenCalled();
  });

  it("returns null for a UUID with no request behind it", async () => {
    signedInAs(priya);
    mocks.getLeaveRequestFacts.mockResolvedValue(null);
    await expect(leaveRequestTarget(UNKNOWN_REQUEST_ID)).resolves.toBeNull();
    expect(mocks.getLeaveRequestFacts).toHaveBeenCalledWith(UNKNOWN_REQUEST_ID);
  });

  it("returns the leave request target with the request, the person who asked and their manager", async () => {
    signedInAs(arjun);
    mocks.getLeaveRequestFacts.mockResolvedValue(sarasRequestFacts);
    await expect(leaveRequestTarget(SARAS_REQUEST_ID)).resolves.toEqual({
      kind: "leave_request",
      requestId: SARAS_REQUEST_ID,
      employeeId: sara.id,
      managerId: ARJUN_ID,
    });
    expect(mocks.getLeaveRequestFacts).toHaveBeenCalledWith(SARAS_REQUEST_ID);
  });

  it("returns managerId null when the person who asked has no manager", async () => {
    signedInAs(arjun);
    mocks.getLeaveRequestFacts.mockResolvedValue({
      requestId: PRIYAS_REQUEST_ID,
      employeeId: priya.id,
      managerId: null,
    });
    await expect(leaveRequestTarget(PRIYAS_REQUEST_ID)).resolves.toEqual({
      kind: "leave_request",
      requestId: PRIYAS_REQUEST_ID,
      employeeId: priya.id,
      managerId: null,
    });
  });

  it("gives the ids as stored, not as typed, for a known id typed in upper case (B1)", async () => {
    signedInAs(priya);
    const typed = SARAS_REQUEST_ID.toUpperCase();
    mocks.getLeaveRequestFacts.mockResolvedValue(sarasRequestFacts);
    await expect(leaveRequestTarget(typed)).resolves.toEqual({
      kind: "leave_request",
      requestId: SARAS_REQUEST_ID,
      employeeId: sara.id,
      managerId: ARJUN_ID,
    });
    expect(mocks.getLeaveRequestFacts).toHaveBeenCalledWith(typed);
  });
});

describe("a grant for one leave request", () => {
  /** Arjun's grant to approve Sara's request, with the target leaveRequestTarget() gave him. */
  async function arjunsApproveGrant() {
    signedInAs(arjun);
    mocks.getLeaveRequestFacts.mockResolvedValue(sarasRequestFacts);
    const target = await leaveRequestTarget(SARAS_REQUEST_ID);
    if (!target) throw new Error("Sara's request should be found");
    const result = await authorize("leave.approve", target);
    if (!result.ok) throw new Error("Arjun should be allowed to approve his direct report's request");
    return { grant: result.grant, target };
  }

  /** grantedLeaveRequestId refuses this grant. It must exist, so a missing function can't pass as a refusal. */
  function expectNoRequestId(grant: Grant, ...allowedActions: Action[]) {
    expect(grantedLeaveRequestId).toBeTypeOf("function");
    expect(() => grantedLeaveRequestId(grant, ...allowedActions)).toThrow(Error);
  }

  it("holds a frozen target with the same requestId", async () => {
    const { grant, target } = await arjunsApproveGrant();
    expect(grant.target).toEqual(target);
    expect(Object.isFrozen(grant.target)).toBe(true);
    expect(grant.target.kind === "leave_request" && grant.target.requestId).toBe(SARAS_REQUEST_ID);
    expect(() => {
      (grant.target as { requestId: string }).requestId = STRANGERS_REQUEST_ID;
    }).toThrow(TypeError);
    expect(grant.target.kind === "leave_request" && grant.target.requestId).toBe(SARAS_REQUEST_ID);
  });

  describe("grantedLeaveRequestId", () => {
    it("returns the request id from a grant for the right action on a leave request", async () => {
      const { grant } = await arjunsApproveGrant();
      expect(grantedLeaveRequestId(grant, "leave.approve")).toBe(SARAS_REQUEST_ID);
    });

    it("returns the id when the grant's action is one of several allowed actions", async () => {
      const { grant } = await arjunsApproveGrant();
      expect(grantedLeaveRequestId(grant, "leave.reject", "leave.approve")).toBe(SARAS_REQUEST_ID);
    });

    it("throws for a grant of another action", async () => {
      const { grant } = await arjunsApproveGrant();
      expectNoRequestId(grant, "leave.reject");
      expectNoRequestId(grant, "leave.cancel", "leave.view");
      // The same grant passes for its own action, so it failed for the action.
      expect(grantedLeaveRequestId(grant, "leave.approve")).toBe(SARAS_REQUEST_ID);
    });

    it.each([
      [
        "employee (Sara, leave.view of herself)",
        sara,
        "leave.view",
        { kind: "employee", employeeId: sara.id, managerId: ARJUN_ID },
      ],
      ["none (Priya, leave.list_pending)", priya, "leave.list_pending", { kind: "none" }],
    ] as [string, CurrentUser, Action, Target][])(
      "throws for a grant whose target kind is %s",
      async (_name, person, action, target) => {
        signedInAs(person);
        const result = await authorize(action, target);
        if (!result.ok) throw new Error("This person should be allowed");
        // A real grant for this action: only the target's kind is wrong.
        expect(() => assertGrant(result.grant, action)).not.toThrow();
        expectNoRequestId(result.grant, action);
      },
    );

    it("throws for a grant forged with a type cast, with a leave request target", async () => {
      const { grant: real, target } = await arjunsApproveGrant();
      const forged = {
        [Symbol("grant")]: true,
        user: arjun,
        action: "leave.approve",
        target,
      } as unknown as Grant;
      expectNoRequestId(forged, "leave.approve");
      // The real one still gives the id, so the forged one failed for being forged.
      expect(grantedLeaveRequestId(real, "leave.approve")).toBe(SARAS_REQUEST_ID);
    });

    it("throws for a copy of a real grant, with a leave request target", async () => {
      const { grant: real, target } = await arjunsApproveGrant();
      const copy = { ...real };
      expect(copy.target).toEqual(target);
      expectNoRequestId(copy, "leave.approve");
      expect(grantedLeaveRequestId(real, "leave.approve")).toBe(SARAS_REQUEST_ID);
    });
  });
});

// 002 amendment B3: an Exited person is no longer anyone's direct report. They keep manager_id in
// the database, so employeeTarget() drops it (contracts/permissions.md, "Exited people").
describe("employeeTarget (Exited people)", () => {
  /** Sara, Exited, still with manager_id pointing at Arjun. */
  const exitedSaraFacts = { id: sara.id, managerId: ARJUN_ID, status: "exited" as const };

  it("returns managerId null for an Exited person who still has a manager", async () => {
    signedInAs(priya);
    mocks.getEmployeeFacts.mockResolvedValue(exitedSaraFacts);
    await expect(employeeTarget(sara.id)).resolves.toEqual({
      kind: "employee",
      employeeId: sara.id,
      managerId: null,
    });
  });

  it.each([["active" as const], ["onboarding" as const]])(
    "returns the manager's id for a person who is %s, as before",
    async (status) => {
      signedInAs(priya);
      mocks.getEmployeeFacts.mockResolvedValue({ id: sara.id, managerId: ARJUN_ID, status });
      await expect(employeeTarget(sara.id)).resolves.toEqual({
        kind: "employee",
        employeeId: sara.id,
        managerId: ARJUN_ID,
      });
    },
  );

  it("refuses Arjun leave.view of his Exited former report", async () => {
    signedInAs(arjun);
    mocks.getEmployeeFacts.mockResolvedValue(exitedSaraFacts);
    const target = await employeeTarget(sara.id);
    if (!target) throw new Error("Sara's record should be found");
    const result = await authorize("leave.view", target);
    expect(result.ok).toBe(false);
  });

  it("allows Arjun leave.view of the same person while she is Active, so the status decided it", async () => {
    signedInAs(arjun);
    mocks.getEmployeeFacts.mockResolvedValue({ ...exitedSaraFacts, status: "active" });
    const target = await employeeTarget(sara.id);
    if (!target) throw new Error("Sara's record should be found");
    const result = await authorize("leave.view", target);
    expect(result.ok).toBe(true);
  });

  it("allows Priya leave.view of the Exited person (HR keeps their history readable)", async () => {
    signedInAs(priya);
    mocks.getEmployeeFacts.mockResolvedValue(exitedSaraFacts);
    const target = await employeeTarget(sara.id);
    if (!target) throw new Error("Sara's record should be found");
    const result = await authorize("leave.view", target);
    expect(result.ok).toBe(true);
  });
});

// Amendment C3: leaveRequestTarget() does the same for a request. The requester keeps manager_id
// in the database, so the target of an Exited person's request has no manager
// (contracts/permissions.md, "Exited people"; T061a).
describe("leaveRequestTarget (Exited people)", () => {
  /** Sara's request, Sara Exited, her manager_id still pointing at Arjun. */
  const exitedSarasRequestFacts = { ...sarasRequestFacts, requesterStatus: "exited" as const };

  it("returns managerId null for a request of an Exited person who still has a manager", async () => {
    signedInAs(priya);
    mocks.getLeaveRequestFacts.mockResolvedValue(exitedSarasRequestFacts);
    const target = await leaveRequestTarget(SARAS_REQUEST_ID);
    // Exactly these four fields: no status is put in the target.
    expect(target).toStrictEqual({
      kind: "leave_request",
      requestId: SARAS_REQUEST_ID,
      employeeId: sara.id,
      managerId: null,
    });
  });

  it.each([["active" as const], ["onboarding" as const]])(
    "returns the manager's id for a request of a person who is %s, as before",
    async (status) => {
      signedInAs(priya);
      mocks.getLeaveRequestFacts.mockResolvedValue({ ...sarasRequestFacts, requesterStatus: status });
      await expect(leaveRequestTarget(SARAS_REQUEST_ID)).resolves.toStrictEqual({
        kind: "leave_request",
        requestId: SARAS_REQUEST_ID,
        employeeId: sara.id,
        managerId: ARJUN_ID,
      });
    },
  );

  it.each([["leave.approve" as const], ["leave.reject" as const]])(
    "refuses Arjun %s of his Exited former report's request",
    async (action) => {
      signedInAs(arjun);
      mocks.getLeaveRequestFacts.mockResolvedValue(exitedSarasRequestFacts);
      const target = await leaveRequestTarget(SARAS_REQUEST_ID);
      if (!target) throw new Error("Sara's request should be found");
      const result = await authorize(action, target);
      expect(result.ok).toBe(false);
    },
  );

  it.each([["leave.approve" as const], ["leave.reject" as const]])(
    "allows Arjun %s of the same request while she is Active, so the status decided it",
    async (action) => {
      signedInAs(arjun);
      mocks.getLeaveRequestFacts.mockResolvedValue({ ...exitedSarasRequestFacts, requesterStatus: "active" });
      const target = await leaveRequestTarget(SARAS_REQUEST_ID);
      if (!target) throw new Error("Sara's request should be found");
      const result = await authorize(action, target);
      expect(result.ok).toBe(true);
    },
  );

  it.each([["leave.approve" as const], ["leave.reject" as const]])(
    "allows Priya %s of the Exited person's request (the rule refuses it later, not the guard)",
    async (action) => {
      signedInAs(priya);
      mocks.getLeaveRequestFacts.mockResolvedValue(exitedSarasRequestFacts);
      const target = await leaveRequestTarget(SARAS_REQUEST_ID);
      if (!target) throw new Error("Sara's request should be found");
      const result = await authorize(action, target);
      expect(result.ok).toBe(true);
    },
  );
});

// filterDecidable(): which Pending requests a person sees in Approvals. One rule, leave.approve,
// answers both the list and the button (research.md 3).
describe("filterDecidable", () => {
  type Row = { requestId: string; employeeId: string; managerId: string | null; label: string };

  const sarasRow: Row = { requestId: SARAS_REQUEST_ID, employeeId: sara.id, managerId: ARJUN_ID, label: "direct report" };
  const arjunsRow: Row = { requestId: ARJUNS_REQUEST_ID, employeeId: ARJUN_ID, managerId: priya.id, label: "Arjun's own" };
  const reportsReportRow: Row = {
    requestId: REPORTS_REPORT_REQUEST_ID,
    employeeId: REPORTS_REPORT_ID,
    managerId: sara.id,
    label: "report's report",
  };
  const strangersRow: Row = {
    requestId: STRANGERS_REQUEST_ID,
    employeeId: STRANGER_ID,
    managerId: OTHER_MANAGER_ID,
    label: "stranger",
  };
  const priyasRow: Row = { requestId: PRIYAS_REQUEST_ID, employeeId: priya.id, managerId: null, label: "Priya's own" };
  /** A request of a person with no manager, who is not Priya. */
  const noManagerRow: Row = {
    requestId: UNKNOWN_REQUEST_ID,
    employeeId: OTHER_MANAGER_ID,
    managerId: null,
    label: "no manager",
  };

  const allRows = [strangersRow, sarasRow, priyasRow, arjunsRow, noManagerRow, reportsReportRow];

  it("as Arjun (Manager), keeps only his direct report's row", () => {
    expect(filterDecidable(arjun, [sarasRow, arjunsRow, reportsReportRow, strangersRow])).toEqual([sarasRow]);
  });

  it("as Priya (HR Admin), keeps every row except her own, including one with managerId null", () => {
    expect(filterDecidable(priya, allRows)).toEqual([
      strangersRow,
      sarasRow,
      arjunsRow,
      noManagerRow,
      reportsReportRow,
    ]);
  });

  it("as Sara (Employee), keeps nothing, not even her own row", () => {
    expect(filterDecidable(sara, allRows)).toEqual([]);
  });

  it.each([
    ["HR Admin", { ...priya, status: "exited" as const }],
    ["Manager", { ...arjun, status: "exited" as const }],
    ["Employee", { ...sara, status: "exited" as const }],
  ])("as an Exited %s, keeps nothing", (_role, person) => {
    expect(filterDecidable(person, allRows)).toEqual([]);
  });

  it("keeps the order of the rows, and the rows themselves", () => {
    const reversed = [...allRows].reverse();
    const kept = filterDecidable(priya, reversed);
    expect(kept.map((row) => row.label)).toEqual([
      "report's report",
      "no manager",
      "Arjun's own",
      "direct report",
      "stranger",
    ]);
    expect(kept[0]).toBe(reportsReportRow);
  });

  it("does not change the rows it is given", () => {
    const rows = [sarasRow, strangersRow];
    filterDecidable(arjun, rows);
    expect(rows).toEqual([sarasRow, strangersRow]);
  });
});
