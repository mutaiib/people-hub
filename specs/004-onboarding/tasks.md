---

description: "Task list for Onboarding and oversight (Phase 4)"
---

# Tasks: Onboarding and oversight (Phase 4)

**Input**: Design documents from `specs/004-onboarding/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Written on**: Claude Fable 5.2, as the constitution requires.

**Tests**: Tests for `can()`, the guard, the pure rules and the one-transaction write are
MANDATORY and come first: write them, run them, see them fail, then write the code (constitution,
Principles II, III, IV and V). Every `[Rule]` code task has its own test task just before it.
Other tests are included only where the plan asks for them.

**Organization**: Tasks are grouped by user story. Paths are from the repository root. "001"
means `specs/001-foundation`, "002" `specs/002-people`, "003" `specs/003-leave`. A contract name
with no folder, such as `contracts/changes.md`, means the one in `specs/004-onboarding/`.

## Format: `[ID] [P?] [Rule?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Rule]**: Touches `can()`, the guard, the domain rules (onboarding completion and the other
  pure rules), or a write that must happen in one transaction with its activity log row. Runs on
  Opus; other tasks run on Sonnet (see `AGENTS.md` → Models)
- **[Story]**: The user story the task belongs to (US1 to US4)
- **(owner)**: A step only the owner can do. Stop and ask; do not guess or skip it

## Rules for every task

- Read the named contract or section before writing code. Do not invent behaviour.
- Screen text comes from `contracts/routes.md`, word for word, through
  `components/onboarding/text.ts`, `components/home/text.ts` or `components/activity/text.ts`.
  Dates, date ranges and day counts use the formatters already in `components/leave/text.ts`.
- Before using an Astryx component, look it up: `npx astryx component <Name>`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- Every page and action calls the guard first. Every data function takes a grant first and checks
  it. Every `insert`, `update` or `delete` goes through `saveChange` and its `tx` handle.
- A data function about one person or one task has no id parameter. It reads the id from the
  grant with `grantedEmployeeId` or `grantedTaskId`.
- Never write `{ kind: 'employee', … }`, `{ kind: 'leave_request', … }` or `{ kind:
  'onboarding_task', … }` outside `lib/auth/guard.ts`. Use `employeeTarget()`,
  `leaveRequestTarget()`, `onboardingTaskTarget()` and the three filters.
- Never insert into `onboarding_tasks`. Never read a template row (a row with no `employee_id`).
  002's `addEmployee` is the only code that copies the template.
- Never store a number that Home or Onboarding shows: not in a table, not in a log row, not in a
  cache.
- Never add a `NEXT_PUBLIC_*` variable, a package, a table, a column, an index or a migration.
  Never import `lib/data/` or `lib/auth/` from a client component. Client components may import
  `lib/domain/`.
- The pure rules never read the clock. `today`, `now` and the time zone are passed in by the page
  or action: `todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())`, `new Date().toISOString()`
  and `getConfig().COMPANY_TIME_ZONE`.
- `params` and `searchParams` are Promises in Next.js 16.
- A test task is done only when `npm test` has been run and the new tests fail for the right
  reason. Put the failing output in the report.
- Do not commit. The coordinator commits.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm phases 1 to 3 are in place, and put the onboarding screen text in one file.

- [ ] T001 Confirm 001, 002 and 003 are built: tasks T001 to T053 in `specs/001-foundation/tasks.md`, T001 to T063 in `specs/002-people/tasks.md` and T001 to T062 in `specs/003-leave/tasks.md` are ticked; these files exist: `lib/data/write.ts`, `tests/helpers/fake-tx.ts`, `tests/target-source.test.ts`, `tests/write-coverage.test.ts`, `lib/data/people-changes.ts`, `lib/data/leave.ts`, `lib/data/leave-changes.ts`, `lib/domain/leave-days.ts`, `components/leave/text.ts`, `components/leave/balance-cards.tsx`, `components/leave/request-table.tsx`, `components/leave/approve-button.tsx`, `app/(app)/people/[id]/page.tsx`, `app/(app)/approvals/[id]/reject/page.tsx`; and `npm test`, `npm run lint`, `npm run build` and `npm run db:check` all pass on this branch. Run `npm run db:seed`. Also report whether `components/leave/approve-button.tsx` takes its server action as a prop (T025 needs to know). If anything is missing or red, stop and report; do not fix phase 1, 2 or 3 code here.
- [ ] T002 [P] Create `components/onboarding/text.ts` (no `"use client"`, no imports from `lib/data` or `lib/auth`). Export, word for word from `contracts/routes.md`: `ownerLabel(owner)` ("HR", "IT", "Manager", "New hire"); `employeeStatusLabel(status)`; `percentText(n)` ("63%"); `doneOfText(done, total)` ("5 of 8 done"); `overdueText(n)` ("None" for 0, otherwise "<n> overdue"); `nextTaskText(task | null)` ("<title> (<owner>, due <date>)" or "No tasks left"); `progressLine(progress)` ("63%, 5 of 8 done" and ", <n> overdue" when above 0); `doneByText(fullName, isoDate)` ("Done by <full name> on <date>"); `joinLine(joinDate, today)` ("Joins on …" when the join date is after today, otherwise "Joined on …"); every heading, column name, caption, button text, screen reader label, empty text and state text of "Onboarding", "One person's checklist" and the profile link; the two notices (`all_done` takes the first name); and `messageText(key, details?)` for the five keys in "Messages", with the `hire_not_onboarding` fallback when there is no name. Reuse `formatDate` and `firstName` from `components/leave/text.ts`. Add `components/onboarding/text.test.ts`: every message key returns non-empty text; `overdueText(0)` is "None" and `overdueText(2)` is "2 overdue"; `doneOfText(5, 8)` is "5 of 8 done"; `progressLine` with 5 of 8 and 1 overdue is "63%, 5 of 8 done, 1 overdue"; with 0 overdue it has no third part; `nextTaskText(null)` is "No tasks left"; `messageText('hire_exited', { fullName: 'Kabir Das' })` is "Kabir has left the company. Their checklist can't change."; the `all_done` notice for "Kabir Das" is "All tasks are done. Kabir is now Active."

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The permission answers, the guard additions for one task and for the lists, and the
progress rules every story reads.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Permissions and guard

