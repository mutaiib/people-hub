import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HOME_ONBOARDING_TEXT, HOME_TEXT } from "@/components/home/text";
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
  const seeAll = { label: HOME_TEXT.seeAll, href: "/onboarding" };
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
    <SectionCard title={HOME_TEXT.headings.onboarding} count={rows.length} seeAll={seeAll}>
      <VStack gap={1}>
      <ListRows
        rows={shown.map((row) => ({
          key: row.employeeId,
          start: <PersonAvatar name={row.fullName} />,
          middle: (
            <HStack gap={2} vAlign="center">
              <div className="w-28 shrink-0 truncate">
                <Link href={`/onboarding/${row.employeeId}`} isStandalone>
                  {row.fullName}
                </Link>
              </div>
              <div aria-hidden="true" className="min-w-0 flex-1 overflow-hidden">
                <ProgressBar
                  label={`${row.progress.done}/${row.progress.total}`}
                  isLabelHidden
                  value={row.progress.done}
                  max={Math.max(row.progress.total, 1)}
                  variant="accent"
                />
              </div>
              {/* A fixed slot that never shrinks, so the bar can't run under the count. */}
              <div className="w-9 shrink-0 text-right">
                <Text type="supporting" hasTabularNumbers>
                  {row.progress.done}/{row.progress.total}
                </Text>
              </div>
            </HStack>
          ),
          end: row.progress.overdue > 0 ? <StatusBadge kind="task" status="overdue" /> : undefined,
        }))}
      />
      {rest > 0 ? (
        <Link href="/onboarding" isStandalone>
          {HOME_ONBOARDING_TEXT.more(rest)}
        </Link>
      ) : null}
      </VStack>
    </SectionCard>
  );
}
