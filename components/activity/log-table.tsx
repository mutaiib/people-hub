import { HStack } from "@astryxdesign/core/HStack";
import { TextLink } from "@/components/ui/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Timestamp } from "@astryxdesign/core/Timestamp";
import { DataList } from "@/components/ui/data-list";
import { DateLocale } from "@/components/ui/date-field";
import { LogPager } from "@/components/activity/log-pager";
import { LogDetails } from "@/components/activity/log-details";
import { PersonAvatar } from "@/components/ui/person";
import { AppIcon } from "@/components/ui/app-icon";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyList, NoResults } from "@/components/ui/states";
import type { Described } from "@/components/activity/describe";
import { ACTIVITY_TEXT } from "@/components/activity/text";
import type { LogFilters } from "@/lib/domain/activity";

type Props = { entries: Described[]; page: number; hasOlder: boolean; filters: LogFilters; timeZone: string };

/** The log, newest first. It only shows: nothing here changes or removes an entry. */
export function LogTable({ entries, page, hasOlder, filters, timeZone }: Props) {
  const isFiltered = [filters.actorId, filters.aboutId, filters.kind, filters.from, filters.to].some(
    (value) => value !== null,
  );
  const { columns } = ACTIVITY_TEXT;
  // When a change was made: day first, in the company's time zone, like every other date in the
  // app ("5 Dec 2026, 21:18"). The same text on the server and in the browser (Story 12 check 22).
  const when = (entry: Described) => (
    <DateLocale>
      <Timestamp value={entry.whenIso} format="date_time" timezoneID={timeZone} />
    </DateLocale>
  );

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
        <SectionCard title={ACTIVITY_TEXT.changes} count={entries.length}>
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
                    <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-background-gray)]">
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
      {page > 1 || hasOlder ? (
        <LogPager page={page} hasOlder={hasOlder} newerHref={pageHref(filters, page - 1)} olderHref={pageHref(filters, page + 1)} />
      ) : null}
    </VStack>
  );
}

/** The address of a page of the log, with the filters now in use. */
function pageHref({ actorId, aboutId, kind, from, to }: LogFilters, page: number): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ actor: actorId, about: aboutId, kind, from, to })) {
    if (value !== null) query.set(key, value);
  }
  if (page > 1) query.set("page", String(page));
  const text = query.toString();
  return text ? `/activity-log?${text}` : "/activity-log";
}
