import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Timestamp } from "@astryxdesign/core/Timestamp";
import { PersonAvatar } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyList, NoResults } from "@/components/ui/states";
import type { Described } from "@/components/activity/describe";
import { ACTIVITY_TEXT } from "@/components/activity/text";
import type { LogFilters } from "@/lib/domain/activity";

type Props = { entries: Described[]; page: number; hasOlder: boolean; filters: LogFilters };

/** The log, newest first. It only shows: nothing here changes or removes an entry. */
export function LogTable({ entries, page, hasOlder, filters }: Props) {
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
              <Link href="/activity-log" isStandalone hasUnderline>
                {ACTIVITY_TEXT.clear}
              </Link>
            }
          />
        ) : (
          <EmptyList title={ACTIVITY_TEXT.empty} icon="clock" />
        )
      ) : (
        <SectionCard title={ACTIVITY_TEXT.changes} count={entries.length}>
          <Table density="compact" hasHover verticalAlign="top">
            <VisuallyHidden as="caption">{ACTIVITY_TEXT.caption}</VisuallyHidden>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>{columns.when}</TableHeaderCell>
                <TableHeaderCell>{columns.who}</TableHeaderCell>
                <TableHeaderCell>{columns.what}</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <Timestamp value={entry.whenIso} format="auto" />
                  </TableCell>
                  <TableCell>
                    <HStack gap={2} vAlign="center">
                      <PersonAvatar name={entry.who} />
                      <Text>{entry.who}</Text>
                    </HStack>
                  </TableCell>
                  <TableCell>
                    <VStack gap={1}>
                      <Text weight="medium">{entry.what}</Text>
                      {entry.about ? <Text type="supporting">{entry.about}</Text> : null}
                      {entry.changes.length > 0 ? (
                        <VStack gap={0}>
                          {entry.changes.map((change, index) => (
                            <ChangeLine key={index} {...change} />
                          ))}
                        </VStack>
                      ) : null}
                    </VStack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </SectionCard>
      )}
      {page > 1 || hasOlder ? (
        <HStack gap={4} vAlign="center">
          {page > 1 ? (
            <Link href={pageHref(filters, page - 1)} isStandalone hasUnderline>
              {ACTIVITY_TEXT.newer}
            </Link>
          ) : null}
          <Text>{ACTIVITY_TEXT.page(page)}</Text>
          {hasOlder ? (
            <Link href={pageHref(filters, page + 1)} isStandalone hasUnderline>
              {ACTIVITY_TEXT.older}
            </Link>
          ) : null}
        </HStack>
      ) : null}
    </VStack>
  );
}

/** "<label>: <before> → <after>", or the one value there is. */
function ChangeLine({ label, before, after }: Described["changes"][number]) {
  if (before === null || after === null) return <Text type="supporting">{`${label}: ${before ?? after ?? ""}`}</Text>;
  return (
    <Text type="supporting">
      {`${label}: ${before} `}
      <Text as="span" aria-hidden="true">→</Text>
      <VisuallyHidden>{ACTIVITY_TEXT.changedTo}</VisuallyHidden>
      {` ${after}`}
    </Text>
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
