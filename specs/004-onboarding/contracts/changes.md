# Contract: Rules, the one change and the reads (Phase 4)

The pure rules, how a task is marked done, and what each read returns. Covers spec FR-001 to
FR-029 and FR-035 to FR-047. Table details are in `data-model.md`. Screen words are in
`contracts/routes.md`.

Everything in the change contracts of 002 and 003 still holds: `saveChange`, `WriteTx`, the
`saved` / `no_change` / `refused` results, `LogEntry`, `isCalendarDate`, `addDays`,
`grantedEmployeeId`, `employeeTarget`, `leaveRequestTarget`, `approveLeave`, `getLeaveOverview`,
`listPendingForApprover`, and the two coverage tests.

As built (sync check): `saveChange` calls `assertGrant(grant, grant.action)` before it opens the
transaction, so a grant `authorize()` did not make never reaches `work` (002 amendment B4).
`LogEntry` lives in `lib/domain/change-log.ts`. `addDays` throws on text that is not a real date.
The UUID check is `UUID_PATTERN` in `lib/domain/sign-in.ts`.

All dates are `YYYY-MM-DD` text. Moments are ISO text (`2026-12-04T09:30:00.000Z`).

Module 006 added two task changes to `lib/domain/onboarding.ts`: undoing a mark, and the
contact-details task done by the contact form. The spec's "Changed later, in 006" lists them.

**Reopen (006 Story 12 check 17; owner, 5 Dec 2026).** Two more, each written under the people
lock with its log row in one transaction:

```ts
decideReopenTask(task, hire, ctx: { doerId: string; doerIsHr: boolean })
  → TaskRefusal | { ok: true; log: LogEntry }          // action "onboarding.reopen_task"
decideUndoReopen(task, hire, latest: LatestChecklistChange | null, ctx: { doerId: string })
  → TaskRefusal | { ok: true; set: { doneBy: string; doneAt: string }; log: LogEntry }  // "onboarding.undo_reopen"
```

- Reopen, first refusal wins: no task → `task_not_found`; open → `task_open`; the contact-details
  task → `contact_task`; the doer is neither the person who marked it nor an HR Admin →
  `reopen_not_allowed`; the person is Exited → `hire_exited`; Active (the checklist is finished)
  → `checklist_finished`. Otherwise `done_by` and `done_at` become null; the log has them in
  `before` and nulls in `after`. The status never changes.
- Undo of a reopen: no task → `task_not_found`; done → `task_already_done`; Exited →
  `hire_exited`; the newest log row about the checklist is not this doer's `onboarding.reopen_task`
  of this task, or its `before` has no `done_by` and `done_at` → `reopen_changed`; the person is
  not Onboarding → `hire_not_onboarding`. Otherwise `done_by` and `done_at` go back to the
  `before` of that row. A checklist being reopened has another open task, so this never finishes
  it.
- Activity log: "<who> reopened “<task>” for <new hire>" and "<who> marked “<task>” done again for
  <new hire>".

## 1. Pure rules

All in `lib/domain/`, with no database, clock or network. Tests are written first and seen to
fail (Principle III).

### `onboarding.ts`

```ts
type ChecklistRow = { id: string; title: string; owner: OnboardingOwner; sortOrder: number;
                      dueDate: string; doneBy: string | null; doneAt: string | null };
type Progress = { total: number; done: number; percent: number | null; overdue: number;
                  nextTask: ChecklistRow | null };

isOverdue(task: { dueDate: string; doneBy: string | null }, today: string): boolean
progress(tasks: ChecklistRow[], today: string): Progress
sortOpenTasks<T extends { dueDate: string; sortOrder: number; hireName: string }>(rows: T[]): T[]

type TaskRefusal = { ok: false; formError: OnboardingMessageKey; details?: { fullName?: string } };

decideCompleteTask(
  task: { id: string; employeeId: string; doneBy: string | null } | null,
  hire: { id: string; fullName: string; status: EmployeeStatus } | null,
  hireTasks: { id: string; doneBy: string | null }[],
  ctx: { doerId: string; now: string },
) → TaskRefusal | { ok: true; set: { doneBy: string; doneAt: string }; becomesActive: boolean; log: LogEntry }
```

