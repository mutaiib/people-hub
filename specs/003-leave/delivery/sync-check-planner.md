# Sync check: 003-leave against 001 and 002 as built

**Who**: planner (Fable) | **When**: 2026-12-04 | **Branch**: `feature/003-leave` at beba481
**Asked by**: coordinator. **Not committed.** Docs only: no app code, test, script or config was
touched. The optional git-commit hooks of `/speckit-analyze` were ignored, as `_common.md` says.

## 1. Result

- Nine files changed under `specs/003-leave/`: `plan.md`, `research.md`, `data-model.md`,
  `quickstart.md`, `tasks.md`, `contracts/changes.md`, `contracts/permissions.md`,
  `contracts/routes.md`, and one line in `spec.md` (FR-059). `contracts/database.md` needed no
  change: its "old names" match `scripts/db-check.ts` word for word.
- Two new files: `delivery/batch-plan.md` and `delivery/parking-lot.md` (two lines).
- Still 66 tasks, same numbers, same `[Rule]` tags (34). No task added. T002 lost its `[P]` and
  now runs after T014. Text added to a task is marked "(sync)".
- `/speckit-analyze` after the edits: 0 critical, 0 high, 2 medium, 6 low (section 6).
- **Three points need the coordinator's eye** (section 4): the Exited change to
  `employeeTarget`, the spec line FR-059, and the speed check moving to the live URL.
- **Three things would have failed in the first rule batch** without this check: cast grants in
  tests (refused since 002 B4), the race test's place (lint refuses it in `tests/`), and
  `text.ts` needing a key type that a later task makes.

## 2. What I compared

003's documents against: `lib/auth/guard.ts` and its test, `lib/auth/grant.type-test.ts`,
`lib/types.ts`, `lib/domain/permissions.ts`, `lib/data/db.ts`, `lib/data/write.ts`,
`lib/data/employees.ts`, `lib/data/people.ts`, `lib/data/people-changes.ts` and its test,
`lib/domain/dates.ts`, `change-log.ts`, `reporting.ts`, `sign-in.ts`, `employee-input.ts`,
`lib/seed/generate.ts`, `lib/config.ts`, `tests/helpers/fake-tx.ts`, the four coverage tests,
`eslint.config.mjs`, `vitest.config.mts`, `package.json`, `scripts/db-check.ts`,
`scripts/measure.ts`, `scripts/seed.ts`, `app/(app)/error.tsx`, the people pages, error files
and `actions.ts`, `components/people/text.ts`; and 002's log, parking lot, amendments B1 to B10,
`contracts/changes.md` §5, `contracts/routes.md`, `plan.md` and `spec.md`.

## 3. What changed, and why

### (a) Grants: `saveChange` and `assertGrant` (B4), frozen target and stored ids (B1)

| As built | What disagreed in 003 | Fix |
|---|---|---|
| `assertGrant` accepts only a grant in the `issuedGrants` `WeakSet`; `saveChange` calls it too (B4) | `contracts/changes.md` §2, T021 and T030 told tests to use **cast** grants. Every change-function test, and the race test, would have thrown | New part "Grants in tests" in `contracts/changes.md` §2: real grants from `authorize()`, with 002's mocks plus `@/lib/data/leave-facts`. T021, T028, T030, T044, T050 and "Rules for every task" follow it |
| `grantedEmployeeId` calls `assertGrant` first | `grantedLeaveRequestId` was specified without that check, so a forged grant with a request target would have handed out an id | `contracts/permissions.md`, research 2, T006: it calls `assertGrant(grant, ...allowedActions)` first. Tests added to the T005 list: a forged grant and a copy get no id |
| `employeeTarget` returns the id as stored (B1) and tests with `UUID_PATTERN` | `leaveRequestTarget` did not say which id it returns or which pattern it uses | `contracts/permissions.md` step 2 and 4, T006; one test (an upper-case id gives the stored id) |
| `saveChange` checks the grant before `begin` | Not said | `contracts/changes.md` top; `plan.md`; required tests: a forged or copied grant throws before any query and `begin` is never called (both change files) |
| `LogEntry` lives in `lib/domain/change-log.ts` (B5); `addDays` throws on bad text (B2, B4); `diffFields` compares plain values (B2) | `contracts/changes.md` named the functions but not where they are or these limits | One sentence each at the top of `contracts/changes.md` |
| The comment in `lib/data/employees.ts` says the grant-free list "stays at four" | 003 adds a fifth in a new file | T006 changes the comment (`contracts/permissions.md`, Rules) |

### (b) The Exited rules (B3, B7)

