# Sync check: 004-onboarding against 001, 002 and 003 as built

**Who**: planner (Fable) | **When**: 2026-12-04 | **Branch**: `feature/004-onboarding` at 4fc4c3b
**Asked by**: coordinator. **Not committed.** Docs only: no app code, test, script or config was
touched. The optional git-commit hooks of `/speckit-analyze` were ignored. I ran no test, build
or database command. I ran the seed generator once in memory (no database) to read the sample
company.

## 1. Result

- Nine files changed under `specs/004-onboarding/`: `plan.md`, `research.md`, `data-model.md`,
  `quickstart.md`, `tasks.md`, `contracts/changes.md`, `contracts/permissions.md`,
  `contracts/routes.md`, and two places in `spec.md` (new FR-052; one sentence in an edge case).
- Three new files: `delivery/batch-plan.md`, `delivery/parking-lot.md` (four lines) and this one.
- Still 45 tasks, same numbers, same `[Rule]` tags (17). No task added. T002 lost its `[P]` and
  now runs after T008. Text added to a task is marked "(sync)".
- `/speckit-analyze` after the edits: 0 critical, 0 high, 3 medium, 7 low (section 6).
- **Four points need the coordinator's eye** (section 4): a Manager and an Exited former
  report's checklist, the spec line FR-052, where Home's parts live, and the speed check on the
  live URL.
- **Five things would have failed in the build** without this check:
  1. cast grants in the change-function tests (refused since 002 B4);
  2. the seven Home parts under `components/home/` importing `lib/data` and `lib/auth`
     (`tests/no-public-env.test.ts` fails);
  3. four files listed in the target-source test "when they exist" (the test fails on a missing
     file since 002 B2);
  4. `text.ts` needing a key type that a later task makes;
  5. the log wording losing the "Before" line of "Set days for everyone", because that row keeps
     `previous` in `before` only.

## 2. What I compared

004's documents against the code in two folders.

- **This folder** (phases 1 and 2 and hotfixes B11 and B12): `app/(app)/people/page.tsx`,
  `lib/data/people.ts`, `components/people/department-list.tsx`, `components/people/text.ts`,
  `scripts/measure.ts`, `lib/seed/generate.ts`, `supabase/migrations/`, and 002's `b11-planner.md`,
  `b12-planner.md` and log.
- **`../people-hub`, read-only** (phase 3 on `feature/003-leave` at 5deca79): `lib/auth/guard.ts`,
  `lib/types.ts`, `lib/domain/permissions.ts`, `lib/data/db.ts`, `write.ts`, `employees.ts`,
  `leave-facts.ts`, `leave.ts`, `leave-changes.ts`, `people-changes.ts`, the three decision files
  and `change-log.ts`, `lib/domain/dates.ts`, `sign-in.ts`, `sections.ts`,
  `tests/helpers/fake-tx.ts`, the four coverage tests, `lib/data/leave-changes.test.ts`,
  `eslint.config.mjs`, `package.json`, `scripts/measure.ts`, the leave components and
  `components/leave/text.ts`, the Approvals page and actions, the profile and leave pages and
  their error files; and 003's contracts, `tasks.md`, log, parking lot, sync check, C1 and C2.

003's tasks T059 to T062 were still open when I read it.

## 3. What changed, and why

### (a) Grants: real grants in tests (B4), ids from the grant and as stored (B1)

| As built | What disagreed in 004 | Fix |
|---|---|---|
| `assertGrant` accepts only a grant in the `issuedGrants` `WeakSet`; `saveChange` calls it too (B4) | `contracts/changes.md` §2 and T016 told tests to use **cast** grants. Every `completeTask` test would have thrown | New part "Grants in tests" in `contracts/changes.md` §2: real grants from `authorize()`, with the mocks of `lib/data/leave-changes.test.ts` plus `@/lib/data/onboarding-facts`. T016, "Rules for every task", `contracts/permissions.md` (guard tests) |
| `grantedEmployeeId` and `grantedLeaveRequestId` call `assertGrant` first | `grantedTaskId` was specified without that check, so a forged grant with a task target would have handed out an id | `contracts/permissions.md`, research 2, T005 (two new tests: a forged grant, a copy), T006 |
| Targets hold the ids as stored (B1); the check is `UUID_PATTERN` in `lib/domain/sign-in.ts` | `onboardingTaskTarget` did not say which id it returns. `parseLogFilters` was to have "its own UUID pattern" | `contracts/permissions.md` steps 2 and 4; one new test (an upper-case id); `contracts/changes.md` §1; T006, T030 |
| `saveChange` checks the grant before `begin` | Not said | `contracts/changes.md` top and §2 step 1; required tests: a forged or copied grant throws before any query and `begin` is never called |
| The comment in `lib/data/employees.ts` says "the list stays at five" | 004 adds a sixth | T006 changes the comment; `contracts/permissions.md` (Rules); research 2; `plan.md` file tree |
| The target-source test reads file text for `kind: "employee"` and the like | A type written with those words outside the guard would fail it | "Rules for every task"; `contracts/permissions.md` (Rules) |

