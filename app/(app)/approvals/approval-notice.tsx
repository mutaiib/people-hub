import "server-only";
import { undoApprovalAction, undoSelectedAction } from "@/app/(app)/approvals/actions";
import { APPROVALS_NOTICES, messageText } from "@/components/leave/text";
import { formatRequestDates, wholeDates } from "@/components/ui/format";
import { Notice } from "@/components/ui/notice";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getRequestSummary } from "@/lib/data/leave";
import { APPROVE_SELECTED_MAX, readSelectedResult, readUndoneResult, type SelectedRefusal, type UndoneRefusal } from "@/lib/domain/approval-list";
import { todayInZone } from "@/lib/domain/dates";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";

// The notice after an approval decision, on Approvals, Home and a person's leave page (006 Story 10
// check 1; LV-5 red line of 5 Dec 2026). "Approved" names the person and the dates, and offers Undo
// to the one who approved it while the leave has not started, unless HR recorded it. The request id comes from the
// address, so it is used only to ask the guard (leave.undo_approve) before anything is read. Anyone
// else, or a request that is no longer approved, gets the plain words.

type Params = Record<string, string | string[] | undefined>;
/** The page Undo goes back to; `approvals_all` is HR's "All waiting" list. */
type From = "home" | "approvals" | "approvals_all" | "person";

/** The refusals the notice after Approve selected names. A request the asker may not see adds nothing. */
type NamedRefusal = Exclude<SelectedRefusal, "no_access" | "not_found">;

/**
 * The words of the notice after Approve selected (006 Story 11 check 3). The page passes them from
 * components/leave/text.ts, so the words stay with the other Approvals words.
 */
export type SelectedNoticeText = {
  /** How many were approved: "3 requests approved." The count may be 0. */
  approved: (count: number) => string;
  /** One sentence for each request not approved: "Sara Khan, 7–9 Dec: not enough days left." */
  notApproved: (fullName: string, dates: string, reason: string) => string;
  /** The plain words for each reason the notice names. */
  reasons: Record<NamedRefusal, string>;
  /** More than `max` ticked: none was approved. */
  tooMany: (max: number) => string;
  /** Nothing ticked. */
  noneChosen: string;
  /** After the batch Undo (006 Story 12 check 8): how many are waiting again. */
  undone: (count: number) => string;
  /** One sentence for each request that stayed approved, with the reason a single Undo gives. */
  notUndone: (fullName: string, dates: string, reason: string) => string;
};

/** The words the page passes in. Only the notice after Approve selected needs any. */
type NoticeWords = { selected?: SelectedNoticeText };

/** The refusals an Undo can come back with, so `why` from the address is never shown as it is. */
const UNDO_REFUSALS: readonly LeaveMessageKey[] = [
  "not_found",
  "no_access",
  "not_approved",
  "not_your_approval",
  "undo_leave_started",
  "undo_recorded_leave",
];

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

/** The approval notice for this address, or null when the address holds none of its values. */
export async function approvalNotice(params: Params, from: From, words: NoticeWords = {}): Promise<React.ReactNode | null> {
  switch (params.notice) {
    case "approved_selected":
      return words.selected ? selectedNotice(params, words.selected, from) : null;
    case "selected_undone":
      return words.selected ? undoneNotice(params, words.selected) : null;
    case "selected_refused": {
      if (!words.selected) return null;
      if (params.why === "too_many") return <Notice text={words.selected.tooMany(APPROVE_SELECTED_MAX)} tone="neutral" />;
      if (params.why === "none_chosen") return <Notice text={words.selected.noneChosen} tone="neutral" />;
      return null;
    }
    case "approved":
      return <ApprovedNotice requestId={one(params.request)} from={from} nextWeek={from === "home" && params.tasks === "next"} />;
    case "rejected":
      return <Notice text={APPROVALS_NOTICES.rejected} tone="neutral" />;
    case "approval_undone":
      return <Notice text={APPROVALS_NOTICES.undone} tone="neutral" />;
    case "undo_refused": {
      const why = one(params.why) as LeaveMessageKey;
      return <Notice text={messageText(UNDO_REFUSALS.includes(why) ? why : "not_found")} tone="neutral" />;
    }
    default:
      return null;
  }
}

async function ApprovedNotice({ requestId, from, nextWeek = false }: { requestId: string; from: From; /** Home's My tasks shows next week: Undo keeps it (Story 12 check 21). */ nextWeek?: boolean }) {
  const plain = <Notice text={APPROVALS_NOTICES.approved} tone="success" />;
  const target = await leaveRequestTarget(requestId);
  if (!target) return plain;
  const gate = await authorize("leave.undo_approve", target);
  if (!gate.ok) return plain;
  const request = await getRequestSummary(gate.grant);
  if (!request || request.status !== "approved") return plain;

  const text = APPROVALS_NOTICES.approvedFor(
    request.fullName,
    wholeDates(formatRequestDates(request.startDate, request.endDate, request.halfDay)),
  );
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // Only shows the button: the action asks the guard and the rule again. Leave HR recorded never
  // offers Undo (decideUndoApprove refuses it).
  const canUndo = !request.recorded && request.decidedBy === gate.user.id && today < request.startDate;

  return (
    <Notice
      text={text}
      tone="success"
      undo={
        canUndo
          ? {
              label: APPROVALS_NOTICES.undo,
              action: undoApprovalAction.bind(null, from),
              fields: { request: target.requestId, ...(nextWeek && { tasks: "next" }) },
            }
          : undefined
      }
    />
  );
}

