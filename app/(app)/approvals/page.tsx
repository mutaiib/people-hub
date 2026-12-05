import type { Metadata } from "next";
import { approveLeaveAction } from "@/app/(app)/approvals/actions";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { peopleDays } from "@/components/leave/calendar-days";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { ViewSwitch, readView } from "@/components/ui/view-switch";
import { companyToday } from "@/components/ui/today";
import { ApprovalBatch, ApproveSelectedBar } from "@/components/leave/approval-batch";
import { ApprovalsTable } from "@/components/leave/approvals-table";
import {
  allWaitingCount,
  APPROVALS_TEXT,
  HR_APPROVALS_TEXT,
  SELECTED_NOTICE_TEXT,
  waitingCount,
} from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { Switch } from "@/components/ui/switch";
import { Page } from "@/components/ui/page";
import { authorize } from "@/lib/auth/guard";
import { listPendingForApprover } from "@/lib/data/leave";
import { narrowApprovalList, pendingCounts, readApprovalView } from "@/lib/domain/approval-list";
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
  // One read; the list and the counts in the switch both come from it (006 Story 11 check 15).
  // The notice (approved with its dates and Undo, rejected, or an undo's answer; 006 Story 10
  // check 1) reads its own request, so it runs beside the list.
  const [everything, notice] = await Promise.all([
    listPendingForApprover(listGate.grant, "all"),
    // Undo goes back to the list it was shown on.
    approvalNotice(params, view === "all" ? "approvals_all" : "approvals", { selected: SELECTED_NOTICE_TEXT }),
  ]);
  const rows = narrowApprovalList(listGate.user.id, everything, view);
  const counts = pendingCounts(everything, listGate.user);
  const all = view === "all";
  const today = companyToday();
  const shownAs = readView(params.view);
  const month = calendarMonth(params.month, today);
  // The waiting requests in the list, and who else is off then, so overlaps show (Story 11 check 33).
  const calendar = (
    <LeaveCalendar
      month={month}
      today={today}
      nav={calendarNav("/approvals", params, month, today)}
      hasAvatars
      days={peopleDays(
        [
          ...rows.map((row) => ({ employeeId: row.employeeId, fullName: row.fullName, startDate: row.startDate, endDate: row.endDate, halfDay: row.halfDay, status: "pending" as const })),
          ...rows.flatMap((row) => row.alsoOff),
        ],
        month,
      )}
    />
  );
  const table = (
    <ApprovalsTable
      rows={rows.map((row) => ({ ...row, approve: approveLeaveAction.bind(null, row.requestId) }))}
      showManager={isHr}
      selectable
      from={all ? "approvals_all" : "approvals"}
      text={{
        caption: all ? HR_APPROVALS_TEXT.allCaption : APPROVALS_TEXT.caption,
        count: all ? allWaitingCount : waitingCount,
        empty: all ? HR_APPROVALS_TEXT.allEmpty : APPROVALS_TEXT.empty,
      }}
    />
  );

  // The help line always shows (a no-break space when empty, so its line is the same height), so the list filling or emptying moves nothing.
  const help = rows.length > 0 ? (all ? allWaitingCount : waitingCount)(rows.length) : "\u00a0";

  return (
    <Page title={APPROVALS_TEXT.title} help={help} notice={notice}>
      <ApprovalBatch ids={rows.map((row) => row.requestId)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {isHr ? (
              <Switch
                label={HR_APPROVALS_TEXT.switchLabel}
                param="show"
                defaultValue="mine"
                value={view}
                choices={[
                  { value: "mine", label: HR_APPROVALS_TEXT.forYou, count: counts.mine },
                  { value: "all", label: HR_APPROVALS_TEXT.allWaiting, count: counts.all },
                ]}
              />
            ) : null}
            <ViewSwitch defaultLabel={APPROVALS_TEXT.listView} value={shownAs} />
          </div>
          <ApproveSelectedBar show={all ? "all" : undefined} />
        </div>
        {shownAs === "calendar" ? calendar : table}
      </ApprovalBatch>
    </Page>
  );
}
