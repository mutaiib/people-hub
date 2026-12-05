import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { BalanceCards } from "@/components/leave/balance-cards";
import { RequestTable } from "@/components/leave/request-table";
import { BALANCE_TEXT, MY_LEAVE_NOTICES, MY_LEAVE_TEXT } from "@/components/leave/text";
import { YearSwitch } from "@/components/leave/year-switch";
import { NoAccess } from "@/components/no-access";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getLeaveOverview } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";
import { SECTIONS } from "@/lib/domain/sections";

// My leave: /my-leave (contracts/routes.md, "My leave"). The person is the signed-in one: their id
// comes from the guard, never from the address.

const section = SECTIONS.find(({ id }) => id === "my_leave")!;

export const metadata: Metadata = { title: section.label };

/** The notice to show: one of the known values, or nothing. "Sent" names who decides (006 T073). */
function readNotice(value: string | string[] | undefined, approverName: string | null): string | undefined {
  if (value === "applied") return MY_LEAVE_NOTICES.applied(approverName);
  if (value === "ended") return MY_LEAVE_NOTICES.ended;
  return value === "cancelled" ? MY_LEAVE_NOTICES.cancelled : undefined;
}

export default async function MyLeavePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "my_leave" });
  if (!gate.ok) return <NoAccess />;
  const target = await employeeTarget(gate.user.id);
  if (!target) notFound();
  const viewGate = await authorize("leave.view", target);
  if (!viewGate.ok) return <NoAccess />;

  // Only decides whether the button shows: the apply page and its action ask the guard again.
  const applyGate = await authorize("leave.apply", target);

  const query = await searchParams;
  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const { year, thisYear, nextYear } = parseYear(query.year, today);
  const { cards, requests, approverName } = await getLeaveOverview(viewGate.grant, year);
  const notice = readNotice(query.notice, approverName);

  return (
    <VStack gap={6} padding={6}>
      {/* Always on the page, so a screen reader hears a notice that arrives without a new page. */}
      <VisuallyHidden as="div" role="status">
        {notice}
      </VisuallyHidden>
      <VStack gap={3}>
        {notice ? <Banner status="success" title={notice} /> : null}
        <Heading level={1}>{MY_LEAVE_TEXT.title}</Heading>
        {applyGate.ok ? (
          <HStack>
            <Button label={MY_LEAVE_TEXT.applyButton} href="/my-leave/apply" variant="primary" />
          </HStack>
        ) : null}
      </VStack>
      <VStack gap={3}>
        <Heading level={2}>{BALANCE_TEXT.heading(year)}</Heading>
        <YearSwitch basePath="/my-leave" year={year} thisYear={thisYear} nextYear={nextYear} />
        <BalanceCards cards={cards} />
      </VStack>
      <VStack gap={3}>
        <Heading level={2}>{MY_LEAVE_TEXT.requestsHeading}</Heading>
        <RequestTable
          requests={requests}
          caption={MY_LEAVE_TEXT.caption}
          emptyText={MY_LEAVE_TEXT.noRequests}
          waitingFor={{ approverName }}
          showCancel
          today={today}
        />
      </VStack>
    </VStack>
  );
}
