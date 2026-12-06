import type { Metadata } from "next";
import { approvalNotice } from "@/app/(app)/approvals/approval-notice";
import { peopleDays } from "@/components/leave/calendar-days";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { ViewSwitch, readView } from "@/components/ui/view-switch";
import { companyToday } from "@/components/ui/today";
import { ApprovalBatch } from "@/components/leave/approval-batch";
import { ApprovalsTable } from "@/components/leave/approvals-table";
import {
  allWaitingCount,
  APPROVALS_TEXT,
  HR_APPROVALS_TEXT,
  SELECTED_NOTICE_TEXT,
  waitingCount,
  waitingRequestsText,
} from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { Switch } from "@/components/ui/switch";
import { Page } from "@/components/ui/page";
import { authorize } from "@/lib/auth/guard";
import { listHolidaysInMonth, listPendingForApprover } from "@/lib/data/leave";
import { narrowApprovalList, pendingCounts, readApprovalView } from "@/lib/domain/approval-list";
import { SECTIONS } from "@/lib/domain/sections";
import { PendingRegion } from "@/components/ui/view-change";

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
  const monthHolidays = await listHolidaysInMonth(listGate.grant, month);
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
        monthHolidays,
      )}
    />
  );
  const table = (
    <ApprovalsTable
      rows={rows}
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

  // The help line always shows (a no-break space when empty, so its line is the same height), so the
  // list filling or emptying moves nothing. It counts requests and people (owner audit, 6 Dec 2026).
  const help = rows.length > 0 ? waitingRequestsText(rows.length, new Set(rows.map((row) => row.employeeId)).size) : "\u00a0";

  return (
    <Page title={APPROVALS_TEXT.title} help={help} notice={notice}>
      <ApprovalBatch ids={rows.map((row) => row.requestId)}>
        <div className="flex flex-wrap items-center gap-3">
          {isHr ? (
            <Switch
              label={HR_APPROVALS_TEXT.switchLabel}
              param="show"
              defaultValue="mine"
              value={view}
              // The same size as List | Calendar beside it (phone review, 5 Dec).
              size="sm"
              choices={[
                { value: "mine", label: HR_APPROVALS_TEXT.forYou, count: counts.mine },
                { value: "all", label: HR_APPROVALS_TEXT.allWaiting, count: counts.all },
              ]}
            />
          ) : null}
          <ViewSwitch defaultLabel={APPROVALS_TEXT.listView} value={shownAs} />
        </div>
        {/* Both switches drive the list or calendar under them: it dims while the new view loads (check 35). */}
        <PendingRegion>{shownAs === "calendar" ? calendar : table}</PendingRegion>
      </ApprovalBatch>
    </Page>
  );
}
