import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of the sign-in list: a heading, the notice, then six buttons with a line under each.
export default function Loading() {
  return (
    <VStack as="main" gap={4} padding={6} maxWidth={560}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <Skeleton width={280} height={32} />
      <Skeleton height={48} index={1} />
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <VStack key={row} gap={1}>
          <Skeleton width="100%" height={32} index={row + 2} />
          <Skeleton width={160} height={16} index={row + 2} />
        </VStack>
      ))}
    </VStack>
  );
}
