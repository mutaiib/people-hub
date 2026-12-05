"use client";

import { createContext, useContext, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { approveSelectedAction } from "@/app/(app)/approvals/actions";
import { SELECT_TEXT } from "@/components/leave/text";

// Approve selected (006 Story 11 check 3). The tick boxes and the button share one list of ticked
// requests. Each ticked id is posted as `request`; the server checks every one on its own, as if it
// had been approved alone. Nothing here decides who may approve what.

const FORM_ID = "approve-selected";

type Batch = { ticked: string[]; toggle: (id: string, on: boolean) => void };
const BatchContext = createContext<Batch | null>(null);

/** Holds the ticked requests. `ids` are the rows on the page, so a request that left the list is never posted. */
export function ApprovalBatch({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const [picked, setPicked] = useState<string[]>([]);
  const ticked = picked.filter((id) => ids.includes(id));
  const toggle = (id: string, on: boolean) =>
    setPicked((current) => (on ? [...current.filter((x) => x !== id), id] : current.filter((x) => x !== id)));
  return <BatchContext.Provider value={{ ticked, toggle }}>{children}</BatchContext.Provider>;
}

/** The tick box of one row. It belongs to the batch form on the page. */
export function TickBox({ requestId, fullName }: { requestId: string; fullName: string }) {
  const batch = useContext(BatchContext);
  if (!batch) return null;
  return (
    <CheckboxInput
      label={SELECT_TEXT.tickLabel(fullName)}
      isLabelHidden
      value={batch.ticked.includes(requestId)}
      onChange={(on) => batch.toggle(requestId, on)}
    />
  );
}

/**
 * "Approve selected": a secondary button that is always in its place and is off until a box is
 * ticked. The count beside it keeps its space, so ticking moves nothing.
 */
export function ApproveSelectedBar({ show }: { show?: "all" }) {
  const batch = useContext(BatchContext);
  if (!batch) return null;
  const count = batch.ticked.length;
  return (
    <form id={FORM_ID} action={approveSelectedAction}>
      {show ? <input type="hidden" name="show" value={show} /> : null}
      {batch.ticked.map((id) => (
        <input key={id} type="hidden" name="request" value={id} />
      ))}
      <HStack gap={3} vAlign="center">
        <Text type="supporting" hasTabularNumbers className="min-w-[5.5rem] text-right">
          {SELECT_TEXT.ticked(count)}
        </Text>
        <Button type="submit" label={SELECT_TEXT.approveSelected} variant="secondary" isDisabled={count === 0} />
      </HStack>
    </form>
  );
}
