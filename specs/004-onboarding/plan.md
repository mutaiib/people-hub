# Implementation Plan: Onboarding and oversight (Phase 4)

**Branch**: `feature/004-onboarding` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/004-onboarding/spec.md`
**Planned on**: Claude Fable 5.2 (`claude-fable-5-2`), as the constitution requires.

## Summary

Phase 4 turns the last three placeholders into working screens. HR and managers see every new
hire's checklist progress. Task owners mark tasks done, and the last task makes the person
Active. Home shows each role its own parts, and a manager approves leave right there. HR reads
and filters the activity log.

The main design choices (details in [research.md](./research.md)):

- Phase 2 already copies the checklist on add. Phase 4 never inserts a task and never reads the
  template.
- One rule from phase 1 gains a case: an HR Admin marks Manager tasks for a new hire with no
  manager. Six permission actions are added, one per new read.
- The guard gains `onboardingTaskTarget(id)`. A grant for one task carries that task, so
  "Mark as done" takes no id.
- Lists are filtered by `can()` itself, as in phase 3, so a list and its buttons can't disagree.
- Progress, overdue, next task, "becomes Active", the week, who is off and the headcount are pure
  functions, tested first.
- Marking a task done runs through phase 2's `saveChange()` under the people lock. The task, the
  status change and one log row are saved together. Inside that transaction each query is
  awaited before the next one starts (see "What phases 1 to 3 already do").
- Home is seven independent parts that reuse phase 3's reads and components. Approving from Home
  calls phase 3's `approveLeave`. The parts that read data live in `app/(app)/_home/`, because
  no file under `components/` may import `lib/data` or `lib/auth`.
- The headcount is ranked bars in one colour with every number as text (`dataviz` skill).
- The log screen reads 50 rows at a time, filters by address, and turns ids into names.
- No table, column, index, migration, database function or new package.

## Technical Context

**Language/Version**: TypeScript 5 in strict mode, on Node.js 22 (unchanged)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Astryx, Tailwind for spacing only,
`postgres` (postgres.js). No new package
**Storage**: Supabase Postgres through `lib/data/` only. No migration in this phase
**Testing**: Vitest (`npm test`) for rules, `can()`, the guard, the change function and the log
wording; `npm run measure` for speed, judged on the live URL; one browser walkthrough per role
([quickstart.md](./quickstart.md))
**Target Platform**: the Render web service from phase 1
**Project Type**: web application: one Next.js app
**Performance Goals**: Home, Onboarding, a checklist and Activity log under 2 seconds with 500
employees (SC-012)
**Constraints**: every read and write passes `can()` through the guard; every write goes through
`saveChange()`; nothing on Home is stored; no secret reaches the browser; nine tables; one
database serves the laptop and the live site
**Scale/Scope**: 1 new address and 4 changed, 2 server actions, 6 new permission actions (24 in
all) and 1 changed rule, 3 new rule files, 1 change function, 0 schema changes, 0 new npm scripts

**Depends on**: `specs/001-foundation`, `specs/002-people` and `specs/003-leave` being built in
full. Phases 1 and 2 and the two 002 hotfixes (B11, B12) are on this branch (develop merged in,
4fc4c3b). Phase 3 is built on `feature/003-leave` and is merged in before phase 4 builds. Phase 4
uses:

- from 001: `authorize`, `requireUser`, `assertGrant` and `getCurrentUser` in `lib/auth/guard.ts`;
  `can()` in `lib/domain/permissions.ts`; `ACTIONS` and `Target` in `lib/types.ts`; the shell;
  `<NoAccess />`; the error screen `app/(app)/error.tsx`; `todayInZone` in `lib/domain/dates.ts`;
  `UUID_PATTERN` in `lib/domain/sign-in.ts`; `SECTIONS`; `scripts/measure.ts`;
  `scripts/db-check.ts`.
- from 002: `saveChange`, `WriteTx` and `WorkResult` in `lib/data/write.ts`; `LogEntry` in
  `lib/domain/change-log.ts`; `isCalendarDate` and `addDays` in `lib/domain/dates.ts`;
  `employeeTarget` and `grantedEmployeeId` in `lib/auth/guard.ts`; the people lock (7002) in
  `lib/data/people-changes.ts`; the profile page and its `buttons` array; `STATUS_LABELS`,
  `ROLE_LABELS`, `COMMON_TEXT`, `peopleCount`, `firstName` and `formatDate` in
  `components/people/text.ts`; `tests/helpers/fake-tx.ts`; `tests/target-source.test.ts` and
  `tests/write-coverage.test.ts`.
- from 003, as built (checked name by name in `delivery/sync-check-planner.md`):
  `leaveRequestTarget(requestId)` and `filterDecidable` in `lib/auth/guard.ts`;
  `approveLeave(grant, now)` in `lib/data/leave-changes.ts`; `getLeaveOverview(grant, year)` and
  `listPendingForApprover(grant)` in `lib/data/leave.ts`; `yearOf` in `lib/domain/leave-days.ts`;
  `<BalanceCards cards>`, `<RequestTable requests caption emptyText showCancel>` and
  `<ApproveButton action fullName>` with the "Reject" link as its child; the `DecisionState` type
  in `app/(app)/approvals/actions.ts`; and in `components/leave/text.ts`: `formatRequestDates`,
  `formatDays`, `waitingCount`, `APPROVALS_TEXT`, `APPROVALS_NOTICES`, `LABELS`,
  `REQUEST_STATUS_LABELS`, `BALANCE_TEXT` and `MY_LEAVE_TEXT`.

Phase 4 tasks start only after 003's tasks T001 to T062 are ticked (T001 checks).

### What phases 1 to 3 already do, and phase 4 must keep

Found by the sync check against the code as built (`delivery/sync-check-planner.md`).

- **A grant is real only if `authorize()` made it.** `assertGrant` looks the grant up in a
  `WeakSet`, so a cast object or a copy is refused, in tests too. A grant, its user and its
  target are frozen. Tests get their grants from `authorize()` (`contracts/changes.md` §2,
  "Grants in tests").
- **`saveChange` checks the grant itself** (002 amendment B4), before it opens the transaction.
  `completeTask` still checks the grant for its own action first.
- **A target holds the ids as stored** (002 amendment B1), not the text that was typed.
  `onboardingTaskTarget()` does the same.
- **An Exited person is no longer anyone's direct report** (002 amendment B3). 003 put this in
  the guard: `employeeTarget()` gives an Exited person `managerId: null`. So a Manager gets no
  `onboarding.view` for an Exited former report (`contracts/permissions.md`, "Exited people").
  (E2) `onboardingTaskTarget()` does the same, as 003's `leaveRequestTarget()` does as built, so
  the former Manager gets no `onboarding.complete_task` either.
- **A change decides on rows read under its lock** (002 amendment B7). `completeTask` reads the
  task, the new hire's status and the other tasks after it takes the people lock.
- **The database client gives up on any query after 10 seconds** (`query_timeout: 10` in
  `lib/data/db.ts`). The page then shows its error screen. A completion that waits more than 10
  seconds for the people lock fails as a whole and saves nothing.
- **The client sends one query at a time on each connection** (`max_pipeline: 1`), and has five
  connections. **The package does not apply this inside a transaction.** So inside `saveChange`'s
  `work`, every query on `tx` is awaited before the next one starts: no `Promise.all`, no array
  of queries, no query left un-awaited. Two queries started together on `tx` can hang on the
  pooler. Reads outside a transaction may start together; the client queues them.
- **No function in `public` can be run by any role but its owner, now or later** (003's
  `function_lockdown` migration; 003 `contracts/database.md`). Phase 4 adds no database
  function, trigger, view or migration, so there is nothing to grant. If a later change wants a
  function, it needs its own contract and its own `db:check` line first.
- **A page that is not a section's main page gets its own `error.tsx`** (002 T068; 003's nine).
  Phase 4 has one such page, `/onboarding/[id]`, and it already has its own text. Phase 4 has no
  form or confirm page.
- **Every page has a browser tab title** (001 `contracts/routes.md`; 002 FR-041; 003 FR-059):
  `contracts/routes.md`, "Browser tab titles"; spec FR-052.
- **The directory is search-first** (002 amendment B12). `/people` with no search lists no
  people: it shows "147 people work here" and each department with its number. The quickstart
  finds a person by searching, and Home's headcount must match those numbers.
- **`tests/no-public-env.test.ts`**: no file under `components/`, server components included,
  and no `"use client"` file imports from `lib/data` or `lib/auth`, not even a type.
- **`tests/guard-coverage.test.ts`**: every `page.tsx` and `actions.ts` calls `authorize(` or
  `requireUser(`; `"use server"` appears only in `app/**/actions.ts`; each section's main page
  keeps its `authorize('section.view', …)` line.
- **`tests/target-source.test.ts`** fails on a listed file that is missing, checks exported
  functions only, and reads every file under `app/` and `lib/` for a hand-made target.
- **Dates are read as text and moments as ISO text.** The driver gives a `date` or `timestamptz`
  column as a `Date` object and a `count(*)` as text (`lib/data/leave.ts`, `lib/data/people.ts`).
- **Lint**: only files under `lib/data/` and `scripts/` may import the database client.
- **One database serves the laptop and the live site.** From the laptop a query takes 240 to
  400 ms, so speed is judged on the live URL (002 amendment B9; 003 SC-011).

No item is marked NEEDS CLARIFICATION. The spec's Clarifications session settled all five
questions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before design | After design | How this plan meets it |
|---|---|---|---|
| I. Spec-Driven Development | Pass | Pass | Spec clarified. PRD IDs OB-1 to OB-3, DA-1 and DA-2 named. Every FR and SC is mapped below. This plan writes no app code |
| II. Server-Enforced Permissions | Pass | Pass | One changed rule and six new actions in the one `can()`. Every page, part and action calls the guard. A grant for one task carries the task. Lists are filtered by `can()` (`contracts/permissions.md`) |
| III. Test-First Business Rules | Pass | Pass | Progress, overdue, next task, onboarding completion, the week, who is off, the headcount and the log filters are pure, with tests written first, both sides of each boundary (`contracts/changes.md` §1) |
| IV. Data Integrity by Design | Pass | Pass | The template is copied once, by 002; phase 4 never copies it (research 6). The last task and the status change run in one transaction under one lock (research 5). Nothing on Home is stored. Dates are calendar dates in the company time zone |
| V. Every Change Is Audited | Pass | Pass | The one new kind of change goes through `saveChange()`, which writes the change and one `activity_log` row together. 002's coverage test stops any write from skipping it. A new test fails if a logged action has no plain name |
| VI. Rules as Data | Pass, with a noted interpretation | Pass, with a noted interpretation | See "Principle VI" below |
| VII. Grounded, Read-Only AI | Pass (not in this phase) | Pass | Nothing here touches the assistant or `policy_documents` |
| VIII. Plain Language, Usable Screens | Pass | Pass | Screen text is fixed in `contracts/routes.md`. Each screen and each part of Home lists loading, empty and error states. The headcount follows the `dataviz` skill. Tasks include a `plain-language` pass and a `better-interface` review |
| IX. Ship Whole Phases | Pass | Pass | This is PRD phase 4, shipped as `release/0.4.0`. It builds no assistant |

**Principle VI: a noted interpretation.** The principle says "HR MUST be able to change leave
types, yearly allocations, holidays, the onboarding template and the leave policy as data. None
of these changes may need new code." This plan reads it as follows, by the owner's decision
(spec Clarifications, Q1, answer A; `delivery/log.md`, 2026-12-04):

- The onboarding template **is stored as data**: 8 rows in `onboarding_tasks` with no employee.
  No task title, owner or due-date offset is written in code. Changing the template needs **no
  code change and no release**.
- Phase 4 builds **no screen** for it. The owner changes the template in the database or in the
  sample data. PRD §4.3 and §5 name no template editor and no permission for one, and Principle
  II says `can()` must match PRD §5 exactly.
- This is recorded as an interpretation, not a breach. If the owner later reads Principle VI as
  "HR needs a screen", that is a PRD change first (a new §5 row), then a spec.

**Technology constraints**: no new table, package or variable. Nine tables. Render deploys `main`.
No schema change, so the code already live keeps working on the shared database (001 log, A5 and
Y1; research 10).

**Result**: all gates pass, before and after design, with the one interpretation above. Five
points are recorded in Complexity Tracking.

## Requirement Map

| Requirement | Covered by |
|---|---|
| FR-001 Show the checklist, never copy it | research 6; data-model ("Never done"); `completeTask` test "no insert" |
| FR-002, FR-003 The checklist page | `getChecklist`; `contracts/routes.md` (The checklist) |
| FR-004 No template screen | nothing built; Constitution Check, Principle VI |
| FR-005 to FR-007 The Onboarding list | `listNewHires`; `filterNewHires`; `contracts/routes.md` (Onboarding) |
| FR-008 %, overdue, next task | `contracts/changes.md` §1 (`onboarding.ts`: `progress`, `isOverdue`) |
| FR-009 Own checklist on Onboarding | `contracts/routes.md` (Onboarding, "My checklist"); research 11 |
| FR-010 Link on the profile | `contracts/routes.md` (Profile); `onboarding.view` |
| FR-011, FR-012 One click; who and when | `completeTaskAction`; `completeTask`; data-model |
| FR-013, FR-014 Only an open task of an Onboarding person; no undo | `decideCompleteTask` steps 1 to 4; no reopen function exists |
| FR-015, FR-016 Last task makes Active, together | research 5; `decideCompleteTask` step 5; `completeTask` |
| FR-017 The message; the menu | `contracts/routes.md` (notices); `revalidatePath`; 001 `section.view` |
| FR-018 Parts of Home by role | `contracts/routes.md` (Home, the parts table); `contracts/permissions.md` |
| FR-019, FR-020 Balances and requests on Home | 003 `getLeaveOverview`; research 7 |
| FR-021 My tasks | `listMyTasks`; `filterCompletable`; `sortOpenTasks` |
| FR-022 to FR-024 Waiting for your approval; approve from Home | 003 `listPendingForApprover`; `approveFromHomeAction`; 003 `approveLeave`; research 7 |
| FR-025 Off this week | `weekOf`, `offThisWeek`; `listOffThisWeek`; `filterOffWeek` |
| FR-026, FR-027 Headcount and how it is shown | `headcount`; `getHeadcount`; research 8; `contracts/routes.md` (part 6) |
| FR-028 Onboarding in progress | `listNewHires`; `contracts/routes.md` (part 7) |
| FR-029 Nothing stored | research 7; no cache; `npm run db:check` |
| FR-030 One server-side check, tied to its target | research 2 and 3; `contracts/permissions.md` |
| FR-031 Permission table | `contracts/permissions.md` |
| FR-032 Hidden and refused | `contracts/permissions.md` (which screen asks); `contracts/routes.md` (Actions) |
| FR-033 Permission, then rules | `contracts/permissions.md`; `decideCompleteTask` |
| FR-034 Permission tests | `contracts/permissions.md` (required tests) |
| FR-035, FR-036 One log row; together | data-model (`activity_log`); `saveChange`; research 5 |
| FR-037 Every change has an entry | 002 `tests/write-coverage.test.ts`; `tests/log-kinds.test.ts`; quickstart 4 (count) |
| FR-038, FR-039 The log list in plain words | `listActivity`; `describeEntry`; `contracts/routes.md` (Activity log) |
| FR-040, FR-041 Filters and paging | `parseLogFilters`; `listActivity`; data-model (Filters) |
| FR-042, FR-043 Read-only; HR only | no write to `activity_log` outside `saveChange`; `activity_log.view` |
| FR-044, FR-045 Rule tests first, both sides | `contracts/changes.md` §1 (required tests) |
| FR-046 No stored-data change | research 10; data-model |
| FR-047 Server checks input | `parseLogFilters`; `onboardingTaskTarget` (UUID check); `decideCompleteTask` |
| FR-048 Screen states | `contracts/routes.md` (state tables; Home parts) |
| FR-049 Company time zone | `todayInZone`; `today`, `now` and `timeZone` passed into every rule |
| FR-050 No salary or ID numbers | data-model (no new column) |
| FR-051 Placeholders gone | the three pages are replaced |
| FR-052 Browser tab titles | `contracts/routes.md` ("Browser tab titles") |
| SC-001 Role walkthroughs on live | quickstart 6 |
| SC-002 Approve from Home in under 30 seconds | one click on Home; quickstart 4 (Arjun) |
| SC-003 One checklist per person, never two | research 6; quickstart 3 (count query) |
| SC-004 Progress on one screen | `contracts/routes.md` (Onboarding); quickstart 4 |
| SC-005 Active exactly when all done | research 5; quickstart 3 (two queries) |
| SC-006 Log count equals changes | change-function tests; 002 write-coverage test; quickstart 4 |
| SC-007 Find a change in under 30 seconds | the three filters; quickstart 4 |
| SC-008 Permission answers tested | `contracts/permissions.md`; 001 completeness test |
| SC-009 Rules tested both sides | `contracts/changes.md` §1 |
| SC-010 Refusals by button and address | quickstart 4 (Sara, Kabir, Arjun) |
| SC-011 Home matches the other screens | the same reads and rules (research 7); quickstart 4 |
| SC-012 Under 2 seconds at 500 | research 12 (`npm run measure`, judged on the live URL) |
| SC-013 No crash on refusal | `contracts/routes.md` (states, Messages); quickstart 4 |

**PRD IDs**:

| PRD ID | What phase 4 does | What is left |
|---|---|---|
| OB-1 | Shows the 8-task checklist that phase 2 made, with owner and due date | – |
| OB-2 | One row per new hire: % complete, overdue tasks, next task, for HR and managers | – |
| OB-3 | A task owner marks a task done; who and when are recorded; all done makes the person Active | – |
| DA-1 | Home by role: balances, requests, tasks; approvals and off this week; headcount and onboarding in progress | – |
| DA-2 | Logs the task change; the log screen with three filters | – |
| §5 "Complete onboarding tasks" | HR and IT tasks / own joiners / own tasks, plus HR for a new hire with no manager | – |
| §5 "View activity log" | HR Admin only | – |

## Project Structure

### Documentation (this feature)

```text
specs/004-onboarding/
├── plan.md              # This file
├── research.md          # Decisions and reasons
├── data-model.md        # How phase 4 reads and writes the tables
├── quickstart.md        # Checks and the walkthrough per role
├── contracts/
│   ├── permissions.md   # The changed rule, the six actions, the task target, the guard additions
│   ├── changes.md       # The pure rules, the change function, the reads, the log wording
│   └── routes.md        # Addresses, guard calls, screen text
├── checklists/requirements.md
├── delivery/            # Reports
└── tasks.md             # Made by /speckit-tasks
```

### Source Code (repository root)

New files are marked `+`. Changed files are marked `~`. Everything else is from phases 1 to 3.

```text
app/(app)/
├── page.tsx                          ~ Home (was the placeholder)
├── actions.ts                        + approveFromHomeAction
├── _home/                            + The parts of Home that read data (never an address)
│   ├── overview.ts                   + loadOverview: one getLeaveOverview per page load
│   ├── approvals-part.tsx            + Waiting for your approval
│   ├── my-tasks-part.tsx             + My tasks
│   ├── balances-part.tsx             + My leave balances
│   ├── requests-part.tsx             + My leave requests
│   ├── off-week-part.tsx             + Off this week
│   ├── headcount-part.tsx            + Headcount by department (bars and numbers)
│   └── onboarding-part.tsx           + Onboarding in progress
├── onboarding/
│   ├── page.tsx                      ~ Onboarding (was the placeholder)
│   ├── loading.tsx                   + Skeleton
│   ├── error.tsx                     + "We can't load onboarding."
│   ├── actions.ts                    + completeTaskAction
│   └── [id]/
│       ├── page.tsx                  + One person's checklist (tab title by generateMetadata)
│       ├── loading.tsx               + Skeleton
│       └── error.tsx                 + "We can't load this checklist."
├── activity-log/
│   ├── page.tsx                      ~ Activity log (was the placeholder)
│   ├── loading.tsx                   + Skeleton
│   └── error.tsx                     + "We can't load the activity log."
└── people/[id]/page.tsx              ~ One new link, "View onboarding checklist"

components/onboarding/
├── text.ts                           + Labels, messages and notices from contracts/routes.md (+ test)
├── progress-meter.tsx                + The thin meter (decoration) beside the progress text
├── new-hires-table.tsx               + The list (with or without the Manager column)
├── checklist.tsx                     + Progress line and task table
└── complete-button.tsx               + "Mark as done" and its refusal message (client component)

components/home/
├── text.ts                           + Headings, lines and empty texts of the seven parts (+ test)
├── part.tsx                          + One part: heading, Suspense, error boundary
└── part-boundary.tsx                 + The error boundary: "Something went wrong", "Try again" (client component)

components/activity/
├── text.ts                           + Kind labels, field labels, value texts, screen text (+ test)
├── describe.ts                       + describeEntry (+ test); its row types come from lib/domain/activity.ts
├── log-filters.tsx                   + The GET form
└── log-table.tsx                     + The table and the paging links

lib/
├── types.ts                          ~ Six action names; taskId on the onboarding_task target
├── domain/
│   ├── permissions.ts                ~ One added case, six rules (+ its test file)
│   ├── onboarding.ts                 + isOverdue, progress, sortOpenTasks, decideCompleteTask (+ test)
│   ├── home.ts                       + weekOf, offThisWeek, headcount (+ test)
│   └── activity.ts                   + LOG_KINDS, parseLogFilters, the LogRow and LogNames types (+ test)
├── auth/
│   └── guard.ts                      ~ onboardingTaskTarget, grantedTaskId, three filters (+ its test file)
└── data/
    ├── employees.ts                  ~ Only its comment: six grant-free reads
    ├── onboarding-facts.ts           + getOnboardingTaskFacts() (grant-free, guard only)
    ├── onboarding.ts                 + listNewHires, getChecklist, listMyTasks
    ├── onboarding-changes.ts         + completeTask (+ test)
    ├── home.ts                       + listOffThisWeek, getHeadcount
    └── activity.ts                   + listActivity, listLogActors

tests/
├── target-source.test.ts             ~ Also: no hand-made onboarding_task target; taskId is an id name; the four new data files
└── log-kinds.test.ts                 + Every logged action is in LOG_KINDS

scripts/
└── measure.ts                        ~ One new address: Kabir's checklist
```

**Structure Decision**: the phase 1 layout, unchanged. New code goes under the three sections in
`app/(app)/`, three component folders, `lib/domain/` and `lib/data/`. One folder is new in kind:
`app/(app)/_home/`. Next.js never serves a folder whose name starts with `_`, so it adds no
address, and 001's guard-coverage test (which reads `page.tsx`, `route.ts` and `actions.ts`
files) is not affected.

## Complexity Tracking

No constitution violation. Five points are recorded so nobody is surprised:

| Point | Why it is needed | Simpler choice turned down |
|---|---|---|
| Principle VI read as "stored as data", with no template screen | The owner's answer to Q1. PRD §4.3 and §5 name no template editor, and `can()` must match §5 | A template screen: a permission with no §5 row, so a PRD change first |
| A sixth grant-free read, `getOnboardingTaskFacts()` | `can()` needs the task's owner, the new hire and their manager before any grant exists. It returns four values, and (E2) the new hire's status as a fifth, and only the guard calls it. Same reason as the fourth and fifth | Passing the owner from the page: the page would be trusted with the facts `can()` depends on |
| Phase 1 code changes: one case added to `onboarding.complete_task`, `taskId` on the target, six action names | Q2 (a new hire with no manager must be able to finish), and a grant must name the one task it was given for (002 research 2a) | A task id argument on `completeTask`: one wrong argument would complete someone else's task |
| Six new actions for one phase | Each read needs a grant for its own action (002 research 1). Each is a row of spec FR-031 | Opening Home's data with the `home` section grant: a section grant would then open leave and onboarding data |
| No real-database race test for the last two tasks | 003 proved the lock pattern on the shared database. A second race test would write to the live site's data again. Unit tests cover the rule and the lock order; quickstart 3 checks the data | A race test: more writes to the one database for a rule with no money attached |

## Open Points for the Owner

1. **003 must be merged first.** Phases 1 and 2 are on this branch (4fc4c3b). 003's code is on
   `feature/003-leave`; its tasks T059 to T062 were still open at the sync check. T001 stops if
   they are not ticked here. Until 003's migration file is on this branch, `npm run db:seed`
   stops with exit code 2 in this folder (003 `contracts/database.md`).
2. **`CLAUDE.md` points at `specs/002-people/plan.md` on this branch** (it came with the merge of
   develop). I may write only under `specs/004-onboarding/`, so the coordinator should change it
   to `specs/004-onboarding/plan.md` when the build starts.
3. **Principle VI.** The interpretation above was decided by the coordinator on the owner's
   behalf and flagged for the owner (`delivery/log.md`). Nothing in the plan depends on a
   template screen.
4. **An HR Admin who is a new hire with no manager can mark their own Manager tasks.** The spec
   gives HR the Manager tasks of anyone with no manager and names no exception. If the owner
   wants "never your own", as for leave, that is a spec change and one more line in the rule.
5. **A new hire who never does their own tasks stays Onboarding.** Only they can mark "New hire"
   tasks (PRD §5). HR's only way out is to exit them. The spec accepts this.
6. **The log with thousands of rows is not measured.** The sample data starts with an empty log.
   The page reads 51 rows through the `created_at` index (research 10 and 12).
7. **Paging is not walked through on the shared database.** It needs more than 50 entries.
   Quickstart 4 says how it is checked instead.
8. **Done: `ApproveButton` from 003 takes its action as a prop** (`action`, `fullName`, and the
   "Reject" link as its child). Home passes its own action. No 003 file changes.
9. **Phase 5 note.** Nothing here touches the assistant. The log will show nothing for assistant
   questions, because the assistant changes no record.
10. **A Manager can't open the checklist of an Exited former report** (sync check). This follows
    003's change to `employeeTarget()`. The spec's edge case "A new hire is exited" now says so.
    If the coordinator would rather a Manager keep that view, it is a change to 003's guard rule,
    not to phase 4.
11. **Browser tab titles have a requirement of their own, FR-052** (sync check), as 002's FR-041
    and 003's FR-059, on the coordinator's ruling in the 002 log (04:29).
12. **Speed is judged on the live URL at size 500** (T045), as for 002 and 003. The local run in
    T037 only reports.
13. **"Off this week" is empty with the sample data loaded today.** No Approved request in the
    seed touches this week. The quickstart has Sara apply for one day in this week and Arjun
    approve it from Home, so the part is checked with a row in it.
