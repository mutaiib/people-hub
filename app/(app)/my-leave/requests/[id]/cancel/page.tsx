import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { cancelLeaveAction } from "@/app/(app)/my-leave/actions";
import { ConfirmForm } from "@/components/leave/confirm-form";
import { CANCEL_TEXT, PENDING_TEXT, TAB_TITLES, firstName, messageText } from "@/components/leave/text";
import { formatRequestDates } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getRequestSummary } from "@/lib/data/leave";
import { todayInZone } from "@/lib/domain/dates";

type Params = Promise<{ id: string }>;

// Confirm cancel: /my-leave/requests/[id]/cancel (contracts/routes.md, "Confirm cancel"). The target
// comes from leaveRequestTarget(), and the read gets only the grant, never the id from the address.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await leaveRequestTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  // Refused: no title, so the tab shows "PeopleHub".
  const gate = await authorize("leave.cancel", target);
  if (!gate.ok) return {};
  return { title: TAB_TITLES.cancel };
}

export default async function CancelRequestPage({ params }: { params: Params }) {
  const { id } = await params;
  const target = await leaveRequestTarget(id);
  if (!target) notFound();
  const gate = await authorize("leave.cancel", target);
  if (!gate.ok) return <NoAccess />;
  const request = await getRequestSummary(gate.grant);
  if (!request) notFound();

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  // What the page offers. The rule decides again when the action runs.
  const approved = request.status === "approved";
  const canCancel = request.status === "pending" || (approved && request.startDate > today);
  // HR cancelling someone else's leave (006 Story 10 check 6): the way back and the words are about
  // that person. The guard already said HR may.
  const forSomeone = request.employeeId !== gate.user.id;
  const first = firstName(request.fullName);
  const backHref = forSomeone ? `/people/${request.employeeId}/leave` : "/my-leave";

  return (
    <Page title={CANCEL_TEXT.title} back={{ label: forSomeone ? CANCEL_TEXT.backToPerson(first) : CANCEL_TEXT.back, href: backHref }} width="form">
      <Text as="p">
        {CANCEL_TEXT.summary(
          request.typeName,
          formatRequestDates(request.startDate, request.endDate, request.halfDay),
          request.workingDays,
        )}
      </Text>
      {canCancel ? (
        <ConfirmForm
          action={cancelLeaveAction.bind(null, target.requestId)}
          submitLabel={CANCEL_TEXT.submit}
          cancelLabel={CANCEL_TEXT.keep}
          cancelHref={backHref}
          pendingLabel={PENDING_TEXT.cancel}
        >
          <Text as="p">{forSomeone ? CANCEL_TEXT.textFor(first) : CANCEL_TEXT.text}</Text>
        </ConfirmForm>
      ) : (
        <Text as="p">{messageText(approved ? "leave_started" : "not_cancellable")}</Text>
      )}
    </Page>
  );
}
