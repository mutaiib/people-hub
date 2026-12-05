// Which approval list a person is shown (006 Story 8 check 6; PRD LV-5, line added 5 Dec 2026).
// The manager is the approver, so by default each person sees only the requests that are theirs to
// decide as the approver: from people with no manager, and from their own direct reports. For a
// manager that is the same list as before. HR can open every request she may decide ("all") to step
// in. This narrows a list only: who may approve stays with can() (leave.approve).
// Pure: no database, clock or network.

import { UUID_PATTERN } from "@/lib/domain/sign-in";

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

/** How many requests wait: those that are yours to decide, and all you may decide (006 Story 11 check 6). */
export type PendingCounts = { mine: number; all: number };

/**
 * How many wait (006 Story 11 check 6; LV-5), from one list: `rows` must be every request the
 * viewer may decide (filterDecidable, the "all" view). "mine" counts the default list
 * (narrowApprovalList), so the count and the list always agree. For a manager both are the same.
 */
export function pendingCounts(rows: readonly { managerId: string | null }[], user: { id: string }): PendingCounts {
  return { mine: narrowApprovalList(user.id, rows, "mine").length, all: rows.length };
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

/** The most requests one "Approve selected" may approve (006 Story 11 check 3; LV-5). */
export const APPROVE_SELECTED_MAX = 50;

/**
 * Why one ticked request was not approved: approveLeave's own refusal, the guard's "no_access", or
 * "failed" when the database gave an error. Only these keys go in the address.
 */
export type SelectedRefusal =
  | "no_access"
  | "not_found"
  | "not_pending"
  | "requester_exited"
  | "approve_over_balance"
  | "failed";

export const SELECTED_REFUSALS: readonly SelectedRefusal[] = [
  "no_access",
  "not_found",
  "not_pending",
  "requester_exited",
  "approve_over_balance",
  "failed",
];

/** What Approve selected did, as its landing address names it. */
export type SelectedResult = { approved: string[]; refused: { requestId: string; why: SelectedRefusal }[] };

function firstText(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/**
 * The approved and refused ids from Approve selected's landing address
 * (?approved=<id>,<id>&refused=<id>.<reason>,…). Anyone can type an address, so only well-formed ids
 * and known reasons are kept, each id once (approved wins), at most APPROVE_SELECTED_MAX of each.
 * This only cleans the address: the notice still asks the guard about every id.
 */
export function readSelectedResult(params: Record<string, string | string[] | undefined>): SelectedResult {
  const seen = new Set<string>();
  const approved: string[] = [];
  for (const id of firstText(params.approved).split(",")) {
    if (approved.length >= APPROVE_SELECTED_MAX) break;
    if (!UUID_PATTERN.test(id) || seen.has(id)) continue;
    seen.add(id);
    approved.push(id);
  }
  const refused: SelectedResult["refused"] = [];
  for (const item of firstText(params.refused).split(",")) {
    if (refused.length >= APPROVE_SELECTED_MAX) break;
    const [requestId = "", why, ...rest] = item.split(".");
    const reason = SELECTED_REFUSALS.find((key) => key === why);
    if (rest.length > 0 || !reason || !UUID_PATTERN.test(requestId) || seen.has(requestId)) continue;
    seen.add(requestId);
    refused.push({ requestId, why: reason });
  }
  return { approved, refused };
}
