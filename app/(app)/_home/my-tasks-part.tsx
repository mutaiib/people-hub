import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { MoreRow } from "@/app/(app)/_home/more-row";
import { HOME_TEXT, MY_TASKS_TEXT } from "@/components/home/text";
import { pickSpan, splitTasks, SPAN_KEYS, type SpanKey } from "@/components/home/task-spans";
import { taskHref } from "@/components/onboarding/text";
import { taskOpener, type TaskPlaces } from "@/components/onboarding/task-opener";
import { DataList } from "@/components/ui/data-list";
import { DateText } from "@/components/ui/date-text";
import { formatRelativeDay, formatShortDate } from "@/components/ui/format";
import { TextLink } from "@/components/ui/link";
import { PersonCell } from "@/components/ui/person";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";
import { companyToday } from "@/components/ui/today";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyList } from "@/components/ui/states";
import type { listMyTasks } from "@/lib/data/onboarding";
import { PendingRegion } from "@/components/ui/view-change";

type Task = Awaited<ReturnType<typeof listMyTasks>>[number];

/** Each week shows at most this many tasks, then "+ N more", so the card has no tall empty space (006 review, 5 Dec). */
const SHOWN = 3;

/**
 * Home, "My tasks": the open tasks this person may mark done, behind one switch, This week | Next
 * week (006 Story 11 check 38). A late task shows in This week with its Overdue badge. The count in
 * the title is the tasks in the two views. The choice is in the address (`?tasks=`).
 */
export function MyTasksPart({ tasks, selected, places = null }: { tasks: Task[]; selected?: string; places?: TaskPlaces | null }) {
  const { columns, spans } = MY_TASKS_TEXT;
  const today = companyToday();
  const groups = splitTasks(tasks, today);
  const total = groups.week.length + groups.next.length;
  if (total === 0) return null;

  // With nothing due this week, the card opens on Next week, where the tasks are (check 39).
  const first: SpanKey = groups.week.length === 0 ? "next" : "week";
  const shown = pickSpan(selected, first);
  // The "For" column says who a task is for; a person's own tasks need no such word.
  const allOwn = [...groups.week, ...groups.next].every((task) => task.own);

  // A task's title: the new hire's own policy and contact tasks open their dialog here (Story 12
  // check 40); others open where they are done, or the checklist they are on.
  const titleOf = (task: Task) =>
    (task.own && taskOpener(task, places, { variant: "link", label: task.title, canComplete: true })) || (
      <TextLink href={(task.own && taskHref(task)) || `/onboarding/${task.employeeId}`}>{task.title}</TextLink>
    );

  const listFor = (span: SpanKey) => {
    const rows = groups[span];
    return rows.length === 0 ? (
      <EmptyList
        title={
          groups[span === "week" ? "next" : "week"].length > 0
            ? `${MY_TASKS_TEXT.emptySpan[span]} · ${MY_TASKS_TEXT.elsewhere[span](groups[span === "week" ? "next" : "week"].length)}`
            : MY_TASKS_TEXT.emptySpan[span]
        }
      />
    ) : (
      <>
      <DataList
        caption={MY_TASKS_TEXT.caption}
        columns={[
          { key: "task", label: columns.task, isMain: true },
          // Fixed widths for the two side columns, so This week and Next week lay out the same (no layout shift).
          ...(allOwn ? [] : [{ key: "for", label: columns.for, width: "28%" }]),
          { key: "due", label: columns.due, width: allOwn ? "40%" : "32%" },
        ]}
        rows={rows.slice(0, SHOWN)}
        rowKey={(task) => task.taskId}
        renderCell={(task, key) => {
          if (key === "task") {
            return titleOf(task);
          }
          if (key === "for") return task.own ? MY_TASKS_TEXT.you : <PersonCell name={task.hireName} />;
          // A late task says so once, with its badge.
          return (
            <HStack gap={2} vAlign="center" wrap="wrap">
              <DateText start={task.dueDate} today={today} relative={task.overdue ? "none" : "due"} inline />
              {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
            </HStack>
          );
        }}
      />
      {rows.length > SHOWN ? <MoreRow href="/onboarding" count={rows.length - SHOWN} /> : null}
      </>
    );
  };
  // Both weeks sit in one grid cell and the hidden one keeps its space, so the card is always as
  // tall as the longer week and switching moves nothing below it (check 15, QA of check 39).
  const list = (
    <div className="hidden md:grid">
      {SPAN_KEYS.map((span) => (
        <div key={span} className={`[grid-area:1/1] ${span === shown ? "" : "invisible"}`} aria-hidden={span !== shown} inert={span !== shown}>
          {listFor(span)}
        </div>
      ))}
    </div>
  );

  const choices = SPAN_KEYS.map((key) => ({ value: key, label: spans[key] }));

  // On a phone: no switch, so no week keeps empty space. The next three tasks by due date, two lines
  // each, then "+ N more" (Story 12 check 11). Late tasks come first, as they are due first.
  const next = [...groups.week, ...groups.next].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const phoneList = (
    <div className="md:hidden">
      <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label={MY_TASKS_TEXT.caption}>
        {next.slice(0, SHOWN).map((task) => {
          const who = allOwn ? null : task.own ? MY_TASKS_TEXT.you : task.hireName;
          const due = task.overdue ? MY_TASKS_TEXT.wasDue(formatShortDate(task.dueDate, today)) : MY_TASKS_TEXT.dueOn(formatRelativeDay(task.dueDate, today));
          return (
            <li key={task.taskId} className="flex flex-col gap-0.5">
              {titleOf(task)}
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Text type="supporting" hasTabularNumbers>{[who, due].filter(Boolean).join(" · ")}</Text>
                {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
              </HStack>
            </li>
          );
        })}
      </ul>
      {next.length > SHOWN ? <MoreRow href="/onboarding" count={next.length - SHOWN} /> : null}
    </div>
  );

  return (
    <SectionCard
      title={HOME_TEXT.headings.myTasks}
      count={total}
      href="/onboarding"
      linkLabel={HOME_TEXT.openOnboarding}
      tools={
        <span className="hidden md:inline-flex">
          <Switch label={HOME_TEXT.headings.myTasks} param="tasks" defaultValue={first} value={shown} choices={choices} size="sm" region="tasks" />
        </span>
      }
    >
      {phoneList}
      {/* This week | Next week drives the list: it dims while the other week loads (check 35). */}
      <PendingRegion region="tasks">{list}</PendingRegion>
    </SectionCard>
  );
}
