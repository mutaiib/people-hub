"use client";

import { Tab, TabList } from "@astryxdesign/core/TabList";
import { AnimatedCount } from "@/components/ui/animated-count";

export type PageTab = { value: string; label: string; href: string };

/**
 * The main sections of one page (Leave settings, My leave's requests) as tabs that are links to
 * `?tab=`. The strip is the same on every tab, so nothing moves between them but the panel below.
 */
export function PageTabs({ label, value, tabs }: { label: string; value: string; tabs: PageTab[] }) {
  return (
    <nav aria-label={label}>
      <TabList value={value} onChange={() => {}} hasDivider role="navigation">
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
    </nav>
  );
}
