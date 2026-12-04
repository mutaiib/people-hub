import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of Approvals: title, count and table rows.
export default function Loading() {
  return (
    <VStack gap={4} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <Skeleton width={160} height={32} />
      <Skeleton width={240} height={20} index={1} />
      <VStack gap={2}>
        {[2, 3, 4, 5, 6, 7].map((index) => (
          <Skeleton key={index} height={48} index={index} />
        ))}
      </VStack>
    </VStack>
  );
}
