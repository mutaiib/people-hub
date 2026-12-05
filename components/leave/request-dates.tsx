import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { alsoOffText } from "@/components/leave/text";
import { DateText } from "@/components/ui/date-text";
import { companyToday } from "@/components/ui/today";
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
  note,
}: {
  startDate: string;
  endDate: string;
  halfDay: boolean;
  alsoOff: TeamLeave[];
  /** Text under the dates, such as "2 days". */
  note?: string;
}) {
  const dates = <DateText start={startDate} end={endDate} halfDay={halfDay} today={companyToday()} note={note} />;
  if (alsoOff.length === 0) return dates;
  return (
    <VStack gap={1}>
      {dates}
      <Text as="span" type="supporting">
        {alsoOffText(alsoOff)}
      </Text>
    </VStack>
  );
}
