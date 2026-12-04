import { beforeEach, describe, expect, it, vi } from "vitest";
import { signIn, switchUser } from "@/app/sign-in/actions";
import type { EmployeeStatus } from "@/lib/types";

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
  };
});

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

vi.mock("@/lib/auth/session", () => ({
  setSession: mocks.setSession,
  clearSession: mocks.clearSession,
  readSessionEmployeeId: mocks.readSessionEmployeeId,
}));

vi.mock("@/lib/data/employees", () => ({
  listDemoUsers: mocks.listDemoUsers,
  getSessionUser: mocks.getSessionUser,
}));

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
  vi.resetAllMocks();
  mocks.redirect.mockImplementation(mocks.throwRedirect);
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
  it("ends the session, then goes to /sign-in", async () => {
    await expect(redirectedTo(switchUser())).resolves.toBe("/sign-in");

    expect(mocks.clearSession).toHaveBeenCalledTimes(1);
    expect(mocks.clearSession.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.redirect.mock.invocationCallOrder[0],
    );
    expect(mocks.setSession).not.toHaveBeenCalled();
  });
});
