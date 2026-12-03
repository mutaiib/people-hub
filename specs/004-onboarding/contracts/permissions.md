# Contract: `can()` and guard additions for Onboarding and oversight (Phase 4)

**Adds to**: the permission contracts of 001, 002 and 003. Everything there still holds: the
inputs, the order of checks (Exited → no; unknown action → no; then the row), and the 18 actions.
**Lives in**: `lib/domain/permissions.ts` (pure), `lib/types.ts` (`ACTIONS`, `Target`) and
`lib/auth/guard.ts`.
**Source of truth**: PRD §5, OB-2, OB-3, DA-1, DA-2, spec FR-031.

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
- `onboarding.view` has the same shape as `leave.view`. It answers yes whatever the target's
  status. Whether the page shows buttons is a rule, not a permission.
- `onboarding.list_my_tasks` opens "My tasks". Which rows it holds is decided per row by
  `onboarding.complete_task` (`filterCompletable`).
- `leave.view_off_week`: a Manager gets **no** for themselves. "Off this week" is about the team.
  An HR Admin gets yes for anyone, themselves included.
- `home.view_company` opens the two HR parts of Home. "Onboarding in progress" then reads with an
  `onboarding.list` grant.
- An Exited **user** gets no for all of these (001, order of checks).

## Change to the `onboarding_task` target

```ts
| { kind: "onboarding_task"; taskId: string; owner: OnboardingOwner; employeeId: string; managerId: string | null }
```

- `taskId` is new. `can()` does not read it. It is there so a grant names the one task it was
  given for.
- `employeeId` is the new hire. `managerId` is that person's manager at the moment the target is
  made.

## Guard additions (`lib/auth/guard.ts`)

### `onboardingTaskTarget(taskId: string)`

1. Calls `requireUser()`.
2. Returns null if `taskId` is not a UUID.
3. Calls `getOnboardingTaskFacts(taskId)` (`lib/data/onboarding-facts.ts`, no grant, guard only).
   It returns `{ taskId, owner, employeeId, managerId }`, or null when there is no such task or
   the row is a template row (no `employee_id`).
4. Otherwise returns `{ kind: 'onboarding_task', taskId, owner, employeeId, managerId }`.

It never calls `can()`. The caller passes the target to `authorize()`.

### `grantedTaskId(grant, ...allowedActions): string`

Throws unless the grant's action is in `allowedActions` **and** the grant's target has kind
`onboarding_task`. Returns `grant.target.taskId`.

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
  imports it.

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
`getLeaveRequestFacts`)

- `onboardingTaskTarget`: not signed in → redirect to `/sign-in` and no lookup; a non-UUID → null
  and no lookup; an unknown id → null; a known id → the target with `taskId`, `owner`,
  `employeeId` and `managerId`; a new hire with no manager → `managerId` null.
- `grantedTaskId`: the right action and a task target → that `taskId`; a grant for another action
  → throws; a grant whose target kind is `employee`, `leave_request` or `none` → throws.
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

- Also fail on `kind: "onboarding_task"` or `kind: 'onboarding_task'` outside `lib/auth/guard.ts`
  and `lib/types.ts`.
- Also read `lib/data/onboarding.ts`, `lib/data/onboarding-changes.ts`, `lib/data/home.ts` and
  `lib/data/activity.ts`, when they exist, and fail if an exported function has a parameter named
  `employeeId`, `managerId`, `taskId` or `requestId`.
