---

description: "Task list for People (Phase 2)"
---

# Tasks: People (Phase 2)

**Input**: Design documents from `specs/002-people/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Written on**: Claude Fable 5.2, as the constitution requires.

**Tests**: Tests for `can()`, the guard, the pure rules and the one-transaction writes are
MANDATORY and come first: write them, run them, see them fail, then write the code (constitution,
Principles II, III and V). Other tests are included only where the plan asks for them.

**Organization**: Tasks are grouped by user story. Paths are from the repository root. "001" means
`specs/001-foundation`.

## Format: `[ID] [P?] [Rule?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Rule]**: Touches `can()`, the guard, the domain rules, or a write that must happen in one
  transaction with its activity log row. Runs on Opus; other tasks run on Sonnet (see `AGENTS.md`
  → Models)
- **[Story]**: The user story the task belongs to (US1 to US6)
- **(owner)**: A step only the owner can do. Stop and ask; do not guess or skip it

## Rules for every task

- Read the named contract or section before writing code. Do not invent behaviour.
- Screen text comes from `contracts/routes.md`, word for word, through `components/people/text.ts`.
- Before using an Astryx component, look it up: `npx astryx component <Name>`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- Every page and action calls the guard first. Every data function takes a grant first and checks
  it with `assertGrant`. Every `insert` or `update` goes through `saveChange` and its `tx` handle.
- Never add a `NEXT_PUBLIC_*` variable, a package, a table, a column, a migration or a database
  function. If a task seems to need one, stop and report (plan.md, Open Points 8).
- No file under `components/`, and no `"use client"` file, imports from `lib/data/` or `lib/auth/`,
  not even a type: 001's `tests/no-public-env.test.ts` fails if one does. A component declares the
  shape of its own props.
- Only files in `lib/data/` import `lib/data/db.ts`, and no file but `lib/data/db.ts` imports
  `postgres`, not even a type (lint rule `peoplehub/database-boundary`).