### (b) The Exited rules (B3, B7, and 003's change to `employeeTarget`)

| As built | What disagreed in 004 | Fix |
|---|---|---|
| 003: `employeeTarget()` gives an Exited person `managerId: null` | `contracts/permissions.md` said `onboarding.view` "answers yes whatever the target's status". For a Manager and an Exited former report it now answers no | New section "Exited people" in `contracts/permissions.md`; research 2; `contracts/routes.md` (Addresses); T011, T040; one guard test; quickstart, new part "Arjun again"; `plan.md` Open Points 10; one sentence in the spec's edge case "A new hire is exited" (**section 4, item 1**) |
| 003: `leaveRequestTarget()` keeps the manager as stored, whatever the requester's status | `onboardingTaskTarget` did not say | It does the same. A click on an Exited new hire's task is refused by the rule, with "<first name> has left the company…", not by the guard. `contracts/permissions.md`, T006 |
| B7: a change decides on rows read under its lock | Should the manager be read again under the lock? | **No change, with the reason written down** (`contracts/permissions.md`, research 5): the task, the status and the other tasks are read under lock 7002. The manager is read by the guard at the click, as the spec's "Manager changed during onboarding" asks, and as 003's approve does |
| B7, B8: after a refused action a confirm form shows the message only | – | Nothing to apply: phase 4 has no confirm form. Written in research 11 and `contracts/routes.md`: the button stays in the row until reload, as 003's "Approve" does |
| 003 C1, Q10: no row-count check after an update made under the lock | Not said | `contracts/changes.md` §2, "An update that changes no row" |

