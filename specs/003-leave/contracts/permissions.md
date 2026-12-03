# Contract: `can()` and guard additions for Leave (Phase 3)

**Adds to**: `specs/001-foundation/contracts/permissions.md` and
`specs/002-people/contracts/permissions.md`. Everything there still holds: the inputs, the order
of checks (Exited → no; unknown action → no; then the row), and the 17 actions.
**Lives in**: `lib/domain/permissions.ts` (pure), `lib/types.ts` (`ACTIONS`, `Target`) and
`lib/auth/guard.ts`.
**Source of truth**: PRD §5, LV-5, spec FR-045.

## Terms (from 001)

**Self**: `target.employeeId === user.id`. **Direct report**: `target.managerId === user.id`.
Anyone else, including a report's report, is "someone else".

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
2. Returns null if `requestId` is not a UUID.
3. Calls `getLeaveRequestFacts(requestId)` (`lib/data/leave-facts.ts`, no grant, guard only). It
   returns `{ requestId, employeeId, managerId }` or null. Returns null if there is no such
   request.
4. Otherwise returns `{ kind: 'leave_request', requestId, employeeId, managerId }`.

It never calls `can()`. The caller passes the target to `authorize()`.

### `grantedLeaveRequestId(grant, ...allowedActions): string`

Throws unless the grant's action is in `allowedActions` **and** the grant's target has kind
`leave_request`. Returns `grant.target.requestId`.

### `filterDecidable(user, rows)`

```ts
function filterDecidable<T extends { requestId: string; employeeId: string; managerId: string | null }>(
  user: CurrentUser, rows: T[]): T[];
```

Keeps the rows for which `can(user, 'leave.approve', { kind: 'leave_request', requestId,
employeeId, managerId })` is true. Pure. It keeps the order of `rows`.

### Rules

- A target of kind `leave_request` is made only in `lib/auth/guard.ts`. Pages, actions and data
  functions never write `{ kind: 'leave_request', … }` by hand.
- A function in `lib/data/` that reads or changes one request has no request id parameter and no
  employee id parameter. The id comes only from `grantedLeaveRequestId`.
- A function in `lib/data/` that reads or changes one person's leave has no employee id
  parameter. The id comes only from 002's `grantedEmployeeId`.
- `getLeaveRequestFacts` is the fifth grant-free read (research 2). Only `lib/auth/guard.ts`
  imports it.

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
- `grantedLeaveRequestId`: the right action and a `leave_request` target → that request id; a
  grant for another action → throws; a grant whose target kind is `employee` or `none` → throws.
- A grant from `authorize('leave.approve', target)` holds a frozen target with the same
  `requestId`.
- `filterDecidable`: as Arjun (Manager), from rows for a direct report, his own request, a
  report's report and a stranger, only the direct report's row is kept; as Priya (HR Admin),
  every row except her own is kept, including one with `managerId` null; as Sara (Employee),
  nothing is kept; an Exited user keeps nothing; the order is kept.

**`tests/target-source.test.ts`** (extend 002's test)

- It also fails if a file other than `lib/auth/guard.ts` and `lib/types.ts` contains
  `kind: "leave_request"` or `kind: 'leave_request'`.
- It also reads `lib/data/leave.ts` and `lib/data/leave-changes.ts` and fails if an exported
  function has a parameter named `employeeId`, `managerId` or `requestId`.
