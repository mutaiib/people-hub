import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDue, formatRelativeDay, formatShortDate, formatShortRange } from "@/components/ui/format";

type Props = {
  start: string;
  end?: string;
  halfDay?: boolean;
  /** Today in the company's zone, a YYYY-MM-DD date the server works out. */
  today: string;
  /** `due` says "7 days overdue" for a day that has passed. */
  relative?: "none" | "when" | "due";
  /** Text under the dates, such as "2 days". */
  note?: string;
  /** One line: the date, then the relative note in grey beside it (compact lists). */
  inline?: boolean;
};

/** The dates of a request or a task as "Wed 23 – Thu 24 Dec", with how far away they are under them. */
export function DateText({ start, end, halfDay = false, today, relative = "when", note, inline = false }: Props) {
  const dates = end && end !== start ? formatShortRange(start, end, halfDay, today) : halfDay ? formatShortRange(start, start, true, today) : formatShortDate(start, today);
  const when = relative === "none" ? "" : relative === "due" ? formatDue(end ?? start, today) : formatRelativeDay(start, today);
  const under = [note, when].filter(Boolean).join(" · ");
  if (!under) return <Text hasTabularNumbers>{dates}</Text>;
  if (inline) {
    return (
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Text hasTabularNumbers>{dates}</Text>
        <Text type="supporting" hasTabularNumbers>
          {under}
        </Text>
      </HStack>
    );
  }
  return (
    <VStack gap={0}>
      <Text hasTabularNumbers>{dates}</Text>
      <Text type="supporting" hasTabularNumbers>
        {under}
      </Text>
    </VStack>
  );
}
