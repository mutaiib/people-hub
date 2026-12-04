import { Suspense, type ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { PartBoundary } from "@/components/home/part-boundary";

/** One part of Home. It loads, and fails, by itself. */
export function Part({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <VStack gap={3}>
        <Heading level={2}>{heading}</Heading>
        <PartBoundary>
          <Suspense fallback={<PartSkeleton />}>{children}</Suspense>
        </PartBoundary>
      </VStack>
    </section>
  );
}

function PartSkeleton() {
  return (
    <VStack gap={2}>
      <VisuallyHidden>Loading</VisuallyHidden>
      {[1, 2, 3].map((index) => (
        <Skeleton key={index} height={48} index={index} />
      ))}
    </VStack>
  );
}
