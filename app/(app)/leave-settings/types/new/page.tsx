import type { Metadata } from "next";
import { addLeaveTypeAction } from "@/app/(app)/leave-settings/actions";
import { LeaveTypeForm } from "@/components/leave/leave-type-form";
import { TAB_TITLES } from "@/components/leave/text";
import { TYPE_FORM_TEXT } from "@/components/leave/settings-text";
import { Page } from "@/components/ui/page";
import { trail } from "@/components/ui/crumbs";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";

// Add leave type: /leave-settings/types/new (contracts/routes.md, "Add leave type").

export const metadata: Metadata = { title: TAB_TITLES.addType };

export default async function AddLeaveTypePage() {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;

  return (
    <Page title={TYPE_FORM_TEXT.addTitle} breadcrumbs={trail({ label: "Leave settings", href: "/leave-settings" }, { label: TYPE_FORM_TEXT.addTitle })} width="form">
      <LeaveTypeForm mode="add" action={addLeaveTypeAction} cancelHref="/leave-settings" />
    </Page>
  );
}
