"use client";

import { usePathname } from "next/navigation";
import { Icon } from "@astryxdesign/core/Icon";
import { UserRound } from "lucide-react";
import { SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { navIcon } from "@/components/ui/nav-icons";
import type { SectionId } from "@/lib/types";

type Item = { id: SectionId | "my_profile"; label: string; href: string };
export type MenuGroup = { title: string; items: Item[] };

/** The menu links in the design's groups. It marks the page the person is on. */
export function Menu({ groups }: { groups: MenuGroup[] }) {
  const pathname = usePathname();
  const isOn = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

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
