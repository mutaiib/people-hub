// Which approval list a person is shown (006 Story 8 check 6; PRD LV-5, line added 5 Dec 2026).
// The manager is the approver, so by default each person sees only the requests that are theirs to
// decide as the approver: from people with no manager, and from their own direct reports. For a
// manager that is the same list as before. HR can open every request she may decide ("all") to step
// in. This narrows a list only: who may approve stays with can() (leave.approve).
// Pure: no database, clock or network.

/** "mine": the requests that are yours to decide. "all": every request you may decide. */
export type ApprovalView = "mine" | "all";

/** The view a page address asks for: "all" only for exactly `show=all`; anything else is "mine". */
export function readApprovalView(value: unknown): ApprovalView {
  return value === "all" ? "all" : "mine";
}

/**
 * The rows of this view, in the order given. `rows` must already be the ones the viewer may decide
 * (filterDecidable). "mine" keeps a row when its requester has no manager or the viewer is their
 * manager; "all" keeps every row.
 */
export function narrowApprovalList<T extends { managerId: string | null }>(
  viewerId: string,
  rows: readonly T[],
  view: ApprovalView,
): T[] {
  if (view === "all") return [...rows];
  return rows.filter((row) => row.managerId === null || row.managerId === viewerId);
}

/** One waiting or approved leave of someone on a requester's team. */
export type TeamLeave = {
  employeeId: string;
  fullName: string;
  managerId: string | null;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  status: "pending" | "approved";
};

/**
 * "Also off then" under an approval row (006 Story 10 check 4; LV-5): the other people with the
 * same manager as the requester whose waiting or approved leave shares at least one date with the
 * request, both ends included. One entry per person (their earliest such leave), oldest first. A
 * request with no manager has no team, so nothing. `leave` must already hold only leave the
 * approver may see (filterLeaveViewable). Dates are YYYY-MM-DD text, compared as text.
 */
export function alsoOffFor(
  row: { employeeId: string; managerId: string | null; startDate: string; endDate: string },
  leave: readonly TeamLeave[],
): TeamLeave[] {
  if (row.managerId === null) return [];
  const sorted = leave
    .filter(
      (other) =>
        other.managerId === row.managerId &&
        other.employeeId !== row.employeeId &&
        other.startDate <= row.endDate &&
        row.startDate <= other.endDate,
    )
    .sort((a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0));
  const seen = new Set<string>();
  return sorted.filter((other) => {
    if (seen.has(other.employeeId)) return false;
    seen.add(other.employeeId);
    return true;
  });
}
