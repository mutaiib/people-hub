import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { exitEmployeeAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { ExitConfirm } from "@/components/people/exit-confirm";
import { COMMON_TEXT, EXIT_TEXT, firstName, messageText } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getProfile } from "@/lib/data/people";

type Params = Promise<{ id: string }>;

// Confirm exit: /people/[id]/exit (contracts/routes.md, "Confirm exit"). Every target comes from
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
  return { title: EXIT_TEXT.title(person.fullName) };
}

export default async function ExitEmployeePage({ params }: { params: Params }) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const gate = await authorize("employee.exit", target);
  if (!gate.ok) return <NoAccess />;
  const viewGate = await authorize("employee.view", target);
  if (!viewGate.ok) return <NoAccess />;
  const person = await getProfile(viewGate.grant);
  if (!person) notFound();

  const first = firstName(person.fullName);
  const profileHref = `/people/${target.employeeId}`;
  const reports = person.directReports.length;
  // Why the person can't be exited, if they can't. The action decides again when it runs.
  const refusal =
    person.status === "exited"
      ? messageText("already_exited", { first: person.fullName })
      : reports > 0
        ? messageText("exit_has_reports", { first: person.fullName, count: reports })
        : null;

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href={profileHref} isStandalone hasUnderline>
          {COMMON_TEXT.backToProfile(first)}
        </Link>
        <Heading level={1}>{EXIT_TEXT.title(person.fullName)}</Heading>
      </VStack>
      {refusal ? (
        <Text as="p">{refusal}</Text>
      ) : (
        <ExitConfirm
          action={exitEmployeeAction.bind(null, target.employeeId)}
          first={first}
          cancelHref={profileHref}
        />
      )}
    </VStack>
  );
}
