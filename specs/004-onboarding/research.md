# Research: Onboarding and oversight (Phase 4)

**Feature**: `specs/004-onboarding` | **Date**: 2026-12-04

Phases 1 to 3 fixed the stack, the guard, the tables, the one way to save and the leave rules. This
file records only what phase 4 must decide. Each point has a decision, a reason, and what we
turned down. "001" means `specs/001-foundation`, "002" `specs/002-people`, "003" `specs/003-leave`.

## 1. Permission actions

**Decision**: change one rule from 001 and add six actions. That makes 24.

| Action | Target | Status |
|---|---|---|
| `onboarding.complete_task` | onboarding_task | from 001, **one case added**: an HR Admin may mark a Manager task when the new hire has no manager (Clarifications, Q2) |
| `activity_log.view` | none | from 001, unchanged |
| `leave.list_pending`, `leave.view`, `leave.approve` | – | from 001 and 003, unchanged; Home reuses them |
| `onboarding.list` | none | **new**: HR Admin yes, Manager yes, Employee no |
| `onboarding.view` | employee | **new**: HR Admin anyone; Manager self and direct reports; Employee self |
| `onboarding.list_my_tasks` | none | **new**: yes for every role |
| `leave.list_off_week` | none | **new**: HR Admin yes, Manager yes, Employee no |
| `leave.view_off_week` | employee | **new**: HR Admin anyone; Manager direct reports only, not self; Employee no |
| `home.view_company` | none | **new**: HR Admin only. Opens "Headcount by department" and "Onboarding in progress" on Home |

The full table is in `contracts/permissions.md`.

**Why**: every read needs a grant for its own action (002 research 1: a section grant must not
open data). Each new action is one row of spec FR-031. The lists follow 003's pattern (003
research 3): one action opens the list, and each row is kept only if `can()` says yes for that
row. So a list and the button beside a row can't disagree.

**Turned down**:
- *Use `section.view` `home` for the Home parts.* A section grant would then open leave and
  onboarding data.
- *Reuse `leave.view` for "Off this week".* It allows self, so a manager would see their own
  leave in the team list, and the rule "direct reports only" would live in the page.
- *Reuse `onboarding.list` for the HR-only part of Home.* A Manager holds that action, and FR-031
  says the Home part is for HR Admins only.

## 2. A grant for one task

**Decision**: the guard gains `onboardingTaskTarget(taskId)`. It works like 003's
`leaveRequestTarget`: it calls `requireUser()`, returns null for a bad or unknown id or a template
row, and otherwise returns `{ kind: 'onboarding_task', taskId, owner, employeeId, managerId }`.
`managerId` is the new hire's manager **as of now**. The `onboarding_task` target type gains the
field `taskId`. A new helper, `grantedTaskId(grant, …actions)`, hands the id to the change
function. `completeTask` takes **no task id**.

As built in 003 (sync check): `leaveRequestTarget` tests the id with `UUID_PATTERN`, returns the
ids as stored (002 amendment B1), and (E2: as built since 003 amendment C3) gives the request
of an Exited requester no manager. `grantedLeaveRequestId` calls `assertGrant` first, so a forged or copied grant
hands out no id. `onboardingTaskTarget` and `grantedTaskId` do the same.

**Exited people.** 003 changed `employeeTarget()`: an Exited person has no manager in their
target (002 amendment B3). Phase 4 inherits this for `onboarding.view`: a Manager can't open the
checklist of an Exited former report; an HR Admin can. (E2) `onboardingTaskTarget()` gives an
Exited new hire no manager either, as `leaveRequestTarget()` does as built. So a former Manager
who posts "Mark as done" gets "You don't have access to this". An HR Admin passes the guard and
is answered by the rule with "<first name> has left the company…".
`can()` does not change (`contracts/permissions.md`, "Exited people").

It reads through one new grant-free function, `getOnboardingTaskFacts(id)` in
`lib/data/onboarding-facts.ts`. It returns the task id, its owner, the new hire's id, their
manager's id and (E2) the new hire's status, and nothing else.

