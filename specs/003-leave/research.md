# Research: Leave (Phase 3)

**Feature**: `specs/003-leave` | **Date**: 2026-12-04

Phases 1 and 2 fixed the stack, the guard, the tables and the one way to save. This file records
only what phase 3 must decide. Each point has a decision, a reason, and what we turned down.
"001" means `specs/001-foundation`. "002" means `specs/002-people`.

## 1. Permission actions

**Decision**: use the six leave actions that 001 already put in `can()`. Add one action.

| Action | Target | Status |
|---|---|---|
| `leave.apply` | employee | from 001, unchanged |
| `leave.cancel` | leave_request | from 001, unchanged |
| `leave.approve`, `leave.reject` | leave_request | from 001, unchanged |
| `leave.view` | employee | from 001, unchanged |
| `leave.configure` | none | from 001, unchanged |
| `leave.list_pending` | none | **new**: HR Admin yes, Manager yes, Employee no |

That makes 18 actions. The full table is in `contracts/permissions.md`.

**Why**: 001 already wrote and tested the PRD §5 leave rows. The Approvals list is the one read
with no action of its own: it is about many people's requests, so it can't use a grant for one
person or one request. 002 already ruled that a section grant must not open data (002 research
1).

**Turned down**:
- *Use `section.view` `approvals` for the list.* The same reason as in 002: a section grant would
  then open leave data.
- *Separate actions for reading leave types and holidays.* They are company settings, not personal
  data. The functions that read them accept the grant the page already holds (`leave.view`,
  `leave.apply`, `leave.list_pending` or `leave.configure`).

## 2. A grant for one request

**Decision**: the guard gains `leaveRequestTarget(requestId)`. It works like 002's
`employeeTarget`: it calls `requireUser()`, returns null for a bad or unknown id, and otherwise
returns `{ kind: 'leave_request', requestId, employeeId, managerId }`, with the ids as stored (002
amendment B1). `managerId` is the manager
of the person who asked, **as of now**. The `leave_request` target type gains the field
`requestId`. A new helper, `grantedLeaveRequestId(grant, …actions)`, hands the id to data
functions. It calls `assertGrant` first, so only a grant `authorize()` made gets an id.
Approve, reject and cancel take **no request id**: they act on the request in the grant.

It reads through one new grant-free function, `getLeaveRequestFacts(id)` in
`lib/data/leave-facts.ts`, which returns three ids and the requester's status (amendment C3),
and nothing else.

**Why**: this is 002's rule ("a grant carries its target", 002 research 2a) applied to requests.
A grant to approve Sara's request can't approve anyone else's, because there is no id argument to
get wrong. Reading the manager at the moment of the decision gives the spec's edge case "the
person's manager at the moment of the decision decides".

**This extends the fixed list of grant-free reads again.** After 002 the list had four. Phase 3
adds a fifth, for the same reason 002 added the fourth: `can()` needs the facts before any grant
exists. Only `lib/auth/guard.ts` may call it, and only after `requireUser()`.

**This changes phase 1 code**: `lib/types.ts` (one field on one target kind, one action name),
`lib/domain/permissions.test.ts` (existing `leave_request` test targets gain a `requestId`),
`lib/auth/guard.ts` (three functions). `can()` itself ignores `requestId`.

**Exited people (sync check)**: 002 ruled that an Exited person is no one's direct report (002
amendment B3). `employeeTarget()` now gives an Exited person `managerId: null`, so a Manager
can't open an Exited former report's leave. `getEmployeeFacts` returns the status for that. This
is phase 2 code too (`contracts/permissions.md`, "Exited people").

**Exited people and request targets (amendment C3)**: `leaveRequestTarget()` does the same. It
gives the request of an Exited requester `managerId: null`, as `employeeTarget()` does for the
person. `getLeaveRequestFacts` returns the requester's status for that. So a Manager can't open
the reject page of an Exited former report's request, and can't approve or reject it: the guard
says no before any data is read. An HR Admin is not affected, and still gets the rule's
`requester_exited` refusal.

*Why*: the first version of this section left the request target alone, because the rule
refuses the decision anyway and the Approvals list leaves such requests out. Batch 09's reviews
found what that missed (F1, CR1): the reject page reads the request before any rule runs, so a
former Manager who knew the id could still see the first name, leave type, dates and reason.
The spec's edge case says a Manager no longer sees an Exited former report's leave. One
meaning of "direct report" for both target kinds is also simpler to reason about.