| As built | What disagreed in 003 | Fix |
|---|---|---|
| B3: an Exited person is no one's direct report (002 `spec.md`, Assumptions). They keep `manager_id` | `can()` says yes to `leave.view` when `target.managerId === user.id`. So a Manager would still see "View leave" on an Exited former report, and the address would open. That is against 003 US5 scenario 2 and the edge case "Their history stays readable by HR" | New section "Exited people" in `contracts/permissions.md`: `getEmployeeFacts` also returns `status`; `employeeTarget()` gives an Exited person `managerId: null`. `can()` does not change. Research 2, `data-model.md`, T005 (tests first), T006, T040, T059, one new quickstart line (Arjun, line 9, at the end so no line number moved), T041. **This changes phase 2 code; see section 4, item 1** |
| B7: every people change decides on the row read under the lock | Should apply and cancel re-read the person's status? | **No change, with the reason written down** (research 2): B7 protects the Exited *record* (002 FR-018). A leave request is not part of it, and an Exited person may hold Pending requests anyway (FR-025). Approve and reject already read the requester's status under the leave lock (`decideApprove` step 3) |
| B7 and B8: after a refused action, a confirm form shows the message only: no button, no second link | 003 said "no button" for the page, but not for the form after the action refuses | `contracts/routes.md` (Confirm cancel, Reject, Confirm remove), research 10, T032, T037 |
| B3, Q2: "today" in quickstart SQL is the company's date | Quickstart "Leave that has started" used `current_date` | `(now() at time zone 'Asia/Kolkata')::date`, with the `COMPANY_TIME_ZONE` note |

Checked and found right: Approvals leaves out Exited requesters; "Set days for everyone" skips
Exited people; an Active requester's manager is never Exited (002's exit rule).

### (c) Error boundaries (T068)

Next.js shows the nearest `error.tsx` above a page. 003 had one per section only, so a failure
on `/my-leave/apply` would have shown "We can't load your leave." 002 found the same and added
T068.

Fix: `contracts/routes.md`, new section "Error screens of the form and confirm pages": nine
small `error.tsx` files that render `app/(app)/error.tsx`, as `app/(app)/people/new/error.tsx`
does. No new text. `plan.md` (file tree), research 10, "Rules for every task", T024, T033, T037,
T048, T054 (each makes the files beside its pages), T058 (proof with a temporary throw), FR-056
row. No new task. Also noted: the error component's props here are `error` and `retry` (T017,
T033, T039).

### (d) `query_timeout: 10`, `max_pipeline: 1`, and one `tx` query at a time

| As built | Fix in 003 |
|---|---|
| `max_pipeline: 1` is **not** applied inside `sql.begin` (002 parking lot, last line). Queries started together on `tx` can hang on the pooler | **The rule is now in the plan where approval runs in one transaction**: `plan.md` (Summary; "What phases 1 and 2 already do, and phase 3 must keep"; Constitution row IV), research 6, `contracts/changes.md` §2 ("One query at a time"), `data-model.md`, "Rules for every task", T022, T029 (named as the approval transaction), T036, T045, T051, and T061 (a reading check for `Promise.all`, `.map(` over queries, or a `tx` query with no `await`) |
| `query_timeout: 10` covers every query, the wait for the leave lock included | Research 6: a change that waits more than 10 seconds for the lock fails as a whole and saves nothing. T001 checks both settings are in `lib/data/db.ts` |
| Reads outside a transaction are queued by the client | `contracts/changes.md` §3 says reads may start together, so nobody slows the pages for no reason |
| The race test starts two approvals with `Promise.all` | Said in research 6 and quickstart 3: these are two transactions on two connections, so the rule is not broken |
| Vitest stops a test after 5 seconds; from the laptop 100 rounds take 10 to 15 minutes | T030 and quickstart 3: the test sets a 30-minute limit. A query time-out means stop and report, never change `db.ts` |

Enforcement is by reading only. A check in `tests/helpers/fake-tx.ts` could do it; it is in
`delivery/parking-lot.md`, not built (it would need its own task).

### (e) Other differences found

