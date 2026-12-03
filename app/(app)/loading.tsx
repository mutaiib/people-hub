import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of a section page: a title and one line.
export default function Loading() {
  return (
    <VStack gap={2} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <Skeleton width={200} height={32} />
      <Skeleton width={360} height={20} index={1} />
    </VStack>
  );
}