Checked and found right: the three lists never hold an Exited person; a null task or new hire
gives `task_not_found` (003's C2 lesson is already met); `listPendingForApprover` leaves out
Exited requesters.

### (c) Error screens and tab titles

- **`error.tsx`**: phase 4 has no form or confirm page, so it needs no file like
  `app/(app)/people/new/error.tsx`. Its one page below a section, `/onboarding/[id]`, already has
  its own text. New section "Error screens" in `contracts/routes.md` says which file each address
  uses, that the props are `error` and `retry`, and that an action that throws shows the error
  screen of the page the button is on (the old line said "the phase 1 screen" for all).
  "Rules for every task", T011, T027, T035, T039 (proof with a temporary throw), research 11.
- **Tab titles**: 004 named none. New section "Browser tab titles" in `contracts/routes.md`: the
  three section pages keep their `metadata` export; `/onboarding/[id]` uses `generateMetadata`
  with the page's own guard calls. No new words. T002 (`TAB_TITLES`), T011, T027, T035, T039,
  T040, quickstart (new part), spec FR-052 (**section 4, item 2**), plan map, coverage row.

### (d) One `tx` query at a time, `query_timeout: 10`, `max_pipeline: 1`

| As built | Fix in 004 |
|---|---|
| `max_pipeline: 1` is not applied inside `sql.begin` | The rule is now where the one transaction is: `plan.md` (Summary; "What phases 1 to 3 already do"), research 5, `contracts/changes.md` §2 ("One query at a time", six queries named in order), `data-model.md`, "Rules for every task", T016 (a test, as `leave-changes.test.ts` has), T017, T042 (a reading check) |
| `query_timeout: 10` covers every query, the wait for the lock included | Research 5 and `contracts/changes.md` §2: a completion that waits more than 10 seconds fails whole. T001 checks both settings are in `lib/data/db.ts`. "Never change `lib/data/db.ts`" |
| Reads outside a transaction are queued by the client; it has five connections | `contracts/changes.md` §3 says reads may start together |
| `getLeaveOverview` runs four queries, and Home called it from two parts | Both parts call one loader wrapped in React's `cache`, shared inside one page load only: T024, `contracts/changes.md` §3, research 7, `plan.md` file tree (`app/(app)/_home/overview.ts`) |

### (e) The search-first directory (B12)

| As built | What disagreed | Fix |
|---|---|---|
| `/people` with no search lists no people | Three quickstart lines said "Open People: Kabir's status is…" or "Open Kabir's profile in People" | Quickstart section 1 (line 6) and the three lines: search for the name |
| The opening view shows "147 people work here" and six department numbers (`listDepartmentCounts`) | Home's headcount shows the same facts from its own read, and nothing tied the two | `contracts/changes.md` §3 and T022 give the numbers (39, 33, 29, 21, 19, 6); the quickstart compares the two screens (SC-011); parking lot line for one shared helper |
| 002's `components/people/text.ts` has `peopleCount` | T023 wrote it again in `components/home/text.ts` | T023, T026: import it |
| `scripts/measure.ts` loads every menu address for all six users | T037 and research 12 added `/`, `/onboarding` and `/activity-log` again | One new address only, Kabir's checklist, on one row like Sara's leave |

### (f) 003's function lockdown

004 adds no migration and no database function, so nothing in 003's `contracts/database.md`
needs a new line. Written down so it stays so: "Rules for every task" (no function, trigger or
view; stop and report), `plan.md` (Summary and "already do"), research 10, `data-model.md`,
quickstart 2 (`db:check`: every line PASS, the three "made later" lines included), T001, T042.
T001 also checks that 003's migration file is on the branch: without it `npm run db:seed` stops
with exit code 2.

### (g) Every 003 function 004 reuses

| Name | As built | Fix in 004 |
|---|---|---|
| `leaveRequestTarget(requestId)` | In `lib/auth/guard.ts`; null for a bad or unknown id | None. T025 passes the posted value on only if it is text, as 003's action does |
| `approveLeave(grant, now)` | Returns `{ ok: true, requestId }` or a `LeaveRefusal` | T025 and `contracts/routes.md`: the Home action returns 003's `DecisionState` |
| `getLeaveOverview(grant, year)` | `year` is a number; four queries | T024: `yearOf(today)`; the shared loader |
| `listPendingForApprover(grant)` | Rows with `requestId`, `employeeId`, `fullName`, `typeName`, dates, `workingDays`, `available` | Field names written into `contracts/changes.md` §3 |
| `<ApproveButton>` | Props `action`, `fullName`, `children` | It already takes the action as a prop. `plan.md` Open Points 8 marked done; the "if needed" branch is gone from T001, T025 and the notes. **No 003 file changes** |
| `<RequestTable>` | Always shows "Reason"; props `requests`, `caption`, `emptyText`, `showCancel` | `contracts/routes.md` part 4 lists "Reason"; T024 no longer says "if" |
| `<BalanceCards cards>` | As expected | None |
| `components/leave/text.ts` | Holds `formatRequestDates`, `formatDays`, `waitingCount`, `APPROVALS_TEXT`, `APPROVALS_NOTICES`, `LABELS`, `REQUEST_STATUS_LABELS`, `BALANCE_TEXT`, `MY_LEAVE_TEXT`; re-exports `formatDate` and `firstName` | New section "Text that phases 2 and 3 already hold" in `contracts/routes.md`; "Rules for every task"; T002, T023, T031 |
| The log rows 002 and 003 write | Every key has a label in 004's table. `leave_allocation.set` keeps `previous` in `before` only, and the leave type and year on both sides | `contracts/changes.md` §4: read the keys of both sides; an equal value shows once. `contracts/routes.md`, `data-model.md`, research 9, T032 and its test line |

### (h) Other differences found

| As built | What disagreed | Fix |
|---|---|---|
| `tests/no-public-env.test.ts`: no file under `components/` imports `lib/data` or `lib/auth`, not even a type | The seven Home parts were async files in `components/home/` that take a grant and call a read | They move to `app/(app)/_home/` (**section 4, item 3**): `plan.md`, research 7, T024 to T027, "Rules for every task" |
| The same test; one source for a type (B2) | `lib/data/activity.ts` was to re-export `LogRow` and `LogNames` from `components/` | Both types live in `lib/domain/activity.ts`: T030, T032, T033, `contracts/changes.md` |
| One source for message keys: `lib/domain` owns the type (B2) | T002 (`text.ts`) ran before T015, which made `OnboardingMessageKey` | T008 exports the type; T002 runs after T008 and lost `[P]`. Order lines updated |
| `tests/target-source.test.ts` fails on a listed file that is missing (B2) | T005 listed four files "when they exist" | T005 adds the kind check and `taskId` (scanner self-tests first). T017 adds two file names, T040 the other two; all three are `[Rule]` |
| A `[Rule]` batch must end on a green `npm test` | `tests/log-kinds.test.ts` (T029) stayed red until the text task T031 | The label half of that test is T031's own test already; it is taken out of T029's file. `contracts/changes.md` §1, T029, T030, T031 |
| The driver gives a `date` or `timestamptz` as a `Date` and a count as text; 002 and 003 read dates as `::text` | 004's types say text, and no doc said how | "How values are read" in `contracts/changes.md` §3; `data-model.md`; "Rules for every task"; T009, T022, T033 |
| `todayInZone(zone, date)` exists | "Done by … on <date in the company time zone>" had no way to get the zone into `<Checklist>` | T010: a `timeZone` prop |
| The profile page fills a `buttons` array | T012 said "button slot" | T012: one more entry, after "View leave" |
| The sample company loaded on 4 December 2026 | "Off this week" is empty: no Approved request touches this week. Sara already has a Pending request, so Arjun's list holds three | Quickstart: Sara applies for a day in **this** week, Arjun approves it from Home, and both "Off this week" lines then show her. `data-model.md` (Sample data), `plan.md` Open Points 13 |
| One database; the seed's 3-minute rule; the 30-second page rule | Quickstart said "dev database" and had neither rule | Quickstart 1, 3 and 6; T001, T019, T045; "Rules for every task" |
| Speed is judged on the live URL (002 B9, 003 SC-011) | Quickstart 5 and T037 judged SC-012 on the laptop | Quickstart 5 and 6, research 12, `plan.md`, T037, T045 (**section 4, item 4**) |
| `plan.md` "Depends on" and Open Points 1 and 2 | Said 002's code is not here and `CLAUDE.md` points at 001 | Real names for everything phase 4 uses; `CLAUDE.md` points at 002's plan on this branch |
| The owner handed releases to the coordinator | T044 "(owner)" | One sentence added, as 003's T063 has |
| Process decision (002 log, 11:2x) | Four browser checks, one per story | "Browser checks" in `tasks.md`; T043 is the one walkthrough |

Checked and found right, so not changed: 18 actions today, 24 after T003; the six new rules fit
`can()`'s order of checks; `canCompleteTask` has the three cases the contract calls 001's; the
people lock is 7002 and the leave lock 7003; `saveChange` writes one log row per call; all 14
logged actions of phases 2 and 3 are in `LOG_KINDS` and written as `action: "<a>.<b>"`; the
three section pages keep their `section.view` line; `"use server"` only in `actions.ts` files,
and `app/(app)/actions.ts` is one; `revalidatePath` before `redirect`; Kabir's checklist (5 of 8
done, 1 overdue, the three open tasks named in the quickstart); 147 people; Meera has no new
hire; past dates in this year are allowed by the leave rules.

