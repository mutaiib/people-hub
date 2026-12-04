# Implementation Plan: Leave (Phase 3)

**Branch**: `feature/003-leave` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/003-leave/spec.md`
**Planned on**: Claude Fable 5.2 (`claude-fable-5-2`), as the constitution requires.

## Summary

Phase 3 turns three placeholders into working screens. Anyone signed in sees their leave balances
and applies for leave. Managers and HR approve or reject. People cancel their own requests. HR
sets up leave types, yearly days and holidays. A manager or HR can open one person's leave from
their profile.

The main design choices (details in [research.md](./research.md)):

- The six leave actions that phase 1 put in `can()` are used as they are. One action is added,
  `leave.list_pending`, for the Approvals list.
- The guard gains `leaveRequestTarget(id)`. A grant for one request carries that request, as
  phase 2's grants carry their person. Approve, reject and cancel take no id.
- The Approvals list and the Approve button are answered by the same `can()` rule, so they can't
  disagree.
- Working days, half days, overlap, the four balance numbers and every decision are pure
  functions, tested first.
- No balance or day count is stored anywhere. Every number is worked out when it is shown or
  checked.
- Every leave change runs through phase 2's `saveChange()`, under one lock. So "check the balance
  and approve" is one step, and two approvals can't overspend. Inside that one transaction every
  query is awaited before the next one starts (see "What phases 1 and 2 already do").
- The apply form shows the working-day count with the same pure function the server uses.
- No table, column or new package. One migration, which only removes rights: it closes the
  function lockdown gap that 001's code review found (`contracts/database.md`).

## Technical Context

**Language/Version**: TypeScript 5 in strict mode, on Node.js 22 (unchanged)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Astryx, Tailwind for spacing only,
`postgres` (postgres.js). No new package
**Storage**: Supabase Postgres through `lib/data/` only. One migration, which removes rights and
changes no table (`contracts/database.md`)
**Testing**: Vitest (`npm test`) for rules, `can()`, the guard and the change functions; one
real-database race test run on request (`npm run test:race`); `npm run measure` for speed, judged
on the live URL; a browser walkthrough per role ([quickstart.md](./quickstart.md))
**Target Platform**: the Render web service from phase 1
**Project Type**: web application: one Next.js app
**Performance Goals**: every leave screen under 2 seconds with 500 employees (SC-011)
**Constraints**: every read and write passes `can()` through the guard; every write goes through
`saveChange()`; no balance is stored; no secret reaches the browser; nine tables; one database
serves the laptop and the live site
**Scale/Scope**: 10 new addresses and 4 changed, 10 server actions, 1 new permission action (18
in all), 6 new rule files, 0 table changes, 1 migration that only removes rights, 1 new npm script (`test:race`)

**Depends on**: `specs/001-foundation` and `specs/002-people` being built in full. Both are on
this branch (develop merged in, 24bac67). Phase 3 uses:

- from 001: `authorize`, `requireUser`, `assertGrant` and `getCurrentUser` in `lib/auth/guard.ts`;
  `can()` in `lib/domain/permissions.ts`; `ACTIONS` and `Target` in `lib/types.ts`; the shell;
  `<NoAccess />` (`components/no-access.tsx`); the error screen `app/(app)/error.tsx`;
  `todayInZone` in `lib/domain/dates.ts`; `UUID_PATTERN` in `lib/domain/sign-in.ts`; the seed;
  `scripts/measure.ts`; `scripts/db-check.ts`.
- from 002: `saveChange`, `WriteTx` and `WorkResult` in `lib/data/write.ts`; `LogEntry` and
  `diffFields` in `lib/domain/change-log.ts`; `isCalendarDate` and `addDays` in
  `lib/domain/dates.ts`; `employeeTarget` and `grantedEmployeeId` in `lib/auth/guard.ts`;
  `getProfile` in `lib/data/people.ts`; the profile page; the form pattern
  (`app/(app)/people/actions.ts`, `components/people/employee-form.tsx`); `COMMON_TEXT` in
  `components/people/text.ts`; `tests/helpers/fake-tx.ts`; `tests/target-source.test.ts` and
  `tests/write-coverage.test.ts`.

Phase 3 tasks start only after 002's tasks T001 to T063 and T066 to T070 are ticked (T064 and
T065 are the release).

### What phases 1 and 2 already do, and phase 3 must keep

Found by the sync check against the code as built (`delivery/sync-check-planner.md`).

- **A grant is real only if `authorize()` made it.** `assertGrant` looks the grant up in a
  `WeakSet`, so a cast object or a copy (`{ ...grant }`) is refused, in tests too. A grant, its
  user and its target are frozen. Tests get their grants from `authorize()`
  (`contracts/changes.md` §2, "Grants in tests").
- **`saveChange` checks the grant itself** (002 amendment B4): it calls
  `assertGrant(grant, grant.action)` before it opens the transaction. Each change function still
  checks the grant for its own action first.
- **A target holds the ids as stored** (002 amendment B1). `employeeTarget()` returns the id the
  database holds, not the text that was typed. `leaveRequestTarget()` does the same.
- **An Exited person is no longer anyone's direct report** (002 spec, Assumptions; amendment B3).
  Phase 3 carries this into the guard: see `contracts/permissions.md`, "Exited people".
- **The app's database client gives up on any query after 10 seconds** (`query_timeout: 10` in
  `lib/data/db.ts`; 002 T069). The page then shows its error screen. A leave change that waits
  more than 10 seconds for the leave lock fails as a whole and saves nothing.
- **The client sends one query at a time on each connection** (`max_pipeline: 1`; 002 T070).
  **The package does not apply this inside a transaction.** So inside `saveChange`'s `work`,
  every query on `tx` is awaited before the next one starts: no `Promise.all`, no array of
  queries, no query left un-awaited. Two queries started together on `tx` can hang on Supabase's
  pooler (002 parking lot, last line; 002 research 10). This binds every leave change, and above
  all `approveLeave`, where the balance check and the approval share one transaction. Reads
  outside a transaction (the shared `sql` client) may start together; the client queues them.
- **A page that is not a section's main page has its own `error.tsx`** (002 T068), which shows
  the phase 1 screen "Something went wrong". Without it the page would show its section's "We
  can't load …" text. Phase 3 adds one for each of its nine form and confirm pages.
- **Every page has a browser tab title** (001 `contracts/routes.md`, "Browser tab titles"; 002
  FR-041): `contracts/routes.md`, "Browser tab titles"; spec FR-059.
- **Lint**: only files under `lib/data/` and `scripts/` may import the database client, and a
  file under `lib/` imports it as `./db`. So the race test lives in `lib/data/`.
- **`tests/no-public-env.test.ts`**: no file under `components/`, server components included,
  and no `"use client"` file imports from `lib/data` or `lib/auth`, not even a type.
- **`tests/guard-coverage.test.ts`**: every `page.tsx` and `actions.ts` calls `authorize(` or
  `requireUser(`; `"use server"` appears only in `app/**/actions.ts`; each section's main page
  keeps its `authorize('section.view', …)` line.
- **`tests/target-source.test.ts`** checks exported functions only, counts destructured names and
  property names, and fails (it does not skip) when a listed file is missing.
- **The laptop's link to the database is slow** (about 240 to 400 ms a query; 002 log). The
  2-second speed limit is judged on the live URL, as 002 did (002 amendment B9).

No item is marked NEEDS CLARIFICATION. The spec's Clarifications session settled all five
questions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before design | After design | How this plan meets it |
|---|---|---|---|
| I. Spec-Driven Development | Pass | Pass | Spec clarified. PRD IDs LV-1 to LV-7 named. Every FR and SC is mapped below. This plan writes no app code |
| II. Server-Enforced Permissions | Pass | Pass | One new action in the one `can()`. Every page and action calls the guard. Grants for one request carry the request. Every data function, and `saveChange`, accepts only a grant `authorize()` made. The Approvals list is filtered by `can()` itself (`contracts/permissions.md`). One migration stops every Data API role, and PUBLIC, from running functions in `public`, now and later; `db:check` proves it with a probe (`contracts/database.md`) |
| III. Test-First Business Rules | Pass | Pass | Working days, half days, overlap, balances, apply, approve, reject, cancel and the settings rules are pure, with tests written first, both sides of each boundary (`contracts/changes.md` §1) |
| IV. Data Integrity by Design | Pass | Pass | No balance or day count is stored (research 5). The approval and its balance check run in one transaction under one lock, one awaited query at a time (research 6). Dates are calendar dates. Input is checked on the server. The database's own checks stay |
| V. Every Change Is Audited | Pass | Pass | All ten kinds of change go through `saveChange()`, which writes the change and one `activity_log` row together. 002's coverage test stops any write from skipping it |
| VI. Rules as Data | Pass | Pass | Leave types, days per year, allocations and holidays are data HR changes on screen. The code names no leave type, no day count and no holiday. The weekend is Saturday and Sunday in one pure function (see Complexity Tracking) |
| VII. Grounded, Read-Only AI | Pass (not in this phase) | Pass | Nothing here touches the assistant or `policy_documents` |
| VIII. Plain Language, Usable Screens | Pass | Pass | Screen text is fixed in `contracts/routes.md`. Each data screen lists loading, empty and error states. Each form and confirm page has its own error screen. Every page has a tab title. Tasks include a `plain-language` pass and a `better-interface` review |
| IX. Ship Whole Phases | Pass | Pass | This is PRD phase 3, shipped as `release/0.3.0`. It builds no home page content, no log screen and no assistant |

**Technology constraints**: no new table, package or variable. Nine tables. Render deploys `main`.
No table, column or index changes. The one migration only removes rights from roles the app never
uses, so the code already live keeps working on the shared database (001 log, A5 and Y1;
research 11; `contracts/database.md`).

**Result**: all gates pass, before and after design. Five points are recorded in Complexity
Tracking.

## Requirement Map

| Requirement | Covered by |
|---|---|
| FR-001 to FR-005 Cards and numbers | `contracts/changes.md` §1 (`leave-balance.ts`); `getLeaveOverview`; `contracts/routes.md` (My leave); research 5 and 8 |
| FR-006 Request list | `getLeaveOverview`; `contracts/routes.md` (My leave) |
| FR-007, FR-008 Apply form | `contracts/routes.md` (Apply); `applyForLeave`; data-model (field rules) |
| FR-009 Count before submitting | research 7; `contracts/routes.md` (Apply, the count) |
| FR-010, FR-011 Working days, half day | `contracts/changes.md` §1 (`leave-days.ts`) |
| FR-012, FR-013 The three refusals and their messages | `contracts/changes.md` §1 (`leave-overlap.ts`, `decideApply`); `contracts/routes.md` (Messages) |
| FR-014 Same year; this year or next | `contracts/changes.md` §1 (`checkLeaveInput`) |
| FR-015 Pending at once | `applyForLeave`; `revalidatePath` in the action |
| FR-016, FR-017 Approvals list | research 3; `listPendingForApprover`; `contracts/routes.md` (Approvals) |
| FR-018 One click | `contracts/routes.md` (Approvals); `approveLeaveAction` |
| FR-019 Comment required | `checkRejectInput`; `decideReject` |
| FR-020, FR-021 Not your own; no manager goes to HR | 001 `can()` rules, unchanged; `decideApprove` step 4; the database check |
| FR-022 Balance check and approval together | research 6; `decideApprove` step 5; `approveLeave`; the race test |
| FR-023 Only Pending | `decideApprove`, `decideReject` step 2 |
| FR-024 Who, when, comment | data-model (`leave_requests`, what each change sets) |
| FR-025 Exited requester | `decideApprove` step 3; `listPendingForApprover` |
| FR-026, FR-027, FR-028 Cancel | `decideCancel`; `cancelLeave`; `contracts/routes.md` (Confirm cancel) |
| FR-029 Numbers change at once | nothing stored (research 5); `revalidatePath` |
| FR-030, FR-031 A person's leave | `contracts/routes.md` (A person's leave, Profile); `leave.view` |
| FR-032 to FR-035 Leave types | `contracts/changes.md` §1 (`leave-settings.ts`); `addLeaveType`, `editLeaveType`; research 9 |
| FR-036, FR-037 Set days for everyone | research 8; `decideSetAllocation`; `setAllocationForEveryone` |
| FR-038, FR-039 Holidays | `decideAddHoliday`, `decideEditHoliday`, `decideRemoveHoliday`; `contracts/routes.md` |
| FR-040, FR-041 As data, used at once | research 5 and 9; no leave type, count or holiday in code |
| FR-042, FR-043 Rule tests first, both sides | `contracts/changes.md` §1 (required tests) |
| FR-044 One server-side check, tied to its target | research 2; `contracts/permissions.md` |
| FR-045 Permission table | `contracts/permissions.md` |
| FR-046 Permission, then rules | `contracts/permissions.md`; the decide functions |
| FR-047 Hidden and refused | `contracts/permissions.md` (which screen asks); `contracts/routes.md` (Actions) |
| FR-048 Permission tests | `contracts/permissions.md` (required tests) |
| FR-049 to FR-052 Log entries | data-model (`activity_log`); `saveChange` |
| FR-053 No log screen | nothing built; `/activity-log` stays a placeholder |
| FR-054 Server checks input | `leave-input.ts`, `leave-settings.ts`; the decide functions |
| FR-055 Form errors keep input | 002 research 7; `contracts/routes.md` |
| FR-056 Screen states | `contracts/routes.md` (state tables; "Error screens of the form and confirm pages") |
| FR-057 Company time zone | `todayInZone`; `today` passed into every rule |
| FR-058 No salary or ID numbers | data-model (no new column); no such field on any form |
| FR-059 Browser tab titles | `contracts/routes.md` ("Browser tab titles") |
| SC-001 Full flow on live | quickstart 6 |
| SC-002 All balances computed | research 5; `npm run db:check` (no balance column) |
| SC-003 Approve in under 30 seconds | one click from Approvals; quickstart 4 |
| SC-004 Apply in under 1 minute | five fields on one form; quickstart 4 |
| SC-005 Rules tested both sides | `contracts/changes.md` §1 |
| SC-006 Permission answers tested | `contracts/permissions.md`; 001 completeness test |
| SC-007 Two approvals at once | research 6; quickstart 3 (`npm run test:race`) |
| SC-008 One log entry per change | change-function tests; 002 write-coverage test; quickstart 4 (log count) |
| SC-009 Settings with no release | quickstart 6 |
| SC-010 Refusals by button and address | quickstart 4 (Sara, Arjun) |
| SC-011 Under 2 seconds at 500 | research 12 (`npm run measure` on the live URL, quickstart 6) |
| SC-012 No crash on refusal | `contracts/routes.md` (states); quickstart 4 |

**PRD IDs**:

| PRD ID | What phase 3 does | What is left |
|---|---|---|
| LV-1 | One card per leave type: allocated, used, pending, available | – |
| LV-2 | Apply form with the five fields and the count before submitting | – |
| LV-3 | Weekends and holidays left out; a half day is 0.5 | – |
| LV-4 | Overlap, balance and zero-day refusals, each with a clear message | – |
| LV-5 | One-click approve; reject with a comment; never your own; no manager goes to HR | Approving from the home page (DA-1, phase 4) |
| LV-6 | Cancel Pending, or Approved before the start date; numbers change at once | – |
| LV-7 | Leave types, yearly days and holidays changed on screen | – |
| DA-2 | Writes a log row for every leave change | The log screen and filters (phase 4) |

## Project Structure

### Documentation (this feature)

```text
specs/003-leave/
├── plan.md              # This file
├── research.md          # Decisions and reasons
├── data-model.md        # How phase 3 reads and writes the tables
├── quickstart.md        # Checks and the walkthrough per role
├── contracts/
│   ├── permissions.md   # The new action, the request target, the guard additions, their tests
│   ├── changes.md       # The pure rules, the change functions, the read functions
│   ├── routes.md        # Addresses, guard calls, screen text
│   └── database.md      # The function lockdown migration and the new db:check lines
├── checklists/requirements.md
├── delivery/            # Reports
└── tasks.md             # Made by /speckit-tasks
```

### Source Code (repository root)

New files are marked `+`. Changed files are marked `~`. Everything else is from phases 1 and 2.

```text
app/(app)/my-leave/
├── page.tsx                          ~ My leave (was the placeholder)
├── loading.tsx                       + Skeleton
├── error.tsx                         + "We can't load your leave."
├── actions.ts                        + applyLeaveAction, cancelLeaveAction
├── apply/page.tsx                    + Apply for leave
├── apply/error.tsx                   + "Something went wrong" (renders app/(app)/error.tsx)
├── requests/[id]/cancel/page.tsx     + Confirm cancel
└── requests/[id]/cancel/error.tsx    + The same

app/(app)/approvals/
├── page.tsx                          ~ Approvals (was the placeholder)
├── loading.tsx                       + Skeleton
├── error.tsx                         + "We can't load the requests."
├── actions.ts                        + approveLeaveAction, rejectLeaveAction
├── [id]/reject/page.tsx              + Reject a request
└── [id]/reject/error.tsx             + "Something went wrong" (renders app/(app)/error.tsx)

app/(app)/leave-settings/
├── page.tsx                          ~ Leave settings (was the placeholder)
├── loading.tsx                       + Skeleton
├── error.tsx                         + "We can't load the leave settings."
├── actions.ts                        + The six settings actions
├── types/new/page.tsx                + Add leave type
├── types/[id]/edit/page.tsx          + Edit leave type
├── allocations/page.tsx              + Set days for everyone
├── holidays/new/page.tsx             + Add holiday
├── holidays/[id]/edit/page.tsx       + Edit holiday
├── holidays/[id]/remove/page.tsx     + Confirm remove
└── error.tsx beside each of these six pages  + "Something went wrong" (renders app/(app)/error.tsx)

app/(app)/people/[id]/
├── page.tsx                          ~ One new link, "View leave"
└── leave/
    ├── page.tsx                      + A person's leave
    ├── loading.tsx                   + Skeleton
    └── error.tsx                     + "We can't load this person's leave."

components/leave/
├── text.ts                           + Labels, messages and notices from contracts/routes.md (+ test)
├── balance-cards.tsx                 + The cards
├── year-switch.tsx                   + The two year links
├── request-table.tsx                 + The request list (with or without the cancel column)
├── apply-form.tsx                    + Apply form with the live count (client component). (C2) Also exports `LeaveErrorSummary` and `useAttempt`, which the other leave forms use
├── confirm-form.tsx                  + One button and a form error: cancel, remove holiday (client component). (C2) The page's text is passed in as its children
├── approvals-table.tsx               + The Approvals table
├── approve-button.tsx                + "Approve" and its refusal message (client component)
├── reject-form.tsx                   + Comment form (client component)
├── leave-types-table.tsx             + Settings: leave types
├── leave-type-form.tsx               + Add and edit leave type (client component)
├── allocation-form.tsx               + Set days for everyone (client component)
├── holidays-table.tsx                + Settings: holidays
└── holiday-form.tsx                  + Add and edit holiday (client component)

components/people/
└── profile.tsx                       (unchanged: the link goes in its button slot)

lib/
├── types.ts                          ~ leave.list_pending in ACTIONS; requestId on the leave_request target
├── domain/
│   ├── permissions.ts                ~ One new rule (+ its test file)
│   ├── leave-days.ts                 + isWorkingDay, countWorkingDays, yearOf (+ test)
│   ├── leave-overlap.ts              + findOverlap (+ test)
│   ├── leave-balance.ts              + allocatedDays, balance, buildCards (+ test)
│   ├── leave-input.ts                + checkLeaveInput, checkRejectInput, parseYear (+ test)
│   ├── leave-decisions.ts            + decideApply, decideApprove, decideReject, decideCancel (+ test)
│   └── leave-settings.ts             + Settings input checks, makeCode, the six decide functions (+ test)
├── auth/
│   └── guard.ts                      ~ leaveRequestTarget, grantedLeaveRequestId, filterDecidable; employeeTarget and (C3) leaveRequestTarget give an Exited person no manager (+ its test file)
└── data/
    ├── employees.ts                  ~ getEmployeeFacts() also returns the status; its comment counts five grant-free reads
    ├── leave-facts.ts                + getLeaveRequestFacts() (grant-free, guard only; C3: also returns the requester's status)
    ├── leave.ts                      + The read functions
    ├── leave-changes.ts              + applyForLeave, approveLeave, rejectLeave, cancelLeave (+ test)
    ├── leave-settings-changes.ts     + The six settings changes (+ test)
    └── approval-race.db.test.ts      + Two approvals at once, 100 rounds, real database, run on request

tests/
└── target-source.test.ts             ~ Also: no hand-made leave_request target; no id argument on leave data functions

scripts/
├── measure.ts                        ~ The new addresses
└── db-check.ts                       ~ Lockdown lines widened; a probe function and table (contracts/database.md)

supabase/migrations/
└── <timestamp>_function_lockdown.sql + Removes rights only: PUBLIC and the Data API roles can run no function in public

package.json                          ~ One new script: test:race
```

**Structure Decision**: the phase 1 layout, unchanged. New code goes under the three leave
sections in `app/(app)/`, `components/leave/`, `lib/domain/` and `lib/data/`.

## Complexity Tracking

No constitution violation. Five points are recorded so nobody is surprised:

| Point | Why it is needed | Simpler choice turned down |
|---|---|---|
| A fifth grant-free read, `getLeaveRequestFacts()` | `can()` needs who asked and who their manager is before any grant exists. It returns three ids and the requester's status (C3), and only the guard calls it. Same reason as 002's fourth | Passing the requester's id from the page: the page would be trusted with the facts `can()` depends on |
| Phase 1 code changes: `requestId` on the `leave_request` target, one action name | A grant must name the one request it was given for (002 research 2a). `can()` ignores the new field; no answer changes | A request id argument on approve, reject and cancel: one wrong argument would decide someone else's request |
| A test that writes to the shared database (`npm run test:race`) | SC-007 and PRD §6 are about two approvals at the same moment. Only a real database can show that. It runs on request, deletes nothing (it never deletes an activity log row), ends by reloading the sample data, and `npm test` skips it. It lives in `lib/data/` because lint lets only that folder import the database client | Unit tests only: they prove the rule, not the lock |
| A migration in a phase that changes no table (`<timestamp>_function_lockdown.sql`) | 001's code review found that a function added later could be run through the Data API, because every role gets that right through PUBLIC (CR9), and that `service_role` keeps rights on later objects (CR9b). Routed to this phase by the coordinator. It only removes rights | Leaving it for the first phase that adds a function: the gap would open the moment that function is created, and `db:check` passes today only because there is nothing to check |
| The weekend is fixed in code as Saturday and Sunday | LV-3 says "weekends"; LV-7 and PRD §8 don't list the weekend as a setting. It lives in one pure function | A weekend setting: a new field and screen the PRD doesn't ask for |

## Open Points for the Owner

1. **002 is built and on this branch** (done: develop merged in, 24bac67). T001 still checks it.
2. **`CLAUDE.md` points at `specs/003-leave/plan.md`** (done: beba481).
3. **The race test writes to the one shared database**, which the live site also reads. It runs
   only on request. It deletes nothing and never deletes an activity log row. The command ends
   with `npm run db:seed`, which reloads the sample data (coordinator decision, 2026-12-04).
4. **"Set days for everyone" does not change the leave type's days per year.** A person added
   later gets the type's number. The screen says so. HR changes both when they should match.
5. **A below-zero balance has no fix-it screen.** HR puts it right with "Set days for everyone"
   or by asking the person to cancel a request (Clarifications, Q4).
6. **An HR Admin with no manager and no HR colleague** can't get their own leave decided. The
   sample company has two HR Admins, so the demo is not affected (spec, Edge Cases).
7. **Phase 4 note.** The home page will need "pending approvals" and "who is off this week".
   `listPendingForApprover` and the pure rules are written so phase 4 can reuse them. Nothing for
   the home page is built here.
8. **Phase 5 note.** The assistant's balance tool should call `buildCards` through a read that
   takes a `leave.view` grant for the asker. Nothing for the assistant is built here.
9. **After the lockdown migration is applied (T002b)**, `npm run db:seed` and
   `npm run db:migrate` stop on every branch and worktree that lacks the new file. The
   coordinator should get the migration file onto `develop` and the other worktrees soon after,
   or time T002b for when nobody else needs to reload the sample data.
10. **`service_role` gets no rights in `public`, now or later** (`contracts/database.md`,
    decision 3). This is my reading of 001 research section 0. Say if the owner wants it kept.
11. **A manager no longer sees the leave of an Exited former report** (sync check). 002 decided,
    after this plan was written, that an Exited person is no one's direct report. Phase 3 puts
    that into `employeeTarget()`, which is phase 2 code (`contracts/permissions.md`, "Exited
    people"; T005, T006). HR still sees it. If the coordinator would rather leave it, strike that
    section and the matching lines in T005, T006 and quickstart section 4.
12. **Browser tab titles** got a requirement of their own, FR-059, as 002's FR-041 did (002 log,
    2026-12-04 04:29). It is the one spec line the sync check added.
13. **The race test takes about 10 to 15 minutes from the laptop** (100 rounds, about 20 queries
    a round at 240 to 400 ms each). SC-007 asks for 100 of 100, so the number stays.
14. **Nothing but reading stops two `tx` queries being started together.** T061 checks it by
    reading. A check inside `tests/helpers/fake-tx.ts` could enforce it; it is in the parking lot,
    not built.
