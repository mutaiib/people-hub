"use client";

import { usePathname } from "next/navigation";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";

/** Who each page is for, by the first part of its address. A page not listed keeps the plain words. */
const AUDIENCE: Record<string, string> = {
  "leave-settings": "Leave settings is for HR admins.",
  "activity-log": "The Activity log is for HR admins.",
  onboarding: "Onboarding is for HR admins, managers and new hires.",
  approvals: "Approvals is for managers and HR admins.",
  "my-team": "My team is for managers with a team.",
};

export function NoAccess() {
  const first = (usePathname() ?? "").split("/")[1] ?? "";
  const audience = AUDIENCE[first];
  return (
    <EmptyState
      title="You don't have access to this"
      description={audience}
      headingLevel={1}
      actions={
        <Link href="/" isStandalone hasUnderline>
          Go to Home
        </Link>
      }
    />
  );
}
