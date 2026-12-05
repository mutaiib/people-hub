import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { RequestTable, type RequestRow } from "@/components/leave/request-table";
import { REQUESTS_TEXT, REQUEST_GROUP_TEXT } from "@/components/leave/text";

type TableProps = Pick<React.ComponentProps<typeof RequestTable>, "waitingFor" | "rowAction"> & { showCancel?: boolean };

/** A person's requests split into waiting, coming (soonest first) and past (latest first). */
export function splitRequests(requests: RequestRow[], today: string) {
  const byStart = (a: RequestRow, b: RequestRow) => a.startDate.localeCompare(b.startDate);
  const coming = requests.filter((r) => r.status === "approved" && r.endDate >= today).sort(byStart);
  const waiting = requests.filter((r) => r.status === "pending").sort(byStart);
  const past = requests.filter((r) => !coming.includes(r) && !waiting.includes(r)).sort((a, b) => byStart(b, a));
  return { coming, waiting, past };
}

/**
 * A person's requests in groups: Waiting, then Coming (approved, not yet ended), then Past
 * (006 Story 11 checks 24 and 37). A group with nothing in it is left out; with nothing at all the
 * page says so in one line. A long Past folds away behind "Show past (n)". It sorts the rows it is
 * given and reads nothing.
 */
export function RequestGroups({ requests, today, showCancel = false, ...table }: { requests: RequestRow[]; today: string } & TableProps) {
  const groups = splitRequests(requests, today);
  const sections = [
    { key: "waiting", rows: groups.waiting },
    { key: "coming", rows: groups.coming },
    { key: "past", rows: groups.past },
  ] as const;
  const shown = sections.filter(({ rows }) => rows.length > 0);
  if (shown.length === 0)
    return (
      <Text as="p" type="supporting">
        {REQUESTS_TEXT.none}
      </Text>
    );
  return (
    <VStack gap={6}>
      {shown.map(({ key, rows }) => {
        const text = REQUEST_GROUP_TEXT[key];
        const rowTable = (
          <RequestTable
            {...table}
            {...(showCancel ? { showCancel: true as const, today } : { showCancel: false as const })}
            inCard
            requests={rows}
            caption={text.heading}
            emptyText={text.empty}
          />
        );
        if (key === "past" && rows.length > REQUEST_GROUP_TEXT.pastFoldsAbove)
          return (
            <Collapsible key={key} defaultIsOpen={false} trigger={<Text weight="semibold">{REQUEST_GROUP_TEXT.showPast(rows.length)}</Text>}>
              <VStack gap={3} paddingBlockStart={3}>
                {rowTable}
              </VStack>
            </Collapsible>
          );
        return (
          <VStack gap={3} key={key}>
            <Heading level={3}>{text.heading}</Heading>
            {rowTable}
          </VStack>
        );
      })}
    </VStack>
  );
}
