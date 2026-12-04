import { HStack } from "@astryxdesign/core/HStack";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of a profile: back link, name, job title and status, job details and direct reports.
export default function Loading() {
  return (
    <VStack gap={6} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <VStack gap={3}>
        <Skeleton width={120} height={20} />
        <VStack gap={1}>
          <Skeleton width={240} height={32} index={1} />
          <HStack gap={2}>
            <Skeleton width={160} height={20} index={1} />
            <Skeleton width={72} height={20} index={1} />
          </HStack>
        </VStack>
      </VStack>
      <VStack gap={3}>
        <Skeleton width={140} height={24} index={2} />
        <VStack gap={2}>
          {[3, 4, 5, 6, 7, 8].map((index) => (
            <Skeleton key={index} width={360} height={20} index={index} />
          ))}
        </VStack>
      </VStack>
      <VStack gap={3}>
        <Skeleton width={140} height={24} index={9} />
        <VStack gap={2}>
          {[10, 11, 12].map((index) => (
            <Skeleton key={index} height={36} index={index} />
          ))}
        </VStack>
      </VStack>
    </VStack>
  );
}
