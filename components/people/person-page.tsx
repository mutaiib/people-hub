import { HStack } from "@astryxdesign/core/HStack";
import { PEOPLE_CRUMB, rootCrumb, trail, withFrom, type Crumb, type MenuKey } from "@/components/ui/crumbs";
import { formatDate } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import { PersonAvatar } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { VOCAB } from "@/components/ui/text";
import { titleWithDepartment } from "@/components/people/text";
import { companyToday } from "@/components/ui/today";
import type { EmployeeStatus } from "@/lib/types";

type Person = { fullName: string; jobTitle: string; departmentName: string; joinDate: string; status: EmployeeStatus };

/**
 * The frame of a person's pages (006 Story 11 checks 15, 34, 35 and 37): the same header on the
 * profile and the leave page (avatar, name, status, "job · department · Joined …"). A profile has no
 * tabs (check 38): it links to Leave, and the leave page's breadcrumbs lead back. It decides nothing
 * about access: the page says which buttons show.
 */
export function PersonPage({
  personId,
  person,
  from,
  active,
  notice,
  action,
  children,
}: {
  personId: string;
  person: Person;
  from: MenuKey | undefined;
  active: "profile" | "leave";
  notice?: React.ReactNode;
  /** The right-hand buttons: the main one first. */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const profileHref = `/people/${personId}`;
  const root = rootCrumb(from, PEOPLE_CRUMB);
  const crumbs: Crumb[] =
    active === "profile"
      ? trail(root, { label: person.fullName })
      : trail(root, { label: person.fullName, href: withFrom(profileHref, from) }, { label: "Leave and days left" });
  return (
    <Page
      title={person.fullName}
      // "Joined Tue 16 Jan 2024" stays on one line (no-break spaces), so a phone never splits the date.
      help={`${titleWithDepartment(person.jobTitle, person.departmentName)} · ${`${VOCAB.joined(person.joinDate, companyToday())} ${formatDate(person.joinDate)}`.replace(/ /g, "\u00a0")}`}
      breadcrumbs={crumbs}
      notice={notice}
      media={<PersonAvatar name={person.fullName} size="lg" />}
      titleAside={<StatusBadge kind="employee" status={person.status} />}
      action={action ? <HStack gap={2} wrap="wrap" vAlign="center">{action}</HStack> : undefined}
    >
      {children}
    </Page>
  );
}
