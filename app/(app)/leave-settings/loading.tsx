import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";

// The shape of Leave settings: title and two tables.
export default function Loading() {
  return (
    <VStack gap={6} padding={6}>
      <VisuallyHidden as="div" role="status">
        Loading
      </VisuallyHidden>
      <Skeleton width={200} height={32} />
      {[0, 1].map((table) => (
        <VStack key={table} gap={2}>
          <Skeleton width={160} height={24} index={1} />
          {[2, 3, 4, 5].map((index) => (
            <Skeleton key={index} height={36} index={index} />
          ))}
        </VStack>
      ))}
    </VStack>
  );
}
