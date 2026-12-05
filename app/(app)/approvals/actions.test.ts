import { nonced } from "@/tests/helpers/nonce";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/app/(app)/approvals/actions";
import {
  approveLeaveAction,
  approveSelectedAction,
  rejectLeaveAction,
  undoApprovalAction,
  undoSelectedAction,
} from "@/app/(app)/approvals/actions";
import type { Grant } from "@/lib/auth/guard";
import { APPROVE_SELECTED_MAX } from "@/lib/domain/approval-list";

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

// Approve with a note and Reject answer a dialog (006 Story 11 check 18; task T134). Each keeps its
// guard and its change. A refusal comes back as form state, never a redirect. After a save the person
// returns to the page the dialog opened on: `from` is read from the form and checked against a fixed
// list; anything else is Approvals. No address of a deleted page (/approvals/[id]/approve or
// /approvals/[id]/reject) is ever named.
const DELETED = /\/approvals\/[^/?]+\/(approve|reject)|\/my-leave\/requests|\/leave-settings\/holidays|\/people\/[^/?]+\/contact/;

function allAddresses(): string[] {
  return [...mocks.redirect.mock.calls, ...mocks.revalidatePath.mock.calls].map((call) => String(call[0]));
}

const BACK_TO = [
  ["approvals", "/approvals?"],
  ["approvals_all", "/approvals?show=all&"],
  ["home", "/?"],
  ["person", `/people/${SARA_ID}/leave?`],
] as const;

const NOT_OURS = ["https://example.com", "//example.com", "/people", "../approvals", "", "approvals "];

