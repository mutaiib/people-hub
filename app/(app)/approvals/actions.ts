"use server";

// The Approvals actions (003 contracts/routes.md "Actions"). A server action is an address anyone
// can post to, so each one asks the guard again. The pages bind `requestId`, but anyone can post
// any value in its place, so it is used only to ask leaveRequestTarget() which request it is.

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { withNonce } from "@/components/ui/one-time";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { approveLeave, rejectLeave, undoApproval } from "@/lib/data/leave-changes";
import {
  APPROVE_SELECTED_MAX,
  readApprovalView,
  SELECTED_REFUSALS,
  UNDONE_REFUSALS,
  type SelectedRefusal,
  type UndoneRefusal,
} from "@/lib/domain/approval-list";
import { todayInZone } from "@/lib/domain/dates";
import type { LeaveRefusal } from "@/lib/domain/leave-decisions";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";

/** What approve and reject answer when they refuse. */
export type DecisionState = {
  /** The typed comment, to refill the reject form. */
  values: { comment?: string };
  fieldErrors: { comment?: LeaveMessageKey };
  formError?: LeaveMessageKey;
  details?: LeaveRefusal["details"];
};

/** The comment as plain text, as typed. It counts only when it came exactly once and as text. */
function readComment(formData: unknown): DecisionState["values"] {
  if (!(formData instanceof FormData)) return {};
  const entries = formData.getAll("comment");
  return entries.length === 1 && typeof entries[0] === "string" ? { comment: entries[0] } : {};
}

function refused(values: DecisionState["values"], result: LeaveRefusal): DecisionState {
  return {
    values,
    fieldErrors: result.fieldErrors,
    ...(result.formError !== undefined && { formError: result.formError }),
    ...(result.details !== undefined && { details: result.details }),
  };
}

/**
 * Approve one request, from the short confirm that Approve opens (006 Story 11 check 38; LV-5 red
 * line of 5 Dec 2026, "Approve opens a short confirm with an optional note"), on Approvals, Home or
 * a person's leave page. The page binds `requestId`; the form posts `comment` (the note: blank is no
 * note) and `from`, the page to go back to, read by backTo(). The guard is asked first; then
 * approveLeave runs with that grant, in its own transaction with its log row. A refusal (the guard,
 * not enough days, a note too long) comes back as form state for the dialog.
 */
export async function approveLeaveAction(
  requestId: string,
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  const values = readComment(formData);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // No id goes in: approveLeave acts on the request in the grant. A note goes in only when one was
  // typed; the rule trims it and checks its length.
  const now = new Date().toISOString();
  const result = values.comment?.trim() ? await approveLeave(gate.grant, now, { note: values.comment }) : await approveLeave(gate.grant, now);
  if (!result.ok) return refused(values, result);

  // redirect() works by throwing, so it stays outside any try block. The request goes in the address
  // so the notice can name the dates and offer Undo; the page asks the guard before it reads it. The
  // nonce makes each landing new, so the dialog closes and the message shows.
  revalidatePath("/", "layout");
  redirect(withNonce(backTo(readFrom(formData), target.employeeId, `notice=approved&request=${target.requestId}`, formData)));
}

/** The ticked ids, as text, each once, in the order ticked. Anything that is not text is ignored. */
function readTicked(formData: unknown): string[] {
  if (!(formData instanceof FormData)) return [];
  const ids = formData.getAll("request").filter((value): value is string => typeof value === "string");
  return [...new Set(ids)];
}

/**
 * Approve selected (006 Story 11 check 3; LV-5 line of 5 Dec 2026). The form posts each ticked
 * request id as `request`. Each id is used only to ask leaveRequestTarget() which request it is;
 * then the guard asks can() for leave.approve on that request, and the existing approveLeave runs
 * once with that grant: its own balance check, transaction and activity_log row, exactly as a
 * single approval. A refusal leaves that request waiting and never undoes another. More than
 * APPROVE_SELECTED_MAX different ids approves none. It lands on the Approvals list it came from
 * (`show`), with the ids approved and the ids refused with the reason's key; the notice reads each
 * one through the guard again.
 */
