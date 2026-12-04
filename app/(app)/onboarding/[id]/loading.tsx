import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of one checklist: back link, title, join line, progress line and table rows.
export default function Loading() {
  return (
    <VStack gap={4} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <VStack gap={3}>
        <Skeleton width={180} height={20} />
        <Skeleton width={280} height={32} index={1} />
        <Skeleton width={220} height={20} index={1} />
      </VStack>
      <Skeleton width={260} height={20} index={2} />
      <VStack gap={2}>
        {[3, 4, 5, 6, 7, 8, 9, 10].map((index) => (
          <Skeleton key={index} height={40} index={index} />
        ))}
      </VStack>
    </VStack>
  );
}
