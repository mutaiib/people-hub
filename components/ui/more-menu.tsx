"use client";

import { DropdownMenu, DropdownMenuItem } from "@astryxdesign/core/DropdownMenu";

/** The "More" menu of a page's header: rarer actions, each a link, beside the main buttons. */
export function MoreMenu({ label = "More", items }: { label?: string; items: { label: string; href: string }[] }) {
  return (
    <DropdownMenu button={{ label, variant: "secondary" }} alignment="end" menuWidth={200}>
      {items.map((item) => (
        <DropdownMenuItem key={item.href} label={item.label} href={item.href} />
      ))}
    </DropdownMenu>
  );
}
