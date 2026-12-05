import { StopPage } from "@/components/ui/stop-page";
import { COMMON_TEXT, MY_PROFILE_TEXT } from "@/components/people/text";

// A person who doesn't exist: say so, and link back to People (Story 11 check 14).
export default function PersonNotFound() {
  return (
    <StopPage
      title="Person not found"
      sentence={MY_PROFILE_TEXT.notFound}
      back={{ label: COMMON_TEXT.backToPeople, href: "/people" }}
    />
  );
}
