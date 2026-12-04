import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { editEmployeeAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { EmployeeForm } from "@/components/people/employee-form";
import { COMMON_TEXT, EDIT_TEXT, firstName, messageText } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getEmployeeForEdit, getProfile, listDepartments, listManagerChoices } from "@/lib/data/people";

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

/** The person's current manager as a choice, read with its own target and grant. */
async function readCurrentManager(managerId: string) {
  const target = await employeeTarget(managerId);
  if (!target) return null;
  const gate = await authorize("employee.view", target);
  if (!gate.ok) return null;
  const manager = await getProfile(gate.grant);
  return manager ? { id: manager.id, fullName: manager.fullName, jobTitle: manager.jobTitle } : null;
}

export default async function EditEmployeePage({ params }: { params: Params }) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const gate = await authorize("employee.edit", target);
  if (!gate.ok) return <NoAccess />;
  const person = await getEmployeeForEdit(gate.grant);
  if (!person) notFound();

  const profileHref = `/people/${target.employeeId}`;
  const heading = (
    <VStack gap={3}>
      <Link href={profileHref} isStandalone hasUnderline>
        {COMMON_TEXT.backToProfile(firstName(person.fullName))}
      </Link>
      <Heading level={1}>{EDIT_TEXT.title(person.fullName)}</Heading>
    </VStack>
  );

  if (person.status === "exited") {
    return (
      <VStack gap={4} padding={6}>
        {heading}
        <Text as="p">{messageText("exited_read_only", { first: person.fullName })}</Text>
      </VStack>
    );
  }

  const [departments, choices] = await Promise.all([
    listDepartments(gate.grant),
    listManagerChoices(gate.grant),
  ]);

  // Not the person themselves. Their current manager stays listed even if no longer a valid choice,
  // so opening and saving the form changes nothing.
  const managers = choices.filter((choice) => choice.id !== target.employeeId);
  if (person.managerId && !managers.some((choice) => choice.id === person.managerId)) {
    const current = await readCurrentManager(person.managerId);
    if (current) {
      managers.push(current);
      managers.sort((a, b) => a.fullName.localeCompare(b.fullName));
    }
  }

  return (
    <VStack gap={4} padding={6}>
      {heading}
      <EmployeeForm
        mode="edit"
        action={editEmployeeAction.bind(null, target.employeeId)}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        managers={managers.map(({ id, fullName, jobTitle }) => ({ id, fullName, jobTitle }))}
        initial={{
          fullName: person.fullName,
          workEmail: person.workEmail,
          jobTitle: person.jobTitle,
          departmentId: person.departmentId,
          managerId: person.managerId ?? "none",
          role: person.role,
          joinDate: person.joinDate,
          phone: person.phone ?? "",
          emergencyContact: person.emergencyContact ?? "",
        }}
        cancelHref={profileHref}
      />
    </VStack>
  );
}