**Why**: 002's rule "a grant carries its target" (002 research 2a), applied to tasks. Reading the
manager at the moment of the click gives the spec's edge case "the person's manager at the moment
of the click marks the open Manager tasks".

**This extends the fixed list of grant-free reads to six.** Same reason as the fourth and fifth:
`can()` needs the facts before any grant exists. Only `lib/auth/guard.ts` may call it. The
comment at the top of `lib/data/employees.ts` counts them ("five" as built) and is changed to
six.

**This changes phase 1 code**: `lib/types.ts` (one field on one target kind, six action names),
`lib/domain/permissions.ts` (one case added, six rules) and its test, `lib/auth/guard.ts` (five
functions) and its test.

## 3. Lists are filtered by `can()`

**Decision**: three small pure filters in the guard, each like 003's `filterDecidable`:

| Filter | Keeps the rows for which | Used by |
|---|---|---|
| `filterNewHires(user, rows)` | `can(user, 'onboarding.view', employee target)` | the Onboarding list; "Onboarding in progress" on Home |
| `filterCompletable(user, rows)` | `can(user, 'onboarding.complete_task', task target)` | "My tasks" on Home; the "Mark as done" buttons on a checklist |
| `filterOffWeek(user, rows)` | `can(user, 'leave.view_off_week', employee target)` | "Off this week" on Home |

The data function loads the candidate rows (people whose status is Onboarding; their open tasks;
Approved leave in the week) and passes them through the filter. Targets are still made only
inside the guard.

**Why**: one rule answers both "is this row in my list?" and "may I act on it?". The candidate
sets are small: a handful of new hires, their 8 tasks each, and the leave of one week.

**Turned down**: *a `where manager_id = …` or a role test in SQL* (a second copy of PRD §5 that
could drift).

## 4. The onboarding rules are pure functions

**Decision**: three new rule files in `lib/domain/`, each with its test file, written first.

| File | Rules | PRD |
|---|---|---|
| `onboarding.ts` | `isOverdue`, `progress` (% complete, overdue count, next task), `sortOpenTasks`, `decideCompleteTask` | OB-2, OB-3 |
| `home.ts` | `weekOf`, `offThisWeek`, `headcount` | DA-1 |
| `activity.ts` | `LOG_KINDS`, `parseLogFilters` | DA-2 |

Exact inputs, outputs and required tests are in `contracts/changes.md`.

**Why**: Principle III names onboarding completion. FR-044 lists the rest. The "decide" pattern
is 002's and 003's: the code that talks to the database only loads, calls the pure function and
writes its answer.

**Percentage**: `done / total`, rounded to a whole number with `Math.round`, but never 100 unless
every task is done (99 at most otherwise) and no percentage at all for an empty checklist. With 8
tasks: 13, 25, 38, 50, 63, 75, 88, 100.

## 5. Marking a task done, and becoming Active, is one step

**Decision**: `completeTask(grant, now)` runs inside 002's `saveChange` and starts with the
**people lock**, `select pg_advisory_xact_lock(7002)`. After the lock it loads the task, the new
hire and all of the new hire's tasks through the write handle. `decideCompleteTask` says whether
this is the last open task. The function updates the task and, if it was the last, sets the
person's status to `active`. `saveChange` writes one log row. All of it commits together.

- Two people who finish the last two tasks at the same moment queue on the lock. The second one
  reads the first one's result, sees no other open task, and makes the person Active (spec
  FR-016).
- Two clicks on the same task: the second reads `done_by` already set and is refused with "This
  task is already done."
- The task update also says `where done_by is null`, and the status update says `where status =
  'onboarding'`, as a second line of defence.
- **One query at a time on `tx`.** The lock, the three reads and the one or two updates are each
  awaited before the next starts. `max_pipeline: 1` is not applied inside a transaction, and
  queries started together on `tx` can hang on the pooler (002 parking lot, last line; 003
  research 6). Enforcement is by a unit test and by reading (T016, T042).
- **Ten seconds.** `query_timeout: 10` covers every query, the wait for the lock included. A
  completion that waits longer fails as a whole and saves nothing; the person sees the error
  screen and can try again.
