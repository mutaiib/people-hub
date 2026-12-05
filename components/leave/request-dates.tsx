import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { alsoOffText } from "@/components/leave/text";
import { formatRequestDates } from "@/components/ui/format";
import type { TeamLeave } from "@/lib/domain/approval-list";

/**
 * A waiting request's dates, with who else on the team is off then under them (006 Story 10 check
 * 4). It shows what it is handed: the list holds only leave the approver may already see.
 */
export function RequestDates({
  startDate,
  endDate,
  halfDay,
  alsoOff,
}: {
  startDate: string;
  endDate: string;
  halfDay: boolean;
  alsoOff: TeamLeave[];
}) {
  const dates = formatRequestDates(startDate, endDate, halfDay);
  if (alsoOff.length === 0) return dates;
  return (
    <VStack gap={1}>
      <Text as="span">{dates}</Text>
      <Text as="span" type="supporting">
        {alsoOffText(alsoOff)}
      </Text>
    </VStack>
  );
}
