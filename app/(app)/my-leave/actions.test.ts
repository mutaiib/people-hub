import { nonced } from "@/tests/helpers/nonce";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cancelLeaveAction, endLeaveEarlyAction } from "@/app/(app)/my-leave/actions";
import type { Grant } from "@/lib/auth/guard";

// End leave early (006 Story 10 check 13; LV-6 red line of 5 Dec 2026; task T077). The action takes
// the request from leaveRequestTarget(), asks the guard for leave.end_early, and only then calls
// endLeaveEarly with that grant. The person lands on My leave; HR, ending someone's, on their leave.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  leaveRequestTarget: vi.fn(),
  endLeaveEarly: vi.fn(),
  cancelLeave: vi.fn(),
  getRequestSummary: vi.fn(),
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
vi.mock("@/lib/data/leave", () => ({ getRequestSummary: mocks.getRequestSummary }));
vi.mock("@/lib/data/leave-changes", () => ({ endLeaveEarly: mocks.endLeaveEarly, cancelLeave: mocks.cancelLeave }));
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
    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/my-leave?notice=ended"));
  });

  it("HR ending someone's leave on its first day lands on their leave, saying it is cancelled", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: PRIYA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: true, requestId: REQUEST_ID, outcome: "cancelled", daysBack: 2 });

    await endLeaveEarlyAction(REQUEST_ID, {}, new FormData());

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/people/${SARA_ID}/leave?notice=cancelled`));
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

// Cancel a request and End early answer a dialog (006 Story 11 check 18; task T134). Each keeps its
// guard and its change. A refusal comes back as form state, never a redirect. After a save the person
// returns to the page the dialog opened on: `from` is read from the form and checked against a fixed
// list (home, my_leave, person); anything else lands where it did before: My leave for one's own
// request, the person's leave for HR acting for someone. No address of a deleted page is named.
const DELETED = /\/approvals\/[^/?]+\/(approve|reject)|\/my-leave\/requests|\/leave-settings\/holidays|\/people\/[^/?]+\/contact/;

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.append(name, value);
  return data;
}

function allAddresses(): string[] {
  return [...mocks.redirect.mock.calls, ...mocks.revalidatePath.mock.calls].map((call) => String(call[0]));
}

const NOT_OURS = ["https://example.com", "//example.com", "/approvals", "approvals", "", "home "];

describe("cancelLeaveAction in a dialog", () => {
  beforeEach(() => {
    mocks.getRequestSummary.mockResolvedValue({ startDate: "2026-12-14" });
    mocks.cancelLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });
  });

  it.each([
    ["home", "/?notice=cancelled"],
    ["my_leave", "/my-leave?notice=cancelled"],
    ["person", `/people/${SARA_ID}/leave?notice=cancelled`],
  ])("the person, from %s: cancels through the guard and lands back there", async (from, address) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });

    await cancelLeaveAction(REQUEST_ID, {}, form({ from }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.cancel", TARGET);
    expect(mocks.cancelLeave).toHaveBeenCalledWith(GRANT, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(nonced(address));
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });

  it("keeps next year in the address when the request is next year's", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });
    const nextYear = Number(new Date().toISOString().slice(0, 4)) + 1;
    mocks.getRequestSummary.mockResolvedValue({ startDate: `${nextYear}-01-05` });

    await cancelLeaveAction(REQUEST_ID, {}, form({ from: "my_leave" }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/my-leave?year=${nextYear}&notice=cancelled`));
  });

  it.each(NOT_OURS)("the person, `from` not on the list (%j): lands on My leave", async (from) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });

    await cancelLeaveAction(REQUEST_ID, {}, form({ from }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/my-leave?notice=cancelled"));
  });

  it("HR cancelling someone's leave from their own My leave lands on that person's leave", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: PRIYA_ID } });

    await cancelLeaveAction(REQUEST_ID, {}, form({ from: "my_leave" }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/people/${SARA_ID}/leave?notice=cancelled`));
  });

  it("HR from Home lands on Home", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: PRIYA_ID } });

    await cancelLeaveAction(REQUEST_ID, {}, form({ from: "home" }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/?notice=cancelled"));
  });

  it("refused by the guard: nothing cancelled, the answer is form state", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    await expect(cancelLeaveAction(REQUEST_ID, {}, form({ from: "home" }))).resolves.toEqual({ formError: "no_access" });
    expect(mocks.cancelLeave).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("refused by the rule: the reason comes back, no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });
    mocks.cancelLeave.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "not_cancellable" });

    await expect(cancelLeaveAction(REQUEST_ID, {}, form({ from: "home" }))).resolves.toEqual({ formError: "not_cancellable" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("endLeaveEarlyAction in a dialog", () => {
  it.each([
    ["home", "/?notice=ended"],
    ["my_leave", "/my-leave?notice=ended"],
    ["person", `/people/${SARA_ID}/leave?notice=ended`],
  ])("the person, from %s: ends through the guard and lands back there", async (from, address) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: SARA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: true, requestId: REQUEST_ID, outcome: "shortened", daysBack: 3 });

    await endLeaveEarlyAction(REQUEST_ID, {}, form({ from }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.end_early", TARGET);
    expect(mocks.redirect).toHaveBeenCalledWith(nonced(address));
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });

  it("HR from Home, ended on its first day: lands on Home saying it is cancelled", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: PRIYA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: true, requestId: REQUEST_ID, outcome: "cancelled", daysBack: 2 });

    await endLeaveEarlyAction(REQUEST_ID, {}, form({ from: "home" }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/?notice=cancelled"));
  });

  it.each(NOT_OURS)("HR, `from` not on the list (%j): lands on the person's leave", async (from) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT, user: { id: PRIYA_ID } });
    mocks.endLeaveEarly.mockResolvedValue({ ok: true, requestId: REQUEST_ID, outcome: "shortened", daysBack: 1 });

    await endLeaveEarlyAction(REQUEST_ID, {}, form({ from }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/people/${SARA_ID}/leave?notice=ended`));
  });
});