*What changes for a Manager*: with Approvals open while the person exits, "Approve" now answers
"You don't have access to this" instead of "<first name> has exited. This request can't be
decided." Both refuse and save nothing.

*Turned down*: a check in the reject page (a rule outside `can()`); clearing the manager in the
query of `getLeaveRequestFacts` (the rule would sit in SQL, where no guard test could see it
fail first); leaving it (Q1's finding stands).

*Turned down*: a check in the page (a rule outside `can()`); a status field on the target (every
`can()` rule and test would change); leaving it (the profile would offer "View leave" to a
person 002 says is no longer the manager).

**002's rule B7 does not carry over.** 002 made every people change decide on the locked row,
because an Exited record is read-only (002 FR-018). A leave request is not part of that record,
and an Exited person may have Pending requests anyway (spec FR-025). If an exit lands between the
guard and a leave save, the worst result is one more request that nobody can decide. So apply
and cancel do not re-read the person's status. Approve and reject do read it (`decideApprove`
step 3), under the leave lock. An exit takes the people lock (7002), not the leave lock, so one
can still land in the same instant; the result is an Approved request of an Exited person, which
no screen shows as "On leave" (002 leaves Exited people out).

**Turned down**: *keep the request id as an argument and compare it inside each function* (002
turned the same idea down); *put the status in the target so `can()` could refuse a decided
request* (permission says who may try; the rules say whether it is valid now, spec FR-046).

## 3. Which requests show in Approvals

**Decision**: `listPendingForApprover(grant)` loads every Pending request whose requester is not
Exited. It then keeps only the rows for which `can(user, 'leave.approve', target)` says yes. The
filter is a small guard function, `filterDecidable(user, rows)`, so the target is still built
inside the guard.

**Why**: the list and the Approve button must never disagree. One rule answers both. A "role"
condition written again in SQL would be a second copy of PRD §5 that could drift. The number of
Pending requests in a company of 500 is small, so filtering in code costs nothing.

**Turned down**: *a SQL filter by role* (a second copy of the rule); *one guard call and one
lookup per row from the page* (many queries, and the page would have to remember to filter).

## 4. The leave rules are pure functions

**Decision**: six new rule files in `lib/domain/`, each with its test file, written first.

| File | Rules | PRD |
|---|---|---|
| `leave-days.ts` | `isWorkingDay`, `countWorkingDays` (weekends, holidays, half day), `yearOf` | LV-3 |
| `leave-overlap.ts` | `findOverlap`: any shared date with a Pending or Approved request | LV-4 |
| `leave-balance.ts` | `allocatedDays` (own allocation, else the type's days, else no limit), `balance` (allocated, used, pending, available), `buildCards` | LV-1, §6 |
| `leave-input.ts` | `checkLeaveInput`, `checkRejectInput`, `parseYear` | LV-2, LV-5 |
| `leave-decisions.ts` | `decideApply`, `decideApprove`, `decideReject`, `decideCancel`: each returns a refusal or exactly what to write and log | LV-4, LV-5, LV-6 |
| `leave-settings.ts` | input checks and `decide…` functions for leave types, "set days for everyone" and holidays; `makeCode` | LV-7 |

Exact inputs, outputs and required tests are in `contracts/changes.md`.

**Why**: Principle III names working days, half days, overlaps and balances. The "decide"
pattern is 002's (002 research 5): the code that talks to the database only loads, calls the pure
function and writes its answer.

**Numbers**: day counts are plain numbers in steps of 0.5. Halves are exact in JavaScript, so no
rounding is needed. The database returns `numeric` as text; the data layer turns it into a number
once, on read.

## 5. Nothing about a balance is stored

**Decision**: every number on a card, on the Approvals list and in a rule check is worked out at
that moment from `leave_allocations`, `leave_types.days_per_year`, `leave_requests` and
`holidays`. No column, no cache, no log field holds a balance or a day count.

- A request belongs to the year of its start date. New requests can't cross a year (spec FR-014),
  and the seed keeps its 20 requests inside one year.
- **Used** = working days of Approved requests in that year. **Pending** = the same for Pending.
  **Available** = allocated − used − pending. It can be below zero (Clarifications, Q4).
- Activity log rows for leave hold the stored fields only (dates, type, status), not a day count.

**Why**: PRD §6 and Principle IV. Because holidays and allocations can change later, a stored
count would go stale (Clarifications, Q4).

## 6. One lock makes "approve and check" one step

**Decision**: every leave change (apply, approve, reject, cancel, and every settings change) runs
inside `saveChange` and starts with one lock: `select pg_advisory_xact_lock(7003)`. After the
lock it reads what the rules need through the write handle, runs the pure rule, and writes.

- For an approval: lock → load the request, the requester, their requests, allocations, the leave
  type and the holidays of the request's own year (amendment C1; `contracts/changes.md` §2,
  "Which holiday years") → `decideApprove` checks "Approved days this year + this request ≤
  allocated" → update the request → `saveChange` writes the log row → commit.
