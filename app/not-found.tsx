import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";

export default function NotFound() {
  return (
    <VStack as="main" padding={6}>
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
