import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HOME_TEXT } from "@/components/home/text";
import { TextLink } from "@/components/ui/link";
import { ONBOARDING_TEXT, doneOfText } from "@/components/onboarding/text";
import { MoreRow } from "@/app/(app)/_home/more-row";
import { SectionCard } from "@/components/ui/section-card";
import { PersonAvatar } from "@/components/ui/person";
import type { Grant } from "@/lib/auth/guard";
import { loadNewHires } from "@/app/(app)/_home/reads";

/** How many new hires Home shows; the title counts them all and its arrow opens the rest. */
const SHOWN = 3;

/**
 * Home, "Onboarding" (Story 11 check 38): one line per new hire, at most three, overdue checklists
 * first, then the least done. Each line is an avatar, the name (a link to the checklist), a thin
 * bar and "3 of 8". Nothing else.
 */
export async function OnboardingPart({ grant, today }: { grant: Grant; today: string }) {
  const rows = await loadNewHires(grant, today);
  // Nobody onboarding: the card stays off Home.
  if (rows.length === 0) return null;

  const ratio = (done: number, total: number) => (total === 0 ? 1 : done / total);
  const sorted = [...rows].sort(
    (a, b) =>
      Number(b.progress.overdue > 0) - Number(a.progress.overdue > 0) ||
      ratio(a.progress.done, a.progress.total) - ratio(b.progress.done, b.progress.total),
  );
  const shown = sorted.slice(0, SHOWN);

  return (
    <SectionCard title={HOME_TEXT.headings.onboarding} href="/onboarding" linkLabel={HOME_TEXT.openOnboarding}>
      <VStack as="ul" gap={4}>
        {shown.map((row) => (
          <li key={row.employeeId} className="flex items-center gap-3">
            <PersonAvatar name={row.fullName} size="stack" />
            {/* A long name ends in "…" and shows whole on hover (006 Story 12 check 17). */}
            <span className="w-32 min-w-0 shrink-0 truncate" title={row.fullName}>
              <TextLink href={`/onboarding/${row.employeeId}`}>{row.fullName}</TextLink>
            </span>
            {row.progress.total === 0 ? (
              // A checklist with no tasks has nothing to fill (check 39 QA): words, not an empty bar.
              <span className="min-w-0 flex-1">
                <Text type="supporting">{ONBOARDING_TEXT.noTasks}</Text>
              </span>
            ) : (
            // The bar gives way in a narrow card, so it never runs over "5 of 8" (check 17).
            <div className="min-w-0 flex-1 overflow-hidden" role="img" aria-label={doneOfText(row.progress.done, row.progress.total)}>
              <div aria-hidden="true" className="[&_*]:!h-1.5 [&_*]:!min-w-0">
                <ProgressBar
                  label={doneOfText(row.progress.done, row.progress.total)}
                  isLabelHidden
                  value={row.progress.done}
                  max={Math.max(row.progress.total, 1)}
                  variant="accent"
                />
              </div>
            </div>
            )}
            {row.progress.total === 0 ? null : (
              <span className="shrink-0">
                <Text type="supporting" hasTabularNumbers>
                  {`${row.progress.done} of ${row.progress.total}`}
                </Text>
              </span>
            )}
          </li>
        ))}
      </VStack>
      {sorted.length > SHOWN ? <MoreRow href="/onboarding" count={sorted.length - SHOWN} /> : null}
    </SectionCard>
  );
}
