import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of Activity log: title and table rows.
export default function Loading() {
  return (
    <VStack gap={4} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <Skeleton width={180} height={32} />
      <VStack gap={2}>
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <Skeleton key={index} height={48} index={index} />
        ))}
      </VStack>
    </VStack>
  );
}
