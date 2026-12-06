import { beforeEach, describe, expect, it, vi } from "vitest";
import { completeTaskAction, reopenTaskAction, undoReopenAction, undoTaskAction } from "@/app/(app)/onboarding/actions";

// Reopen a done task and its Undo (006 Story 12 check 17; owner, 5 Dec 2026). The posted id is
// used only to ask onboardingTaskTarget() which task it is; the guard asks can() for
// onboarding.reopen_task, and the data function gets only the grant.
// Since 6 Dec 2026 (Story 12 check 41, T205) every task action finishes where the person is: the
// answer is the notice to show, the pages refresh in place, and nothing redirects. The one landing
// left: a new hire whose own last task makes them Active goes to their finished checklist.

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
  revalidatePath: vi.fn(),
  authorize: vi.fn(),
  onboardingTaskTarget: vi.fn(),
  reopenTask: vi.fn(),
  undoReopen: vi.fn(),
  completeTask: vi.fn(),
  undoTask: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize, onboardingTaskTarget: mocks.onboardingTaskTarget }));
vi.mock("@/lib/data/onboarding-changes", () => ({
  completeTask: mocks.completeTask,
  undoTask: mocks.undoTask,
  reopenTask: mocks.reopenTask,
  undoReopen: mocks.undoReopen,
}));

const TASK_ID = "c0a1b2c3-d4e5-4f60-8a1b-2c3d4e5f6a03";
const HIRE_ID = "3d5f7b9c-2e4a-4c6e-8a1b-4f6b8d0e2a44";
const ARJUN_ID = "a2d4f6b8-1c3e-4a5b-9c7d-2e4f6a8b0c22";
const TARGET = { kind: "onboarding_task", taskId: TASK_ID, owner: "manager", employeeId: HIRE_ID, managerId: ARJUN_ID };
const GRANT = { standIn: "grant" };

function form(task: string | string[] = TASK_ID): FormData {
  const data = new FormData();
  for (const value of Array.isArray(task) ? task : [task]) data.append("task", value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.onboardingTaskTarget.mockResolvedValue(TARGET);
  mocks.authorize.mockResolvedValue({ ok: true, user: { id: ARJUN_ID }, grant: GRANT });
  mocks.reopenTask.mockResolvedValue({ ok: true });
  mocks.undoReopen.mockResolvedValue({ ok: true });
  mocks.completeTask.mockResolvedValue({ ok: true, becameActive: false });
  mocks.undoTask.mockResolvedValue({ ok: true, backToOnboarding: false });
});

/** Runs an action: what it answered, or the redirect it threw. */
async function answer(run: Promise<unknown>): Promise<unknown> {
  return run.then(
    (value) => ({ answered: value }),
    (thrown: unknown) => ({ thrown: (thrown as Error).message }),
  );
}

