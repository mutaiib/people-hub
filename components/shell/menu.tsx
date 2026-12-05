"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "@astryxdesign/core/Icon";
import { UserRound } from "lucide-react";
import { SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { readFrom, rootCrumb, PEOPLE_CRUMB } from "@/components/ui/crumbs";
import { navIcon } from "@/components/ui/nav-icons";
import type { SectionId } from "@/lib/types";

type Item = { id: SectionId | "my_profile"; label: string; href: string };
export type MenuGroup = { title: string; items: Item[] };

/** The menu links in the design's groups. It marks the page the person is on. */
export function Menu({ groups }: { groups: MenuGroup[] }) {
  const pathname = usePathname();
  // A person's page opened from another menu page (?from=approvals) lights that page, not People
  // (006 Story 11 check 34). Without `from`, People stays lit.
  const from = readFrom(useSearchParams().get("from") ?? undefined);
  const underPerson = pathname.startsWith("/people/") && from !== undefined && from !== "people";
  const isOn = (href: string) => {
    if (underPerson && pathname !== href) return href === rootCrumb(from, PEOPLE_CRUMB).href;
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  };

  return groups.map((group) => (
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
          icon={item.id === "my_profile" ? <Icon icon={UserRound} size="sm" /> : navIcon(item.id)}
          isSelected={isOn(item.href)}
        />
      ))}
    </SideNavSection>
  ));
}
