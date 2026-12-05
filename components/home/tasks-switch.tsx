"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { SectionCard } from "@/components/ui/section-card";

export type TaskSpan = { key: string; label: string; count: number; list: ReactNode };

/**
 * Home, "My tasks": the card, with one switch in its header for when the work is due. It opens on
 * the first span that has tasks; spans with none are greyed. The lists are drawn on the server.
 */
export function TasksSwitch({
  title,
  total,
  seeAll,
  spans,
}: {
  title: string;
  total: number;
  seeAll: { label: string; href: string };
  spans: TaskSpan[];
}) {
  const first = spans.find((span) => span.count > 0) ?? spans[0];
  const [value, setValue] = useState(first.key);
  const shown = spans.find((span) => span.key === value) ?? first;
  return (
    <SectionCard
      title={title}
      count={total}
      seeAll={seeAll}
      tools={
        <SegmentedControl label={title} size="sm" value={shown.key} onChange={setValue}>
          {spans.map((span) => (
            <SegmentedControlItem
              key={span.key}
              value={span.key}
              label={`${span.label} ${span.count}`}
              isDisabled={span.count === 0}
            />
          ))}
        </SegmentedControl>
      }
    >
      {shown.list}
    </SectionCard>
  );
}
