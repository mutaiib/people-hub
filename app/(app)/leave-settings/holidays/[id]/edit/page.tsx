import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { editHolidayAction } from "@/app/(app)/leave-settings/actions";
import { HolidayForm } from "@/components/leave/holiday-form";
import { HOLIDAY_FORM_TEXT, TAB_TITLES } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";
import { getHoliday } from "@/lib/data/leave";

type Params = Promise<{ id: string }>;

// Edit holiday: /leave-settings/holidays/[id]/edit (contracts/routes.md, "Edit holiday").

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const gate = await authorize("leave.configure", { kind: "none" });
  // Refused: no title, so the tab shows "PeopleHub".
  if (!gate.ok) return {};
  const holiday = await getHoliday(gate.grant, (await params).id);
  if (!holiday) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.editHoliday(holiday.name) };
}

export default async function EditHolidayPage({ params }: { params: Params }) {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;
  const holiday = await getHoliday(gate.grant, (await params).id);
  if (!holiday) notFound();


  const thisYear = yearOf(todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href="/leave-settings" isStandalone hasUnderline>
          {HOLIDAY_FORM_TEXT.back}
        </Link>
        <Heading level={1}>{HOLIDAY_FORM_TEXT.editTitle(holiday.name)}</Heading>
      </VStack>
      <HolidayForm
        mode="edit"
        action={editHolidayAction.bind(null, holiday.id)}
        initial={{ holidayDate: holiday.holidayDate, name: holiday.name }}
        thisYear={thisYear}
        cancelHref="/leave-settings"
      />
    </VStack>
  );
}
