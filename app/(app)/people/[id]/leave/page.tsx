import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { BalanceCards } from "@/components/leave/balance-cards";
import { RequestTable } from "@/components/leave/request-table";
import { BALANCE_TEXT, PERSON_LEAVE_TEXT, TAB_TITLES, firstName } from "@/components/leave/text";
import { YearSwitch } from "@/components/leave/year-switch";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getLeaveOverview } from "@/lib/data/leave";
import { getProfile } from "@/lib/data/people";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// A person's leave: /people/[id]/leave (contracts/routes.md, "A person's leave"). The target comes
// from employeeTarget(), and each data function gets only the grant for its own action.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  // Refused: no title, so the tab shows "PeopleHub".
  const viewGate = await authorize("leave.view", target);
  if (!viewGate.ok) return {};
  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return {};
  const person = await getProfile(profileGate.grant);
  if (!person) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.personLeave(person.fullName) };
}

export default async function PersonLeavePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const viewGate = await authorize("leave.view", target);
  if (!viewGate.ok) return <NoAccess />;
  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return <NoAccess />;
  const person = await getProfile(profileGate.grant);
  if (!person) notFound();

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const { year, thisYear, nextYear } = parseYear((await searchParams).year, today);
  const { cards, requests } = await getLeaveOverview(viewGate.grant, year);

  const first = firstName(person.fullName);
  const profileHref = `/people/${target.employeeId}`;

  return (
    <VStack gap={6} padding={6}>
      <VStack gap={3}>
        <Link href={profileHref} isStandalone hasUnderline>
          {PERSON_LEAVE_TEXT.back(first)}
        </Link>
        <Heading level={1}>{PERSON_LEAVE_TEXT.title(person.fullName)}</Heading>
      </VStack>
      <VStack gap={3}>
        <Heading level={2}>{BALANCE_TEXT.heading(year)}</Heading>
        <YearSwitch basePath={`${profileHref}/leave`} year={year} thisYear={thisYear} nextYear={nextYear} />
        <BalanceCards cards={cards} />
      </VStack>
      <VStack gap={3}>
        <Heading level={2}>{PERSON_LEAVE_TEXT.requestsHeading}</Heading>
        <RequestTable
          requests={requests}
          caption={PERSON_LEAVE_TEXT.caption}
          emptyText={PERSON_LEAVE_TEXT.noRequests(first)}
          showCancel={false}
        />
      </VStack>
    </VStack>
  );
}
