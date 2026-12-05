import { AppIcon } from "@/components/ui/app-icon";
import { Card } from "@astryxdesign/core/Card";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { exitEmployeeAction, moveReportsAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { ExitConfirm } from "@/components/people/exit-confirm";
import { MoveReportsForm } from "@/components/people/move-reports-form";
import { COMMON_TEXT, EXIT_TEXT, firstName, messageText } from "@/components/people/text";
import { DataList } from "@/components/ui/data-list";
import { PersonCell } from "@/components/ui/person";
import { Page } from "@/components/ui/page";
import { PEOPLE_CRUMB, readFrom, rootCrumb, trail, withFrom } from "@/components/ui/crumbs";
import { Notice } from "@/components/ui/notice";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { getProfile, listManagerChoices } from "@/lib/data/people";
import { checkExit } from "@/lib/domain/reporting";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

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

export default async function ExitEmployeePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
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
  // Why the person can't be exited, if they can't: the exit rule itself, on what the page shows.
  // The action decides again when it runs.
  const exit = checkExit(person.status, person.directReports.length);
  const refusal =
    exit.ok || exit.reason === "exit_has_reports"
      ? null
      : messageText(exit.reason, { first: person.fullName, count: exit.count });

  // Someone with direct reports: list them and move them all to one new manager first (006 Story
  // 10 check 7; ER-4 red line). The action asks the guard again.
  const reports = !exit.ok && exit.reason === "exit_has_reports" ? person.directReports : null;
  const moveGate = reports ? await authorize("employee.move_reports", target) : null;
  const leaving = new Set([target.employeeId, ...(reports ?? []).map((report) => report.id)]);
  const choices = moveGate?.ok
    ? (await listManagerChoices(moveGate.grant)).filter((choice) => !leaving.has(choice.id))
    : [];
  const query = await searchParams;
  const from = readFrom(query.from);
  const moved = query.notice === "moved" && exit.ok;

  return (
    <Page
      title={EXIT_TEXT.title(person.fullName)}
      breadcrumbs={trail(rootCrumb(from, PEOPLE_CRUMB), { label: person.fullName, href: withFrom(profileHref, from) }, { label: "Record exit" })}
      notice={<Notice text={moved ? EXIT_TEXT.moved(first) : undefined} tone="success" />}
      width="form"
    >
      {refusal ? (
        <Text as="p">{refusal}</Text>
      ) : reports ? (
        <VStack gap={4}>
          <Text as="p">{EXIT_TEXT.reportsIntro(first, reports.length)}</Text>
          <DataList
            caption={EXIT_TEXT.reportsHeading(first)}
            columns={[
              { key: "name", label: EXIT_TEXT.reportsColumns.name, isMain: true },
              { key: "jobTitle", label: EXIT_TEXT.reportsColumns.jobTitle },
            ]}
            rows={reports}
            rowKey={(report) => report.id}
            renderCell={(report, key) =>
              key === "name" ? (
                <PersonCell name={report.fullName} href={`/people/${report.id}`} />
              ) : (
                report.jobTitle
              )
            }
          />
          {moveGate?.ok ? (
            <MoveReportsForm
              action={moveReportsAction.bind(null, target.employeeId)}
              choices={choices}
              count={reports.length}
              cancelHref={profileHref}
            />
          ) : null}
        </VStack>
      ) : (
        // What happens, as a calm info card above the fields (check 39).
        <span className="mb-6 block">
          <Card padding={4} variant="blue">
            <VStack gap={2}>
              <span className="flex items-center gap-2">
                <AppIcon name="info" size="sm" color="secondary" />
                <Heading level={3} accessibilityLevel={2}>{EXIT_TEXT.happensHeading()}</Heading>
              </span>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
                {EXIT_TEXT.happens(first).map((line) => (
                  <li key={line}>
                    <Text as="span">{line}</Text>
                  </li>
                ))}
              </ul>
            </VStack>
          </Card>
        </span>
      )}
      {refusal || reports ? null : (
        <ExitConfirm
          action={exitEmployeeAction.bind(null, target.employeeId)}
          first={first}
          cancelHref={profileHref}
          // The calendar offers only days the server accepts (006 Story 11 check 36).
          today={todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())}
          joinDate={person.joinDate}
        />
      )}
    </Page>
  );
}
