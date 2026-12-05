import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { EMPLOYEE_HOME_TEXT, HOME_TEXT } from "@/components/home/text";
import { formatShortDate } from "@/components/ui/format";
import { SectionCard } from "@/components/ui/section-card";
import type { Grant } from "@/lib/auth/guard";
import { getApplyChoices } from "@/lib/data/leave";
import { yearOf } from "@/lib/domain/leave-days";

/** Holidays shown: the next few from today. */
const SHOWN = 3;

/**
 * Home, "Coming holidays" (006 Story 11 check 39): the next three company holidays from today.
 * It reads the holiday list the apply form reads, with the person's own leave.apply grant.
 */
export async function HolidaysPart({ grant, today }: { grant: Grant; today: string }) {
  const { holidays } = await getApplyChoices(grant, yearOf(today));
  const coming = holidays.filter((h) => h.date >= today).slice(0, SHOWN);
  if (coming.length === 0) return null;
  return (
    <SectionCard title={HOME_TEXT.headings.holidays} href="/my-leave?tab=calendar" linkLabel={EMPLOYEE_HOME_TEXT.openHolidays}>
      <VStack as="ul" gap={3}>
        {coming.map((h) => (
          <li key={h.date}>
            <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
              <Text weight="semibold">{h.name}</Text>
              <Text type="supporting" hasTabularNumbers>{formatShortDate(h.date, today)}</Text>
            </HStack>
          </li>
        ))}
      </VStack>
    </SectionCard>
  );
}
