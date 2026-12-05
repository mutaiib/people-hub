import type { Metadata } from "next";
import { Link } from "@astryxdesign/core/Link";
import { approveLeaveAction } from "@/app/(app)/approvals/actions";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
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
  const table = (
    <ApprovalsTable
      rows={rows.map((row) => ({ ...row, approve: approveLeaveAction.bind(null, row.requestId) }))}
      showManager={isHr}
      text={
        view === "all"
          ? {
              caption: HR_APPROVALS_TEXT.allCaption,
              count: allWaitingCount,
              empty: HR_APPROVALS_TEXT.allEmpty,
              emptyWhy: HR_APPROVALS_TEXT.allEmptyWhy,
            }
          : {
              caption: APPROVALS_TEXT.caption,
              count: waitingCount,
              empty: APPROVALS_TEXT.empty,
              emptyWhy: isHr ? HR_APPROVALS_TEXT.mineEmptyWhy : APPROVALS_TEXT.emptyWhy,
            }
      }
    />
  );

  if (view === "all") {
    return (
      <Page
        title={HR_APPROVALS_TEXT.allTitle}
        back={{ label: HR_APPROVALS_TEXT.back, href: "/approvals" }}
        help={HR_APPROVALS_TEXT.allHelp}
        notice={notice}
      >
        {table}
      </Page>
    );
  }

  return (
    <Page
      title={APPROVALS_TEXT.title}
      help={isHr ? HR_APPROVALS_TEXT.mineHelp : undefined}
      notice={notice}
    >
      {isHr ? (
        <Link href="/approvals?show=all" isStandalone hasUnderline>
          {HR_APPROVALS_TEXT.seeAll}
        </Link>
      ) : null}
      {table}
    </Page>
  );
}
