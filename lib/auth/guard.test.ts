import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertGrant,
  authorize,
  employeeTarget,
  filterCompletable,
  filterReopenable,
  filterDecidable,
  filterNewHires,
  filterOffWeek,
  filterLeaveViewable,
  getCurrentUser,
  grantedEmployeeId,
  grantedLeaveRequestId,
  grantedTaskId,
  leaveRequestTarget,
  onboardingTaskTarget,
  requireUser,
  type Grant,
} from "@/lib/auth/guard";
import type { Action, CurrentUser, EmployeeStatus, OnboardingOwner, Target } from "@/lib/types";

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
    getOnboardingTaskFacts:
      vi.fn<
        (id: string) => Promise<{
          taskId: string;
          owner: OnboardingOwner;
          employeeId: string;
          managerId: string | null;
          hireStatus?: EmployeeStatus;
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

vi.mock("@/lib/data/onboarding-facts", () => ({
  getOnboardingTaskFacts: mocks.getOnboardingTaskFacts,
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
  directReportCount: 0,
};
const sara: CurrentUser = {
  id: "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33",
  fullName: "Sara Khan",
  role: "employee",
  status: "active",
  managerId: ARJUN_ID,
  directReportCount: 0,
};
const kabir: CurrentUser = {
  id: "e4f6b8d0-3e5a-4c7d-a9f1-4a6b8c0d2e44",
  fullName: "Kabir Das",
  role: "employee",
  status: "onboarding",
  managerId: ARJUN_ID,
  directReportCount: 0,
};
// An Exited person whose cookie is still valid (FR-012).
const exited: CurrentUser = {
  id: "f5a7c9e1-4f6b-4d8e-b0a2-5b7c9d1e3f55",
  fullName: "Exited Person",
  role: "employee",
  status: "exited",
  managerId: ARJUN_ID,
  directReportCount: 0,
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
  directReportCount: 0,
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

// ---------------------------------------------------------------------------------------------
// 004 Onboarding: a grant for one task, and the three list filters (contracts/permissions.md,
// "Guard additions"; T005, T006). Every grant here comes from authorize(), except the forged one.
// ---------------------------------------------------------------------------------------------

/** A new hire with no manager. */
const NO_MANAGER_HIRE_ID = "e5f6a7b8-9c0d-4e1f-8a2b-3c4d5e6f7a10";

/** The 8 checklist tasks of the seed template, in its order (lib/seed/generate.ts). */
const TEMPLATE_OWNERS: OnboardingOwner[] = ["hr", "it", "it", "manager", "new_hire", "new_hire", "manager", "hr"];

type TaskRow = { taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null; label: string };

/** One checklist: 8 tasks for this new hire, with task ids stored in lower case. */
function checklist(who: string, employeeId: string, managerId: string | null, idPrefix: string): TaskRow[] {
  return TEMPLATE_OWNERS.map((owner, index) => ({
    taskId: `${idPrefix}-0000-4000-8000-00000000000${index}`,
    owner,
    employeeId,
    managerId,
    label: `${who} ${owner} ${index}`,
  }));
}

/** Kabir's checklist: his manager is Arjun. */
const kabirsTasks = checklist("Kabir", kabir.id, ARJUN_ID, "7a000000");
/** The checklist of a new hire with no manager. */
const noManagerTasks = checklist("NoManager", NO_MANAGER_HIRE_ID, null, "7b000000");

const kabirsReadPolicyTask = kabirsTasks[4];
const kabirsGoalsTask = kabirsTasks[6];
/** A valid id with no task behind it. */
const UNKNOWN_TASK_ID = "7c000000-0000-4000-8000-000000000009";

/** The facts the database holds for a task: the four fields, as stored. */
function factsOf(row: TaskRow) {
  return { taskId: row.taskId, owner: row.owner, employeeId: row.employeeId, managerId: row.managerId };
}

describe("onboardingTaskTarget", () => {
  it("calls redirect('/sign-in') when there is no user, and looks nothing up", async () => {
    session(null, null);
    expect(onboardingTaskTarget).toBeTypeOf("function");
    await expect(onboardingTaskTarget(kabirsReadPolicyTask.taskId)).rejects.toBeInstanceOf(mocks.RedirectCalled);
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
    expect(mocks.getOnboardingTaskFacts).not.toHaveBeenCalled();
  });

  it.each([
    ["a word", "task"],
    ["an empty string", ""],
    ["a UUID with an extra character", `${kabirsReadPolicyTask.taskId}0`],
    ["a UUID with no dashes", kabirsReadPolicyTask.taskId.replaceAll("-", "")],
    ["text that tries to change the query", `${kabirsReadPolicyTask.taskId}' or '1'='1`],
  ])("returns null for %s, with no lookup", async (_name, id) => {
    signedInAs(priya);
    expect(onboardingTaskTarget).toBeTypeOf("function");
    await expect(onboardingTaskTarget(id)).resolves.toBeNull();
    expect(mocks.getOnboardingTaskFacts).not.toHaveBeenCalled();
  });

  it("returns null for a UUID with no task behind it (or a template row)", async () => {
    signedInAs(priya);
    mocks.getOnboardingTaskFacts.mockResolvedValue(null);
    await expect(onboardingTaskTarget(UNKNOWN_TASK_ID)).resolves.toBeNull();
    expect(mocks.getOnboardingTaskFacts).toHaveBeenCalledWith(UNKNOWN_TASK_ID);
  });

  it("returns the task target with the task, its owner, the new hire and their manager", async () => {
    signedInAs(kabir);
    mocks.getOnboardingTaskFacts.mockResolvedValue(factsOf(kabirsReadPolicyTask));
    await expect(onboardingTaskTarget(kabirsReadPolicyTask.taskId)).resolves.toStrictEqual({
      kind: "onboarding_task",
      taskId: kabirsReadPolicyTask.taskId,
      owner: "new_hire",
      employeeId: kabir.id,
      managerId: ARJUN_ID,
    });
    expect(mocks.getOnboardingTaskFacts).toHaveBeenCalledWith(kabirsReadPolicyTask.taskId);
  });

  it("returns managerId null for a new hire with no manager", async () => {
    signedInAs(priya);
    const task = noManagerTasks[3];
    mocks.getOnboardingTaskFacts.mockResolvedValue(factsOf(task));
    await expect(onboardingTaskTarget(task.taskId)).resolves.toStrictEqual({
      kind: "onboarding_task",
      taskId: task.taskId,
      owner: "manager",
      employeeId: NO_MANAGER_HIRE_ID,
      managerId: null,
    });
  });

  it("gives the ids as stored, not as typed, for a known id typed in upper case (B1)", async () => {
    signedInAs(arjun);
    const typed = kabirsGoalsTask.taskId.toUpperCase();
    expect(typed).not.toBe(kabirsGoalsTask.taskId);
    mocks.getOnboardingTaskFacts.mockResolvedValue(factsOf(kabirsGoalsTask));
    await expect(onboardingTaskTarget(typed)).resolves.toStrictEqual({
      kind: "onboarding_task",
      taskId: kabirsGoalsTask.taskId,
      owner: "manager",
      employeeId: kabir.id,
      managerId: ARJUN_ID,
    });
    expect(mocks.getOnboardingTaskFacts).toHaveBeenCalledWith(typed);
  });
});

describe("a grant for one task", () => {
  /** Kabir's grant to mark his own "Read the leave policy" task, with the target onboardingTaskTarget() gave him. */
  async function kabirsTaskGrant() {
    signedInAs(kabir);
    mocks.getOnboardingTaskFacts.mockResolvedValue(factsOf(kabirsReadPolicyTask));
    const target = await onboardingTaskTarget(kabirsReadPolicyTask.taskId);
    if (!target) throw new Error("Kabir's task should be found");
    const result = await authorize("onboarding.complete_task", target);
    if (!result.ok) throw new Error("Kabir should be allowed to mark his own new hire task");
    return { grant: result.grant, target };
  }

  /** grantedTaskId refuses this grant. It must exist, so a missing function can't pass as a refusal. */
  function expectNoTaskId(grant: Grant, ...allowedActions: Action[]) {
    expect(grantedTaskId).toBeTypeOf("function");
    expect(() => grantedTaskId(grant, ...allowedActions)).toThrow(Error);
  }

  describe("grantedTaskId", () => {
    it("returns the task id from a grant for the right action on a task", async () => {
      const { grant } = await kabirsTaskGrant();
      expect(grantedTaskId(grant, "onboarding.complete_task")).toBe(kabirsReadPolicyTask.taskId);
    });

    it("throws for a grant of another action", async () => {
      const { grant } = await kabirsTaskGrant();
      expectNoTaskId(grant, "onboarding.view");
      expectNoTaskId(grant, "leave.approve", "employee.edit");
      // The same grant passes for its own action, so it failed for the action.
      expect(grantedTaskId(grant, "onboarding.complete_task")).toBe(kabirsReadPolicyTask.taskId);
    });

    it.each([
      [
        "employee (Sara, leave.view of herself)",
        sara,
        "leave.view",
        { kind: "employee", employeeId: sara.id, managerId: ARJUN_ID },
      ],
      [
        "leave_request (Priya, leave.approve of Sara's request)",
        priya,
        "leave.approve",
        { kind: "leave_request", requestId: SARAS_REQUEST_ID, employeeId: sara.id, managerId: ARJUN_ID },
      ],
      ["none (Sara, onboarding.list_my_tasks)", sara, "onboarding.list_my_tasks", { kind: "none" }],
    ] as [string, CurrentUser, Action, Target][])(
      "throws for a grant whose target kind is %s",
      async (_name, person, action, target) => {
        signedInAs(person);
        const result = await authorize(action, target);
        if (!result.ok) throw new Error("This person should be allowed");
        // A real grant for this action: only the target's kind is wrong.
        expect(() => assertGrant(result.grant, action)).not.toThrow();
        expectNoTaskId(result.grant, action);
      },
    );

    // The one grant in this file that authorize() did not make.
    it("throws for a grant forged with a type cast, with a task target", async () => {
      const { grant: real, target } = await kabirsTaskGrant();
      const forged = {
        [Symbol("grant")]: true,
        user: kabir,
        action: "onboarding.complete_task",
        target,
      } as unknown as Grant;
      expectNoTaskId(forged, "onboarding.complete_task");
      // The real one still gives the id, so the forged one failed for being forged.
      expect(grantedTaskId(real, "onboarding.complete_task")).toBe(kabirsReadPolicyTask.taskId);
    });

    it("throws for a copy of a real grant, with a task target", async () => {
      const { grant: real, target } = await kabirsTaskGrant();
      const copy = { ...real };
      expect(copy.target).toEqual(target);
      expectNoTaskId(copy, "onboarding.complete_task");
      expect(grantedTaskId(real, "onboarding.complete_task")).toBe(kabirsReadPolicyTask.taskId);
    });
  });
});

// 003's employeeTarget() gives an Exited person no manager. Phase 4 relies on it for
// onboarding.view (contracts/permissions.md, "Exited people").
describe("employeeTarget (Exited people, onboarding.view)", () => {
  /** Kabir, Exited, still with manager_id pointing at Arjun. */
  const exitedKabirFacts = { id: kabir.id, managerId: ARJUN_ID, status: "exited" as const };

  it("an Exited person's target has managerId null, so onboarding.view refuses their former Manager and allows an HR Admin", async () => {
    signedInAs(arjun);
    mocks.getEmployeeFacts.mockResolvedValue(exitedKabirFacts);
    const arjunsTarget = await employeeTarget(kabir.id);
    expect(arjunsTarget).toStrictEqual({ kind: "employee", employeeId: kabir.id, managerId: null });
    if (!arjunsTarget) throw new Error("Kabir's record should be found");
    expect((await authorize("onboarding.view", arjunsTarget)).ok).toBe(false);

    signedInAs(priya);
    const priyasTarget = await employeeTarget(kabir.id);
    if (!priyasTarget) throw new Error("Kabir's record should be found");
    expect((await authorize("onboarding.view", priyasTarget)).ok).toBe(true);

    // While Kabir is Onboarding, Arjun is allowed, so the status decided the refusal.
    signedInAs(arjun);
    mocks.getEmployeeFacts.mockResolvedValue({ ...exitedKabirFacts, status: "onboarding" });
    const onboardingTarget = await employeeTarget(kabir.id);
    if (!onboardingTarget) throw new Error("Kabir's record should be found");
    expect((await authorize("onboarding.view", onboardingTarget)).ok).toBe(true);
  });
});

// Amendment E2: onboardingTaskTarget() does the same for a task, as leaveRequestTarget() does for a
// request (003 amendment C3). The new hire keeps manager_id in the database, so the target of an
// Exited new hire's task has no manager (contracts/permissions.md, "Exited people"; T042a).
describe("onboardingTaskTarget (Exited people)", () => {
  /** Kabir's task of this owner, Kabir Exited, his manager_id still pointing at Arjun. */
  function exitedKabirsTaskFacts(row: TaskRow = kabirsGoalsTask) {
    return { ...factsOf(row), hireStatus: "exited" as const };
  }

  it("returns managerId null for a task of an Exited new hire who still has a manager", async () => {
    signedInAs(priya);
    mocks.getOnboardingTaskFacts.mockResolvedValue(exitedKabirsTaskFacts());
    const target = await onboardingTaskTarget(kabirsGoalsTask.taskId);
    // Exactly these five fields: no status is put in the target.
    expect(target).toStrictEqual({
      kind: "onboarding_task",
      taskId: kabirsGoalsTask.taskId,
      owner: "manager",
      employeeId: kabir.id,
      managerId: null,
    });
  });

  it.each([["onboarding" as const], ["active" as const]])(
    "returns the manager's id for a task of a new hire who is %s, as before",
    async (status) => {
      signedInAs(priya);
      mocks.getOnboardingTaskFacts.mockResolvedValue({ ...factsOf(kabirsGoalsTask), hireStatus: status });
      await expect(onboardingTaskTarget(kabirsGoalsTask.taskId)).resolves.toStrictEqual({
        kind: "onboarding_task",
        taskId: kabirsGoalsTask.taskId,
        owner: "manager",
        employeeId: kabir.id,
        managerId: ARJUN_ID,
      });
    },
  );

  it("refuses Arjun onboarding.complete_task of his Exited former report's task", async () => {
    signedInAs(arjun);
    mocks.getOnboardingTaskFacts.mockResolvedValue(exitedKabirsTaskFacts());
    const target = await onboardingTaskTarget(kabirsGoalsTask.taskId);
    if (!target) throw new Error("Kabir's task should be found");
    const result = await authorize("onboarding.complete_task", target);
    expect(result.ok).toBe(false);
  });

  it("allows Arjun the same task while the new hire is Onboarding, so the status decided it", async () => {
    signedInAs(arjun);
    mocks.getOnboardingTaskFacts.mockResolvedValue({ ...exitedKabirsTaskFacts(), hireStatus: "onboarding" });
    const target = await onboardingTaskTarget(kabirsGoalsTask.taskId);
    if (!target) throw new Error("Kabir's task should be found");
    const result = await authorize("onboarding.complete_task", target);
    expect(result.ok).toBe(true);
  });

  it.each([
    ["hr", kabirsTasks[0]],
    ["it", kabirsTasks[1]],
    ["manager", kabirsGoalsTask],
  ] as [OnboardingOwner, TaskRow][])(
    "allows Priya onboarding.complete_task of the Exited new hire's %s task (the rule refuses it later, not the guard)",
    async (owner, task) => {
      signedInAs(priya);
      expect(task.owner).toBe(owner);
      mocks.getOnboardingTaskFacts.mockResolvedValue(exitedKabirsTaskFacts(task));
      const target = await onboardingTaskTarget(task.taskId);
      if (!target) throw new Error("Kabir's task should be found");
      const result = await authorize("onboarding.complete_task", target);
      expect(result.ok).toBe(true);
    },
  );

  it("refuses Priya the Exited new hire's new_hire task, as before", async () => {
    signedInAs(priya);
    mocks.getOnboardingTaskFacts.mockResolvedValue(exitedKabirsTaskFacts(kabirsReadPolicyTask));
    const target = await onboardingTaskTarget(kabirsReadPolicyTask.taskId);
    if (!target) throw new Error("Kabir's task should be found");
    const result = await authorize("onboarding.complete_task", target);
    expect(result.ok).toBe(false);
  });
});

/** Rows about one person each, for filterNewHires and filterOffWeek. */
type PersonRow = { employeeId: string; managerId: string | null; label: string };

const kabirsRow: PersonRow = { employeeId: kabir.id, managerId: ARJUN_ID, label: "Kabir (direct report)" };
const sarasPersonRow: PersonRow = { employeeId: sara.id, managerId: ARJUN_ID, label: "Sara (direct report)" };
const arjunsOwnRow: PersonRow = { employeeId: ARJUN_ID, managerId: priya.id, label: "Arjun's own" };
const reportsReportPersonRow: PersonRow = {
  employeeId: REPORTS_REPORT_ID,
  managerId: sara.id,
  label: "report's report",
};
const strangersPersonRow: PersonRow = { employeeId: STRANGER_ID, managerId: OTHER_MANAGER_ID, label: "stranger" };
const priyasOwnRow: PersonRow = { employeeId: priya.id, managerId: null, label: "Priya's own" };
const noManagerPersonRow: PersonRow = { employeeId: NO_MANAGER_HIRE_ID, managerId: null, label: "no manager" };

const allPersonRows = [
  strangersPersonRow,
  kabirsRow,
  priyasOwnRow,
  arjunsOwnRow,
  noManagerPersonRow,
  reportsReportPersonRow,
  sarasPersonRow,
];

// filterLeaveViewable(): whose leave a person may already see (006 Story 10 check 4, "Also off
// then" under an approval row). leave.view decides each row.
describe("filterLeaveViewable", () => {
  it("as Priya (HR Admin), keeps every row", () => {
    expect(filterLeaveViewable(priya, allPersonRows)).toEqual(allPersonRows);
  });

  it("as Arjun (Manager), keeps his direct reports and his own row, and drops the rest", () => {
    expect(filterLeaveViewable(arjun, allPersonRows)).toEqual([kabirsRow, arjunsOwnRow, sarasPersonRow]);
  });

  it("as Sara (Employee), keeps only her own row", () => {
    expect(filterLeaveViewable(sara, allPersonRows)).toEqual([sarasPersonRow]);
  });
});

// filterNewHires(): who is in the Onboarding list. onboarding.view decides each row.
describe("filterNewHires", () => {
  it("as Priya (HR Admin), keeps every row", () => {
    expect(filterNewHires).toBeTypeOf("function");
    expect(filterNewHires(priya, allPersonRows)).toEqual(allPersonRows);
  });

  it("as Arjun (Manager), keeps his direct reports and his own row, and drops the rest", () => {
    expect(filterNewHires).toBeTypeOf("function");
    expect(filterNewHires(arjun, allPersonRows)).toEqual([kabirsRow, arjunsOwnRow, sarasPersonRow]);
  });

  it("as Sara (Employee), keeps only her own row", () => {
    expect(filterNewHires).toBeTypeOf("function");
    expect(filterNewHires(sara, allPersonRows)).toEqual([sarasPersonRow]);
  });

  it("keeps the order of the rows, and the rows themselves", () => {
    expect(filterNewHires).toBeTypeOf("function");
    const reversed = [...allPersonRows].reverse();
    const kept = filterNewHires(arjun, reversed);
    expect(kept.map((row) => row.label)).toEqual(["Sara (direct report)", "Arjun's own", "Kabir (direct report)"]);
    expect(kept[0]).toBe(sarasPersonRow);
  });

  it("gives an empty list for an empty list", () => {
    expect(filterNewHires).toBeTypeOf("function");
    expect(filterNewHires(priya, [])).toEqual([]);
  });
});

// filterCompletable(): "My tasks" and the "Mark as done" buttons. onboarding.complete_task decides
// each row.
describe("filterCompletable", () => {
  const allTaskRows = [...kabirsTasks, ...noManagerTasks];
  const labels = (rows: TaskRow[]) => rows.map((row) => row.label);

  it("as Kabir (the new hire), keeps his two new hire tasks and drops his other six", () => {
    expect(filterCompletable).toBeTypeOf("function");
    expect(labels(filterCompletable(kabir, kabirsTasks))).toEqual(["Kabir new_hire 4", "Kabir new_hire 5"]);
    // And no task of another new hire.
    expect(labels(filterCompletable(kabir, allTaskRows))).toEqual(["Kabir new_hire 4", "Kabir new_hire 5"]);
  });

  it("as Arjun (Kabir's manager), keeps Kabir's two manager tasks only", () => {
    expect(filterCompletable).toBeTypeOf("function");
    expect(labels(filterCompletable(arjun, allTaskRows))).toEqual(["Kabir manager 3", "Kabir manager 6"]);
  });

  it("as Priya (HR Admin), keeps every hr and it task and the manager tasks of a new hire with no manager, and no new hire task of anyone else", () => {
    expect(filterCompletable).toBeTypeOf("function");
    expect(labels(filterCompletable(priya, allTaskRows))).toEqual([
      "Kabir hr 0",
      "Kabir it 1",
      "Kabir it 2",
      "Kabir hr 7",
      "NoManager hr 0",
      "NoManager it 1",
      "NoManager it 2",
      "NoManager manager 3",
      "NoManager manager 6",
      "NoManager hr 7",
    ]);
  });

  it.each([
    ["HR Admin", { ...priya, status: "exited" as const }],
    ["Manager", { ...arjun, status: "exited" as const }],
    ["Employee (the new hire)", { ...kabir, status: "exited" as const }],
  ])("as an Exited %s, keeps nothing", (_role, person) => {
    expect(filterCompletable).toBeTypeOf("function");
    expect(filterCompletable(person, allTaskRows)).toEqual([]);
  });
});

// filterReopenable(): the "Reopen" buttons on done tasks (006 Story 12 check 17).
// onboarding.reopen_task decides each row: an HR Admin every task, anyone else as for marking it.
describe("filterReopenable", () => {
  const allTaskRows = [...kabirsTasks, ...noManagerTasks];
  const labels = (rows: TaskRow[]) => rows.map((row) => row.label);

  it("as Priya (HR Admin), keeps every task, a new hire's own included", () => {
    expect(labels(filterReopenable(priya, allTaskRows))).toEqual(labels(allTaskRows));
  });

  it("as Arjun and as Kabir, keeps the same rows as filterCompletable", () => {
    expect(labels(filterReopenable(arjun, allTaskRows))).toEqual(labels(filterCompletable(arjun, allTaskRows)));
    expect(labels(filterReopenable(kabir, allTaskRows))).toEqual(labels(filterCompletable(kabir, allTaskRows)));
  });

  it("as an Exited HR Admin, keeps nothing", () => {
    expect(filterReopenable({ ...priya, status: "exited" as const }, allTaskRows)).toEqual([]);
  });
});

// filterOffWeek(): who is in "Off this week". leave.view_off_week decides each row.
describe("filterOffWeek", () => {
  it("as Arjun (Manager), keeps his direct reports, and drops his own row and a report's report", () => {
    expect(filterOffWeek).toBeTypeOf("function");
    expect(filterOffWeek(arjun, allPersonRows)).toEqual([kabirsRow, sarasPersonRow]);
  });

  it("as Priya (HR Admin), keeps everyone, herself included", () => {
    expect(filterOffWeek).toBeTypeOf("function");
    expect(filterOffWeek(priya, allPersonRows)).toEqual(allPersonRows);
  });

  it("as Sara (Employee), keeps nothing, not even her own row", () => {
    expect(filterOffWeek).toBeTypeOf("function");
    expect(filterOffWeek(sara, allPersonRows)).toEqual([]);
  });
});
