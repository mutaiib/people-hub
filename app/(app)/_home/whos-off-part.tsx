import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOffMonth } from "@/app/(app)/_home/reads";
import { HOME_TEXT, WHOS_OFF_TEXT } from "@/components/home/text";
import { formatShortDate } from "@/components/ui/format";
import { PersonAvatar } from "@/components/ui/person";
import { TextLink } from "@/components/ui/link";
import { SectionCard } from "@/components/ui/section-card";
import type { Grant } from "@/lib/auth/guard";
import { addDays } from "@/lib/domain/dates";

/** Faces and names shown; the rest are a "+ N" chip with their names in its title. */
const SHOWN = 5;

/**
 * Home, "Who's off" (Story 11 check 38), for managers and HR: a face and a name for each person off
 * today, "(half day)" where it applies. When nobody is off today, the card shows the next day within
 * the coming 14 days (this week and next, owner 5 Dec) that has someone off, and the title names it
 * ("Who's off · Mon 7 Dec"). Only when all 14 days are empty does it say "No one off for two weeks". The arrow opens the team calendar on My
 * leave. Approved leave only; the reads limit it to what the viewer may see.
 */
export async function WhosOffPart({ grant, today }: { grant: Grant; today: string }) {
  const dates = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const keys = [...new Set(dates.map((date) => date.slice(0, 7)))];
  const months = await Promise.all(keys.map((key) => loadOffMonth(grant, key, today)));
  const byDate = new Map(months.flatMap(({ days }) => days.map((day) => [day.date, day.people.filter((p) => !p.waiting)] as const)));
  const shownDate = dates.find((date) => (byDate.get(date) ?? []).length > 0);
  const people = shownDate ? byDate.get(shownDate)! : [];
  const title = shownDate && shownDate !== today ? `${HOME_TEXT.headings.whosOff} · ${formatShortDate(shownDate, today)}` : HOME_TEXT.headings.whosOff;
  return (
    <SectionCard title={title} href="/my-leave?tab=calendar&who=team" linkLabel={WHOS_OFF_TEXT.openLabel}>
      {people.length === 0 ? (
        <Text type="supporting">{WHOS_OFF_TEXT.noOne}</Text>
      ) : (
        <VStack as="ul" gap={3}>
          {people.slice(0, SHOWN).map((row) => (
            <li key={row.employeeId}>
              <HStack gap={3} vAlign="center">
                <PersonAvatar name={row.fullName} size="stack" />
                <span className="min-w-0">
                  <TextLink href={`/people/${row.employeeId}?from=home`}>{row.fullName}</TextLink>
                  {row.halfDay ? <Text type="supporting">{` ${WHOS_OFF_TEXT.halfDay}`}</Text> : null}
                </span>
              </HStack>
            </li>
          ))}
        </VStack>
      )}
      {people.length > SHOWN ? (
        <span className="mt-3 inline-block">
          <TextLink href="/my-leave?tab=calendar&who=team">
            <span aria-hidden="true">{`+ ${people.length - SHOWN}`}</span>
            <span className="sr-only">{WHOS_OFF_TEXT.moreNames(people.slice(SHOWN).map((p) => p.fullName))}</span>
          </TextLink>
        </span>
      ) : null}
    </SectionCard>
  );
}
