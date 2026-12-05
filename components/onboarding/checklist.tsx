import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { TextLink } from "@/components/ui/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { EmptyList } from "@/components/ui/states";
import { formatDue, formatShortDate } from "@/components/ui/format";
import { PrimaryLook, TickMark } from "@/components/onboarding/complete-button";
import { CHECKLIST_TEXT, doneOfText, ownerLabel, stepsLeftText } from "@/components/onboarding/text";
import { todayInZone } from "@/lib/domain/dates";
import type { Progress } from "@/lib/domain/onboarding";
import type { OnboardingOwner } from "@/lib/types";

type Task = {
  id: string;
  title: string;
  owner: OnboardingOwner;
  dueDate: string;
  doneBy: string | null;
  doneAt: string | null;
  doneByName: string | null;
  overdue: boolean;
};

type Props<T extends Task> = {
  tasks: T[];
  progress: Progress;
  /** For screen readers: whose checklist the list is. */
  caption: string;
  /** Shown instead of the progress and the steps when there are no tasks. */
  emptyText: string;
  /** The company time zone: the date a task was done is its date there. */
  timeZone: string;
  /** The tick of a task the viewer may mark done: a `CompleteButton`, or null. Who gets one is the page's call. */
  renderAction?: (task: T) => ReactNode;
  /** A done task's button, at the end of its row: Reopen, for those who may (006 Story 12 check 17). */
  renderDoneAction?: (task: T) => ReactNode;
  /** Where a task is done, if it has such a place: its title then links there (006 Story 10). */
  taskHref?: (task: T) => string | undefined;
  /**
   * A task that opens in place (006 Story 12 check 40): its dialog's button for the Next card
   * (`primary`, "Go to task") or its title in the list (`link`). Null for any other task.
   */
  renderOpener?: (task: T, variant: "primary" | "link") => ReactNode | null;
  /** The last task was just done (`?notice=all_done`): the ring gives a small burst, once. */
  celebrate?: boolean;
  /**
   * Who ticks each task, by name (006 Story 12 check 27): the new hire ("You" on their own list) and
   * their manager. Without it the chip says the role.
   */
  people?: { newHire: string; manager: string | null; isOwn: boolean };
};

const OWNER_ICONS: Record<OnboardingOwner, AppIconName> = {
  new_hire: "user",
  manager: "briefcase",
  hr: "people",
  it: "laptop",
};

/**
 * One person's checklist as steps (check 39): a ring with how far they are, the next task first,
 * the other open tasks with a round tick each, and the done tasks folded away. It decides nothing
 * about access: it shows what it is handed.
 */