- [ ] T003 [Rule] In `lib/types.ts`, add the six action names to `ACTIONS` right before `activity_log.view`, in this order: `onboarding.list`, `onboarding.view`, `onboarding.list_my_tasks`, `leave.list_off_week`, `leave.view_off_week`, `home.view_company`; and add `taskId: string` to the `onboarding_task` kind of `Target`. Change nothing else there. In `lib/domain/permissions.test.ts`: give every existing `onboarding_task` target a `taskId` (any fixed UUID) so the file compiles, changing no expected answer; then add failing rows for everything under "`lib/domain/permissions.test.ts`" in `contracts/permissions.md` → "Required tests": the six new actions for every role and every relation listed, an Exited user of each role, every `onboarding.complete_task` named case (including "HR Admin, the `manager` task of a new hire with no manager → yes"), and the `onboarding.view` and `leave.view_off_week` named cases. Run `npm test` and confirm the new rows fail and every 001, 002 and 003 row still passes.
- [ ] T004 [Rule] Change `can()` in `lib/domain/permissions.ts` to make T003 pass. Add case 4 to `canCompleteTask` exactly as "Changed rule" in `contracts/permissions.md` says (owner `manager`, `managerId === null`, user role `hr_admin` → yes), keeping cases 1 to 3 as they are and in the same order. Add the six new rules from the "New actions" table, each checking its target kind first. Keep the order of checks (Exited → no; unknown action → no; then the rule). Do not change any other rule. Done when `npm test` is green.
- [ ] T005 [Rule] Extend `lib/auth/guard.test.ts` with failing tests for `onboardingTaskTarget`, `grantedTaskId`, `filterNewHires`, `filterCompletable` and `filterOffWeek`: every case under "`lib/auth/guard.test.ts`" in `contracts/permissions.md`. Mock `getOnboardingTaskFacts` from `@/lib/data/onboarding-facts` the way the file mocks `getLeaveRequestFacts`. Extend `tests/target-source.test.ts` as "`tests/target-source.test.ts`" there says: also fail on `kind: "onboarding_task"` or `kind: 'onboarding_task'` outside `lib/auth/guard.ts` and `lib/types.ts`; also read `lib/data/onboarding.ts`, `lib/data/onboarding-changes.ts`, `lib/data/home.ts` and `lib/data/activity.ts`, when they exist, and fail if an exported function has a parameter named `employeeId`, `managerId`, `taskId` or `requestId`. Prove the new check works with a temporary file `lib/data/zz-bad.ts` holding `{ kind: "onboarding_task", taskId: "x", owner: "hr", employeeId: "y", managerId: null }`: see it fail naming the file, then delete the file. Run `npm test` and confirm the guard tests fail.
- [ ] T006 [Rule] Create `lib/data/onboarding-facts.ts` (imports `server-only`) with `getOnboardingTaskFacts(id)`: one query, `onboarding_tasks` joined to `employees` on the new hire, `where onboarding_tasks.id = … and onboarding_tasks.employee_id is not null`, returning `{ taskId, owner, employeeId, managerId }` or null; no grant; a comment saying this is the sixth grant-free read and only the guard may call it (research.md 2). In `lib/auth/guard.ts` add and export `onboardingTaskTarget(taskId)` (the four steps in `contracts/permissions.md`; check the UUID shape before any query), `grantedTaskId(grant, ...allowedActions)`, `filterNewHires(user, rows)`, `filterCompletable(user, rows)` and `filterOffWeek(user, rows)`. Each filter builds its target inside this file and calls `can()`. Do not change `authorize`, `requireUser`, `assertGrant`, `employeeTarget`, `grantedEmployeeId`, `leaveRequestTarget`, `grantedLeaveRequestId` or `filterDecidable`. Done when T005 passes and `npm test` is green.

### Pure rules

- [ ] T007 [P] [Rule] Write failing tests in `lib/domain/onboarding.test.ts` for `isOverdue`, `progress` and `sortOpenTasks`: every case for these three under "`onboarding.ts`" → "Required tests" in `contracts/changes.md` §1, with `today = '2026-12-04'` and a hand-made checklist of 8 tasks. Run `npm test` and confirm they fail.
- [ ] T008 [Rule] Create `lib/domain/onboarding.ts` with the `ChecklistRow` and `Progress` types and `isOverdue`, `progress` and `sortOpenTasks`, to make T007 pass. Pure. Compare dates as text. `percent` is null for no tasks, 100 only when every task is done, otherwise `Math.min(99, Math.round(done / total * 100))`. Never change the list passed in. Never read the clock.

**Checkpoint**: `npm test` is green. Nothing on screen has changed yet.

---

## Phase 3: User Story 1 - See how every new hire is doing (Priority: P1) 🎯 MVP

**Goal**: HR sees every new hire's progress; a manager sees their own joiners; either opens a
checklist.

**Independent Test**: Sign in as Priya and open Onboarding: five rows with progress, overdue and
next task. As Arjun: only his joiners. As Sara: no Onboarding (quickstart.md section 4).

