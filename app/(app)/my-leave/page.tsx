import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { MY_LEAVE_NOTICES, MY_LEAVE_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { PolicyDialog } from "@/components/onboarding/policy-dialog";
import { POLICY_TASK_TEXT } from "@/components/onboarding/text";
import { readPolicy } from "@/app/(app)/assistant/policy";
import { BalancesSection } from "@/components/leave/balances-section";
import { RequestsView } from "@/components/leave/requests-view";
import { calendarMonth } from "@/components/ui/calendar-nav";
import { CalendarTab } from "@/app/(app)/my-leave/calendar-tab";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getLeaveOverview, listHolidaysInMonth } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";
import { SECTIONS } from "@/lib/domain/sections";

// My leave: /my-leave (contracts/routes.md, "My leave"). The person is the signed-in one: their id
// comes from the guard, never from the address.

const section = SECTIONS.find(({ id }) => id === "my_leave")!;

export const metadata: Metadata = { title: section.label };

/** The notice to show: one of the known values, or nothing. "Sent" names who decides (006 T073). */
function readNotice(value: string | string[] | undefined, approverName: string | null): string | undefined {
  if (value === "applied") return MY_LEAVE_NOTICES.applied(approverName);
  if (value === "ended") return MY_LEAVE_NOTICES.ended;
  return value === "cancelled" ? MY_LEAVE_NOTICES.cancelled : undefined;
}

export default async function MyLeavePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "my_leave" });
  if (!gate.ok) return <NoAccess />;
  const target = await employeeTarget(gate.user.id);
  if (!target) notFound();
  const viewGate = await authorize("leave.view", target);
  if (!viewGate.ok) return <NoAccess />;

  // Only decides whether the button shows: the apply page and its action ask the guard again.
  const applyGate = await authorize("leave.apply", target);

  const query = await searchParams;
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // The balances read the year asked for; the calendar shows the month in the address.
  const month = calendarMonth(query.month, today);
  const { thisYear, nextYear, year } = parseYear(query.year, today);
  const { cards, requests, approverName } = await getLeaveOverview(viewGate.grant, year);
  // Managers and HR may see the team's month; the guard decides, never the address.
  const teamGate = await authorize("leave.list_off_week", { kind: "none" });
  const monthHolidays = await listHolidaysInMonth(viewGate.grant, calendarMonth(query.month, today));
  const notice = readNotice(query.notice, approverName);
  const policy = await readPolicy();
  return (
    <Page
      title={MY_LEAVE_TEXT.title}
      notice={<Notice tone="success" text={notice} />}
      action={
        <HStack gap={2} wrap="wrap">
          {/* The leave policy, for everyone, in the same dialog as the new hire's task (Story 12 check 40). */}
          {policy ? <PolicyDialog documents={policy} trigger={{ label: POLICY_TASK_TEXT.open, variant: "secondary", size: "sm" }} /> : null}
          {applyGate.ok ? <Button label={MY_LEAVE_TEXT.applyButton} href="/my-leave/apply" variant="primary" size="sm" /> : null}
        </HStack>
      }
    >
      <VStack gap={8}>
        <BalancesSection cards={cards} year={year} thisYear={thisYear} nextYear={nextYear} />
        <RequestsView
          path="/my-leave"
          query={query}
          calendar={
            <CalendarTab
              teamGrant={teamGate.ok ? teamGate.grant : null}
              who={query.who === "team" ? "team" : "mine"}
              month={month}
              today={today}
              query={query}
              requests={requests}
              holidays={monthHolidays}
            />
          }
          requests={requests}
          today={today}
          waitingFor={{ approverName }}
          showCancel
        />
      </VStack>
    </Page>
  );
}
