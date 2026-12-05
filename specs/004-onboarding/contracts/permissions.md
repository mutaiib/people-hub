# Contract: `can()` and guard additions for Onboarding and oversight (Phase 4)

**Adds to**: the permission contracts of 001, 002 and 003. Everything there still holds: the
inputs, the order of checks (Exited → no; unknown action → no; then the row), and the 18 actions.
**Lives in**: `lib/domain/permissions.ts` (pure), `lib/types.ts` (`ACTIONS`, `Target`) and
`lib/auth/guard.ts`.
**Source of truth**: PRD §5, OB-2, OB-3, DA-1, DA-2, spec FR-031.
**Later**: module 006 added `home.view_changes` for "What's changed" on Home, then removed it
with that card (DA-1, red line of 5 Dec 2026). The task rules below are unchanged.

## Terms (from 001)

**Self**: `target.employeeId === user.id`. **Direct report**: `target.managerId === user.id`.
Anyone else, including a report's report, is "someone else".

## Changed rule: `onboarding.complete_task`

Target kind `onboarding_task`. First match wins. Case 4 is new (spec Clarifications, Q2); the
others are 001's, unchanged.

1. Task owner is `new_hire` and the new hire is the user → **yes**, for any role.
2. Task owner is `hr` or `it` and the user is an HR Admin → **yes**.
3. Task owner is `manager`, the new hire is the user's direct report, and the user is a Manager
   or an HR Admin → **yes**.
4. Task owner is `manager`, the new hire has no manager (`managerId` is null), and the user is an
   HR Admin → **yes**.
5. Otherwise → **no**.

Case 4 has no "never self" exception. An HR Admin who is a new hire with no manager may mark
their own Manager tasks (plan, Open Points).

## Unchanged actions this phase uses

| Action | Target | HR Admin | Manager | Employee | Used for |
|---|---|---|---|---|---|
| `activity_log.view` | none | Yes | No | No | The Activity log screen |
| `leave.view` | employee | All | Self and direct reports | Self | "My leave balances" and "My leave requests" on Home (self) |
| `leave.list_pending` | none | Yes | Yes | No | "Waiting for your approval" on Home |
| `leave.approve` | leave_request | All, never self | Direct reports, never self | No | "Approve" on Home |
| `section.view` | section | as 001 | as 001 | as 001 | `/`, `/onboarding`, `/activity-log` |

## New actions

| Action | Target | HR Admin | Manager | Employee | Source |
|---|---|---|---|---|---|
| `onboarding.list` | none | Yes | Yes | No | OB-2; spec FR-005 |
| `onboarding.view` | employee | Anyone | Self and direct reports | Self only | OB-2, OB-3; spec FR-031 |
| `onboarding.list_my_tasks` | none | Yes | Yes | Yes | DA-1; spec FR-021 |
| `leave.list_off_week` | none | Yes | Yes | No | DA-1; spec FR-025 |
| `leave.view_off_week` | employee | Anyone | Direct reports only | No | DA-1, §5; spec FR-025 |
| `home.view_company` | none | Yes | No | No | DA-1; spec FR-026, FR-028 |

They go in `ACTIONS` in this order, right before `activity_log.view`: `onboarding.list`,
`onboarding.view`, `onboarding.list_my_tasks`, `leave.list_off_week`, `leave.view_off_week`,
`home.view_company`. That makes 24 actions.

Notes:

- `onboarding.list` answers "may I open the list of new hires?". Which rows the list holds is
  decided per row by `onboarding.view` (`filterNewHires` below).
- `onboarding.view` has the same shape as `leave.view`. `can()` does not read the target's
  status. Whether the page shows buttons is a rule, not a permission. For an Exited person the
  guard has already taken the manager out of the target: see "Exited people" below.
- `onboarding.list_my_tasks` opens "My tasks". Which rows it holds is decided per row by
  `onboarding.complete_task` (`filterCompletable`).
- `leave.view_off_week`: a Manager gets **no** for themselves. "Off this week" is about the team.
  An HR Admin gets yes for anyone, themselves included.
- `home.view_company` opens the two HR parts of Home. "Onboarding in progress" then reads with an
  `onboarding.list` grant.
- An Exited **user** gets no for all of these (001, order of checks).

## New action: `onboarding.reopen_task` (006 Story 12 check 17; owner, 5 Dec 2026)

Target kind `onboarding_task`. An HR Admin → **yes**, for any task. Anyone else → the same answer
as `onboarding.complete_task`. Who marked the task done is not part of the target, so the rule
"only the person who marked it, or an HR Admin" is `decideReopenTask` (`contracts/changes.md`).
Undo of a reopen asks the same action. An Exited user gets no (001, order of checks).

