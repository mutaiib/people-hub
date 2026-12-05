"use client";

import { HStack } from "@astryxdesign/core/HStack";
import { ApproveDialog, type DecisionFrom, type RequestFacts } from "@/components/leave/request-dialogs";

type Props = {
  /** The request: the confirm shows its facts, and warns when `leftAfter` is below zero. Pass requestFacts(row). */
  request: RequestFacts;
  /** The page the confirm sends the person back to after Approve. */
  from?: DecisionFrom;
  /** What sits beside the button: the row's "Reject" dialog. */
  children: React.ReactNode;
  /** @deprecated The old name of `from`. Home still passes it; use `from`. */
  noteFrom?: DecisionFrom;
  /**
   * @deprecated Not used: the confirm posts to approveLeaveAction itself. Home still passes its old
   * one-click action; leave it out.
   */
  action?: unknown;
};

/**
 * "Approve" for one waiting request (006 Story 11 check 38; LV-5 red line of 5 Dec 2026): it opens
 * a short confirm with the request, an optional note and "Not enough days" when the days would run
 * short. Reject sits beside it. A refusal shows inside the confirm.
 */
export function ApproveButton({ request, from, noteFrom, children }: Props) {
  return (
    <HStack gap={2} vAlign="center" hAlign="end" wrap="wrap">
      <ApproveDialog request={request} from={from ?? noteFrom ?? "approvals"} />
      {children}
    </HStack>
  );
}
