"use client";

import { createContext, useContext, useId, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { AnimatedCount } from "@/components/ui/animated-count";
import { ApproveDialog, ApproveSelectedDialog } from "@/components/leave/request-dialogs";
import type { RequestFacts } from "@/components/leave/request-facts";
import { SELECT_TEXT } from "@/components/leave/text";

// Approve selected (006 Story 11 checks 3 and 38; Story 12 check 8). The tick column's header ticks
// every row on the page; the action column's header holds "Approve selected (n)", which asks first.
// They share one list of ticked requests. Each ticked id is posted as `request`; the server checks
// every one on its own, as if it had been approved alone. Nothing here decides who may approve what.

type Batch = { ids: string[]; ticked: string[]; toggle: (id: string, on: boolean) => void; setAll: (on: boolean) => void };
const BatchContext = createContext<Batch | null>(null);

/** Holds the ticked requests. `ids` are the rows on the page, so a request that left the list is never posted. */
export function ApprovalBatch({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const [picked, setPicked] = useState<string[]>([]);
  const ticked = picked.filter((id) => ids.includes(id));
  const toggle = (id: string, on: boolean) =>
    setPicked((current) => (on ? [...current.filter((x) => x !== id), id] : current.filter((x) => x !== id)));
  const setAll = (on: boolean) => setPicked(on ? ids : []);
  return <BatchContext.Provider value={{ ids, ticked, toggle, setAll }}>{children}</BatchContext.Provider>;
}

/** The tick column's header: ticks every waiting request, or none. Some ticked shows as a dash. */
export function SelectAll() {
  const batch = useContext(BatchContext);
  if (!batch) return null;
  const count = batch.ticked.length;
  const value = count === 0 ? false : count === batch.ids.length ? true : "indeterminate";
  return <CheckboxInput label={SELECT_TEXT.selectAll} isLabelHidden value={value} onChange={(on) => batch.setAll(on)} />;
}

/** The tick box of one row. */
export function TickBox({ requestId, fullName, dates }: { requestId: string; fullName: string; /** "Mon 21 Dec": two requests from one person differ by their dates (Story 12 check 20). */ dates: string }) {
  const batch = useContext(BatchContext);
  if (!batch) return null;
  return (
    <CheckboxInput
      label={SELECT_TEXT.tickLabel(fullName, dates)}
      isLabelHidden
      value={batch.ticked.includes(requestId)}
      onChange={(on) => batch.toggle(requestId, on)}
    />
  );
}

/**
 * The action column's header: "Approve selected (n)", off until a box is ticked, with the reason
 * for a screen reader. It keeps room for two digits, so ticking moves nothing (check 15). It never
 * saves on its own (006 Story 12 check 8): one ticked opens the same confirm as that row's Approve;
 * two or more open "Approve N requests?", which lists each one first.
 */
export function ApproveSelectedButton({ requests, show }: { requests: RequestFacts[]; show?: "all" }) {
  const batch = useContext(BatchContext);
  const reasonId = useId();
  const [isOpen, setIsOpen] = useState(false);
  // What the confirm lists: frozen when it opens, so a row leaving behind it changes nothing in it.
  const [chosen, setChosen] = useState<RequestFacts[]>([]);
  if (!batch) return null;
  const count = batch.ticked.length;
  const open = () => {
    // In the order of the list on the page.
    setChosen(requests.filter((request) => batch.ticked.includes(request.requestId)));
    setIsOpen(true);
  };
  const opened = { isOpen, onOpenChange: setIsOpen };
  return (
    <span className="relative inline-flex items-center justify-end">
      {/* Why it is off, beside it (Story 12 check 19), in the header's empty room to its left. It
          takes no room of its own, so it never widens the column or moves the button. */}
      <span id={reasonId} className={`ph-off-reason ${count === 0 ? "" : "invisible"}`} aria-hidden={count === 0 ? undefined : true}>
        <Text as="span" type="supporting">
          {SELECT_TEXT.offReason}
        </Text>
      </span>
      <Button
        type="button"
        label={SELECT_TEXT.approveSelected(count)}
        variant="secondary"
        size="sm"
        className="min-w-[12.5rem] tabular-nums"
        isDisabled={count === 0}
        aria-describedby={count === 0 ? reasonId : undefined}
        aria-haspopup="dialog"
        onClick={open}
      >
        <span>
          Approve selected (<AnimatedCount value={count} minWidth="1ch" />)
        </span>
      </Button>
      {chosen.length === 1 ? (
        <ApproveDialog request={chosen[0]} from={show === "all" ? "approvals_all" : "approvals"} opened={opened} />
      ) : chosen.length > 1 ? (
        <ApproveSelectedDialog requests={chosen} show={show} opened={opened} />
      ) : null}
    </span>
  );
}
