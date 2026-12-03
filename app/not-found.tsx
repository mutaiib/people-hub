import type { Metadata } from "next";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";

export const metadata: Metadata = { title: "Page not found" };

// Shown inside the shell, which already has the page's one "main" area.
export default function NotFound() {
  return (
    <VStack padding={6}>
      <EmptyState
        title="Page not found"
        headingLevel={1}
        actions={
          <Link href="/" isStandalone hasUnderline>
            Go to Home
          </Link>
        }
      />
    </VStack>
  );
}
