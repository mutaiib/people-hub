import { beforeEach, describe, expect, it, vi } from "vitest";
import { approveLeaveAction, approveWithNoteAction, undoApprovalAction } from "@/app/(app)/approvals/actions";
import type { Grant } from "@/lib/auth/guard";

// Undo an approval from its notice (006 Story 10 check 1; LV-5 red line of 5 Dec 2026; task T071).
// The action takes the request from leaveRequestTarget(), asks the guard for leave.undo_approve, and
// only then calls undoApproval with that grant. The approve action now names the request in its
// redirect, so the notice can name the dates and offer Undo. The guard and the change are mocked.

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  leaveRequestTarget: vi.fn(),
  approveLeave: vi.fn(),
  rejectLeave: vi.fn(),
  undoApproval: vi.fn(),
  getConfig: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({ authorize: mocks.authorize, leaveRequestTarget: mocks.leaveRequestTarget }));
vi.mock("@/lib/data/leave-changes", () => ({
  approveLeave: mocks.approveLeave,
  rejectLeave: mocks.rejectLeave,
  undoApproval: mocks.undoApproval,
}));
vi.mock("@/lib/config", () => ({ getConfig: mocks.getConfig }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const REQUEST_ID = "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d01";
const SARA_ID = "5c7e9a1b-2d4f-4a6b-8c0d-3e5f7a9b1c33";
const TARGET = { kind: "leave_request", requestId: REQUEST_ID, employeeId: SARA_ID, managerId: "arjun" };
const GRANT = { standIn: true } as unknown as Grant;

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.append(name, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getConfig.mockReturnValue({ COMPANY_TIME_ZONE: "Asia/Kolkata" });
  mocks.leaveRequestTarget.mockResolvedValue(TARGET);
});

describe("approveLeaveAction", () => {
  it("names the request in the redirect, so the notice can name the dates and offer Undo", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, new FormData());

    expect(mocks.redirect).toHaveBeenCalledWith(`/approvals?notice=approved&request=${REQUEST_ID}`);
  });
});

describe("undoApprovalAction", () => {
  it.each([
    ["approvals", "/approvals"],
    ["home", "/"],
    ["person", `/people/${SARA_ID}/leave`],
  ])("from %s: asks the guard for leave.undo_approve, undoes with that grant, and lands back with a notice", async (from, base) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.undoApproval.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await undoApprovalAction(from, form({ request: REQUEST_ID }));

    expect(mocks.leaveRequestTarget).toHaveBeenCalledWith(REQUEST_ID);
    expect(mocks.authorize).toHaveBeenCalledWith("leave.undo_approve", TARGET);
    expect(mocks.undoApproval).toHaveBeenCalledWith(GRANT, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(`${base}?notice=approval_undone`);
  });

  it("refused by the guard: no undo, lands back saying why", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    await undoApprovalAction("approvals", form({ request: REQUEST_ID }));

    expect(mocks.undoApproval).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?notice=undo_refused&why=no_access");
  });

  it("refused by the rule (the leave started): lands back saying why", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.undoApproval.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "undo_leave_started" });

    await undoApprovalAction("home", form({ request: REQUEST_ID }));

    expect(mocks.redirect).toHaveBeenCalledWith("/?notice=undo_refused&why=undo_leave_started");
  });

  it("no such request: nothing asked of the guard", async () => {
    mocks.leaveRequestTarget.mockResolvedValue(null);

    await undoApprovalAction("person", form({ request: "nope" }));

    expect(mocks.authorize).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?notice=undo_refused&why=not_found");
  });

  it("an unknown place to go back to counts as Approvals", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.undoApproval.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await undoApprovalAction("https://example.com", form({ request: REQUEST_ID }));

    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?notice=approval_undone");
  });
});

// Approve with an optional note (006 Story 10 check 14; LV-5 red line of 5 Dec 2026; task T078).
describe("approveWithNoteAction", () => {
  it.each([
    ["approvals", "/approvals"],
    ["person", `/people/${SARA_ID}/leave`],
  ])("from %s: asks the guard for leave.approve, approves with the note, lands with the Approved notice", async (from, base) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveWithNoteAction(REQUEST_ID, from, { values: {}, fieldErrors: {} }, form({ comment: "Enjoy" }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.approve", TARGET);
    expect(mocks.approveLeave).toHaveBeenCalledWith(GRANT, expect.stringMatching(/T/), { note: "Enjoy" });
    expect(mocks.redirect).toHaveBeenCalledWith(`${base}?notice=approved&request=${REQUEST_ID}`);
  });

  it("refused by the guard: nothing approved, the typed note comes back", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    const state = await approveWithNoteAction(REQUEST_ID, "approvals", { values: {}, fieldErrors: {} }, form({ comment: "Enjoy" }));

    expect(state).toEqual({ values: { comment: "Enjoy" }, fieldErrors: {}, formError: "no_access" });
    expect(mocks.approveLeave).not.toHaveBeenCalled();
  });

  it("a note too long: the message and the note come back, no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: false, fieldErrors: { comment: "note_too_long" } });

    const state = await approveWithNoteAction(REQUEST_ID, "approvals", { values: {}, fieldErrors: {} }, form({ comment: "x" }));

    expect(state.fieldErrors).toEqual({ comment: "note_too_long" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
