"use client";

import { useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { readFrom, rootCrumb, PEOPLE_CRUMB } from "@/components/ui/crumbs";
import { ASSISTANT_TEXT } from "@/components/assistant/text";
import { readLook, subscribeLook } from "@/components/shell/pet-look";
import { navIcon } from "@/components/ui/nav-icons";
import type { Section } from "@/lib/domain/sections";
import type { SectionId } from "@/lib/types";

type Item = { id: SectionId; label: string; href: string };
export type MenuGroup = { title: string; items: Item[] };

/** The menu links in the design's groups. It marks the page the person is on. */
export function Menu({ groups, assistant, barIds = [] }: { groups: MenuGroup[]; assistant?: Section; /** The tab bar's pages: on a phone the menu leaves them out. */ barIds?: SectionId[] }) {
  // With Biscuit off on this device, the HR assistant joins the menu, under My leave.
  const isPetOff = useSyncExternalStore(subscribeLook, () => readLook() === "off", () => false);
  const pathname = usePathname();
  // A person's page opened from another menu page (?from=approvals) lights that page, not People
  // (006 Story 11 check 34). Without `from`, People stays lit.
  const from = readFrom(useSearchParams().get("from") ?? undefined);
  const underPerson = pathname.startsWith("/people/") && from !== undefined && from !== "people";
  const isOn = (href: string) => {
    if (underPerson && pathname !== href) return href === rootCrumb(from, PEOPLE_CRUMB).href;
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  };

  const shown = assistant && isPetOff
    ? groups.map((group) => (group.title === "You" ? { ...group, items: [...group.items, { id: assistant.id, label: ASSISTANT_TEXT.navLabel, href: assistant.href }] } : group))
    : groups;

  return shown.map((group) => (
    <SideNavSection
      key={group.title}
      title={group.title}
      isHeaderHidden={group.title === ""}
    >
      {group.items.map((item) => (
        <SideNavItem
          key={item.id}
          label={item.label}
          href={item.href}
          icon={navIcon(item.id)}
          isSelected={isOn(item.href)}
          data-in-bar={barIds.includes(item.id) ? "" : undefined}
        />
      ))}
    </SideNavSection>
  ));
}
