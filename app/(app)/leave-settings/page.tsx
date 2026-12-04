import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { HolidaysTable } from "@/components/leave/holidays-table";
import { LeaveTypesTable } from "@/components/leave/leave-types-table";
import { SETTINGS_NOTICES, SETTINGS_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listHolidays, listLeaveTypes } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";
import { SECTIONS } from "@/lib/domain/sections";

// Leave settings: /leave-settings (contracts/routes.md, "Leave settings").

const section = SECTIONS.find(({ id }) => id === "leave_settings")!;

export const metadata: Metadata = { title: section.label };

/** The notice to show: one of the six known values, or nothing. */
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
  const { year, thisYear, nextYear } = parseYear(query.year, today);
  const [types, holidays] = await Promise.all([
    listLeaveTypes(configureGate.grant),
    listHolidays(configureGate.grant, year),
  ]);
  const notice = readNotice(query.notice);

  return (
    <VStack gap={6} padding={6}>
      {/* Always on the page, so a screen reader hears a notice that arrives without a new page. */}
      <VisuallyHidden as="div" role="status">
        {notice}
      </VisuallyHidden>
      <VStack gap={3}>
        {notice ? <Banner status="success" title={notice} /> : null}
        <Heading level={1}>{SETTINGS_TEXT.title}</Heading>
      </VStack>
      <LeaveTypesTable types={types} />
      <HolidaysTable holidays={holidays} year={year} thisYear={thisYear} nextYear={nextYear} />
    </VStack>
  );
}
