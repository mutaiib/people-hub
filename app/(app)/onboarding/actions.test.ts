import { beforeEach, describe, expect, it, vi } from "vitest";
import { reopenTaskAction, undoReopenAction } from "@/app/(app)/onboarding/actions";

// Reopen a done task and its Undo (006 Story 12 check 17; owner, 5 Dec 2026). The posted id is
// used only to ask onboardingTaskTarget() which task it is; the guard asks can() for
// onboarding.reopen_task, and the data function gets only the grant. Every answer is a redirect to
// the checklist with a notice.

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect(${url})`);
  }),
  revalidatePath: vi.fn(),
  authorize: vi.fn(),
  onboardingTaskTarget: vi.fn(),
  reopenTask: vi.fn(),
  undoReopen: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize, onboardingTaskTarget: mocks.onboardingTaskTarget }));
vi.mock("@/lib/data/onboarding-changes", () => ({
  completeTask: vi.fn(),
  undoTask: vi.fn(),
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

async function landing(run: Promise<unknown>): Promise<string> {
  const error = await run.then(
    () => new Error("no redirect"),
    (thrown: unknown) => thrown as Error,
  );
  return error.message;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.onboardingTaskTarget.mockResolvedValue(TARGET);
  mocks.authorize.mockResolvedValue({ ok: true, user: { id: ARJUN_ID }, grant: GRANT });
  mocks.reopenTask.mockResolvedValue({ ok: true });
  mocks.undoReopen.mockResolvedValue({ ok: true });
});

describe("reopenTaskAction", () => {
  it("asks the guard for onboarding.reopen_task on the posted task, reopens it with the grant, and lands with the notice", async () => {
    expect(await landing(reopenTaskAction(form()))).toBe(`redirect(/onboarding/${HIRE_ID}?notice=reopened&task=${TASK_ID})`);
    expect(mocks.onboardingTaskTarget).toHaveBeenCalledWith(TASK_ID);
    expect(mocks.authorize).toHaveBeenCalledWith("onboarding.reopen_task", TARGET);
    expect(mocks.reopenTask).toHaveBeenCalledWith(GRANT);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("the new hire reopening their own task stays on /onboarding", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, user: { id: HIRE_ID }, grant: GRANT });
    expect(await landing(reopenTaskAction(form()))).toBe(`redirect(/onboarding?notice=reopened&task=${TASK_ID})`);
  });

  it("refused by the guard: no_access, nothing written", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: { id: ARJUN_ID } });
    expect(await landing(reopenTaskAction(form()))).toBe(`redirect(/onboarding/${HIRE_ID}?notice=reopen_refused&why=no_access)`);
    expect(mocks.reopenTask).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("the new hire refused by the guard still lands on their own /onboarding (code review, 5 Dec)", async () => {
    mocks.authorize.mockResolvedValue({ ok: false, user: { id: HIRE_ID } });
    expect(await landing(reopenTaskAction(form()))).toBe("redirect(/onboarding?notice=reopen_refused&why=no_access)");
  });

  it("refused by the rule: the reason goes in the notice, nothing revalidated", async () => {
    mocks.reopenTask.mockResolvedValue({ ok: false, formError: "reopen_not_allowed" });
    expect(await landing(reopenTaskAction(form()))).toBe(`redirect(/onboarding/${HIRE_ID}?notice=reopen_refused&why=reopen_not_allowed)`);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("an unknown task, or two ids posted: home, and the guard is not asked", async () => {
    mocks.onboardingTaskTarget.mockResolvedValue(null);
    expect(await landing(reopenTaskAction(form("nope")))).toBe("redirect(/)");
    expect(await landing(reopenTaskAction(form([TASK_ID, TASK_ID])))).toBe("redirect(/)");
    expect(mocks.onboardingTaskTarget).toHaveBeenLastCalledWith("");
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});

describe("undoReopenAction", () => {
  it("asks the guard for onboarding.reopen_task, puts the mark back with the grant, and says so", async () => {
    expect(await landing(undoReopenAction(form()))).toBe(`redirect(/onboarding/${HIRE_ID}?notice=reopen_undone)`);
    expect(mocks.authorize).toHaveBeenCalledWith("onboarding.reopen_task", TARGET);
    expect(mocks.undoReopen).toHaveBeenCalledWith(GRANT);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("refused by the rule: undo_refused with the reason", async () => {
    mocks.undoReopen.mockResolvedValue({ ok: false, formError: "reopen_changed" });
    expect(await landing(undoReopenAction(form()))).toBe(`redirect(/onboarding/${HIRE_ID}?notice=undo_refused&why=reopen_changed)`);
  });
});