export function Checklist<T extends Task>({
  tasks,
  progress,
  caption,
  emptyText,
  timeZone,
  renderAction,
  renderDoneAction,
  taskHref,
  renderOpener,
  celebrate = false,
  people,
}: Props<T>) {
  if (tasks.length === 0) return <EmptyList title={emptyText} icon="checklist" />;

  const today = todayInZone(timeZone, new Date());
  const todo = tasks.filter((task) => task.doneBy === null);
  const done = tasks.filter((task) => task.doneBy !== null);

  // The next task: the viewer's own, overdue first, then the earliest due (Story 12 check 27);
  // when the viewer can't act on any, the earliest open one.
  const actions = new Map(todo.map((task) => [task.id, renderAction?.(task) ?? null]));
  const opens = (task: T) => renderOpener?.(task, "primary") ?? null;
  const mine = todo
    .filter((task) => opens(task) !== null || taskHref?.(task) !== undefined || actions.get(task.id) !== null)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  const next = mine[0] ?? todo.find((task) => task.id === progress.nextTask?.id) ?? todo[0];
  const rest = todo.filter((task) => task !== next);
  const who = (owner: OnboardingOwner) => whoTicks(owner, people);

  return (
    <VStack gap={6}>
      <HStack gap={4} vAlign="center">
        <ProgressRing done={progress.done} total={progress.total} label={`${CHECKLIST_TEXT.progressLabel}: ${doneOfText(progress.done, progress.total)}`} celebrate={celebrate} />
        <Text as="p" size="lg" weight="semibold">
          {stepsLeftText(progress.done, progress.total)}
        </Text>
      </HStack>

      {next ? (
        <Card padding={0}>
          <ul aria-label={`${caption} · ${CHECKLIST_TEXT.toDo}`} className="ph-steps">
            <li className="ph-step ph-step-next" style={{ "--i": 0 } as React.CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5">
                <div className="flex items-start gap-4">
                  <span className="ph-tick-slot ph-tick-slot-next">{actions.get(next.id) ?? <QuietCircle who={who(next.owner)} />}</span>
                  <VStack gap={2}>
                    <Text type="supporting" weight="semibold" className="ph-next-label">
                      {mine[0] === next ? CHECKLIST_TEXT.nextForYou : CHECKLIST_TEXT.next}
                    </Text>
                    {/* The button beside it carries the link, so the title is plain (each fact once). */}
                    <Text size="lg" weight="semibold">
                      {next.title}
                    </Text>
                    <TaskMeta task={next} today={today} who={who(next.owner)} />
                  </VStack>
                </div>
                <span className="ph-next-action">
                  <NextAction opener={opens(next)} href={taskHref?.(next)} action={actions.get(next.id) ?? null} />
                </span>
              </div>
            </li>
            {rest.map((task, index) => (
              <li key={task.id} className="ph-step" style={{ "--i": index + 1 } as React.CSSProperties}>
                <div className="flex items-start gap-4 px-5 py-4">
                  <span className="ph-tick-slot">{actions.get(task.id) ?? <QuietCircle who={who(task.owner)} />}</span>
                  <VStack gap={1}>
                    <Text weight="medium">
                      {renderOpener?.(task, "link") ?? <TaskTitle title={task.title} href={taskHref?.(task)} />}
                    </Text>
                    <TaskMeta task={task} today={today} who={who(task.owner)} />
                  </VStack>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {done.length > 0 ? (
        <Card padding={4}>
          <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold" hasTabularNumbers>{CHECKLIST_TEXT.doneFold(done.length)}</Text>}>
            <ul aria-label={`${caption} · ${CHECKLIST_TEXT.doneBadge}`} className="ph-steps pt-2">
              {done.map((task) => (
                <li key={task.id} className="ph-step-done flex items-start gap-4 py-3">
                  <span className="ph-tick-slot ph-tick" data-done="">
                    <TickMark />
                  </span>
                  <VStack gap={1}>
                    <Text type="supporting" weight="medium">
                      <TaskTitle title={task.title} href={undefined} />
                    </Text>
                    <Text type="supporting" hasTabularNumbers>
                      {[task.doneByName, task.doneAt ? formatShortDate(todayInZone(timeZone, new Date(task.doneAt)), today) : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </VStack>
                  {renderDoneAction ? <span className="ml-auto shrink-0 self-center">{renderDoneAction(task)}</span> : null}
                </li>
              ))}
            </ul>
          </Collapsible>
        </Card>
      ) : null}
    </VStack>
  );
}

/**
 * The Next card's one button: the task's dialog when it opens in place, else the link to where it is
 * done, else the same action as its tick.
 */
function NextAction({ opener, href, action }: { opener: ReactNode | null; href: string | undefined; action: ReactNode }) {
  if (opener) return opener;
  if (href) return <Button label={CHECKLIST_TEXT.goToTask} href={href} variant="primary" />;
  if (action) return <PrimaryLook>{action}</PrimaryLook>;
  return null;
}

/** Who ticks a task: "You", the new hire's or the manager's name, else the team ("HR", "IT"). */
function whoTicks(owner: OnboardingOwner, people: Props<Task>["people"]): string {
  if (people && owner === "new_hire") return people.isOwn ? CHECKLIST_TEXT.you : people.newHire;
  if (people?.manager && owner === "manager") return people.manager;
  return ownerLabel(owner);
}

/** Who ticks the task, when it is due, and Overdue only when it is: one quiet line. */
function TaskMeta({ task, today, who }: { task: Task; today: string; who: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="ph-owner-chip">
        <AppIcon name={OWNER_ICONS[task.owner]} size="xsm" />
        <Text type="supporting">{who}</Text>
      </span>
      <Text type="supporting" hasTabularNumbers>
        {task.overdue
          ? CHECKLIST_TEXT.dueOn(formatShortDate(task.dueDate, today))
          : `${CHECKLIST_TEXT.dueOn(formatShortDate(task.dueDate, today))} · ${formatDue(task.dueDate, today)}`}
      </Text>
      {task.overdue ? <StatusBadge kind="task" status="overdue" /> : null}
    </div>
  );
}

/** A tick the viewer can't press: an empty circle, not a button, that says who ticks it (check 27). */
function QuietCircle({ who }: { who: string }) {
  const label = CHECKLIST_TEXT.ticksThis(who);
  return (
    <span role="img" aria-label={label} title={label}>
      <svg className="ph-quiet-circle" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
        <circle cx="14" cy="14" r="12.5" />
      </svg>
    </span>
  );
}

const RING = 76;
const STROKE = 7;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Confetti bits around the ring: direction (degrees), distance (px) and colour. */
const BITS = [
  [0, 46, "navy"], [30, 52, "yellow"], [60, 44, "tint"], [95, 50, "navy"], [125, 46, "yellow"], [155, 52, "tint"],
  [185, 44, "navy"], [215, 50, "yellow"], [245, 46, "tint"], [275, 52, "navy"], [305, 44, "yellow"], [335, 50, "tint"],
] as const;
/** The avatar tints (components/ui/person-colour.ts): peach, mint and rose. */
const TINTS = [60, 165, 350].map((hue) => `oklch(0.9 0.06 ${hue})`);

/** "5 of 8" in a navy ring. The ring is a picture; its label carries the words. */
function ProgressRing({ done, total, label, celebrate }: { done: number; total: number; label: string; celebrate: boolean }) {
  const fill = total > 0 ? (done / total) * CIRCUMFERENCE : 0;
  return (
    <div className="ph-ring-wrap relative shrink-0" role="img" aria-label={label}>
      <svg width={RING} height={RING} viewBox={`0 0 ${RING} ${RING}`} className="-rotate-90" aria-hidden="true">
        <circle cx={RING / 2} cy={RING / 2} r={RADIUS} fill="none" stroke="var(--ph-navy-tint)" strokeWidth={STROKE} />
        {done > 0 ? (
          <circle
            className="ph-ring-fill ph-ring-move"
            cx={RING / 2}
            cy={RING / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--ph-navy)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${fill} ${CIRCUMFERENCE}`}
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <Text weight="semibold" hasTabularNumbers>
          {CHECKLIST_TEXT.ringCount(done, total)}
        </Text>
      </div>
      {celebrate ? (
        <span className="ph-burst" aria-hidden="true">
          {BITS.map(([angle, distance, colour], index) => (
            <span
              key={angle}
              className="ph-burst-bit"
              style={
                {
                  "--a": `${angle}deg`,
                  "--d": `${distance}px`,
                  "--c": colour === "navy" ? "var(--ph-navy)" : colour === "yellow" ? "oklch(0.86 0.15 90)" : TINTS[index % TINTS.length],
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      ) : null}
    </div>
  );
}

function TaskTitle({ title, href }: { title: string; href: string | undefined }) {
  if (!href) return title;
  return (
    <TextLink href={href} inSentence>
      {title}
    </TextLink>
  );
}
