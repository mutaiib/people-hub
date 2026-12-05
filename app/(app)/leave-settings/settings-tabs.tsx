"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { VStack } from "@astryxdesign/core/VStack";

type Props = {
  initial: "types" | "holidays";
  typesLabel: string;
  holidaysLabel: string;
  types: ReactNode;
  holidays: ReactNode;
};

/** A two-way switch between the two lists. Both are drawn by the server; this only shows one. */
export function SettingsTabs({ initial, typesLabel, holidaysLabel, types, holidays }: Props) {
  const [tab, setTab] = useState<string>(initial);
  return (
    <VStack gap={4}>
      <div>
        <SegmentedControl label={`${typesLabel} / ${holidaysLabel}`} value={tab} onChange={setTab}>
          <SegmentedControlItem value="types" label={typesLabel} />
          <SegmentedControlItem value="holidays" label={holidaysLabel} />
        </SegmentedControl>
      </div>
      {tab === "types" ? types : holidays}
    </VStack>
  );
}
