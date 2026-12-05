import type { Metadata } from "next";
import { setAllocationAction } from "@/app/(app)/leave-settings/actions";
import { AllocationForm } from "@/components/leave/allocation-form";
import { TAB_TITLES } from "@/components/leave/text";
import { ALLOCATION_TEXT } from "@/components/leave/settings-text";
import { Page } from "@/components/ui/page";
import { trail } from "@/components/ui/crumbs";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listLeaveTypes } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";

// Set days for everyone: /leave-settings/allocations (contracts/routes.md, "Set days for everyone").

export const metadata: Metadata = { title: TAB_TITLES.allocations };

export default async function AllocationsPage() {
  const gate = await authorize("leave.configure", { kind: "none" });
  if (!gate.ok) return <NoAccess />;

  const types = await listLeaveTypes(gate.grant);
  const { thisYear, nextYear } = parseYear(undefined, todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));

  return (
    <Page title={ALLOCATION_TEXT.title} breadcrumbs={trail({ label: "Leave settings", href: "/leave-settings" }, { label: ALLOCATION_TEXT.title })} help="Replaces what everyone has now. No request changes." width="form">
      <AllocationForm
        action={setAllocationAction}
        leaveTypes={types.map(({ id, name }) => ({ id, name }))}
        thisYear={thisYear}
        nextYear={nextYear}
        cancelHref="/leave-settings"
      />
    </Page>
  );
}
