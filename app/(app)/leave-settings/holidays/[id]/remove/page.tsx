import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { removeHolidayAction } from "@/app/(app)/leave-settings/actions";
import { ConfirmForm } from "@/components/leave/confirm-form";
import { REMOVE_HOLIDAY_TEXT, TAB_TITLES } from "@/components/leave/text";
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
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href="/leave-settings" isStandalone hasUnderline>
          {REMOVE_HOLIDAY_TEXT.back}
        </Link>
        <Heading level={1}>{REMOVE_HOLIDAY_TEXT.title(holiday.name)}</Heading>
      </VStack>
      <ConfirmForm
        action={removeHolidayAction.bind(null, holiday.id)}
        submitLabel={REMOVE_HOLIDAY_TEXT.submit}
        cancelLabel={REMOVE_HOLIDAY_TEXT.cancel}
        cancelHref="/leave-settings"
      >
        <Text as="p">{REMOVE_HOLIDAY_TEXT.text(holiday.holidayDate)}</Text>
      </ConfirmForm>
    </VStack>
  );
}
