import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { WELCOME_TEXT } from "@/components/home/text";
import { SectionCard } from "@/components/ui/section-card";

/**
 * A new hire's Home: a welcome and how far through the checklist they are, as a bar with the same
 * facts in words ("Your first weeks: 5 of 8 done") and the next task named.
 */
export function WelcomePart({
  firstName,
  progress,
}: {
  firstName: string;
  progress: { done: number; total: number; nextTitle: string | null };
}) {
  const { done, total, nextTitle } = progress;
  return (
    <SectionCard title={WELCOME_TEXT.heading(firstName)}>
      <VStack gap={3}>
        <Text as="p" weight="medium" hasTabularNumbers>
          {WELCOME_TEXT.progress(done, total)}
        </Text>
        <div aria-hidden="true">
          <ProgressBar label={WELCOME_TEXT.barLabel} isLabelHidden value={done} max={Math.max(total, 1)} variant="accent" />
        </div>
        {nextTitle ? (
          <Text as="p" type="supporting">
            {WELCOME_TEXT.next(nextTitle)}
          </Text>
        ) : null}
      </VStack>
    </SectionCard>
  );
}
