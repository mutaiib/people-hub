import { HStack } from "@astryxdesign/core/HStack";
import { PEOPLE_CRUMB, rootCrumb, trail, withFrom, type Crumb, type MenuKey } from "@/components/ui/crumbs";
import { formatDate } from "@/components/ui/format";
import { Page } from "@/components/ui/page";
import { PersonAvatar } from "@/components/ui/person";
import { StatusBadge } from "@/components/ui/status-badge";
import { VOCAB } from "@/components/ui/text";
import { companyToday } from "@/components/ui/today";
import type { EmployeeStatus } from "@/lib/types";

type Person = { fullName: string; jobTitle: string; departmentName: string; joinDate: string; status: EmployeeStatus };

/**
 * The frame of a person's pages (006 Story 11 checks 15, 34, 35 and 37): the same header on every
 * tab (avatar, name, status, "job · department · Joined …", the tabs), so nothing above the tabs
 * moves between them. Only the buttons on the right and the body change. It decides nothing about
 * access: the page says which tabs and buttons show.
 */
export function PersonPage({
  personId,
  person,
  from,
  active,
  showTabs,
  notice,
  action,
  children,
}: {
  personId: string;
  person: Person;
  from: MenuKey | undefined;
  active: "profile" | "leave";
  showTabs: boolean;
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
      : trail(root, { label: person.fullName, href: withFrom(profileHref, from) }, { label: "Leave" });
  return (
    <Page
      tabs={
        showTabs
          ? {
              label: "This person",
              value: active,
              items: [
                { value: "profile", label: "Profile", href: withFrom(profileHref, from) },
                { value: "leave", label: "Leave", href: withFrom(`${profileHref}/leave`, from) },
              ],
            }
          : undefined
      }
      title={person.fullName}
      help={`${person.jobTitle} · ${person.departmentName} · ${VOCAB.joined(person.joinDate, companyToday())} ${formatDate(person.joinDate)}`}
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
