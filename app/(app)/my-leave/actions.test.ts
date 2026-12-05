import { beforeEach, describe, expect, it, vi } from "vitest";
import { endLeaveEarlyAction } from "@/app/(app)/my-leave/actions";
import type { Grant } from "@/lib/auth/guard";

// End leave early (006 Story 10 check 13; LV-6 red line of 5 Dec 2026; task T077). The action takes
// the request from leaveRequestTarget(), asks the guard for leave.end_early, and only then calls
// endLeaveEarly with that grant. The person lands on My leave; HR, ending someone's, on their leave.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  leaveRequestTarget: vi.fn(),
  endLeaveEarly: vi.fn(),
  getConfig: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({
  authorize: mocks.authorize,
  leaveRequestTarget: mocks.leaveRequestTarget,
  employeeTarget: vi.fn(),
  requireUser: vi.fn(),
}));
vi.mock("@/lib/data/leave", () => ({ getRequestSummary: vi.fn() }));
vi.mock("@/lib/data/leave-changes", () => ({ endLeaveEarly: mocks.endLeaveEarly }));
vi.mock("@/lib/config", () => ({ getConfig: mocks.getConfig }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d01";
const SARA_ID = "5c7e9a1b-2d4f-4a6b-8c0d-3e5f7a9b1c33";
const PRIYA_ID = "6f1c2a4e-3b7d-4c9a-8e21-5d0f9b3a7c11";
const TARGET = { kind: "leave_request", requestId: REQUEST_ID, employeeId: SARA_ID, managerId: "arjun" };
const GRANT = { standIn: true } as unknown as Grant;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getConfig.mockReturnValue({ COMPANY_TIME_ZONE: "Asia/Kolkata" });
  mocks.leaveRequestTarget.mockResolvedValue(TARGET);
});

describe("endLeaveEarlyAction", () => {
  it("the person: asks the guard for leave.end_early, ends with that grant and today, lands on My leave", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: true, requestId: REQUEST_ID, outcome: "shortened", daysBack: 3 });

    await endLeaveEarlyAction(REQUEST_ID, {}, new FormData());

    expect(mocks.leaveRequestTarget).toHaveBeenCalledWith(REQUEST_ID);
    expect(mocks.authorize).toHaveBeenCalledWith("leave.end_early", TARGET);
    expect(mocks.endLeaveEarly).toHaveBeenCalledWith(GRANT, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith("/my-leave?notice=ended");
  });

  it("HR ending someone's leave on its first day lands on their leave, saying it is cancelled", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: PRIYA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: true, requestId: REQUEST_ID, outcome: "cancelled", daysBack: 2 });

    await endLeaveEarlyAction(REQUEST_ID, {}, new FormData());

    expect(mocks.redirect).toHaveBeenCalledWith(`/people/${SARA_ID}/leave?notice=cancelled`);
  });

  it("refused by the guard: nothing ended", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    await expect(endLeaveEarlyAction(REQUEST_ID, {}, new FormData())).resolves.toEqual({ formError: "no_access" });
    expect(mocks.endLeaveEarly).not.toHaveBeenCalled();
  });

  it("refused by the rule (leave already over): the reason comes back, no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "end_leave_over" });

    await expect(endLeaveEarlyAction(REQUEST_ID, {}, new FormData())).resolves.toEqual({ formError: "end_leave_over" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("no such request: nothing asked of the guard", async () => {
    mocks.leaveRequestTarget.mockResolvedValue(null);

    await expect(endLeaveEarlyAction("nope", {}, new FormData())).resolves.toEqual({ formError: "not_found" });
    expect(mocks.authorize).not.toHaveBeenCalled();
  });
});