`OnboardingMessageKey` is `task_not_found`, `task_already_done`, `hire_exited`,
`hire_not_onboarding` or `no_access`. The type is exported from `lib/domain/onboarding.ts` when
the file is made (T008), and `components/onboarding/text.ts` imports it: the key list is written
once (002 amendment B2).

- A task is **done** when `doneBy` is not null, and **open** otherwise.
- `isOverdue`: open and `dueDate < today` (text compare). Due today is not overdue. A done task is
  never overdue.
- `progress`:
  - `total` and `done` are counts. `overdue` counts the tasks for which `isOverdue` is true.
  - `percent`: null when `total` is 0; 100 when `done === total`; otherwise
    `Math.min(99, Math.round(done / total * 100))`.
  - `nextTask`: the open task with the earliest `dueDate`, then the lowest `sortOrder`. Null when
    no task is open.
  - It does not change `tasks`.
- `sortOpenTasks`: a new list ordered by `dueDate`, then `sortOrder`, then `hireName`.
- `decideCompleteTask`, in order:
  1. `task` null or `hire` null → `task_not_found`.
  2. `task.doneBy` is not null → `task_already_done`.
  3. `hire.status` is `exited` → `hire_exited`, with `details.fullName`.
  4. `hire.status` is not `onboarding` → `hire_not_onboarding`.
  5. Otherwise ok. `set` = `{ doneBy: ctx.doerId, doneAt: ctx.now }`. `becomesActive` is true when
     every item of `hireTasks` other than this task has `doneBy` set. A checklist of one task
     gives true.
  6. The log entry: `action: 'onboarding.complete_task'`, `entityType: 'onboarding_task'`,
     `entityId: task.id`, `before: { done_by: null, done_at: null }`, `after: { done_by, done_at
     }`. When `becomesActive`, `before` also holds `employee_status: 'onboarding'` and `after`
     holds `employee_status: 'active'`.

It never reads the clock: `now` and `doerId` are passed in. It does not check who the doer is;
the guard did (`contracts/permissions.md`).

**Required tests** (`onboarding.test.ts`), with `today = '2026-12-04'` and a hand-made checklist
of 8 tasks:

- `isOverdue`: open and due `2026-12-03` → true; due `2026-12-04` → false; due `2026-12-05` →
  false; done and due `2026-11-01` → false.
- `progress` percent: 0 of 8 → 0; 1 of 8 → 13; 4 of 8 → 50; 5 of 8 → 63; 7 of 8 → 88; 8 of 8 →
  100; 199 of 200 → 99, not 100; no tasks → null with `total` 0 and `nextTask` null.
- `progress` overdue: two open tasks due before today and one due today → 2; a done task with a
  past due date is not counted.
- `progress` next task: the earliest open due date wins; two open tasks with the same due date →
  the lower `sortOrder`; an overdue open task is the next task; every task done → null; the input
  list is not changed.
- `sortOpenTasks`: by due date; then by `sortOrder`; then by `hireName`; the input is not
  changed.
- `decideCompleteTask`: task null → `task_not_found`; hire null → `task_not_found`; a done task →
  `task_already_done`; a done task of an Exited hire → `task_already_done`; an open task of an
  Exited hire → `hire_exited` with the full name; an open task of an Active hire →
  `hire_not_onboarding`; an open task with two other tasks still open → ok, `becomesActive` false,
  the log has no `employee_status`; **the one before the last** (one other task open) →
  `becomesActive` false; **the last open task** → `becomesActive` true and the log holds
  `employee_status` `onboarding` → `active`; a checklist of one task → true; `set` holds the
  doer and `now` from `ctx`; **two completions in a row: the second-to-last decided with the
  list as it is → false; the last decided with a list where the first is now done → true**.

### `home.ts`