- Two approvals at the same moment queue on the lock. The second one reads the first one's
  result, so it is refused if the days no longer fit (spec FR-022, SC-007).
- The lock ends with the transaction, so it is safe with the pooler in transaction mode. It is a
  different key from 002's people lock (7002), so leave and people changes don't block each other.
- **One query at a time on `tx`** (sync check; 002 parking lot, last line). Inside `work`, each
  query is awaited before the next one starts: no `Promise.all`, no array of queries, no query
  left un-awaited. `max_pipeline: 1` in `lib/data/db.ts` (002 T070) is not applied inside a
  transaction, and queries sent together there can hang on Supabase's pooler. The snapshot's four
  reads run one after the other. Order also matters for the rule: the lock must be answered
  before the first read is sent.
- **The 10-second limit** (`query_timeout: 10`, 002 T069) covers the wait for the lock too. A
  leave change that waits longer fails; `saveChange` rolls back and nothing is saved. A leave
  change is about ten short queries, so the wait is well under that, also from the laptop.
- `saveChange` checks the grant itself before it opens the transaction (002 amendment B4).

**Why**: PRD §6: "Approval and balance check run in one database transaction, so two approvals
cannot overspend a balance". A transaction alone is not enough at the default isolation level:
two transactions could each read the old state. The lock closes that. One lock for the company is
the simplest thing that is clearly right; a leave change takes a few milliseconds.

**Proof**: unit tests show the second decision is refused when it sees the first one's result. A
real-database test (`lib/data/approval-race.db.test.ts`) sends two approvals at once, 100 times,
and checks that exactly one wins each time. It runs only when asked for (`npm run test:race`),
because it writes to the shared database. It sits in `lib/data/` because lint lets only that
folder (and `scripts/`) import the database client. The two approvals are two `saveChange` calls,
so two transactions on two connections; starting those together is the point of the test and
breaks no rule above.

**Turned down**: *a lock per employee* (settings changes would need every lock; more code for no
visible gain); *serializable transactions with retries* (more code, same result); *`select … for
update` on the request only* (two different requests of one person would not block each other).

## 7. The working-day count before submitting

**Decision**: the apply form is a client component. It imports the pure `countWorkingDays` and
`isCalendarDate` from `lib/domain/` and gets the holiday dates for this year and next year as a
prop. As the person picks dates, it shows "This request uses 3 working days". The server runs the
same rule again when the request is saved.

