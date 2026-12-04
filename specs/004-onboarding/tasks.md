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
- **(sync)** in a task: text added by the sync check against phases 1 to 3 as built
  (`delivery/sync-check-planner.md`)

## Rules for every task

- Read the named contract or section before writing code. Do not invent behaviour.
- Screen text comes from `contracts/routes.md`, word for word, through
  `components/onboarding/text.ts`, `components/home/text.ts` or `components/activity/text.ts`.
  Dates, date ranges and day counts use the formatters already in `components/leave/text.ts`.
- (sync) A text that phase 2 or 3 already holds is imported, never typed again: from
  `components/people/text.ts` `STATUS_LABELS`, `ROLE_LABELS`, `COMMON_TEXT` (`noManager`,
  `tryAgain`, `pageNotFound`), `peopleCount`, `firstName` and `formatDate`; from
  `components/leave/text.ts` `APPROVALS_TEXT`, `APPROVALS_NOTICES`, `LABELS`,
  `REQUEST_STATUS_LABELS`, `BALANCE_TEXT`, `MY_LEAVE_TEXT`, `waitingCount`, `formatRequestDates`
  and `formatDays` (`contracts/routes.md`, "Text that phases 2 and 3 already hold").
- Before using an Astryx component, look it up: `npx astryx component <Name>`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- Every page and action calls the guard first. Every data function takes a grant first and checks
  it. Every `insert`, `update` or `delete` goes through `saveChange` and its `tx` handle.
- (sync) Inside `saveChange`, await every `tx` query before the next one starts: no `Promise.all`,
  no array of queries, no query left un-awaited. Queries started together on `tx` can hang on the
  database pooler (plan.md, "What phases 1 to 3 already do"). Reads outside a transaction may
  start together.
- (sync) A grant in a test comes from `authorize()`, with the mocks
  `lib/data/leave-changes.test.ts` uses. Never cast or copy a grant: `assertGrant`,
  `grantedTaskId` and `saveChange` refuse it (`contracts/changes.md` §2, "Grants in tests").
- An exported data function about one person or one task has no id parameter. It reads the id
  from the grant with `grantedEmployeeId` or `grantedTaskId`. (sync) A helper that is not exported
  may take an id.
- (sync) A read gives a calendar date as `YYYY-MM-DD` text (`due_date::text`, as
  `lib/data/leave.ts` does) and a moment as ISO text (`done_at` and `created_at` come from the
  driver as a `Date`: return `.toISOString()`). A `count(*)` comes back as text: turn it into a
  number (`contracts/changes.md` §3, "How values are read").
- Never write `{ kind: 'employee', … }`, `{ kind: 'leave_request', … }` or `{ kind:
  'onboarding_task', … }` outside `lib/auth/guard.ts`. Use `employeeTarget()`,
  `leaveRequestTarget()`, `onboardingTaskTarget()` and the three filters. (sync)
  `tests/target-source.test.ts` reads every file under `app/` and `lib/` for these words, in any
  quote style, so do not write them in a type either: take the type from the function, for
  example `NonNullable<Awaited<ReturnType<typeof employeeTarget>>>`.
- Never insert into `onboarding_tasks`. Never read a template row (a row with no `employee_id`).
  002's `addEmployee` is the only code that copies the template.
- Never store a number that Home or Onboarding shows: not in a table, not in a log row, not in a
  cache.
- Never add a `NEXT_PUBLIC_*` variable, a package, a table, a column, an index or a migration.
  (sync) Never add a database function, trigger or view either: 003's lockdown lets no role but
  the owner run a new function, and a new one needs its own contract first (003
  `contracts/database.md`, decision 4). If a task seems to need one, stop and report.
- Never import `lib/data/` or `lib/auth/` from a client component, (sync) or from any file under
  `components/`, server components included, not even a type (`tests/no-public-env.test.ts`).
  So the parts of Home that read data live in `app/(app)/_home/`, not in `components/`.
  Components may import `lib/domain/`, and a form may import its state type from its section's
  `actions.ts`.
- (sync) Each page keeps or sets its tab title as `contracts/routes.md` ("Browser tab titles")
  says. Each `error.tsx` is a `"use client"` file whose props are `error` and `retry`, in the
  shape of `app/(app)/people/[id]/leave/error.tsx`.
- (sync) There is one database, and it serves the live site. `npm run db:seed` takes under 2
  minutes; if it runs longer than 3, stop it. If a page does not finish in 30 seconds, stop and
  report. Never change `lib/data/db.ts`.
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