| As built | What disagreed | Fix |
|---|---|---|
| Lint: only `lib/data/` and `scripts/` may import the database client | `tests/approval-race.db.test.ts` imports it. `npm run lint` would fail | The file moves to `lib/data/approval-race.db.test.ts` and imports `./db`: `plan.md`, research 6, `contracts/changes.md`, quickstart 3, T030 and its `test:race` script. `write-coverage` and `target-source` skip test files, so both stay green |
| `tests/target-source.test.ts` **fails** when a listed file is missing (B2), checks exported functions only (B8), counts property names (B5) | T005 said to read the two leave files "when they exist" | T005 adds `requestId` to the id names (scanner self-tests first). T022, a `[Rule]` task, adds the two file names once both exist. `loadSnapshot(tx, employeeId)` is allowed because it is not exported |
| One source for message keys: `lib/domain` owns the type, `text.ts` imports it (B2) | T002 (`text.ts`) ran before T014, which makes `LeaveMessageKey`. The builder would have written the key list twice | T002 now needs T014 and uses `Record<LeaveMessageKey, …>`. It lost `[P]`. Order lines updated |
| Every page has a tab title (001 A7; 002 FR-041) | 003 named no titles | `contracts/routes.md`, new section "Browser tab titles": each title is the page's own heading, no new words. Six `[id]` pages use `generateMetadata` with the page's own guard calls. T002, T017, T024, T033, T037, T039, T048, T054, T058, T059. Spec FR-059 (section 4, item 2) |
| `tests/no-public-env.test.ts` reads every file under `components/`, types included | 003 said only "client components" | "Rules for every task", research 10, T031 |
| One database; the seed's 3-minute stop rule; the 30-second page rule (B8) | Quickstart said "dev database" and had neither rule | Quickstart 1, 3, 4 and 6; T025, T034, T049, T064; "Rules for every task" |
| The laptop is 240 to 400 ms from the database; 002 moved its speed verdict to the live URL (B9) | Quickstart 5 and T056 judged SC-011 on the laptop, at size 500 | Quickstart 5 and 6, research 12, `plan.md`, T056, T062, T064 (section 4, item 3) |
| `plan.md` "Depends on" and Open Points 1 and 2 | Said 002's code is not here and `CLAUDE.md` is not repointed | Real paths for everything phase 3 uses; both points marked done; T001 names T066 to T070 and skips 001's owner step T008 |
| The profile page fills a `buttons` array | T040 said "button slot" | T040 says add one entry |
| The owner handed releases to the coordinator | T063 "(owner)" | One sentence added, as 002's T064 has |

Checked and found right, so not changed: 17 actions today, 18 after T003; `leave.list_pending`
fits `can()`'s order of checks; the three section pages keep their `section.view` line and
`metadata` export; `revalidatePath` before `redirect`; camelCase field names; `details` can't
carry two messages' values at once (each refusal stops at the first); lock key 7003 differs from
7002; `leave_types.code` values, days (18, 10, 6, none) and Sara's Pending Annual request in the
seed; six sign-in users; `COMPANY_TIME_ZONE` defaults to `Asia/Kolkata`; the `test:race` command
form; `server-only` is stubbed in Vitest, so the race test can import the guard.

## 4. For the coordinator's eye

1. **A Manager no longer sees the leave of an Exited former report.** This follows 002's B3, but
   it changes built phase 2 code: one column in `getEmployeeFacts` and one line in
   `employeeTarget`, both in `[Rule]` tasks T005 and T006, test first. No phase 2 answer changes
   (`leave.view` is the only rule that reads `managerId` on an employee target). To undo: strike
   "Exited people" in `contracts/permissions.md`, the "(sync) Exited" sentences in T005 and T006,
   quickstart "Arjun" line 9, and `plan.md` Open Points 11. The cost of leaving it: a Manager
   can open the leave history of someone 002 says is no longer their report.
