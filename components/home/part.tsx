import type { ReactNode } from "react";
import { PartBoundary } from "@/components/home/part-boundary";
import { SectionCard } from "@/components/ui/section-card";

type PartProps = {
  heading: string;
  href?: string;
  linkLabel?: string;
  aside?: string;
  /** The part draws its own card, so its title can carry a count it reads itself. */
  isSelfFramed?: boolean;
  /** An anchor other parts can link to. */
  id?: string;
  /** The part hides itself when it has nothing to show. */
  mayHide?: boolean;
  /** Placement classes, such as the card's order on a phone. */
  className?: string;
  children: ReactNode;
};

/** One part of Home, as a card. It loads, and fails, by itself. */
export function Part({
  heading,
  href,
  linkLabel,
  aside,
  isSelfFramed = false,
  id,
  className = "",
  children,
}: PartProps) {
  if (isSelfFramed) {
    // A part with nothing to show renders nothing; `empty:hidden` then takes its gap away too.
    return (
      <section aria-label={heading} id={id} className={`empty:hidden ${className}`}>
        <PartBoundary>{children}</PartBoundary>
      </section>
    );
  }
  return (
    <section aria-label={heading} id={id} className={className || undefined}>
      <SectionCard title={heading} href={href} linkLabel={linkLabel} aside={aside}>
        <PartBoundary>{children}</PartBoundary>
      </SectionCard>
    </section>
  );
}
