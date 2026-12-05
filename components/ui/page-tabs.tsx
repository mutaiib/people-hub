"use client";

import { Tab, TabList } from "@astryxdesign/core/TabList";

export type PageTab = { value: string; label: string; href: string };

/**
 * The main sections of one thing (a person: Profile | Leave) as tabs that are links between routes.
 * Every page of the set draws the strip, so nothing moves between them but the panel below.
 */
export function PageTabs({ label, value, tabs }: { label: string; value: string; tabs: PageTab[] }) {
  return (
    <nav aria-label={label}>
      <TabList value={value} onChange={() => {}} hasDivider role="navigation">
        {tabs.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} href={tab.href} />
        ))}
      </TabList>
    </nav>
  );
}
