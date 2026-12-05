# Contract: `can()` and guard additions for Leave (Phase 3)

**Adds to**: `specs/001-foundation/contracts/permissions.md` and
`specs/002-people/contracts/permissions.md`. Everything there still holds: the inputs, the order
of checks (Exited → no; unknown action → no; then the row), and the 17 actions.
**Lives in**: `lib/domain/permissions.ts` (pure), `lib/types.ts` (`ACTIONS`, `Target`) and
`lib/auth/guard.ts`.
**Source of truth**: PRD §5, LV-5, spec FR-045.
**Changed in 006** (`specs/006-ui-polish/spec.md`): HR records and cancels leave for anyone (PRD §5
red line; Story 10, check 6). HR's default Approvals list shows only requests from people with no
manager and from HR's own team; who may approve is unchanged (Story 8, check 6).

## Terms (from 001)

**Self**: `target.employeeId === user.id`. **Direct report**: `target.managerId === user.id`.
Anyone else, including a report's report, is "someone else". `can()` never looks these ids up: the
guard fills them in, as stored in the database.

## Exited people (from 002, carried into the guard)

002 decided after this contract was written: **an Exited person is no longer anyone's direct
report** (002 `spec.md`, Assumptions). They keep `manager_id` in the database. So without a
change, `leave.view` would still let a Manager open the leave of a report who has exited, and the
profile would still show "View leave" (against spec US5 scenario 2 and the edge case "Their
history stays readable by HR").

- `getEmployeeFacts(id)` in `lib/data/employees.ts` also returns `status`.
- `employeeTarget()` returns `managerId: null` when that status is `exited`. Nothing else in it
  changes. `can()` does not change.
- Effect: a Manager gets "no" for `leave.view` on an Exited former report. An HR Admin still gets
  "yes" for anyone. The person themselves can't sign in. No phase 2 answer changes: `leave.view`
  is the only rule that reads `managerId` on an employee target.
- `leaveRequestTarget()` does the same.
  `getLeaveRequestFacts(id)` also returns the requester's status, as `requesterStatus`.
  `leaveRequestTarget()` returns `managerId: null` when that status is `exited`. Nothing else in
  it changes: the target keeps its four fields and holds no status. `can()` does not change.
- Effect: a Manager gets "no" for `leave.approve` and `leave.reject` on an Exited former
  report's request. So the reject page (`/approvals/<id>/reject`) shows "You don't have access
  to this" and shows nothing about the request, and the approve and reject actions return the
  `no_access` form error. Nothing is saved and no log row is written
  (`contracts/routes.md`, "The guard refuses").
- An HR Admin is not affected: the HR rule is "All, never self" and does not read `managerId`.
  For an HR Admin the request is still refused by the rule (`requester_exited`,
  `contracts/changes.md` §1). `leave.cancel` is not affected: it is "Self only" and reads
  `employeeId`. `filterDecidable` is not affected: the Approvals list already leaves out
  requests of Exited people before it filters (research 3).
- Why: spec edge case "Requester has exited" ("A Manager no longer sees an Exited former
  report's leave"), and least privilege. Before C3 this contract said `leaveRequestTarget()`
  did **not** clear the manager, because the rule refuses the decision anyway. That left the
  reject page open: a former Manager who knew a request's id could read the first name, leave
  type, dates and reason (003 code review, findings F1 and CR1).

This changes phase 2 code (`lib/data/employees.ts`, `employeeTarget` in `lib/auth/guard.ts`), in
`[Rule]` tasks, test first (T005, T006). The change to `lib/data/leave-facts.ts` and
`leaveRequestTarget` is phase 3 code, in one `[Rule]` task, test first (T061a).

## The six leave actions (unchanged from 001)

| Action | Target | HR Admin | Manager | Employee | PRD §5 row |
|---|---|---|---|---|---|
| `leave.apply` | employee | Self only | Self only | Self only | Apply for and cancel own leave |
| `leave.cancel` | leave_request | Self only | Self only | Self only | same |
| `leave.approve` | leave_request | All, never self | Direct reports, never self | No | Approve or reject leave |
| `leave.reject` | leave_request | All, never self | Direct reports, never self | No | same |
| `leave.view` | employee | All | Self and direct reports | Self | View balances and leave history |
| `leave.configure` | none | Yes | No | No | Configure leave types and holidays |

Phase 3 does not change these rules. Their tests from 001 stay green.

## New action

| Action | Target | HR Admin | Manager | Employee | Source |
|---|---|---|---|---|---|
| `leave.list_pending` | none | Yes | Yes | No | LV-5; spec FR-016 |

It answers "may I open the list of requests waiting for a decision?". Which rows the list holds
is decided per row by `leave.approve` (see `filterDecidable` below). It goes in `ACTIONS` right
after `leave.view`.

## Change to the `leave_request` target

```ts
| { kind: "leave_request"; requestId: string; employeeId: string; managerId: string | null }
```

- `requestId` is new. `can()` does not read it. It is there so a grant names the one request it
  was given for.
- `employeeId` is who asked. `managerId` is that person's manager at the moment the target is
  made.

## Guard additions (`lib/auth/guard.ts`)

### `leaveRequestTarget(requestId: string)`

1. Calls `requireUser()`.
2. Returns null if `requestId` is not a UUID. It tests with `UUID_PATTERN` from
   `lib/domain/sign-in.ts`, as `employeeTarget` does; no second pattern.
3. Calls `getLeaveRequestFacts(requestId)` (`lib/data/leave-facts.ts`, no grant, guard only). It
   returns `{ requestId, employeeId, managerId, requesterStatus }` or null. `requesterStatus` is
   the status of the person who asked. Returns null if there is no such request.
4. Otherwise returns `{ kind: 'leave_request', requestId, employeeId, managerId }`, all three
   ids taken from the facts. The `requestId` is the id as stored, never the text that was typed,
   so letter case can't matter. `managerId` is null when
   `requesterStatus` is `exited` ("Exited people" above). The status itself is not put in the
   target.

It never calls `can()`. The caller passes the target to `authorize()`.

### `grantedLeaveRequestId(grant, ...allowedActions): string`

Calls `assertGrant(grant, ...allowedActions)` first, as `grantedEmployeeId` does. So it throws
unless `authorize()` made this grant (a cast object or a copy is refused) **and** the grant's
action is in `allowedActions`. Then it throws unless the grant's target has kind `leave_request`.
Returns `grant.target.requestId`.

### `filterDecidable(user, rows)`

```ts
function filterDecidable<T extends { requestId: string; employeeId: string; managerId: string | null }>(
  user: CurrentUser, rows: T[]): T[];
```

Keeps the rows for which `can(user, 'leave.approve', { kind: 'leave_request', requestId,
employeeId, managerId })` is true. Pure. It keeps the order of `rows`. `grant.user` (a read-only
`CurrentUser`) is passed as it is.

### Rules

- A target of kind `leave_request` is made only in `lib/auth/guard.ts`. Pages, actions and data
  functions never write `{ kind: 'leave_request', … }` by hand.
- An **exported** function in `lib/data/` that reads or changes one request has no request id
  parameter and no employee id parameter. The id comes only from `grantedLeaveRequestId`. A
  helper that is not exported may take an id (`loadSnapshot(tx, employeeId)`): a page can't call
  it.
- A function in `lib/data/` that reads or changes one person's leave has no employee id
  parameter. The id comes only from 002's `grantedEmployeeId`.
- `getLeaveRequestFacts` is the fifth grant-free read (research 2). Only `lib/auth/guard.ts`
  imports it. The comment at the top of `lib/data/employees.ts` says the list "stays at four";
  T006 changes it to name five.

## Which screen asks for which action

| Screen or action | Guard calls |
|---|---|
| My leave `/my-leave` | `section.view` `my_leave`; then `employeeTarget(user.id)` and `leave.view` |
| "Apply for leave" button, page and action | `employeeTarget(user.id)` and `leave.apply` |
| "Cancel request" button, page and action | `leaveRequestTarget(id)` and `leave.cancel` |
| Approvals `/approvals` | `section.view` `approvals`; then `leave.list_pending` |
| "Approve" action | `leaveRequestTarget(id)` and `leave.approve` |
| "Reject" page and action | `leaveRequestTarget(id)` and `leave.reject` |
| "View leave" link on a profile; `/people/[id]/leave` | `employeeTarget(id)` and `leave.view` |
| Leave settings `/leave-settings` and every page and action under it | `section.view` `leave_settings` (the main page only); then `leave.configure` |

A page whose tab title needs a name asks the guard once more, in `generateMetadata`, with the
same calls as the page (`contracts/routes.md`, "Browser tab titles").

A button or link shows only when the guard says yes for it. The page behind it and the action
behind that each ask again. `user.id` comes from `requireUser()`, never from the address or a
form.

## Required tests

Write them first and see them fail (Principle III).

**`lib/domain/permissions.test.ts`**

- Add `leave.list_pending` to the data table: HR Admin → yes, Manager → yes, Employee → no; an
  Exited user of each role → no. 001's completeness test fails until every role has a row.
- Every existing `leave_request` target in the file gains a `requestId`. No expected answer
  changes.
- These named cases from 001 must still be there and green: Manager and someone who is not their
  report; Manager and a report's report; self-approval as HR Admin, Manager and Employee; a
  Manager with no manager (can approve a direct report, can't approve their own, an HR Admin
  can); an Exited user of each role.
- Add: an HR Admin may approve and reject the request of a person who has a manager.
- Add: `leave.view` of an Exited target → yes for an HR Admin.

**`lib/auth/guard.test.ts`**

- `leaveRequestTarget`: not signed in → redirect to `/sign-in` and no lookup; a non-UUID → null
  and no lookup; an unknown id → null; a known id → the target with the right three ids; a
  requester with no manager → `managerId` null.
- `leaveRequestTarget`: an id typed in upper case → the target holds the id as the facts return
  it (lower case).
- `grantedLeaveRequestId`: the right action and a `leave_request` target → that request id; a
  grant for another action → throws; a grant whose target kind is `employee` or `none` → throws;
  a grant forged with a cast, and a copy of a real grant (`{ ...grant }`) → throws.
- Every grant in these tests comes from `authorize()`, as the file already does.
- `employeeTarget` (Exited people): facts with status `exited` and a manager → `managerId` null;
  facts with status `active` or `onboarding` → the manager's id, as before; facts with no status
  (the existing tests) → as before. With the real `can()`: Arjun and `leave.view` on a target
  made for his Exited former report → `authorize` refuses; Priya → allowed.
- `leaveRequestTarget` (Exited people; T061a). A new block,
  `describe("leaveRequestTarget (Exited people)")`, placed after "employeeTarget (Exited
  people)". The facts are Sara's request with `managerId` Arjun and `requesterStatus: 'exited'`.
  The tests, by name:
  - "returns managerId null for a request of an Exited person who still has a manager": the
    target equals `{ kind, requestId, employeeId, managerId: null }` exactly, so it also proves
    no status field is added.
  - "returns the manager's id for a request of a person who is %s, as before", for `active` and
    `onboarding`.
  - "refuses Arjun %s of his Exited former report's request", for `leave.approve` and
    `leave.reject`, with the real `can()`: `authorize` gives `ok: false`.
  - "allows Arjun %s of the same request while she is Active, so the status decided it", for the
    same two actions.
  - "allows Priya %s of the Exited person's request (the rule refuses it later, not the
    guard)", for the same two actions.
  Facts with no `requesterStatus` (every existing test, and the mocks in
  `lib/data/leave-changes.test.ts` and `lib/data/leave-settings-changes.test.ts`) → as before,
  so no existing test changes. The mock's type gains an optional `requesterStatus`.
- A grant from `authorize('leave.approve', target)` holds a frozen target with the same
  `requestId`.
- `filterDecidable`: as Arjun (Manager), from rows for a direct report, his own request, a
  report's report and a stranger, only the direct report's row is kept; as Priya (HR Admin),
  every row except her own is kept, including one with `managerId` null; as Sara (Employee),
  nothing is kept; an Exited user keeps nothing; the order is kept.

**`tests/target-source.test.ts`** (extend 002's test)

- It also fails if a file other than `lib/auth/guard.ts` and `lib/types.ts` contains
  `kind: "leave_request"` or `kind: 'leave_request'`.
- `requestId` joins `employeeId` and `managerId` in the scanner's set of id names. The scanner's
  own tests gain the same cases for `requestId` (plain, destructured, by property name), written
  first.
- `lib/data/leave.ts` and `lib/data/leave-changes.ts` join the list of files it reads. As built,
  a listed file that is missing **fails** the test. So the two names are added
  by T022, the `[Rule]` task that creates the second file; the first exists by then.
- It still checks exported functions only, and counts destructured names and property names.
