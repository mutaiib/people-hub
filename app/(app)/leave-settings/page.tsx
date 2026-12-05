import type { Metadata } from "next";
import { Notice } from "@/components/ui/notice";
import { Page } from "@/components/ui/page";
import { viewHref } from "@/components/ui/one-time";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { AllocationForm } from "@/components/leave/allocation-form";
import { HolidaysTable } from "@/components/leave/holidays-table";
import { calendarMonth, calendarNav } from "@/components/ui/calendar-nav";
import { readView } from "@/components/ui/view-switch";
import { LeaveTypesTable } from "@/components/leave/leave-types-table";
import { ALLOCATION_TEXT, SETTINGS_NOTICES, SETTINGS_TEXT } from "@/components/leave/settings-text";
import { NoAccess } from "@/components/no-access";
import { setAllocationAction, undoRemoveHolidayAction } from "@/app/(app)/leave-settings/actions";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getHolidayRemoval, listHolidays, listLeaveTypes } from "@/lib/data/leave";
import { isCalendarDate, todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";
import { SECTIONS } from "@/lib/domain/sections";

// Leave settings: /leave-settings (contracts/routes.md, "Leave settings"). Three tabs, kept in the
// address as `?tab=` (006 spec check 35, owner, 5 Dec 2026): Leave types, Allocations, Holidays.

const TABS = ["types", "allocations", "holidays"] as const;
type SettingsTab = (typeof TABS)[number];

const section = SECTIONS.find(({ id }) => id === "leave_settings")!;

export const metadata: Metadata = { title: section.label };

/** The notice to show: one of the known values, or nothing. */
function readNotice(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && Object.hasOwn(SETTINGS_NOTICES, value)
    ? SETTINGS_NOTICES[value as keyof typeof SETTINGS_NOTICES]
    : undefined;
}

export default async function LeaveSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "leave_settings" });
  if (!gate.ok) return <NoAccess />;
  const configureGate = await authorize("leave.configure", { kind: "none" });
  if (!configureGate.ok) return <NoAccess />;

  const query = await searchParams;
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const view = readView(query.view);
  // The holidays calendar shows the month in the address and reads that month's year (Story 11 check 33).
  const month = calendarMonth(query.month, today);
  const { thisYear, nextYear, year: askedYear } = parseYear(query.year, today);
  const year = view === "calendar" ? Number(month.key.slice(0, 4)) : askedYear;
  const [types, holidays] = await Promise.all([
    listLeaveTypes(configureGate.grant),
    listHolidays(configureGate.grant, year),
  ]);
  // The tab comes from `?tab=` only: every redirect that lands on a tab names it, so a notice left in
  // the address never holds a tab in place (code review, 5 Dec 2026).
  const tab: SettingsTab = TABS.find((value) => value === query.tab) ?? "types";
  const tabHref = (value: SettingsTab) => viewHref("/leave-settings", query, "tab", value, "types");
  const notice = readNotice(query.notice);
  // Undo after removing a holiday (006 spec R-2): only when this HR user's own recent removal of
  // that date is in the log. The address gives just the date to look for; the action checks again.
  const removed =
    query.notice === "holiday_removed" && typeof query.date === "string" && isCalendarDate(query.date)
      ? await getHolidayRemoval(configureGate.grant, query.date, new Date().toISOString())
      : null;

  return (
    <Page
      title={SETTINGS_TEXT.title}
      tabs={{
        label: SETTINGS_TEXT.title,
        value: tab,
        items: [
          { value: "types", label: SETTINGS_TEXT.typesHeading, href: tabHref("types") },
          { value: "allocations", label: SETTINGS_TEXT.allocationsTab, href: tabHref("allocations") },
          { value: "holidays", label: SETTINGS_TEXT.holidaysTab, href: tabHref("holidays") },
        ],
      }}
      notice={
        <Notice
          text={notice}
          tone={query.notice === "holiday_restore_refused" ? "neutral" : "success"}
          undo={
            removed
              ? { label: SETTINGS_TEXT.undo, action: undoRemoveHolidayAction, fields: { holidayDate: removed.holidayDate } }
              : undefined
          }
        />
      }
    >
      <VStack gap={4}>
        {tab === "types" ? <LeaveTypesTable types={types} /> : null}
        {tab === "allocations" ? (
          <VStack gap={4}>
            <Text as="p">{ALLOCATION_TEXT.intro}</Text>
            <AllocationForm
              action={setAllocationAction}
              leaveTypes={types.map(({ id, name }) => ({ id, name }))}
              thisYear={thisYear}
              nextYear={nextYear}
            />
          </VStack>
        ) : null}
        {tab === "holidays" ? (
          <HolidaysTable
            holidays={holidays}
            year={year}
            thisYear={thisYear}
            nextYear={nextYear}
            today={today}
            view={view}
            month={month}
            nav={calendarNav("/leave-settings", query, month, today)}
          />
        ) : null}
      </VStack>
    </Page>
  );
}
