"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Ellipsis } from "lucide-react";
import { readFrom, rootCrumb, PEOPLE_CRUMB } from "@/components/ui/crumbs";
import { navIcon } from "@/components/ui/nav-icons";
import type { Section } from "@/lib/domain/sections";
import type { Role, SectionId } from "@/lib/types";

type Props = {
  /** The sections the menu gets: the bar never shows a page the person can't open. */
  sections: Section[];
  role: Role;
};

/** The first section in `ids` the person can open. */
function first(sections: Section[], ids: SectionId[]): Section | undefined {
  for (const id of ids) {
    const found = sections.find((section) => section.id === id);
    if (found) return found;
  }
  return undefined;
}

/**
 * The phone's tab bar (check 39): Home, My leave, Approvals or People, Onboarding or My team, and
 * More, which opens the full menu. It shows below `md` only; the top bar keeps the app name.
 */
export function BottomNav({ sections, role }: Props) {
  const pathname = usePathname();
  const from = readFrom(useSearchParams().get("from") ?? undefined);
  const underPerson = pathname.startsWith("/people/") && from !== undefined && from !== "people";

  const tabs = [
    first(sections, ["home"]),
    first(sections, ["my_leave"]),
    first(sections, ["approvals", "people"]),
    first(sections, role === "manager" ? ["my_team", "onboarding"] : ["onboarding", "my_team"]),
  ].filter((tab): tab is Section => tab !== undefined);

  // The same marking as the menu: a person's page opened from another page lights that page.
  const isOn = (href: string) => {
    if (underPerson && pathname !== href) return href === rootCrumb(from, PEOPLE_CRUMB).href;
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  };
  const isMoreOn = !tabs.some((tab) => isOn(tab.href));

  // More opens AppShell's own phone menu, whose toggle sits in the top bar.
  const openMenu = () => {
    document.querySelector<HTMLButtonElement>('[data-testid="mobile-nav-toggle"]')?.click();
  };

  return (
    <nav aria-label="Main" className="ph-bottom-nav md:hidden">
      <ul>
        {tabs.map((tab) => (
          <li key={tab.id}>
            <Link href={tab.href} aria-current={isOn(tab.href) ? "page" : undefined} className="ph-bottom-nav-item">
              <span className="ph-bottom-nav-pill" aria-hidden="true">
                {navIcon(tab.id)}
              </span>
              <span className="ph-bottom-nav-label">{tab.label}</span>
            </Link>
          </li>
        ))}
        <li className="ph-bottom-nav-more" data-on={isMoreOn ? "" : undefined}>
          <Button label="More" variant="ghost" onClick={openMenu}>
            <span className="ph-bottom-nav-pill" aria-hidden="true">
              <Icon icon={Ellipsis} size="sm" />
            </span>
            <span className="ph-bottom-nav-label">More</span>
          </Button>
        </li>
      </ul>
    </nav>
  );
}