```ts
weekOf(today: string): { start: string; end: string }
offThisWeek<T extends { startDate: string; endDate: string; status: LeaveRequestStatus; fullName: string }>(
  rows: T[], week: { start: string; end: string }): T[]
headcount(departments: { id: string; name: string }[],
          counts: { departmentId: string; status: EmployeeStatus; count: number }[])
  → { total: number; largest: number; rows: { departmentId: string; name: string; count: number }[] }
```

- `weekOf`: `start` is the Monday on or before `today`; `end` is the Sunday six days later. The
  weekday is worked out in UTC from the date text, with 002's `addDays`.
- `offThisWeek`: keeps rows whose status is `approved` and which share at least one date with the
  week (`startDate <= week.end` and `endDate >= week.start`). Order: `startDate`, then
  `fullName`. One row per request, so a person with two requests appears twice.
- `headcount`: one row per department, with the sum of its counts whose status is not `exited`. A
  department with no count gets 0. Order: `count` high to low, then `name`. `total` is the sum of
  the rows. `largest` is the highest `count` (0 for an empty company). Counts for a department id
  that is not in `departments` are ignored.

**Required tests** (`home.test.ts`). 30 November 2026 is a Monday; 6 December 2026 is a Sunday.

- `weekOf`: `2026-12-04` (Friday) → `2026-11-30` to `2026-12-06`; `2026-11-30` (Monday) → the
  same week; `2026-12-06` (Sunday) → the same week; `2026-12-07` → `2026-12-07` to `2026-12-13`;
  across New Year: `2027-01-01` (Friday) → `2026-12-28` to `2027-01-03`.
- `offThisWeek`, for the week of 30 November: leave that ends on Monday 30 November → kept; leave
  that starts on Sunday 6 December → kept; leave that ends on Sunday 29 November → dropped; leave
  that starts on Monday 7 December → dropped; leave from 23 November to 11 December (covers the
  week) → kept; one day inside the week → kept; a half day → kept; `pending`, `rejected` and
  `cancelled` leave inside the week → dropped; two requests of one person → both kept; order by
  start date, then name; the input is not changed.
- `headcount`: three departments with 5, 12 and 5 people → 12 first, then the two fives by name;
  `total` 22, `largest` 12; Exited people are left out (a department with 3 Active, 1 Onboarding
  and 2 Exited → 4); a department with nobody → 0 and still listed; a department with only Exited
  people → 0; an unknown department id is ignored; no departments → `total` 0, `largest` 0, no
  rows.

### `activity.ts`

```ts
LOG_KINDS: readonly string[]
type LogFilters = { actorId: string | null; kind: string | null; from: string | null; to: string | null; page: number };
parseLogFilters(raw: Record<string, string | string[] | undefined>): LogFilters
type LogRow = …; type LogNames = …   // written out in section 3
```

`LogRow` and `LogNames` are exported from this file. `lib/data/activity.ts` and
`components/activity/describe.ts` both import them, so neither imports the other.

- `LOG_KINDS` is every action that is ever written to the log, in this order:
  `employee.create`, `employee.edit`, `employee.exit`, `employee.edit_own_contact`,
  `leave.apply`, `leave.approve`, `leave.reject`, `leave.cancel`, `leave_type.create`,
  `leave_type.edit`, `leave_allocation.set`, `holiday.create`, `holiday.edit`, `holiday.delete`,
  `onboarding.complete_task`.
- `parseLogFilters` reads `actor`, `kind`, `from`, `to` and `page`. An array gives its first
  item. Values are trimmed.
  - `actorId`: the value when `UUID_PATTERN` (`lib/domain/sign-in.ts`) matches; otherwise null.
  - `kind`: the value when it is in `LOG_KINDS`; otherwise null.
  - `from`, `to`: the value when `isCalendarDate` says yes; otherwise null. `from` after `to` is
    kept as it is: the list is then empty.
  - `page`: the value when it is digits only and from 1 to 10000; otherwise 1.
- It never throws.

**Required tests** (`activity.test.ts`):

- `LOG_KINDS` has exactly the 15 actions above, with no repeats.
- An empty object → all null and page 1.
- A UUID actor → kept; `abc`, `''` and `' '` → null; a UUID with spaces around it → trimmed and
  kept.
