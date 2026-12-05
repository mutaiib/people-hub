import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { BalanceCards } from "@/components/leave/balance-cards";
import { RequestGroups } from "@/components/leave/request-groups";
import { BALANCE_TEXT, MY_LEAVE_NOTICES, MY_LEAVE_TEXT, YEAR_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { LeaveMeterKey } from "@/components/ui/leave-meter";
import { LeaveStrip, type StripRow } from "@/components/ui/leave-strip";
import { LeaveCalendar } from "@/components/ui/leave-calendar";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { ViewSwitch, readView } from "@/components/ui/view-switch";
import { requestDays } from "@/components/leave/calendar-days";
import { Notice } from "@/components/ui/notice";
import { Switch } from "@/components/ui/switch";
import { Page } from "@/components/ui/page";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getLeaveOverview } from "@/lib/data/leave";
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
  const view = readView(query.view);
  // The calendar shows the month in the address and reads that month's year; the strip reads the year asked for.
  const month = calendarMonth(query.month, today);
  const { thisYear, nextYear, year: askedYear } = parseYear(query.year, today);
  const year = view === "calendar" ? Number(month.key.slice(0, 4)) : askedYear;
  const { cards, requests, approverName } = await getLeaveOverview(viewGate.grant, year);
  const notice = readNotice(query.notice, approverName);
  // The person's own approved and waiting requests, from the rows the page already reads.
  const stripRows: StripRow[] = requests.flatMap((r) =>
    r.status === "approved" || r.status === "pending"
      ? [{ id: r.id, typeName: r.typeName, start: r.startDate, end: r.endDate, halfDay: r.halfDay, status: r.status === "approved" ? ("approved" as const) : ("waiting" as const) }]
      : [],
  );

  return (
    <Page
      title={MY_LEAVE_TEXT.title}
      notice={<Notice tone="success" text={notice} />}
      action={applyGate.ok ? <Button label={MY_LEAVE_TEXT.applyButton} href="/my-leave/apply" variant="primary" size="sm" /> : undefined}
    >
      <VStack gap={8}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <Heading level={2}>{YEAR_TEXT.stripLabel(year)}</Heading>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <ViewSwitch defaultLabel={YEAR_TEXT.yearView} value={view} />
              {view === "default" ? (
                <Switch
                  label={YEAR_TEXT.switchLabel}
                  param="year"
                  defaultValue={String(thisYear)}
                  value={String(year)}
                  size="sm"
                  choices={[
                    { value: String(thisYear), label: String(thisYear) },
                    { value: String(nextYear), label: String(nextYear) },
                  ]}
                />
              ) : null}
            </HStack>
          </HStack>
          {view === "calendar" ? (
            <LeaveCalendar month={month} days={requestDays(requests, month)} today={today} nav={calendarNav("/my-leave", query, month, today)} />
          ) : (
            <LeaveStrip mode="year" from={`${year}-01-01`} today={today} rows={stripRows} label={YEAR_TEXT.stripLabel(year)} />
          )}
        </VStack>
        <VStack gap={4}>
          <Heading level={2}>{BALANCE_TEXT.heading(year)}</Heading>
          <BalanceCards cards={cards} />
          <LeaveMeterKey />
        </VStack>
        <RequestGroups requests={requests} today={today} waitingFor={{ approverName }} showCancel />
      </VStack>
    </Page>
  );
}
