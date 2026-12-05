// What a leave dialog says about a request (components/leave/request-dialogs.tsx). The dialogs are
// browser code, so anything put in their props is sent to the browser: pass requestFacts(row), the
// facts a dialog shows, never the whole server row (code review, 5 Dec 2026). A plain module, not
// "use client", so server pages can call requestFacts().

/** What a dialog says about the request: it comes from the row the page already has. */
export type RequestFacts = {
  requestId: string;
  fullName: string;
  typeName: string;
  startDate: string;
  endDate: string;
  halfDay: boolean;
  workingDays: number;
  reason?: string | null;
  /**
   * The days the person has left once this is approved; null means no limit. The Approve confirm
   * warns "Not enough days" when it is below zero (006 Story 11 check 38).
   */
  leftAfter?: number | null;
};

/** Only the RequestFacts fields of `row`. */
export function requestFacts(row: RequestFacts): RequestFacts {
  const { requestId, fullName, typeName, startDate, endDate, halfDay, workingDays, reason, leftAfter } = row;
  return {
    requestId,
    fullName,
    typeName,
    startDate,
    endDate,
    halfDay,
    workingDays,
    ...(reason !== undefined && { reason }),
    ...(leftAfter !== undefined && { leftAfter }),
  };
}
