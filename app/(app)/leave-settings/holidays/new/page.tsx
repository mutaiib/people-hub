import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { addHolidayAction } from "@/app/(app)/leave-settings/actions";
import { HolidayForm } from "@/components/leave/holiday-form";
import { HOLIDAY_FORM_TEXT, TAB_TITLES } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";

// Add holiday: /leave-settings/holidays/new (contracts/routes.md, "Add holiday").

export const metadata: Metadata = { title: TAB_TITLES.addHoliday };

export default async function AddHolidayPage() {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href="/leave-settings" isStandalone hasUnderline>
          {HOLIDAY_FORM_TEXT.back}
        </Link>
        <Heading level={1}>{HOLIDAY_FORM_TEXT.addTitle}</Heading>
      </VStack>
      <HolidayForm mode="add" action={addHolidayAction} cancelHref="/leave-settings" />
    </VStack>
  );
}