export async function approveSelectedAction(formData: FormData): Promise<void> {
  // Back to the list it was sent from: the form posts `show` ("all", else the default list).
  const view = formData instanceof FormData && readApprovalView(formData.get("show")) === "all" ? "/approvals?show=all&" : "/approvals?";
  const ticked = readTicked(formData);
  if (ticked.length === 0) return redirect(`${view}notice=selected_refused&why=none_chosen`);
  if (ticked.length > APPROVE_SELECTED_MAX) return redirect(`${view}notice=selected_refused&why=too_many`);

  const approved: string[] = [];
  const refused: string[] = [];
  const done = new Set<string>();
  for (const id of ticked) {
    const target = await leaveRequestTarget(id);
    // No such request: nothing to name. The id as stored drops a repeat in another letter case.
    if (!target || done.has(target.requestId)) continue;
    done.add(target.requestId);

    const gate = await authorize("leave.approve", target);
    if (!gate.ok) {
      refused.push(`${target.requestId}.no_access`);
      continue;
    }
    let why: SelectedRefusal | null;
    try {
      // No id goes in: approveLeave acts on the request in the grant, in its own transaction.
      const result = await approveLeave(gate.grant, new Date().toISOString());
      why = result.ok ? null : (SELECTED_REFUSALS.find((key) => key === result.formError) ?? "not_found");
    } catch (error) {
      // That one rolled back on its own; the ones before it stay approved, the rest go on.
      console.error("Approve selected: one approval failed:", error instanceof Error ? error.message : error);
      why = "failed";
    }
    if (why === null) approved.push(target.requestId);
    else refused.push(`${target.requestId}.${why}`);
  }

  if (approved.length > 0) revalidatePath("/", "layout");
  const address = new URLSearchParams({ notice: "approved_selected", approved: approved.join(","), refused: refused.join(",") });
  redirect(withNonce(`${view}${address}`));
}

/**
 * The pages a decision can go back to (006 Story 11 check 18, T134): the fixed list of the app's own
 * pages that show a request to decide. `person` is the person's leave page, with the id from the
 * guard's target, never from the post. Anything else counts as Approvals.
 */
function backBase(from: unknown, employeeId: string | null, formData?: unknown): string {
  // Home keeps the My tasks week the person picked (006 Story 12 check 30).
  if (from === "home") return readTasks(formData) === "next" ? "/?tasks=next&" : "/?";
  if (from === "approvals_all") return "/approvals?show=all&";
  if (from === "person" && employeeId !== null) return `/people/${employeeId}/leave?`;
  return "/approvals?";
}

/** The page `from` names, with `query` added. */
function backTo(from: unknown, employeeId: string | null, query: string, formData?: unknown): string {
  return `${backBase(from, employeeId, formData)}${query}`;
}

/** The `tasks` field of a post (Home's My tasks week), when it came exactly once and as text. */
function readTasks(formData: unknown): string | null {
  if (!(formData instanceof FormData)) return null;
  const entries = formData.getAll("tasks");
  return entries.length === 1 && typeof entries[0] === "string" ? entries[0] : null;
}

/** The `from` field of a post, when it came exactly once and as text. */
function readFrom(formData: unknown): string | null {
  if (!(formData instanceof FormData)) return null;
  const entries = formData.getAll("from");
  return entries.length === 1 && typeof entries[0] === "string" ? entries[0] : null;
}

/**
 * Undo an approval, from the "Approved" notice on Approvals, Home or a person's leave page (006
 * Story 10 check 1; LV-5 red line of 5 Dec 2026). The form posts the request id in `request`; it is
 * used only to ask leaveRequestTarget() which request it is. The page binds `from`. The guard asks
 * can() for leave.undo_approve; the rule then lets only the one who approved it, before the leave
 * starts. A refusal lands back on the page with the reason's key, which the page turns into words.
 */
