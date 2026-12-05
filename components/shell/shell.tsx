import { AppShell } from "@astryxdesign/core/AppShell";
import { SideNav, SideNavHeading } from "@astryxdesign/core/SideNav";
import { VStack } from "@astryxdesign/core/VStack";
import { Menu } from "@/components/shell/menu";
import { PersonBadge } from "@/components/shell/person-badge";
import { SwitchUserButton } from "@/components/shell/switch-user-button";
import type { Section } from "@/lib/domain/sections";
import type { Role } from "@/lib/types";

type Props = {
  fullName: string;
  role: Role;
  /** The signed-in person's own profile. */
  profileHref: string;
  sections: Section[];
  children: React.ReactNode;
};

/** The frame around every signed-in page: app name, menu, person and "Switch user". */
export function Shell({ fullName, role, profileHref, sections, children }: Props) {
  return (
    <AppShell
      sideNav={
        <SideNav
          header={<SideNavHeading heading="PeopleHub" />}
          footer={
            <VStack gap={3} padding={2}>
              <PersonBadge fullName={fullName} role={role} profileHref={profileHref} />
              <SwitchUserButton />
            </VStack>
          }
        >
          <Menu items={sections.map(({ id, label, href }) => ({ id, label, href }))} />
        </SideNav>
      }
    >
      {children}
    </AppShell>
  );
}
