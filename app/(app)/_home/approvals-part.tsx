import { RequestDates } from "@/components/leave/request-dates";
import { PersonCell } from "@/components/ui/person";
import { approveFromHomeAction } from "@/app/(app)/actions";
import { HOME_TEXT } from "@/components/home/text";
import { SectionCard } from "@/components/ui/section-card";
import { LeftAfter, TypeAndReason } from "@/components/leave/approvals-table";
import { ApproveButton, NoteButton, RejectButton } from "@/components/leave/approve-button";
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

  const seeAll = { label: HOME_TEXT.seeAll, href: isHr && waiting.length === 0 ? "/approvals?show=all" : "/approvals" };

  return (
    <SectionCard title={HOME_TEXT.headings.approvals} count={waiting.length} seeAll={seeAll}>
      {waiting.length === 0 ? (
        <EmptyList title={APPROVALS_TEXT.empty} />
      ) : (
        <DataList
          caption={APPROVALS_TEXT.caption}
          columns={[
            { key: "employee", label: columns.employee, isMain: true },
            { key: "leaveType", label: columns.leaveType },
            { key: "dates", label: columns.dates },
            { key: "leftAfter", label: columns.available },
          ]}
          rows={waiting.slice(0, SHOWN)}
          rowKey={(row) => row.requestId}
          actionLabel={LABELS.actions}
          renderCell={(row, key) => {
            switch (key) {
              case "employee":
                return <PersonCell name={row.fullName} href={`/people/${row.employeeId}`} />;
              case "leaveType":
                return <TypeAndReason typeName={row.typeName} reason={row.reason} />;
              case "leftAfter":
                return <LeftAfter {...row} />;
              default:
                return <RequestDates {...row} note={formatDays(row.workingDays)} />;
            }
          }}
          rowAction={(row) => (
            <ApproveButton action={approveFromHomeAction.bind(null, row.requestId)} fullName={row.fullName} emphasis={emphasis}>
              <RejectButton requestId={row.requestId} fullName={row.fullName} />
              <NoteButton requestId={row.requestId} fullName={row.fullName} />
            </ApproveButton>
          )}
        />
      )}
    </SectionCard>
  );
}
