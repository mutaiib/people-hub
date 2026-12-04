import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { addLeaveTypeAction } from "@/app/(app)/leave-settings/actions";
import { LeaveTypeForm } from "@/components/leave/leave-type-form";
import { TAB_TITLES, TYPE_FORM_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";

// Add leave type: /leave-settings/types/new (contracts/routes.md, "Add leave type").

export const metadata: Metadata = { title: TAB_TITLES.addType };

export default async function AddLeaveTypePage() {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href="/leave-settings" isStandalone hasUnderline>
          {TYPE_FORM_TEXT.back}
        </Link>
        <Heading level={1}>{TYPE_FORM_TEXT.addTitle}</Heading>
      </VStack>
      <LeaveTypeForm mode="add" action={addLeaveTypeAction} cancelHref="/leave-settings" />
    </VStack>
  );
}