// Approve opens a short confirm with an optional note (006 Story 11 check 38; LV-5 red line of
// 5 Dec 2026, "Approve opens a short confirm with an optional note"). One action answers it, from
// every page that shows a request to decide: the guard first, then approveLeave with that grant (its
// own transaction and log row), the note only when one was typed, and back to `from` with the
// Approved notice and Undo. A refusal comes back as form state for the dialog.
describe("approveLeaveAction", () => {
  it("is the only approve action for one request: the note and one-click variants are gone", () => {
    expect(Object.keys(actions).filter((name) => /^approve/.test(name)).sort()).toEqual(["approveLeaveAction", "approveSelectedAction"]);
  });

  it.each(BACK_TO)("from %s: asks the guard for leave.approve, approves with the note, lands back with the Approved notice", async (from, base) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "Enjoy", from }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.approve", TARGET);
    expect(mocks.approveLeave).toHaveBeenCalledWith(GRANT, expect.stringMatching(/T/), { note: "Enjoy" });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`${base}notice=approved&request=${REQUEST_ID}`));
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });

  it("asks for the request and the guard before it approves anything", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "Enjoy", from: "approvals" }));

    const [target] = mocks.leaveRequestTarget.mock.invocationCallOrder;
    const [guard] = mocks.authorize.mock.invocationCallOrder;
    const [approve] = mocks.approveLeave.mock.invocationCallOrder;
    expect(target).toBeLessThan(guard);
    expect(guard).toBeLessThan(approve);
  });

  it.each([
    ["an empty note", { comment: "" }],
    ["a note of spaces only", { comment: "   " }],
    ["no note field", {}],
  ])("%s approves with no note", async (_name, fields) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ ...fields, from: "approvals" }));

    expect(mocks.approveLeave).toHaveBeenCalledTimes(1);
    expect(mocks.approveLeave.mock.calls[0]).toHaveLength(2);
    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/approvals?notice=approved&request=${REQUEST_ID}`));
  });

  it("a note given twice counts as no note", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });
    const data = form({ comment: "one", from: "home" });
    data.append("comment", "two");

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, data);

    expect(mocks.approveLeave.mock.calls[0]).toHaveLength(2);
  });

  it.each(NOT_OURS)("a `from` not on the list (%j) lands on Approvals", async (from) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ from }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/approvals?notice=approved&request=${REQUEST_ID}`));
  });

  it("no `from` at all lands on Approvals", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, new FormData());

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/approvals?notice=approved&request=${REQUEST_ID}`));
  });

  it("the person's id in the address comes from the guard's target, never from the form", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ from: "person", employeeId: "someone-else" }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/people/${SARA_ID}/leave?notice=approved&request=${REQUEST_ID}`));
  });

  it("refused by the guard: nothing approved, the typed note comes back as form state", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    const state = await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "Enjoy", from: "home" }));

    expect(state).toEqual({ values: { comment: "Enjoy" }, fieldErrors: {}, formError: "no_access" });
    expect(mocks.approveLeave).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("no such request: nothing asked of the guard, and the answer is form state", async () => {
    mocks.leaveRequestTarget.mockResolvedValue(null);

    const state = await approveLeaveAction("nope", { values: {}, fieldErrors: {} }, form({ from: "home" }));

    expect(state).toEqual({ values: {}, fieldErrors: {}, formError: "not_found" });
    expect(mocks.authorize).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("a note too long: the message and the note come back, no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.approveLeave.mockResolvedValue({ ok: false, fieldErrors: { comment: "note_too_long" } });

    const state = await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "x", from: "home" }));

    expect(state.fieldErrors).toEqual({ comment: "note_too_long" });
    expect(state.values).toEqual({ comment: "x" });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("not enough days: the refusal comes back with its details for the dialog, nothing revalidated", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    const details = { firstName: "Sara", typeName: "Annual", available: 1, needed: 2, year: 2026 };
    mocks.approveLeave.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "approve_over_balance", details });

    const state = await approveLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "Enjoy", from: "approvals" }));

    expect(state).toEqual({ values: { comment: "Enjoy" }, fieldErrors: {}, formError: "approve_over_balance", details });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("rejectLeaveAction", () => {
  it.each(BACK_TO)("from %s: asks the guard for leave.reject, rejects with the comment, lands back with the Rejected notice", async (from, base) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.rejectLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await rejectLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "Busy week", from }));

    expect(mocks.authorize).toHaveBeenCalledWith("leave.reject", TARGET);
    expect(mocks.rejectLeave).toHaveBeenCalledWith(GRANT, { comment: "Busy week" }, expect.stringMatching(/T/));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`${base}notice=rejected`));
    expect(allAddresses().filter((a) => DELETED.test(a))).toEqual([]);
  });

  it.each(NOT_OURS)("a `from` not on the list (%j) lands on Approvals", async (from) => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.rejectLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await rejectLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "c", from }));

    expect(mocks.redirect).toHaveBeenCalledWith(nonced("/approvals?notice=rejected"));
  });

  it("refused by the guard: nothing rejected, the typed comment comes back as form state", async () => {
    mocks.authorize.mockResolvedValue({ ok: false });

    const state = await rejectLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "c", from: "person" }));

    expect(state).toEqual({ values: { comment: "c" }, fieldErrors: {}, formError: "no_access" });
    expect(mocks.rejectLeave).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("no comment: the field message comes back, no redirect", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.rejectLeave.mockResolvedValue({ ok: false, fieldErrors: { comment: "comment_required" } });

    const state = await rejectLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, form({ comment: "", from: "home" }));

    expect(state).toEqual({ values: { comment: "" }, fieldErrors: { comment: "comment_required" } });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("the person's id in the address comes from the guard's target, never from the form", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.rejectLeave.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    const data = form({ comment: "c", from: "person", employeeId: "someone-else" });
    await rejectLeaveAction(REQUEST_ID, { values: {}, fieldErrors: {} }, data);

    expect(mocks.redirect).toHaveBeenCalledWith(nonced(`/people/${SARA_ID}/leave?notice=rejected`));
  });
});

describe("undoApprovalAction from the full list", () => {
  it("lands back on the full list it came from", async () => {
    mocks.authorize.mockResolvedValue({ ok: true, grant: GRANT });
    mocks.undoApproval.mockResolvedValue({ ok: true, requestId: REQUEST_ID });

    await undoApprovalAction("approvals_all", form({ request: REQUEST_ID }));

    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?show=all&notice=approval_undone");
  });
});