## 4. For the coordinator's eye

1. **A Manager can't open the checklist of an Exited former report.** This is not a 004 choice:
   003 put it in `employeeTarget()`. I wrote it into the spec's edge case (one sentence), the
   contracts and the quickstart. To undo the wording: strike that sentence, "Exited people" in
   `contracts/permissions.md`, the quickstart part "Arjun again" and Open Points 10. The
   behaviour would stay unless 003's guard rule changes.
2. **FR-052 (tab titles) is one new spec line.** I applied your ruling for 002 and 003 instead of
   asking again. To undo: strike FR-052 and its two table rows.
3. **Home's seven data parts live in `app/(app)/_home/`.** A new kind of folder for this repo.
   The other way that passes the test is seven loader functions inside `app/(app)/page.tsx` and
   seven display files in `components/home/`: more files, same result.
4. **SC-012 is judged on the live URL** (T045, at size 500), as for 002 and 003. That means a
   size-500 seed of the one database at release time, then a normal seed.
5. **Before batch 01**: merge 003 (T001 stops otherwise, and `db:seed` exits with code 2 here
   until 003's migration file arrives), and point `CLAUDE.md` at `specs/004-onboarding/plan.md`.
6. **The batch plan** is in `delivery/batch-plan.md`: 8 batches and the release; the 17 `[Rule]`
   tasks in 4 batches of 5, 8, 2 and 3; two screen batches of 6 and 11; one walkthrough; one
   planner round after batch 05.

## 5. Not changed, on purpose

- `checklists/`, `delivery/planning-report.md`, `delivery/clarify-questions.md`,
  `delivery/log.md` (history, or the coordinator's).
- 001's, 002's and 003's documents and all code.
- `can()` rules, the six actions, lock keys, message keys, addresses and screen text. One text
  rule gained a case: a log value that is the same before and after shows once.
- The text of the four story browser tasks (T013, T019, T028, T036). The "Browser checks" note
  binds.

## 6. `/speckit-analyze` after the edits

65 requirements (FR-001 to FR-052, SC-001 to SC-013). 45 tasks, 17 `[Rule]`. Coverage 100%:
every FR and SC has a row in the plan's requirement map and in the coverage table of `tasks.md`,
and every task is named in a coverage row (checked by script, ranges expanded). Every task
number named in `tasks.md` exists; the others are 001's, 002's and 003's, in T001. Constitution:
no conflict; Principle VI keeps its noted interpretation from planning; II, IV and VIII are
better served. `[Rule]` check: every sync change to the guard, the target-source test or the
change function sits in a `[Rule]` task (T005, T006, T016, T017, T040, T042); tab titles and
`error.tsx` files sit in page tasks, untagged, as 002 and 003 decided. No unresolved
placeholder, no duplication. **0 critical, 0 high, 3 medium, 7 low.**

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| M1 | Underspecification | MEDIUM | `spec.md` Edge Cases; `contracts/permissions.md` "Exited people" | The Exited sentence was added by the planner, and it describes a rule that lives in 003's code | Coordinator confirms or strikes (section 4, item 1) |
| M2 | Coverage | MEDIUM | `spec.md` FR-052 | A requirement added by the planner on a ruling made for 002 and 003 | Coordinator confirms or strikes (section 4, item 2) |
| M3 | Constitution | MEDIUM (carried) | `plan.md`, "Principle VI" | No template screen; "as data" read as "stored as data". Decided under delegation and flagged for the owner at planning | Nothing new. Stays flagged for the phase summary |
| L1 | Hardening | LOW | research 5; T016, T042 | "One `tx` query at a time" rests on one unit test and reading | Parking lot line |
| L2 | Performance | LOW | `/onboarding/[id]` | `generateMetadata` repeats the page's guard calls and `getChecklist` | Same as 002 and 003. Judged with SC-012 on live |
| L3 | Performance | LOW | Home as an HR Admin | Seven parts start about 17 queries on five connections | Judged on live. The shared leave loader already saves four |
| L4 | Inconsistency | LOW | T013, T019, T028, T036 | Their text reads as one check per story and does not name the two new quickstart parts | Left as is, so line references stay. T043 runs every line |
| L5 | Inconsistency | LOW | `spec.md` Edge Cases and FR-025; `contracts/routes.md` part 5 | The spec says a half day shows as "Half day"; the contract uses 003's form "(half day)" | The contract binds: it is 003's formatter. A spec wording fix at the phase end |
| L6 | Ambiguity | LOW | quickstart, Sara's line | "A working day of this week" needs a little care on a weekend or holiday | The line says what to pick |
| L7 | Duplication | LOW | T022 and 002's `listDepartmentCounts` | Two queries count the same people | Parking lot line; the walkthrough compares the screens |

**Next step**: nothing blocks `/speckit-implement` once 003 is merged. Batch 01 can start after
the coordinator has read section 4, items 1 to 3.
