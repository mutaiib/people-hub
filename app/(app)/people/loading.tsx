import { HStack } from "@astryxdesign/core/HStack";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of the directory: title, search form, count and table rows.
export default function Loading() {
  return (
    <VStack gap={4} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <Skeleton width={160} height={32} />
      <HStack gap={3} wrap="wrap">
        <Skeleton width={280} height={56} index={1} />
        <Skeleton width={220} height={56} index={1} />
        <Skeleton width={220} height={56} index={1} />
      </HStack>
      <Skeleton width={100} height={20} index={2} />
      <VStack gap={2}>
        {[3, 4, 5, 6, 7].map((index) => (
          <Skeleton key={index} height={36} index={index} />
        ))}
      </VStack>
    </VStack>
  );
}
