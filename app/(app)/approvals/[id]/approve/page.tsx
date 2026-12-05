import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { approveWithNoteAction } from "@/app/(app)/approvals/actions";
import { RejectForm } from "@/components/leave/reject-form";
import {
  APPROVE_NOTE_TEXT,
  CANCEL_TEXT,
  REJECT_TEXT,
  TAB_TITLES,
  firstName,
  messageText,
} from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { formatRequestDates } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getRequestSummary } from "@/lib/data/leave";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Approve with a note: /approvals/[id]/approve (006 Story 10 check 14; LV-5 red line of
// 5 Dec 2026). Approve stays one click on the lists; this page is the "Add a note" way. The target
// comes from leaveRequestTarget(); the action asks the guard again. `?from=person` lands back on the
// person's leave.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await leaveRequestTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return {};
  const request = await getRequestSummary(gate.grant);
  if (!request) return { title: COMMON_TEXT.pageNotFound };
  return { title: TAB_TITLES.approve(firstName(request.fullName)) };
}

export default async function ApproveWithNotePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const fromPerson = (await searchParams).from === "person";
  const target = await leaveRequestTarget(id);
  if (!target) notFound();
  const gate = await authorize("leave.approve", target);
  if (!gate.ok) return <NoAccess />;
  const request = await getRequestSummary(gate.grant);
  if (!request) notFound();

  const first = firstName(request.fullName);
  const backHref = fromPerson ? `/people/${request.employeeId}/leave` : "/approvals";

  return (
    <Page
      title={APPROVE_NOTE_TEXT.title(first)}
      back={{ label: fromPerson ? CANCEL_TEXT.backToPerson(first) : REJECT_TEXT.back, href: backHref }}
      width="form"
    >
      <VStack gap={4}>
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
            action={approveWithNoteAction.bind(null, target.requestId, fromPerson ? "person" : "approvals")}
            first={first}
            cancelHref={backHref}
            approve
          />
        ) : (
          <Text as="p">{messageText("not_pending")}</Text>
        )}
      </VStack>
    </Page>
  );
}
