"use client";

import { usePathname } from "next/navigation";
import { SideNavItem } from "@astryxdesign/core/SideNav";

type Item = { id: string; label: string; href: string };

/** The menu links. It marks the page the person is on. */
export function Menu({ items }: { items: Item[] }) {
  const pathname = usePathname();

  return items.map((item) => (
    <SideNavItem key={item.id} label={item.label} href={item.href} isSelected={pathname === item.href} />
  ));
}
