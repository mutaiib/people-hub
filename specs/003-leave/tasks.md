---

description: "Task list for Leave (Phase 3)"
---

# Tasks: Leave (Phase 3)

**Input**: Design documents from `specs/003-leave/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Written on**: Claude Fable 5.2, as the constitution requires.

**Tests**: Tests for `can()`, the guard, the pure leave rules and the one-transaction writes are
MANDATORY and come first: write them, run them, see them fail, then write the code (constitution,
Principles II, III, IV and V). Every `[Rule]` code task has its own test task just before it.
Other tests are included only where the plan asks for them.

**Organization**: Tasks are grouped by user story. Paths are from the repository root. "001" means
`specs/001-foundation`. "002" means `specs/002-people`. A contract name with no folder, such as
`contracts/changes.md`, means the one in `specs/003-leave/`.

## Format: `[ID] [P?] [Rule?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Rule]**: Touches `can()`, the guard, the leave rules, or a write that must happen in one
  transaction with its activity log row. Runs on Opus; other tasks run on Sonnet (see `AGENTS.md`
  → Models)
- **[Story]**: The user story the task belongs to (US1 to US7)
- **(owner)**: A step only the owner can do. Stop and ask; do not guess or skip it
- **(sync)** in a task: text added by the sync check against phases 1 and 2 as built
  (`delivery/sync-check-planner.md`)
- **(C1)** in a task: text added by amendment C1, the answers to the builder's parked questions
  from batches 04 and 06 (`delivery/c1-planner.md`)
- **(C2)** in a task: text added by amendment C2, the answers to the parked questions from
  batches 03, 05 and 07 and the coordinator's note on date fields (`delivery/c2-planner.md`)
- **(C3)** in a task: text added by amendment C3, the coordinator's ruling on question Q1 of
  batch 09 (`delivery/c3-planner.md`)

## Rules for every task

- Read the named contract or section before writing code. Do not invent behaviour.
- Screen text comes from `contracts/routes.md`, word for word, through `components/leave/text.ts`.
- Before using an Astryx component, look it up: `npx astryx component <Name>`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- Every page and action calls the guard first. Every data function takes a grant first and checks
  it. Every `insert`, `update` or `delete` goes through `saveChange` and its `tx` handle.
- Inside `saveChange`, await every `tx` query before the next one starts: no `Promise.all`, no
  array of queries, no query left un-awaited. Queries started together on `tx` can hang on the
  database pooler (plan.md, "What phases 1 and 2 already do"; research.md 6).
- A grant in a test comes from `authorize()`, with the mocks `lib/data/people-changes.test.ts`
  uses. Never cast or copy a grant: `assertGrant` and `saveChange` refuse it
  (`contracts/changes.md` §2, "Grants in tests").
- An exported data function about one person or one request has no id parameter. It reads the id
  from the grant with `grantedEmployeeId` or `grantedLeaveRequestId`. A helper that is not
  exported may take an id.
- Never write `{ kind: 'employee', … }` or `{ kind: 'leave_request', … }` outside
  `lib/auth/guard.ts`. Use `employeeTarget()` and `leaveRequestTarget()`.
- Never store a balance or a day count: not in a table, not in a log row, not in a cache.
- Never add a `NEXT_PUBLIC_*` variable, a package, a table, a column or a migration. The one
  exception is the migration in T002b, which only removes rights. Never import
  `lib/data/` or `lib/auth/` from a client component, or from any file under `components/`, not
  even a type (`tests/no-public-env.test.ts`). Components may import `lib/domain/`, and a form may
  import its state type from its section's `actions.ts`.