**Why**: LV-2 asks for the count before submitting. One pure function in both places means the
screen and the server can't disagree (spec FR-009). Holiday dates are not personal data. Client
components may import `lib/domain/` (001's rule bans only `lib/data/` and `lib/auth/`).

**Turned down**: *a "Check dates" button that posts to the server* (an extra step on the form the
PRD wants fast); *a route handler that returns the count* (a new address and a network call for
what a pure function does).

## 8. Yearly allocations

**Decision** (Clarifications, Q1):

- Allocated = the person's own `leave_allocations` row for that type and year. If there is none,
  the leave type's `days_per_year`. If that is empty too, no limit.
- "Set days for everyone" is one statement that inserts or updates one allocation row for every
  person who is not Exited, for one leave type and one year. It writes one log row.
- People added in phase 2 have no rows. They get the leave type's days per year with no extra
  step. Phase 2's add flow does not change.
- No screen changes one person's allocation.

**Why**: it is the least that meets LV-7, uses the tables as they are, and needs no migration.

## 9. Leave types and holidays

**Decision**:

- A new leave type gets a `code` made from its name (`makeCode`: lower case, anything that is not
  a letter or digit becomes `_`, and `_2`, `_3`… if taken). The `code` never shows on screen. The
  new type's `sort_order` is the highest existing one plus 1.
- A leave type is never deleted. "Active" off hides it from the apply form.
- Holidays are added, changed and removed. Removing a holiday is a real delete of one row, through
  the write handle, with the old values in the log row.
- The database's unique rules on `leave_types.name` and `holidays.holiday_date` stay as the
  backstop. Error `23505` maps to the same message the rule gives.

**Why**: LV-7, with the tables as 001 made them.

## 10. Screens and forms

**Decision**: the same patterns as 002 (002 research 6 and 7).

- Pages are server components that call the guard first. Forms are small client components with
  `useActionState`; they keep what was typed.
- "Approve" is one button in a small form per row. It posts at once, with no confirmation.
- "Reject", "Cancel request" and "Remove holiday" each have their own confirmation page, like
  002's exit page. No dialog code.
- The year switch on My leave and on the holiday list is a link with `?year=` in the address.
- Every action calls the guard again and calls `revalidatePath` before it redirects.
- Each form and confirm page has its own `error.tsx` that renders `app/(app)/error.tsx`, as 002's
  T068 files do. Otherwise a failure there would show the section's "We can't load …" text.
- After an action refuses with a form error on a confirm or reject page, the form shows the
  message and no button (002 amendments B7 and B8).
- Every page has a tab title: its heading (001 rule; 002 FR-041; spec FR-059).
- No file under `components/` imports from `lib/data` or `lib/auth`, not even a type. A component
  declares its own props, or uses types from `lib/domain/` or from its section's `actions.ts`
  (as `components/people/employee-form.tsx` does).
- Another person's leave is at `/people/[id]/leave`, reached by "View leave" on the profile
  (Clarifications, Q5). It reuses the My leave components with no buttons.

## 11. No table change; one migration that removes rights

**Decision**: phase 3 adds no table, no column, no index and no database function. It adds one
migration, which only removes rights (see "The function lockdown" below).

**Why**: `leave_types`, `leave_allocations`, `leave_requests` and `holidays` already have every
field and check this phase needs (001 data-model). The index `(employee_id, start_date)` serves
the per-person reads. The Approvals list reads Pending rows only; with a few hundred requests a
scan takes under a millisecond.

**The function lockdown** (Round 3; 001 review CR9 and CR9b): one migration takes the right to
run functions in `public` from PUBLIC and from the three Data API roles, for functions that exist
and for functions made later. It also stops `service_role` getting rights on later tables and
sequences. `db:check` creates a probe function and table in its rolled-back transaction to prove
it. Details and the exact SQL are in `contracts/database.md`.

- The later-functions line is set for the role, with no `in schema`. A schema-level line can't
  remove a right Postgres gives globally; it would run and change nothing.
- No grant is added. The app connects as the owning role, which keeps its rights.
- *Turned down*: leave it to the phase that first adds a function (the gap would open at that
  moment); keep `service_role`'s default rights (the app never uses the Data API, so no key
  should open anything).

**One database** (001 log, A5 and Y1): no table changes, and the migration only removes rights
from roles the app never uses. So the code already live keeps working while phase 3 is built. Rows that phase 3 writes during development (requests,
leave types, holidays) are data the live code already reads safely: phase 2's "On leave today"
reads Approved requests only. `npm run db:seed` puts the sample company back.

## 12. Speed

**Decision**: add the new addresses to `scripts/measure.ts`: `/my-leave`, `/my-leave?year=<next>`,
`/my-leave/apply`, `/approvals`, `/leave-settings` and `/people/<Sara's id>/leave`, each for the
users who may open it. Same limit: under 2 seconds at size 500. **Pass or fail is judged on the
live URL** (quickstart 6), as 002 decided for its own speed check (002 amendment B9): the laptop
is 240 to 400 ms from the database for every query, and the live server sits beside it. A local
run is reported, not judged.

**Why**: spec SC-011. My leave is five small queries for one person. Approvals is one query for
Pending rows plus four for the people in the list.