- `leave.approve` → kept; `leave.view`, `section.view` and `DROP TABLE` → null.
- `2026-12-04` → kept; `2026-02-30`, `04/12/2026` and `tomorrow` → null; from `2026-12-05` with
  to `2026-12-01` → both kept.
- `page`: `2` → 2; `0`, `-1`, `1.5`, `abc`, `10001` → 1; an array `['3', '9']` → 3.

**Coverage test** (`tests/log-kinds.test.ts`): reads every `.ts` file under `lib/domain/` that is
not a test file, finds every `action: '<a>.<b>'` or `action: "<a>.<b>"`, and fails, naming the
file and the action, if one is not in `LOG_KINDS`. As built, the 14 actions of phases 2 and 3
are written that way in `people-decisions.ts`, `leave-decisions.ts` and `leave-settings.ts`.

The other half, that every item of `LOG_KINDS` has a label that is not the fallback, is a test
in `components/activity/text.test.ts` (T031). It is not in this file, so this file is green as
soon as `LOG_KINDS` exists and a rule batch can end on a green `npm test`.

## 2. The change function

### `lib/data/onboarding-changes.ts` (imports `server-only`)

```ts
type CompleteResult = { ok: true; becameActive: boolean } | TaskRefusal;
completeTask(grant: Grant, now: string): Promise<CompleteResult>
```

Grant: `onboarding.complete_task`. It has **no task id and no employee id parameter**. The doer
is `grant.user.id`. Steps, all inside one `saveChange` call:

1. `grantedTaskId(grant, 'onboarding.complete_task')`. This throws for a wrong grant, before any
   query. `saveChange` then checks the grant again before it opens the transaction.
2. Lock: `select pg_advisory_xact_lock(7002)` through `tx`. This is 002's people lock (research
   5).
3. Load through `tx`:
   - the task: `id`, `employee_id`, `done_by` from `onboarding_tasks where id = … and employee_id
     is not null`;
   - the new hire: `id`, `full_name`, `status` from `employees`, when the task was found;
   - every task of that new hire: `id`, `done_by`.
4. `decideCompleteTask(task, hire, hireTasks, { doerId: grant.user.id, now })`.
5. A refusal → `refused` with it.
6. Otherwise write, through `tx`:
   - `update onboarding_tasks set done_by = …, done_at = … where id = … and done_by is null`;
   - when `becomesActive`: `update employees set status = 'active', updated_at = now() where id
     = … and status = 'onboarding'`.
7. Return `saved` with the decide function's log entry and `{ ok: true, becameActive }`.

It never inserts into `onboarding_tasks` and never reads a template row.

`now` comes from the caller: `new Date().toISOString()`.

**One query at a time.** Every query in steps 2 to 6 runs on `tx` and is awaited before the next
one starts: the lock, the task, the new hire, the new hire's tasks, the task update, the status
update. No `Promise.all`, no array of queries, no query left un-awaited. `max_pipeline: 1` in
`lib/data/db.ts` is not applied inside a transaction, and two queries started together on `tx`
can hang on the pooler (002 parking lot, last line; 003 research 6). `query_timeout: 10` covers
every query, the wait for the lock included: a completion that waits more than 10 seconds fails
as a whole and saves nothing.

**An update that changes no row** is not checked for. The people lock is held from before the
read to the commit, so `done_by` and the status can't change in between; the two `where`
conditions are a backstop (the same answer as 003 amendment C1, Q10).

**Grants in tests.** Every test that needs a grant gets it from `authorize()`, as
`lib/data/leave-changes.test.ts` does: mock `@/lib/auth/session`, `@/lib/data/employees`,
`@/lib/data/onboarding-facts` (`getOnboardingTaskFacts`), `next/navigation` and React's `cache`;
make the target with `onboardingTaskTarget()`; call `authorize('onboarding.complete_task',
target)`. For the cases the real `can()` never allows (an `onboarding.complete_task` grant with
an `employee` or `leave_request` target), wrap `can` in a mock for that test, as that file does.
A cast object or a copy is refused by `assertGrant`, `grantedTaskId` and `saveChange`.

