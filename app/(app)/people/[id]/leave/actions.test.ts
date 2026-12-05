import { beforeEach, describe, expect, it, vi } from "vitest";
import { recordLeaveAction } from "@/app/(app)/people/[id]/leave/actions";
import type { ApplyFormState } from "@/app/(app)/my-leave/actions";
import type { Grant } from "@/lib/auth/guard";

// HR records leave for someone on /people/[id]/leave (006 Story 10 check 6; LV-6 red line of
// 5 Dec 2026; task T072). The action takes the person from employeeTarget(), asks the guard for
// leave.record, and only then calls recordLeave with that grant. The guard and the change are mocked.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  employeeTarget: vi.fn(),
  recordLeave: vi.fn(),
  getConfig: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize, employeeTarget: mocks.employeeTarget }));
vi.mock("@/lib/data/leave-changes", () => ({ recordLeave: mocks.recordLeave }));
vi.mock("@/lib/config", () => ({ getConfig: mocks.getConfig }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const SARA_ID = "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33";
const TARGET = { kind: "employee", employeeId: SARA_ID, managerId: null };
const GRANT = { standIn: "leave.record" } as unknown as Grant;
const EMPTY: ApplyFormState = { values: {}, fieldErrors: {} };
const TYPED = { leaveTypeId: "annual", startDate: "2026-12-07", endDate: "2026-12-07", reason: "Called in sick" };

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.append(name, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getConfig.mockReturnValue({ COMPANY_TIME_ZONE: "Asia/Kolkata" });
  mocks.employeeTarget.mockResolvedValue(TARGET);
});

describe("recordLeaveAction", () => {
  it("asks the guard for leave.record on the person, records with that grant, and lands on their leave for that year", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.recordLeave.mockResolvedValue({ ok: true, requestId: "new" });

    await recordLeaveAction(SARA_ID, EMPTY, form(TYPED));

    expect(mocks.employeeTarget).toHaveBeenCalledWith(SARA_ID);
    expect(mocks.authorize).toHaveBeenCalledWith("leave.record", TARGET);
    expect(mocks.recordLeave).toHaveBeenCalledWith(
      GRANT,
      TYPED,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      expect.stringMatching(/T/),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(`/people/${SARA_ID}/leave?year=2026&notice=recorded`);
  });

  it("ignores any person id in the form", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.recordLeave.mockResolvedValue({ ok: true, requestId: "new" });

    await recordLeaveAction(SARA_ID, EMPTY, form({ ...TYPED, employeeId: "someone-else" }));

    expect(mocks.recordLeave).toHaveBeenCalledWith(GRANT, TYPED, expect.any(String), expect.any(String));
  });

  it("refused by the guard (not HR, or HR on her own record): nothing recorded, no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    const state = await recordLeaveAction(SARA_ID, EMPTY, form(TYPED));

    expect(state).toEqual({ values: TYPED, fieldErrors: {}, formError: "no_access" });
    expect(mocks.recordLeave).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("refused by the rules: the typed values and the messages come back", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.recordLeave.mockResolvedValue({ ok: false, fieldErrors: { reason: "record_reason_required" } });

    const state = await recordLeaveAction(SARA_ID, EMPTY, form({ ...TYPED, reason: "" }));

    expect(state.values).toEqual({ ...TYPED, reason: "" });
    expect(state.fieldErrors).toEqual({ reason: "record_reason_required" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("no such person: nothing asked of the guard", async () => {
    mocks.employeeTarget.mockResolvedValue(null);

    const state = await recordLeaveAction("nope", EMPTY, form(TYPED));

    expect(state.formError).toBe("not_found");
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});
