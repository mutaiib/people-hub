import { EmptyState } from "@astryxdesign/core/EmptyState";
import { TextLink } from "@/components/ui/link";
import { COMMON_TEXT, MY_PROFILE_TEXT } from "@/components/people/text";

// A person who doesn't exist: say so, and link back to People (Story 11 check 14).
export default function PersonNotFound() {
  return (
    <div className="p-4 md:p-6"><EmptyState
      title={MY_PROFILE_TEXT.notFound}
      headingLevel={1}
      actions={<TextLink href="/people">{COMMON_TEXT.backToPeople}</TextLink>}
    /></div>
  );
}
