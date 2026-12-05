"use client";
import { Tab, TabList } from "@astryxdesign/core/TabList";
export type PageTab = { value: string; label: string; href: string };
export function PageTabs({ label, value, tabs }: { label: string; value: string; tabs: PageTab[] }) {
  return (<nav aria-label={label}><TabList value={value} onChange={() => {}} hasDivider role="navigation">
    {tabs.map((t) => <Tab key={t.value} value={t.value} label={t.label} href={t.href} />)}</TabList></nav>);
}
