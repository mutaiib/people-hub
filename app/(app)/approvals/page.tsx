import type { Metadata } from "next";
import { approveLeaveAction } from "@/app/(app)/approvals/actions";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { ApprovalsSwitch } from "@/components/leave/approvals-switch";
import { ApprovalsTable } from "@/components/leave/approvals-table";
import {
  allWaitingCount,
  APPROVALS_TEXT,
  HR_APPROVALS_TEXT,
  waitingCount,
} from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { authorize } from "@/lib/auth/guard";
import { listPendingForApprover } from "@/lib/data/leave";
import { readApprovalView } from "@/lib/domain/approval-list";
import { SECTIONS } from "@/lib/domain/sections";

// Approvals: /approvals (contracts/routes.md, "Approvals"). HR sees the requests that are hers to
// decide; /approvals?show=all shows her every waiting request (006 Story 8 check 6, LV-5).

const section = SECTIONS.find(({ id }) => id === "approvals")!;

export const metadata: Metadata = { title: section.label };

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "approvals" });
  if (!gate.ok) return <NoAccess />;
  const listGate = await authorize("leave.list_pending", { kind: "none" });
  if (!listGate.ok) return <NoAccess />;

  const params = await searchParams;
  const isHr = listGate.user.role === "hr_admin";
  // Only HR has a second list; for anyone else "all" would be the same list.
  const view = isHr ? readApprovalView(params.show) : "mine";
  const rows = await listPendingForApprover(listGate.grant, view);
  // Approved (with its dates and Undo), rejected, or an undo's answer (006 Story 10 check 1).
  const notice = (await approvalNotice(params, "approvals")) ?? <Notice tone="success" />;
  const all = view === "all";
  const table = (
    <ApprovalsTable
      rows={rows.map((row) => ({ ...row, approve: approveLeaveAction.bind(null, row.requestId) }))}
      showManager={isHr}
      text={{
        caption: all ? HR_APPROVALS_TEXT.allCaption : APPROVALS_TEXT.caption,
        count: all ? allWaitingCount : waitingCount,
        empty: all ? HR_APPROVALS_TEXT.allEmpty : APPROVALS_TEXT.empty,
      }}
    />
  );

  return (
    <Page
      title={APPROVALS_TEXT.title}
      help={rows.length > 0 ? (all ? allWaitingCount : waitingCount)(rows.length) : undefined}
      notice={notice}
    >
      {isHr ? (
        <div>
          <ApprovalsSwitch
            value={view}
            labels={{ mine: HR_APPROVALS_TEXT.forYou, all: HR_APPROVALS_TEXT.allWaiting, name: HR_APPROVALS_TEXT.switchLabel }}
          />
        </div>
      ) : null}
      {table}
    </Page>
  );
}
