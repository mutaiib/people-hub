import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { editLeaveTypeAction } from "@/app/(app)/leave-settings/actions";
import { LeaveTypeForm } from "@/components/leave/leave-type-form";
import { TAB_TITLES } from "@/components/leave/text";
import { TYPE_FORM_TEXT } from "@/components/leave/settings-text";
import { formatNumber } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import { trail } from "@/components/ui/crumbs";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { getLeaveType } from "@/lib/data/leave";

type Params = Promise<{ id: string }>;

// Edit leave type: /leave-settings/types/[id]/edit (contracts/routes.md, "Edit leave type").

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const gate = await authorize("leave.configure", { kind: "none" });
  // Refused: no title, so the tab shows "PeopleHub".
  if (!gate.ok) return {};
  const type = await getLeaveType(gate.grant, (await params).id);
  if (!type) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.editType(type.name) };
}

export default async function EditLeaveTypePage({ params }: { params: Params }) {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;
  const type = await getLeaveType(gate.grant, (await params).id);
  if (!type) notFound();

  return (
    <Page title={TYPE_FORM_TEXT.editTitle(type.name)} breadcrumbs={trail({ label: "Leave settings", href: "/leave-settings" }, { label: type.name })} width="form">
      <LeaveTypeForm
        mode="edit"
        action={editLeaveTypeAction.bind(null, type.id)}
        initial={{
          name: type.name,
          daysPerYear: type.daysPerYear === null ? "" : formatNumber(type.daysPerYear),
          isPaid: type.isPaid ? "paid" : "unpaid",
          isActive: type.isActive ? "on" : "",
        }}
        cancelHref="/leave-settings"
      />
    </Page>
  );
}