// Approve selected (006 Story 11 check 3; LV-5 line of 5 Dec 2026; task T092). The form posts the
// ticked request ids as `request`. Each id goes through leaveRequestTarget() and authorize() on its
// own, then the existing approveLeave once, so each has its own can() check, balance check,
// transaction and activity_log row. A refusal leaves that one waiting and never undoes another.
describe("approveSelectedAction", () => {
  const IDS = [
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d11",
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d12",
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d13",
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d14",
  ];

  function ticked(...ids: string[]): FormData {
    const data = new FormData();
    for (const id of ids) data.append("request", id);
    return data;
  }

  /** One grant per request, so a test can see which grant each approveLeave got. */
  const grantFor = (requestId: string) => ({ standIn: requestId }) as unknown as Grant;

  function targetFor(requestId: string) {
    return { kind: "leave_request", requestId, employeeId: SARA_ID, managerId: "arjun" };
  }

  /** Where the action sent the browser, read back as its notice, approved ids and refused ids. */
  function landing(): { path: string; notice: string | null; approved: string[]; refused: string[] } {
    const url = new URL(mocks.redirect.mock.calls.at(-1)?.[0] as string, "http://x");
    const list = (name: string) => (url.searchParams.get(name) ?? "").split(",").filter(Boolean);
    return { path: url.pathname, notice: url.searchParams.get("notice"), approved: list("approved"), refused: list("refused") };
  }

  beforeEach(() => {
    mocks.leaveRequestTarget.mockImplementation(async (id: string) => (IDS.includes(id) ? targetFor(id) : null));
    mocks.authorize.mockImplementation(async (_action: string, target: { requestId: string }) => ({
      ok: true,
      grant: grantFor(target.requestId),
    }));
    mocks.approveLeave.mockImplementation(async (grant: { standIn: string }) => ({ ok: true, requestId: grant.standIn }));
  });

  it("asks the guard for leave.approve once per ticked request, then approves each once with its own grant", async () => {
    await approveSelectedAction(ticked(IDS[0], IDS[1], IDS[2]));

    expect(mocks.authorize.mock.calls).toEqual(IDS.slice(0, 3).map((id) => ["leave.approve", targetFor(id)]));
    expect(mocks.approveLeave.mock.calls.map(([grant]) => grant)).toEqual(IDS.slice(0, 3).map(grantFor));
    // Approve selected carries no note.
    for (const call of mocks.approveLeave.mock.calls) expect(call).toHaveLength(2);
    // Each guard check comes before its own approval.
    for (let i = 0; i < 3; i += 1) {
      expect(mocks.authorize.mock.invocationCallOrder[i]).toBeLessThan(mocks.approveLeave.mock.invocationCallOrder[i]);
    }
  });

  it("lands on Approvals naming the approved ids", async () => {
    await approveSelectedAction(ticked(IDS[0], IDS[1]));

    expect(landing()).toEqual({ path: "/approvals", notice: "approved_selected", approved: [IDS[0], IDS[1]], refused: [] });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("ends its landing with a nonce, so a second batch of the same size still shows its message (code review, 5 Dec)", async () => {
    await approveSelectedAction(ticked(IDS[0], IDS[1]));

    expect(String(mocks.redirect.mock.calls.at(-1)?.[0])).toMatch(/[?&]n=[0-9a-z]+$/);
  });

  it("drops repeats: an id ticked twice, or in another letter case, is approved once", async () => {
    mocks.leaveRequestTarget.mockImplementation(async (id: string) =>
      IDS.includes(id.toLowerCase()) ? targetFor(id.toLowerCase()) : null,
    );

    await approveSelectedAction(ticked(IDS[0], IDS[0], IDS[0].toUpperCase(), IDS[1]));

    expect(mocks.approveLeave).toHaveBeenCalledTimes(2);
    expect(landing().approved).toEqual([IDS[0], IDS[1]]);
  });

  it(`refuses more than ${APPROVE_SELECTED_MAX} requests: nothing is asked or approved`, async () => {
    expect(APPROVE_SELECTED_MAX).toBe(50);
    const many = Array.from({ length: 51 }, (_, i) => `7b1d3f5a-9c2e-4d6f-8a0b-${String(i).padStart(12, "0")}`);

    await approveSelectedAction(ticked(...many));

    expect(mocks.leaveRequestTarget).not.toHaveBeenCalled();
    expect(mocks.authorize).not.toHaveBeenCalled();
    expect(mocks.approveLeave).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?notice=selected_refused&why=too_many");
  });

  it(`takes exactly ${APPROVE_SELECTED_MAX} different requests`, async () => {
    const fifty = Array.from({ length: 50 }, (_, i) => `7b1d3f5a-9c2e-4d6f-8a0b-${String(i).padStart(12, "0")}`);
    mocks.leaveRequestTarget.mockImplementation(async (id: string) => targetFor(id));

    await approveSelectedAction(ticked(...fifty, fifty[0]));

    expect(mocks.approveLeave).toHaveBeenCalledTimes(50);
  });

  it("keeps the list it was sent from: show=all comes back, anything else is the default list", async () => {
    const fromAll = ticked(IDS[0]);
    fromAll.append("show", "all");
    await approveSelectedAction(fromAll);
    expect(new URL(mocks.redirect.mock.calls.at(-1)?.[0] as string, "http://x").searchParams.get("show")).toBe("all");

    const fromOther = ticked(IDS[0]);
    fromOther.append("show", "everything");
    await approveSelectedAction(fromOther);
    expect(new URL(mocks.redirect.mock.calls.at(-1)?.[0] as string, "http://x").searchParams.has("show")).toBe(false);

    const refusedFromAll = ticked();
    refusedFromAll.append("show", "all");
    await approveSelectedAction(refusedFromAll);
    expect(mocks.redirect).toHaveBeenLastCalledWith("/approvals?show=all&notice=selected_refused&why=none_chosen");
  });

  it("nothing ticked: nothing is asked or approved, and it says so", async () => {
    await approveSelectedAction(ticked());

    expect(mocks.authorize).not.toHaveBeenCalled();
    expect(mocks.approveLeave).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?notice=selected_refused&why=none_chosen");
  });

  it("reads only text values named request; files and other fields are ignored", async () => {
    const data = ticked(IDS[0]);
    data.append("request", new Blob(["x"]), IDS[1]);
    data.append("employeeId", IDS[2]);

    await approveSelectedAction(data);

    expect(mocks.leaveRequestTarget.mock.calls).toEqual([[IDS[0]]]);
  });

  it("a request the guard refuses (not yours, or your own) is not approved, and the others still are", async () => {
    mocks.authorize.mockImplementation(async (_action: string, target: { requestId: string }) =>
      target.requestId === IDS[1] ? { ok: false } : { ok: true, grant: grantFor(target.requestId) },
    );

    await approveSelectedAction(ticked(IDS[0], IDS[1], IDS[2]));

    expect(mocks.approveLeave.mock.calls.map(([grant]) => grant)).toEqual([grantFor(IDS[0]), grantFor(IDS[2])]);
    expect(landing()).toMatchObject({ approved: [IDS[0], IDS[2]], refused: [`${IDS[1]}.no_access`] });
  });

  it.each([
    ["days short", { ok: false, fieldErrors: {}, formError: "approve_over_balance", details: { firstName: "Sara", available: 1, needed: 2 } }, "approve_over_balance"],
    ["already decided", { ok: false, fieldErrors: {}, formError: "not_pending" }, "not_pending"],
    ["the person has left", { ok: false, fieldErrors: {}, formError: "requester_exited", details: { firstName: "Sara" } }, "requester_exited"],
  ])("a request the rule refuses (%s) stays waiting; the one before it stays approved and the one after is still approved", async (_name, refusal, reason) => {
    mocks.approveLeave.mockImplementation(async (grant: { standIn: string }) =>
      grant.standIn === IDS[1] ? refusal : { ok: true, requestId: grant.standIn },
    );

    await approveSelectedAction(ticked(IDS[0], IDS[1], IDS[2]));

    expect(mocks.approveLeave).toHaveBeenCalledTimes(3);
    expect(mocks.undoApproval).not.toHaveBeenCalled();
    expect(mocks.rejectLeave).not.toHaveBeenCalled();
    // Only the id and the reason's key: none of a single refusal's details (days, names) go in the address.
    expect(landing()).toEqual({
      path: "/approvals",
      notice: "approved_selected",
      approved: [IDS[0], IDS[2]],
      refused: [`${IDS[1]}.${reason}`],
    });
  });

  it("a request that is not there adds nothing: no guard call, not in the address", async () => {
    await approveSelectedAction(ticked("not-a-request", IDS[0]));

    expect(mocks.authorize).toHaveBeenCalledTimes(1);
    expect(landing()).toMatchObject({ approved: [IDS[0]], refused: [] });
  });

  it("an approval that fails on the database stays waiting, says it failed, and the rest go on", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.approveLeave.mockImplementation(async (grant: { standIn: string }) => {
      if (grant.standIn === IDS[0]) throw new Error("connection lost");
      return { ok: true, requestId: grant.standIn };
    });

    await approveSelectedAction(ticked(IDS[0], IDS[1]));

    expect(landing()).toMatchObject({ approved: [IDS[1]], refused: [`${IDS[0]}.failed`] });
    quiet.mockRestore();
  });

  it("when none is approved, nothing is revalidated and the address says which were refused", async () => {
    mocks.approveLeave.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "not_pending" });

    await approveSelectedAction(ticked(IDS[0]));

    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(landing()).toMatchObject({ approved: [], refused: [`${IDS[0]}.not_pending`] });
  });

  it("ignores anything that is not a FormData", async () => {
    await approveSelectedAction({ request: IDS[0] } as unknown as FormData);

    expect(mocks.approveLeave).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith("/approvals?notice=selected_refused&why=none_chosen");
  });
});

