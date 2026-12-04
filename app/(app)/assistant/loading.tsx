import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of the HR assistant: heading, two lines and the form.
export default function Loading() {
  return (
    <VStack gap={6} padding={6} maxWidth={560}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <VStack gap={2}>
        <Skeleton width={180} height={32} />
        <Skeleton height={20} index={1} />
        <Skeleton height={20} index={2} />
      </VStack>
      <VStack gap={3}>
        <Skeleton width={120} height={20} index={3} />
        <Skeleton height={96} index={4} />
        <Skeleton width={72} height={32} index={5} />
      </VStack>
    </VStack>
  );
}
