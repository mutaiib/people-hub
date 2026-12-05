import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { PartBoundary } from "@/components/home/part-boundary";
import { SectionCard } from "@/components/ui/section-card";
import { UI_TEXT } from "@/components/ui/text";

type PartProps = {
  heading: string;
  seeAll?: { label: string; href: string };
  aside?: string;
  /** The part draws its own card, so its title can carry a count it reads itself. */
  isSelfFramed?: boolean;
  /** An anchor other parts can link to. */
  id?: string;
  /** The part hides itself when it has nothing to show, so it loads without a shimmer card (a card that flashes and vanishes reads as broken). */
  mayHide?: boolean;
  children: ReactNode;
};

/** One part of Home, as a card. It loads, and fails, by itself. */
export function Part({
  heading,
  seeAll,
  aside,
  isSelfFramed = false,
  id,
  mayHide = false,
  children,
}: PartProps) {
  if (isSelfFramed) {
    // A part with nothing to show renders nothing; `empty:hidden` then takes its gap away too.
    return (
      <section aria-label={heading} id={id} className="empty:hidden">
        <PartBoundary>
          <Suspense
            fallback={
              mayHide ? null : (
                <SectionCard title={heading}>
                  <PartSkeleton />
                </SectionCard>
              )
            }
          >
            {children}
          </Suspense>
        </PartBoundary>
      </section>
    );
  }
  return (
    <section aria-label={heading} id={id}>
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
    <VStack gap={3}>
      <VisuallyHidden>{UI_TEXT.loading}</VisuallyHidden>
      {/* Thin lines the height of real rows, at uneven lengths, so the card looks like it is filling in. */}
      {["100%", "85%", "92%", "70%"].map((width, index) => (
        <Skeleton key={width} height={14} width={width} index={index} />
      ))}
    </VStack>
  );
}
