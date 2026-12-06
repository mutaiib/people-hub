import { HStack } from "@astryxdesign/core/HStack";
import { PEOPLE_CRUMB, rootCrumb, trail, withFrom, type Crumb, type MenuKey } from "@/components/ui/crumbs";
import { formatDate } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import type { PageTab } from "@/components/ui/page-tabs";
import { PersonAvatar } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { VOCAB } from "@/components/ui/text";
import { PROFILE_TEXT, titleWithDepartment } from "@/components/people/text";
import { companyToday } from "@/components/ui/today";
import type { EmployeeStatus } from "@/lib/types";

type Person = { fullName: string; jobTitle: string; departmentName: string; joinDate: string; status: EmployeeStatus };

/**
 * The frame of a person's pages (006 Story 11 checks 15, 34, 35 and 37): the same header on the
 * profile, the leave page and History (avatar, name, status, "job · department · Joined …"), with
 * the tabs under it (Story 12 check 41; person-tabs.ts says which show). It decides nothing about
 * access: the page says which tabs and buttons show.
 */
export function PersonPage({
  personId,
  person,
  from,
  active,
  tabs,
  notice,
  action,
  children,
}: {
  personId: string;
  person: Person;
  from: MenuKey | undefined;
  active: "profile" | "leave" | "history";
  /** Profile, Leave, History: those this viewer may open; none when Profile is the only one. */
  tabs?: PageTab[] | null;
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
      : trail(root, { label: person.fullName, href: withFrom(profileHref, from) }, { label: active === "leave" ? "Leave and days left" : PROFILE_TEXT.historyCrumb });
  return (
    <Page
      title={person.fullName}
      // "Joined Tue 16 Jan 2024" stays on one line (no-break spaces), so a phone never splits the date.
      help={`${titleWithDepartment(person.jobTitle, person.departmentName)} · ${`${VOCAB.joined(person.joinDate, companyToday())} ${formatDate(person.joinDate)}`.replace(/ /g, "\u00a0")}`}
      breadcrumbs={crumbs}
      tabs={tabs ? { label: PROFILE_TEXT.tabs.label, value: active, items: tabs } : undefined}
      notice={notice}
      media={<PersonAvatar name={person.fullName} size="lg" />}
      titleAside={<StatusBadge kind="employee" status={person.status} />}
      action={action ? <HStack gap={2} wrap="wrap" vAlign="center">{action}</HStack> : undefined}
    >
      {children}
    </Page>
  );
}
