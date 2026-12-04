// Overlap between leave requests (contracts/changes.md section 1, "leave-overlap.ts"; LV-4).
// Pure: no database, clock or network. Dates are YYYY-MM-DD text, which sorts in date order,
// so they are compared as text.

import type { LeaveRequestStatus } from "@/lib/types";

export type OverlapRow = { id: string; startDate: string; endDate: string; status: LeaveRequestStatus };

/** Only these requests block new dates. Rejected and cancelled ones never do. */
const BLOCKING: ReadonlySet<LeaveRequestStatus> = new Set<LeaveRequestStatus>(["pending", "approved"]);

/**
 * The first row (earliest startDate) that is pending or approved and shares at least one date
 * with start..end, both included. Null when there is none. Half days get no special case: two
 * half days on the same date overlap.
 */
export function findOverlap(start: string, end: string, existing: OverlapRow[]): OverlapRow | null {
  let found: OverlapRow | null = null;
  for (const row of existing) {
    if (!BLOCKING.has(row.status)) {
      continue;
    }
    const sharesADate = row.startDate <= end && start <= row.endDate;
    if (sharesADate && (found === null || row.startDate < found.startDate)) {
      found = row;
    }
  }
  return found;
}