**Required tests** (`lib/data/onboarding-changes.test.ts`, with `@/lib/data/db` mocked by 002's
fake transaction in `tests/helpers/fake-tx.ts`; grants as "Grants in tests" above):

- A grant for another action throws before any query. A grant whose target is an `employee` or a
  `leave_request` throws. A grant forged with a cast, and a copy of a real grant, throw before
  any query and `begin` is never called.
- The lock `pg_advisory_xact_lock(7002)` is the first query. Every query ran through the
  transaction's handle, none through the shared client. No query starts while another is still
  waiting (the counter in `lib/data/leave-changes.test.ts` shows how to test this).
- The task loaded and updated is the grant's `taskId`. `done_by` is `grant.user.id`.
- A refusal (`task_already_done`, `hire_exited`) runs no `update` and writes no log row.
- A task that is not the last: one `update onboarding_tasks`, no `update employees`, and exactly
  one `activity_log` insert through the same handle. The result has `becameActive` false.
- The last task: one `update onboarding_tasks`, one `update employees` that sets `status` to
  `active`, and exactly one `activity_log` insert, whose `after` holds `employee_status`
  `active`. All three use the same handle. The result has `becameActive` true.
- Two completions one after the other for the last two tasks: the second, given rows that show
  the first as done, sets the status to `active`.
- The function runs no `insert into onboarding_tasks`.
- An unknown task (no row) → `task_not_found`, no write.

## 3. Read functions

Each imports `server-only` and takes a grant first. A function about one person takes **no id**:
it reads it from the grant.

**How values are read** (as built in `lib/data/leave.ts` and `lib/data/people.ts`):

- A calendar date is read as text: `due_date::text`, `join_date::text`, `start_date::text`,
  `end_date::text`. Without the cast the driver gives a `Date` object, and the rules compare
  dates as `YYYY-MM-DD` text.
- A moment (`done_at`, `created_at`) comes from the driver as a `Date`. The read returns
  `.toISOString()`, so `doneAt` and `createdAt` are ISO text, as the types say.
- A `count(*)` comes back as text. The read turns it into a number.
- These reads use the shared `sql` client, outside any transaction. Reads that do not depend on
  each other may start together (`Promise.all`); the client queues them, one at a time on each of
  its five connections.

### `lib/data/onboarding.ts`

| Function | Grant | Returns |
|---|---|---|
| `listNewHires(grant, today)` | `onboarding.list` | One row per person whose status is `onboarding` and whom `filterNewHires(grant.user, rows)` keeps: `employeeId`, `fullName`, `managerId`, `managerName` or null, `joinDate`, and `progress` (from `progress()`). Order: `joinDate`, then `fullName` |
| `getChecklist(grant, today)` | `onboarding.view` | For `grantedEmployeeId(grant, 'onboarding.view')`: `person` (`id`, `fullName`, `joinDate`, `status`, `managerId`), `tasks` (each `ChecklistRow` plus `doneByName` or null, `overdue`, and `taskId`, `employeeId`, `managerId` for the filter), in `sortOrder`, and `progress` |
| `listMyTasks(grant, today)` | `onboarding.list_my_tasks` | The open checklist tasks of people whose status is `onboarding`, passed through `filterCompletable(grant.user, rows)` and then `sortOpenTasks`: `taskId`, `title`, `owner`, `employeeId`, `hireName`, `dueDate`, `overdue`, and `own` (the new hire is the signed-in person) |

- `listNewHires` runs two queries: the people, and the tasks of those people. It works out
  `progress` in code. With no people it skips the second query.
- Every query here says `employee_id is not null`, or joins on an employee. No template row is
  read.
- None of these returns phone, emergency contact or email.

### `lib/data/onboarding-facts.ts`