describe("completeTaskAction", () => {
  it("asks the guard for onboarding.complete_task, marks it with the grant, and answers in place with the notice", async () => {
    expect(await answer(completeTaskAction(TASK_ID, {}, form()))).toEqual({ answered: { notice: "done", taskId: TASK_ID } });
    expect(mocks.onboardingTaskTarget).toHaveBeenCalledWith(TASK_ID);
    expect(mocks.authorize).toHaveBeenCalledWith("onboarding.complete_task", TARGET);
    expect(mocks.completeTask).toHaveBeenCalledWith(GRANT, expect.any(String));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("someone else's last task: all_done in place", async () => {
    mocks.completeTask.mockResolvedValue({ ok: true, becameActive: true });
    expect(await answer(completeTaskAction(TASK_ID, {}, form()))).toEqual({ answered: { notice: "all_done", taskId: TASK_ID } });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("the new hire's own task: in place too", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, user: { id: HIRE_ID }, grant: GRANT });
    expect(await answer(completeTaskAction(TASK_ID, {}, form()))).toEqual({ answered: { notice: "done", taskId: TASK_ID } });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("the new hire's own last task makes them Active: their finished checklist, with Undo", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, user: { id: HIRE_ID }, grant: GRANT });
    mocks.completeTask.mockResolvedValue({ ok: true, becameActive: true });
    expect(await answer(completeTaskAction(TASK_ID, {}, form()))).toEqual({ thrown: `redirect(/onboarding/${HIRE_ID}?notice=all_done&task=${TASK_ID})` });
  });

  it("refused by the guard: no_access, nothing written or refreshed", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: { id: ARJUN_ID } });
    expect(await answer(completeTaskAction(TASK_ID, {}, form()))).toEqual({ answered: { formError: "no_access" } });
    expect(mocks.completeTask).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("refused by the rule: the reason and its name", async () => {
    mocks.completeTask.mockResolvedValue({ ok: false, formError: "hire_exited", details: { fullName: "Kabir Das" } });
    expect(await answer(completeTaskAction(TASK_ID, {}, form()))).toEqual({ answered: { formError: "hire_exited", details: { fullName: "Kabir Das" } } });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("an unknown task: task_not_found, and the guard is not asked", async () => {
    mocks.onboardingTaskTarget.mockResolvedValue(null);
    expect(await answer(completeTaskAction("nope", {}, form()))).toEqual({ answered: { formError: "task_not_found" } });
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});

describe("undoTaskAction", () => {
  it("asks the guard for onboarding.complete_task on the posted task, undoes with the grant, and answers in place", async () => {
    expect(await answer(undoTaskAction(form()))).toEqual({ answered: { notice: "undone" } });
    expect(mocks.authorize).toHaveBeenCalledWith("onboarding.complete_task", TARGET);
    expect(mocks.undoTask).toHaveBeenCalledWith(GRANT);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("back to Onboarding: says so", async () => {
    mocks.undoTask.mockResolvedValue({ ok: true, backToOnboarding: true });
    expect(await answer(undoTaskAction(form()))).toEqual({ answered: { notice: "undone_onboarding" } });
  });

  it("refused by the guard or the rule: the reason, nothing refreshed", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: { id: ARJUN_ID } });
    expect(await answer(undoTaskAction(form()))).toEqual({ answered: { formError: "no_access" } });
    mocks.authorize.mockResolvedValue({ ok: true, user: { id: ARJUN_ID }, grant: GRANT });
    mocks.undoTask.mockResolvedValue({ ok: false, formError: "not_your_mark" });
    expect(await answer(undoTaskAction(form()))).toEqual({ answered: { formError: "not_your_mark" } });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("an unknown task, or two ids posted: task_not_found, and the guard is not asked", async () => {
    mocks.onboardingTaskTarget.mockResolvedValue(null);
    expect(await answer(undoTaskAction(form("nope")))).toEqual({ answered: { formError: "task_not_found" } });
    expect(await answer(undoTaskAction(form([TASK_ID, TASK_ID])))).toEqual({ answered: { formError: "task_not_found" } });
    expect(mocks.onboardingTaskTarget).toHaveBeenCalledWith("");
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});

describe("reopenTaskAction", () => {
  it("asks the guard for onboarding.reopen_task on the posted task, reopens it with the grant, and answers in place", async () => {
    expect(await answer(reopenTaskAction(form()))).toEqual({ answered: { notice: "reopened", taskId: TASK_ID } });
    expect(mocks.authorize).toHaveBeenCalledWith("onboarding.reopen_task", TARGET);
    expect(mocks.reopenTask).toHaveBeenCalledWith(GRANT);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("refused by the guard: no_access, nothing written", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: { id: ARJUN_ID } });
    expect(await answer(reopenTaskAction(form()))).toEqual({ answered: { formError: "no_access" } });
    expect(mocks.reopenTask).not.toHaveBeenCalled();
  });

  it("refused by the rule: the reason, nothing refreshed", async () => {
    mocks.reopenTask.mockResolvedValue({ ok: false, formError: "reopen_not_allowed" });
    expect(await answer(reopenTaskAction(form()))).toEqual({ answered: { formError: "reopen_not_allowed" } });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("an unknown task, or two ids posted: task_not_found, and the guard is not asked", async () => {
    mocks.onboardingTaskTarget.mockResolvedValue(null);
    expect(await answer(reopenTaskAction(form("nope")))).toEqual({ answered: { formError: "task_not_found" } });
    expect(await answer(reopenTaskAction(form([TASK_ID, TASK_ID])))).toEqual({ answered: { formError: "task_not_found" } });
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});

describe("undoReopenAction", () => {
  it("asks the guard for onboarding.reopen_task, puts the mark back with the grant, and answers in place", async () => {
    expect(await answer(undoReopenAction(form()))).toEqual({ answered: { notice: "reopen_undone" } });
    expect(mocks.authorize).toHaveBeenCalledWith("onboarding.reopen_task", TARGET);
    expect(mocks.undoReopen).toHaveBeenCalledWith(GRANT);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("refused by the rule: the reason", async () => {
    mocks.undoReopen.mockResolvedValue({ ok: false, formError: "reopen_changed" });
    expect(await answer(undoReopenAction(form()))).toEqual({ answered: { formError: "reopen_changed" } });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