- **Rows read under the lock decide** (002 amendment B7): the task, the new hire's status and
  the other tasks are all read after the lock is taken. Who the manager is was read by the guard
  just before, at the moment of the click, as the spec asks.

**Why the people lock**: this change can write `employees.status`. 002's edit and exit run under
7002, so a completion and an exit of the same person can't cross. Tasks are written only here and
in 002's add, which also holds 7002. No new lock key is needed.

**One log row**: `saveChange` writes at most one row per call (002 `contracts/changes.md` §1). The
last task and the status change are one change by one person, so the row holds both: the task's
`done_by` and `done_at`, and `employee_status` before and after (spec FR-035).

**Proof**: unit tests show the lock is the first query, that the second of two completions sees
the first, and that the last task sets the status in the same handle. No real-database race test
is added. 003's race test proved the lock pattern on the shared database (100 rounds passed, 003
log 2026-12-04 18:5x); repeating it here would write to the live site's data again for a rule
with no money attached. The walkthrough ends with
a read-only check that nobody is Onboarding with every task done (quickstart 3).

**Turned down**: *a database trigger that sets Active* (a rule hidden outside the tested module,
and a schema change); *a new lock key 7004* (an exit could then run beside a completion).

## 6. No copy, no template screen

**Decision**: phase 4 never inserts into `onboarding_tasks` and never reads template rows (rows
with no `employee_id`). Every read here says `employee_id is not null` or joins on an employee.
The only write to the table is the one `update` in section 5.

**Why**: 002 already copies the template inside `addEmployee` (002 FR-014). Spec FR-001 forbids a
second copy. The template stays data (Clarifications, Q1); see the plan's Constitution Check for
the reading of Principle VI.

## 7. Home is seven independent parts

**Decision**: `app/(app)/page.tsx` calls the guard for each part, then renders each allowed part
as its own async server component inside `<Suspense>` and a small client error boundary
(`components/home/part-boundary.tsx`). A part that fails shows "Something went wrong" and "Try
again"; the others still show (spec edge case).

| Part | Guard | Data | Reuse |
|---|---|---|---|
| My leave balances | `leave.view` on self | `getLeaveOverview(grant, thisYear).cards` | 003 read and `balance-cards.tsx` |
| My leave requests | same grant | the first 5 of `.requests` | 003 read and `request-table.tsx` |
| My tasks | `onboarding.list_my_tasks` | `listMyTasks(grant, today)` | new |
| Waiting for your approval | `leave.list_pending` | the first 5 of `listPendingForApprover(grant)`, and its length | 003 read, `approve-button.tsx` |
| Off this week | `leave.list_off_week` | `listOffThisWeek(grant, today)` | new |
| Headcount by department | `home.view_company` | `getHeadcount(grant)` | new |
| Onboarding in progress | `home.view_company`, then `onboarding.list` | `listNewHires(grant, today)` | the Onboarding list's read and table |

Nothing is stored or cached: each number is worked out from the records on each page load (spec
FR-029).

**Where the parts live** (sync check). The seven async parts take a grant and call a read, so
they import `lib/auth` and `lib/data`. `tests/no-public-env.test.ts` refuses that in any file
under `components/`. They live in `app/(app)/_home/` instead; Next.js never serves a folder
whose name starts with `_`. `components/home/` keeps what needs no data: the text, the part
frame and its error boundary.

**One leave read for two parts** (sync check). "My leave balances" and "My leave requests" use
the same read. As built `getLeaveOverview` runs four queries, and the client has five
connections with one query at a time on each. So both parts call one loader wrapped in React's
`cache`, the way the guard shares the signed-in person inside one request. The read runs once
for a page load. Nothing is kept between loads, so FR-029 holds.

**Approve from Home**: a second server action, `approveFromHomeAction`, makes the same guard
calls and calls the same `approveLeave` as 003's action. Only the redirect differs (`/` instead
of `/approvals`). There is still one approval rule and one approval write (spec FR-024). "Reject"
is a link to 003's reject page.

