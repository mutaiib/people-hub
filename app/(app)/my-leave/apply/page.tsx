import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { applyLeaveAction } from "@/app/(app)/my-leave/actions";
import { ApplyForm } from "@/components/leave/apply-form";
import { availableByYear } from "@/components/leave/available-by-year";
import { APPLY_TEXT, TAB_TITLES } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { authorize, employeeTarget, requireUser } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getApplyChoices } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

// Apply for leave: /my-leave/apply (contracts/routes.md, "Apply for leave"). The person is the
// signed-in one: their id comes from the guard, never from the address.

export const metadata: Metadata = { title: TAB_TITLES.apply };

export default async function ApplyPage() {
  const user = await requireUser();
  const target = await employeeTarget(user.id);
  if (!target) notFound();
  const gate = await authorize("leave.apply", target);
  if (!gate.ok) return <NoAccess />;

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const { leaveTypes, holidays, cards, nextCards, taken } = await getApplyChoices(gate.grant, yearOf(today));

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href="/my-leave" isStandalone hasUnderline>
          {APPLY_TEXT.back}
        </Link>
        <Heading level={1}>{APPLY_TEXT.title}</Heading>
      </VStack>
      {leaveTypes.length === 0 ? (
        <Text as="p">{APPLY_TEXT.noTypes}</Text>
      ) : (
        <ApplyForm
          action={applyLeaveAction}
          leaveTypes={leaveTypes}
          available={availableByYear(cards, nextCards)}
          taken={taken}
          holidays={holidays}
          thisYear={yearOf(today)}
          cancelHref="/my-leave"
        />
      )}
    </VStack>
  );
}