2. **FR-059 (tab titles) is one new spec line.** I applied your 002 ruling (log, 04:29: "tab
   titles kept, plus one spec line") instead of asking again. To undo: strike FR-059 and its two
   table rows; the routes section then traces to 001's rule only.
3. **SC-011 is judged on the live URL** (T064, at size 500), as you ruled for 002 (B9). The
   local run in T056 only reports. That means a size-500 seed of the one database at release
   time, followed by a normal seed.
4. **Process decision (002 log, 11:2x)** is in `tasks.md` ("Browser checks") and
   `delivery/batch-plan.md`: one walkthrough, in the last batch; parked questions answered once.
   The seven story browser tasks keep their numbers and are ticked in that walkthrough.

## 5. Not changed, on purpose

- `checklists/`, `delivery/planning-report.md`, `delivery/clarify-questions.md`, `delivery/log.md`
  (history, or the coordinator's).
- `contracts/database.md`, T002a and T002b: they match the script and the two migrations.
- 001's and 002's documents.
- `can()` rules, lock keys, screen text, message keys, addresses.

## 6. `/speckit-analyze` after the edits

71 requirements (FR-001 to FR-059, SC-001 to SC-012). 66 tasks, 34 `[Rule]`. Coverage 100%: every
FR and SC has a row with tasks in `tasks.md`; FR-059 is new there and in the plan's map.
Constitution: no conflict; all nine principles pass; II, IV and VIII are better served.
`[Rule]` check: every sync change to the guard, `getEmployeeFacts`, a change function or the
target-source test sits in a `[Rule]` task (T005, T006, T021, T022, T028 to T030, T035, T036,
T044, T045, T050, T051, T061). Tab titles and `error.tsx` files sit in page tasks, untagged, as
002 decided for its own (002 log, M2). No unresolved placeholder, no duplication.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| M1 | Underspecification | MEDIUM | `contracts/permissions.md` "Exited people"; T005, T006 | The Exited change traces to 002's Assumptions and 003 US5-2, not to a 003 line that says it in words, and it edits phase 2 code | Coordinator decides (section 4, item 1). If kept, one line under 003's edge case "Requester has exited" would say it: "A Manager no longer sees an Exited former report's leave" |
| M2 | Coverage | MEDIUM | `spec.md` FR-059 | A requirement added by the planner on a ruling made for 002 | Coordinator confirms or strikes (section 4, item 2) |
| L1 | Hardening | LOW | research 6; T061 | "One `tx` query at a time" is checked by reading only | Parking lot line; a `fake-tx` check if a hang is ever seen in a leave change |
| L2 | Performance | LOW | six `[id]` pages | `generateMetadata` repeats the page's guard calls and one read | Same as 002 L1. Judged with SC-011 on live |
| L3 | Process | LOW | T030, T062 | The race test takes 10 to 15 minutes from the laptop and runs twice | Keep 100 rounds (SC-007 says 100 of 100). T062's run could be dropped only by a task change |
| L4 | Ambiguity | LOW | quickstart "Arjun" line 9 | The sample data may hold no Exited person whose manager was Arjun | The line gives the other way: Priya exits one of his reports, then a reload |
| L5 | Inconsistency | LOW | T018, T025, T034, T038, T041, T049, T055 | Their text still reads as one check per story; the "Browser checks" note and the batch plan say one sitting | Left as is, so line references stay. The note binds |
| L6 | Process | LOW | `plan.md` Open Points 9 | After T002b, `db:seed` stops on worktrees without the migration file | Coordinator gets the file onto `develop` soon after batch 01 |

**Next step**: nothing blocks `/speckit-implement`. Batch 01 (`delivery/batch-plan.md`) can start
once the coordinator has read section 4, items 1 and 2.

## 7. Coordinator rulings and the second `/speckit-analyze` (2026-12-04)

**Rulings on section 4**: (1) the Exited change is kept; (2) FR-059 is kept; (3) SC-011 is
judged on the live URL. The batch plan is accepted as written.

**Edit made**: `spec.md`, Edge Cases, "Requester has exited", one sentence added: "A Manager no
longer sees an Exited former report's leave." Nothing else changed.

**Second run, after that edit**: 71 requirements (FR-001 to FR-059, SC-001 to SC-012). 66 tasks,
34 `[Rule]`. Coverage 100%: every FR and SC has a row in the plan's requirement map and in the
coverage table of `tasks.md` (checked by script, ranges expanded). Every task number named in
`tasks.md` exists (T066 and T070 in T001 are 002's). Constitution: no conflict; all nine
principles pass. `[Rule]` check: no task holds rule work without its tag. No placeholder, no
duplication. **0 critical, 0 high, 0 medium, 6 low.**

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| M1 | Underspecification | CLOSED | `spec.md` Edge Cases; `contracts/permissions.md` "Exited people" | The spec now says it in words | – |
| M2 | Coverage | CLOSED | `spec.md` FR-059 | Kept by the coordinator | – |
| L1 | Hardening | LOW | research 6; T061 | "One `tx` query at a time" is checked by reading only | Parking lot |
| L2 | Performance | LOW | six `[id]` pages | `generateMetadata` repeats the page's guard calls and one read | Judged with SC-011 on live |
| L3 | Process | LOW | T030, T062 | The race test takes 10 to 15 minutes from the laptop and runs twice | Keep |
| L4 | Ambiguity | LOW | quickstart "Arjun" line 9 | The sample data may hold no Exited former report of Arjun | The line gives the other way |
| L5 | Inconsistency | LOW | the seven story browser tasks | Their text reads as one check per story; "Browser checks" says one sitting | The note binds |
| L7 | Inconsistency | LOW | `plan.md` Open Points 11 and 12 | Both still say "if the coordinator would rather…", and both are now decided | Wording only; I can mark them decided in the planner's round at the phase end |

L6 (the migration file reaching `develop` after T002b) stays a coordinator step, not a finding.

**Next step**: nothing blocks `/speckit-implement`. Batch 01 can start.