- [ ] T009 [US1] Create `lib/data/onboarding.ts` (imports `server-only`) with `listNewHires(grant, today)` and `getChecklist(grant, today)`, as `contracts/changes.md` §3 and `data-model.md` ("What each screen reads") say. `listNewHires`: `assertGrant(grant, 'onboarding.list')`; one query for people with `status = 'onboarding'` (`id`, `full_name`, `manager_id`, manager's `full_name` by left join, `join_date`); pass them through `filterNewHires(grant.user, rows)`; one query for the checklist rows of the kept people (`employee_id = any(…)`); work out `progress(tasks, today)` per person; order by `joinDate`, then `fullName`. `getChecklist`: the person from `grantedEmployeeId(grant, 'onboarding.view')`, no id parameter; the person's `id`, `full_name`, `join_date`, `status`, `manager_id`; their checklist rows in `sort_order` with the doer's `full_name` (left join), each also carrying `taskId`, `owner`, `employeeId`, `managerId` and `overdue` (`isOverdue`); and `progress`. Every query says `employee_id is not null` or filters by an employee id, so no template row is read. Return no phone, emergency contact or email.
- [ ] T010 [P] [US1] Create `components/onboarding/progress-meter.tsx` (server component; a thin bar whose filled part is `percent`% wide, in the Astryx accent colour, with a rounded end, `aria-hidden="true"`; look up `npx astryx component Progress` and `Meter` first and use one if it fits; it renders nothing when `percent` is null), `components/onboarding/new-hires-table.tsx` (server component; props: `rows`, `showManager`, `emptyText`; the columns, labels, links and caption of "Onboarding" in `contracts/routes.md`; "Progress" shows the meter, then `percentText` and `doneOfText`, or "No tasks" when `percent` is null) and `components/onboarding/checklist.tsx` (server component; props: `tasks`, `progress`, `caption`, `emptyText`, and `renderAction?: (task) => ReactNode` for the last column; the progress line and the table of "The checklist" in `contracts/routes.md`: "Task", "Owner", "Due", "Status" and, only when `renderAction` is given, the last column with the screen reader label "Actions"; "Status" is the done-by text, the "Overdue" badge, or "To do"). Text from `components/onboarding/text.ts`. The components decide nothing about access.
- [ ] T011 [US1] Replace `app/(app)/onboarding/page.tsx` with Onboarding, as `contracts/routes.md` ("Onboarding") says. Keep the first line `authorize('section.view', { kind: 'section', section: 'onboarding' })` so 001's guard-coverage test still passes; `<NoAccess />` if it refuses. Then `const user = gate.user` and `today`. When `user.status === 'onboarding'`: `employeeTarget(user.id)`, `authorize('onboarding.view', target)`, `getChecklist(grant, today)`, and render heading 2 "My checklist" with `<Checklist>` (no `renderAction` yet; T018 adds it). Then `authorize('onboarding.list', { kind: 'none' })`; when allowed, `listNewHires(grant, today)`, drop the signed-in person's own row when "My checklist" is on the page, and render the table with `showManager` true for an HR Admin and the empty text for the role (heading 2 "New hires" only when "My checklist" is also shown). Add `app/(app)/onboarding/loading.tsx` (skeleton) and `error.tsx` (client component: "We can't load onboarding." and "Try again"). Create `app/(app)/onboarding/[id]/page.tsx`, `loading.tsx` and `error.tsx` ("We can't load this checklist." and "Try again") as "One person's checklist" says: `employeeTarget(id)` (null → `notFound()`); `authorize('onboarding.view', target)` (`<NoAccess />`); `getChecklist`; the back link ("Back to Onboarding" when `authorize('section.view', onboarding)` allows, otherwise "Back to Home"); heading 1 ("My checklist" when `target.employeeId` is the signed-in person's id); the notice (only the two known values); the join line; the status line for an Exited or an Active person; `<Checklist>` with the right empty text. Never pass `id` to a data function.
- [ ] T012 [US1] Add the "View onboarding checklist" link to `app/(app)/people/[id]/page.tsx`, in the profile's button slot: call `authorize('onboarding.view', target)` with the page's existing target; show the link only when it allows **and** the profile's status is `onboarding`; it goes to `/onboarding/<id>`. Change nothing else on the profile.
- [ ] T013 [US1] Check the story in a browser (`npm run dev`, with `chrome-devtools-axi` if available). Tick the lines of quickstart.md section 4 that carry US1-1 to US1-7, US1-9 and US1-11: Kabir's "Onboarding" and "Done by" lines (without the buttons, which come in T018), Arjun's Onboarding, checklist, profile-link and typed-address lines, Priya's Onboarding line. As Sara, type `/onboarding` and `/onboarding/<Kabir's id>`. For US1-10, do the "Meera" line of quickstart.md section 4. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Onboarding shows real progress for HR and managers, and a new hire sees their
own checklist. Nothing can be marked done yet.

---

## Phase 4: User Story 2 - Mark a task done (Priority: P1)

**Goal**: A task owner marks a task done. Who and when are recorded. The last task makes the
person Active in the same step.

**Independent Test**: Kabir, Arjun and Priya each mark their task for Kabir. Kabir is then Active,
has no Onboarding in his menu, and the log has three rows.

- [ ] T014 [Rule] [US2] Extend `lib/domain/onboarding.test.ts` with failing tests for `decideCompleteTask(task, hire, hireTasks, ctx)`: every `decideCompleteTask` case under "`onboarding.ts`" → "Required tests" in `contracts/changes.md` §1, including "the one before the last", "the last open task" and the pair "two completions in a row". Check the log entry field by field: action `onboarding.complete_task`, entity type `onboarding_task`, the task id, `done_by` and `done_at` before and after, and `employee_status` only when `becomesActive`. Run `npm test` and confirm they fail.
- [ ] T015 [Rule] [US2] Add `decideCompleteTask`, `TaskRefusal` and `OnboardingMessageKey` to `lib/domain/onboarding.ts` to make T014 pass, following its six steps in `contracts/changes.md` §1 in order. Pure: `doerId` and `now` come from `ctx`. It does not check who the doer is.
- [ ] T016 [Rule] [US2] Write failing tests in `lib/data/onboarding-changes.test.ts` for `completeTask(grant, now)`, with `@/lib/data/db` mocked by `tests/helpers/fake-tx.ts`: every case under "`lib/data/onboarding-changes.ts`" → "Required tests" in `contracts/changes.md` §2. Test grants are cast objects holding `user`, `action` and `target` (kind `onboarding_task`, with `taskId`). Run `npm test` and confirm they fail.
- [ ] T017 [Rule] [US2] Create `lib/data/onboarding-changes.ts` (imports `server-only`) with `completeTask` to make T016 pass, following the seven steps in `contracts/changes.md` §2: the task id only from `grantedTaskId(grant, 'onboarding.complete_task')`; inside one `saveChange`, first `select pg_advisory_xact_lock(7002)`; load the task (`employee_id is not null`), the new hire and the new hire's tasks through `tx`; call `decideCompleteTask` with `doerId = grant.user.id`; on refusal return `refused`; otherwise `update onboarding_tasks … where id = … and done_by is null`, and when `becomesActive` `update employees set status = 'active', updated_at = now() where id = … and status = 'onboarding'`; return `saved` with the log. No id parameters. No `insert into onboarding_tasks`. Confirm `tests/write-coverage.test.ts` and `tests/target-source.test.ts` are still green.
- [ ] T018 [US2] Create `components/onboarding/complete-button.tsx` (`"use client"`, `useActionState`; props: the action and the task title; one form with the button "Mark as done" and its screen reader label "Mark <title> as done"; a refusal message in a `role="alert"` under it, from `messageText`). Create `app/(app)/onboarding/actions.ts` (`"use server"`) with `completeTaskAction(taskId, prevState, formData)`: `onboardingTaskTarget(taskId)` (null → `task_not_found`), `authorize('onboarding.complete_task', target)` (refused → `no_access`), `completeTask(gate.grant, new Date().toISOString())`; on a refusal return its key and `details`; on success `revalidatePath('/', 'layout')` and redirect to `/onboarding/<target.employeeId>?notice=done`, or `?notice=all_done` when `becameActive`. In `app/(app)/onboarding/page.tsx` and `app/(app)/onboarding/[id]/page.tsx`: when the person's status is `onboarding`, call `filterCompletable(gate.user, checklist.tasks)` and pass `renderAction` to `<Checklist>` so that an open task the filter kept gets `<CompleteButton>` with `completeTaskAction.bind(null, task.taskId)`; every other task gets an empty cell. For an Active or Exited person pass no `renderAction`.
- [ ] T019 [US2] Check the story in a browser. Reload the sample data first. Tick the lines of quickstart.md section 4 that carry US2-1 to US2-7 and US2-11 to US2-13: Kabir's "Mark as done" line, Arjun's checklist and mark lines, Priya's checklist line, her last-task line ("All tasks are done. Kabir is now Active."), the Onboarding and People check after it, the "No manager" employee, the exited employee, "Kabir again", and the two-tab "This task is already done." line. In the dev database confirm one `activity_log` row with action `onboarding.complete_task` per task marked, that only the last one holds `employee_status`, and none for the refused click (US2-12, US2-13). Run the two queries in quickstart.md section 3: both 0. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: OB-1 to OB-3 work end to end. Becoming Active is logged in the same row as the
last task.

---

## Phase 5: User Story 3 - A home page for each role (Priority: P1)

**Goal**: Home shows three parts to an employee, five to a manager and seven to HR. A manager
approves from Home.

**Independent Test**: Sign in as Kabir, Sara, Arjun and Priya. Check each part against the other
screens. As Arjun, approve from Home.

- [ ] T020 [P] [Rule] [US3] Write failing tests in `lib/domain/home.test.ts` for `weekOf`, `offThisWeek` and `headcount`: every case under "`home.ts`" → "Required tests" in `contracts/changes.md` §1. Use real dates (30 November 2026 is a Monday). Run `npm test` and confirm they fail.
- [ ] T021 [Rule] [US3] Create `lib/domain/home.ts` to make T020 pass. Pure. `weekOf` works out the weekday with `Date.UTC` from the `YYYY-MM-DD` text and steps with 002's `addDays`. `offThisWeek` compares dates as text and returns a new sorted list. `headcount` leaves out `exited`, lists every department, and orders by count high to low, then name. Never read the clock or a time zone.
- [ ] T022 [US3] Add `listMyTasks(grant, today)` to `lib/data/onboarding.ts`, and create `lib/data/home.ts` (imports `server-only`) with `listOffThisWeek(grant, today)` and `getHeadcount(grant)`, as `contracts/changes.md` §3 says. `listMyTasks`: `assertGrant(grant, 'onboarding.list_my_tasks')`; one query for checklist rows with `done_by is null` whose new hire has `status = 'onboarding'`, with the new hire's `id`, `full_name` and `manager_id`; `filterCompletable(grant.user, rows)`; `sortOpenTasks`; add `overdue` and `own`. `listOffThisWeek`: `assertGrant(grant, 'leave.list_off_week')`; `weekOf(today)`; one query for `approved` requests of people whose status is not `exited` with `start_date <= week.end and end_date >= week.start`; `filterOffWeek(grant.user, rows)`; `offThisWeek(rows, week)`; return the week too. `getHeadcount`: `assertGrant(grant, 'home.view_company')`; the departments and one grouped query on `employees`; turn each count into a number; `headcount(...)`. No function has an id parameter. None returns a leave type, a reason, phone, emergency contact or email.
- [ ] T023 [P] [US3] Create `components/home/text.ts` (no `"use client"`) with every heading, line, column name, caption, link text and empty text of "Home" in `contracts/routes.md`, including `seeAllApprovals(n)` ("See all <n> in Approvals"), `peopleCount(n)` ("1 person", "<n> people"), `onboardingCount(n)` ("1 person is onboarding", "<n> people are onboarding"), `weekLine(start, end)`, the two "Off this week" empty texts and the `approved` notice; reuse `waitingCount` from `components/leave/text.ts`. Add `components/home/text.test.ts`: `peopleCount(1)` is "1 person" and `peopleCount(147)` is "147 people"; `seeAllApprovals(12)` is "See all 12 in Approvals"; `onboardingCount(1)` and `(5)`; `weekLine('2026-11-30', '2026-12-06')` is "30 November 2026 to 6 December 2026". Create `components/home/part-boundary.tsx` (`"use client"`; a React error boundary class that shows "Something went wrong" and a button "Try again", which calls `router.refresh()` and clears the error) and `components/home/part.tsx` (server component; props: `heading`, `children`; a `<section>` with the heading 2, and the children inside `<PartBoundary>` and `<Suspense>` with a skeleton fallback).
- [ ] T024 [P] [US3] Create the three parts every role sees, as "Home" parts 2 to 4 in `contracts/routes.md` say, each an async server component that takes its grant as a prop and calls one read: `components/home/my-tasks-part.tsx` (`listMyTasks`; the "Task", "For" and "Due" columns; "You" for an own task; the "Overdue" badge; each title links to `/onboarding/<employee id>`; "You have no tasks."), `components/home/balances-part.tsx` (003's `getLeaveOverview(grant, thisYear)` and `<BalanceCards>`; the line "For <this year>") and `components/home/requests-part.tsx` (the same read; the first 5 requests in `<RequestTable>` with `showCancel` false, the caption "My leave requests" and the "You have no leave requests yet." text; the link "See all my leave" → `/my-leave`). If `request-table.tsx` can't hide the "Reason" column, show it; do not change 003's component for that.
- [ ] T025 [US3] Create `app/(app)/actions.ts` (`"use server"`) with `approveFromHomeAction(requestId, prevState, formData)`: `leaveRequestTarget(requestId)` (null → 003's `not_found`), `authorize('leave.approve', target)` (refused → `no_access`), 003's `approveLeave(gate.grant, new Date().toISOString())`; on a refusal return its keys and `details`; on success `revalidatePath('/', 'layout')` and redirect to `/?notice=approved`. Create `components/home/approvals-part.tsx` (async server component; grant `leave.list_pending`; 003's `listPendingForApprover(grant)`; the count line; the first 5 rows with the columns of part 1; 003's `<ApproveButton>` with `approveFromHomeAction.bind(null, row.requestId)` and the "Reject" link to `/approvals/<id>/reject`; "See all <n> in Approvals" above 5, otherwise "Open Approvals"; "No requests are waiting for you.") and `components/home/off-week-part.tsx` (async server component; grant `leave.list_off_week`; `listOffThisWeek`; the week line; "Employee" and "Dates" columns with `formatRequestDates`; a prop `emptyText` for the two empty texts). If T001 reported that `approve-button.tsx` has its action fixed inside, add an `action` prop to it that `app/(app)/approvals/page.tsx` fills with the action it already uses; change nothing else in 003's files and say so in the report.
- [ ] T026 [US3] Create the two HR parts, as "Home" parts 6 and 7 in `contracts/routes.md` and research.md 8 say. `components/home/headcount-part.tsx` (async server component; grant `home.view_company`; `getHeadcount`): the headline number with `peopleCount(total)` in large text; the line under it; a table with the caption "Headcount by department" and the columns "Department" and "People", one row per department in the order the rule returns; in "People", a bar and then the number as text. The bar is a `<span aria-hidden="true">` whose width is `count / largest * 100`% of a fixed track, one colour for every bar (the Astryx accent colour token), thin, with a rounded end; no bar when the count is 0 or `largest` is 0. No axis, legend, tooltip or second colour. The number is text in a text colour token, never the bar colour. "There are no departments yet." when there are no rows. `components/home/onboarding-part.tsx` (async server component; grant `onboarding.list`; `listNewHires`; the count line; `<NewHiresTable>` with `showManager` true; the link "Open Onboarding"; "Nobody is onboarding right now.").
- [ ] T027 [US3] Replace `app/(app)/page.tsx` with Home, as `contracts/routes.md` ("Home") says. Keep the first line `authorize('section.view', { kind: 'section', section: 'home' })`; `<NoAccess />` if it refuses. Then, in this order, make the guard calls of the parts table: `authorize('leave.list_pending', { kind: 'none' })`; `authorize('onboarding.list_my_tasks', { kind: 'none' })`; `employeeTarget(user.id)` and `authorize('leave.view', target)`; `authorize('leave.list_off_week', { kind: 'none' })`; `authorize('home.view_company', { kind: 'none' })` and, only when that allows, `authorize('onboarding.list', { kind: 'none' })`. Render heading 1 "Home", the notice (only `approved`), and each part whose call allowed, in the contract's order, each inside `<Part heading=…>` with its grant passed as a prop. "Off this week" gets the Manager or the HR Admin empty text by `user.role`. `user.id` comes from the gate, never from the address. A part the guard refuses is not rendered at all.
- [ ] T028 [US3] Check the story in a browser. Reload the sample data first. Tick the lines of quickstart.md section 4 that carry US3-1 to US3-17: Kabir's first four lines, Sara's two lines and her leave request, Arjun's first five lines (time the approval: SC-002), Priya's first five lines. Compare every number on Home with My leave, Approvals and Onboarding (SC-011). Check the dataviz rules on the headcount: one colour, largest first, every number readable with the bars hidden. Confirm one `activity_log` row with action `leave.approve` for the approval from Home. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Each role's walkthrough starts on a real home page.

---

## Phase 6: User Story 4 - HR reads the activity log (Priority: P2)

**Goal**: HR sees every change in plain words, newest first, and filters by who, kind and date.

**Independent Test**: Make three changes as three people. As Priya, find them in the log, filter
by Arjun, then by today. As Arjun, the log is refused.

- [ ] T029 [P] [Rule] [US4] Write failing tests in `lib/domain/activity.test.ts` for `LOG_KINDS` and `parseLogFilters`: every case under "`activity.ts`" → "Required tests" in `contracts/changes.md` §1. Create `tests/log-kinds.test.ts` as "Coverage test" there says: read every non-test `.ts` file under `lib/domain/`, find every `action: '<a>.<b>'` or `action: "<a>.<b>"`, and fail, naming the file and the action, if one is not in `LOG_KINDS`; and fail if `logKindLabel` returns "Other change" for any item of `LOG_KINDS`. Run `npm test` and confirm they fail.
- [ ] T030 [Rule] [US4] Create `lib/domain/activity.ts` with `LOG_KINDS` (the 15 actions, in the order of `contracts/changes.md` §1), the `LogFilters` type and `parseLogFilters`, to make the tests in `lib/domain/activity.test.ts` pass. Pure. It uses 002's `isCalendarDate` and its own UUID pattern. It never throws. (`tests/log-kinds.test.ts` goes green in T031.)
- [ ] T031 [P] [US4] Create `components/activity/text.ts` (no `"use client"`) with, word for word from `contracts/routes.md`: `logKindLabel(action)` (the 15 labels and the fallback "Other change"); `fieldLabel(key)` (the "Field labels" table, the fallback for an unknown key, and `HIDDEN_KEYS`); the fixed value texts ("No manager", "Unknown person", "Unknown department", "Unknown leave type", "No limit", "Empty", "Yes", "No", "Paid", "Unpaid", "Active", "Off"); the "About" fallbacks; `formatDateTime(iso, timeZone)` ("4 December 2026, 14:05", `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone })`); `previousText(previous)`; and every heading, label, option, button, link, caption, empty text and state text of "Activity log". Add `components/activity/text.test.ts`: every item of `LOG_KINDS` has a label that is not the fallback; `logKindLabel('x.y')` is "Other change"; `fieldLabel('job_title')` is "Job title" and `fieldLabel('some_new_key')` is "Some new key"; `formatDateTime('2026-12-04T20:00:00.000Z', 'Asia/Kolkata')` is "5 December 2026, 01:30"; `previousText({ '18': 140, none: 7 })` is "140 people had 18 days; 7 people had no days set" and with a count of 1 it says "1 person had". Done when these and `tests/log-kinds.test.ts` are green.
- [ ] T032 [US4] Write `components/activity/describe.test.ts` first, with every case under "Required tests" in `contracts/changes.md` §4, run `npm test` and see it fail. Then create `components/activity/describe.ts` with the `LogRow`, `LogNames` and `Described` types and `describeEntry(row, names, timeZone)` to make it pass: `when`, `who`, `what`, `about` (the "About" table, by `entityType`; a `leave_allocation` id is split at the `:`; a holiday is named from `after.name`, else `before.name`) and `changes` (keys of `after`, or of `before` when `after` is null, without the hidden keys; values by the "Values" table; `status` reads as an employee status on an `employee` entry and as a request status on a `leave_request` entry). No `"use client"`. No import from `lib/data` or `lib/auth`. Use `formatDate` and `formatRequestDates` from `components/leave/text.ts`. No id may appear in the result.
- [ ] T033 [US4] Create `lib/data/activity.ts` (imports `server-only`) with `listActivity(grant, filters, timeZone)` and `listLogActors(grant)`, as `contracts/changes.md` §3 and `data-model.md` ("Filters on the log") say. Both start with `assertGrant(grant, 'activity_log.view')`. `listActivity`: build the conditions as query fragments with parameters (never put a filter value into the SQL text); `order by created_at desc, id desc limit 51 offset (page − 1) × 50`; `hasOlder` when 51 came back; then collect the ids the 50 rows mention (step 3 there) and load `names` with at most five more reads (step 4). `listLogActors`: `select distinct` the actors joined to `employees`, by name. Neither writes anything. Re-export the `LogRow` and `LogNames` types from `components/activity/describe.ts` rather than writing them twice.
- [ ] T034 [P] [US4] Create `components/activity/log-filters.tsx` (server component; a `<form method="get" action="/activity-log">` with the legend, the four fields with the address keys `actor`, `kind`, `from` and `to`, each showing the filter now in use; the options "Anyone" and "Any change" first; "Apply filters"; "Clear filters" only when a filter is on) and `components/activity/log-table.tsx` (server component; props: the described entries, `page`, `hasOlder`, and the filters for the paging links; the table with the caption "Activity" and the five columns; "Changes" as a list with the three line forms, the arrow with the screen reader text "changed to"; "Newer", "Page <n>" and "Older" links that keep `actor`, `kind`, `from` and `to` in the address; the two empty texts, chosen by whether a filter is on). No button or link changes or removes an entry.
- [ ] T035 [US4] Replace `app/(app)/activity-log/page.tsx` with Activity log, as `contracts/routes.md` says. Keep the first line `authorize('section.view', { kind: 'section', section: 'activity_log' })`; then `authorize('activity_log.view', { kind: 'none' })`; `<NoAccess />` if either refuses. `parseLogFilters(await searchParams)`; `listActivity(grant, filters, timeZone)` and `listLogActors(grant)` side by side; map the rows through `describeEntry`; render heading 1, the line under it, the filter form and the table. Add `app/(app)/activity-log/loading.tsx` (skeleton) and `error.tsx` (client component: "We can't load the activity log." and "Try again").
- [ ] T036 [US4] Check the story in a browser. Reload the sample data and confirm the empty text (US4-12). Then make the changes of quickstart.md section 4 (Kabir, Sara, Arjun, Priya) and tick every line under "Priya: the activity log" (US4-1 to US4-9, US4-11, US4-13, SC-006, SC-007), the nonsense-address line, and "Paging and the empty log" (US4-10: set the page size to 3 on the laptop for one run, check "Newer", "Older" and that the filters stay, then put it back to 50). Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: All four stories work. DA-2 is finished.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording, UI and permission reviews, the log check, and the release.

- [ ] T037 Add the new addresses to `scripts/measure.ts` (research.md 12): `/onboarding` for Priya, Arjun and Kabir; `/onboarding/<Kabir's id>` for Priya, Arjun and Kabir; `/activity-log` for Priya; and make sure `/` is measured for each of the six users. Change nothing else in the script. Then run quickstart.md section 5 and report the slowest address.
- [ ] T038 [P] Plain-language pass with the `plain-language` skill on every text in `components/onboarding/text.ts`, `components/home/text.ts` and `components/activity/text.ts`. The text must still match `contracts/routes.md`; if a better wording is found, change the contract and the file together and say so in the report. No audience product names or sales terms.
- [ ] T039 [P] UI review with the `better-interface` skill on Home (as each of the three roles), Onboarding, a checklist and Activity log: loading, empty and error states, with one Home part failing while the others show; keyboard use and focus order; the refusal under "Mark as done" and "Approve" announced; "Overdue" readable without colour; the filter form labelled; WCAG 2.2 AA. With the `dataviz` skill, check "Headcount by department" and the progress meters against research.md 8: ranked bars, one colour, at least 3:1 contrast against the surface in light and dark, every value as text, bars hidden from screen readers. Fix what the reviews find, with Astryx components only.
- [ ] T040 [Rule] Permission review with the `security-review` skill, on Opus or Fable: every new page, part and action calls the guard before any data function; each action re-checks with the guard; `user.id` on Home and Onboarding comes from `requireUser()`; no page or action passes an employee id, task id or request id to a data function; only `lib/auth/guard.ts` imports `lib/data/onboarding-facts.ts`; the three lists filter with the guard's filters; a Manager gets no HR part of Home by any address; `listActivity` puts every filter value in as a parameter; no read returns phone, emergency contact or email outside the log's own values; no client component imports `lib/data/` or `lib/auth/`. Fix real problems test-first. Report one line per finding.
- [ ] T041 [Rule] Run the `code-review` skill, then the `simplify` skill, over all code in this feature, on Opus or Fable (never a weaker model than the one that wrote the code). Fix real problems; changes to `[Rule]` code stay test-first. Report one line per finding.
- [ ] T042 [Rule] Confirm Principles IV and V hold: `tests/write-coverage.test.ts`, `tests/target-source.test.ts` and `tests/log-kinds.test.ts` are green; search `app/` and `lib/` for `.begin(`, `insert into`, `update ` and `delete from` and confirm every hit is in `lib/data/write.ts` or uses the `tx` handle inside a `saveChange` call; confirm there is no `insert into onboarding_tasks` outside `lib/data/people-changes.ts`, and no `update` or `delete` of `activity_log` anywhere; confirm `completeTask` takes the lock 7002 as its first query; run `npm run db:check` (nine tables, no balance column); then make one change of each of the 15 kinds that a walkthrough reaches and report the log count against the number of changes saved (SC-006).
- [ ] T043 Run `npm test`, `npm run lint`, `npm run build` and `npm run db:check`, then every line of quickstart.md sections 3, 4 and 5 on the local app, as Kabir, Sara, Arjun and Priya, with the `run` skill. Reload the sample data at the end. Report each box as pass or fail.
- [ ] T044 (owner) Release: merge `feature/004-onboarding` into `develop`, cut `release/0.4.0`, merge into `main` so Render deploys it, tag `v0.4.0`, and reload the live sample data if wanted. No migration is needed. The agent stops here until the owner says the deploy is done.
- [ ] T045 After the deploy, do quickstart.md section 6 on the live URL: the version, the three role walkthroughs (SC-001), the timed approval from Home (SC-002), the log count and the timed search (SC-006, SC-007), the refusals as Sara and Arjun (SC-010), the two data queries (SC-005), and `npm run measure -- --url <live URL>` on a warm app (SC-012). Report each box as pass or fail.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first. T002 can run beside the Foundational tasks.
- **Foundational (Phase 2)**: needs T001. Blocks every story.
- **US1 (Phase 3)**: needs Foundational and T002.
- **US2 (Phase 4)**: needs US1 (the pages and `<Checklist>`).
- **US3 (Phase 5)**: needs Foundational and T002. Needs T009 and T010 from US1 for "Onboarding in
  progress". Its browser check is clearer after US2, but US3 does not need US2's code.
