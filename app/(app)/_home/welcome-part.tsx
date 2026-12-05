import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { MY_TASKS_TEXT, WELCOME_TEXT } from "@/components/home/text";
import { SectionCard } from "@/components/ui/section-card";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * A new hire's Home: a welcome and how far through the checklist they are, as a bar with the same
 * facts in words ("Your first weeks: 5 of 8 done") and the next task named.
 */
export function WelcomePart({
  firstName,
  progress,
  nextHref,
}: {
  firstName: string;
  /** Where the next task is done. */
  nextHref?: string;
  progress: { done: number; total: number; nextTitle: string | null; nextOverdue: boolean };
}) {
  const { done, total, nextTitle, nextOverdue } = progress;
  return (
    <SectionCard title={WELCOME_TEXT.heading(firstName)}>
      <VStack gap={4}>
        <Text as="p" weight="medium" hasTabularNumbers>
          {WELCOME_TEXT.progress(done, total)}
        </Text>
        <div aria-hidden="true">
          <ProgressBar label={WELCOME_TEXT.barLabel} isLabelHidden value={done} max={Math.max(total, 1)} variant="accent" />
        </div>
        {nextTitle ? (
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text as="p" type="supporting">
                {WELCOME_TEXT.next(nextTitle)}
              </Text>
              {/* Overdue says so here too, as on the checklist (Story 12 check 18). */}
              {nextOverdue ? <StatusBadge kind="task" status="overdue" /> : null}
            </HStack>
            {nextHref ? <Button label={MY_TASKS_TEXT.openTask} href={nextHref} variant="primary" /> : null}
          </HStack>
        ) : null}
      </VStack>
    </SectionCard>
  );
}
