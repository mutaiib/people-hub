import { beforeEach, describe, expect, it, vi } from "vitest";
import { addEmployeeAction, editOwnContactAction, moveReportsAction, type FormState } from "@/app/(app)/people/actions";
import type { Grant } from "@/lib/auth/guard";

// Add employee's server action (006 spec R-1 and Story 1 check 1; plan task T018).
// addEmployeeAction asks the guard for employee.create first, then calls addEmployee once with the
// grant it got. On success it lands HR on the new hire's onboarding checklist with the "added"
// notice. A refusal gives back the typed values and does not redirect.
//
// The guard is mocked (authorize, employeeTarget), as in app/(app)/assistant/actions.test.ts, and
// so are the people changes, the settings, and Next's redirect and revalidatePath. So the grant
// in this file is a stand-in object: addEmployee is mocked, so nothing checks it.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  employeeTarget: vi.fn(),
  addEmployee: vi.fn(),
  editEmployee: vi.fn(),
  editOwnContact: vi.fn(),
  exitEmployee: vi.fn(),
  moveReports: vi.fn(),
  getConfig: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({
  authorize: mocks.authorize,
  employeeTarget: mocks.employeeTarget,
}));
vi.mock("@/lib/data/people-changes", () => ({
  addEmployee: mocks.addEmployee,
  editEmployee: mocks.editEmployee,
  editOwnContact: mocks.editOwnContact,
  exitEmployee: mocks.exitEmployee,
  moveReports: mocks.moveReports,
}));
vi.mock("@/lib/config", () => ({ getConfig: mocks.getConfig }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const HR_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const NEW_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";

const HR_USER = { id: HR_ID, fullName: "Priya Nair", role: "hr_admin", status: "active", managerId: null };

/** A stand-in grant: only a label, because nothing in this file checks it. */
const GRANT = { standIn: "employee.create" } as unknown as Grant;

const EMPTY: FormState = { values: {}, fieldErrors: {} };

/** The seven fields on the add form, as HR typed them. */
const TYPED = {
  fullName: "Kavya Rao",
  workEmail: "kavya.rao@example.com",
  jobTitle: "Designer",
  departmentId: "d1",
  managerId: "m1",
  role: "employee",
  joinDate: "2026-12-07",
};

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.append(name, value);
  return data;
}

/** What redirect(url) throws, as Next's does: a redirect works by throwing. */
function redirectError(url: string): Error {
  return Object.assign(new Error("NEXT_REDIRECT"), { digest: `NEXT_REDIRECT;replace;${url};307;` });
}

/** Runs the action and reports whether it returned or threw. */
async function run(formData: FormData): Promise<{ returned: FormState } | { rejected: unknown }> {
  try {
    return { returned: await addEmployeeAction(EMPTY, formData) };
  } catch (error) {
    return { rejected: error };
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.authorize.mockResolvedValue({ ok: true, user: HR_USER, grant: GRANT });
  mocks.addEmployee.mockResolvedValue({ ok: true, employeeId: NEW_ID, changed: true });
  mocks.getConfig.mockReturnValue({ COMPANY_TIME_ZONE: "Asia/Kolkata" });
  mocks.redirect.mockImplementation((url: string) => {
    throw redirectError(url);
  });
});

describe("addEmployeeAction: the guard comes first", () => {
  it("asks authorize for employee.create, with no target, before addEmployee", async () => {
    await run(form(TYPED));

    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expect(mocks.authorize).toHaveBeenCalledWith("employee.create", { kind: "none" });
    expect(mocks.addEmployee).toHaveBeenCalledTimes(1);
    expect(mocks.authorize.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.addEmployee.mock.invocationCallOrder[0],
    );
  });

  it("employee.create refused → no_access with the typed values; addEmployee is not called and there is no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: { ...HR_USER, role: "manager" } });

    const outcome = await run(form(TYPED));

    expect(outcome).toEqual({ returned: { values: TYPED, fieldErrors: {}, formError: "no_access" } });
    expect(mocks.addEmployee).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("addEmployeeAction: on success, HR lands on the new hire's checklist (Story 1 check 1)", () => {
  it("calls addEmployee once, with the grant and the typed values", async () => {
    await run(form(TYPED));

    expect(mocks.addEmployee).toHaveBeenCalledTimes(1);
    expect(mocks.addEmployee).toHaveBeenCalledWith(GRANT, TYPED);
  });

  it("redirects to /onboarding/<new id>?notice=added", async () => {
    const outcome = await run(form(TYPED));

    expect(mocks.redirect).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith(`/onboarding/${NEW_ID}?notice=added`);
    expect(outcome).toEqual({ rejected: redirectError(`/onboarding/${NEW_ID}?notice=added`) });
  });
});

describe("addEmployeeAction: new hire or already working here (006 Story 10 check 8)", () => {
  it("passes the choice on with the other fields", async () => {
    await run(form({ ...TYPED, joinDate: "2022-04-01", startAs: "working" }));

    expect(mocks.addEmployee).toHaveBeenCalledWith(GRANT, { ...TYPED, joinDate: "2022-04-01", startAs: "working" });
  });

  it("someone already working here has no checklist: HR lands on their profile", async () => {
    mocks.addEmployee.mockResolvedValue({ ok: true, employeeId: NEW_ID, changed: true, addedAs: "working" });

    await run(form({ ...TYPED, joinDate: "2022-04-01", startAs: "working" }));

    expect(mocks.redirect).toHaveBeenCalledWith(`/people/${NEW_ID}?notice=added`);
  });
});

describe("addEmployeeAction: a refusal keeps HR on the form", () => {
  it("returns the typed values and the messages, and does not redirect", async () => {
    mocks.addEmployee.mockResolvedValue({
      ok: false,
      fieldErrors: { workEmail: "email_taken" },
    });

    const outcome = await run(form(TYPED));

    expect(outcome).toEqual({ returned: { values: TYPED, fieldErrors: { workEmail: "email_taken" } } });
    expect(mocks.addEmployee).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

// Move all reports before an exit (006 Story 10 check 7; ER-4 red line of 5 Dec 2026).
describe("moveReportsAction", () => {
  const ARJUN_ID = "a1b2c3d4-1111-4111-8111-111111111111";
  const TARGET = { kind: "employee", employeeId: ARJUN_ID, managerId: HR_ID };
  const MOVE_GRANT = { standIn: "employee.move_reports" } as unknown as Grant;

  async function move(formData: FormData): Promise<{ returned: FormState } | { rejected: unknown }> {
    try {
      return { returned: await moveReportsAction(ARJUN_ID, EMPTY, formData) };
    } catch (error) {
      return { rejected: error };
    }
  }

  beforeEach(() => {
    mocks.employeeTarget.mockResolvedValue(TARGET);
    mocks.authorize.mockResolvedValue({ ok: true, user: HR_USER, grant: MOVE_GRANT });
    mocks.moveReports.mockResolvedValue({ ok: true, employeeId: ARJUN_ID, changed: true });
  });

  it("asks the guard for employee.move_reports on the stored target, then moves with that grant and the chosen manager only", async () => {
    await move(form({ managerId: "m2", role: "hr_admin" }));

    expect(mocks.employeeTarget).toHaveBeenCalledWith(ARJUN_ID);
    expect(mocks.authorize).toHaveBeenCalledWith("employee.move_reports", TARGET);
    expect(mocks.moveReports).toHaveBeenCalledWith(MOVE_GRANT, { managerId: "m2" });
  });

  it("on success goes back to the exit page with the moved notice", async () => {
    const outcome = await move(form({ managerId: "m2" }));

    expect(mocks.redirect).toHaveBeenCalledWith(`/people/${ARJUN_ID}/exit?notice=moved`);
    expect(outcome).toEqual({ rejected: redirectError(`/people/${ARJUN_ID}/exit?notice=moved`) });
  });

  it("refused by the guard → no_access, and nothing moves", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: HR_USER });

    const outcome = await move(form({ managerId: "m2" }));

    expect(outcome).toEqual({ returned: { values: { managerId: "m2" }, fieldErrors: {}, formError: "no_access" } });
    expect(mocks.moveReports).not.toHaveBeenCalled();
  });

  it("a refused move keeps HR on the page with the message", async () => {
    mocks.moveReports.mockResolvedValue({ ok: false, fieldErrors: { managerId: "move_to_report" } });

    const outcome = await move(form({ managerId: "m2" }));

    expect(outcome).toEqual({ returned: { values: { managerId: "m2" }, fieldErrors: { managerId: "move_to_report" } } });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

// Save contact details (006 Story 11 check 18; task T134). The old contact page is removed: the form
// lives on My profile, so a save always goes back to My profile, whatever `from` says. A refusal
// comes back as form state. No address of the deleted page (/people/[id]/contact) is named.
describe("editOwnContactAction", () => {
  const ME = NEW_ID;
  const TARGET = { kind: "employee", employeeId: ME, managerId: null };
  const DELETED = /\/people\/[^/?]+\/contact/;

  function addresses(): string[] {
    return [...mocks.redirect.mock.calls, ...mocks.revalidatePath.mock.calls].map((call) => String(call[0]));
  }

  async function save(values: Record<string, string>): Promise<{ returned: FormState } | { rejected: unknown }> {
    try {
      return { returned: await editOwnContactAction(ME, EMPTY, form(values)) };
    } catch (error) {
      return { rejected: error };
    }
  }

  beforeEach(() => {
    mocks.employeeTarget.mockResolvedValue(TARGET);
    mocks.editOwnContact.mockResolvedValue({ ok: true, employeeId: ME, changed: true });
  });

  it.each([["my_profile"], ["person"], ["https://example.com"], [""]])(
    "from %j: asks the guard for employee.edit_own_contact, saves, and lands on My profile",
    async (from) => {
      await save({ phone: "+91 98765 43210", emergencyContact: "Asha", from });

      expect(mocks.authorize).toHaveBeenCalledWith("employee.edit_own_contact", TARGET);
      expect(mocks.editOwnContact).toHaveBeenCalledWith(GRANT, { phone: "+91 98765 43210", emergencyContact: "Asha" });
      expect(mocks.redirect).toHaveBeenCalledWith("/my-profile?notice=contact_saved");
      expect(addresses().filter((a) => DELETED.test(a))).toEqual([]);
    },
  );

  it("no `from` at all: still My profile, never the person's page", async () => {
    mocks.editOwnContact.mockResolvedValue({ ok: true, employeeId: ME, changed: false });
    await save({ phone: "1", emergencyContact: "2" });
    expect(mocks.redirect).toHaveBeenCalledWith("/my-profile?notice=contact_unchanged");
  });

  it("the new hire's contact task done: My profile says so", async () => {
    mocks.editOwnContact.mockResolvedValue({ ok: true, employeeId: ME, changed: true, contactTask: "done" });
    await save({ phone: "1", emergencyContact: "2" });
    expect(mocks.redirect).toHaveBeenCalledWith("/my-profile?notice=contact_task_done");
  });

  it("refused by the guard: the typed values come back as form state, nothing saved", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });
    const outcome = await save({ phone: "1", emergencyContact: "2" });
    expect(outcome).toEqual({ returned: { values: { phone: "1", emergencyContact: "2" }, fieldErrors: {}, formError: "no_access" } });
    expect(mocks.editOwnContact).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("a field error comes back as form state, no redirect", async () => {
    mocks.editOwnContact.mockResolvedValue({ ok: false, fieldErrors: { phone: "phone_invalid" } });
    const outcome = await save({ phone: "x", emergencyContact: "2" });
    expect(outcome).toEqual({ returned: { values: { phone: "x", emergencyContact: "2" }, fieldErrors: { phone: "phone_invalid" } } });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
