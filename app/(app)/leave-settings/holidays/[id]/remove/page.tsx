import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { removeHolidayAction } from "@/app/(app)/leave-settings/actions";
import { ConfirmForm } from "@/components/leave/confirm-form";
import { TAB_TITLES } from "@/components/leave/text";
import { REMOVE_HOLIDAY_TEXT } from "@/components/leave/settings-text";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { getHoliday } from "@/lib/data/leave";

type Params = Promise<{ id: string }>;

// Confirm remove: /leave-settings/holidays/[id]/remove (contracts/routes.md, "Confirm remove").

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const gate = await authorize("leave.configure", { kind: "none" });
  // Refused: no title, so the tab shows "PeopleHub".
  if (!gate.ok) return {};
  const holiday = await getHoliday(gate.grant, (await params).id);
  if (!holiday) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.removeHoliday(holiday.name) };
}

export default async function RemoveHolidayPage({ params }: { params: Params }) {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;
  const holiday = await getHoliday(gate.grant, (await params).id);
  if (!holiday) notFound();

  return (
    <Page title={REMOVE_HOLIDAY_TEXT.title(holiday.name)} back={{ label: REMOVE_HOLIDAY_TEXT.back, href: "/leave-settings?tab=holidays" }} width="form">
      <ConfirmForm
        action={removeHolidayAction.bind(null, holiday.id)}
        submitLabel={REMOVE_HOLIDAY_TEXT.submit}
        cancelLabel={REMOVE_HOLIDAY_TEXT.cancel}
        cancelHref="/leave-settings?tab=holidays"
      >
        <Text as="p">{REMOVE_HOLIDAY_TEXT.text(holiday.holidayDate)}</Text>
      </ConfirmForm>
    </Page>
  );
}