// Undo after Approve selected (006 Story 12 check 8; LV-5; task T158). The notice's Undo posts each
// approved request id as `request`. Each id goes through leaveRequestTarget() and authorize() for
// leave.undo_approve on its own, then the existing undoApproval once with that grant: its own rule
// (only the approver, only before the leave starts), transaction and activity_log row, exactly as a
// single Undo. One that can't be undone stays approved and is named with its reason; it never stops
// the others.
describe("undoSelectedAction", () => {
  const IDS = [
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d21",
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d22",
    "7b1d3f5a-9c2e-4d6f-8a0b-1c3e5a7b9d23",
  ];

  function posted(...ids: string[]): FormData {
    const data = new FormData();
    for (const id of ids) data.append("request", id);
    return data;
  }

  const grantFor = (requestId: string) => ({ standIn: requestId }) as unknown as Grant;
  const targetFor = (requestId: string) => ({ kind: "leave_request", requestId, employeeId: SARA_ID, managerId: "arjun" });

  function landing(): { path: string; show: string | null; notice: string | null; undone: string[]; kept: string[] } {
    const url = new URL(mocks.redirect.mock.calls.at(-1)?.[0] as string, "http://x");
    const list = (name: string) => (url.searchParams.get(name) ?? "").split(",").filter(Boolean);
    return { path: url.pathname, show: url.searchParams.get("show"), notice: url.searchParams.get("notice"), undone: list("undone"), kept: list("kept") };
  }

  beforeEach(() => {
    mocks.leaveRequestTarget.mockImplementation(async (id: string) => (IDS.includes(id) ? targetFor(id) : null));
    mocks.authorize.mockImplementation(async (_action: string, target: { requestId: string }) => ({ ok: true, grant: grantFor(target.requestId) }));
    mocks.undoApproval.mockImplementation(async (grant: { standIn: string }) => ({ ok: true, requestId: grant.standIn }));
  });

  it("asks the guard for leave.undo_approve once per request, then undoes each once with its own grant and today", async () => {
    await undoSelectedAction("approvals", posted(IDS[0], IDS[1]));

    expect(mocks.authorize.mock.calls).toEqual([IDS[0], IDS[1]].map((id) => ["leave.undo_approve", targetFor(id)]));
    expect(mocks.undoApproval.mock.calls).toEqual([IDS[0], IDS[1]].map((id) => [grantFor(id), expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)]));
    for (let i = 0; i < 2; i += 1) {
      expect(mocks.authorize.mock.invocationCallOrder[i]).toBeLessThan(mocks.undoApproval.mock.invocationCallOrder[i]);
    }
    expect(mocks.approveLeave).not.toHaveBeenCalled();
  });

  it("lands back on the list it came from, naming the ids undone", async () => {
    await undoSelectedAction("approvals", posted(IDS[0], IDS[1]));
    expect(landing()).toEqual({ path: "/approvals", show: null, notice: "selected_undone", undone: [IDS[0], IDS[1]], kept: [] });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");

    await undoSelectedAction("approvals_all", posted(IDS[0]));
    expect(landing()).toMatchObject({ path: "/approvals", show: "all", notice: "selected_undone" });

    await undoSelectedAction("https://example.com", posted(IDS[0]));
    expect(landing()).toMatchObject({ path: "/approvals", show: null });
  });

  it.each([
    ["the leave has started", "undo_leave_started"],
    ["someone else approved it", "not_your_approval"],
    ["HR recorded it", "undo_recorded_leave"],
    ["it is no longer approved", "not_approved"],
  ])("one the rule refuses (%s) stays approved and is named; the others are still undone", async (_name, reason) => {
    mocks.undoApproval.mockImplementation(async (grant: { standIn: string }) =>
      grant.standIn === IDS[1] ? { ok: false, fieldErrors: {}, formError: reason } : { ok: true, requestId: grant.standIn },
    );

    await undoSelectedAction("approvals", posted(IDS[0], IDS[1], IDS[2]));

    expect(mocks.undoApproval).toHaveBeenCalledTimes(3);
    expect(landing()).toMatchObject({ notice: "selected_undone", undone: [IDS[0], IDS[2]], kept: [`${IDS[1]}.${reason}`] });
  });

  it("one the guard refuses is not undone, and the others still are", async () => {
    mocks.authorize.mockImplementation(async (_action: string, target: { requestId: string }) =>
      target.requestId === IDS[0] ? { ok: false } : { ok: true, grant: grantFor(target.requestId) },
    );

    await undoSelectedAction("approvals", posted(IDS[0], IDS[1]));

    expect(mocks.undoApproval.mock.calls.map(([grant]) => grant)).toEqual([grantFor(IDS[1])]);
    expect(landing()).toMatchObject({ undone: [IDS[1]], kept: [`${IDS[0]}.no_access`] });
  });

  it("one that fails on the database stays approved, says it failed, and the rest go on", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.undoApproval.mockImplementation(async (grant: { standIn: string }) => {
      if (grant.standIn === IDS[0]) throw new Error("connection lost");
      return { ok: true, requestId: grant.standIn };
    });

    await undoSelectedAction("approvals", posted(IDS[0], IDS[1]));

    expect(landing()).toMatchObject({ undone: [IDS[1]], kept: [`${IDS[0]}.failed`] });
    quiet.mockRestore();
  });

  it("drops repeats and ids that are not there; nothing is asked about those", async () => {
    await undoSelectedAction("approvals", posted(IDS[0], IDS[0], "not-a-request", IDS[1]));

    expect(mocks.authorize).toHaveBeenCalledTimes(2);
    expect(landing()).toMatchObject({ undone: [IDS[0], IDS[1]], kept: [] });
  });

  it("when none is undone, nothing is revalidated", async () => {
    mocks.undoApproval.mockResolvedValue({ ok: false, fieldErrors: {}, formError: "undo_leave_started" });

    await undoSelectedAction("approvals", posted(IDS[0]));

    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(landing()).toMatchObject({ undone: [], kept: [`${IDS[0]}.undo_leave_started`] });
  });

  it(`more than ${APPROVE_SELECTED_MAX} ids, nothing posted, or not a FormData: nothing is asked or undone`, async () => {
    const many = Array.from({ length: 51 }, (_, i) => `7b1d3f5a-9c2e-4d6f-8a0b-${String(i).padStart(12, "0")}`);
    await undoSelectedAction("approvals", posted(...many));
    await undoSelectedAction("approvals", posted());
    await undoSelectedAction("approvals", { request: IDS[0] } as unknown as FormData);

    expect(mocks.leaveRequestTarget).not.toHaveBeenCalled();
    expect(mocks.undoApproval).not.toHaveBeenCalled();
    for (const [address] of mocks.redirect.mock.calls) expect(address).toBe("/approvals?notice=undo_refused&why=not_found");
  });
});
