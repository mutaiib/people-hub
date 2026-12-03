import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";

export function NoAccess() {
  return (
    <EmptyState
      title="You don't have access to this"
      headingLevel={1}
      actions={
        <Link href="/" isStandalone hasUnderline>
          Go to Home
        </Link>
      }
    />
  );
}