- `"use server"` appears only in `app/(app)/people/actions.ts` (001's guard-coverage test).
- A grant comes only from `authorize()`, in tests too. `assertGrant` refuses a cast or copied
  grant. Tests get a real grant the way `contracts/changes.md` §5 ("Grants in tests") says.
- There is one database, used by the laptop and the live site. A browser check that changes data,
  and every `npm run db:seed`, changes what the live site shows. End each such check with
  `npm run db:seed`.
- A test task is done only when `npm test` has been run and the new tests fail for the right
  reason. Put the failing output in the report.
- Do not commit. The coordinator commits.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm phase 1 is in place, and put the screen text in one file.

- [X] T001 Confirm 001 is built: tasks T001 to T053 in `specs/001-foundation/tasks.md` are ticked, and `npm test`, `npm run lint`, `npm run build` and `npm run db:check` all pass on this branch. Run `npm run db:seed`. If anything is missing or red, stop and report; do not fix phase 1 code here.
- [X] T002 [P] Create `components/people/text.ts` (no `"use client"`, no imports from `lib/data` or `lib/auth`). Export, word for word from `contracts/routes.md`: the role and status labels; `formatDate(isoDate)` giving "3 December 2026" (use `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })` on the date parsed as UTC); `firstName(fullName)`; `peopleCount(n)` ("1 person" or "<n> people"); every page title, label, option, help text, button and state text for the six screens; the four notices; and `messageText(key, names?)` covering every key in the "Messages" table, with the singular and plural forms of `role_has_reports` and `exit_has_reports` and both names in `manager_loop`. Add `components/people/text.test.ts`: every `MessageKey` returns non-empty text; 1 gives "1 person reports to", 12 gives "12 people report to"; `formatDate('2026-12-03')` gives "3 December 2026". Amendment B6: `messageText(key, names?)` takes the `names` entry for that one key, in which every name is a full name; it applies `firstName()` itself for `role_has_reports`, `exit_has_reports` and `already_exited` (`contracts/changes.md` §3). Add to `text.test.ts`: `messageText('role_has_reports', { first: 'Vikram Rao', count: 7 })` gives "7 people report to Vikram. Give them a new manager first."; `messageText('already_exited', { first: 'Aditi Reddy' })` gives "Aditi has already exited."

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The new permission answers, the guard helper, the one way to save, and the pure
rules. Every story needs them.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Permissions and guard

- [X] T003 [Rule] Add the five new action names to `ACTIONS` in `lib/types.ts`, in this order after `employee.exit`: `employee.list`, `employee.view`, `employee.view_contact`, `employee.view_team_today`, `employee.edit_own_contact`. Change nothing else there. Then extend the data table in `lib/domain/permissions.test.ts` with failing rows for every new action, role and relation (self, direct report, indirect report, someone else, or none), exactly as the "New actions" table in `contracts/permissions.md` says, plus every named case under "Required tests" there. Run `npm test` and confirm the new rows fail and 001's rows still pass.
- [X] T004 [Rule] Add the five rules to `can()` in `lib/domain/permissions.ts` to make T003 pass, exactly as `contracts/permissions.md` says. Keep the order of checks (Exited → no; unknown action → no; then the rule). "Self" is `target.employeeId === user.id`; "direct report" is `target.managerId === user.id`; look nothing up. Do not change any existing rule. Done when `npm test` is green.
- [X] T005 [Rule] Extend `lib/auth/guard.test.ts` with failing tests for `employeeTarget(employeeId)`, as `contracts/changes.md` §5 lists: not signed in → `redirect('/sign-in')` and `getEmployeeFacts` not called; a non-UUID string → null with no lookup; an unknown id → null; a known id → `{ kind: 'employee', employeeId, managerId }`; a person with no manager → `managerId` null; a known id typed in upper case → the target's `employeeId` is the stored lower-case id that the mocked `getEmployeeFacts` returned, not the typed text (amendment B1, added after this task was first ticked; the test must fail before the T006 change below is made). Mock `getEmployeeFacts` the same way the file mocks `getSessionUser`: add it to the hoisted `mocks` object and to the `vi.mock("@/lib/data/employees", …)` factory. Run `npm test` and confirm they fail.
- [X] T006 [Rule] Add `getEmployeeFacts(id)` to `lib/data/employees.ts`: one primary-key query returning `{ id, managerId }` or null; no grant; update the file's comment (it now names `listDemoUsers`, `getSessionUser` and the database ping) to say that four functions take no grant and that this one is for the guard only (research.md 2). Add `employeeTarget(employeeId)` to `lib/auth/guard.ts`, following the four steps in `contracts/changes.md` §5. Check the UUID shape with `UUID_PATTERN` from `@/lib/domain/sign-in` before any query; write no new pattern. The target's `employeeId` is `facts.id`, the id as stored, not the argument (amendment B1). Do not change `authorize()`, `requireUser()`, `getCurrentUser`, `assertGrant`, `issuedGrants` or `Grant`. Done when T005 passes.
- [X] T066 [Rule] Extend `lib/auth/guard.test.ts` with failing tests for "grants carry their target", every case under "Grants carry their target → Required tests" in `contracts/changes.md` §5: the grant's `target` equals the one passed to `authorize()`; the target is frozen (the file already tests that the grant is); changing the caller's target afterwards does not change the grant; `grantedEmployeeId` returns the id for the right action and an employee target, and throws for another action, for a `none` or `section` target, for a grant forged with a cast and for a copy of a real grant. Update `lib/auth/grant.type-test.ts` as "Type check" there says (`target` in the `Pick` line and in the forged object; one `@ts-expect-error` for assigning `grant.target`); `tsc` fails on it until T067. Also create `tests/target-source.test.ts` as the "Coverage test" there says (it skips `lib/auth/guard.ts`, `lib/types.ts` and test files); it passes at first, so prove it works with a temporary file `lib/data/zz-bad.ts` that holds `{ kind: "employee", employeeId: "x", managerId: null }`, see it fail naming the file, then delete the file. Run `npm test` and confirm the type check and the new guard tests fail, and 001's guard tests still pass. Amendment B2, added after this task was first ticked: the id-parameter check in `tests/target-source.test.ts` also counts names bound by destructuring in the parameter list (`({ employeeId })`, `({ id: employeeId })`); add checks of the scanner itself for both forms, see them fail, then change the scanner. (Numbered T066 because it was added after the list was made; it runs here, after T006.) Amendment B5: the property name counts too, so `({ employeeId: id })` and `({ managerId: m })` fail; add scanner self-tests for both, see them fail, then change the scanner.
- [X] T067 [Rule] Change `lib/auth/guard.ts` to make T066 pass, as `contracts/changes.md` §5 says. 001 already made `Grant`'s fields `readonly`, freezes the grant and records it in `issuedGrants`; keep all three. Add `readonly target: Target` to `Grant`. In `authorize()`, put a frozen copy of the target in the grant (`Object.freeze({ ...target })`), inside the same `Object.freeze` call, and still call `issuedGrants.add(grant)`. Add and export `grantedEmployeeId(grant, ...allowedActions)`: it calls `assertGrant(grant, ...allowedActions)` first, then throws unless `grant.target.kind` is `employee`. Do not change `authorize()`'s arguments or result shape, `assertGrant`, `requireUser` or `getCurrentUser`. Done when `npm test` is green (`tsc` and `lib/auth/grant.type-test.ts` included), with every 001 guard test unchanged and passing.

### The one way to save

- [X] T007 [P] [Rule] Write failing tests in `lib/domain/change-log.test.ts` for `diffFields(before, after)`, with every case under "`change-log.ts`" in `contracts/changes.md` §3. Run `npm test` and confirm they fail.
- [X] T008 [Rule] Create `lib/domain/change-log.ts` (`diffFields`, pure) to make T007 pass. Amendment B5: this file also holds and exports the `LogEntry` type (`contracts/changes.md` §1); move it here from `lib/data/write.ts` unchanged.
- [X] T009 [Rule] Create `tests/helpers/fake-tx.ts`: a fake for the `sql` client whose `begin(fn)` calls `fn` with a tagged-template function that records each query's text and values in order, returns rows queued by the test (matched by a text fragment), can be told to throw on a query that contains a given fragment (with an optional Postgres `code` and `constraint_name`), and records whether the transaction committed (`fn` resolved) or rolled back (`fn` threw). The fake imports neither `@/lib/data/db` nor `postgres` (it is outside `lib/data/`, so the lint rule refuses both); it types its own small shapes. Then write failing tests in `lib/data/write.test.ts` for `saveChange(grant, work)`, mocking `@/lib/data/db` with the fake: every case under "Required tests" in `contracts/changes.md` §1. Get the test grant from `authorize()`, as `contracts/changes.md` §5 ("Grants in tests") says; do not cast one. Any real grant will do (for example Priya's for `employee.create` with `{ kind: 'none' }`), so this task does not wait for T067. Run `npm test` and confirm they fail. Amendment B4, added after this task was first ticked: add failing tests that `saveChange` throws for a grant forged with a cast and for a copy of a real grant, that `begin` is never called and that `work` never runs.
- [X] T010 [Rule] Create `lib/data/write.ts` (imports `server-only`) to make T009 pass, exactly as `contracts/changes.md` §1 says: the `LogEntry` and `WorkResult` types; `WriteTx`, a branded type made only here (a `unique symbol` field; do not export the symbol; take its query shape from `sql` in `./db`, and do not import `postgres`, not even as a type); `saveChange`, which calls `sql.begin`, hands `work` the handle, inserts the `activity_log` row (`actor_id`, `action`, `entity_type`, `entity_id`, `before`, `after` as `jsonb` via `tx.json`) on `saved`, and rolls back on `no_change` and `refused` by throwing a private marker error inside `begin` and catching it outside so the caller still gets `result`. Done when `npm test` is green. Amendment B4: make the new T009 tests pass with one line at the top of `saveChange`, before `sql.begin`: `assertGrant(grant, grant.action)` (import `assertGrant` from `@/lib/auth/guard`). Change only that line and the function's comment, which must now say that `saveChange` checks the grant (B5, comment only). Amendment B5: import `LogEntry` from `@/lib/domain/change-log` instead of declaring it here; `lib/data/write.test.ts` imports it from there too.
- [X] T011 [Rule] Create `tests/write-coverage.test.ts` as `contracts/changes.md` §1 ("Coverage test") says: scan every `.ts` and `.tsx` file under `app/` and `lib/` (not test files, not `tests/`); fail, naming the file, if a file other than `lib/data/write.ts` contains `.begin(`, or if any file contains `insert into`, `update <word> set` or `delete from` (any letter case) inside a `` sql` `` template. Prove it works: add a temporary file `lib/data/zz-bad.ts` with `` sql`update employees set phone = null` ``, see the test fail naming it, delete the file, and see the test pass. Report both runs.

### Pure rules

- [X] T012 [P] [Rule] Extend `lib/domain/dates.test.ts` with failing tests for `isCalendarDate(text)` and `addDays(date, n)`: the cases under "`dates.ts`" and the date cases under "`onboarding-copy.ts`" in `contracts/changes.md` §3. Run `npm test` and confirm they fail. Amendment B2, added after this task was first ticked: also test that `addDays('tomorrow', 1)` and `addDays('2026-02-30', 1)` throw (`contracts/changes.md` §3, "`dates.ts`"). If the code already throws for both, the tests pass at once and only record the rule; if one does not, see it fail, then fix `addDays` in T013. Amendment B4: add a failing test that `addDays('9999-12-20', 30)` throws.
- [X] T013 [Rule] Add `isCalendarDate` and `addDays` to `lib/domain/dates.ts` to make T012 pass. Both work on `YYYY-MM-DD` text with `Date.UTC`; neither reads the clock or a time zone. Do not change `todayInZone`. Amendment B4: `addDays` throws when its result is not a real `YYYY-MM-DD` date (check the result with `isCalendarDate`), to make the new T012 test pass. Do not change `isCalendarDate`.
- [X] T014 [P] [Rule] Write failing tests in `lib/domain/reporting.test.ts` for `checkManager`, `checkRoleChange` and `checkExit`: every case under "`reporting.ts`" in `contracts/changes.md` §3, including loops of two, three and five, data that already holds a loop, and exit with 0, 1 and 12 reports. Build the test company by hand in the file (about 8 people). Run `npm test` and confirm they fail. Amendment B2, added after this task was first ticked: add the case "an Exited person with 2 reports → `already_exited`" (the order of checks in `contracts/changes.md` §3). The code already checks in that order, so it records the rule. Amendment B3, added after this task was first ticked: add failing tests for `countDirectReports(personId, people)`, the five cases in `contracts/changes.md` §3 ("`reporting.ts`"); see them fail before T015's change.
- [X] T015 [Rule] Create `lib/domain/reporting.ts` to make T014 pass, with the types and the order of checks in `contracts/changes.md` §3. Pure. The loop walk stops after `people.length` steps. Amendment B3: add and export `countDirectReports` (a person whose `managerId` is `personId` and whose status is not `exited`) to make the new T014 tests pass. Do not change `checkRoleChange` or `checkExit`.
- [X] T016 [P] [Rule] Write failing tests in `lib/domain/onboarding-copy.test.ts` for `buildChecklist(template, joinDate)`: every case under "`onboarding-copy.ts`" in `contracts/changes.md` §3. Run `npm test` and confirm they fail.
- [X] T017 [Rule] Create `lib/domain/onboarding-copy.ts` to make T016 pass (needs T013). Pure; it does not change its input and never assumes 8 tasks.
- [X] T018 [P] [Rule] Write failing tests in `lib/domain/employee-input.test.ts` for `checkEmployeeInput(raw)` and `checkContactInput(raw)`: every case under "`employee-input.ts`" in `contracts/changes.md` §3 and every field rule in `data-model.md` ("Field rules"). Run `npm test` and confirm they fail. Amendment B4, added after this task was first ticked: add failing tests for the join date's year limit: `1899-12-31` and `2101-01-01` → `join_date_invalid`; `1900-01-01` and `2100-12-31` → ok.
- [X] T019 [Rule] Create `lib/domain/employee-input.ts` to make T018 pass (needs T013). Pure. It returns every field error at once, with the message keys from `data-model.md`. Export the `EmployeeInput`, `FieldName` and `MessageKey` types that the other files use. Amendment B4: apply the year limit from `data-model.md` (1900 to 2100) in `checkEmployeeInput`, with the existing key `join_date_invalid`, to make the new T018 tests pass. The limit lives here, not in `isCalendarDate`. Amendment B5: export the manager value reading (the `none` text and the function or constant that reads it), so `people-decisions.ts` can import it.

**Checkpoint**: `npm test` is green. Nothing on screen has changed yet.

---

## Phase 3: User Story 1 - Find anyone in the directory (Priority: P1) 🎯 MVP

**Goal**: Anyone signed in can search the directory and filter it by department and status.

**Independent Test**: Sign in as Sara, open People, find Arjun by name and by email, then filter
by Finance and by Exited (quickstart.md section 3, "Sara", first eight lines).

- [X] T020 [P] [Rule] [US1] Write failing tests in `lib/domain/directory-query.test.ts` for `parseDirectoryQuery(searchParams, departmentIds)`, which returns `{ q, departmentId, status, isFiltered }`: `q` is trimmed and cut to 100 characters, empty becomes null; `status` is one of `onboarding`, `active`, `exited`, anything else null; `departmentId` is kept only if it is in `departmentIds`; an array value uses its first item; `isFiltered` is true when any of the three is set. Run `npm test` and confirm they fail.
- [X] T021 [Rule] [US1] Create `lib/domain/directory-query.ts` (`parseDirectoryQuery`, pure) to make T020 pass.
- [X] T022 [US1] Create `lib/data/people.ts` (imports `server-only`) with `listDepartments(grant)` and `listDirectory(grant, { q, departmentId, status })`, as `contracts/changes.md` §4 and research.md 6 say. `listDirectory` runs one query: `employees` joined to `departments` and left-joined to the manager; `q` matches `full_name` or `work_email` with `ilike '%…%'` after escaping `\`, `%` and `_`; a null status means `status in ('onboarding','active')`; ordered by `full_name`, then `work_email`. It returns the directory columns in `data-model.md` and nothing more (no phone, no emergency contact). Check each grant with `assertGrant` and the grants listed in the contract.
- [X] T023 [P] [US1] Create `components/people/status-badge.tsx`, `components/people/directory-filters.tsx` (a plain `<form method="get" action="/people">` with the search field, the two selects, the "Search" button and, when filtered, the "Clear search" link; values filled from the current query) and `components/people/directory-table.tsx` (the count, the table with its caption and five columns, names and managers as links, "No manager", and the two empty states). `status-badge.tsx` and `directory-table.tsx` are server components. `directory-filters.tsx` is a small client component (`"use client"`), because the Astryx text field and selects hold their value in React state (amendment B3, coordinator ruling 2026-12-04 05:19): it still submits a plain GET form to `/people`, imports nothing from `lib/data` or `lib/auth`, and is keyed by the current query so it refills from the address. Text from `components/people/text.ts`.
- [X] T024 [US1] Replace `app/(app)/people/page.tsx` with the directory, as `contracts/routes.md` ("Directory") says. Keep the `metadata` export (the tab title "People") and keep the first line `authorize("section.view", { kind: "section", section: "people" })` so 001's guard-coverage test still passes; drop the `Placeholder` import; then `authorize('employee.list', { kind: 'none' })`; show `<NoAccess />` if either refuses. Load departments, parse the query with `parseDirectoryQuery`, load the rows, render the filters and table. Do not add the "Add employee" button yet (T037). Add `app/(app)/people/loading.tsx` (skeleton) and `app/(app)/people/error.tsx` (client component: "We can't load the directory." and "Try again"). `searchParams` is a Promise in Next.js 16.
- [X] T025 [US1] Check the story in a browser (`npm run dev`, with `chrome-devtools-axi` if available). Tick quickstart.md section 3, "Sara", lines 1 and 3 to 8 (US1-1 to US1-7). Also check as Priya and Arjun that the directory opens. Fix what fails. Report each line as pass or fail.

**Checkpoint**: The directory works for all three roles. Names link to profiles that do not exist yet.

---

## Phase 4: User Story 2 - See a person's profile (Priority: P1)

**Goal**: Anyone can open a profile. Contact details and today's status show only to the right people.

**Independent Test**: As Priya, find Sara and read her manager's name. As Arjun, see "Working" or
"On leave" beside his team. As Sara, see neither on Arjun's profile.

- [X] T026 [US2] Add to `lib/data/people.ts`: `getProfile(grant)`, `getContact(grant)` and `listReportsOnLeave(grant, today)`, with the grants and columns in `contracts/changes.md` §4 and `data-model.md` ("What the directory and profile read"). `getProfile` must not select `phone` or `emergency_contact`. `listReportsOnLeave` returns the ids of direct reports with an `approved` request where `start_date <= today <= end_date`. None of the three has an employee id parameter: each gets the person from `grantedEmployeeId(grant, …the allowed actions)` (`contracts/changes.md` §5), and for `listReportsOnLeave` that person is the manager whose reports are listed. Amendment B3, added after this task was first ticked: the direct reports in `getProfile`, and the people `listReportsOnLeave` looks at, leave out Exited people (`status <> 'exited'`), as `data-model.md` ("Who counts as a direct report") says. Check in a browser that Amar Patel's profile no longer lists Aditi Reddy and that her profile still names him as manager.
- [X] T027 [P] [US2] Create `components/people/profile.tsx` (server component) as `contracts/routes.md` ("Profile") says: the back link, heading, job title and status badge, the notice, a slot for buttons, "Job details", "Contact details" (rendered only when a `contact` prop is given), and "Direct reports" (each row shows "Working" or "On leave" only when an `onLeaveIds` prop is given; "Nobody reports to <first name>." when empty). The component decides nothing about access: it shows what it is handed.
- [X] T028 [Rule] [US2] Create `app/(app)/people/[id]/page.tsx`, `loading.tsx` and `error.tsx` ("We can't load this profile." and "Try again"). In the page, in this order: `const target = await employeeTarget(id)`; if null, `notFound()`; `authorize('employee.view', target)`, `<NoAccess />` if refused; `getProfile(viewGate.grant)`; then `authorize('employee.view_contact', target)` and call `getContact(contactGate.grant)` only if it allows; then, only if there is at least one direct report, `authorize('employee.view_team_today', target)` (the same target: the profile person) and call `listReportsOnLeave(teamGate.grant, today)` only if it allows, with `today` from `todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())`. Read `?notice=` and show only the four known values. Never write a target by hand and never pass `id` to a data function: each function takes only its own grant. Show no buttons yet (T037, T044, T051 and T055 add them). Add `generateMetadata` as `contracts/routes.md` ("Browser tab titles") says: `employeeTarget(id)`, null → the title "Page not found"; then `authorize('employee.view', target)` and `getProfile(grant)` for the title `<full name>`. `params` and `searchParams` are Promises in Next.js 16. Last, in `tests/target-source.test.ts`, make the id-parameter check for `lib/data/people.ts` always run (replace its `skipIf`), so a missing file fails instead of being skipped (amendment B2).
- [X] T029 [US2] Check the story in a browser. Tick quickstart.md section 3: "Sara" lines 9, 10 and 16; "Arjun" lines 1, 2, 3, 5 and 6; "Priya" lines 1 and 2, timing line 1 (US2-1 to US2-8, FR-009, FR-010, SC-001). For "On leave", run the SQL in the quickstart, then `npm run db:seed` afterwards. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Directory and profiles work. Nothing can be changed yet.

---

## Phase 5: User Story 3 - HR adds an employee (Priority: P1)

**Goal**: Priya adds a person. They start as Onboarding with their checklist copied, and one log row is written.

**Independent Test**: As Priya, add a person and find them. Check 8 tasks and 1 log row in the
database. As Arjun, confirm there is no button and the address is refused.

- [X] T030 [Rule] [US3] Write failing tests in `lib/domain/people-decisions.test.ts` for `decideAdd(raw, snapshot, newId)`: every `decideAdd` case under "`people-decisions.ts`" in `contracts/changes.md` §3. Build a small company and an 8-row template by hand in the file. Run `npm test` and confirm they fail.
- [X] T031 [Rule] [US3] Create `lib/domain/people-decisions.ts` with the shared types (`Snapshot`, `Refusal`, `EmployeeRow`, `NewEmployeeRow`) and `decideAdd`, to make T030 pass. It uses `checkEmployeeInput`, `checkManager` (with `employeeId` null) and `buildChecklist`, and builds the log entry described in `data-model.md` ("`activity_log`"). Pure: no clock, no id making, no database. Amendment B5: import `LogEntry` from `@/lib/domain/change-log`, not from `lib/data/write`, and import the `none` reading from `employee-input.ts` instead of repeating it; this file imports nothing from `lib/data/`. No behaviour changes, so the existing tests must stay green unchanged.
- [X] T032 [Rule] [US3] Write failing tests in `lib/data/people-changes.test.ts` for `addEmployee(grant, input)`, mocking `@/lib/data/db` with `tests/helpers/fake-tx.ts`: a grant for another action throws before any query; the first query is the lock (`pg_advisory_xact_lock`); a refusal runs no `insert` and no `activity_log` insert and returns the field errors; a good input runs one `insert into employees`, one insert of the checklist rows (each with its own id) and exactly one `activity_log` insert, all through the same handle, and returns `{ ok: true, employeeId, changed: true }`; error `23505` with `constraint_name` `employees_work_email_lower_key` returns `email_taken`. The grant is a real one from `authorize()` (`contracts/changes.md` §5, "Grants in tests"). Run `npm test` and confirm they fail.
- [X] T033 [Rule] [US3] Create `lib/data/people-changes.ts` (imports `server-only`) with `addEmployee`, to make T032 pass, following the five steps in `contracts/changes.md` §2. Private helpers in this file, each taking the `WriteTx`: `lockPeople(tx)` (`select pg_advisory_xact_lock(7002)`), `loadSnapshot(tx)` (all employees' `id`, `manager_id`, `role`, `status`, `full_name`, `work_email`; department ids; template rows where `employee_id is null`, by `sort_order`). Make the new id with `crypto.randomUUID()` and pass it to `decideAdd`. Insert the checklist rows in one statement, giving each row an `id` from `crypto.randomUUID()` (the column has no default). Catch error code `23505` on `employees_work_email_lower_key` and turn it into `email_taken`. Every query uses `tx`, never `sql`. Last, in `tests/target-source.test.ts`, make the id-parameter check for `lib/data/people-changes.ts` always run (replace its `skipIf`), so a missing file fails instead of being skipped (amendment B2).
- [X] T034 [US3] Add `listManagerChoices(grant)` to `lib/data/people.ts` (`contracts/changes.md` §4): people who are not Exited with role `manager` or `hr_admin`, by name.
- [X] T035 [P] [US3] Create `components/people/employee-form.tsx` (`"use client"`): one form for add and edit, using `useActionState` with an `action` prop. Props: `mode` (`add` or `edit`), `departments`, `managers`, `initial` values, `cancelHref`. It renders the fields, options, help text and buttons from `contracts/routes.md` ("Add employee", "Edit employee", "Forms: how errors show"); shows each field's message tied to the field with `aria-describedby` and `aria-invalid`; shows the summary line above the form and moves focus to it when errors arrive; and refills every field from the values the action returns. In `edit` mode it also shows the two optional fields. It imports nothing from `lib/data` or `lib/auth`. First, make `components/people/text.ts` import the `MessageKey` type from `@/lib/domain/employee-input` and delete its own copy of the 23 keys (amendment B2: one source); `components/people/text.test.ts` must still pass. The form fields' `name` attributes are the nine `FieldName` values in `contracts/changes.md` §3 ("`employee-input.ts`"). Amendment B6: for each message the form shows, pass `names?.[key]` to `messageText`, never the whole `names` object.
- [X] T036 [Rule] [US3] Create `app/(app)/people/actions.ts` (`"use server"`) with `addEmployeeAction(prevState, formData)`: `authorize('employee.create', { kind: 'none' })`; if refused, return the `no_access` form error; call `addEmployee(gate.grant, <the form fields as plain text>)`; on errors return them with the typed values; on success `revalidatePath('/people', 'layout')` then `redirect('/people/<id>?notice=added')`. Export the `FormState` type the forms use. Never trust a hidden field for who is acting. Amendment B6: the `names` in `FormState` has the per-key shape of `ChangeResult` (`contracts/changes.md` §2).
- [X] T037 [US3] Create `app/(app)/people/new/page.tsx`: `authorize('employee.create', { kind: 'none' })`, `<NoAccess />` if refused; load `listDepartments` and `listManagerChoices` with that grant; render the heading, the "New employees start as Onboarding." line and `<EmployeeForm mode="add" action={addEmployeeAction} />`. Export `metadata` with the title "Add employee". Then add the "Add employee" button to `app/(app)/people/page.tsx`: call `authorize('employee.create', { kind: 'none' })` and show the button only when it allows.
- [X] T038 [US3] Check the story in a browser. Tick quickstart.md section 3: "Sara" line 2; "Priya" lines 3 to 7 (US3-1 to US3-7, SC-003). Confirm in the database that the new person has one checklist row per template row with the right due dates, and that `activity_log` gained exactly one row with `before` null and `checklist_tasks` in `after`. As Arjun and Sara, type `/people/new` and confirm "You don't have access to this". Fix what fails. Report each line as pass or fail.
- [X] T068 [US3] Create four error boundaries, so an unexpected failure on a form page shows the phase 1 error screen and not the directory's or the profile's text (`contracts/routes.md`, "Addresses"; amendment B5): `app/(app)/people/new/error.tsx`, `app/(app)/people/[id]/edit/error.tsx`, `app/(app)/people/[id]/exit/error.tsx` and `app/(app)/people/[id]/contact/error.tsx`. Each is a `"use client"` file whose default export takes the same props as `app/(app)/error.tsx` and renders that file's default export with them; write no text and no layout of its own, so "Something went wrong" and "Try again" stay in one place. The three `[id]` folders may not exist yet; create them with only this file. Prove one: put a temporary `throw new Error("check")` at the top of the page function in `app/(app)/people/new/page.tsx`, open `/people/new` as Priya with `npm run dev`, see "Something went wrong" and "Try again" (not "We can't load the directory."), then remove the line. Done when `npm test`, `npm run lint` and `npm run build` pass. (Numbered T068 because it was added after the list was made; it runs here, before US4.)

**Checkpoint**: Search, profile and add work. This is a usable slice.

---

## Phase 6: User Story 4 - HR edits an employee (Priority: P2)

**Goal**: Priya edits any field of a person who is not Exited. Reporting rules are enforced.

**Independent Test**: As Priya, move Sara to Meera and check both profiles. Try to make Arjun
report to Sara and see the loop message.

- [X] T039 [Rule] [US4] Extend `lib/domain/people-decisions.test.ts` with failing tests for `decideEdit(current, raw, snapshot)`: every `decideEdit` case in `contracts/changes.md` §3. Run `npm test` and confirm they fail. Include the two B3 cases: role to Employee when the only reports are Exited → ok; with 2 Active and 1 Exited → `role_has_reports` with count 2. Amendment B6, added after this task was first ticked: add three failing tests from `contracts/changes.md` §3 — a loop and a role change with reports in one save (each key has its own `names` entry, with full names); an Employee who already has reports, role unchanged, job title changed → ok; a refused save with a new name typed → `names` holds the stored name. Change the existing `names` assertions to the per-key shape and full names; they fail until T040's change.
- [X] T040 [Rule] [US4] Add `decideEdit` to `lib/domain/people-decisions.ts` to make T039 pass. It uses `checkEmployeeInput`, `checkManager` (only when the manager changed), `checkRoleChange` (with the count of people whose `managerId` is this person) — take that count from `countDirectReports` in `reporting.ts`, which leaves out Exited people (B3); do not count in this file — and `diffFields`. The email check ignores the person's own row. `status`, `exit_date` and the `demo_login` fields are never in `set`. Amendment B6: to make the new T039 tests pass, (1) build `names` keyed by message key, with full names as stored; (2) call `checkRoleChange` only when the role changed; (3) delete the private first-name helper, because `text.ts` now does that. Update the `Refusal` type. `decideAdd` is not affected (an add has no loop and no reports).
- [X] T041 [Rule] [US4] Extend `lib/data/people-changes.test.ts` with failing tests for `editEmployee(grant, input)`: wrong grant throws; a grant whose target is not an employee throws; the row loaded and updated is the grant's target; the lock comes first; a refusal and a no-change save run no `update` and no `activity_log` insert; a real change runs one `update employees` that sets only the changed columns and `updated_at`, and exactly one `activity_log` insert; `23505` on `employees_work_email_lower_key` becomes `email_taken`. Grants are real ones from `authorize()`. Run `npm test` and confirm they fail.
- [X] T042 [Rule] [US4] Add `editEmployee` to `lib/data/people-changes.ts` to make T041 pass, following `contracts/changes.md` §2. It has no employee id parameter: get the id from `grantedEmployeeId(grant, 'employee.edit')`. Load the current row through `tx` after the lock. Build the `update` from the keys of `set` only.
- [X] T043 [Rule] [US4] Add `getEmployeeForEdit(grant)` to `lib/data/people.ts` (`contracts/changes.md` §4; the person comes from `grantedEmployeeId`). Add `editEmployeeAction(employeeId, prevState, formData)` to `app/(app)/people/actions.ts`: `employeeTarget(employeeId)` (null → `not_found` form error), `authorize('employee.edit', target)` (refused → `no_access`), `editEmployee(gate.grant, <the form fields>)` with no id, then `revalidatePath` and `redirect('/people/<id>?notice=saved')`, or `/people/<id>` with no notice when `changed` is false. Amendment B6, added after this task was first ticked: `getEmployeeForEdit` also returns the current manager's `fullName` and `jobTitle` (null with no manager), from the same query with a left join.
- [X] T044 [US4] Create `app/(app)/people/[id]/edit/page.tsx`: `employeeTarget`, `notFound()` if null, `authorize('employee.edit', target)`, `<NoAccess />` if refused; load the person, departments and manager choices; if the person is Exited, show the `exited_read_only` text and the back link and no form; otherwise render `<EmployeeForm mode="edit" action={editEmployeeAction.bind(null, id)} />`. The manager list leaves out the person and keeps their current manager even if that manager is no longer a valid choice (`contracts/routes.md`, "Edit employee"). Add `generateMetadata` for the title "Edit <full name>", as `contracts/routes.md` ("Browser tab titles") says. Then add the "Edit" button to `app/(app)/people/[id]/page.tsx`: shown only when `authorize('employee.edit', target)` allows and the person is not Exited. Amendment B6: take the current manager's name and job title from `getEmployeeForEdit`, and remove the page's extra `employeeTarget`, `authorize('employee.view', …)` and `getProfile` calls for the manager. When the person is Exited, keep the heading "Edit <full name>" above the message (`contracts/routes.md`).
- [X] T045 [US4] Check the story in a browser. Tick quickstart.md section 3: "Sara" line 11 (Edit only); "Priya" lines 8 to 11 (US4-1 to US4-8). Confirm in the database that each edit added one `activity_log` row holding only the changed fields, and that a save with no change added none. As Arjun and Sara, type an edit address and confirm it is refused. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Add and edit work, with the reporting rules.

---

## Phase 7: User Story 5 - HR exits an employee (Priority: P2)

**Goal**: Priya exits a person after confirming. A person with direct reports can't be exited.

**Independent Test**: As Priya, exit a person with no reports. Try Meera and see the refusal.

- [X] T046 [Rule] [US5] Extend `lib/domain/people-decisions.test.ts` with failing tests for `decideExit(current, directReportCount, today)`: every `decideExit` case in `contracts/changes.md` §3. Run `npm test` and confirm they fail. Assert `names` in the per-key shape with full names (B6).
- [X] T047 [Rule] [US5] Add `decideExit` to `lib/domain/people-decisions.ts` to make T046 pass, using `checkExit` and `diffFields`. `set` is `status`, `exit_date`, `demo_login_order` (null) and `demo_login_note` (null), as research.md 8 and `data-model.md` say. Build `names` in the per-key shape with full names (B6): `names.exit_has_reports` and `names.already_exited`.
- [X] T048 [Rule] [US5] Extend `lib/data/people-changes.test.ts` with failing tests for `exitEmployee(grant, today)`: wrong grant throws; a grant whose target is not an employee throws; the row updated is the grant's target; the lock comes first; a refusal (reports, or already Exited) runs no `update` and no log insert; a good exit runs one `update employees` and exactly one `activity_log` insert, and touches no other table. Grants are real ones from `authorize()`. Run `npm test` and confirm they fail. Include the two B3 cases from `contracts/changes.md` §3: the only report row loaded is Exited → the exit is saved; one Active and one Exited → `exit_has_reports` with count 1.
- [X] T049 [Rule] [US5] Add `exitEmployee` to `lib/data/people-changes.ts` to make T048 pass, following `contracts/changes.md` §2: get the id from `grantedEmployeeId(grant, 'employee.exit')`, count the direct reports through `tx` after the lock, by loading every person whose `manager_id` is this person (no status filter in the query) and passing them to `countDirectReports` (B3), call `decideExit`, and run the one `update`.
- [X] T050 [Rule] [US5] Add `exitEmployeeAction(employeeId, prevState, formData)` to `app/(app)/people/actions.ts`: `employeeTarget` (null → `not_found`), `authorize('employee.exit', target)` (refused → `no_access`), `exitEmployee(gate.grant, today)` with `today` from `todayInZone(getConfig().COMPANY_TIME_ZONE, new Date())`; on a refusal return the form error with the names and count for its message; on success `revalidatePath` and `redirect('/people/<id>?notice=exited')`. The names travel in the per-key shape (B6).
- [X] T051 [US5] Create `components/people/exit-confirm.tsx` (`"use client"`, `useActionState`): the confirmation text, the "Exit employee" button, the "Cancel" link, and the form error if the action returns one. Create `app/(app)/people/[id]/exit/page.tsx` as `contracts/routes.md` ("Confirm exit") says: `employeeTarget`, `notFound()` if null, `authorize('employee.exit', target)`, `<NoAccess />` if refused; then `authorize('employee.view', target)` and `getProfile(viewGate.grant)` to get the name, status and direct reports; show the `already_exited` or `exit_has_reports` message with no button when they apply, otherwise `<ExitConfirm />`. Add `generateMetadata` for the title "Exit <full name>?", as `contracts/routes.md` ("Browser tab titles") says. Then add the "Exit employee" button to the profile page: shown only when `authorize('employee.exit', target)` allows and the person is not Exited. Amendment B7: when the action returns `exit_has_reports` or `already_exited`, `exit-confirm.tsx` shows that message and the link "Back to <first name>'s profile" only: no confirmation text and no "Exit employee" button (`contracts/routes.md`, "Confirm exit"). Amendment B8: in that case `exit-confirm.tsx` shows the message only. The link back is the one the page already has at the top; it must not show twice.
- [X] T052 [US5] Check the story in a browser. Tick quickstart.md section 3: "Priya" lines 12 to 16 and "Exit while signed in" (US5-1 to US5-7). Confirm the exit log row holds `status` and `exit_date` before and after. Exit Sara as Priya and confirm she leaves the sign-in list; then `npm run db:seed`. As Arjun and Sara, type an exit address and confirm it is refused. Fix what fails. Also tick "Priya" line 17 (Exited people are not direct reports, B3). Report each line as pass or fail.

**Checkpoint**: Add, edit, exit and search all work: the phase 2 exit criteria.

---

## Phase 8: User Story 6 - Edit my own phone and emergency contact (Priority: P3)

**Goal**: Anyone can change their own phone and emergency contact, and nothing else.

**Independent Test**: As Sara, change her phone. Confirm she can't open Arjun's contact address.

- [X] T053 [Rule] [US6] Extend `lib/domain/people-decisions.test.ts` with failing tests for `decideOwnContact(current, raw)` (every case in `contracts/changes.md` §3), and `lib/data/people-changes.test.ts` with failing tests for `editOwnContact(grant, input)`: wrong grant throws; the lock comes first; the row loaded and updated is the grant's target (`grantedEmployeeId`), even when `input` holds another `id` or `employeeId`; a grant whose target is not an employee throws; the `update` sets only `phone`, `emergency_contact` and `updated_at`; no change → no `update` and no log insert; a change → exactly one `activity_log` insert with action `employee.edit_own_contact`. Grants are real ones from `authorize()`. Run `npm test` and confirm they fail. Amendment B7, added after this task was first ticked: add two failing tests — `decideOwnContact` with an Exited `current` → `exited_read_only` with the full name in `names.exited_read_only.first` and no `set`; `editOwnContact` when the row loaded under the lock is Exited → that refusal, no `update` and no `activity_log` insert.
- [X] T054 [Rule] [US6] Add `decideOwnContact` to `lib/domain/people-decisions.ts` and `editOwnContact` to `lib/data/people-changes.ts` to make T053 pass, following `contracts/changes.md` §2 and §3. Then add `editOwnContactAction(employeeId, prevState, formData)` to `app/(app)/people/actions.ts`: `employeeTarget` (null → `not_found`), `authorize('employee.edit_own_contact', target)` (refused → `no_access`), `editOwnContact(gate.grant, { phone, emergencyContact })` — pass no id — then `revalidatePath` and `redirect('/people/<id>?notice=contact_saved')`, or `/people/<id>` when nothing changed. Amendment B7: make the new T053 tests pass with the Exited check in `decideOwnContact` (first, before the input check). `editOwnContact` should need no change beyond passing the refusal on; if it does, keep it to that.
- [X] T055 [US6] Create `components/people/contact-form.tsx` (`"use client"`, `useActionState`; the two optional fields, help text, "Save changes", "Cancel", errors as in "Forms: how errors show"). Create `app/(app)/people/[id]/contact/page.tsx`: `employeeTarget`, `notFound()` if null, `authorize('employee.edit_own_contact', target)`, `<NoAccess />` if refused; load the current values with `getContact(gate.grant)`; render the form. Add `generateMetadata`: `employeeTarget(id)`, null → the title "Page not found", otherwise "Edit my contact details" (`contracts/routes.md`, "Browser tab titles"). Then add the "Edit my contact details" button to the profile page: shown only when `authorize('employee.edit_own_contact', target)` allows.
- [X] T056 [US6] Check the story in a browser. Tick quickstart.md section 3: "Sara" lines 12 to 15 (US6-1 to US6-5). As Arjun, type the contact address of one of his direct reports and confirm it is refused. As Priya, confirm she edits her own contact here and other people's through "Edit". Confirm one log row per change. Fix what fails. Report each line as pass or fail.

**Checkpoint**: All six stories work.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording, UI and security checks, then the release.

- [X] T057 Add the People addresses to `scripts/measure.ts` (research.md 11): for each of the six users, `/people` (already in `ADDRESSES`, through `SECTIONS`), `/people?q=an`, `/people?status=exited`, `/people/<their own id>` and `/people/<Meera's id>`. Add the two search addresses and Meera's profile to the list; take Meera Iyer's id from the `generateCompany()` call the script already makes. Time each user's own profile inside the user loop and report it on one line, "/people/<own id>". Widen the address column so the longer addresses line up. Change nothing else: the same loads, limit and checks, and the script still only reads pages. Then run quickstart.md section 4 at size 500 and report the slowest time per address (SC-008). Reload size 150 afterwards (the live site shows 500 people in between).
- [X] T058 [P] Plain-language pass with the `plain-language` skill on every text in `components/people/text.ts`. The text must still match `contracts/routes.md`; if a better wording is found, change the contract and the file together and say so in the report.
- [X] T059 [P] UI review with the `better-interface` skill on the directory, a profile, the add form, the edit form, the exit confirmation and the contact form: loading, empty, no-results and error states; keyboard use and focus order; form errors announced and tied to their fields; table caption and headers; WCAG 2.2 AA contrast and labels; Astryx components only. Fix what it finds. Also look up the Astryx date field (`npx astryx component <its name>`): if it has a setting for the locale or the format, make a filled "Join date" read day, month, year, like "15 January 2024" on the profile; if it has none, leave it and say so in the report (B6).
- [X] T060 [Rule] Permission review with the `security-review` skill, on Opus or Fable: every new page and action calls the guard before any data function; each action re-checks with the guard; `getProfile` and `listDirectory` never return phone or emergency contact; no page reads contact details or today's status without its own grant; `editOwnContact` can't touch another person's row; `getEmployeeFacts` is called only from `lib/auth/guard.ts`; no client component imports `lib/data` or `lib/auth`; search text can't change the query (escaping and parameters). Also confirm the grant-target rule holds (`contracts/changes.md` §5): `tests/target-source.test.ts` is green; no function in `lib/data/people.ts` or `lib/data/people-changes.ts` that reads or changes one person takes an id from its caller; every `employee` target passed to `authorize()` comes from `employeeTarget()`; nothing casts to `Grant` except the tests that prove a forged grant is refused; `grantedEmployeeId` refuses a forged or copied grant, as `assertGrant` does; `generateMetadata` on the `[id]` pages reads a name only through the guard; and no grant is stored beyond the request. Also check by reading what `tests/write-coverage.test.ts` can't see (`contracts/changes.md` §1): no file under `app/` or `lib/` calls `sql.unsafe`, imports or passes on the `sql` client under another name, or runs `truncate` or `merge into` (amendment B2). Fix what it finds, test-first. Report one line per finding. Also check that no function in `lib/data/people.ts` or `lib/data/people-changes.ts` reads `employeeId` or `managerId` from a plain object parameter (for example `input.employeeId`), which `tests/target-source.test.ts` can't see (B5). Confirm too that no change function trusts the guard's earlier look at a person's status: `editEmployee`, `exitEmployee` and `editOwnContact` each refuse an Exited row read under the lock (B7). Amendment B8: "takes an id from its caller" means exported functions. A helper that is not exported may take an id; check by reading that each caller gets it from `grantedEmployeeId` or from input the decide function has checked.
- [X] T061 [Rule] Run the `code-review` skill, then the `simplify` skill, over all code in this feature, on Opus or Fable (never a weaker model than the one that wrote the code). Fix real problems; changes to `[Rule]` code stay test-first. Report one line per finding: what it was and what changed. Amendment B8: a file under `components/` may import plain values and pure functions from `lib/domain/`, not only types (`research.md` 7). So `formatDate` in `components/people/text.ts` uses `isCalendarDate` from `lib/domain/dates.ts`, and `components/people/employee-form.tsx` uses the one exported `none` value from `lib/domain/employee-input.ts`, with no second copy of either. The existing tests must stay green.
- [X] T062 [Rule] Confirm Principle V holds: `tests/write-coverage.test.ts` is green; search `app/` and `lib/` for `.begin(`, `insert into`, `update ` and `delete from` and confirm every hit is in `lib/data/write.ts` or uses the `tx` handle inside `lib/data/people-changes.ts`; then do quickstart.md section 3, "The log": the count rises by exactly 5 for the seven actions listed (SC-006). Report the counts.
- [X] T069 [Rule] Give every app query a time limit (`research.md` 10; amendment B9). Tagged `[Rule]` so it runs on an Opus subagent: `lib/data/db.ts` sits under every one-transaction write. First add a failing test to `lib/data/db.test.ts`: mock the `postgres` package with `vi.mock`, set `DATABASE_URL` (and whatever else `getConfig()` needs) for that test, use `sql` once, and expect the options passed to `postgres()` to hold `query_timeout: 10` beside `prepare: false`, `max: 5` and `connect_timeout: 5`. Run `npm test` and see it fail. Then add `query_timeout: 10` in `createClient()` in `lib/data/db.ts`, with a one-line comment; change nothing else in the file, and no other file. Then re-run T062's check: `tests/write-coverage.test.ts` green, and quickstart.md section 3, "The log" (the count rises by exactly 5). Done when `npm test`, `npm run lint`, `npm run build` and `npm run db:check` pass. Finish with `npm run db:seed`. (Numbered T069 because it was added after the list was made; it runs here, after T062 and before T063.)
- [X] T070 [Rule] Make the app's database client send one query at a time on each connection (`research.md` 10, "One query at a time on each connection"; amendment B10). `[Rule]`, on an Opus subagent, for the same reason as T069. First add a failing test to `lib/data/db.test.ts`, beside T069's: the options passed to `postgres()` hold `max_pipeline: 1`, and still `query_timeout: 10`, `prepare: false`, `max: 5` and `connect_timeout: 5`. Run `npm test` and see it fail on `max_pipeline` only. Then add `max_pipeline: 1` in `createClient()` in `lib/data/db.ts`, with a one-line comment that names the pooler (`research.md` 10); change nothing else in the file, and no other file. Then check `tests/write-coverage.test.ts` is green, and with `npm run dev`, as Priya: open one profile that has direct reports (Meera's) and Meera's exit page, the page that hung in batch 09, and make one save (edit a job title). Each must finish with no "Something went wrong" and no `QUERY_TIMEOUT` in the server log. Done when `npm test`, `npm run lint`, `npm run build` and `npm run db:check` pass. Finish with `npm run db:seed` (the 3-minute rule holds). (Numbered T070 because it was added after the list was made; it runs here, after T069. T063 is already ticked and is not run again.)
- [X] T063 Run `npm test`, `npm run lint`, `npm run build` and `npm run db:check` (quickstart.md section 2), then every line of quickstart.md section 3 on the local app, as all three roles. Report each box as pass or fail. Section 4 (the speed run and the SC-001 timing) is not part of this task: T065 does both on the live URL (amendment B9, which replaces B8's line here; coordinator's decision, log 2026-12-04). Batch 07's section 3 run stands; after T069, repeat only one page load and one save as Priya, and the refused-exit screen from B8. If a page does not finish in 30 seconds, stop and report; do not change code. Finish with `npm run db:seed`.
- [X] T064 (owner) Release: merge `feature/002-people` into `develop`, cut `release/0.2.0`, merge into `main` so Render deploys it. No migration, no database function and no `npm run db:migrate` is needed, and the live site already reads the one database, so there is no separate live data to load. Run `npm run db:seed` first if the database is not in its clean 150-person state. The agent stops here until the deploy is done. (The owner has handed the release flow for every phase to the coordinator: 001 log, 2026-12-04 04:18.) Amendment B8: if `npm run db:seed` runs longer than 3 minutes, stop it with Ctrl+C and report. A seed that waits behind an open query makes every page of the live site wait too.
- [ ] T065 After the deploy, do quickstart.md section 5 on the live URL: the version, then add, edit, exit and search as Priya (SC-002), the refusals as Arjun and Sara (SC-007), then quickstart.md section 4: seed 500 people, warm the live app, `npm run measure -- --url <live URL>` (SC-008), and time "Priya" line 1 in a browser on the live URL, under 10 seconds (SC-001). Finish with `npm run db:seed`, because these checks change the one database. Report each line as pass or fail. Each `npm run db:seed` here follows the 3-minute rule (B8). If a live page shows "Something went wrong" after about 10 seconds, or does not finish, stop and report (amendment B9).
- [X] T071 [US1] Show at most the first 100 people in the directory (amendment B11; spec FR-001; `contracts/routes.md` "Directory"; `contracts/changes.md` §4; research.md 6). Not `[Rule]`: it changes one read and one line of text, and no permission, rule or write. Tests first. (1) In `components/people/text.test.ts`, failing tests for a new `directoryCount(shown, total)`: `(1, 1)` → "1 person"; `(42, 42)` → "42 people"; `(100, 100)` → "100 people"; `(100, 101)` → "Showing the first 100 of 101 people. Search to find others."; `(100, 497)` → "Showing the first 100 of 497 people. Search to find others.". (2) In a new `lib/data/people.test.ts`, with `@/lib/data/db` mocked by `tests/helpers/fake-tx.ts` and a real grant from `authorize('employee.list', { kind: 'none' })` (mocks as in `lib/data/people-changes.test.ts`), failing tests for `listDirectory`: it runs one query; the query text holds `count(*) over` and `limit`, and its values hold 100; three queued rows that each carry `total: 250` give `{ rows, total: 250 }` with three rows and no `total` field on a row; `total` is a number when the database gives it as text; no rows gives `{ rows: [], total: 0 }`; a grant for another action still throws before any query. Run `npm test` and see both sets fail. Then: in `lib/data/people.ts` export `DIRECTORY_LIMIT = 100`, add `count(*) over () as total` and `limit` to the one query, keep its `where` and `order by` word for word, and return `{ rows, total }`; in `components/people/text.ts` add `directoryCount` beside `peopleCount`, with the words from `contracts/routes.md`; in `components/people/directory-table.tsx` take a `total` prop and show `directoryCount(rows.length, total)` where the count is now; in `app/(app)/people/page.tsx` pass `rows` and `total`. Change nothing else: no new address parameter, no button, no new file but the test. Done when `npm test`, `npm run lint` and `npm run build` pass, and with `npm run dev` as Sara the directory shows 100 rows and "Showing the first 100 of 147 people. Search to find others." (quickstart.md section 3, "Sara", line 17), a search for "arj" shows a plain count, and "zzzz" still shows "No people match your search".
- [ ] T072 **Stopped; replaced by T074 (amendment B12). Do not run or tick.** It ran once (`delivery/t072-live-builder.md`): `/people` had one load of 2588 ms, steps 3a and 4 were not run, and the owner then asked for a different directory. Its text, kept for the record: After the coordinator has released the hotfix to the live site (`hotfix/directory-speed` into `main` and `develop`; the agent does not merge), do quickstart.md section 4 on the live URL, all steps: `/api/status` shows the new version; `npm run db:seed -- --size 500`; open the app once; `npm run measure -- --url <live URL>`, every address under 2 seconds on every load (SC-008); step 3a, the cap at 497 people (FR-001); time "Priya" line 1 in a browser, under 10 seconds (SC-001); then `npm run db:seed`. Each seed follows the 3-minute rule (B8). Report each step as pass or fail, with the median and slowest time for `/people`. If `/people` is still 2 seconds or more on any load, stop and report; change no code. This task finishes what T065 could not: tick T065 too when it passes.
- [ ] T073 [US1] Make the directory search-first (amendment B12; spec FR-001 and US1 scenarios 1, 7 and 8; `contracts/routes.md` "Directory", every text and state; `contracts/changes.md` §4; research.md 6, "A search-first directory"). On `hotfix/directory-search-first`. Not `[Rule]`: it adds one read behind the existing `employee.list` grant and changes screen text and one page; it changes no permission, guard, domain rule or write, and `lib/domain/directory-query.ts` is not touched. Tests first. (1) In `components/people/text.test.ts`: change the `directoryCount` cases to `(1, 1)` → "1 person"; `(42, 42)` → "42 people"; `(50, 50)` → "50 people"; `(50, 51)` → "Showing the first 50 of 51 people. Add more to your search to narrow it down."; `(50, 109)` → "Showing the first 50 of 109 people. Add more to your search to narrow it down."; and add failing cases for a new `worksHere(n)`: `1` → "1 person works here"; `147` → "147 people work here". (2) In `lib/data/people.test.ts`: change the `listDirectory` case so the query's values hold 50; add failing tests for `listDepartmentCounts(grant)`, as listed under "Required tests for `listDepartmentCounts`" in `contracts/changes.md` §4. Run `npm test` and see the new and changed cases fail. Then: (a) in `lib/data/people.ts` set `DIRECTORY_LIMIT = 50` and add `listDepartmentCounts`, one grouped query, with `assertGrant(grant, 'employee.list')` first; (b) in `components/people/text.ts` change `directoryCount`'s sentence, add `worksHere` beside `peopleCount`, and add `browseHeading: "Browse by department"` to `DIRECTORY_TEXT`; (c) create `components/people/department-list.tsx`, a server component of Astryx parts only, with no `"use client"` and no import from `lib/data` or `lib/auth`: it takes `departments: { id, name, count }[]`; with a sum of 0 it shows the `DIRECTORY_TEXT.empty` empty state alone; otherwise the `worksHere(sum)` line, the heading 2, and a list with, for each department, a link to `/people?department=<id>` and `peopleCount(count)` beside it; (d) in `app/(app)/people/page.tsx`, after `parseDirectoryQuery`: when `query.isFiltered` is false, call `listDepartmentCounts(listGate.grant)` and show `DepartmentList`, and do not call `listDirectory`; when true, call `listDirectory` and show `DirectoryTable` as now. The two guard calls, the heading, the "Add employee" button and `DirectoryFilters` stay as they are; (e) in `components/people/directory-table.tsx` drop the empty-company branch and the `isFiltered` prop, since the table now shows only with a search or filter: no rows always gives "No people match your search" and "Clear search"; (f) in `scripts/measure.ts` add `/people?department=<id>` for the department with the most people, found from the `generateCompany()` call already there (research.md 11). Change nothing else: no new address parameter, no button, no migration, no change to `loading.tsx`, `error.tsx`, `directory-filters.tsx` or `directory-query.ts`. Before the browser check, run the `better-interface` skill on the opening view (reading order, heading levels, link names, keyboard use, contrast) and fix what it finds inside these files. Done when `npm test`, `npm run lint` and `npm run build` pass, and with `npm run dev` the "Sara" lines 1 to 9 and 18 of quickstart.md section 3 pass (the opening view with 147 and the six department numbers; a department link; a search; "zzzz"; the 50-row line for "a"), and the opening view reads the same as Priya and as Arjun apart from Priya's "Add employee" button. If a number on the screen differs from the quickstart's, stop and report; do not change the seed.
- [ ] T074 After the coordinator has released the hotfix to the live site (`hotfix/directory-search-first` into `main` and `develop`; the agent does not merge), do quickstart.md section 4 on the live URL, all steps: `/api/status` shows the new version; `npm run db:seed -- --size 500`; open the app once; `npm run measure -- --url <live URL>`, every address under 2 seconds on every load (SC-008); step 3a, the two views at 497 people (FR-001); step 4, the timed search from the browser's own page timings, three rounds, each under 10 seconds (SC-001); then `npm run db:seed`. Each seed follows the 3-minute rule (B8). Report each step as pass or fail, with the median and slowest time for `/people`, `/people?q=an` and `/people?department=<id>`, and every number from step 4. If any address has a load of 2 seconds or more, run the measure once more and report both runs, then stop: say which addresses were slow in each run and whether they read employees. Change no code. Always reseed before stopping. This task replaces T072 and finishes what T065 could not: tick T065 too when it passes.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first. It needs phase 1 of the PRD to be built.
- **Foundational (Phase 2)**: needs Setup. Blocks every story.
- **US1 (Phase 3)**: needs Foundational.
- **US2 (Phase 4)**: needs Foundational (T067 above all: no per-person read before grants carry their target) and T022 (`lib/data/people.ts` exists). Links from US1.
- **US3 (Phase 5)**: needs US1 (directory page, for the button) and US2 (profile, to land on).
- **US4 (Phase 6)**: needs US3 (`employee-form.tsx`, `actions.ts`, `people-decisions.ts`).
- **US5 (Phase 7)**: needs US2 and US3's files. Can run beside US4 only if one agent owns
  `people-decisions.ts`, `people-changes.ts`, `actions.ts` and the profile page at a time.
- **US6 (Phase 8)**: the same as US5.
- **Polish (Phase 9)**: needs all six stories.

Stories share four files (`people-decisions.ts`, `people-changes.ts`, `actions.ts`, the profile
page). Build them in order: US1 → US2 → US3 → US4 → US5 → US6.

### Order inside the phases

- Setup: T001, then T002.
- Foundational, three lines in parallel after T001:
  - permissions and guard: T003 → T004 → T005 → T006 → T066 → T067;
  - saving: T007 → T008 → T009 → T010 → T011;
  - rules: T012 → T013, then T014 → T015, T016 → T017 and T018 → T019 in parallel.
- US1: T020 → T021; T022 and T023 in parallel with those; then T024 → T025.
- US2: T026 and T027 in parallel → T028 → T029.
- US3: T030 → T031 → T032 → T033; T034 and T035 in parallel with those; then T036 → T037 → T038 → T068.
- US4: T039 → T040 → T041 → T042 → T043 → T044 → T045.
- US5: T046 → T047 → T048 → T049 → T050 → T051 → T052.
- US6: T053 → T054 → T055 → T056.
- Polish: T057, T058 and T059 in parallel → T060 → T061 → T062 → T069 → T070 → T063 → T064 (owner) → T065.
- Hotfix (amendment B11), after 0.2.0 is live: T071 → the coordinator releases the hotfix → T072 (stopped).
- Hotfix (amendment B12), on `hotfix/directory-search-first`: T073 → the coordinator releases the hotfix → T074.

### Test-first pairs (the test task must fail before its partner starts)

T003 → T004 · T005 → T006 · T007 → T008 · T009 → T010 · T012 → T013 · T014 → T015 ·
T016 → T017 · T018 → T019 · T020 → T021 · T030 → T031 · T032 → T033 · T039 → T040 ·
T041 → T042 · T046 → T047 · T048 → T049 · T053 → T054 · T066 → T067

T011 is a test of the codebase itself; its proof is the temporary bad file.

T028 (the profile page) is `[Rule]` because it decides which personal fields are loaded. It has no
unit test of its own: it only calls the guard and passes each grant to its data function. Its
check is the guard-coverage test from 001, the browser task T029 and the permission review (T060).

Three `[Rule]` tasks write server actions and have no unit test of their own: T036, T043 and
T050 (T054 adds the fourth action beside its tested code). An action only calls the guard and a
tested change function. Their check is the guard-coverage test from 001 (every `actions.ts` calls
`authorize(`), the typed-address lines in the browser tasks, and the permission review (T060).

### `[Rule]` tasks (Opus)

T003 to T021, T028, T030, T031, T032, T033, T036, T039, T040, T041, T042, T043, T046, T047, T048, T049,
T050, T053, T054, T060, T061, T062, T066, T067, T069, T070

---

## Parallel Example: Foundational

```bash
# After T001, start these together (different files):
Task: "T003 [Rule] Failing permission rows in lib/domain/permissions.test.ts"
Task: "T007 [Rule] Failing diffFields tests in lib/domain/change-log.test.ts"
Task: "T012 [Rule] Failing date tests in lib/domain/dates.test.ts"
Task: "T002 Screen text in components/people/text.ts"
```

## Parallel Example: User Story 1

```bash
Task: "T020 [Rule] Failing parseDirectoryQuery tests in lib/domain/directory-query.test.ts"
Task: "T022 listDepartments and listDirectory in lib/data/people.ts"
Task: "T023 Directory components in components/people/"
```

---

## Implementation Strategy

1. Setup and Foundational. Stop at the checkpoint: `npm test` green, nothing on screen changed.
2. US1, then US2: a read-only directory. Safe to show.
3. US3: the first write. Check the log row and the checklist copy before going on.
4. US4, US5: the phase 2 exit criteria ("add, edit, exit and search work").
5. US6, then Polish, then the owner releases (T064) and the live checks run (T065).

PRD phase 2 is done when T065 passes on the live URL. T074 is the run that can tick it.

## Requirement Coverage

| Requirement | Tasks | Checked by |
|---|---|---|
| FR-001, FR-002 Directory and rows; the opening view with department numbers; at most 50 rows with a search or filter, with the number that match (B12, which replaces B11) | T022, T023, T024, T025, T071, T073, T074 | test + browser |
| FR-003, FR-004 Search and filters | T020, T021, T022, T024, T025 | test + browser |
| FR-005 Exited hidden by default | T020, T021, T022, T025 | test + browser |
| FR-006 Directory states | T023, T024, T059, T073 | browser + review |
| FR-007, FR-008 Profile and links | T026, T027, T028, T029 | browser |
| FR-009 Contact visibility | T003, T004, T066, T067, T026, T028, T029, T060 | test + browser + review |
| FR-010, FR-011 Working or On leave | T003, T004, T026, T028, T029 | test + browser |
| FR-012 Add with required fields | T018, T019, T030 to T038 | test + browser |
| FR-013 Unique, valid email | T018, T019, T030, T032, T038 | test + browser |
| FR-014 Onboarding and checklist copy | T016, T017, T030 to T033, T038 | test + database |
| FR-014a No checklist screens | – (nothing built); T063 | walkthrough |
| FR-015 Department from the list | T022, T035, T037 | browser |
| FR-016 Edit | T039 to T045 | test + browser |
| FR-017 Status not editable | T039, T040, T044 | test + browser |
| FR-018 Exited is read-only | T039, T040, T044, T052 | test + browser |
| FR-019 Exit with confirmation | T046 to T052 | test + browser |
| FR-020 Exit date is today | T046, T047, T050, T052 | test + browser |
| FR-021 No exit with reports | T014, T015, T046, T047, T051, T052 | test + browser |
| FR-022 Exit changes nothing else | T048, T049 | test |
| FR-023, FR-024 Own manager, loops | T014, T015, T039, T040, T045 | test + browser |
| FR-025 Who can be a manager; role change | T014, T015, T030, T034, T039, T045 | test + browser |
| FR-026 Rule tests first | T012, T014, T016, T030, T039, T046 | test |
| FR-027 Own contact edit | T053, T054, T055, T056 | test + browser |
| FR-028 Nobody else changes a record | T003, T004, T066, T067, T053, T056, T060 | test + browser + review |
| FR-029 One server-side check | T004, T006, T066, T067, T024, T028, T036, T043, T050, T054 | 001 guard-coverage test + review |
| FR-030 Permission table | T003, T004 | test |
| FR-031 Hidden buttons, refused anyway | T037, T044, T051, T055, T025 to T056 browser tasks | browser |
| FR-032 Permission tests first | T003 | test |
| FR-033 One log row per change | T009, T010, T032, T041, T048, T053, T062 | test + database |
| FR-034 Change and log together; one shared way | T009, T010, T011, T062 | test |
| FR-035 No row for refused or unchanged | T009, T032, T041, T048, T053, T062 | test + database |
| FR-036 Only changed fields | T007, T008, T030, T039, T046, T062 | test + database |
| FR-037 No log screen | – (nothing built) | walkthrough |
| FR-038 Server checks input | T018, T019, T030, T039 | test |
| FR-039 Form errors keep input | T035, T055, T038, T059 | browser + review |
| Error state on the four form pages (Principle VIII; `contracts/routes.md`) | T068, T059 | browser + review |
| A query that hangs ends in the error state (Principle VIII; `research.md` 10) | T069 | test |
| Pages do not hang on the pooler (SC-008, SC-009; `research.md` 10) | T070, T065 | test + browser + script |
| FR-040 No salary or ID numbers | T035 (fields from the contract only), T060 | review |
| FR-041 Browser tab titles | T024, T028, T037, T044, T051, T055, T059 | browser + review |
| SC-001 Find in under 10 seconds | T029, T065, T074 | browser page timings, on the live URL |
| SC-002 Works on the live URL | T065 | browser |
| SC-003 Add in under 1 minute | T038 | browser, timed |
| SC-004 Permission answers tested | T003, T004 | test |
| SC-005 Rules tested both sides | T014, T016, T030, T039, T046 | test |
| SC-006 Log count equals changes | T062 | database |
| SC-007 HR-only actions refused | T038, T045, T052, T056, T065 | browser |
| SC-008 Under 2 seconds at 500 | T057, T065, T071, T073, T074 | script, on the live URL |
| SC-009 No crash on refusal | T025, T029, T063, T068 | browser |

Constitution checks with no FR of their own: tests first (the pairs above), one guard (001's
guard-coverage test, T060), no write outside `saveChange` (T011, T062), plain language and UI
review (T058, T059), and the pre-release reviews (T060, T061).

## Notes

- **Owner step**: T064 (merge, release, deploy). The agent stops and asks.
- **No migration, no database function, no new package, no new variable.** If a task seems to
  need one, stop and report.
- **One database** for the laptop and the live site (001 amendment A5). There are no "live"
  scripts or settings. With no migration, phase 2 can't break the code already live (001 log, Y1).
- **001 CR9 and CR9b** (PUBLIC may run new database functions): the fix would land in phase 2's
  first migration if phase 2 added a database function. It adds none, so the fix stays with phase
  3's first migration (plan.md, Open Points 8).
- **Phase 1 code changed by this phase**, and only this: `lib/types.ts` (five action names),
  `lib/domain/permissions.ts` and its test (five rules), `lib/domain/dates.ts` and its test (two
  functions), `lib/auth/guard.ts`, its test and `lib/auth/grant.type-test.ts` (`employeeTarget`, grants that carry their target, `grantedEmployeeId`), `lib/data/employees.ts`
  (`getEmployeeFacts`), `app/(app)/people/page.tsx` (the directory), `scripts/measure.ts` (new
  addresses).
- **Not built here**: a department screen, checklist screens, the log screen, a team move, undo
  for exit, paging, "Show more", search as you type, a list of everyone at once (B12). Put ideas in `specs/002-people/delivery/parking-lot.md`.
