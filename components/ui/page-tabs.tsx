"use client";

import { useState } from "react";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { AnimatedCount } from "@/components/ui/animated-count";
import { ViewLinks } from "@/components/ui/view-change";
import { TABS_REGION } from "@/components/ui/view-pending";

export type PageTab = { value: string; label: string; href: string };

/**
 * The main sections of one page (Leave settings, My leave's requests) as tabs that are links to
 * `?tab=`. The strip is the same on every tab, so nothing moves between them but the panel below.
 * The tab picked shows at once; the panel (`region`) dims until it arrives (Story 12 check 35).
 */
export function PageTabs({ label, value, tabs, region = TABS_REGION }: { label: string; value: string; tabs: PageTab[]; region?: string }) {
  // Shows the pick at once while the panel loads; the address wins again when it arrives.
  const [picked, setPicked] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setPicked(value);
  }
  return (
    <nav aria-label={label}>
      <ViewLinks region={region}>
        <TabList value={picked} onChange={setPicked} hasDivider role="navigation">
          {tabs.map((tab) => {
            // "Coming · 2": the number is drawn apart, so it can ease in when it changes.
            const counted = /^(.*?) · (\d+)$/.exec(tab.label);
            return counted ? (
              <Tab key={tab.value} value={tab.value} label={counted[1]} href={tab.href} endContent={<span>· <AnimatedCount value={Number(counted[2])} minWidth="1ch" /></span>} />
            ) : (
              <Tab key={tab.value} value={tab.value} label={tab.label} href={tab.href} />
            );
          })}
        </TabList>
      </ViewLinks>
    </nav>
  );
}
