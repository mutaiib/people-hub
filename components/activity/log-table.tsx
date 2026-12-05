import { HStack } from "@astryxdesign/core/HStack";
import { TextLink } from "@/components/ui/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Timestamp } from "@astryxdesign/core/Timestamp";
import { DataList } from "@/components/ui/data-list";
import { ListPager } from "@/components/ui/list-pager";
import { LogDetails } from "@/components/activity/log-details";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyList, NoResults } from "@/components/ui/states";
import type { Described } from "@/components/activity/describe";
import { ACTIVITY_TEXT } from "@/components/activity/text";
import type { LogFilters } from "@/lib/domain/activity";

type Props = {
  entries: Described[];
  page: number;
  hasOlder: boolean;
  filters: LogFilters;
  /** Every change that matches, not the page. */
  total: number;
  pageSize: number;
};

/** The log, newest first. It only shows: nothing here changes or removes an entry. */
export function LogTable({ entries, page, hasOlder, filters, total, pageSize }: Props) {
  const isFiltered = [filters.actorId, filters.aboutId, filters.kind, filters.from, filters.to].some(
    (value) => value !== null,
  );
  const { columns } = ACTIVITY_TEXT;

  return (
    <VStack gap={3}>
      {entries.length === 0 ? (
        isFiltered ? (
          <NoResults
            title={ACTIVITY_TEXT.noMatch}
            action={
              <TextLink href="/activity-log">
                {ACTIVITY_TEXT.clear}
              </TextLink>
            }
          />
        ) : (
          <EmptyList title={ACTIVITY_TEXT.empty} icon="clock" />
        )
      ) : (
        <SectionCard title={ACTIVITY_TEXT.changes} count={total}>
          <DataList
            caption={ACTIVITY_TEXT.caption}
            columns={[
              { key: "what", label: columns.what, isMain: true },
              { key: "when", label: columns.when },
            ]}
            rows={entries}
            rowKey={(entry) => entry.id}
            renderCell={(entry, key) =>
              key === "what" ? (
                <HStack gap={2} vAlign="center">
                  <PersonAvatar name={entry.who} size="md" />
                  <Text>{entry.sentence}</Text>
                </HStack>
              ) : (
                <Timestamp value={entry.whenIso} format="auto" />
              )
            }
            rowAction={(entry) => <LogDetails entry={entry} />}
            actionLabel={ACTIVITY_TEXT.details}
          />
        </SectionCard>
      )}
      {page > 1 || hasOlder ? <ListPager page={page} pageSize={pageSize} totalItems={total} label={ACTIVITY_TEXT.pagesLabel} /> : null}
    </VStack>
  );
}
