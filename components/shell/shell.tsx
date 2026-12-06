import { HStack } from "@astryxdesign/core/HStack";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Divider } from "@astryxdesign/core/Divider";
import { PageLookProvider } from "@/components/ui/page-look";
import type { PageLook } from "@/components/ui/page-look-for";
import { SideNavHeading } from "@astryxdesign/core/SideNav";
import { SideRail } from "@/components/shell/side-rail";
import { VStack } from "@astryxdesign/core/VStack";
import { ScrollReset } from "@/components/shell/scroll-reset";
import { TopLoader } from "@/components/shell/top-loader";
import { barSections } from "@/components/shell/bar-sections";
import { BottomNav } from "@/components/shell/bottom-nav";
import { Menu, type MenuGroup } from "@/components/shell/menu";
import { PersonBadge } from "@/components/shell/person-badge";
import { PetGate } from "@/components/shell/pet-gate";
import type { Section } from "@/lib/domain/sections";
import type { SectionId } from "@/lib/types";
import type { Role } from "@/lib/types";

type Props = {
  fullName: string;
  role: Role;
  /** The signed-in person's own profile. */
  profileHref: string;
  sections: Section[];
  /** Start in the phone layout, top bar included (components/shell/phone-first.ts). */
  phoneFirst?: boolean;
  /** Start with the menu as its rail of icons, on a tablet (components/shell/phone-first.ts). */
  railFirst?: boolean;
  /** Which loading outlines fit this person's pages (components/ui/page-look-for.ts). */
  look?: PageLook;
  children: React.ReactNode;
};

const TOP: SectionId[] = ["home"];
// The assistant is reached from Biscuit, the pet at the bottom-right. With Biscuit off on this
// device (My profile), the menu gets an HR assistant item instead (Story 12 check 4).
const YOU: SectionId[] = ["my_leave"];
const TEAM: SectionId[] = ["approvals", "my_team", "people", "onboarding"];
const ADMIN: SectionId[] = ["leave_settings", "activity_log"];

/** The design's groups: Home, You, Team (Company for an employee), Admin. A group with no section is left out. */
function groupSections(sections: Section[], role: Role): MenuGroup[] {
  const pick = (ids: SectionId[]) =>
    ids
      .flatMap((id) => sections.filter((section) => section.id === id))
      .map(({ id, label, href }) => ({ id, label, href }));
  const groups: MenuGroup[] = [
    { title: "", items: pick(TOP) },
    { title: "You", items: pick(YOU) },
    { title: role === "employee" ? "Company" : "Team", items: pick(TEAM) },
    { title: "Admin", items: pick(ADMIN) },
  ];
  return groups.filter((group) => group.items.length > 0);
}

/** The frame around every signed-in page: app name, then the user card, then the menu. When the
 * person may use the HR assistant, its pet sits at the bottom right of every page. */
export function Shell({
  fullName,
  role,
  profileHref,
  sections,
  phoneFirst = false,
  railFirst = false,
  look = "employee",
  children,
}: Props) {
  const hasPet = sections.some((section) => section.id === "assistant");
  return (
    <AppShell
      mobileNav={{ defaultIsMobile: phoneFirst }}
      sideNav={
        <SideRail
          startsAsRail={railFirst}
          header={
            <div className="ph-brand-band">
              <SideNavHeading heading="PeopleHub" />
            </div>
          }
          footer={
            <VStack gap={2}>
              <Divider />
              <HStack>
                <PersonBadge fullName={fullName} role={role} profileHref={profileHref} />
              </HStack>
            </VStack>
          }
        >
          <Menu
            groups={groupSections(sections, role)}
            assistant={sections.find((section) => section.id === "assistant")}
            barIds={barSections(sections, role).map((section) => section.id)}
          />
        </SideRail>
      }
    >
      <TopLoader />
      <ScrollReset />
      <PageLookProvider look={look}>{children}</PageLookProvider>
      <BottomNav sections={sections} role={role} />
      {hasPet ? <PetGate firstName={fullName.trim().split(/\s+/)[0] ?? ""} /> : null}
    </AppShell>
  );
}
