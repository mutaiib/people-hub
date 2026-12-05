import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { RequestTable, type RequestRow } from "@/components/leave/request-table";
import { REQUEST_GROUP_TEXT } from "@/components/leave/text";

type TableProps = Pick<React.ComponentProps<typeof RequestTable>, "waitingFor" | "rowAction"> & { showCancel?: boolean };

/** A person's requests split into coming, waiting (soonest first) and past (latest first). */
export function splitRequests(requests: RequestRow[], today: string) {
  const byStart = (a: RequestRow, b: RequestRow) => a.startDate.localeCompare(b.startDate);
  const coming = requests.filter((r) => r.status === "approved" && r.endDate >= today).sort(byStart);
  const waiting = requests.filter((r) => r.status === "pending").sort(byStart);
  const past = requests.filter((r) => !coming.includes(r) && !waiting.includes(r)).sort((a, b) => byStart(b, a));
  return { coming, waiting, past };
}

/**
 * A person's requests in three groups: coming (approved, not yet ended), waiting, and past
 * (006 Story 11 check 24). A group with nothing in it says so in one plain line, so the page
 * keeps the same three headings. It sorts the rows it is given and reads nothing.
 */
export function RequestGroups({ requests, today, showCancel = false, ...table }: { requests: RequestRow[]; today: string } & TableProps) {
  const groups = splitRequests(requests, today);
  const sections = [
    { key: "coming", rows: groups.coming },
    { key: "waiting", rows: groups.waiting },
    { key: "past", rows: groups.past },
  ] as const;
  return (
    <VStack gap={6}>
      {sections.map(({ key, rows }) => {
        const text = REQUEST_GROUP_TEXT[key];
        return (
          <VStack gap={3} key={key}>
            <Heading level={2}>{text.heading}</Heading>
            {rows.length === 0 ? (
              <Text as="p" type="supporting">
                {text.empty}
              </Text>
            ) : (
              <RequestTable
                {...table}
                {...(showCancel ? { showCancel: true as const, today } : { showCancel: false as const })}
                inCard
                requests={rows}
                caption={text.heading}
                emptyText={text.empty}
              />
            )}
          </VStack>
        );
      })}
    </VStack>
  );
}
