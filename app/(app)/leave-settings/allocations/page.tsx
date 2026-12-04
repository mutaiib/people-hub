import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { setAllocationAction } from "@/app/(app)/leave-settings/actions";
import { AllocationForm } from "@/components/leave/allocation-form";
import { ALLOCATION_TEXT, TAB_TITLES } from "@/components/leave/text";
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
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href="/leave-settings" isStandalone hasUnderline>
          {ALLOCATION_TEXT.back}
        </Link>
        <Heading level={1}>{ALLOCATION_TEXT.title}</Heading>
      </VStack>
      <Text as="p">{ALLOCATION_TEXT.intro}</Text>
      <AllocationForm
        action={setAllocationAction}
        leaveTypes={types.map(({ id, name }) => ({ id, name }))}
        thisYear={thisYear}
        nextYear={nextYear}
        cancelHref="/leave-settings"
      />
    </VStack>
  );
}
