import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { PartBoundary } from "@/components/home/part-boundary";
import { SectionCard } from "@/components/ui/section-card";
import { UI_TEXT } from "@/components/ui/text";

/** One part of Home, as a card. It loads, and fails, by itself. */
export function Part({ heading, seeAll, aside, children }: { heading: string; seeAll?: { label: string; href: string }; aside?: string; children: ReactNode }) {
  return (
    <section aria-label={heading}>
      <SectionCard title={heading} seeAll={seeAll} aside={aside}>
        <PartBoundary>
          <Suspense fallback={<PartSkeleton />}>{children}</Suspense>
        </PartBoundary>
      </SectionCard>
    </section>
  );
}

function PartSkeleton() {
  return (
    <VStack gap={2}>
      <VisuallyHidden>{UI_TEXT.loading}</VisuallyHidden>
      {[1, 2, 3].map((index) => (
        <Skeleton key={index} height={48} index={index} />
      ))}
    </VStack>
  );
}
