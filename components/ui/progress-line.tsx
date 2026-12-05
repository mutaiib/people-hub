import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";

/** A thin bar and its "5/8" beside it. The bar is decoration; the text carries the value. */
export function ProgressLine({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <HStack gap={2} vAlign="center">
      <VStack aria-hidden="true" width={96}>
        <ProgressBar label={`${percent}%`} isLabelHidden value={percent} variant="accent" />
      </VStack>
      <Text type="supporting" hasTabularNumbers>
        {done}/{total}
      </Text>
    </HStack>
  );
}