- **US4 (Phase 6)**: needs Foundational. Needs T015 for the last log action name
  (`tests/log-kinds.test.ts` reads `lib/domain/onboarding.ts`). Independent of US3.
- **Polish (Phase 7)**: needs every story.

### Within Each Phase

- Foundational: T003 → T004 → T005 → T006. Beside them: T007 → T008.
- US1: T009 and T010 in parallel → T011 → T012 → T013.
- US2: T014 → T015 → T016 → T017 → T018 → T019.
- US3: T020 → T021 → T022; T023 beside them; then T024 (needs T022, T023) → T025 → T026 → T027 →
  T028.
- US4: T029 → T030; T031 beside T030; then T032 → T033; T034 beside T033; then T035 → T036.
- Polish: T037, T038 and T039 in parallel → T040 → T041 → T042 → T043 → T044 (owner) → T045.

### Test-first pairs (the test task, then the code task)

T003 → T004 · T005 → T006 · T007 → T008 · T014 → T015 · T016 → T017 · T020 → T021 · T029 → T030

T032 writes its own test first inside one task; it is not `[Rule]`.

### `[Rule]` tasks (run on Opus)

T003 to T008, T014 to T017, T020, T021, T029, T030, T040, T041, T042

Pages, parts and actions (T011, T012, T018, T024 to T027, T035) are not `[Rule]`: they change no
rule, no guard code and no write. They only call the guard and one tested function. They are
checked by 001's guard-coverage test (every page and action calls `authorize(`),
`tests/target-source.test.ts`, the typed-address lines in the browser tasks, and the permission
review (T040). The reads (T009, T022, T033) are not `[Rule]` either: each checks its grant, takes
no id, and filters through the guard's tested filters.

