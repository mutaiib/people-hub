import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { rejectFromPersonLeaveAction, rejectLeaveAction } from "@/app/(app)/approvals/actions";
import { RejectForm } from "@/components/leave/reject-form";
import { CANCEL_TEXT, REJECT_TEXT, TAB_TITLES, firstName, messageText } from "@/components/leave/text";
import { formatRequestDates } from "@/components/ui/format";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getRequestSummary } from "@/lib/data/leave";

type Params = Promise<{ id: string }>;

// Reject a request: /approvals/[id]/reject (contracts/routes.md, "Reject a request"). The target
// comes from leaveRequestTarget(), and the read gets only the grant, never the id from the address.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await leaveRequestTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  // Refused: no title, so the tab shows "PeopleHub".
  const gate = await authorize("leave.reject", target);
  if (!gate.ok) return {};
  const request = await getRequestSummary(gate.grant);
  if (!request) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.reject(firstName(request.fullName)) };
}

export default async function RejectPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  // Opened from a person's leave page (006 Story 10 check 5): back there, and the action lands there.
  const fromPerson = (await searchParams).from === "person";
  const target = await leaveRequestTarget(id);
  if (!target) notFound();
  const gate = await authorize("leave.reject", target);
  if (!gate.ok) return <NoAccess />;
  const request = await getRequestSummary(gate.grant);
  if (!request) notFound();

  const first = firstName(request.fullName);
  const backHref = fromPerson ? `/people/${request.employeeId}/leave` : "/approvals";

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href={backHref} isStandalone hasUnderline>
          {fromPerson ? CANCEL_TEXT.backToPerson(first) : REJECT_TEXT.back}
        </Link>
        <Heading level={1}>{REJECT_TEXT.title(first)}</Heading>
      </VStack>
      <VStack gap={1}>
        <Text as="p">
          {REJECT_TEXT.summary(
            request.typeName,
            formatRequestDates(request.startDate, request.endDate, request.halfDay),
            request.workingDays,
          )}
        </Text>
        <Text as="p">{REJECT_TEXT.reason(request.reason)}</Text>
      </VStack>
      {request.status === "pending" ? (
        <RejectForm
          action={(fromPerson ? rejectFromPersonLeaveAction : rejectLeaveAction).bind(null, target.requestId)}
          first={first}
          cancelHref={backHref}
        />
      ) : (
        <Text as="p">{messageText("not_pending")}</Text>
      )}
    </VStack>
  );
}
