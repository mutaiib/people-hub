import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { approveLeaveAction } from "@/app/(app)/approvals/actions";
import { ApprovalsTable } from "@/components/leave/approvals-table";
import { APPROVALS_NOTICES, APPROVALS_TEXT } from "@/components/leave/text";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { listPendingForApprover } from "@/lib/data/leave";
import { SECTIONS } from "@/lib/domain/sections";

// Approvals: /approvals (contracts/routes.md, "Approvals").

const section = SECTIONS.find(({ id }) => id === "approvals")!;

export const metadata: Metadata = { title: section.label };

/** The notice to show: one of the two known values, or nothing. */
function readNotice(value: string | string[] | undefined): string | undefined {
  return value === "approved" || value === "rejected" ? APPROVALS_NOTICES[value] : undefined;
}

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await authorize("section.view", { kind: "section", section: "approvals" });
  if (!gate.ok) return <NoAccess />;
  const listGate = await authorize("leave.list_pending", { kind: "none" });
  if (!listGate.ok) return <NoAccess />;

  const rows = await listPendingForApprover(listGate.grant);
  const notice = readNotice((await searchParams).notice);

  return (
    <VStack gap={4} padding={6}>
      {/* Always on the page, so a screen reader hears a notice that arrives without a new page. */}
      <VisuallyHidden as="div" role="status">
        {notice}
      </VisuallyHidden>
      <VStack gap={3}>
        {notice ? <Banner status="success" title={notice} /> : null}
        <Heading level={1}>{APPROVALS_TEXT.title}</Heading>
      </VStack>
      <ApprovalsTable
        rows={rows.map((row) => ({ ...row, approve: approveLeaveAction.bind(null, row.requestId) }))}
        showManager={listGate.user.role === "hr_admin"}
      />
    </VStack>
  );
}
