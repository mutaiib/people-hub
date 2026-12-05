import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { withFrom } from "@/components/ui/crumbs";
import { AppIcon } from "@/components/ui/app-icon";
import { PersonAvatar } from "@/components/ui/person";
import { TextLink } from "@/components/ui/link";
import { HOME_TEXT } from "@/components/home/text";
import { MoreRow } from "@/app/(app)/_home/more-row";
import { SectionCard } from "@/components/ui/section-card";
import { ApproveButton } from "@/components/leave/approve-button";
import { RejectDialog } from "@/components/leave/request-dialogs";
import { requestFacts } from "@/components/leave/request-facts";
import { APPROVALS_TEXT } from "@/components/leave/text";
import { formatDays, formatShortRange } from "@/components/ui/format";
import { companyToday } from "@/components/ui/today";
import { EmptyList } from "@/components/ui/states";
import type { Grant } from "@/lib/auth/guard";
import { loadPending, loadPendingCounts } from "@/app/(app)/_home/reads";

/** The soonest few; the title counts them all and its arrow opens Approvals (Story 11 check 32). */
const SHOWN = 3;

/**
 * Home, "Waiting for your approval": the leave that starts soonest first (006 Story 12 check 12), with
 * "Approve" right there as each row's
 * main action. The title carries the count; its arrow opens Approvals (HR with none of her own: all
 * waiting, LV-5).
 */
export async function ApprovalsPart({ grant }: { grant: Grant }) {
  const waiting = await loadPending(grant);
  const isHr = grant.user.role === "hr_admin";
  const today = companyToday();
  // HR with none of her own still sees what waits with managers, one click from All waiting.
  const withManagers = isHr && waiting.length === 0 ? (await loadPendingCounts(grant)).all : 0;
  const href = isHr && waiting.length === 0 ? "/approvals?show=all" : "/approvals";

  return (
    <SectionCard title={HOME_TEXT.headings.approvals} count={waiting.length} href={href} linkLabel={APPROVALS_TEXT.openLabel}>
      {waiting.length === 0 ? (
        <EmptyList title={withManagers > 0 ? HOME_TEXT.waitWithManagers(withManagers) : APPROVALS_TEXT.empty} />
      ) : (
        <ul>
          {waiting.slice(0, SHOWN).map((row, index) => {
            // Line 2: the dates first, in the main text colour, so two requests from one person are
            // told apart at a glance (006 Story 12 check 12); then type and days. A warning only when
            // the days would run short (check 38).
            const dates = formatShortRange(row.startDate, row.endDate, row.halfDay, today);
            const facts = [row.typeName, formatDays(row.workingDays)].join(" · ");
            const isShort = row.leftAfter !== null && row.leftAfter < 0;
            return (
              <li key={row.requestId} className={`ph-request-row grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-3 md:flex md:flex-row md:items-center md:justify-between md:gap-3 md:py-4 ${index > 0 ? "border-t border-[var(--color-border-subtle,#e4e8f1)]" : ""}`}>
                <div className="contents min-w-0 md:flex md:items-center md:gap-3">
                  <PersonAvatar name={row.fullName} size="md" />
                  <VStack gap={0}>
                    <HStack gap={2} wrap="wrap" vAlign="center">
                      <span className="whitespace-nowrap">
                        <TextLink href={withFrom(`/people/${row.employeeId}`, "home")}>{row.fullName}</TextLink>
                      </span>
                      {isShort ? (
                        <HStack gap={1} vAlign="center">
                          <AppIcon name="warning" />
                          <Text type="supporting">{HOME_TEXT.notEnoughDays}</Text>
                        </HStack>
                      ) : null}
                    </HStack>
                    <Text as="p" type="supporting" hasTabularNumbers>
                      <Text as="span" color="primary" hasTabularNumbers>
                        {dates}
                      </Text>
                      {` · ${facts}`}
                    </Text>
                  </VStack>
                </div>
                <div className="ph-row-action col-start-2 shrink-0 md:ml-auto">
                  <ApproveButton request={requestFacts(row)} from="home">
                    <RejectDialog request={requestFacts(row)} from="home" />
                  </ApproveButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {waiting.length > SHOWN ? <MoreRow href={href} count={waiting.length - SHOWN} isAfterPaddedRows /> : null}
    </SectionCard>
  );
}