## Change to the `onboarding_task` target

```ts
| { kind: "onboarding_task"; taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null }
```

- `taskId` is new. `can()` does not read it. It is there so a grant names the one task it was
  given for.
- `employeeId` is the new hire. `managerId` is that person's manager at the moment the target is
  made.

## Exited people

Found by the sync check against 003 as built. `can()` does not change.

- 003 changed `employeeTarget()`: an Exited person gets `managerId: null`, because an Exited
  person is no one's direct report (002 amendment B3; 003 `contracts/permissions.md`, "Exited
  people"). They keep `manager_id` in the database.
- So for an Exited person: an HR Admin still gets `onboarding.view` (yes for anyone); their
  former Manager gets **no** and sees "You don't have access to this" at `/onboarding/<id>`. The
  profile link is hidden anyway, because it shows only for status Onboarding.
- An Exited person is never in the three lists: `listNewHires` and `listMyTasks` read people
  whose status is `onboarding`, and `listOffThisWeek` leaves Exited people out. So the filters
  never see one.
- (E2) `onboardingTaskTarget()` does the same, exactly as 003's `leaveRequestTarget()` does as
  built (003 amendment C3). `getOnboardingTaskFacts(id)` also returns the new hire's status, as
  `hireStatus`. `onboardingTaskTarget()` returns `managerId: null` when that status is `exited`.
  Nothing else in it changes: the target keeps its five fields and holds no status. `can()` does
  not change.
- Effect: a former Manager is refused both the page and the action, like anyone without the
  right. "Mark as done" on an Exited former report's task returns the `no_access` form error. It
  shows no name. Nothing is saved and no log row is written.
- An HR Admin still passes the guard for an Exited new hire's `hr` and `it` tasks, and now for
  their `manager` tasks too, because the target has no manager. The rule then refuses each one
  with the plain message `hire_exited` (`decideCompleteTask` step 3), read under the people lock.
  An HR Admin may open that checklist anyway, so the name in the message tells them nothing new.
- Why: least privilege, and one way for all three targets. Before E2 this contract said the
  manager was kept "as `leaveRequestTarget()` does". That was true only before C3. As built, a
  former Manager who posted the action by hand got `hire_exited`, which holds the first name
  (batch 01 and 02 finding F1; batch 06 question 2).
- The change is one `[Rule]` task, test first, on Opus: T042a, at the start of batch 08.
- The permission (who the manager is) is read by the guard at the moment of the click, before
  the lock. The rule (still open, still Onboarding) is read under the lock. This is the same
  split as 003's approve, and it is what the spec's edge case "Manager changed during
  onboarding" asks for.

## Guard additions (`lib/auth/guard.ts`)

### `onboardingTaskTarget(taskId: string)`

1. Calls `requireUser()`.
2. Returns null if `taskId` is not a UUID (`UUID_PATTERN` in `lib/domain/sign-in.ts`, the one
   pattern the other two targets use).
