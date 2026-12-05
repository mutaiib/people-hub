import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { addEmployeeAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { EmployeeForm } from "@/components/people/employee-form";
import { ADD_TEXT, COMMON_TEXT } from "@/components/people/text";
import { authorize } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { listDepartments, listManagerChoices } from "@/lib/data/people";
import { todayInZone } from "@/lib/domain/dates";

export const metadata: Metadata = { title: ADD_TEXT.title };

export default async function AddEmployeePage() {
  const gate = await authorize("employee.create", { kind: "none" });
  if (!gate.ok) return <NoAccess />;

  const [departments, managers] = await Promise.all([
    listDepartments(gate.grant),
    listManagerChoices(gate.grant),
  ]);

  return (
    <VStack gap={4} padding={6}>
      <Link href="/people" isStandalone hasUnderline>
        {COMMON_TEXT.backToPeople}
      </Link>
      <VStack gap={1}>
        <Heading level={1}>{ADD_TEXT.title}</Heading>
        <Text as="p">{ADD_TEXT.intro}</Text>
      </VStack>
      <EmployeeForm
        mode="add"
        action={addEmployeeAction}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        managers={managers.map(({ id, fullName, jobTitle, role }) => ({ id, fullName, jobTitle, role }))}
        cancelHref="/people"
        today={todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())}
      />
    </VStack>
  );
}
