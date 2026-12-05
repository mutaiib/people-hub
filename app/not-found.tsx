import type { Metadata } from "next";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";

export const metadata: Metadata = { title: "Page not found" };

// Shown inside the shell, which already has the page's one "main" area.
export default function NotFound() {
  return (
    <VStack padding={6}>
      <EmptyState
        title="Page not found"
        description="That page doesn't exist, or the person was removed."
        headingLevel={1}
        actions={
          <HStack gap={4}>
            <Link href="/people" isStandalone hasUnderline>
              Back to People
            </Link>
            <Link href="/" isStandalone hasUnderline>
              Go to Home
            </Link>
          </HStack>
        }
      />
    </VStack>
  );
}