`getOnboardingTaskFacts(id)` → `{ taskId, owner, employeeId, managerId, hireStatus }` or null
((E2) `hireStatus` is the new hire's `employees.status`, from the same join). One query:
`onboarding_tasks` joined to `employees` on the new hire, `where employee_id is not null`. No
grant. Only the guard calls it (`contracts/permissions.md`).

### `lib/data/home.ts`

| Function | Grant | Returns |
|---|---|---|
| `listOffThisWeek(grant, today)` | `leave.list_off_week` | `weekOf(today)`; the `approved` requests of people who are not Exited with `start_date <= week.end and end_date >= week.start`, each with `employeeId`, `managerId`, `fullName`, `startDate`, `endDate`, `halfDay`, `status`; passed through `filterOffWeek(grant.user, rows)`, then `offThisWeek(rows, week)` |
| `getHeadcount(grant)` | `home.view_company` | `headcount(departments, counts)`: the departments (`id`, `name`) and one grouped query on `employees` (`department_id`, `status`, `count(*)`) |

Neither returns a leave type, a reason, phone, emergency contact or email.

`getHeadcount` counts the same people as the directory's opening view (002 amendment B12,
`listDepartmentCounts` in `lib/data/people.ts`: Onboarding and Active, by department). It does
not call that function, which demands an `employee.list` grant; a read is opened by a grant for
its own action (002 research 1). The two must give the same numbers, and the walkthrough
compares them: 147 people with the sample company.

The other four parts of Home use reads that already exist:

| Part | Read |
|---|---|
| My leave balances; My leave requests | 003's `getLeaveOverview(grant, thisYear)`: `cards`, and the first 5 of `requests`. `thisYear` is a number, `yearOf(today)`. Both parts call `loadOverview` in `app/(app)/_home/overview.ts`, which wraps the read in React's `cache`, so it runs once for one page load. Nothing is kept between loads |
| My tasks | `listMyTasks` |
| Waiting for your approval | 003's `listPendingForApprover(grant)`: the first 5 rows, and the length of the whole list. Each row has `requestId`, `employeeId`, `fullName`, `typeName`, `startDate`, `endDate`, `halfDay`, `workingDays` and `available` (null means no limit); it leaves out Exited requesters |
| Onboarding in progress | `listNewHires` |

### `lib/data/activity.ts`

The two types below are written in `lib/domain/activity.ts` and imported here.

```ts
type LogRow = { id: string; actorId: string; action: string; entityType: string; entityId: string;
                before: Record<string, unknown> | null; after: Record<string, unknown> | null;
                createdAt: string };
type LogNames = {
  employees: Record<string, string>;       // id → full name
  departments: Record<string, string>;     // id → name
  leaveTypes: Record<string, string>;      // id → name
  requests: Record<string, { employeeId: string; startDate: string; endDate: string; halfDay: boolean }>;
  tasks: Record<string, { title: string; employeeId: string }>;
};
```

| Function | Grant | Returns |
|---|---|---|
| `listActivity(grant, filters, timeZone)` | `activity_log.view` | `{ rows: LogRow[]; names: LogNames; hasOlder: boolean }` |
| `listLogActors(grant)` | `activity_log.view` | The people who appear as `actor_id` in the log: `id`, `fullName`, by name |

`listActivity`:

1. Selects from `activity_log`, with one condition per filter that is not null:
   - `actor_id = filters.actorId`;
   - `action = filters.kind`;
   - `created_at >= (filters.from)::date::timestamp at time zone <timeZone>`;
   - `created_at < ((filters.to)::date + 1)::timestamp at time zone <timeZone>`.
   Order `created_at desc, id desc`. `limit 51 offset (filters.page − 1) × 50`.
2. `hasOlder` is true when 51 rows came back. `rows` is the first 50.
3. Collects the ids the 50 rows mention: every `actorId`; every `entityId` by `entityType`
   (`employee`, `leave_request`, `leave_type`, `onboarding_task`; for `leave_allocation` the part
   of `entityId` before the `:`); and the values of the keys `manager_id`, `employee_id`,
   `decided_by`, `done_by`, `department_id` and `leave_type_id` in `before` and `after`. Only
   values with the shape of a UUID are used.