- [X] T001 Confirm 001, 002 and 003 are built: in `specs/001-foundation/tasks.md` tasks T001 to T053 are ticked, except the owner step T008 (sync); in `specs/002-people/tasks.md` T001 to T063, T066 to T071, T073 and T074 are ticked (sync: T072 was stopped and stays open); in `specs/003-leave/tasks.md` T001 to T062 are ticked; (sync) `lib/data/db.ts` holds `query_timeout: 10` and `max_pipeline: 1`; (sync) `supabase/migrations/` holds 003's `20261204044427_function_lockdown.sql` (without it `npm run db:seed` stops with exit code 2); these files exist: `lib/data/write.ts`, `tests/helpers/fake-tx.ts`, `tests/target-source.test.ts`, `tests/write-coverage.test.ts`, `lib/data/people-changes.ts`, `lib/data/leave.ts`, `lib/data/leave-changes.ts`, `lib/data/leave-facts.ts`, `lib/domain/leave-days.ts`, `components/leave/text.ts`, `components/leave/balance-cards.tsx`, `components/leave/request-table.tsx`, `components/leave/approve-button.tsx`, `components/people/department-list.tsx`, `app/(app)/people/[id]/page.tsx`, `app/(app)/approvals/[id]/reject/page.tsx`; and `npm test`, `npm run lint`, `npm run build` and `npm run db:check` (every line PASS, the three "made later" lines included) all pass on this branch. Run `npm run db:seed`; stop it if it runs longer than 3 minutes. (sync) `components/leave/approve-button.tsx` already takes its server action as the prop `action`, so nothing in 003's files changes. If anything is missing or red, stop and report; do not fix phase 1, 2 or 3 code here.
- [X] T002 (sync: needs T008, which makes the key type; no longer `[P]`) Create `components/onboarding/text.ts` (no `"use client"`, no imports from `lib/data` or `lib/auth`). Export, word for word from `contracts/routes.md`: `ownerLabel(owner)` ("HR", "IT", "Manager", "New hire"); `employeeStatusLabel(status)` (sync: it returns 002's `STATUS_LABELS[status]`); `percentText(n)` ("63%"); `doneOfText(done, total)` ("5 of 8 done"); `overdueText(n)` ("None" for 0, otherwise "<n> overdue"); `nextTaskText(task | null)` ("<title> (<owner>, due <date>)" or "No tasks left"); `progressLine(progress)` ("63%, 5 of 8 done" and ", <n> overdue" when above 0); `doneByText(fullName, isoDate)` ("Done by <full name> on <date>"); `joinLine(joinDate, today)` ("Joins on …" when the join date is after today, otherwise "Joined on …"); every heading, column name, caption, button text, screen reader label, empty text and state text of "Onboarding", "One person's checklist" and the profile link; the two notices (`all_done` takes the first name); and `messageText(key, details?)` for the five keys in "Messages", with the `hire_not_onboarding` fallback when there is no name. (sync) The messages are a `Record<OnboardingMessageKey, …>` with the key type imported from `lib/domain/onboarding.ts`, as `components/leave/text.ts` does with `LeaveMessageKey`: the key list is written once. (sync) Also export `TAB_TITLES` with `checklist(fullName)` ("<full name>'s checklist") and `myChecklist` ("My checklist"), for `contracts/routes.md`, "Browser tab titles". "Try again" and "No manager" come from 002's `COMMON_TEXT`. Reuse `formatDate` and `firstName` from `components/leave/text.ts`. Add `components/onboarding/text.test.ts`: every message key returns non-empty text; `overdueText(0)` is "None" and `overdueText(2)` is "2 overdue"; `doneOfText(5, 8)` is "5 of 8 done"; `progressLine` with 5 of 8 and 1 overdue is "63%, 5 of 8 done, 1 overdue"; with 0 overdue it has no third part; `nextTaskText(null)` is "No tasks left"; `messageText('hire_exited', { fullName: 'Kabir Das' })` is "Kabir has left the company. Their checklist can't change."; the `all_done` notice for "Kabir Das" is "All tasks are done. Kabir is now Active."

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The permission answers, the guard additions for one task and for the lists, and the
progress rules every story reads.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Permissions and guard

- [X] T003 [Rule] In `lib/types.ts`, add the six action names to `ACTIONS` right before `activity_log.view`, in this order: `onboarding.list`, `onboarding.view`, `onboarding.list_my_tasks`, `leave.list_off_week`, `leave.view_off_week`, `home.view_company` (sync: 18 actions as built, 24 after); and add `taskId: string` to the `onboarding_task` kind of `Target`. Change nothing else there. In `lib/domain/permissions.test.ts`: give every existing `onboarding_task` target a `taskId` (any fixed UUID) so the file compiles, changing no expected answer; then add failing rows for everything under "`lib/domain/permissions.test.ts`" in `contracts/permissions.md` → "Required tests": the six new actions for every role and every relation listed, an Exited user of each role, every `onboarding.complete_task` named case (including "HR Admin, the `manager` task of a new hire with no manager → yes"), and the `onboarding.view` and `leave.view_off_week` named cases. Run `npm test` and confirm the new rows fail and every 001, 002 and 003 row still passes.
- [X] T004 [Rule] Change `can()` in `lib/domain/permissions.ts` to make T003 pass. Add case 4 to `canCompleteTask` exactly as "Changed rule" in `contracts/permissions.md` says (owner `manager`, `managerId === null`, user role `hr_admin` → yes), keeping cases 1 to 3 as they are and in the same order. Add the six new rules from the "New actions" table, each checking its target kind first. Keep the order of checks (Exited → no; unknown action → no; then the rule). Do not change any other rule. Done when `npm test` is green.
- [X] T005 [Rule] Extend `lib/auth/guard.test.ts` with failing tests for `onboardingTaskTarget`, `grantedTaskId`, `filterNewHires`, `filterCompletable` and `filterOffWeek`: every case under "`lib/auth/guard.test.ts`" in `contracts/permissions.md`. Mock `getOnboardingTaskFacts` from `@/lib/data/onboarding-facts` the way the file mocks `getLeaveRequestFacts`. (sync) The grants in these tests are real ones from `authorize()`; the list includes: a forged grant (a cast object) and a copy of a real grant give no id from `grantedTaskId`; an id typed in upper case gives the target with the ids as stored. Extend `tests/target-source.test.ts` as "`tests/target-source.test.ts`" there says: also fail on `kind: "onboarding_task"`, in any quote style, outside `lib/auth/guard.ts` and `lib/types.ts`; (E1) no other file is skipped, so the check fails on `lib/domain/permissions.ts` until T006 changes its `canCompleteTask` line; (sync) add `taskId` to `ID_PARAMETERS`, with scanner self-tests first (a plain `taskId` parameter, `{ taskId }`, `{ id: taskId }` and `{ taskId: id }` are caught), as 003 did for `requestId`. (sync) Do **not** add the four new data files to `PER_PERSON_FILES` here: the test fails on a listed file that is missing (002 amendment B2). T017 adds `lib/data/onboarding.ts` and `lib/data/onboarding-changes.ts`; T040 adds `lib/data/home.ts` and `lib/data/activity.ts`. Prove the new check works with a temporary file `lib/data/zz-bad.ts` holding `{ kind: "onboarding_task", taskId: "x", owner: "hr", employeeId: "y", managerId: null }`: see it fail naming the file, then delete the file. Run `npm test` and confirm the guard tests fail.
- [X] T006 [Rule] Create `lib/data/onboarding-facts.ts` (imports `server-only`) with `getOnboardingTaskFacts(id)`: one query, `onboarding_tasks` joined to `employees` on the new hire, `where onboarding_tasks.id = … and onboarding_tasks.employee_id is not null`, returning `{ taskId, owner, employeeId, managerId }` or null; no grant; a comment saying this is the sixth grant-free read and only the guard may call it (research.md 2). (sync) Change the comment at the top of `lib/data/employees.ts` from "These five … the list stays at five" to six, and add this function to its list. (E1) In `lib/types.ts` export `type OnboardingTaskTarget = Extract<Target, { kind: "onboarding_task" }>`. In `lib/domain/permissions.ts` change only the `task` parameter of `canCompleteTask` to `OnboardingTaskTarget`, imported from `@/lib/types`; `can()` behaves the same, and the words `kind: "onboarding_task"` no longer appear in that file. In `lib/auth/guard.ts` add and export `onboardingTaskTarget(taskId)` (the four steps in `contracts/permissions.md`; check the UUID shape with `UUID_PATTERN` from `lib/domain/sign-in.ts` before any query; (sync) the target holds the ids as stored, from the facts, never the text that was typed; `managerId` is the new hire's `manager_id` as stored, whatever their status, as `leaveRequestTarget` does; (E2) that was true only before 003 amendment C3, and T042a changes it for an Exited new hire), `grantedTaskId(grant, ...allowedActions)` (sync: it calls `assertGrant(grant, ...allowedActions)` first, as `grantedLeaveRequestId` does), `filterNewHires(user, rows)`, `filterCompletable(user, rows)` and `filterOffWeek(user, rows)`. Each filter builds its target inside this file and calls `can()`. Do not change `authorize`, `requireUser`, `assertGrant`, `employeeTarget`, `grantedEmployeeId`, `leaveRequestTarget`, `grantedLeaveRequestId` or `filterDecidable`. Done when T005 passes and `npm test` is green.

### Pure rules

- [X] T007 [P] [Rule] Write failing tests in `lib/domain/onboarding.test.ts` for `isOverdue`, `progress` and `sortOpenTasks`: every case for these three under "`onboarding.ts`" → "Required tests" in `contracts/changes.md` §1, with `today = '2026-12-04'` and a hand-made checklist of 8 tasks. Run `npm test` and confirm they fail.
- [X] T008 [Rule] Create `lib/domain/onboarding.ts` with the `ChecklistRow` and `Progress` types and `isOverdue`, `progress` and `sortOpenTasks`, to make T007 pass. (sync) Also export the type `OnboardingMessageKey` (the five keys in `contracts/changes.md` §1) now, so T002 can import it; T015 adds the rule that uses it. Pure. Compare dates as text. `percent` is null for no tasks, 100 only when every task is done, otherwise `Math.min(99, Math.round(done / total * 100))`. Never change the list passed in. Never read the clock.

**Checkpoint**: `npm test` is green. Nothing on screen has changed yet.

---

## Phase 3: User Story 1 - See how every new hire is doing (Priority: P1) 🎯 MVP

**Goal**: HR sees every new hire's progress; a manager sees their own joiners; either opens a
checklist.

**Independent Test**: Sign in as Priya and open Onboarding: five rows with progress, overdue and
next task. As Arjun: only his joiners. As Sara: no Onboarding (quickstart.md section 4).

- [X] T009 [US1] Create `lib/data/onboarding.ts` (imports `server-only`) with `listNewHires(grant, today)` and `getChecklist(grant, today)`, as `contracts/changes.md` §3 and `data-model.md` ("What each screen reads") say. `listNewHires`: `assertGrant(grant, 'onboarding.list')`; one query for people with `status = 'onboarding'` (`id`, `full_name`, `manager_id`, manager's `full_name` by left join, `join_date`); pass them through `filterNewHires(grant.user, rows)`; one query for the checklist rows of the kept people (`employee_id = any(…)`); work out `progress(tasks, today)` per person; order by `joinDate`, then `fullName`. `getChecklist`: the person from `grantedEmployeeId(grant, 'onboarding.view')`, no id parameter; the person's `id`, `full_name`, `join_date`, `status`, `manager_id`; their checklist rows in `sort_order` with the doer's `full_name` (left join), each also carrying `taskId`, `owner`, `employeeId`, `managerId` and `overdue` (`isOverdue`); and `progress`. Every query says `employee_id is not null` or filters by an employee id, so no template row is read. Return no phone, emergency contact or email. (sync) Read `join_date` and `due_date` as `::text` and return `doneAt` as ISO text (`contracts/changes.md` §3, "How values are read"). These reads use the shared `sql` client, outside any transaction, so two of them may start together.
- [X] T010 [P] [US1] Create `components/onboarding/progress-meter.tsx` (server component; a thin bar whose filled part is `percent`% wide, in the Astryx accent colour, with a rounded end, `aria-hidden="true"`; look up `npx astryx component Progress` and `Meter` first and use one if it fits; it renders nothing when `percent` is null), `components/onboarding/new-hires-table.tsx` (server component; props: `rows`, `showManager`, `emptyText`; the columns, labels, links and caption of "Onboarding" in `contracts/routes.md`; "Progress" shows the meter, then `percentText` and `doneOfText`, or "No tasks" when `percent` is null) and `components/onboarding/checklist.tsx` (server component; props: `tasks`, `progress`, `caption`, `emptyText`, `timeZone` (sync: the done-by date is `todayInZone(timeZone, new Date(task.doneAt))`, from `lib/domain/dates.ts`), and `renderAction?: (task) => ReactNode` for the last column; the progress line and the table of "The checklist" in `contracts/routes.md`: "Task", "Owner", "Due", "Status" and, only when `renderAction` is given, the last column with the screen reader label "Actions"; "Status" is the done-by text, the "Overdue" badge, or "To do"). Text from `components/onboarding/text.ts`. The components decide nothing about access.
- [X] T011 [US1] Replace `app/(app)/onboarding/page.tsx` with Onboarding, as `contracts/routes.md` ("Onboarding") says. Keep the first line `authorize('section.view', { kind: 'section', section: 'onboarding' })` so 001's guard-coverage test still passes; `<NoAccess />` if it refuses. Then `const user = gate.user` and `today`. When `user.status === 'onboarding'`: `employeeTarget(user.id)`, `authorize('onboarding.view', target)`, `getChecklist(grant, today)`, and render heading 2 "My checklist" with `<Checklist>` (no `renderAction` yet; T018 adds it). Then `authorize('onboarding.list', { kind: 'none' })`; when allowed, `listNewHires(grant, today)`, drop the signed-in person's own row when "My checklist" is on the page, and render the table with `showManager` true for an HR Admin and the empty text for the role (heading 2 "New hires" only when "My checklist" is also shown). (sync) Keep the page's `metadata` export: the tab title stays "Onboarding". Add `app/(app)/onboarding/loading.tsx` (skeleton) and `error.tsx` (client component: "We can't load onboarding." and "Try again"; sync: props `error` and `retry`, in the shape of `app/(app)/people/[id]/leave/error.tsx`). Create `app/(app)/onboarding/[id]/page.tsx`, `loading.tsx` and `error.tsx` ("We can't load this checklist." and "Try again") as "One person's checklist" says: `employeeTarget(id)` (null → `notFound()`); `authorize('onboarding.view', target)` (`<NoAccess />`); `getChecklist`; the back link ("Back to Onboarding" when `authorize('section.view', onboarding)` allows, otherwise "Back to Home"); heading 1 ("My checklist" when `target.employeeId` is the signed-in person's id); the notice (only the two known values); the join line; the status line for an Exited or an Active person; `<Checklist>` with the right empty text. Never pass `id` to a data function. (sync) The `[id]` page sets its tab title with `generateMetadata`, as `app/(app)/people/[id]/leave/page.tsx` does: the same guard calls as the page, then `getChecklist`; "<full name>'s checklist", or "My checklist" on the person's own; a null target gives `COMMON_TEXT.pageNotFound`; a refusal sets no title. (sync) A Manager who opens the checklist of an Exited former report gets `<NoAccess />`: `employeeTarget()` gives an Exited person no manager (`contracts/permissions.md`, "Exited people"). Write no code for this; it follows from the guard.
- [X] T012 [US1] Add the "View onboarding checklist" link to `app/(app)/people/[id]/page.tsx`, (sync) as one more entry in the page's `buttons` array, after "View leave": call `authorize('onboarding.view', target)` with the page's existing target; show the link only when it allows **and** the profile's status is `onboarding`; it goes to `/onboarding/<id>`. Change nothing else on the profile.
- [X] T013 [US1] Check the story in a browser (`npm run dev`, with `chrome-devtools-axi` if available). Tick the lines of quickstart.md section 4 that carry US1-1 to US1-7, US1-9 and US1-11: Kabir's "Onboarding" and "Done by" lines (without the buttons, which come in T018), Arjun's Onboarding, checklist, profile-link and typed-address lines, Priya's Onboarding line. As Sara, type `/onboarding` and `/onboarding/<Kabir's id>`. For US1-10, do the "Meera" line of quickstart.md section 4. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Onboarding shows real progress for HR and managers, and a new hire sees their
own checklist. Nothing can be marked done yet.

---

## Phase 4: User Story 2 - Mark a task done (Priority: P1)

**Goal**: A task owner marks a task done. Who and when are recorded. The last task makes the
person Active in the same step.

**Independent Test**: Kabir, Arjun and Priya each mark their task for Kabir. Kabir is then Active,
has no Onboarding in his menu, and the log has three rows.

- [X] T014 [Rule] [US2] Extend `lib/domain/onboarding.test.ts` with failing tests for `decideCompleteTask(task, hire, hireTasks, ctx)`: every `decideCompleteTask` case under "`onboarding.ts`" → "Required tests" in `contracts/changes.md` §1, including "the one before the last", "the last open task" and the pair "two completions in a row". Check the log entry field by field: action `onboarding.complete_task`, entity type `onboarding_task`, the task id, `done_by` and `done_at` before and after, and `employee_status` only when `becomesActive`. Run `npm test` and confirm they fail.
- [X] T015 [Rule] [US2] Add `decideCompleteTask`, `TaskRefusal` and `OnboardingMessageKey` to `lib/domain/onboarding.ts` to make T014 pass, following its six steps in `contracts/changes.md` §1 in order. Pure: `doerId` and `now` come from `ctx`. It does not check who the doer is.
- [X] T016 [Rule] [US2] Write failing tests in `lib/data/onboarding-changes.test.ts` for `completeTask(grant, now)`, with `@/lib/data/db` mocked by `tests/helpers/fake-tx.ts`: every case under "`lib/data/onboarding-changes.ts`" → "Required tests" in `contracts/changes.md` §2. (sync) Every grant is a real one: mock `@/lib/auth/session`, `@/lib/data/employees`, `@/lib/data/onboarding-facts` (`getOnboardingTaskFacts`), `next/navigation` and React's `cache` as `lib/data/leave-changes.test.ts` does, make the target with `onboardingTaskTarget()` and call `authorize('onboarding.complete_task', target)`. For the wrong-kind case, which the real `can()` never allows, wrap `can` in a mock for that one test, as that file does. A cast grant would be refused by `assertGrant` and `saveChange` (002 amendment B4). (sync) Also test: a forged grant and a copy of a real grant throw before any query and `begin` is never called; every query ran through the transaction's handle, none through the shared client; and no query starts while another is still waiting (the counter in `lib/data/leave-changes.test.ts` shows how). Run `npm test` and confirm they fail.
- [X] T017 [Rule] [US2] Create `lib/data/onboarding-changes.ts` (imports `server-only`) with `completeTask` to make T016 pass, following the seven steps in `contracts/changes.md` §2: the task id only from `grantedTaskId(grant, 'onboarding.complete_task')`; inside one `saveChange`, first `select pg_advisory_xact_lock(7002)`; load the task (`employee_id is not null`), the new hire and the new hire's tasks through `tx`; call `decideCompleteTask` with `doerId = grant.user.id`; on refusal return `refused`; otherwise `update onboarding_tasks … where id = … and done_by is null`, and when `becomesActive` `update employees set status = 'active', updated_at = now() where id = … and status = 'onboarding'`; return `saved` with the log. No id parameters. No `insert into onboarding_tasks`. (sync) Await each `tx` query before the next one starts: the lock, the task, the new hire, the new hire's tasks, the task update, the status update. No `Promise.all`. (sync) Then add `lib/data/onboarding.ts` and `lib/data/onboarding-changes.ts` to `PER_PERSON_FILES` in `tests/target-source.test.ts` (both exist now). Confirm `tests/write-coverage.test.ts` and `tests/target-source.test.ts` are still green.
- [X] T018 [US2] Create `components/onboarding/complete-button.tsx` (`"use client"`, `useActionState`; props: the action and the task title; one form with the button "Mark as done" and its screen reader label "Mark <title> as done"; a refusal message in a `role="alert"` under it, from `messageText`). Create `app/(app)/onboarding/actions.ts` (`"use server"`) with `completeTaskAction(taskId, prevState, formData)` (sync: export its state type from this file, `{ formError?: OnboardingMessageKey; details?: { fullName?: string } }`, so the button can import it; anyone can post any value as `taskId`, so pass `typeof taskId === 'string' ? taskId : ''` on, as 003's actions do): `onboardingTaskTarget(taskId)` (null → `task_not_found`), `authorize('onboarding.complete_task', target)` (refused → `no_access`), `completeTask(gate.grant, new Date().toISOString())`; on a refusal return its key and `details`; on success `revalidatePath('/', 'layout')` and redirect to `/onboarding/<target.employeeId>?notice=done`, or `?notice=all_done` when `becameActive`. In `app/(app)/onboarding/page.tsx` and `app/(app)/onboarding/[id]/page.tsx`: when the person's status is `onboarding`, call `filterCompletable(gate.user, checklist.tasks)` and pass `renderAction` to `<Checklist>` so that an open task the filter kept gets `<CompleteButton>` with `completeTaskAction.bind(null, task.taskId)`; every other task gets an empty cell. For an Active or Exited person pass no `renderAction`.
- [X] T019 [US2] Check the story in a browser. Reload the sample data first. Tick the lines of quickstart.md section 4 that carry US2-1 to US2-7 and US2-11 to US2-13: Kabir's "Mark as done" line, Arjun's checklist and mark lines, Priya's checklist line, her last-task line ("All tasks are done. Kabir is now Active."), the Onboarding and People check after it, the "No manager" employee, the exited employee, "Kabir again", and the two-tab "This task is already done." line. In the database confirm one `activity_log` row with action `onboarding.complete_task` per task marked, that only the last one holds `employee_status`, and none for the refused click (US2-12, US2-13). Run the two queries in quickstart.md section 3: both 0. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: OB-1 to OB-3 work end to end. Becoming Active is logged in the same row as the
last task.

---

## Phase 5: User Story 3 - A home page for each role (Priority: P1)

**Goal**: Home shows three parts to an employee, five to a manager and seven to HR. A manager
approves from Home.

**Independent Test**: Sign in as Kabir, Sara, Arjun and Priya. Check each part against the other
screens. As Arjun, approve from Home.

- [X] T020 [P] [Rule] [US3] Write failing tests in `lib/domain/home.test.ts` for `weekOf`, `offThisWeek` and `headcount`: every case under "`home.ts`" → "Required tests" in `contracts/changes.md` §1. Use real dates (30 November 2026 is a Monday). Run `npm test` and confirm they fail.
- [X] T021 [Rule] [US3] Create `lib/domain/home.ts` to make T020 pass. Pure. `weekOf` works out the weekday with `Date.UTC` from the `YYYY-MM-DD` text and steps with 002's `addDays`. `offThisWeek` compares dates as text and returns a new sorted list. `headcount` leaves out `exited`, lists every department, and orders by count high to low, then name. Never read the clock or a time zone.
- [X] T022 [US3] Add `listMyTasks(grant, today)` to `lib/data/onboarding.ts`, and create `lib/data/home.ts` (imports `server-only`) with `listOffThisWeek(grant, today)` and `getHeadcount(grant)`, as `contracts/changes.md` §3 says. `listMyTasks`: `assertGrant(grant, 'onboarding.list_my_tasks')`; one query for checklist rows with `done_by is null` whose new hire has `status = 'onboarding'`, with the new hire's `id`, `full_name` and `manager_id`; `filterCompletable(grant.user, rows)`; `sortOpenTasks`; add `overdue` and `own`. `listOffThisWeek`: `assertGrant(grant, 'leave.list_off_week')`; `weekOf(today)`; one query for `approved` requests of people whose status is not `exited` with `start_date <= week.end and end_date >= week.start`; `filterOffWeek(grant.user, rows)`; `offThisWeek(rows, week)`; return the week too. `getHeadcount`: `assertGrant(grant, 'home.view_company')`; the departments and one grouped query on `employees`; turn each count into a number; `headcount(...)`. No function has an id parameter. None returns a leave type, a reason, phone, emergency contact or email. (sync) Dates are read as `::text`. `getHeadcount` must give the numbers the directory's opening view gives (002 amendment B12, `listDepartmentCounts`): 147 people and Engineering 39, Sales 33, Product 29, Operations 21, Finance 19, People 6 with the sample company. It does not call that function: it has its own grant.
- [X] T023 [P] [US3] Create `components/home/text.ts` (no `"use client"`) with every heading, line, column name, caption, link text and empty text of "Home" in `contracts/routes.md`, including `seeAllApprovals(n)` ("See all <n> in Approvals"), `onboardingCount(n)` ("1 person is onboarding", "<n> people are onboarding"), `weekLine(start, end)`, the two "Off this week" empty texts; (sync) do not write `peopleCount` again: 002's `components/people/text.ts` has it, with the same words; the `approved` notice is 003's `APPROVALS_NOTICES.approved`; part 1's column names, "Approve", "Reject", their screen reader labels, the caption and the empty text are 003's `APPROVALS_TEXT`; reuse `waitingCount` from `components/leave/text.ts`. Add `components/home/text.test.ts`: `seeAllApprovals(12)` is "See all 12 in Approvals"; `onboardingCount(1)` and `(5)`; `weekLine('2026-11-30', '2026-12-06')` is "30 November 2026 to 6 December 2026". Create `components/home/part-boundary.tsx` (`"use client"`; a React error boundary class that shows "Something went wrong" and a button "Try again" (sync: `COMMON_TEXT.tryAgain`), which calls `router.refresh()` and clears the error) and `components/home/part.tsx` (server component; props: `heading`, `children`; a `<section>` with the heading 2, and the children inside `<PartBoundary>` and `<Suspense>` with a skeleton fallback).
- [X] T024 [P] [US3] Create the three parts every role sees, as "Home" parts 2 to 4 in `contracts/routes.md` say, each an async server component that takes its grant as a prop and calls one read. (sync) They live in `app/(app)/_home/`, not in `components/home/`: a file under `components/` may not import `lib/data` or `lib/auth` (`tests/no-public-env.test.ts`). A folder whose name starts with `_` is never an address. `app/(app)/_home/my-tasks-part.tsx` (`listMyTasks`; the "Task", "For" and "Due" columns; "You" for an own task; the "Overdue" badge; each title links to `/onboarding/<employee id>`; "You have no tasks."), `app/(app)/_home/balances-part.tsx` (003's `getLeaveOverview(grant, thisYear)` and `<BalanceCards>`; the line "For <this year>") and `app/(app)/_home/requests-part.tsx` (the same read; the first 5 requests in `<RequestTable>` with `showCancel` false, the caption "My leave requests" and the "You have no leave requests yet." text; the link "See all my leave" → `/my-leave`). (sync) `thisYear` is a number: `yearOf(today)` from `lib/domain/leave-days.ts`. (sync) As built, `<RequestTable>` always shows the "Reason" column and takes `requests`, `caption`, `emptyText` and `showCancel`: show the column and do not change 003's component (`contracts/routes.md` part 4 now lists it). (sync) The two leave parts share one read: add `app/(app)/_home/overview.ts` with `loadOverview = cache((grant, year) => getLeaveOverview(grant, year))` (React's `cache`, as the guard uses for the signed-in person) and call it from both. It is shared inside one page load only and nothing is kept between loads. As built the read is four queries, and the client has five connections with one query at a time on each.
- [X] T025 [US3] Create `app/(app)/actions.ts` (`"use server"`) with `approveFromHomeAction(requestId, prevState, formData)`: `leaveRequestTarget(requestId)` (null → 003's `not_found`), `authorize('leave.approve', target)` (refused → `no_access`), 003's `approveLeave(gate.grant, new Date().toISOString())`; on a refusal return its keys and `details` (sync: the return type is 003's `DecisionState`, imported as a type from `app/(app)/approvals/actions.ts`: `{ values: {}, fieldErrors, formError?, details? }`; pass `typeof requestId === 'string' ? requestId : ''` to `leaveRequestTarget`, as 003's action does); on success `revalidatePath('/', 'layout')` and redirect to `/?notice=approved`. Create (sync: in `app/(app)/_home/`, see T024) `app/(app)/_home/approvals-part.tsx` (async server component; grant `leave.list_pending`; 003's `listPendingForApprover(grant)`; the count line; the first 5 rows with the columns of part 1; 003's `<ApproveButton>` (sync: its props as built are `action`, `fullName` and `children`; the "Reject" link is its child) with `approveFromHomeAction.bind(null, row.requestId)` and the "Reject" link to `/approvals/<id>/reject`; "See all <n> in Approvals" above 5, otherwise "Open Approvals"; "No requests are waiting for you.") and `app/(app)/_home/off-week-part.tsx` (async server component; grant `leave.list_off_week`; `listOffThisWeek`; the week line; "Employee" and "Dates" columns with `formatRequestDates`; a prop `emptyText` for the two empty texts). (sync) Change no 003 file: `approve-button.tsx` already takes its action as a prop.
- [X] T026 [US3] Create the two HR parts, as "Home" parts 6 and 7 in `contracts/routes.md` and research.md 8 say. (sync: both in `app/(app)/_home/`, see T024.) `app/(app)/_home/headcount-part.tsx` (async server component; grant `home.view_company`; `getHeadcount`): the headline number with 002's `peopleCount(total)` in large text; the line under it; a table with the caption "Headcount by department" and the columns "Department" and "People", one row per department in the order the rule returns; in "People", a bar and then the number as text. The bar is a `<span aria-hidden="true">` whose width is `count / largest * 100`% of a fixed track, one colour for every bar (the Astryx accent colour token), thin, with a rounded end; no bar when the count is 0 or `largest` is 0. No axis, legend, tooltip or second colour. The number is text in a text colour token, never the bar colour. "There are no departments yet." when there are no rows. `app/(app)/_home/onboarding-part.tsx` (async server component; grant `onboarding.list`; `listNewHires`; the count line; `<NewHiresTable>` with `showManager` true; the link "Open Onboarding"; "Nobody is onboarding right now.").
- [X] T027 [US3] Replace `app/(app)/page.tsx` with Home, as `contracts/routes.md` ("Home") says. Keep the first line `authorize('section.view', { kind: 'section', section: 'home' })`; `<NoAccess />` if it refuses. Then, in this order, make the guard calls of the parts table: `authorize('leave.list_pending', { kind: 'none' })`; `authorize('onboarding.list_my_tasks', { kind: 'none' })`; `employeeTarget(user.id)` and `authorize('leave.view', target)`; `authorize('leave.list_off_week', { kind: 'none' })`; `authorize('home.view_company', { kind: 'none' })` and, only when that allows, `authorize('onboarding.list', { kind: 'none' })`. Render heading 1 "Home", the notice (only `approved`), and each part whose call allowed, in the contract's order, each inside `<Part heading=…>` with its grant passed as a prop. "Off this week" gets the Manager or the HR Admin empty text by `user.role`. `user.id` comes from the gate, never from the address. A part the guard refuses is not rendered at all. (sync) Keep the page's `metadata` export: the tab title stays "Home". Import the parts from `./_home/`. Home has no `error.tsx` of its own: a failure outside the parts shows phase 1's `app/(app)/error.tsx`.
- [X] T028 [US3] Check the story in a browser. Reload the sample data first. Tick the lines of quickstart.md section 4 that carry US3-1 to US3-17: Kabir's first four lines, Sara's two lines and her leave request, Arjun's first five lines (time the approval: SC-002), Priya's first five lines. Compare every number on Home with My leave, Approvals and Onboarding (SC-011). Check the dataviz rules on the headcount: one colour, largest first, every number readable with the bars hidden. Confirm one `activity_log` row with action `leave.approve` for the approval from Home. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Each role's walkthrough starts on a real home page.

---

## Phase 6: User Story 4 - HR reads the activity log (Priority: P2)

**Goal**: HR sees every change in plain words, newest first, and filters by who, kind and date.

**Independent Test**: Make three changes as three people. As Priya, find them in the log, filter
by Arjun, then by today. As Arjun, the log is refused.

- [X] T029 [P] [Rule] [US4] Write failing tests in `lib/domain/activity.test.ts` for `LOG_KINDS` and `parseLogFilters`: every case under "`activity.ts`" → "Required tests" in `contracts/changes.md` §1. Create `tests/log-kinds.test.ts` as "Coverage test" there says: read every non-test `.ts` file under `lib/domain/`, find every `action: '<a>.<b>'` or `action: "<a>.<b>"`, and fail, naming the file and the action, if one is not in `LOG_KINDS`. (sync) The label half of that check is T031's (`components/activity/text.test.ts` already asks for it), so this file is green when T030 is done and a `[Rule]` batch can end on a green `npm test`. As built, the 14 actions of phases 2 and 3 are all written as `action: "<a>.<b>"` in `people-decisions.ts`, `leave-decisions.ts` and `leave-settings.ts`. Run `npm test` and confirm they fail.
- [X] T030 [Rule] [US4] Create `lib/domain/activity.ts` with `LOG_KINDS` (the 15 actions, in the order of `contracts/changes.md` §1), the `LogFilters` type and `parseLogFilters`, to make the tests in `lib/domain/activity.test.ts` and `tests/log-kinds.test.ts` pass. Pure. It uses 002's `isCalendarDate` and (sync) `UUID_PATTERN` from `lib/domain/sign-in.ts`, not a pattern of its own. It never throws. (sync) Also export the `LogRow` and `LogNames` types here (`contracts/changes.md` §3): `lib/data/activity.ts` and `components/activity/describe.ts` both import them, so neither imports the other.
- [X] T031 [P] [US4] Create `components/activity/text.ts` (no `"use client"`) with, word for word from `contracts/routes.md`: `logKindLabel(action)` (the 15 labels and the fallback "Other change"); `fieldLabel(key)` (the "Field labels" table, the fallback for an unknown key, and `HIDDEN_KEYS`); the fixed value texts ("No manager", "Unknown person", "Unknown department", "Unknown leave type", "No limit", "Empty", "Yes", "No", "Paid", "Unpaid", "Active", "Off"); the "About" fallbacks; `formatDateTime(iso, timeZone)` ("4 December 2026, 14:05", `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone })`); `previousText(previous)`; and every heading, label, option, button, link, caption, empty text and state text of "Activity log". Add `components/activity/text.test.ts`: every item of `LOG_KINDS` has a label that is not the fallback; `logKindLabel('x.y')` is "Other change"; `fieldLabel('job_title')` is "Job title" and `fieldLabel('some_new_key')` is "Some new key"; `formatDateTime('2026-12-04T20:00:00.000Z', 'Asia/Kolkata')` is "5 December 2026, 01:30"; `previousText({ '18': 140, none: 7 })` is "140 people had 18 days; 7 people had no days set" and with a count of 1 it says "1 person had". (sync) Role, status and request status values use 002's `ROLE_LABELS` and `STATUS_LABELS` and 003's `REQUEST_STATUS_LABELS`; "No manager", "No limit", "Paid", "Unpaid", "Active" and "Off" come from `COMMON_TEXT` and 003's `LABELS`. Done when these are green.
- [X] T032 [US4] Write `components/activity/describe.test.ts` first, with every case under "Required tests" in `contracts/changes.md` §4, run `npm test` and see it fail. Then create `components/activity/describe.ts` with the `Described` type (sync: `LogRow` and `LogNames` are imported from `lib/domain/activity.ts`) and `describeEntry(row, names, timeZone)` to make it pass: `when`, `who`, `what`, `about` (the "About" table, by `entityType`; a `leave_allocation` id is split at the `:`; a holiday is named from `after.name`, else `before.name`) and `changes` (sync: the keys of `after`, then the keys of `before` that `after` does not have, without the hidden keys; a key with the same value on both sides is one line with one value. As built, a `leave_allocation.set` row holds `previous` in `before` only, and `leave_type_id` and `year` on both sides: `contracts/changes.md` §4; values by the "Values" table; `status` reads as an employee status on an `employee` entry and as a request status on a `leave_request` entry). No `"use client"`. No import from `lib/data` or `lib/auth`. Use `formatDate` and `formatRequestDates` from `components/leave/text.ts`. No id may appear in the result.
- [X] T033 [US4] Create `lib/data/activity.ts` (imports `server-only`) with `listActivity(grant, filters, timeZone)` and `listLogActors(grant)`, as `contracts/changes.md` §3 and `data-model.md` ("Filters on the log") say. Both start with `assertGrant(grant, 'activity_log.view')`. `listActivity`: build the conditions as query fragments with parameters (never put a filter value into the SQL text); `order by created_at desc, id desc limit 51 offset (page − 1) × 50`; `hasOlder` when 51 came back; then collect the ids the 50 rows mention (step 3 there) and load `names` with at most five more reads (step 4). `listLogActors`: `select distinct` the actors joined to `employees`, by name. Neither writes anything. (sync) Import the `LogRow` and `LogNames` types from `lib/domain/activity.ts`; `lib/data/` imports nothing from `components/`. `createdAt` is ISO text (`created_at` comes from the driver as a `Date`). The name reads run outside a transaction and may start together.
- [X] T034 [P] [US4] Create `components/activity/log-filters.tsx` (server component; a `<form method="get" action="/activity-log">` with the legend, the four fields with the address keys `actor`, `kind`, `from` and `to`, each showing the filter now in use; the options "Anyone" and "Any change" first; "Apply filters"; "Clear filters" only when a filter is on) and `components/activity/log-table.tsx` (server component; props: the described entries, `page`, `hasOlder`, and the filters for the paging links; the table with the caption "Activity" and the five columns; "Changes" as a list with the three line forms, the arrow with the screen reader text "changed to"; "Newer", "Page <n>" and "Older" links that keep `actor`, `kind`, `from` and `to` in the address; the two empty texts, chosen by whether a filter is on). No button or link changes or removes an entry.
- [X] T035 [US4] Replace `app/(app)/activity-log/page.tsx` with Activity log, as `contracts/routes.md` says. Keep the first line `authorize('section.view', { kind: 'section', section: 'activity_log' })`; then `authorize('activity_log.view', { kind: 'none' })`; `<NoAccess />` if either refuses. `parseLogFilters(await searchParams)`; `listActivity(grant, filters, timeZone)` and `listLogActors(grant)` side by side; map the rows through `describeEntry`; render heading 1, the line under it, the filter form and the table. (sync) Keep the page's `metadata` export: the tab title stays "Activity log". Add `app/(app)/activity-log/loading.tsx` (skeleton) and `error.tsx` (client component: "We can't load the activity log." and "Try again"; props `error` and `retry`).
- [X] T036 [US4] Check the story in a browser. Reload the sample data and confirm the empty text (US4-12). Then make the changes of quickstart.md section 4 (Kabir, Sara, Arjun, Priya) and tick every line under "Priya: the activity log" (US4-1 to US4-9, US4-11, US4-13, SC-006, SC-007), the nonsense-address line, and "Paging and the empty log" (US4-10: set the page size to 3 on the laptop for one run, check "Newer", "Older" and that the filters stay, then put it back to 50). Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: All four stories work. DA-2 is finished.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording, UI and permission reviews, the log check, and the release.

- [X] T037 Add the new address to `scripts/measure.ts` (research.md 12). (sync) As built the script already loads every menu address, so `/`, `/onboarding` and `/activity-log` are measured for all six users today. The one new address is `/onboarding/<Kabir's id>`, loaded only as Priya, Arjun and Kabir, on one row, the way the script loads Sara's leave for Priya and Arjun. Change nothing else in the script. Then run quickstart.md section 5 and report the times. (sync) They are not judged here: SC-012 is judged on the live URL in T045, as 002 and 003 did.
- [X] T038 [P] Plain-language pass with the `plain-language` skill on every text in `components/onboarding/text.ts`, `components/home/text.ts` and `components/activity/text.ts`. The text must still match `contracts/routes.md`; if a better wording is found, change the contract and the file together and say so in the report. No audience product names or sales terms.
- [X] T039 [P] UI review with the `better-interface` skill on Home (as each of the three roles), Onboarding, a checklist and Activity log: loading, empty and error states, with one Home part failing while the others show; keyboard use and focus order; the refusal under "Mark as done" and "Approve" announced; "Overdue" readable without colour; the filter form labelled; (sync) the four tab titles (FR-052); the three "We can't load …" screens (proof: a temporary `throw` in each page, then remove it); WCAG 2.2 AA. With the `dataviz` skill, check "Headcount by department" and the progress meters against research.md 8: ranked bars, one colour, at least 3:1 contrast against the surface in light and dark, every value as text, bars hidden from screen readers. Fix what the reviews find, with Astryx components only.
- [X] T040 [Rule] Permission review with the `security-review` skill, on Opus or Fable: every new page, part and action calls the guard before any data function; each action re-checks with the guard; `user.id` on Home and Onboarding comes from `requireUser()`; no page or action passes an employee id, task id or request id to a data function; only `lib/auth/guard.ts` imports `lib/data/onboarding-facts.ts`; (sync) the `generateMetadata` of `/onboarding/[id]` makes the page's own guard calls before it reads a name; a Manager is refused the checklist of an Exited former report; no file under `components/` imports `lib/data/` or `lib/auth/`; the three lists filter with the guard's filters; a Manager gets no HR part of Home by any address; `listActivity` puts every filter value in as a parameter; no read returns phone, emergency contact or email outside the log's own values; no client component imports `lib/data/` or `lib/auth/`. (sync) Add `lib/data/home.ts` and `lib/data/activity.ts` to `PER_PERSON_FILES` in `tests/target-source.test.ts` (both exist now) and see it stay green. Fix real problems test-first. Report one line per finding.
- [X] T041 [Rule] Run the `code-review` skill, then the `simplify` skill, over all code in this feature, on Opus or Fable (never a weaker model than the one that wrote the code). Fix real problems; changes to `[Rule]` code stay test-first. Report one line per finding.
- [X] T042 [Rule] Confirm Principles IV and V hold: `tests/write-coverage.test.ts`, `tests/target-source.test.ts` and `tests/log-kinds.test.ts` are green; search `app/` and `lib/` for `.begin(`, `insert into`, `update ` and `delete from` and confirm every hit is in `lib/data/write.ts` or uses the `tx` handle inside a `saveChange` call; confirm there is no `insert into onboarding_tasks` outside `lib/data/people-changes.ts`, and no `update` or `delete` of `activity_log` anywhere; confirm `completeTask` takes the lock 7002 as its first query; (sync) read `lib/data/onboarding-changes.ts` and confirm every `tx` query is awaited before the next one starts: no `Promise.all`, `Promise.allSettled`, `.map(` over queries, or query without `await` on `tx`; run `npm run db:check` (nine tables, no balance column; sync: every lockdown line PASS, and `supabase/migrations/` holds no file this phase added); then make one change of each of the 15 kinds that a walkthrough reaches and report the log count against the number of changes saved (SC-006).
- [X] T042a [Rule] (E2) Test-first on Opus, at the start of batch 08, before T043: a former Manager can't mark a task of an Exited former report (`contracts/permissions.md`, "Exited people"; `delivery/e2-planner.md`). First the tests. In `lib/auth/guard.test.ts` add `describe("onboardingTaskTarget (Exited people)")` after "employeeTarget (Exited people, onboarding.view)", with the named tests under "`onboardingTaskTarget` (Exited people, amendment E2; T042a)" in `contracts/permissions.md`: "returns managerId null for a task of an Exited new hire who still has a manager"; "returns the manager's id for a task of a new hire who is %s, as before" (`onboarding`, `active`); "refuses Arjun onboarding.complete_task of his Exited former report's task"; "allows Arjun the same task while the new hire is Onboarding, so the status decided it"; "allows Priya onboarding.complete_task of the Exited new hire's %s task (the rule refuses it later, not the guard)" (`hr`, `it`, `manager`); "refuses Priya the Exited new hire's new_hire task, as before". Use the real `can()`, and grants from `authorize()`. Give the `getOnboardingTaskFacts` mock's type an optional `hireStatus`; change no existing test. Run `npm test`: the first test, the "refuses Arjun" test and Priya's `manager` case must fail because `managerId` is still Arjun's id; the others pass already and pin what must not change. Put the failing output in the report. Then the code, and only this: in `lib/data/onboarding-facts.ts` add `e.status as "hireStatus"` to the one query and `hireStatus: EmployeeStatus` to the facts type, and update its comment ("as stored now, whatever their status"); in `onboardingTaskTarget` in `lib/auth/guard.ts` add the one line `const managerId = facts.hireStatus === "exited" ? null : facts.managerId;`, return that `managerId`, and replace the comment that says the manager is kept "as leaveRequestTarget() does" with one naming the contract, as `leaveRequestTarget` has; in the comment at the top of `lib/data/employees.ts` add "and their status" to the `getOnboardingTaskFacts` line. The target gains no field. Do not change `can()`, the three filters, `lib/domain/`, `lib/data/onboarding-changes.ts`, any page, any action or any other test. `npm test`, `npm run lint` and `npm run build` must pass. No browser box: Arjun has no button to click, because the page is already refused (quickstart.md, "Arjun again").
- [X] T043 (E2: needs T042a) Run `npm test`, `npm run lint`, `npm run build` and `npm run db:check`, then every line of quickstart.md sections 3 and 4 on the local app, as Kabir, Sara, Arjun, Priya and Meera, with the `run` skill. (sync) This is the phase's one browser walkthrough: the lines of T013, T019, T028 and T036 are ticked here, in one sitting (process decision, 002 log 2026-12-04 11:2x; `delivery/batch-plan.md`). Section 5 is T037's. Reload the sample data at the end. Report each box as pass or fail.
- [ ] T044 (owner) Release: merge `feature/004-onboarding` into `develop`, cut `release/0.4.0`, merge into `main` so Render deploys it, tag `v0.4.0`, and reload the live sample data if wanted. No migration is needed. The agent stops here until the owner says the deploy is done. (sync) The owner handed the release flow to the coordinator (001 log, 04:18), who does this step.
- [ ] T045 After the deploy, do quickstart.md section 6 on the live URL: the version, the three role walkthroughs (SC-001), the timed approval from Home (SC-002), the log count and the timed search (SC-006, SC-007), the refusals as Sara and Arjun (SC-010), the two data queries (SC-005), and `npm run measure -- --url <live URL>` on a warm app (sync) at size 500 (SC-012 is judged here). End with `npm run db:seed`; stop it if it runs longer than 3 minutes. Report each box as pass or fail.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first. (sync) T002 runs after T008, which makes the message key type
  it imports.
- **Foundational (Phase 2)**: needs T001. Blocks every story.
- **US1 (Phase 3)**: needs Foundational, then T002.
- **US2 (Phase 4)**: needs US1 (the pages and `<Checklist>`).
- **US3 (Phase 5)**: needs Foundational and T002. Needs T009 and T010 from US1 for "Onboarding in
  progress". Its browser check is clearer after US2, but US3 does not need US2's code.
- **US4 (Phase 6)**: needs Foundational. Needs T015 for the last log action name
  (`tests/log-kinds.test.ts` reads `lib/domain/onboarding.ts`). Independent of US3.
- **Polish (Phase 7)**: needs every story.

### Within Each Phase

- Foundational: T003 → T004 → T005 → T006. Beside them: T007 → T008 → T002.
- US1: T009 and T010 in parallel → T011 → T012 → T013.
- US2: T014 → T015 → T016 → T017 → T018 → T019.
- US3: T020 → T021 → T022; T023 beside them; then T024 (needs T022, T023) → T025 → T026 → T027 →
  T028.
- US4: T029 → T030; T031 beside T030; then T032 → T033; T034 beside T033; then T035 → T036.
- Polish: T037, T038 and T039 in parallel → T040 → T041 → T042 → T042a (E2) → T043 → T044 (owner)
  → T045.

### Browser checks (sync; process decision, 002 log 2026-12-04 11:2x)

The four story browser tasks (T013, T019, T028, T036) keep their numbers and their text, but they
are ticked in one walkthrough at the end, with T043. Each batch still ends with `npm test`,
`npm run lint` and `npm run build`. After the two screen batches the coordinator opens each new
page once as Kabir, Arjun and Priya (`delivery/batch-plan.md`). A builder parks a question that
does not block and goes on; the planner answers the parked ones once, before the polish batch.

### Test-first pairs (the test task, then the code task)

T003 → T004 · T005 → T006 · T007 → T008 · T014 → T015 · T016 → T017 · T020 → T021 · T029 → T030

T032 writes its own test first inside one task; it is not `[Rule]`. (E2) T042a is `[Rule]` and also
holds its test and its code in one task, test first, as 003's T061a did: the change is one line of
guard code.

### `[Rule]` tasks (run on Opus)

T003 to T008, T014 to T017, T020, T021, T029, T030, T040, T041, T042, T042a (E2)

Pages, parts and actions (T011, T012, T018, T024 to T027, T035) are not `[Rule]`: they change no
rule, no guard code and no write. They only call the guard and one tested function. They are
checked by 001's guard-coverage test (every page and action calls `authorize(`),
`tests/target-source.test.ts`, the typed-address lines in the browser tasks, and the permission
review (T040). The reads (T009, T022, T033) are not `[Rule]` either: each checks its grant, takes
no id, and filters through the guard's tested filters. (sync) Tab titles and `error.tsx` files sit
in the page tasks, untagged, as 002 and 003 decided for theirs. Every sync change to the guard,
the target-source test or the change function sits in a `[Rule]` task (T005, T006, T016, T017,
T040, T042). So does the E2 change to the guard (T042a).

### Parallel Opportunities

- T002 beside the guard chain, once T008 is done.
- In Foundational, two chains at once: permissions and guard (T003 to T006); progress rules (T007,
  T008).
- After Foundational: US4's rule and text tasks (T029 to T031) can run beside US1.
- After US1: US2 and US3 can run side by side.
- Component tasks marked [P] (T010, T023, T024, T034) run beside their story's rule tasks.

### Parallel Example: Foundational

```text
Task: T003 [Rule] action names, taskId and failing rows in lib/types.ts, lib/domain/permissions.test.ts
Task: T007 [Rule] failing tests in lib/domain/onboarding.test.ts
```

---

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2.
2. US1: Onboarding shows real progress. Stop and check (T013).
3. US2: tasks can be marked done, and the last one makes the person Active. This finishes OB-1 to
   OB-3. Stop and check (T019).

### Then

4. US3 (Home) and US4 (Activity log). (sync) The browser checks of all four stories run once,
   with T043 (see "Browser checks").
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
| FR-030 One check, tied to its target | T003 to T006, T011, T018, T027, T035, T040, T042a (E2) | test + review |
| FR-031 Permission table | T003, T004 | test |
| FR-032 Hidden and refused | T011, T012, T018, T027, T035, T042a (E2, an Exited former report's task), the browser tasks | test + browser |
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
| FR-052 Browser tab titles | T002, T011, T027, T035, T039 | browser + review |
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
| SC-012 Under 2 seconds at 500 | T037 (addresses), T045 (judged on live) | script |
| SC-013 No crash on refusal | T019, T036, T043 | browser |

Constitution checks with no FR of their own: tests first (the pairs above), one guard (001's
guard-coverage test, T040), no write outside `saveChange` (002's coverage test, T042), the Data
API can reach nothing (003's lockdown; `db:check` in T001, T042 and T043; no new database function),
plain language, UI and dataviz review (T038, T039), and the pre-release reviews (T040, T041).

## Notes

- **Owner step**: T044 (merge, release, deploy). The agent stops and asks.
- **No migration, no new package, no new variable.** If a task seems to need one, stop and report.
- **One database.** It also serves the live site. Every browser check changes what the live site
  shows until `npm run db:seed` is run again. Do not write bulk test data to it.
- **Earlier-phase code changed by this phase**, and only this: `lib/types.ts` (six action names,
  one field), `lib/domain/permissions.ts` and its test (one added case, six rules; `taskId` in
  test targets), `lib/auth/guard.ts` and its test (five functions; (E2) one more line in
  `onboardingTaskTarget`), `tests/target-source.test.ts`
  (one more check, one more id name, four more files), `lib/data/employees.ts` (the comment that
  counts the grant-free reads), `app/(app)/page.tsx`, `app/(app)/onboarding/page.tsx` and
  `app/(app)/activity-log/page.tsx` (the real screens), `app/(app)/people/[id]/page.tsx` (one
  link) and `scripts/measure.ts` (one new address). (sync) No 003 file changes:
  `approve-button.tsx` already takes its action as a prop.
- **Not built here**: a template screen, reopening a task, changing a task's owner or due date,
  marking tasks on Home, a list of finished checklists, notifications, a team calendar, charts
  over time, exporting or searching the log, a filter by "the person it is about", the HR
  assistant. Put ideas in `specs/004-onboarding/delivery/parking-lot.md`.