3. Calls `getOnboardingTaskFacts(taskId)` (`lib/data/onboarding-facts.ts`, no grant, guard only).
   It returns `{ taskId, owner, employeeId, managerId, hireStatus }`, or null when there is no
   such task or the row is a template row (no `employee_id`). (E2 added `hireStatus`, the new
   hire's status.)
4. Otherwise returns `{ kind: 'onboarding_task', taskId, owner, employeeId, managerId }`, with
   every id **as stored**, taken from the facts and never from the text that was typed (002
   amendment B1). (E2) `managerId` is null when `hireStatus` is `exited` ("Exited people"
   above). The status itself is not put in the target.

It never calls `can()`. The caller passes the target to `authorize()`.

### `grantedTaskId(grant, ...allowedActions): string`

Calls `assertGrant(grant, ...allowedActions)` first, as `grantedEmployeeId` and
`grantedLeaveRequestId` do: a grant that `authorize()` did not make (a cast object, or a copy of
a real grant) throws, and so does a grant for another action. Then it throws unless the grant's
target has kind `onboarding_task`. Returns `grant.target.taskId`.

### The three filters

```ts
function filterNewHires<T extends { employeeId: string; managerId: string | null }>(user: CurrentUser, rows: T[]): T[];
function filterCompletable<T extends { taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null }>(user: CurrentUser, rows: T[]): T[];
function filterOffWeek<T extends { employeeId: string; managerId: string | null }>(user: CurrentUser, rows: T[]): T[];
```

| Filter | Keeps the rows for which |
|---|---|
| `filterNewHires` | `can(user, 'onboarding.view', { kind: 'employee', employeeId, managerId })` |
| `filterCompletable` | `can(user, 'onboarding.complete_task', { kind: 'onboarding_task', taskId, owner, employeeId, managerId })` |
| `filterOffWeek` | `can(user, 'leave.view_off_week', { kind: 'employee', employeeId, managerId })` |

Each is pure and keeps the order of `rows`.

### Rules

- A target of kind `onboarding_task` is made only in `lib/auth/guard.ts`. Pages, actions and data
  functions never write `{ kind: 'onboarding_task', … }` by hand.
- A function in `lib/data/` that reads one person's checklist has no employee id parameter. The
  id comes only from 002's `grantedEmployeeId`.
- `completeTask` has no task id parameter. The id comes only from `grantedTaskId`.
- `getOnboardingTaskFacts` is the sixth grant-free read (research 2). Only `lib/auth/guard.ts`
  imports it. The comment at the top of `lib/data/employees.ts` says "the list stays at five"
  today; T006 changes it to six and adds this function.
- Do not write the words `kind: "onboarding_task"`, `kind: "employee"` or `kind:
  "leave_request"` in a type outside the guard either. The coverage test reads the file's text.
- (E1) `lib/types.ts` exports `type OnboardingTaskTarget = Extract<Target, { kind:
  "onboarding_task" }>`. `canCompleteTask` in `lib/domain/permissions.ts` takes that type as its
  `task` parameter. Any other file that needs the type imports it by name. The check stays
  strict: it still fails on the words anywhere outside `lib/auth/guard.ts` and `lib/types.ts`,
  and it skips no other file.

## Which screen asks for which action

| Screen or action | Guard calls |
|---|---|
| Home `/` | `section.view` `home`; then one call per part (next rows) |
| Home: balances and requests | `employeeTarget(user.id)` and `leave.view` |
| Home: My tasks | `onboarding.list_my_tasks` |
| Home: Waiting for your approval | `leave.list_pending` |
| Home: "Approve" action | `leaveRequestTarget(id)` and `leave.approve` |
| Home: Off this week | `leave.list_off_week` |
| Home: Headcount by department | `home.view_company` |
| Home: Onboarding in progress | `home.view_company`, then `onboarding.list` |
| Onboarding `/onboarding` | `section.view` `onboarding`; own checklist: `employeeTarget(user.id)` and `onboarding.view`; the list: `onboarding.list` |
| A checklist `/onboarding/[id]` | `employeeTarget(id)` and `onboarding.view`; the buttons: `filterCompletable` |
| "Mark as done" action | `onboardingTaskTarget(taskId)` and `onboarding.complete_task` |
| "View onboarding checklist" link on a profile | `onboarding.view`, with the profile's target |
| Activity log `/activity-log` | `section.view` `activity_log`; then `activity_log.view` |

A part, button or link shows only when the guard says yes for it. The action behind a button
asks again. `user.id` comes from `requireUser()`, never from the address or a form.

## Required tests

Write them first and see them fail (Principle III).

**`lib/domain/permissions.test.ts`**

- Every existing `onboarding_task` target in the file gains a `taskId`. No expected answer
  changes.
- Add the six new actions to the data table. 001's completeness test fails until every role has a
  row for each. Rows, each for HR Admin, Manager and Employee:
  - `onboarding.list`, `onboarding.list_my_tasks`, `leave.list_off_week`, `home.view_company`
    (target `none`): the answers in the table above.
  - `onboarding.view` and `leave.view_off_week` (target `employee`): self, a direct report, a
    report's report, someone else.
  - An Exited user of each role → no for all six.
- `onboarding.complete_task`, every owner (`hr`, `it`, `manager`, `new_hire`) against every role,
  for: the user's own task; a direct report's task; a report's report's task; someone else's
  task; a new hire with no manager. These named cases must exist:
  - New hire, own `new_hire` task → yes, as Employee, as Manager and as HR Admin.
  - New hire, own `hr`, `it` and `manager` task, as Employee → no.
  - New hire, another new hire's `new_hire` task → no.
  - HR Admin, someone else's `new_hire` task → no.
  - HR Admin, anyone's `hr` and `it` task → yes. Manager, a direct report's `hr` and `it` task →
    no.
  - Manager, a direct report's `manager` task → yes; a report's report's → no; someone else's →
    no.
  - HR Admin, a direct report's `manager` task → yes.
  - HR Admin, the `manager` task of someone who has another manager → no.
  - **HR Admin, the `manager` task of a new hire with no manager → yes** (new).
  - Manager, the `manager` task of a new hire with no manager → no.
  - Employee, the `manager` task of a new hire with no manager → no.
  - HR Admin who is the new hire, with no manager, own `manager` task → yes.
- `onboarding.view`: Manager, self → yes (a manager who is onboarding); Employee, their manager →
  no; an Exited target → yes for an HR Admin.
- `leave.view_off_week`: Manager, self → no; HR Admin, self → yes; Manager, a report's report →
  no.

**`lib/auth/guard.test.ts`** (mock `getOnboardingTaskFacts` the way the file mocks
`getLeaveRequestFacts`). Every grant in these tests comes from `authorize()`.

- `onboardingTaskTarget`: not signed in → redirect to `/sign-in` and no lookup; a non-UUID → null
  and no lookup; an unknown id → null; a known id → the target with `taskId`, `owner`,
  `employeeId` and `managerId`; a new hire with no manager → `managerId` null; an id typed in
  upper case → the target holds the ids as stored.
- `grantedTaskId`: the right action and a task target → that `taskId`; a grant for another action
  → throws; a grant whose target kind is `employee`, `leave_request` or `none` → throws; a forged
  grant (a cast object with a task target) → throws; a copy of a real grant (`{ ...grant }`) →
  throws.
- `employeeTarget` (already built and tested by 003; add one case for this phase's use): an
  Exited person's target has `managerId` null, so `authorize('onboarding.view', target)` refuses
  their former Manager and allows an HR Admin.
- `onboardingTaskTarget` (Exited people, amendment E2; T042a). A new block,
  `describe("onboardingTaskTarget (Exited people)")`, placed after "employeeTarget (Exited
  people, onboarding.view)". The facts are a task of Kabir's checklist in the file
  (`kabirsGoalsTask`, owner `manager`, unless a test names another owner), with `managerId` Arjun
  and `hireStatus: 'exited'`. The mock's type gains an
  optional `hireStatus`. No existing test changes. The tests, by name, with the real `can()`:
  - "returns managerId null for a task of an Exited new hire who still has a manager": the target
    equals `{ kind, taskId, owner, employeeId, managerId: null }` exactly, so it also proves no
    status field is added.
  - "returns the manager's id for a task of a new hire who is %s, as before", for `onboarding`
    and `active`.
  - "refuses Arjun onboarding.complete_task of his Exited former report's task".
  - "allows Arjun the same task while the new hire is Onboarding, so the status decided it".
  - "allows Priya onboarding.complete_task of the Exited new hire's %s task (the rule refuses it
    later, not the guard)", for `hr`, `it` and `manager`.
  - "refuses Priya the Exited new hire's new_hire task, as before".

  Before the code, the first test, the "refuses Arjun" test and Priya's `manager` case must fail,
  because `managerId` is still Arjun's id. The others pass already and pin what must not change.
