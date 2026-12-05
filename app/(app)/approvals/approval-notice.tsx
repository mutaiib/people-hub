import "server-only";
import { undoApprovalAction } from "@/app/(app)/approvals/actions";
import { APPROVALS_NOTICES, messageText } from "@/components/leave/text";
import { formatRequestDates } from "@/components/ui/format";
import { Notice } from "@/components/ui/notice";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getRequestSummary } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";
import type { LeaveMessageKey } from "@/lib/domain/leave-input";

// The notice after an approval decision, on Approvals, Home and a person's leave page (006 Story 10
// check 1; LV-5 red line of 5 Dec 2026). "Approved" names the person and the dates, and offers Undo
// to the one who approved it while the leave has not started, unless HR recorded it. The request id comes from the
// address, so it is used only to ask the guard (leave.undo_approve) before anything is read. Anyone
// else, or a request that is no longer approved, gets the plain words.

type Params = Record<string, string | string[] | undefined>;
type From = "home" | "approvals" | "person";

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
export async function approvalNotice(params: Params, from: From): Promise<React.ReactNode | null> {
  switch (params.notice) {
    case "approved":
      return <ApprovedNotice requestId={one(params.request)} from={from} />;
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

async function ApprovedNotice({ requestId, from }: { requestId: string; from: From }) {
  const plain = <Notice text={APPROVALS_NOTICES.approved} tone="success" />;
  const target = await leaveRequestTarget(requestId);
  if (!target) return plain;
  const gate = await authorize("leave.undo_approve", target);
  if (!gate.ok) return plain;
  const request = await getRequestSummary(gate.grant);
  if (!request || request.status !== "approved") return plain;

  const text = APPROVALS_NOTICES.approvedFor(
    request.fullName,
    formatRequestDates(request.startDate, request.endDate, request.halfDay),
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
              fields: { request: target.requestId },
            }
          : undefined
      }
    />
  );
}
