import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";

/** A thin bar and its "5/8" beside it. The bar is decoration; the text carries the value. */
export function ProgressLine({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <HStack gap={2} vAlign="center">
      <div aria-hidden="true" className="w-24 shrink-0">
        <ProgressBar label={`${percent}%`} isLabelHidden value={percent} variant="accent" />
      </div>
      <Text type="supporting" hasTabularNumbers>
        {done}/{total}
      </Text>
    </HStack>
  );
}
