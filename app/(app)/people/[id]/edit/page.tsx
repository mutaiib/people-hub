import { Card } from "@astryxdesign/core/Card";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { editEmployeeAction } from "@/app/(app)/people/actions";
import { Page } from "@/components/ui/page";
import { PEOPLE_CRUMB, readFrom, rootCrumb, trail, withFrom } from "@/components/ui/crumbs";
import { NoAccess } from "@/components/no-access";
import { EmployeeForm } from "@/components/people/employee-form";
import { COMMON_TEXT, EDIT_TEXT, messageText } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getEmployeeForEdit, getProfile, listDepartments, listManagerChoices } from "@/lib/data/people";
import { NO_MANAGER } from "@/lib/domain/employee-input";
import type { Role } from "@/lib/types";

type Params = Promise<{ id: string }>;

// Edit employee: /people/[id]/edit (contracts/routes.md, "Edit employee"). Every target comes from
// employeeTarget(), and each data function gets only the grant for its own action.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) return { title: COMMON_TEXT.pageNotFound };
  const viewGate = await authorize("employee.view", target);
  // Refused: no title, so the tab shows "PeopleHub".
  if (!viewGate.ok) return {};
  const person = await getProfile(viewGate.grant);
  if (!person) return { title: COMMON_TEXT.pageNotFound };
  return { title: EDIT_TEXT.title(person.fullName) };
}

export default async function EditEmployeePage({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const from = readFrom((await searchParams).from);
  const target = await employeeTarget(id);
  if (!target) notFound();

  const gate = await authorize("employee.edit", target);
  if (!gate.ok) return <NoAccess />;
  const person = await getEmployeeForEdit(gate.grant);
  if (!person) notFound();

  const profileHref = `/people/${target.employeeId}`;
  const page = {
    title: EDIT_TEXT.title(person.fullName),
    breadcrumbs: trail(rootCrumb(from, PEOPLE_CRUMB), { label: person.fullName, href: withFrom(profileHref, from) }, { label: "Edit details" }),
    width: "form" as const,
  };

  if (person.status === "exited") {
    return (
      <Page {...page}>
        <Text as="p">{messageText("exited_read_only", { first: person.fullName })}</Text>
      </Page>
    );
  }

  const [departments, choices] = await Promise.all([
    listDepartments(gate.grant),
    listManagerChoices(gate.grant),
  ]);

  // Not the person themselves. Their current manager stays listed even if no longer a valid choice,
  // so opening and saving the form changes nothing.
  const managers: { id: string; fullName: string; jobTitle: string; role?: Role }[] = choices.filter(
    (choice) => choice.id !== target.employeeId,
  );
  const { managerId, managerName, managerJobTitle } = person;
  if (managerId && managerName && managerJobTitle && !managers.some((choice) => choice.id === managerId)) {
    managers.push({ id: managerId, fullName: managerName, jobTitle: managerJobTitle });
    managers.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  return (
    <Page {...page} width="split">
      <Card padding={5}>
      <EmployeeForm
        mode="edit"
        action={editEmployeeAction.bind(null, target.employeeId)}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        managers={managers.map(({ id, fullName, jobTitle, role }) => ({ id, fullName, jobTitle, role }))}
        initial={{
          fullName: person.fullName,
          workEmail: person.workEmail,
          jobTitle: person.jobTitle,
          departmentId: person.departmentId,
          managerId: person.managerId ?? NO_MANAGER,
          role: person.role,
          joinDate: person.joinDate,
          phone: person.phone ?? "",
          emergencyContact: person.emergencyContact ?? "",
        }}
        cancelHref={profileHref}
      />
      </Card>
    </Page>
  );
}
