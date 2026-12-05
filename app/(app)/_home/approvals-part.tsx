import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { approveFromHomeAction } from "@/app/(app)/actions";
import { HOME_APPROVALS_TEXT, seeAllApprovals } from "@/components/home/text";
import { ApproveButton } from "@/components/leave/approve-button";
import { RequestDates } from "@/components/leave/request-dates";
import { APPROVALS_TEXT, HR_APPROVALS_TEXT, LABELS, waitingCount } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { formatDays } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { listPendingForApprover } from "@/lib/data/leave";

const SHOWN = 5;

/**
 * Home, "Waiting for your approval": the oldest requests, with "Approve" right there. It is the
 * main action of each row, unless the page already has one (`emphasis` is then "secondary").
 * HR sees the requests that are hers to decide, and a link to every waiting request (LV-5).
 */
export async function ApprovalsPart({ grant, emphasis }: { grant: Grant; emphasis: "primary" | "secondary" }) {
  const waiting = await listPendingForApprover(grant);
  const isHr = grant.user.role === "hr_admin";
  const { columns } = APPROVALS_TEXT;

  return (
    <VStack gap={3}>
      {waiting.length === 0 ? (
        <EmptyList title={APPROVALS_TEXT.empty} why={isHr ? HR_APPROVALS_TEXT.mineEmptyWhy : APPROVALS_TEXT.emptyWhy} />
      ) : (
        <VStack gap={2}>
          <Text as="p">{waitingCount(waiting.length)}</Text>
          <DataList
            caption={APPROVALS_TEXT.caption}
            columns={[
              { key: "employee", label: columns.employee, isMain: true },
              { key: "leaveType", label: columns.leaveType },
              { key: "dates", label: columns.dates },
              { key: "days", label: columns.days },
              { key: "available", label: columns.available },
            ]}
            rows={waiting.slice(0, SHOWN)}
            rowKey={(row) => row.requestId}
            actionLabel={LABELS.actions}
            renderCell={(row, key) => {
              switch (key) {
                case "employee":
                  return (
                    <Link href={`/people/${row.employeeId}`} hasUnderline>
                      {row.fullName}
                    </Link>
                  );
                case "leaveType":
                  return row.typeName;
                case "dates":
                  return <RequestDates {...row} />;
                case "days":
                  return formatDays(row.workingDays);
                default:
                  return row.available === null ? LABELS.noLimit : formatDays(row.available);
              }
            }}
            rowAction={(row) => (
              <ApproveButton
                action={approveFromHomeAction.bind(null, row.requestId)}
                fullName={row.fullName}
                emphasis={emphasis}
              >
                <Link
                  href={`/approvals/${row.requestId}/reject`}
                  label={APPROVALS_TEXT.rejectLabel(row.fullName)}
                  isStandalone
                  hasUnderline
                >
                  {APPROVALS_TEXT.reject}
                </Link>
              </ApproveButton>
            )}
          />
        </VStack>
      )}
      <HStack gap={4} wrap="wrap">
        <Link href="/approvals" isStandalone hasUnderline>
          {waiting.length > SHOWN ? seeAllApprovals(waiting.length) : HOME_APPROVALS_TEXT.openApprovals}
        </Link>
        {isHr ? (
          <Link href="/approvals?show=all" isStandalone hasUnderline>
            {HR_APPROVALS_TEXT.seeAll}
          </Link>
        ) : null}
      </HStack>
    </VStack>
  );
}
