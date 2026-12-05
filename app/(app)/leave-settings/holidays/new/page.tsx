import type { Metadata } from "next";
import { addHolidayAction } from "@/app/(app)/leave-settings/actions";
import { HolidayForm } from "@/components/leave/holiday-form";
import { TAB_TITLES } from "@/components/leave/text";
import { HOLIDAY_FORM_TEXT } from "@/components/leave/settings-text";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

// Add holiday: /leave-settings/holidays/new (contracts/routes.md, "Add holiday").

export const metadata: Metadata = { title: TAB_TITLES.addHoliday };

export default async function AddHolidayPage() {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;


  const thisYear = yearOf(todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
  return (
    <Page title={HOLIDAY_FORM_TEXT.addTitle} back={{ label: HOLIDAY_FORM_TEXT.back, href: "/leave-settings?tab=holidays" }} width="form">
      <HolidayForm mode="add" action={addHolidayAction} thisYear={thisYear} cancelHref="/leave-settings?tab=holidays" />
    </Page>
  );
}
