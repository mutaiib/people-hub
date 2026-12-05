import "server-only";
import { cache } from "react";
import type { Grant } from "@/lib/auth/guard";
import { getHeadcount, listOffThisMonth, listOffThisWeek } from "@/lib/data/home";
import { listPendingForApprover } from "@/lib/data/leave";
import { narrowApprovalList, pendingCounts } from "@/lib/domain/approval-list";
import { getMyChecklistProgress, listNewHires } from "@/lib/data/onboarding";

// Home's reads, each made once per page load: the figure cards at the top and the parts below
// share the same answer, so the page reads nothing new.

// Approvals: the full list ("all") is read once. The "Waiting for you" card narrows it to the default
// list, and the counts come from the same rows (006 Story 11 check 6). For a manager both are the same.
const loadAllPending = cache((grant: Grant) => listPendingForApprover(grant, "all"));
export const loadPending = cache(async (grant: Grant) =>
  narrowApprovalList(grant.user.id, await loadAllPending(grant), "mine"),
);
/** How many wait: `mine` for the asker, `all` they may decide; `all − mine` wait with managers. */
export const loadPendingCounts = cache(async (grant: Grant) => pendingCounts(await loadAllPending(grant), grant.user));
export const loadNewHires = cache((grant: Grant, today: string) => listNewHires(grant, today));
export const loadOffWeek = cache((grant: Grant, today: string) => listOffThisWeek(grant, today));
/**
 * Who is off each day of a month (006 Story 11 check 22, T131): `month` is YYYY-MM, checked by
 * listOffThisMonth, which refuses one outside this year and next. Check it with monthOf first.
 */
export const loadOffMonth = cache((grant: Grant, month: string, today: string) => listOffThisMonth(grant, month, today));
export const loadHeadcount = cache((grant: Grant) => getHeadcount(grant));
/**
 * A new hire's own checklist progress (006 Story 11 check 10): the grant is onboarding.view on the
 * asker's own record. Null when they have no checklist.
 */
export const loadMyChecklistProgress = cache((grant: Grant, today: string) => getMyChecklistProgress(grant, today));
