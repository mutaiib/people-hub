import { VStack } from "@astryxdesign/core/VStack";
import { RequestDates } from "@/components/leave/request-dates";
import { withFrom } from "@/components/ui/crumbs";
import { PersonCell } from "@/components/ui/person";
import { approveFromHomeAction } from "@/app/(app)/actions";
import { HOME_TEXT } from "@/components/home/text";
import { SectionCard } from "@/components/ui/section-card";
import { LeftAfter, TypeAndReason } from "@/components/leave/approvals-table";
import { ApproveButton } from "@/components/leave/approve-button";
import { ApproveNoteDialog, RejectDialog } from "@/components/leave/request-dialogs";
import { requestFacts } from "@/components/leave/request-facts";
import { APPROVALS_TEXT, LABELS } from "@/components/leave/text";
import { DataList } from "@/components/ui/data-list";
import { formatDays } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { loadPending } from "@/app/(app)/_home/reads";

const SHOWN = 5;

/**
 * Home, "Waiting for your approval": the oldest requests, with "Approve" right there. It is the
 * main action of each row, unless the page already has one (`emphasis` is then "secondary").
 * The title carries the count; "See all" opens Approvals (HR with none of her own: all waiting, LV-5).
 */
export async function ApprovalsPart({ grant, emphasis }: { grant: Grant; emphasis: "primary" | "secondary" }) {
  const waiting = await loadPending(grant);
  const isHr = grant.user.role === "hr_admin";
  const { columns } = APPROVALS_TEXT;
  // HR sees the count in the figures above, so an empty card would only repeat it.
  if (isHr && waiting.length === 0) return null;

  const href = isHr && waiting.length === 0 ? "/approvals?show=all" : "/approvals";

  return (
    <SectionCard title={HOME_TEXT.headings.approvals} count={waiting.length} href={href} linkLabel={APPROVALS_TEXT.openLabel}>
      {waiting.length === 0 ? (
        <EmptyList title={APPROVALS_TEXT.empty} />
      ) : (
        <DataList
          caption={APPROVALS_TEXT.caption}
          columns={[
            { key: "employee", label: columns.employee, isMain: true },
            { key: "leaveType", label: columns.leaveType },
            { key: "dates", label: columns.dates },
          ]}
          rows={waiting.slice(0, SHOWN)}
          rowKey={(row) => row.requestId}
          actionLabel={LABELS.actions}
          renderCell={(row, key) => {
            switch (key) {
              case "employee":
                return <PersonCell name={row.fullName} href={withFrom(`/people/${row.employeeId}`, "home")} />;
              case "leaveType":
                return <TypeAndReason typeName={row.typeName} reason={row.reason} />;
              default:
                // The days left after sit under the dates, so the columns stay roomy.
                return (
                  <VStack gap={2}>
                    <RequestDates {...row} note={formatDays(row.workingDays)} />
                    <LeftAfter {...row} />
                  </VStack>
                );
            }
          }}
          rowAction={(row) => (
            <ApproveButton action={approveFromHomeAction.bind(null, row.requestId)} fullName={row.fullName} emphasis={emphasis}>
              <RejectDialog request={requestFacts(row)} from="home" />
              <ApproveNoteDialog request={requestFacts(row)} from="home" />
            </ApproveButton>
          )}
        />
      )}
    </SectionCard>
  );
}