4. Loads `names` with at most five more reads: employees by id (`id`, `full_name`); every
   department; every leave type; the leave requests by id; the checklist tasks by id. The
   requesters of those requests and the new hires of those tasks are added to the employee read.
   The reads run outside a transaction; those that do not wait on another may start together.
   Request dates are read as `::text`. `createdAt` is ISO text.
5. Every value goes into the query as a parameter. No filter value is put into the SQL text.

Neither function writes anything. Nothing in the app updates or deletes an `activity_log` row
(spec FR-042).

No tests are required for the read functions beyond `tests/target-source.test.ts`. Their maths
is in the tested pure functions, and the browser tasks check what they return.

## 4. Turning a log row into words

**Lives in**: `components/activity/describe.ts`. No `"use client"`, no imports from `lib/data` or
`lib/auth`. Pure, with a test file. It uses the labels in `components/activity/text.ts` and the
date formatters in 003's `components/leave/text.ts`.

```ts
type Described = { id: string; when: string; who: string; what: string; about: string;
                   changes: { label: string; before: string | null; after: string | null }[] };
describeEntry(row: LogRow, names: LogNames, timeZone: string): Described
```

- `when`: `row.createdAt` as a date and time in `timeZone` ("4 December 2026, 14:05").
- `who`: the actor's full name, or "Unknown person".
- `what`: `logKindLabel(row.action)`.
- `about`, by `entityType` (`contracts/routes.md`, "About"). A record that can't be found gives
  the fallback there. A holiday is named from `after.name`, else `before.name`.
- `changes`: one item per key of `after`, in that order, then one per key of `before` that
  `after` does not have; leaving out the hidden keys. When one side is null (a create or a
  removal) the keys are the other side's.
  - A key on both sides with different values: `before` and `after` both set.
  - A key on both sides with the same value: one value, in `after`, with `before` null. It names
    what the entry is about and is not a change.
  - A key only in `after`: `before` null. A key only in `before`: `after` null.
  - Labels and value formats are in `contracts/routes.md` ("Field labels", "Values").

  This follows the rows as built. Edits store only the changed keys on both sides. But
  `leave_allocation.set` stores `before: { leave_type_id, year, previous }` and `after: {
  leave_type_id, year, days, people_changed }`: `previous` is in `before` only, and the leave
  type and year are the same on both sides (`lib/domain/leave-settings.ts`). Its lines read
  "Leave type: Annual", "Year: 2027", "Days: 20", "People changed: 147", "Before: 140 people had
  18 days; 7 people had no days set".

**Required tests** (`components/activity/describe.test.ts`), with hand-made rows and names:

- An edit of a job title → `what` "Edited an employee", `about` the person's name, one change
  "Job title" with both values.
- An add → every change has `before` null; `id` is not in the list; `manager_id` shows the
  manager's name; `department_id` shows the department's name; `checklist_tasks` shows "8".
- A manager changed to nobody → `after` "No manager".
- An approval → `what` "Approved leave"; `about` "<full name>'s leave, <dates>"; "Status" shows
  "Pending" then "Approved"; "Decided by" shows a name.
- "Set days for everyone", with the row as 003 writes it → `about` "<leave type>, <year>";
  "Leave type" and "Year" each show one value, not "x → x"; "Days" and "People changed" show
  their value; `previous`, which is in `before` only, shows as "Before: …" in the words of
  `contracts/routes.md`.
- A removed holiday → `about` is the name from `before`; every change has `after` null.
- A completed task that was not the last → `about` "<title>, for <full name>"; changes "Done by"
  and "Done at". The last task → also "Status" from "Onboarding" to "Active".
- A leave type edit of `is_active` → "Active" then "Off"; `days_per_year` to null → "No limit".
- An actor, a manager id and a request id that are not in `names` → the three fallback texts, and
  no id appears anywhere in the result.
- An unknown action → the fallback label. An unknown key → a label made from the key (underscores
  to spaces, first letter in upper case), and the value as text.
- `when` uses the time zone passed in: `2026-12-04T20:00:00.000Z` in `Asia/Kolkata` is "5
  December 2026, 01:30".
