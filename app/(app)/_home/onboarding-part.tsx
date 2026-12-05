import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HOME_ONBOARDING_TEXT, HOME_TEXT } from "@/components/home/text";
import { TextLink } from "@/components/ui/link";
import { doneOfText } from "@/components/onboarding/text";
import { SectionCard } from "@/components/ui/section-card";
import { ListRows } from "@/components/ui/list-row";
import { PersonAvatar } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { loadNewHires } from "@/app/(app)/_home/reads";
import { todayInZone } from "@/lib/domain/dates";

/** How many new hires Home shows; the rest are one "See all" away. */
const SHOWN = 5;

/**
 * Home, "Onboarding": a gist. Overdue checklists first, then the least done, top five; each row is
 * the person, an Overdue badge when late, a wide bar and "5/8", and links to the checklist.
 */
export async function OnboardingPart({ grant }: { grant: Grant }) {
  const rows = await loadNewHires(grant, todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
    // Nobody onboarding: the figure above says 0, so the card stays off Home.
  if (rows.length === 0) return null;

  const ratio = (done: number, total: number) => (total === 0 ? 1 : done / total);
  const sorted = [...rows].sort(
    (a, b) =>
      Number(b.progress.overdue > 0) - Number(a.progress.overdue > 0) ||
      ratio(a.progress.done, a.progress.total) - ratio(b.progress.done, b.progress.total),
  );
  const shown = sorted.slice(0, SHOWN);
  const rest = rows.length - shown.length;

  return (
    <SectionCard title={HOME_TEXT.headings.onboarding} count={rows.length} href="/onboarding" linkLabel={HOME_TEXT.openOnboarding}>
      <VStack gap={2}>
      <ListRows
        rows={shown.map((row) => ({
          key: row.employeeId,
          start: <PersonAvatar name={row.fullName} />,
          middle: (
            <VStack gap={1}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <TextLink href={`/onboarding/${row.employeeId}`}>{row.fullName}</TextLink>
                {row.progress.overdue > 0 ? <StatusBadge kind="task" status="overdue" /> : null}
              </HStack>
              <HStack gap={3} vAlign="center">
                <div aria-hidden="true" className="min-w-0 flex-1 overflow-hidden">
                  <ProgressBar
                    label={doneOfText(row.progress.done, row.progress.total)}
                    isLabelHidden
                    value={row.progress.done}
                    max={Math.max(row.progress.total, 1)}
                    variant="accent"
                  />
                </div>
                <Text type="supporting" hasTabularNumbers>
                  {doneOfText(row.progress.done, row.progress.total)}
                </Text>
              </HStack>
            </VStack>
          ),
        }))}
      />
      {rest > 0 ? (
        <TextLink href="/onboarding">{HOME_ONBOARDING_TEXT.more(rest)}</TextLink>
      ) : null}
      </VStack>
    </SectionCard>
  );
}
