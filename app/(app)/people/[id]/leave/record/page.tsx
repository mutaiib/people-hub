import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { recordLeaveAction } from "@/app/(app)/people/[id]/leave/actions";
import { ApplyForm } from "@/components/leave/apply-form";
import { availableByYear } from "@/components/leave/available-by-year";
import { APPLY_TEXT, RECORD_TEXT, firstName } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { Page } from "@/components/ui/page";
import { PEOPLE_CRUMB, readFrom, rootCrumb, trail, withFrom } from "@/components/ui/crumbs";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getApplyChoices } from "@/lib/data/leave";
import { getProfile } from "@/lib/data/people";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

type Params = Promise<{ id: string }>;

// Record leave for someone: /people/[id]/leave/record (006 Story 10 check 6; PRD LV-6 and §5 red
// lines of 5 Dec 2026). HR only, never for herself (leave.record). The same form as applying, for
// that person: their balances, their dates already taken, with a required reason. The person comes
// from employeeTarget(); the action asks the guard again.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const gate = await authorize("leave.record", target);
  if (!gate.ok) return {};
  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return {};
  const person = await getProfile(profileGate.grant);
  return person ? { title: RECORD_TEXT.tabTitle(person.fullName) } : { title: COMMON_TEXT.pageNotFound };
}

export default async function RecordLeavePage({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const from = readFrom((await searchParams).from);
  const target = await employeeTarget(id);
  if (!target) notFound();
  const gate = await authorize("leave.record", target);
  if (!gate.ok) return <NoAccess />;
  const profileGate = await authorize("employee.view", target);
  if (!profileGate.ok) return <NoAccess />;
  const person = await getProfile(profileGate.grant);
  if (!person) notFound();

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const { leaveTypes, holidays, cards, nextCards, taken } = await getApplyChoices(gate.grant, yearOf(today));
  const first = firstName(person.fullName);
  const profileHref = `/people/${target.employeeId}`;
  const backHref = withFrom(`${profileHref}/leave`, from);

  return (
    <Page
      title={RECORD_TEXT.title(first)}
      breadcrumbs={trail(rootCrumb(from, PEOPLE_CRUMB), { label: person.fullName, href: withFrom(profileHref, from) }, { label: "Leave and days left", href: backHref }, { label: "Record leave" })}
      help={RECORD_TEXT.help(first)}
      width="split"
    >
      {leaveTypes.length === 0 ? (
        <Text as="p">{APPLY_TEXT.noTypes}</Text>
      ) : (
        <ApplyForm
          action={recordLeaveAction.bind(null, target.employeeId)}
          leaveTypes={leaveTypes}
          available={availableByYear(cards, nextCards)}
          taken={taken}
          holidays={holidays}
          thisYear={yearOf(today)}
          cancelHref={backHref}
          record={{
            first,
            submit: RECORD_TEXT.submit,
            reason: RECORD_TEXT.reason,
            reasonHelp: RECORD_TEXT.reasonHelp(first),
          }}
        />
      )}
    </Page>
  );
}
