import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { withFrom } from "@/components/ui/crumbs";
import { PersonAvatar } from "@/components/ui/person";
import { TextLink } from "@/components/ui/link";
import { ListRows } from "@/components/ui/list-row";
import { approveFromHomeAction } from "@/app/(app)/actions";
import { HOME_TEXT } from "@/components/home/text";
import { SectionCard } from "@/components/ui/section-card";
import { ApproveButton } from "@/components/leave/approve-button";
import { RejectDialog } from "@/components/leave/request-dialogs";
import { requestFacts } from "@/components/leave/request-facts";
import { APPROVALS_TEXT, LABELS } from "@/components/leave/text";
import { formatDays, formatRelativeDay, formatShortRange } from "@/components/ui/format";
import { companyToday } from "@/components/ui/today";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { loadPending } from "@/app/(app)/_home/reads";

/** The oldest few; the title counts them all and its arrow opens Approvals (Story 11 check 32). */
const SHOWN = 3;

/**
 * Home, "Waiting for your approval": the oldest requests, with "Approve" right there as each row's
 * main action. The title carries the count; its arrow opens Approvals (HR with none of her own: all
 * waiting, LV-5).
 */
export async function ApprovalsPart({ grant }: { grant: Grant }) {
  const waiting = await loadPending(grant);
  const isHr = grant.user.role === "hr_admin";
  const today = companyToday();
  // HR sees the count in the figures above, so an empty card would only repeat it.
  if (isHr && waiting.length === 0) return null;

  const href = isHr && waiting.length === 0 ? "/approvals?show=all" : "/approvals";

  return (
    <SectionCard title={HOME_TEXT.headings.approvals} count={waiting.length} href={href} linkLabel={APPROVALS_TEXT.openLabel}>
      {waiting.length === 0 ? (
        <EmptyList title={APPROVALS_TEXT.empty} />
      ) : (
        <ListRows
          rows={waiting.slice(0, SHOWN).map((row) => {
            const when = [formatDays(row.workingDays), formatRelativeDay(row.startDate, today), row.leftAfter === null ? LABELS.noLimit : APPROVALS_TEXT.leftAfter(row.leftAfter)].filter(Boolean).join(" · ");
            return {
              key: row.requestId,
              start: <PersonAvatar name={row.fullName} size="md" />,
              middle: (
                <VStack gap={0}>
                  <HStack gap={2} wrap="wrap" vAlign="baseline">
                    <span className="whitespace-nowrap">
                      <TextLink href={withFrom(`/people/${row.employeeId}`, "home")}>{row.fullName}</TextLink>
                    </span>
                    <Text hasTabularNumbers>{`${row.typeName} · ${formatShortRange(row.startDate, row.endDate, row.halfDay, today)}`}</Text>
                  </HStack>
                  <Text as="p" type="supporting" hasTabularNumbers>
                    {row.reason ? `${row.reason} · ${when}` : when}
                  </Text>
                </VStack>
              ),
              end: (
                <ApproveButton action={approveFromHomeAction.bind(null, row.requestId)} request={requestFacts(row)} noteFrom="home">
                  <RejectDialog request={requestFacts(row)} from="home" />
                </ApproveButton>
              ),
            };
          })}
        />
      )}
    </SectionCard>
  );
}