### Parallel Opportunities

- T002 beside all of Foundational.
- In Foundational, two chains at once: permissions and guard (T003 to T006); progress rules (T007,
  T008).
- After Foundational: US4's rule and text tasks (T029 to T031) can run beside US1.
- After US1: US2 and US3 can run side by side.
- Component tasks marked [P] (T010, T023, T024, T034) run beside their story's rule tasks.

### Parallel Example: Foundational

```text
Task: T003 [Rule] action names, taskId and failing rows in lib/types.ts, lib/domain/permissions.test.ts
Task: T007 [Rule] failing tests in lib/domain/onboarding.test.ts
Task: T002 screen text in components/onboarding/text.ts
```

---

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2.
2. US1: Onboarding shows real progress. Stop and check (T013).
3. US2: tasks can be marked done, and the last one makes the person Active. This finishes OB-1 to
   OB-3. Stop and check (T019).

### Then

4. US3 (Home) and US4 (Activity log). Each ends with its own browser check.
5. Polish, then the owner releases (T044) and the live checks run (T045).

PRD phase 4 is done when T045 passes on the live URL. If time runs short, the phase is not
shipped in part (constitution, Principle IX).

## Requirement Coverage

| Requirement | Tasks | Checked by |
|---|---|---|
| FR-001 Show the checklist, never copy it | T009, T016, T017, T042 | test + search + count query |
| FR-002, FR-003 The checklist page | T002, T009, T010, T011, T013 | browser |
| FR-004 No template screen | – (nothing built); T043 | walkthrough |
| FR-005 Who is in the list | T003 to T006, T009, T011, T013 | test + browser |
| FR-006, FR-007 The row and its order | T009, T010, T011, T013 | browser |
| FR-008 %, overdue, next task | T007, T008 | test |
| FR-009 Own checklist on Onboarding | T011, T013 | browser |
| FR-010 Link on the profile | T012, T013 | browser |
| FR-011 One click | T018, T019 | browser |
| FR-012 Who and when | T014 to T017, T019 | test + browser |
| FR-013 Only an open task of an Onboarding person | T014, T015, T019 | test + browser |
| FR-014 No undo | T015, T017 (no such function), T041 | test + review |
| FR-015 Last task makes Active, together | T014 to T017, T019 | test + browser |
| FR-016 Never Active another way; never stuck | T014 to T017, T019, T043 | test + data queries |
| FR-017 The message; the menu | T002, T018, T019 | browser |
| FR-018 Parts of Home by role | T003, T004, T027, T028 | test + browser |
| FR-019, FR-020 Balances and requests on Home | T024, T027, T028 | browser |
| FR-021 My tasks | T005 to T008, T022, T024, T028 | test + browser |
| FR-022, FR-023 Waiting for your approval | T025, T027, T028 | browser, timed |
| FR-024 The same approval | T025, T028 (one `leave.approve` log row), T041 | browser + review |
| FR-025 Off this week | T003 to T006, T020 to T022, T025, T028 | test + browser |
| FR-026 Headcount numbers | T020, T021, T022, T026, T028 | test + browser |
| FR-027 How the headcount is shown | T026, T028, T039 | browser + `dataviz` review |
| FR-028 Onboarding in progress | T009, T010, T026, T028 | browser |
| FR-029 Nothing stored | T022, T040, T042 | review + `db:check` |
| FR-030 One check, tied to its target | T003 to T006, T011, T018, T027, T035, T040 | test + review |
| FR-031 Permission table | T003, T004 | test |
| FR-032 Hidden and refused | T011, T012, T018, T027, T035, the browser tasks | browser |
| FR-033 Permission, then rules | T015 | test |
| FR-034 Permission tests | T003, T005 | test |
| FR-035 One log row; the last task's row | T014 to T017, T019 | test + database |
| FR-036 Change and log together | T016, T017 | test |
| FR-037 Every change has an entry | T029, T042 | coverage tests + count |
| FR-038, FR-039 The log in plain words | T031, T032, T034, T035, T036 | test + browser |
| FR-040 Three filters | T029, T030, T033, T034, T036 | test + browser |
| FR-041 50 on a page | T033, T034, T036 | browser (page size 3 on the laptop) |
| FR-042 Read-only | T033, T034, T042 | search + browser |
| FR-043 HR only | T035, T036 (`activity_log.view` rows exist since 001) | test + browser |
| FR-044 Rule tests first | T007, T014, T020, T029 | test |
| FR-045 Both sides of each boundary | T007, T014, T020 | test |
| FR-046 No stored-data change | T042 (`db:check`), T044 | script |
| FR-047 Server checks input | T005, T006, T014, T029, T030, T036 | test + browser |
| FR-048 Screen states | T011, T023, T027, T035, T039 | browser + review |
| FR-049 Company time zone | T011, T018, T027, T031, T035 (`today`, `now`, `timeZone` passed in) | test + review |
| FR-050 No salary or ID numbers | T040 | review |
| FR-051 Placeholders gone | T011, T027, T035 | browser |
| SC-001 Role walkthroughs on live | T045 | browser |
| SC-002 Approve from Home in under 30 seconds | T028, T045 | browser, timed |
| SC-003 One checklist, never two | T019 (count query), T042 | database |
| SC-004 Progress on one screen | T013 | browser |
| SC-005 Active exactly when all done | T019, T043, T045 | data queries |
| SC-006 Log count equals changes | T036, T042, T045 | database |
| SC-007 Find a change in under 30 seconds | T036, T045 | browser, timed |
| SC-008 Permission answers tested | T003, T004, T005 | test |
| SC-009 Rules tested both sides | T007, T014, T020, T029 | test |
| SC-010 Refusals by button and address | T013, T019, T028, T036, T045 | browser |
| SC-011 Home matches the other screens | T028 | browser |
| SC-012 Under 2 seconds at 500 | T037, T045 | script |
| SC-013 No crash on refusal | T019, T036, T043 | browser |

