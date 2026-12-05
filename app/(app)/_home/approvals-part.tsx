import { Link } from "@astryxdesign/core/Link";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { approveFromHomeAction } from "@/app/(app)/actions";
import { HOME_APPROVALS_TEXT, seeAllApprovals } from "@/components/home/text";
import { ApproveButton } from "@/components/leave/approve-button";
import { APPROVALS_TEXT, LABELS, waitingCount } from "@/components/leave/text";
import { formatDays, formatRequestDates } from "@/components/ui/format";
import type { Grant } from "@/lib/auth/guard";
import { listPendingForApprover } from "@/lib/data/leave";

const SHOWN = 5;

/** Home, "Waiting for your approval": the oldest requests, with "Approve" right there. */
export async function ApprovalsPart({ grant }: { grant: Grant }) {
  const waiting = await listPendingForApprover(grant);
  const { columns } = APPROVALS_TEXT;

  return (
    <VStack gap={3}>
      {waiting.length === 0 ? (
        <Text as="p">{APPROVALS_TEXT.empty}</Text>
      ) : (
        <VStack gap={2}>
          <Text as="p">{waitingCount(waiting.length)}</Text>
          <Table hasHover>
            <VisuallyHidden as="caption">{APPROVALS_TEXT.caption}</VisuallyHidden>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>{columns.employee}</TableHeaderCell>
                <TableHeaderCell>{columns.leaveType}</TableHeaderCell>
                <TableHeaderCell>{columns.dates}</TableHeaderCell>
                <TableHeaderCell>{columns.days}</TableHeaderCell>
                <TableHeaderCell>{columns.available}</TableHeaderCell>
                <TableHeaderCell>
                  <VisuallyHidden>{LABELS.actions}</VisuallyHidden>
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {waiting.slice(0, SHOWN).map((row) => (
                <TableRow key={row.requestId}>
                  <TableCell>
                    <Link href={`/people/${row.employeeId}`} hasUnderline>
                      {row.fullName}
                    </Link>
                  </TableCell>
                  <TableCell>{row.typeName}</TableCell>
                  <TableCell>{formatRequestDates(row.startDate, row.endDate, row.halfDay)}</TableCell>
                  <TableCell>{formatDays(row.workingDays)}</TableCell>
                  <TableCell>{row.available === null ? LABELS.noLimit : formatDays(row.available)}</TableCell>
                  <TableCell>
                    <ApproveButton action={approveFromHomeAction.bind(null, row.requestId)} fullName={row.fullName}>
                      <Link
                        href={`/approvals/${row.requestId}/reject`}
                        label={APPROVALS_TEXT.rejectLabel(row.fullName)}
                        isStandalone
                        hasUnderline
                      >
                        {APPROVALS_TEXT.reject}
                      </Link>
                    </ApproveButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </VStack>
      )}
      <Link href="/approvals" isStandalone hasUnderline>
        {waiting.length > SHOWN ? seeAllApprovals(waiting.length) : HOME_APPROVALS_TEXT.openApprovals}
      </Link>
    </VStack>
  );
}