**Tasks are not marked done on Home**: rows link to the checklist (spec Assumptions).

**Turned down**: *one big query for the whole page* (one failure would blank every part);
*passing a "return to" address into 003's action* (an open redirect risk for no gain).

## 8. Headcount: ranked bars, numbers as text

**Decision** (with the `dataviz` skill):

- The data's job is "compare magnitude across six named parts". The form is **ranked horizontal
  bars**: one row per department, largest first, name on the left, bar, then the number. Ties are
  in name order.
- The total is a **headline number** above the bars: "<n> people".
- **One colour** for every bar. The bars compare size, not identity, so a categorical palette
  would add meaning that isn't there. The colour is the Astryx accent token; text stays in the
  text tokens, never the bar colour.
- Each bar's width is `count / largest count`. A department with nobody has no bar and shows "0".
- The numbers are real text in a table (caption "Headcount by department"; columns "Department"
  and "People"). The bars are decoration (`aria-hidden`). So a screen reader, a printout and a
  colour-blind reader all get every number without the bars (spec FR-027).
- No hover layer and no legend: there is one series, and every value is already printed.
- No axis, no gridlines, no time dimension. Charts over time are out of scope.

The same goes for "% complete" on an onboarding row: a thin meter in the same colour beside the
text "63%" and "5 of 8 done". The text carries the value.

**Why**: the `dataviz` form table gives "ranked horizontal bars, one hue" for comparing parts,
and warns against a pie or donut. The palette validator is for categorical palettes; one hue
against the surface needs only the 3:1 contrast check, which the UI review covers.

**Turned down**: *a pie or donut* (hard to compare six close values); *one colour per department*
(colour would carry no information); *a chart library* (a new package for six rectangles).

## 9. The activity log screen

**Decision**:

- One read, `listActivity(grant, filters, page)`, for grant `activity_log.view`. It selects 51
  rows, newest first (`created_at desc, id desc`), skips `(page − 1) × 50`, and shows 50. The 51st
  row only says whether an "Older" link is needed.
- **Filters** live in the address: `?actor=<employee id>&kind=<action>&from=<date>&to=<date>
  &page=<n>`. The form is a plain `GET` form, so it works without script and the filters survive
  paging. `parseLogFilters` is pure: a value that makes no sense is dropped, never an error.
- **Dates** are days in the company time zone: `created_at >= from 00:00` and `< the day after
  to, 00:00`, both in `COMPANY_TIME_ZONE`.
- **"Who did it"** lists the people who appear as an actor in the log, by name.
- **Names, not ids**: after the 50 rows are read, the function collects the ids they mention and
  loads names in a few batch reads: employees, departments, leave types, the leave requests and
  the onboarding tasks the entries are about. A pure function, `describeEntry`, turns one row and
  those names into "what", "about" and a list of "label: before → after".
- **Every action that is ever logged has a plain name** in `LOG_KINDS`. A test reads the rule
  files and fails if a log action has no name (spec FR-039).
- Hidden fields: `id`, `code`, `sort_order`, `demo_login_order`, `demo_login_note`. They are
  internal and mean nothing to HR.
- A record that is gone (a removed holiday) is named from the entry's own values.
- **The rows as built** (sync check). Field names match the "Field labels" table one for one.
  Edits store only the changed keys. "Set days for everyone" is the one row whose `before` and
  `after` hold different keys (`previous` only in `before`), so `describeEntry` reads the keys
  of both sides (`contracts/changes.md` §4). `decided_at` and `done_at` are ISO text in the log.
- The row types `LogRow` and `LogNames` live in `lib/domain/activity.ts`, so the read and the
  wording both import them and `lib/data/` imports nothing from `components/`.
- The UUID test for the `actor` filter is `UUID_PATTERN` from `lib/domain/sign-in.ts`.

**Why**: DA-2 and Clarifications Q5. 002 and 003 store ids and column names in the log and left
the naming to this screen (002 data-model, 003 data-model).