Constitution checks with no FR of their own: tests first (the pairs above), one guard (001's
guard-coverage test, T040), no write outside `saveChange` (002's coverage test, T042), plain
language, UI and dataviz review (T038, T039), and the pre-release reviews (T040, T041).

## Notes

- **Owner step**: T044 (merge, release, deploy). The agent stops and asks.
- **No migration, no new package, no new variable.** If a task seems to need one, stop and report.
- **One database.** It also serves the live site. Every browser check changes what the live site
  shows until `npm run db:seed` is run again. Do not write bulk test data to it.
- **Earlier-phase code changed by this phase**, and only this: `lib/types.ts` (six action names,
  one field), `lib/domain/permissions.ts` and its test (one added case, six rules; `taskId` in
  test targets), `lib/auth/guard.ts` and its test (five functions), `tests/target-source.test.ts`
  (two more checks), `app/(app)/page.tsx`, `app/(app)/onboarding/page.tsx` and
  `app/(app)/activity-log/page.tsx` (the real screens), `app/(app)/people/[id]/page.tsx` (one
  link), `scripts/measure.ts` (new addresses), and, only if T001 says it is needed,
  `components/leave/approve-button.tsx` and `app/(app)/approvals/page.tsx` (an `action` prop).
- **Not built here**: a template screen, reopening a task, changing a task's owner or due date,
  marking tasks on Home, a list of finished checklists, notifications, a team calendar, charts
  over time, exporting or searching the log, a filter by "the person it is about", the HR
  assistant. Put ideas in `specs/004-onboarding/delivery/parking-lot.md`.
