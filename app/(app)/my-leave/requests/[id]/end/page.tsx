import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { endLeaveEarlyAction } from "@/app/(app)/my-leave/actions";
import { ConfirmForm } from "@/components/leave/confirm-form";
import { CANCEL_TEXT, END_TEXT, TAB_TITLES, firstName, messageText } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { COMMON_TEXT } from "@/components/people/text";
import { formatRequestDates } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import { authorize, leaveRequestTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { getEndEarlyPreview } from "@/lib/data/leave";
import { addDays, todayInZone } from "@/lib/domain/dates";

type Params = Promise<{ id: string }>;

// End leave early: /my-leave/requests/[id]/end (006 Story 10 check 13; LV-6 red line of 5 Dec 2026).
// The person, or HR for someone (leave.end_early, as for cancel). One confirm step that says how
// many days come back, from the same rule the change runs. The action asks the guard again.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await leaveRequestTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const gate = await authorize("leave.end_early", target);
  if (!gate.ok) return {};
  return { title: TAB_TITLES.endEarly };
}

export default async function EndLeaveEarlyPage({ params }: { params: Params }) {
  const { id } = await params;
  const target = await leaveRequestTarget(id);
  if (!target) notFound();
  const gate = await authorize("leave.end_early", target);
  if (!gate.ok) return <NoAccess />;

  const today = todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
  const preview = await getEndEarlyPreview(gate.grant, today);
  if (!preview) notFound();
  const { request, result } = preview;

  // HR ending someone else's leave: the way back and the words are about that person.
  const forSomeone = request.employeeId !== gate.user.id;
  const first = forSomeone ? firstName(request.fullName) : undefined;
  const backHref = forSomeone ? `/people/${request.employeeId}/leave` : "/my-leave";

  return (
    <Page
      title={END_TEXT.title}
      back={{ label: first ? CANCEL_TEXT.backToPerson(first) : CANCEL_TEXT.back, href: backHref }}
      width="form"
    >
      <VStack gap={4}>
        <Text as="p">
          {CANCEL_TEXT.summary(
            request.typeName,
            formatRequestDates(request.startDate, request.endDate, request.halfDay),
            request.workingDays,
          )}
        </Text>
        {result.ok ? (
          <ConfirmForm
            action={endLeaveEarlyAction.bind(null, target.requestId)}
            submitLabel={END_TEXT.submit}
            cancelLabel={END_TEXT.keep}
            cancelHref={backHref}
          >
            <Text as="p">
              {result.outcome === "shortened"
                ? END_TEXT.shortened(addDays(today, -1), result.daysBack, first)
                : END_TEXT.cancelled(result.daysBack, first)}{" "}
              {END_TEXT.undoNote}
            </Text>
          </ConfirmForm>
        ) : (
          <Text as="p">{messageText(result.formError)}</Text>
        )}
      </VStack>
    </Page>
  );
}