**Turned down**: *store names in the log at write time* (changes what 002 and 003 write, and a
later rename would not show); *a filter by "the person it is about"* (Q5, option B); *infinite
scroll* (needs script; paging is simpler and keeps the address shareable).

## 10. No schema change

**Decision**: phase 4 adds no table, no column, no index and no migration. It adds no database
function, trigger or view either. The one lock it uses, `pg_advisory_xact_lock`, is built into
Postgres. So 003's function lockdown (003 `contracts/database.md`) needs nothing from this
phase, and `npm run db:check` must still pass every line, the three "made later" lines included.

**Why**: `onboarding_tasks` already has `done_by` and `done_at`, and `employees.status` already
has `active` (001 data-model). The log is read newest first through 001's `created_at` index. The
actor and kind filters scan without an index; with a few thousand rows that takes a few
milliseconds. If the log ever grows past that, an index on `(actor_id, created_at)` is an
addition the live code would not notice.

**One database** (001 log, A5 and Y1): because nothing in the schema changes, the code already
live keeps working while phase 4 is built. Rows that phase 4 writes during development (tasks
marked done, people made Active, log rows) are data the live code already reads safely.
`npm run db:seed` puts the sample company back and empties the log.

## 11. Screens and forms

**Decision**: the same patterns as 002 and 003.

- Pages are server components that call the guard first. Every action calls the guard again and
  calls `revalidatePath('/', 'layout')` before it redirects.
- "Mark as done" is one button in a small form per task, like 003's "Approve". It posts at once,
  with no confirmation (spec FR-011). A refusal shows under the button in an alert.
- A checklist lives at `/onboarding/[id]`, where `id` is the employee. Its guard is
  `onboarding.view`, not the Onboarding section. So a new hire who has just become Active still
  lands on their finished checklist and sees "All tasks are done." after the redirect, although
  the section has left their menu.
- `/onboarding` shows the signed-in person's own checklist when their status is Onboarding, and
  the list of new hires when `onboarding.list` allows. A person who gets both sees both; their
  own row is left out of the list because their checklist is right above it.
- Screen text lives in `components/onboarding/text.ts`, `components/home/text.ts` and
  `components/activity/text.ts`, word for word from `contracts/routes.md`. Dates and day counts
  reuse the formatters in 003's `components/leave/text.ts`. A text phase 2 or 3 already holds is
  imported, not typed again (`contracts/routes.md`, "Text that phases 2 and 3 already hold").
- **Tab titles** (sync check): the three section pages keep their `metadata` export;
  `/onboarding/[id]` uses `generateMetadata` with the page's own guard calls (`contracts/
  routes.md`, "Browser tab titles"; spec FR-052).
- **Error screens** (sync check): the three "We can't load …" files follow
  `app/(app)/people/[id]/leave/error.tsx` (props `error` and `retry`). Phase 4 has no form or
  confirm page, so it adds no file like `app/(app)/people/new/error.tsx`.
- **No confirm form**, so 002's rule "after a refused action a confirm form shows the message
  only" (amendments B7 and B8) has nothing to apply to. A refused "Mark as done" or "Approve"
  shows its message under the button, as 003's Approvals does.

## 12. Speed

**Decision**: add one address to `scripts/measure.ts`: `/onboarding/<Kabir's id>`, loaded as
Priya, Arjun and Kabir only, on one row, the way the script loads Sara's leave. As built the
script already loads every menu address (`SECTIONS`) for all six users, so `/`, `/onboarding` and
`/activity-log` are measured today; a user who may not open one gets the "no access" page, which
still answers 200. Same limit: under 2 seconds at size 500.

**Where it is judged** (sync check): on the live URL, in T045, at size 500, as 002 (amendment
B9) and 003 (SC-011) did. The laptop's link to the database adds 240 to 400 ms to every query. A
local run only shows that the script reaches the new address.

**Why**: spec SC-012. Home is at most seven small reads that run side by side. The log reads 51
rows through an index and a few name lookups.

**Not measured**: the log with thousands of rows. The sample data starts with an empty log, and
filling it would mean thousands of writes to the shared database. The argument in section 10
stands in for a measurement; the plan lists this as an open point.
