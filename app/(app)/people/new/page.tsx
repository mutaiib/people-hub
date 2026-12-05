import type { Metadata } from "next";
import { addEmployeeAction } from "@/app/(app)/people/actions";
import { Card } from "@astryxdesign/core/Card";
import { Page } from "@/components/ui/page";
import { PEOPLE_CRUMB, trail } from "@/components/ui/crumbs";
import { NoAccess } from "@/components/no-access";
import { EmployeeForm } from "@/components/people/employee-form";
import { ADD_TEXT } from "@/components/people/text";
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
    <Page title={ADD_TEXT.title} breadcrumbs={trail(PEOPLE_CRUMB, { label: ADD_TEXT.title })} width="split">
      <Card padding={5}>
      <EmployeeForm
        mode="add"
        action={addEmployeeAction}
        departments={departments.map(({ id, name }) => ({ id, name }))}
        managers={managers.map(({ id, fullName, jobTitle, role }) => ({ id, fullName, jobTitle, role }))}
        cancelHref="/people"
        today={todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())}
      />
      </Card>
    </Page>
  );
}