- `filterNewHires`: an HR Admin keeps every row; a Manager keeps direct reports and their own
  row, and drops the rest; an Employee keeps only their own row; the order is kept; an empty list
  gives an empty list.
- `filterCompletable`: Kabir keeps his two `new_hire` tasks and drops his other six; Arjun keeps
  Kabir's two `manager` tasks only; Priya keeps every `hr` and `it` task, and the `manager` tasks
  of a new hire with no manager, and no `new_hire` task of anyone else; an Exited user keeps
  nothing.
- `filterOffWeek`: a Manager keeps direct reports, and drops their own row and a report's report;
  an HR Admin keeps everyone; an Employee keeps nothing.

**`tests/target-source.test.ts`** (extend)

- Also fail on `kind: "onboarding_task"`, in any quote style, outside `lib/auth/guard.ts` and
  `lib/types.ts`. As built the test already does this for `employee` and `leave_request`.
- Add `taskId` to the id names (`ID_PARAMETERS`), with scanner self-tests first, as 003 did for
  `requestId`.
- Add the four new data files to `PER_PERSON_FILES`: `lib/data/onboarding.ts`,
  `lib/data/onboarding-changes.ts`, `lib/data/home.ts` and `lib/data/activity.ts`. **Not "when
  they exist"**: as built the test fails on a listed file that is missing (002 amendment B2). So
  each name is added by a `[Rule]` task once its file exists: the first two in T017, the last two
  in T040.
- The test checks exported functions only. A helper that is not exported may take an id.
