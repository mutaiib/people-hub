import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOffWeek } from "@/app/(app)/_home/reads";
import { HOME_TEXT, WHOS_OFF_TEXT } from "@/components/home/text";
import { PersonAvatar } from "@/components/ui/person";
import { TextLink } from "@/components/ui/link";
import { SectionCard } from "@/components/ui/section-card";
import type { Grant } from "@/lib/auth/guard";

/**
 * Home, "Who's off" (Story 11 check 38), for managers and HR: today only, a face and a name for each
 * person off, "(half day)" where it applies. The arrow opens the team calendar on My leave. It reads
 * the week's leave the reads already limit to what the viewer may see, and keeps today's rows.
 */
export async function WhosOffPart({ grant, today }: { grant: Grant; today: string }) {
  const { rows } = await loadOffWeek(grant, today);
  const people = rows
    .filter((row) => row.startDate <= today && row.endDate >= today)
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  return (
    <SectionCard title={HOME_TEXT.headings.whosOff} href="/my-leave?tab=calendar&who=team" linkLabel={WHOS_OFF_TEXT.openLabel}>
      {people.length === 0 ? (
        <Text type="supporting">{WHOS_OFF_TEXT.noOne}</Text>
      ) : (
        <VStack as="ul" gap={2}>
          {people.map((row) => (
            <li key={`${row.employeeId} ${row.startDate}`}>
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
    </SectionCard>
  );
}