- Each new page sets its tab title as `contracts/routes.md` ("Browser tab titles") says. Each new
  form or confirm page gets an `error.tsx` beside it, copied in shape from
  `app/(app)/people/new/error.tsx` (`contracts/routes.md`, "Error screens of the form and confirm
  pages").
- There is one database, and it serves the live site. `npm run db:seed` takes under 2 minutes; if
  it runs longer than 3, stop it. If a page does not finish in 30 seconds, stop and report.
- The pure rules never read the clock. `today` and `now` are passed in by the page or action:
  `todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())` and `new Date().toISOString()`.
- `params` and `searchParams` are Promises in Next.js 16.
- A test task is done only when `npm test` has been run and the new tests fail for the right
  reason. Put the failing output in the report.
- Do not commit. The coordinator commits.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm phases 1 and 2 are in place, close the function lockdown gap from 001's
review (`contracts/database.md`), and put the screen text in one file.

- [X] T001 Confirm 001 and 002 are built: in `specs/001-foundation/tasks.md` tasks T001 to T053 are ticked, except the owner step T008; in `specs/002-people/tasks.md` T001 to T063 and T066 to T070 are ticked (sync); `lib/data/db.ts` holds `query_timeout: 10` and `max_pipeline: 1` (sync); these files exist: `lib/data/write.ts`, `lib/domain/change-log.ts`, `lib/data/people.ts`, `tests/helpers/fake-tx.ts`, `tests/target-source.test.ts`, `tests/write-coverage.test.ts`, `app/(app)/people/[id]/page.tsx`; and `npm test`, `npm run lint`, `npm run build` and `npm run db:check` all pass on this branch. Run `npm run db:seed`. If anything is missing or red, stop and report; do not fix phase 1 or phase 2 code here.
- [X] T002a [Rule] Widen the lockdown part of `scripts/db-check.ts` as `contracts/database.md` section 4 says, and change nothing else in the script: add `service_role` to the role list of the sequence line and of the function line, and to the grantee list of the default-rights line, and rename the three lines word for word; after the shape checks, create the probe function `public.db_check_probe()` and the probe table `public.db_check_probe_table` inside the same rolled-back transaction, and add the three probe lines with the names, queries and pass conditions in the contract. The script still connects with `DATABASE_ADMIN_URL` and still always rolls back. Run `npm run db:check`. Done when it FAILS on exactly the three names listed in `contracts/database.md` section 5, step 1, and every other line passes, the two sequence lines included (amendment B01: they already hold on this database and stay as guards); put the output in the report. If it fails on other names, or passes, stop and report. This is the test for T002b.
- [X] T002b [Rule] Add the function lockdown migration. Run `npx supabase migration new function_lockdown` and fill `supabase/migrations/<timestamp>_function_lockdown.sql` with the SQL in `contracts/database.md` section 3, word for word, and nothing else: no `create`, no `grant`, no `drop`. Keep the global line without `in schema` exactly as written. Keep the two sequence statements too, though they change nothing today (`contracts/database.md` section 5, "Why three"). Before applying it, tell the coordinator: it changes the one shared database, and from then on `npm run db:seed` and `npm run db:migrate` stop on any branch that lacks this file. Then run `npm run db:migrate` and `npm run db:check`. Done when `db:check` passes every line, `npm run db:seed` runs to the end, and `npm test` is still green. Do not edit the two migrations from 001.
- [X] T002 Create `components/leave/text.ts` (no `"use client"`, no imports from `lib/data` or `lib/auth`). (sync) Needs T014: import the `LeaveMessageKey` type from `lib/domain/leave-input.ts` and hold the messages in a `Record<LeaveMessageKey, …>`, so a missing key fails type checking and the key list is written once (as `components/people/text.ts` does; 002 amendment B2). For "Page not found", "Try again" and "Something went wrong", reuse `COMMON_TEXT` from `components/people/text.ts`; do not copy the words. (C2) `COMMON_TEXT` holds only the first two. "Something went wrong" is written once, in `app/(app)/error.tsx`, and the nine form pages render that file, so `text.ts` has no entry for it (as built). Also export the tab titles in `contracts/routes.md` ("Browser tab titles"). Export, word for word from `contracts/routes.md`: the request status labels; `formatDate(isoDate)` ("3 December 2026") and `formatDateWithWeekday(isoDate)` ("Tuesday, 26 January 2027"), both with `Intl.DateTimeFormat('en-GB', { …, timeZone: 'UTC' })` on the date parsed as UTC; `formatRequestDates(start, end, halfDay)` (the three forms under "Dates of a request"); `formatDays(n)` ("1 day", otherwise "<n> days"); `formatNumber(n)` ("18", "0.5"); `firstName(fullName)`; `workingDaysLine(n)` (the two count texts and the zero text); `waitingCount(n)`; every page title, heading, label, option, help text, button, caption and state text for the thirteen screens; the notices of the three sections; and `messageText(key, details?)` covering every key in the "Messages" table, with `over_balance` using "day" only when available is 1, `approve_over_balance` built from `details.firstName`, `details.available`, `details.typeName`, `details.year` and `details.needed`, `overlap` from `details.start` and `details.end` ((C2) never with "(half day)", as built), and `year_not_allowed` and `holiday_year_not_allowed` from `details.thisYear` and `details.nextYear`. Add `components/leave/text.test.ts`: every message key returns non-empty text; `messageText('over_balance', { available: 2, needed: 3, typeName: 'Annual' })` gives "You have 2 Annual days available. This request needs 3."; with available 1 it says "1 Annual day available"; `formatDays(0.5)` gives "0.5 days" and `formatDays(1)` gives "1 day"; `formatRequestDates('2026-03-03', '2026-03-05', false)` gives "3 March 2026 to 5 March 2026"; a half day gives "3 March 2026 (half day)"; `workingDaysLine(1)` gives "This request uses 1 working day".

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The new permission answer, the guard additions for one request, and the pure rules
every story reads: working days, overlap, balances and input checks.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Permissions and guard

- [X] T003 [Rule] In `lib/types.ts`, add `leave.list_pending` to `ACTIONS` right after `leave.view`, and add `requestId: string` to the `leave_request` kind of `Target`. Change nothing else there. In `lib/domain/permissions.test.ts`: give every existing `leave_request` target a `requestId` (any fixed UUID) so the file compiles, changing no expected answer; add `leave.list_pending` to the table with target kind `none` and failing rows for HR Admin (yes), Manager (yes), Employee (no) and an Exited user of each role (no); add the two named cases under "Required tests" in `contracts/permissions.md` (an HR Admin decides the request of a person who has a manager; `leave.view` of an Exited target as HR Admin). Run `npm test` and confirm the `leave.list_pending` rows fail and every 001 and 002 row still passes.
- [X] T004 [Rule] Add the `leave.list_pending` rule to `can()` in `lib/domain/permissions.ts` to make T003 pass: target kind `none`; yes for `hr_admin` and `manager`; no for `employee`. Keep the order of checks (Exited → no; unknown action → no; then the rule). Do not change any other rule. Done when `npm test` is green.
- [X] T005 [Rule] Extend `lib/auth/guard.test.ts` with failing tests for `leaveRequestTarget`, `grantedLeaveRequestId` and `filterDecidable`: every case under "`lib/auth/guard.test.ts`" in `contracts/permissions.md`. Mock `getLeaveRequestFacts` from `@/lib/data/leave-facts` the way the file mocks `getEmployeeFacts`. (sync) These cases include: an upper-case id gives the stored id; a forged grant and a copied grant get no request id; and the `employeeTarget` cases under "Exited people" (the `getEmployeeFacts` mock's type gains an optional `status`). Extend `tests/target-source.test.ts` as "`tests/target-source.test.ts`" there says: also fail on `kind: "leave_request"` or `kind: 'leave_request'` outside `lib/auth/guard.ts` and `lib/types.ts`; add `requestId` to the scanner's id names, with scanner self-tests for it written first. (sync) Do not add the two leave files to its file list here: a listed file that is missing fails the test; T022 adds them. Prove the new check works with a temporary file `lib/data/zz-bad.ts` holding `{ kind: "leave_request", requestId: "x", employeeId: "y", managerId: null }`: see it fail naming the file, then delete the file. Run `npm test` and confirm the guard tests fail.
- [X] T006 [Rule] Create `lib/data/leave-facts.ts` (imports `server-only`) with `getLeaveRequestFacts(id)`: one query, `leave_requests` joined to `employees` on the requester, returning `{ requestId, employeeId, managerId }` or null; no grant; a comment saying this is the fifth grant-free read and only the guard may call it (research.md 2). In `lib/auth/guard.ts` add and export `leaveRequestTarget(requestId)` (the four steps in `contracts/permissions.md`; check the UUID shape before any query), `grantedLeaveRequestId(grant, ...allowedActions)` and `filterDecidable(user, rows)`. (sync) `leaveRequestTarget` tests the id with `UUID_PATTERN` from `lib/domain/sign-in.ts` and returns the ids as the facts give them; `grantedLeaveRequestId` calls `assertGrant(grant, ...allowedActions)` first. (sync) Exited people (`contracts/permissions.md`): in `lib/data/employees.ts`, `getEmployeeFacts` also selects `status`, and the comment at the top names five grant-free reads; in `employeeTarget`, return `managerId: null` when the status is `exited`, and change nothing else in it. Do not change `authorize`, `requireUser`, `assertGrant` or `grantedEmployeeId`. Done when T005 passes and `npm test` is green.

### Pure rules

- [X] T007 [P] [Rule] Write failing tests in `lib/domain/leave-days.test.ts` for `isWorkingDay`, `countWorkingDays` and `yearOf`: every case under "`leave-days.ts`" in `contracts/changes.md` §1. Use real dates (2 March 2026 is a Monday). Run `npm test` and confirm they fail.
- [X] T008 [Rule] Create `lib/domain/leave-days.ts` to make T007 pass. Pure. Work out the weekday with `Date.UTC` from the `YYYY-MM-DD` text; step through days with 002's `addDays`. Never read the clock or a time zone. Do not change the holiday set passed in.
- [X] T009 [P] [Rule] Write failing tests in `lib/domain/leave-overlap.test.ts` for `findOverlap`: every case under "`leave-overlap.ts`" in `contracts/changes.md` §1. Run `npm test` and confirm they fail.
- [X] T010 [Rule] Create `lib/domain/leave-overlap.ts` to make T009 pass. Pure. Compare the dates as text (`YYYY-MM-DD` sorts correctly).
- [X] T011 [Rule] Write failing tests in `lib/domain/leave-balance.test.ts` for `allocatedDays`, `balance` and `buildCards`: every case under "`leave-balance.ts`" in `contracts/changes.md` §1 (needs T008). Run `npm test` and confirm they fail.
- [X] T012 [Rule] Create `lib/domain/leave-balance.ts` to make T011 pass, with the types in `contracts/changes.md` §1. Pure. It uses `countWorkingDays` and `yearOf`; it never rounds; `available` may be negative; null means no limit. Export the `LeaveType`, `Allocation`, `BalanceRequest`, `Balance` and `Card` types.
- [X] T013 [P] [Rule] Write failing tests in `lib/domain/leave-input.test.ts` for `checkLeaveInput`, `checkRejectInput` and `parseYear`: every case under "`leave-input.ts`" in `contracts/changes.md` §1, with `today = '2026-12-04'`. Run `npm test` and confirm they fail.
- [X] T014 [Rule] Create `lib/domain/leave-input.ts` to make T013 pass. Pure. It uses 002's `isCalendarDate`. It returns every field error at once, with the message keys in `data-model.md` ("Field rules for apply"). Export the `LeaveInput`, `LeaveField` and `LeaveMessageKey` types (`LeaveMessageKey` lists every key in the "Messages" table of `contracts/routes.md`).

**Checkpoint**: `npm test` is green. Nothing on screen has changed yet.

---

## Phase 3: User Story 1 - See my leave balances (Priority: P1) 🎯 MVP

**Goal**: Anyone signed in sees one card per leave type and their own requests.

**Independent Test**: Sign in as Sara and open My leave. Check each card against her allocation
and requests (quickstart.md section 4, "Sara", first four lines).

- [X] T015 [US1] Create `lib/data/leave.ts` (imports `server-only`) with `getLeaveOverview(grant, year)`, as `contracts/changes.md` §3 and `data-model.md` ("What each screen reads") say. Get the person from `grantedEmployeeId(grant, 'leave.view')`; the function has no id parameter. Read: every leave type; that person's allocations for `year`; every request of that person with the leave type's name and the decider's `full_name` (left join), newest `start_date` first; holiday dates of every year those requests touch plus `year`. Turn `days_per_year` and `days` into numbers here. Build `cards` with `buildCards` and give each request its working days with `countWorkingDays`. Return no phone, emergency contact or email.
- [X] T016 [P] [US1] Create `components/leave/balance-cards.tsx`, `components/leave/year-switch.tsx` (props: `basePath`, `year`, `thisYear`, `nextYear`; two links, the current one with `aria-current="page"`) and `components/leave/request-table.tsx` (props: `requests`, `caption`, `emptyText`, and `showCancel` with `today`; the columns, the "Decision" text and the "Cancel request" link rule exactly as "My leave" in `contracts/routes.md`; with `showCancel` false there is no last column). Server components. Text from `components/leave/text.ts`. The components decide nothing about access.
- [X] T017 [US1] Replace `app/(app)/my-leave/page.tsx` with My leave, as `contracts/routes.md` ("My leave") says. Keep the first line `authorize('section.view', { kind: 'section', section: 'my_leave' })` so 001's guard-coverage test still passes; then `const user = gate.user`, `const target = await employeeTarget(user.id)`, `authorize('leave.view', target)`; show `<NoAccess />` if either refuses. Get `today`, then `parseYear(searchParams.year, today)`, then `getLeaveOverview(viewGate.grant, year)`. Render the notice (only the two known values), the heading, the year switch, the cards and the request table with `showCancel` true. Do not add the "Apply for leave" button yet (T024). Keep the page's `metadata` export. Add `app/(app)/my-leave/loading.tsx` (skeleton) and `app/(app)/my-leave/error.tsx` (client component: "We can't load your leave." and "Try again"; (sync) same shape as `app/(app)/people/error.tsx`, whose props are `error` and `retry`).
- [ ] T018 [US1] Check the story in a browser (`npm run dev`, with `chrome-devtools-axi` if available). Tick quickstart.md section 4, "Sara", lines 1 to 4 (US1-1 to US1-6). Also open My leave as Priya, Arjun and Kabir. Fix what fails. Report each line as pass or fail.

**Checkpoint**: My leave shows real balances for every role. "Cancel request" links lead to a page that does not exist yet.

---

## Phase 4: User Story 2 - Apply for leave (Priority: P1)

**Goal**: A person applies for leave, sees the working-day count first, and gets a clear message
when a rule refuses the request.

**Independent Test**: As Sara, apply across a weekend and check the count; try the overlap,
balance and zero-day refusals; then send a valid request and check the card.

- [X] T019 [Rule] [US2] Write failing tests in `lib/domain/leave-decisions.test.ts` for `decideApply(raw, snapshot, ctx)`: every `decideApply` case under "`leave-decisions.ts`" → "Required tests" in `contracts/changes.md` §1. Build the snapshot by hand in the file (Annual 18, Sick 10, Unpaid no limit, one inactive type, two holidays). Run `npm test` and confirm they fail.
- [X] T020 [Rule] [US2] Create `lib/domain/leave-decisions.ts` with the types in `contracts/changes.md` §1 and `decideApply`, following its six steps in order, to make T019 pass. Pure: `today`, `newId` and `employeeId` come from `ctx`. The log entry is as `data-model.md` ("`activity_log`") says: action `leave.apply`, `before` null, no day count.
- [X] T021 [Rule] [US2] Write failing tests in `lib/data/leave-changes.test.ts` for `applyForLeave(grant, input, today)`, with `@/lib/data/db` mocked by `tests/helpers/fake-tx.ts`: the `applyForLeave` cases and the "each function" cases under "`lib/data/leave-changes.ts`" → "Required tests" in `contracts/changes.md` §2. (sync) Grants are real ones from `authorize()`, as "Grants in tests" there says; include the forged-grant and copied-grant cases. Run `npm test` and confirm they fail.
- [X] T022 [Rule] [US2] Create `lib/data/leave-changes.ts` (imports `server-only`) with `applyForLeave` to make T021 pass, following the six steps in `contracts/changes.md` §2: read the person with `grantedEmployeeId(grant, 'leave.apply')`; inside one `saveChange`, first `select pg_advisory_xact_lock(7003)`; load the snapshot through `tx` with one private helper `loadSnapshot(tx, employeeId)` (every leave type, that person's allocations, that person's requests, holiday dates of this year and next); call `decideApply` with a new `crypto.randomUUID()`; on refusal return `refused` (with `details.thisYear` and `details.nextYear`); otherwise insert the row and return `saved` with the log. No employee id parameter. (sync) Await every `tx` query in turn; `loadSnapshot` awaits its four reads one after the other. (C1) As built, the helper is `loadSnapshot(tx, employeeId, firstYear)` and apply passes `yearOf(today)`; this is now the contract (`contracts/changes.md` §2, "Which holiday years"). (sync) Then add `lib/data/leave.ts` and `lib/data/leave-changes.ts` to the file list in `tests/target-source.test.ts` and see it stay green.
- [X] T023 [US2] Add `getApplyChoices(grant, thisYear)` to `lib/data/leave.ts`, as `contracts/changes.md` §3 says: grant `leave.apply`; the person from `grantedEmployeeId`; active leave types by sort order, holiday dates of this year and next, and the person's cards for this year.
- [X] T024 [US2] Create `components/leave/apply-form.tsx` (`"use client"`, `useActionState`): the five fields, help texts and buttons of "Apply for leave" in `contracts/routes.md`; the leave type options with "(<n> available)" or "(no limit)"; the live count under the dates, worked out with `countWorkingDays` from `lib/domain/leave-days.ts` and a `Set` of the `holidays` prop, shown only when both dates pass `isCalendarDate` ((C2) and their years are at most one apart; the help text under the count shows only with the count; both as built), inside an `aria-live="polite"` region; (C2) this file also exports `LeaveErrorSummary` and `useAttempt` for the other leave forms (as built); field errors and the form error as 002's "Forms: how errors show"; every field keeps what was typed. Add `applyLeaveAction(prevState, formData)` to a new `app/(app)/my-leave/actions.ts` (`"use server"`): `requireUser()`, `employeeTarget(user.id)`, `authorize('leave.apply', target)` (refused → `no_access`), `applyForLeave(gate.grant, input, today)`; on errors return them with the typed values and `details`; on success `revalidatePath('/', 'layout')` and redirect as `contracts/routes.md` says ((C1) the year is `yearOf` of the posted start date; the fields are named as "Form field names" there says). Create `app/(app)/my-leave/apply/page.tsx`: the same guard calls, `getApplyChoices`, the form, and the "no leave types" text when there are none; (sync) with its tab title and `app/(app)/my-leave/apply/error.tsx`. Add the "Apply for leave" button to `app/(app)/my-leave/page.tsx`, shown only when `authorize('leave.apply', target)` allows.
- [ ] T025 [US2] Check the story in a browser. Tick quickstart.md section 4, "Sara", lines 6 to 17 (US2-1 to US2-10, the New Year and past-date lines). In the database confirm one new `activity_log` row with action `leave.apply` per saved request and none for a refused one (US2-11). Fix what fails. Report each line as pass or fail.

**Checkpoint**: Sara can apply. Her pending and available numbers change at once.

---

## Phase 5: User Story 3 - Approve or reject a request (Priority: P1)

**Goal**: Managers decide their direct reports' requests and HR decides anyone's, never their
own. Approval checks the balance again in the same step.

**Independent Test**: Sara applies; Arjun approves in one click; Sara's card shows the days as
used. Repeat with a rejection. Vikram's request shows only to HR.

- [X] T026 [Rule] [US3] Extend `lib/domain/leave-decisions.test.ts` with failing tests for `decideApprove` and `decideReject`: every case for the two under "`leave-decisions.ts`" → "Required tests" in `contracts/changes.md` §1, including the pair "two pending requests of 2 days with 3 days left". Run `npm test` and confirm they fail.
- [X] T027 [Rule] [US3] Add `decideApprove` and `decideReject` to `lib/domain/leave-decisions.ts` to make T026 pass, following their steps in `contracts/changes.md` §1 in order. The approval check uses `used` plus this request's working days against `allocatedDays`, for the request's own leave type and year. Pure: `now` and `deciderId` come from `ctx`.
- [X] T028 [Rule] [US3] Extend `lib/data/leave-changes.test.ts` with failing tests for `approveLeave(grant, now)` and `rejectLeave(grant, input, now)`: the cases for the two under "`lib/data/leave-changes.ts`" → "Required tests" in `contracts/changes.md` §2, including "two approvals one after the other". (sync) Real grants, made with `leaveRequestTarget()` and `authorize()`. (C1) Include the holiday-year case: a request that starts in 2025, approved with `now` in 2026, reads the holidays of 2025 and 2026 and not 2027. `decided_by` is checked for approve and reject only. Run `npm test` and confirm they fail.
- [X] T029 [Rule] [US3] Add `approveLeave` and `rejectLeave` to `lib/data/leave-changes.ts` to make T028 pass, following `contracts/changes.md` §2: the request id only from `grantedLeaveRequestId`; the lock first; load the request, the requester's `status` and `full_name`, and (for approve) `loadSnapshot` for the requester, all through `tx`; call the decide function with `deciderId = grant.user.id`; update only the columns in `set`, `where id = … and status = 'pending'`; return `saved` with the log. No id parameters. (sync) Await every `tx` query in turn: the lock, the request, the requester, each snapshot read, the update. This is the one transaction that holds the balance check and the approval (plan.md, "What phases 1 and 2 already do"). (C1) `approveLeave` calls `loadSnapshot(tx, <the requester's id>, yearOf(request.startDate))`: the holiday years come from the request, never from `now`. If no request row is found, read nothing more and call the decide function with `null`, `null` and (for approve) an empty snapshot. Reuse the private `loadRequest` that T036 added. Do not check the number of rows the update changed (`contracts/changes.md` §2, the three C1 paragraphs).
- [X] T030 [Rule] [US3] Create `lib/data/approval-race.db.test.ts` exactly as quickstart.md section 3 says, inside `describe.skipIf(process.env.RUN_DB_TESTS !== '1')`. (sync) It is in `lib/data/` and imports the client as `./db`, because `npm run lint` refuses that import from `tests/`. It uses the real `sql` for its setup and for setting the two requests back to Pending between rounds, each query awaited in turn, and the real `approveLeave`. (sync) Its two grants are real: mock only `@/lib/auth/session` (`readSessionEmployeeId` gives the HR Admin's id), `next/navigation` and React's `cache`, then call the real `leaveRequestTarget()` and `authorize('leave.approve', target)` for each request, once, before the rounds. (sync) Give the test its own time limit of 30 minutes; from the laptop 100 rounds take about 10 to 15. If a round fails with a query time-out, stop and report; do not change `lib/data/db.ts`. The test deletes nothing: no `delete` statement anywhere in the file, and it never deletes or updates an `activity_log` row. It has no clean-up step; the reload does that. Add to `package.json` scripts: `"test:race": "RUN_DB_TESTS=1 node --env-file=.env.local ./node_modules/vitest/vitest.mjs run lib/data/approval-race.db.test.ts; status=$?; npm run db:seed; exit $status"`, so the run always ends with `npm run db:seed` and still fails when the test fails. Confirm `npm test` reports the file as skipped. Run `npm run test:race` only for this task and for T062, never as part of `npm test`; report the result of the 100 rounds and the seed's row counts. If any round gives two approvals, stop and report; do not weaken the test.
- [X] T031 [US3] Add `listPendingForApprover(grant)` and `getRequestSummary(grant)` to `lib/data/leave.ts`, as `contracts/changes.md` §3 and research.md 3 say. `listPendingForApprover`: `assertGrant(grant, 'leave.list_pending')`; one query for `pending` requests whose requester's status is not `exited`, ordered by `created_at`, with the requester's id, full name and manager's full name and the type's name; pass the rows through `filterDecidable(grant.user, rows)`; then one read each of the listed people's allocations and `pending` and `approved` requests, all leave types, and the holidays of every year in which a listed request starts (C1), and work out `workingDays` and `available` per row with `countWorkingDays`, `allocatedDays` and `balance`. `getRequestSummary`: the request from `grantedLeaveRequestId(grant, 'leave.reject', 'leave.cancel')`; no id parameter. (sync) No row type from this file is imported under `components/`: the tables declare their own props.
- [X] T032 [P] [US3] Create `components/leave/approvals-table.tsx` (server component: the count, the columns of "Approvals" in `contracts/routes.md`, the "Manager" column only when a `showManager` prop is true, the empty text), `components/leave/approve-button.tsx` (`"use client"`, `useActionState`: one form with the "Approve" button and its screen reader label; a refusal message in a `role="alert"` under it) and `components/leave/reject-form.tsx` (`"use client"`, `useActionState`: the comment field ((C1) named `comment`), help text, "Reject request", "Cancel", errors as in 002's "Forms: how errors show"; (sync) when the action returns a form error, the message only, with no field and no button).
- [X] T033 [US3] Create `app/(app)/approvals/actions.ts` (`"use server"`) with `approveLeaveAction(requestId, prevState, formData)` and `rejectLeaveAction(requestId, prevState, formData)`: each calls `leaveRequestTarget(requestId)` (null → `not_found`), `authorize('leave.approve' | 'leave.reject', target)` (refused → `no_access`), then `approveLeave(gate.grant, now)` or `rejectLeave(gate.grant, input, now)`; on a refusal return its keys and `details`; on success `revalidatePath('/', 'layout')` and redirect to `/approvals?notice=approved` or `?notice=rejected`. Replace `app/(app)/approvals/page.tsx`: keep the first line `authorize('section.view', { kind: 'section', section: 'approvals' })`; then `authorize('leave.list_pending', { kind: 'none' })`; `<NoAccess />` if either refuses; `listPendingForApprover`; the notice; the table with `showManager` true for an HR Admin; bind each row's id into `approveLeaveAction`. Add `loading.tsx` and `error.tsx` ("We can't load the requests." and "Try again"). Create `app/(app)/approvals/[id]/reject/page.tsx`: `leaveRequestTarget(id)` (null → `notFound()`), `authorize('leave.reject', target)` (`<NoAccess />`), `getRequestSummary`; the form when the status is Pending, otherwise the `not_pending` message and the back link. (sync) Keep the Approvals page's `metadata` export; give the reject page its tab title with `generateMetadata` (the page's own guard calls, then `getRequestSummary` for the name) and `app/(app)/approvals/[id]/reject/error.tsx`. The Approvals `error.tsx` has the shape of `app/(app)/people/error.tsx`.
- [ ] T034 [US3] Check the story in a browser. Tick quickstart.md section 4: "Sara" line 5; "Arjun" lines 1 to 4 and 8; "Sara again" line 1; "Priya" lines 1 to 3; "A decision that comes too late", line 1 (US3-1 to US3-9 and US3-12 to US3-16; US3-10 is checked in T049 and US3-11 by T030). Time the approval (SC-003). In the database confirm one `activity_log` row per decision with `status`, `decided_by` and `decided_at` (US3-15). Reload the sample data afterwards. Fix what fails. Report each line as pass or fail.

**Checkpoint**: The full flow works: apply, then approve or reject. Phase 2's "On leave" shows for approved leave.

---

## Phase 6: User Story 4 - Cancel my request (Priority: P2)

**Goal**: A person cancels their own Pending request, or an Approved one before it starts.

**Independent Test**: As Sara, cancel a pending request and an approved one that starts later.
Confirm one that starts today can't be cancelled.

- [X] T035 [Rule] [US4] Extend `lib/domain/leave-decisions.test.ts` with failing tests for `decideCancel(request, today)`, and `lib/data/leave-changes.test.ts` with failing tests for `cancelLeave(grant, today)`: every `decideCancel` case in `contracts/changes.md` §1 and the `cancelLeave` cases in §2. Run `npm test` and confirm they fail.
- [X] T036 [Rule] [US4] Add `decideCancel` to `lib/domain/leave-decisions.ts` and `cancelLeave` to `lib/data/leave-changes.ts` to make T035 pass. `cancelLeave` takes the request only from `grantedLeaveRequestId(grant, 'leave.cancel')`, locks first, loads the request through `tx`, and updates `status` only, `where id = … and status = <the status read>`. (sync) Each `tx` query awaited in turn.
- [X] T037 [US4] Create `components/leave/confirm-form.tsx` (`"use client"`, `useActionState`; props: the action, the submit label, the cancel link's label and address; it shows one submit button, the link, and a form error in a `role="alert"` when the action returns one; (sync) with a form error it shows the message only, no button and no link, as `components/people/exit-confirm.tsx` does; (C2) the page's text is passed in as the form's children, so the form can hide it too after a form error, as built). Add `cancelLeaveAction(requestId, prevState, formData)` to `app/(app)/my-leave/actions.ts`: `leaveRequestTarget` (null → `not_found`), `authorize('leave.cancel', target)` (refused → `no_access`), `cancelLeave(gate.grant, today)`, then `revalidatePath('/', 'layout')` and the redirect in `contracts/routes.md`. (C2) If `getRequestSummary` finds nothing, the action returns `not_found` (as built). (C1) The redirect needs the request's year and `cancelLeave` returns no date: call `getRequestSummary(gate.grant)` before `cancelLeave` and take `yearOf` of its start date (`contracts/routes.md`, "The year in a redirect"). Create `app/(app)/my-leave/requests/[id]/cancel/page.tsx` as "Confirm cancel" there says: `leaveRequestTarget(id)` (null → `notFound()`), `authorize('leave.cancel', target)` (`<NoAccess />`), `getRequestSummary`; show the confirm form when the request is Pending, or Approved with a start date after today; otherwise the `leave_started` or `not_cancellable` message and the back link. (sync) Its tab title comes from `generateMetadata` (`leaveRequestTarget(id)` null → "Page not found"), and it gets `app/(app)/my-leave/requests/[id]/cancel/error.tsx`.
- [ ] T038 [US4] Check the story in a browser. Tick quickstart.md section 4: "Sara" lines 18, 19 and 22; "Sara again" line 2; "Leave that has started", both lines (US4-1 to US4-7). Confirm the cancel log row holds `status` before and after. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Apply, decide and cancel all work, and every number follows at once.

---

## Phase 7: User Story 5 - See a team member's balances and history (Priority: P2)

**Goal**: HR opens anyone's leave, a manager opens a direct report's, from the profile.

**Independent Test**: As Arjun, open Sara's leave from her profile; confirm a stranger's is
refused. As Priya, open anyone's. As Sara, confirm Arjun's is refused.

- [X] T039 [US5] Create `app/(app)/people/[id]/leave/page.tsx`, `loading.tsx` and `error.tsx` ("We can't load this person's leave." and "Try again"), as "A person's leave" in `contracts/routes.md` says. In order: `employeeTarget(id)` (null → `notFound()`); `authorize('leave.view', target)` (`<NoAccess />`); `authorize('employee.view', target)` and 002's `getProfile(profileGate.grant)` for the full name; `parseYear`; `getLeaveOverview(viewGate.grant, year)`. Render the back link, the heading, the year switch with `basePath` `/people/<id>/leave`, the cards, and the request table with `showCancel` false, heading "Requests" and the "<first name> has no leave requests yet." text. No apply button. Never pass `id` to a data function. (sync) The tab title comes from `generateMetadata` with the same guard calls and `getProfile`, as `app/(app)/people/[id]/page.tsx` does. `error.tsx` has the shape of `app/(app)/people/error.tsx`.
- [X] T040 [US5] Add the "View leave" link to `app/(app)/people/[id]/page.tsx`, in the profile's button slot: call `authorize('leave.view', target)` with the page's existing target; show the link only when it allows; it goes to `/my-leave` when `target.employeeId` is the signed-in person's id, otherwise to `/people/<id>/leave`. Change nothing else on the profile. (sync) As built, the page fills a `buttons` array: add one entry to it. The link shows on an Exited person's profile too, when the guard allows (HR only, after T006).
- [ ] T041 [US5] Check the story in a browser. Tick quickstart.md section 4: "Sara" lines 20 and 21; "Arjun" lines 5, 6 and 9 (line 9 is the Exited former report, sync); "Priya" line 4 (US5-1 to US5-5). Fix what fails. Report each line as pass or fail.

**Checkpoint**: The PRD §5 row "View balances and leave history" holds for all three roles.

---

## Phase 8: User Story 6 - HR sets up leave types and yearly allocations (Priority: P2)

**Goal**: HR adds and edits leave types and sets everyone's days for a year, with no code change.

**Independent Test**: As Priya, add "Study leave" and see its card as Sara; set Annual to 20 for
next year and check Sara's card; switch a type off and check the apply form.

- [X] T042 [Rule] [US6] Write failing tests in `lib/domain/leave-settings.test.ts` for `checkLeaveTypeInput`, `checkAllocationInput`, `makeCode`, `decideAddLeaveType`, `decideEditLeaveType` and `decideSetAllocation`: the cases for these six under "`leave-settings.ts`" → "Required tests" in `contracts/changes.md` §1. Run `npm test` and confirm they fail.
- [X] T043 [Rule] [US6] Create `lib/domain/leave-settings.ts` with those six functions and the `LeaveTypeRow` and `SettingsRefusal` types, to make T042 pass. Pure. Use 002's `diffFields` for the edit. The log entries are as `data-model.md` ("`activity_log`") says.
- [X] T044 [Rule] [US6] Write failing tests in `lib/data/leave-settings-changes.test.ts` for `addLeaveType`, `editLeaveType` and `setAllocationForEveryone`, with the fake transaction: the cases that apply to these three under "`lib/data/leave-settings-changes.ts`" → "Required tests" in `contracts/changes.md` §2. (sync) Real grants from `authorize('leave.configure', { kind: 'none' })`. Run `npm test` and confirm they fail.
- [X] T045 [Rule] [US6] Create `lib/data/leave-settings-changes.ts` (imports `server-only`) with those three functions to make T044 pass, as `contracts/changes.md` §2 says: `assertGrant(grant, 'leave.configure')` before anything; inside one `saveChange`, the lock `select pg_advisory_xact_lock(7003)` first; load through `tx`; call the decide function; write. `setAllocationForEveryone` runs the one `insert … select … on conflict (employee_id, leave_type_id, year) do update` statement. Map error `23505` on `leave_types_name_key` to `type_name_taken` (read `code` and `constraint_name`, as `isEmailTaken` in `lib/data/people-changes.ts` does). (sync) Each `tx` query awaited in turn.
- [X] T046 [US6] Add `listLeaveTypes(grant)` and `getLeaveType(grant, leaveTypeId)` to `lib/data/leave.ts` (grant `leave.configure`; a non-UUID id returns null without a query).
- [X] T047 [P] [US6] Create `components/leave/leave-types-table.tsx` (server component: the "Leave types" table, its two link buttons, the empty text and the line under the table, as `contracts/routes.md` says), `components/leave/leave-type-form.tsx` (`"use client"`, `useActionState`; the three fields, plus "Active" and the text above the buttons when a `mode="edit"` prop is set) and `components/leave/allocation-form.tsx` (`"use client"`, `useActionState`; the three fields, both texts, "Set days", "Cancel"). (C1) Name the fields as `contracts/routes.md` ("Form field names") says: `name`, `daysPerYear`, `isPaid` (values `paid`, `unpaid`), `isActive` (value `on`); `leaveTypeId`, `year`, `days`. Field errors come back under the same names.
- [X] T048 [US6] Create `app/(app)/leave-settings/actions.ts` (`"use server"`) with `addLeaveTypeAction(prevState, formData)`, `editLeaveTypeAction(leaveTypeId, prevState, formData)` and `setAllocationAction(prevState, formData)`: each calls `authorize('leave.configure', { kind: 'none' })` (refused → `no_access`), then its change function, then `revalidatePath('/', 'layout')` and the redirect in `contracts/routes.md`. (C1) Read the posted values by the names in `contracts/routes.md` ("Form field names") and pass them on under those names. Replace `app/(app)/leave-settings/page.tsx`: keep the first line `authorize('section.view', { kind: 'section', section: 'leave_settings' })`; then `authorize('leave.configure', { kind: 'none' })`; `<NoAccess />` if either refuses; the notice (the six known values); the leave types table. Leave the "Holidays" part for T054. Add `loading.tsx` and `error.tsx` ("We can't load the leave settings." and "Try again"). Create `app/(app)/leave-settings/types/new/page.tsx`, `types/[id]/edit/page.tsx` (`getLeaveType`; null → `notFound()`) and `allocations/page.tsx` (`listLeaveTypes`, `parseYear` for the two year options), each starting with `authorize('leave.configure', { kind: 'none' })`. (sync) Keep the settings page's `metadata` export; give the three new pages their tab titles (`generateMetadata` on the edit page: `getLeaveType` null → "Page not found") and an `error.tsx` each.
- [ ] T049 [US6] Check the story in a browser. Tick quickstart.md section 4: "Priya" lines 5 to 12 (US6-1 to US6-9, US1-7); "Arjun" line 7; "A decision that comes too late", line 2 (US3-10). In the database confirm one `activity_log` row per saved change, and that "Set days for everyone" wrote exactly one row with `people_changed`. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: HR changes leave types and yearly days on screen. Cards follow at the next page load.

---

## Phase 9: User Story 7 - HR keeps the holiday list (Priority: P2)

**Goal**: HR adds, changes and removes holidays. Every working-day count follows.

**Independent Test**: As Priya, add a holiday on a weekday. As Sara, a request across that day
counts one day fewer.

- [X] T050 [Rule] [US7] Extend `lib/domain/leave-settings.test.ts` with failing tests for `checkHolidayInput`, `decideAddHoliday`, `decideEditHoliday` and `decideRemoveHoliday` (the holiday cases in `contracts/changes.md` §1), and `lib/data/leave-settings-changes.test.ts` with failing tests for `addHoliday`, `editHoliday` and `removeHoliday` (the cases that apply to them in §2; (sync) real grants). Run `npm test` and confirm they fail.
- [X] T051 [Rule] [US7] Add the four holiday functions and the `HolidayRow` type to `lib/domain/leave-settings.ts`, and `addHoliday`, `editHoliday` and `removeHoliday` to `lib/data/leave-settings-changes.ts`, to make T050 pass. Same shape as T045: `assertGrant`, lock first, load holidays through `tx`, decide, write, each `tx` query awaited in turn. `removeHoliday` runs `delete from holidays where id = …` through `tx`. Map error `23505` on `holidays_holiday_date_key` to `holiday_date_taken`. Confirm `tests/write-coverage.test.ts` is still green.
- [X] T052 [US7] Add `listHolidays(grant, year)` and `getHoliday(grant, holidayId)` to `lib/data/leave.ts` (grant `leave.configure`; a non-UUID id returns null without a query).
- [X] T053 [P] [US7] Create `components/leave/holidays-table.tsx` (server component: the heading with the year, the year switch with `basePath` `/leave-settings`, the "Add holiday" link, the table with weekday dates, "Edit" and "Remove" links with their screen reader labels, and the empty text) and `components/leave/holiday-form.tsx` (`"use client"`, `useActionState`; "Date" and "Name", and the text above the buttons when `mode="edit"`). (C1) Name the fields `holidayDate` and `name` (`contracts/routes.md`, "Form field names").
- [X] T054 [US7] Add `addHolidayAction(prevState, formData)`, `editHolidayAction(holidayId, prevState, formData)` and `removeHolidayAction(holidayId, prevState, formData)` to `app/(app)/leave-settings/actions.ts`, in the same shape as T048, with the redirects in `contracts/routes.md`. (C1) Each redirect carries the holiday's year (`contracts/routes.md`, "The year in a redirect"): for add and edit, `yearOf` of the posted date; for remove, call `getHoliday(gate.grant, holidayId)` before `removeHoliday`, return the `holiday_not_found` form error when it is null, and otherwise use `yearOf` of that holiday's date. Do not change `removeHoliday` or its result. Add the "Holidays in <year>" part to `app/(app)/leave-settings/page.tsx` (`parseYear`, `listHolidays`). Create `app/(app)/leave-settings/holidays/new/page.tsx`, `holidays/[id]/edit/page.tsx` and `holidays/[id]/remove/page.tsx` (`getHoliday`; null → `notFound()`; the remove page uses `components/leave/confirm-form.tsx` with "Remove holiday" and "Cancel"), each starting with `authorize('leave.configure', { kind: 'none' })`. (sync) Give the three pages their tab titles (`generateMetadata` on the two `[id]` pages: `getHoliday` null → "Page not found") and an `error.tsx` each.
- [ ] T055 [US7] Check the story in a browser. Tick quickstart.md section 4: "Priya" lines 13 to 16 (US7-1 to US7-6); "Sara" line 7 (US2-2). Confirm one `activity_log` row each for the add, the edit and the removal, the last with `after` null. Reload the sample data. Fix what fails. Report each line as pass or fail.

**Checkpoint**: All seven stories work.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording, UI and permission reviews, the log check, and the release.

- [X] T056 Add the leave addresses to `scripts/measure.ts` (research.md 12): for each of the six users, `/my-leave`, `/my-leave?year=<next year>` and `/my-leave/apply`; for the users who may open them, `/approvals` and `/leave-settings`; for Priya and Arjun, `/people/<Sara's id>/leave`. Change nothing else in the script. Then run quickstart.md section 5 and report the times. (sync) They are not judged here: SC-011 is judged on the live URL in T064, as 002 did.
- [X] T057 [P] Plain-language pass with the `plain-language` skill on every text in `components/leave/text.ts`. The text must still match `contracts/routes.md`; if a better wording is found, change the contract and the file together and say so in the report. No audience product names or sales terms.
- [X] T058 [P] UI review with the `better-interface` skill on My leave, the apply form, the cancel page, Approvals, the reject page, a person's leave, Leave settings and its six forms: loading, empty and error states; keyboard use and focus order; form errors announced; the live count announced; the year switch and status badges readable without colour; every tab title (FR-059); the nine form-page error screens (proof: a temporary `throw` in one page, then remove it); WCAG 2.2 AA. Fix what it finds, with Astryx components only. (C2) The empty hint in a date field ("mm/dd/yyyy" in a US English browser) is the browser's own and is not a finding: `contracts/routes.md`, "A date". Do not swap the date fields for another kind.
- [x] T059 [Rule] Permission review with the `security-review` skill, on Opus or Fable: every new page and action calls the guard before any data function; each action re-checks with the guard; `user.id` for My leave and apply comes from `requireUser()`; no page or action passes an employee id or request id to a data function; only `lib/auth/guard.ts` imports `lib/data/leave-facts.ts`; (sync) every `generateMetadata` makes the page's own guard calls before it reads a name; a Manager is refused an Exited former report's leave; `listPendingForApprover` filters with `filterDecidable`; no read returns phone, emergency contact or email; no client component imports `lib/data/` or `lib/auth/`; nothing stores a balance or a day count. Fix real problems test-first. Report one line per finding.
- [x] T060 [Rule] (C2) First do catch-up 1 of `delivery/c2-planner.md`, test-first on Opus: in `lib/domain/leave-decisions.test.ts`, change the null-requester cases of `decideApprove` and `decideReject` to expect `formError: 'not_found'` with no `details`, see them fail, then change the shared check in `lib/domain/leave-decisions.ts` (`contracts/changes.md` §1, `decideApprove` step 3). Change nothing else there. Then run the `code-review` skill, then the `simplify` skill, over all code in this feature, on Opus or Fable (never a weaker model than the one that wrote the code). Fix real problems; changes to `[Rule]` code stay test-first. Report one line per finding.
- [x] T061 [Rule] Confirm Principles IV and V hold: `tests/write-coverage.test.ts` and `tests/target-source.test.ts` are green; search `app/` and `lib/` for `.begin(`, `insert into`, `update ` and `delete from` and confirm every hit is in `lib/data/write.ts` or uses the `tx` handle inside a `saveChange` call; confirm every function in `lib/data/leave-changes.ts` and `lib/data/leave-settings-changes.ts` takes the lock 7003 as its first query; (sync) read both files and confirm every `tx` query is awaited before the next one starts: no `Promise.all`, `Promise.allSettled`, `.map(` over queries, or query without `await` on `tx`; run `npm run db:check` (nine tables, no balance column); then do quickstart.md section 4, "The log", and report the counts (SC-008).
- [ ] T061a [Rule] (C3) Catch-up 2 of `delivery/c3-planner.md`, test-first on Opus, before T062: a Manager can't open or act on the request of an Exited former report (`contracts/permissions.md`, "Exited people"; research.md 2). First the tests. In `lib/auth/guard.test.ts` add `describe("leaveRequestTarget (Exited people)")` after "employeeTarget (Exited people)", with the five named tests under "`leaveRequestTarget` (Exited people, amendment C3)" in `contracts/permissions.md`: "returns managerId null for a request of an Exited person who still has a manager"; "returns the manager's id for a request of a person who is %s, as before" (`active`, `onboarding`); "refuses Arjun %s of his Exited former report's request", "allows Arjun %s of the same request while she is Active, so the status decided it" and "allows Priya %s of the Exited person's request (the rule refuses it later, not the guard)" (each for `leave.approve` and `leave.reject`, with the real `can()`). Give the `getLeaveRequestFacts` mock's type an optional `requesterStatus`; change no existing test. Run `npm test`: the first test and the two "refuses Arjun" cases must fail because `managerId` is still Arjun's id; the others pass already and pin what must not change. Put the failing output in the report. Then the code, and only this: in `lib/data/leave-facts.ts` add `e.status as "requesterStatus"` to the one query and `requesterStatus: EmployeeStatus` to the facts type, and update the two comments that say "three facts"; in `leaveRequestTarget` in `lib/auth/guard.ts` add the one line `const managerId = facts.requesterStatus === "exited" ? null : facts.managerId;` with a comment naming the contract, as `employeeTarget` has, and return that `managerId`. The target gains no field. Do not change `can()`, `filterDecidable`, `lib/domain/`, any page, any action or any other test. `npm test`, `npm run lint` and `npm run build` must pass. The browser proof is the (C3) box in quickstart.md section 4, done in T062.
- [ ] T062 Run `npm test`, `npm run lint`, `npm run build`, `npm run db:check` and `npm run test:race`, then every line of quickstart.md section 4 on the local app, as Sara, Arjun and Priya, with the `run` skill. (sync) This is the phase's one browser walkthrough: the lines of T018, T025, T034, T038, T041, T049 and T055 are ticked here, in one sitting (process decision, 002 log 2026-12-04 11:2x; `delivery/batch-plan.md`). Section 5 is T056's. (C3) Needs T061a. The two boxes under "An Exited requester" are ticked here too, last, because Sara can't sign in after them. Reload the sample data at the end. Report each box as pass or fail.
- [ ] T063 (owner) Release: merge `feature/003-leave` into `develop`, cut `release/0.3.0`, merge into `main` so Render deploys it, tag `v0.3.0`, and reload the live sample data if wanted. No migration step is needed at release: the one migration (T002b) is already applied, because there is one database. The agent stops here until the owner says the deploy is done. (sync) The owner handed the release flow to the coordinator (001 log, 04:18), who does this step.
- [ ] T064 After the deploy, do quickstart.md section 6 on the live URL: the version, the full flow as Sara and Arjun (SC-001), the three settings changes as Priya (SC-009), the refusals as Arjun and Sara (SC-010), and `npm run measure -- --url <live URL>` on a warm app at size 500 (SC-011). End with `npm run db:seed`; stop it if it runs longer than 3 minutes. Report each box as pass or fail.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first, then T002a → T002b. Both finish before any later task runs
  `npm run db:seed` or `npm run db:check`. The Foundational tasks can run beside them. T002 runs
  after T014 (it imports the message key type).
- **Foundational (Phase 2)**: needs T001. Blocks every story.
- **US1 (Phase 3)**: needs Foundational, then T002.
- **US2 (Phase 4)**: needs US1 (the My leave page and `lib/data/leave.ts`).
- **US3 (Phase 5)**: needs US2 (`leave-decisions.ts`, `leave-changes.ts` and `loadSnapshot` exist; requests to decide come from apply).
- **US4 (Phase 6)**: needs US2. Needs T031 from US3 for `getRequestSummary`.
- **US5 (Phase 7)**: needs US1 only (T015, T016).
- **US6 (Phase 8)**: needs Foundational and T002. Independent of US2 to US5, except that the browser check uses the cards from US1.
- **US7 (Phase 9)**: needs US6 (the settings page, actions file and rule file exist) and T037 (`confirm-form.tsx`).
- **Polish (Phase 10)**: needs every story.

### Within Each Phase

- Foundational: T003 → T004 → T005 → T006. Beside them: T007 → T008 → T011 → T012; T009 → T010; T013 → T014.
- US1: T015 and T016 in parallel → T017 → T018.
- US2: T019 → T020 → T021 → T022; T023 beside them; then T024 → T025.
- US3: T026 → T027 → T028 → T029 → T030; T031 and T032 beside them; then T033 → T034.
- US4: T035 → T036 → T037 → T038.
- US5: T039 → T040 → T041.
- US6: T042 → T043 → T044 → T045; T046 and T047 beside them; then T048 → T049.
- US7: T050 → T051; T052 and T053 beside them; then T054 → T055.
- Polish: T056, T057 and T058 in parallel → T059 → T060 → T061 → T061a (C3) → T062 → T063 (owner) → T064.

### Browser checks (sync; process decision, 002 log 2026-12-04 11:2x)

The story browser tasks (T018, T025, T034, T038, T041, T049, T055) are not run one by one. They
are ticked in one walkthrough at the end, with T062. Each batch still ends with `npm test`,
`npm run lint` and `npm run build`. A builder parks questions that do not block in the batch
report; the planner answers them once, at the end of the phase. `delivery/batch-plan.md` has the
batches.

### Test-first pairs (the test task, then the code task)

T003 → T004 · T005 → T006 · T007 → T008 · T009 → T010 · T011 → T012 · T013 → T014 ·
T019 → T020 · T021 → T022 · T026 → T027 · T028 → T029 · T035 → T036 · T042 → T043 ·
T044 → T045 · T050 → T051 · T002a → T002b

T002a is the failing database check for the migration in T002b.

T030 is itself a test, for the code T029 wrote.

### `[Rule]` tasks (run on Opus)

T002a, T002b, T003 to T014, T019 to T022, T026 to T030, T035, T036, T042 to T045, T050, T051, T059, T060, T061

Pages and actions (T017, T024, T033, T037, T039, T040, T048, T054) are not `[Rule]`: they change
no rule, no guard code and no write. They only call the guard and one tested function. They are
checked by 001's guard-coverage test (every page and action calls `authorize(`). Their
`generateMetadata` functions call the guard again and change nothing in it, so they stay untagged,
as 002 decided (002 log, M2). They are also checked by
`tests/target-source.test.ts`, the typed-address lines in the browser tasks, and the permission
review (T059).

### Parallel Opportunities

- T002 after T014, beside the guard chain if that is still running.
- In Foundational, three chains at once: permissions and guard (T003 to T006); days and balance
  (T007, T008, T011, T012); overlap (T009, T010) and input (T013, T014).
- After US1: US5 and US6 can run beside US2.
- Component tasks marked [P] (T016, T032, T047, T053) run beside their story's rule tasks.

### Parallel Example: Foundational

```text
Task: T003 [Rule] permissions test rows and types in lib/types.ts, lib/domain/permissions.test.ts
Task: T007 [Rule] failing tests in lib/domain/leave-days.test.ts
Task: T009 [Rule] failing tests in lib/domain/leave-overlap.test.ts
Task: T013 [Rule] failing tests in lib/domain/leave-input.test.ts
```

---

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2.
2. US1: My leave shows real balances.
3. US2 and US3: apply, then approve or reject. This is the "full flow" of PRD §7.

### Then

4. US4 (cancel), US5 (a person's leave), US6 (leave types and days), US7 (holidays).
   The browser checks of all seven stories run once, with T062 (see "Browser checks").
5. Polish, then the owner releases (T063) and the live checks run (T064).

PRD phase 3 is done when T064 passes on the live URL. If time runs short, the phase is not shipped
in part (constitution, Principle IX).

## Requirement Coverage

| Requirement | Tasks | Checked by |
|---|---|---|
| FR-001 Cards | T011, T012, T015, T016, T017, T018 | test + browser |
| FR-002, FR-003 The four numbers; no limit | T011, T012, T015, T018 | test + browser |
| FR-004 Nothing stored | T012, T015, T059, T061 | review + `db:check` |
| FR-005 This year, switch to next | T013, T014, T016, T017, T018 | test + browser |
| FR-006 Request list | T015, T016, T017, T018 | browser |
| FR-007, FR-008 Apply form and fields | T013, T014, T019 to T025 | test + browser |
| FR-009 Count before submitting | T007, T008, T024, T025 | test + browser |
| FR-010, FR-011 Working days, half day | T007, T008 | test |
| FR-012, FR-013 The three refusals and messages | T002, T009, T010, T019, T020, T025 | test + browser |
| FR-014 Same year; this year or next | T013, T014, T025 | test + browser |
| FR-015 Pending at once | T022, T024, T025 | browser |
| FR-016, FR-017 Approvals list | T005, T006, T031, T032, T033, T034 | test + browser |
| FR-018 One click | T032, T033, T034 | browser, timed |
| FR-019 Comment required | T013, T014, T026, T027, T034 | test + browser |
| FR-020 Not your own | T003, T005, T026, T027, T034 | test + browser |
| FR-021 No manager goes to HR | T003, T005, T034 | test + browser |
| FR-022 Balance check with the approval | T026, T027, T028, T029, T030, T049 | test + race test + browser |
| FR-023 Only Pending | T026, T027, T034 | test + browser |
| FR-024 Who, when, comment | T027, T029, T034 | test + browser |
| FR-025 Exited requester | T026, T027, T031, T061a (C3) | test |
| FR-026, FR-027 Cancel rules | T035, T036, T038 | test + browser |
| FR-028 Confirm; own only | T003, T037, T038 | test + browser |
| FR-029 Numbers change at once | T024, T033, T037, T034, T038 | browser |
| FR-030, FR-031 A person's leave; the link | T005, T006, T039, T040, T041 | test + browser |
| FR-032, FR-033 Leave types and their fields | T042 to T049 | test + browser |
| FR-034 Never removed; off hides it | T019, T042, T043, T049 | test + browser |
| FR-035 New type goes last | T042, T043 | test |
| FR-036 Set days for everyone | T042 to T045, T047, T048, T049 | test + browser |
| FR-037 Lowering changes no request | T044, T045, T049 | test + browser |
| FR-038, FR-039 Holidays | T050 to T055 | test + browser |
| FR-040 As data, no release | T049, T055, T064 | browser |
| FR-041 Counts use the current data | T011, T026, T049, T055 | test + browser |
| FR-042 Rule tests first | T007, T009, T011, T013, T019, T026, T035, T042, T050 | test |
| FR-043 Both sides of each boundary | T007, T009, T011, T013, T019, T026, T035 | test |
| FR-044 One check, tied to its target | T003 to T006, T017, T024, T033, T037, T039, T048, T054, T059 | test + review |
| FR-045 Permission table | T003, T004 | test |
| FR-046 Permission, then rules | T020, T027, T036 | test |
| FR-047 Hidden and refused | T017, T024, T033, T040, T018 to T055 browser tasks | browser |
| FR-048 Permission tests | T003, T005 | test |
| FR-049 One log row per change | T021, T028, T035, T044, T050, T061 | test + database |
| FR-050 Change and log together | T022, T029, T036, T045, T051, T061 | test |
| FR-051 None for refused or unchanged | T021, T028, T035, T044, T050, T061 | test + database |
| FR-052 One row for "set days" | T042, T044, T049 | test + database |
| FR-053 No log screen | – (nothing built); T062 | walkthrough |
| FR-054 Server checks input | T013, T014, T042, T043, T050, T051 | test |
| FR-055 Form errors keep input | T024, T032, T047, T053, T058 | browser + review |
| FR-056 Screen states | T017, T024, T033, T037, T039, T048, T054, T058 | browser + review |
| FR-057 Company time zone | T017, T024, T033, T037 (`today` from `todayInZone`) | review |
| FR-058 No salary or ID numbers | T059 | review |
| FR-059 Browser tab titles | T002, T017, T024, T033, T037, T039, T048, T054, T058 | browser + review |
| SC-001 Full flow on live | T064 | browser |
| SC-002 All balances computed | T012, T061 | test + `db:check` |
| SC-003 Approve in under 30 seconds | T034 | browser, timed |
| SC-004 Apply in under 1 minute | T025 | browser, timed |
| SC-005 Rules tested both sides | T007 to T014, T019, T026, T035 | test |
| SC-006 Permission answers tested | T003, T004, T005 | test |
| SC-007 Two approvals at once | T030, T062 | race test |
| SC-008 Log count equals changes | T061 | database |
| SC-009 Settings with no release | T064 | browser |
| SC-010 Refusals by button and address | T025, T034, T041, T049, T064 | browser |
| SC-011 Under 2 seconds at 500 | T056 (addresses), T064 (judged on live) | script |
| SC-012 No crash on refusal | T025, T034, T062 | browser |

Constitution checks with no FR of their own: tests first (the pairs above), one guard (001's
guard-coverage test, T059), the Data API can reach nothing (Principle II; 001 review CR9 and
CR9b; T002a, T002b, `db:check` in T062), no write outside `saveChange` (002's coverage test, T061), plain
language and UI review (T057, T058), and the pre-release reviews (T059, T060).

## Notes

- **Owner step**: T063 (merge, release, deploy). The agent stops and asks.
- **One migration, and it only removes rights** (T002b, `contracts/database.md`). No table,
  column, index or function. No new package, no new variable. If a task seems to need another
  migration, stop and report.
- **After T002b is applied**, `npm run db:seed` and `npm run db:migrate` stop on any branch or
  worktree that lacks the new migration file, until the file is on that branch.
- **One database.** It also serves the live site. Every browser check and `npm run test:race`
  changes what the live site shows until `npm run db:seed` is run again.
- **Phase 1 and 2 code changed by this phase**, and only this: `lib/types.ts` (one action name,
  one field), `lib/domain/permissions.ts` and its test (one rule; `requestId` in test targets),
  `lib/auth/guard.ts` and its test (three functions, and the Exited line in `employeeTarget` and, by C3, in `leaveRequestTarget`), `tests/target-source.test.ts` (two more
  checks), `app/(app)/my-leave/page.tsx`, `app/(app)/approvals/page.tsx` and
  `app/(app)/leave-settings/page.tsx` (the real screens), `app/(app)/people/[id]/page.tsx` (one
  link), `lib/data/employees.ts` and `employeeTarget` (an Exited person has no manager for
  permissions; sync), `scripts/measure.ts` (new addresses), `scripts/db-check.ts` (lockdown lines, T002a),
  `package.json` (one script). 001's two migrations are not edited; one new migration is added.
- **Not built here**: home page content, "who is off this week", the log screen, notifications, a
  team calendar, editing a request, undoing a decision, one person's allocation, a weekend
  setting, removing or reordering leave types. Put ideas in
  `specs/003-leave/delivery/parking-lot.md`.