const NAMED_REFUSALS: readonly NamedRefusal[] = ["approve_over_balance", "not_pending", "requester_exited", "failed"];

/** How many ids the notice reads at once: each is a guard call and a read (006 review fix). */
const READS_AT_ONCE = 5;

/** `read` for each item, at most READS_AT_ONCE at a time, the answers in the order given. */
async function readInTurn<T, R>(items: readonly T[], read: (item: T) => Promise<R>): Promise<R[]> {
  const answers: R[] = [];
  for (let start = 0; start < items.length; start += READS_AT_ONCE) {
    answers.push(...(await Promise.all(items.slice(start, start + READS_AT_ONCE).map(read))));
  }
  return answers;
}

/**
 * The request behind one id from the address, read only if the guard lets the asker approve it
 * (leave.approve), with the asker's id. Null for any id the asker may not see.
 */
async function readThroughGuard(requestId: string) {
  const target = await leaveRequestTarget(requestId);
  if (!target) return null;
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return null;
  const request = await getRequestSummary(gate.grant);
  return request ? { request, userId: gate.user.id } : null;
}

/**
 * The notice after Approve selected (006 Story 11 check 3). Every id comes from the address, so each
 * is read through the guard first. It counts the approved ids that are approved now, by the asker,
 * and names each refused one with its reason. Nothing the guard refuses is counted or named. It
 * offers Undo for the batch (006 Story 12 check 8) when at least one of them could be undone now; the
 * Undo posts every one it counted, and the action asks the guard and the rule again for each. Null
 * when nothing checks out.
 */
async function selectedNotice(params: Params, text: SelectedNoticeText, from: From): Promise<React.ReactNode | null> {
  const { approved, refused } = readSelectedResult(params);
  // At most APPROVE_SELECTED_MAX ids are read in all, as one batch can hold: the approved first, then
  // the refused ones the notice names, in the address's order (006 review fix).
  const named = refused
    .filter((item): item is { requestId: string; why: NamedRefusal } => NAMED_REFUSALS.some((key) => key === item.why))
    .slice(0, Math.max(0, APPROVE_SELECTED_MAX - approved.length));
  // Each is its own guard call and its own read, a few at a time.
  const reads = await readInTurn([...approved, ...named.map((item) => item.requestId)], readThroughGuard);
  const approvedReads = reads.slice(0, approved.length);
  const refusedReads = reads.slice(approved.length);

  const counted = approved.filter((_, index) => {
    const read = approvedReads[index];
    return read !== null && read !== undefined && read.request.status === "approved" && read.request.decidedBy === read.userId;
  });
  const count = counted.length;
  // Only shows the button, as the single notice does: undoApproval decides again for each one.
  const today = count > 0 ? todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()) : "";
  const canUndo = count > 0 && approvedReads.some(
    (read) =>
      read !== null &&
      read.request.status === "approved" &&
      read.request.decidedBy === read.userId &&
      !read.request.recorded &&
      today < read.request.startDate,
  );
  const lines = named.flatMap((item, index) => {
    const read = refusedReads[index];
    if (!read) return [];
    const { fullName, startDate, endDate, halfDay } = read.request;
    return [text.notApproved(fullName, formatRequestDates(startDate, endDate, halfDay), text.reasons[item.why])];
  });
  if (count === 0 && lines.length === 0) return null;

  // A request left waiting keeps the message on screen; all approved is a short success message.
  return (
    <Notice
      text={[text.approved(count), ...lines].join(" ")}
      tone={lines.length > 0 ? "neutral" : "success"}
      undo={
        canUndo
          ? { label: APPROVALS_NOTICES.undo, action: undoSelectedAction.bind(null, from), fields: { request: counted } }
          : undefined
      }
    />
  );
}

/** The reasons the notice after the batch Undo names. A request the asker may not see adds nothing. */
const NAMED_KEPT: readonly Exclude<UndoneRefusal, "no_access" | "not_found">[] = [
  "not_approved",
  "not_your_approval",
  "undo_leave_started",
  "undo_recorded_leave",
  "failed",
];

/**
 * The notice after the batch Undo (006 Story 12 check 8). Every id comes from the address, so each is
 * read through the guard first (leave.approve, the same can() as leave.undo_approve). It counts the
 * undone ids that are waiting now, and names each one that stayed approved with the reason a single
 * Undo gives. No second Undo. Null when nothing checks out.
 */
async function undoneNotice(params: Params, text: SelectedNoticeText): Promise<React.ReactNode | null> {
  const { undone, kept } = readUndoneResult(params);
  const named = kept
    .filter((item) => NAMED_KEPT.some((key) => key === item.why))
    .slice(0, Math.max(0, APPROVE_SELECTED_MAX - undone.length));
  const reads = await readInTurn([...undone, ...named.map((item) => item.requestId)], readThroughGuard);
  const count = reads.slice(0, undone.length).filter((read) => read !== null && read.request.status === "pending").length;
  const lines = named.flatMap((item, index) => {
    const read = reads[undone.length + index];
    if (!read) return [];
    const { fullName, startDate, endDate, halfDay } = read.request;
    const reason = item.why === "failed" ? text.reasons.failed : messageText(item.why);
    return [text.notUndone(fullName, formatRequestDates(startDate, endDate, halfDay), reason)];
  });
  if (count === 0 && lines.length === 0) return null;
  return <Notice text={[text.undone(count), ...lines].join(" ")} tone={lines.length > 0 ? "neutral" : "success"} />;
}
