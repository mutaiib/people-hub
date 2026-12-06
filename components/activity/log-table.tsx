import { HStack } from "@astryxdesign/core/HStack";
import { TextLink } from "@/components/ui/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DataList } from "@/components/ui/data-list";
import { ListPager } from "@/components/ui/list-pager";
import { LogDetails } from "@/components/activity/log-details";
import { PersonAvatar } from "@/components/ui/person";
import { AppIcon } from "@/components/ui/app-icon";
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
  /** A list that is about one thing by design (a person's History): its own empty line, no "clear". */
  emptyTitle?: string;
};

/** The log, newest first. It only shows: nothing here changes or removes an entry. */
export function LogTable({ entries, page, hasOlder, filters, total, pageSize, emptyTitle }: Props) {
  const isFiltered = [filters.actorId, filters.aboutId, filters.kind, filters.from, filters.to].some(
    (value) => value !== null,
  );
  const { columns } = ACTIVITY_TEXT;
  // When a change was made, in the company's time zone, in the app's one short date with the time:
  // "Sat 5 Dec, 21:18", the year only when it isn't this year (Story 12 check 22, owner audit of
  // 6 Dec 2026). Worked out on the server, so the browser shows the same text. Never broken over two lines.
  const when = (entry: Described) => (
    <time dateTime={entry.whenIso} className="whitespace-nowrap">
      <Text type="supporting" hasTabularNumbers>
        {entry.when}
      </Text>
    </time>
  );

  return (
    <VStack gap={3}>
      {entries.length === 0 ? (
        emptyTitle ? (
          <EmptyList title={emptyTitle} icon="clock" />
        ) : isFiltered ? (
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
                  {entry.who ? (
                    <PersonAvatar name={entry.who} size="md" />
                  ) : (
                    // No person (a reset from the sign-in page): an icon in the avatar's place.
                    <span aria-hidden="true" className="ph-avatar-slot inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-background-gray)]">
                      <AppIcon name="history" size="sm" color="secondary" />
                    </span>
                  )}
                  <Text>{entry.sentence}</Text>
                </HStack>
              ) : (
                when(entry)
              )
            }
            rowAction={(entry) => <LogDetails entry={entry} />}
            // On a phone: the sentence, then when in quiet words, and the details behind a small
            // button at the right instead of a line of its own (Story 12 check 11).
            phone={{
              line: when,
              end: (entry) => <LogDetails entry={entry} isCompact />,
              action: null,
            }}
            actionLabel={ACTIVITY_TEXT.details}
          />
        </SectionCard>
      )}
      {page > 1 || hasOlder ? <ListPager page={page} pageSize={pageSize} totalItems={total} label={ACTIVITY_TEXT.pagesLabel} /> : null}
    </VStack>
  );
}