export async function undoApprovalAction(from: string, formData: FormData): Promise<void> {
  const entries = formData instanceof FormData ? formData.getAll("request") : [];
  const requestId = entries.length === 1 && typeof entries[0] === "string" ? entries[0] : "";
  const target = await leaveRequestTarget(requestId);
  if (!target) return redirect(backTo(from, null, "notice=undo_refused&why=not_found", formData));

  const gate = await authorize("leave.undo_approve", target);
  if (!gate.ok) return redirect(backTo(from, target.employeeId, "notice=undo_refused&why=no_access", formData));

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // No id goes in: undoApproval acts on the request in the grant.
  const result = await undoApproval(gate.grant, today);
  if (!result.ok) return redirect(backTo(from, target.employeeId, `notice=undo_refused&why=${result.formError ?? "not_found"}`, formData));

  revalidatePath("/", "layout");
  redirect(backTo(from, target.employeeId, "notice=approval_undone", formData));
}

/**
 * Undo after Approve selected, from its notice (006 Story 12 check 8; LV-5; task T158). The notice
 * posts each request it counted as approved as `request`; the page binds `from`, the list it came
 * from. Each id is used only to ask leaveRequestTarget() which request it is; then the guard asks
 * can() for leave.undo_approve on that request, and the existing undoApproval runs once with that
 * grant: the same rule (only the one who approved it, before the leave starts), transaction and
 * activity_log row as a single Undo. One that can't be undone stays approved and never stops the
 * others. It lands on the list with the ids undone and the ids kept with the reason's key; the
 * notice reads each one through the guard again.
 */
export async function undoSelectedAction(from: string, formData: FormData): Promise<void> {
  const view = from === "approvals_all" ? "/approvals?show=all&" : "/approvals?";
  const posted = readTicked(formData);
  if (posted.length === 0 || posted.length > APPROVE_SELECTED_MAX) return redirect(`${view}notice=undo_refused&why=not_found`);

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const undone: string[] = [];
  const kept: string[] = [];
  const done = new Set<string>();
  for (const id of posted) {
    const target = await leaveRequestTarget(id);
    if (!target || done.has(target.requestId)) continue;
    done.add(target.requestId);

    const gate = await authorize("leave.undo_approve", target);
    if (!gate.ok) {
      kept.push(`${target.requestId}.no_access`);
      continue;
    }
    let why: UndoneRefusal | null;
    try {
      // No id goes in: undoApproval acts on the request in the grant, in its own transaction.
      const result = await undoApproval(gate.grant, today);
      why = result.ok ? null : (UNDONE_REFUSALS.find((key) => key === result.formError) ?? "not_found");
    } catch (error) {
      // That one rolled back on its own and stays approved; the rest go on.
      console.error("Undo selected: one undo failed:", error instanceof Error ? error.message : error);
      why = "failed";
    }
    if (why === null) undone.push(target.requestId);
    else kept.push(`${target.requestId}.${why}`);
  }

  if (undone.length > 0) revalidatePath("/", "layout");
  const address = new URLSearchParams({ notice: "selected_undone", undone: undone.join(","), kept: kept.join(",") });
  redirect(withNonce(`${view}${address}`));
}

/**
 * A manager or HR rejects one request, with a comment, in a dialog over the page it opened on (006
 * Story 11 check 18, T134). The page binds `requestId`; the form posts `comment` and `from`, read by
 * backTo(). A refusal comes back as form state for the dialog.
 */
export async function rejectLeaveAction(
  requestId: string,
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const target = await leaveRequestTarget(typeof requestId === "string" ? requestId : "");
  const values = readComment(formData);
  if (!target) return { values, fieldErrors: {}, formError: "not_found" };
  const gate = await authorize("leave.reject", target);
  if (!gate.ok) return { values, fieldErrors: {}, formError: "no_access" };

  // No id goes in: rejectLeave acts on the request in the grant.
  const result = await rejectLeave(gate.grant, { comment: values.comment }, new Date().toISOString());
  if (!result.ok) return refused(values, result);

  revalidatePath("/", "layout");
  // A dialog's save: the nonce makes each landing new, so the dialog closes and the message shows.
  redirect(withNonce(backTo(readFrom(formData), target.employeeId, "notice=rejected", formData)));
}
