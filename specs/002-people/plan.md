# Implementation Plan: People (Phase 2)

**Branch**: `feature/002-people` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/002-people/spec.md`
**Planned on**: Claude Fable 5.2 (`claude-fable-5-2`), as the constitution requires.

## Summary

Phase 2 turns the People placeholder into a working directory. Anyone signed in can search it and
open a profile. HR can add, edit and exit an employee. Everyone can edit their own phone and
emergency contact. These are the first screens that change data, so this phase also adds the one
way to save: a helper that writes a change and its activity log row together.

The main design choices (details in [research.md](./research.md)):

- Five new `can()` actions cover the new reads and the own-contact edit. The three HR actions from
  phase 1 are used as they are.
- The guard gains `employeeTarget(id)`, which loads "whose record" and "who is their manager".
  `authorize()` keeps its arguments and result.
- A grant now carries its target. Data functions about one person take no id; they read it from
  the grant. So a grant for one person can't reach another (research 2a).
- `saveChange()` is the only code that opens a transaction. Writes need a handle only it can make,
  so no write can skip the log.
- The reporting, exit and checklist-copy rules are pure functions, tested first. One pure "decide"
  function per change puts them together, so the code that writes stays thin.
- People changes take one lock, so the rules are checked against the data at the moment of saving.
- Search and filters are a plain form in the address. Forms keep what was typed.
- No table, column, migration, database function or new dependency.
- One database serves the laptop and the live site (001 amendment A5). Phase 2 changes nothing in
  it but rows, so the code already live keeps working while phase 2 is built (research 10).

## Technical Context

**Language/Version**: TypeScript 5 in strict mode, on Node.js 22 (unchanged)
**Primary Dependencies**: Next.js 16 (App Router), React 19, Astryx, Tailwind for spacing only,
`postgres` (postgres.js). No new package
**Storage**: Supabase Postgres through `lib/data/` only. One project, `peoplehub-dev`: the laptop
and the live site use the same database (001 amendment A5). No migration and no database function
in this phase
**Testing**: Vitest (`npm test`) for rules, `can()`, the guard and `saveChange`; `npm run measure`
for speed; a browser walkthrough per role ([quickstart.md](./quickstart.md))
**Target Platform**: the Render web service from phase 1
**Project Type**: web application: one Next.js app
**Performance Goals**: directory and profile under 2 seconds with 500 employees (SC-008). The
directory's opening view draws no table, and a search or filter draws at most 50 rows (amendment
B12, research 6)
**Constraints**: every read and write passes `can()` through the guard; every write goes through
`saveChange()`; no secret reaches the browser; nine tables
**Scale/Scope**: 5 new addresses and 1 changed, 4 server actions, 5 new permission actions (17 in
all), 6 new rule files, 0 schema changes

**Depends on**: `specs/001-foundation` as built and merged into this branch (commit 08603c7).
Phase 2 uses its guard in `lib/auth/guard.ts` (`authorize`, `requireUser`, `getCurrentUser`,
`assertGrant`, `Grant`), `can()` in `lib/domain/permissions.ts`, `UUID_PATTERN` in
`lib/domain/sign-in.ts`, the lazy `sql` client in `lib/data/db.ts`, `getConfig()` in
`lib/config.ts`, the shell, `<NoAccess />` in `components/no-access.tsx`, `todayInZone` in
`lib/domain/dates.ts`, the seed (`lib/seed/generate.ts`, `scripts/seed.ts`) and
`scripts/measure.ts`. 001's tasks T001 to T053 are done.

**What 001 already does, and phase 2 must keep** (001 tasks T050 and T051; research 2a and 12):

- A grant is frozen and its fields are `readonly`. `getCurrentUser()` returns a frozen copy.
- `assertGrant` accepts only a grant that `authorize()` made (a `WeakSet` in `guard.ts`). A cast
  or a copy is refused, in tests too.
- The lint rule `peoplehub/database-boundary`: only `lib/data/` may import `lib/data/db.ts`, and
  only `lib/data/db.ts` may import `postgres`, type imports included.
- `tests/guard-coverage.test.ts`: every `page.tsx`, `route.ts` and `actions.ts` calls `authorize(`
  or `requireUser(`; `"use server"` appears only in `app/**/actions.ts`; `/people/page.tsx` still
  calls `authorize('section.view', …)` for `people`.
- `tests/no-public-env.test.ts`: no file under `components/`, and no `"use client"` file, imports
  from `lib/data` or `lib/auth`, not even a type.
- `verifySession` refuses an id that is not a UUID.
- `TABLES` in `lib/seed/generate.ts` lists the nine tables. The seed and `db:check` use it. Phase 2
  adds no table, so it does not change.

One thing phase 2 adds to 001's database client:

- The app's database client gives up on any query after 10 seconds (`query_timeout: 10` in
  `lib/data/db.ts`; amendment B9, task T069). The page then shows its error screen and "Try
  again", and the connection is replaced. No app query should take more than a fraction of a
  second, and SC-008 allows a whole page 2 seconds. The seed and the other scripts make their
  own connections and have no such limit.
- The app's database client sends one query at a time on each connection (`max_pipeline: 1` in
  `lib/data/db.ts`; amendment B10, task T070). Supabase's pooler on port 6543 hangs when several
  queries are sent on one connection before their answers come back; that was the cause of the
  hung pages (`research.md` 10). The 10-second limit stays as the backstop.

No item is marked NEEDS CLARIFICATION. The spec's Clarifications session settled all five
questions.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before design | After design | How this plan meets it |
|---|---|---|---|
| I. Spec-Driven Development | Pass | Pass | Spec clarified. PRD IDs ER-1 to ER-4 named. Every FR and SC is mapped below. This plan writes no app code |
| II. Server-Enforced Permissions | Pass | Pass | Five new actions in the one `can()`. Every page and action calls the guard. Data functions demand grants. Buttons are hidden by the same guard answers (`contracts/permissions.md`) |
| III. Test-First Business Rules | Pass | Pass | Reporting loops, exit rules, role change, checklist copy, the log diff and input checks are pure, with tests written first (`contracts/changes.md` §3) |
| IV. Data Integrity by Design | Pass | Pass | The add copies the template tasks in the same transaction. Unique email and "not own manager" stay enforced by the database. Dates are calendar dates. Input is checked on the server |
| V. Every Change Is Audited | Pass | Pass | `saveChange()` writes the change and one `activity_log` row together. A type and a test stop any write from skipping it (research 3) |
| VI. Rules as Data | Pass | Pass | Departments, the template tasks and the time zone are read as data. The code never assumes 8 tasks or 6 departments |
| VII. Grounded, Read-Only AI | Pass (not in this phase) | Pass | Nothing here touches the assistant |
| VIII. Plain Language, Usable Screens | Pass | Pass | Screen text is fixed in `contracts/routes.md`. Each data screen lists loading, empty, error and no-results states. Tasks include a `plain-language` pass and a `better-interface` review |
| IX. Ship Whole Phases | Pass | Pass | This is PRD phase 2, shipped as `release/0.2.0`. It copies checklist tasks (OB-1's data step, by the owner's decision in Clarifications) but builds no phase 4 screen |

**Technology constraints**: no new table, package, variable, migration or database function. Nine
tables. One database for the laptop and the live site. Render deploys `main`.

**Result**: all gates pass, before and after design. One point is recorded in Complexity Tracking.

## Requirement Map

| Requirement | Covered by |
|---|---|
| FR-001 to FR-006 Directory | `contracts/routes.md` (Directory); research 6; `listDirectory` (`contracts/changes.md` §4) |
| FR-007, FR-008 Profile | `contracts/routes.md` (Profile); `getProfile` |
| FR-009 Contact visibility | `contracts/permissions.md` (`employee.view_contact`); `getContact` |
| FR-010, FR-011 Working or On leave | `contracts/permissions.md` (`employee.view_team_today`); research 9; `listReportsOnLeave` |
| FR-012, FR-013 Add, unique email | `contracts/changes.md` §2 (`addEmployee`); data-model (field rules) |
| FR-014, FR-014a Onboarding status and checklist copy | `contracts/changes.md` §2 and §3 (`buildChecklist`); data-model (`onboarding_tasks`) |
| FR-015 Department from the list | `contracts/routes.md` (Add); `listDepartments`; no department screen |
| FR-016, FR-017, FR-018 Edit | `contracts/changes.md` §2 (`editEmployee`); `contracts/routes.md` (Edit) |
| FR-019 to FR-022 Exit | `contracts/changes.md` §2 (`exitEmployee`); research 8; `contracts/routes.md` (Confirm exit) |
| FR-023, FR-024, FR-025 Reporting rules | `contracts/changes.md` §3 (`reporting.ts`); research 4 |
| FR-026 Rule tests first | `contracts/changes.md` §3 (required tests) |
| FR-027, FR-028 Own contact only | `contracts/permissions.md` (`employee.edit_own_contact`); `editOwnContact` |
| FR-029 One server-side check | research 1, 2 and 2a; `contracts/routes.md` (guard calls); `contracts/changes.md` §5 |
| FR-030 Permission table | `contracts/permissions.md` |
| FR-031 Hidden buttons, refused anyway | `contracts/permissions.md` (which screen asks); `contracts/routes.md` (Actions) |
| FR-032 Permission tests first | `contracts/permissions.md` (required tests) |
| FR-033 to FR-036 Log entry | research 3; `contracts/changes.md` §1; data-model (`activity_log`) |
| FR-037 No log screen | nothing built; `/activity-log` stays a placeholder |
| FR-038 Server checks input | `contracts/changes.md` §3 (`employee-input.ts`); data-model (field rules) |
| FR-039 Form errors | research 7; `contracts/routes.md` (Forms, Messages) |
| FR-040 No salary or ID numbers | data-model (no new column); no such field on any form |
| FR-041 Browser tab titles | `contracts/routes.md` (Browser tab titles) |
| SC-001 Find in under 10 seconds | Directory search, then profile; quickstart |
| SC-002 Add, edit, exit, search on live | quickstart (live checks) |
| SC-003 Add in under 1 minute | Seven fields on one form; quickstart |
| SC-004 Permission answers tested | `contracts/permissions.md` (required tests); 001 completeness test |
| SC-005 Rules tested on both sides | `contracts/changes.md` §3 |
| SC-006 One log entry per change | `saveChange` tests; write-coverage test; quickstart (log count) |
| SC-007 HR-only actions refused | quickstart (Arjun and Sara, buttons and typed addresses) |
| SC-008 Under 2 seconds at 500 | research 11 (`npm run measure`) |
| SC-009 No crash on refusal | `contracts/routes.md` (states); quickstart |

**PRD IDs**:

| PRD ID | What phase 2 does | What is left |
|---|---|---|
| ER-1 | Add, edit, exit, with the seven required fields | – |
| ER-2 | Search by name or email; filter by department and status | – |
| ER-3 | Profile; today's status for managers; own contact edit | – |
| ER-4 | Own manager, loops and exit with reports, as tested rules | – |
| OB-1 | Copies the template tasks when HR adds an employee | Showing the checklist (phase 4) |
| DA-2 | Writes a log row for every change | The log screen and filters (phase 4) |

## Project Structure

### Documentation (this feature)

```text
specs/002-people/
├── plan.md              # This file
├── research.md          # Decisions and reasons
├── data-model.md        # How phase 2 reads and writes the tables
├── quickstart.md        # Checks and the walkthrough per role
├── contracts/
│   ├── permissions.md   # The five new can() actions and their tests
│   ├── changes.md       # saveChange, the change functions, the pure rules
│   └── routes.md        # Addresses, guard calls, screen text
├── checklists/requirements.md
├── delivery/            # Reports
└── tasks.md             # Made by /speckit-tasks
```

### Source Code (repository root)

New files are marked `+`. Changed files are marked `~`. Everything else is from phase 1.

```text
app/(app)/people/
├── page.tsx                  ~ Directory (was the placeholder)
├── loading.tsx               + Directory skeleton
├── error.tsx                 + "We can't load the directory."
├── actions.ts                + The four server actions
├── new/
│   ├── page.tsx              + Add employee
│   └── error.tsx             + "Something went wrong" (the phase 1 error screen; B5)
└── [id]/
    ├── page.tsx              + Profile
    ├── loading.tsx           + Profile skeleton
    ├── error.tsx             + "We can't load this profile."
    ├── edit/
    │   ├── page.tsx          + Edit employee
    │   └── error.tsx         + "Something went wrong" (B5)
    ├── exit/
    │   ├── page.tsx          + Confirm exit
    │   └── error.tsx         + "Something went wrong" (B5)
    └── contact/
        ├── page.tsx          + Edit my contact details
        └── error.tsx         + "Something went wrong" (B5)

components/people/
├── text.ts                   + Labels, messages and notices from contracts/routes.md
├── directory-filters.tsx     + The search form (plain GET form; client component, B3)
├── directory-table.tsx       + The table and its empty states
├── department-list.tsx       + The opening view: "<n> people work here" and "Browse by department" (amendment B12)
├── status-badge.tsx          + Status label as a badge
├── profile.tsx               + Job details, contact details, direct reports
├── employee-form.tsx         + Add and edit form (client component)
├── contact-form.tsx          + Own contact form (client component)
└── exit-confirm.tsx          + Exit confirmation (client component)

lib/
├── types.ts                  ~ Five new actions in ACTIONS
├── domain/
│   ├── permissions.ts        ~ Five new rules (+ its test file)
│   ├── dates.ts              ~ isCalendarDate, addDays (+ its test file)
│   ├── reporting.ts          + checkManager, checkRoleChange, checkExit (+ test)
│   ├── onboarding-copy.ts    + buildChecklist (+ test)
│   ├── change-log.ts         + diffFields (+ test)
│   ├── employee-input.ts     + checkEmployeeInput, checkContactInput (+ test)
│   ├── people-decisions.ts   + decideAdd, decideEdit, decideExit, decideOwnContact (+ test)
│   └── directory-query.ts    + parseDirectoryQuery: trims and checks q, department, status (+ test)
├── auth/
│   ├── guard.ts              ~ employeeTarget(), grants carry a target, grantedEmployeeId() (+ its test file)
│   └── grant.type-test.ts    ~ The type check now includes the target
└── data/
    ├── employees.ts          ~ getEmployeeFacts() (grant-free, guard only)
    ├── write.ts              + saveChange(), WriteTx (+ test)
    ├── people.ts             + The read functions (+ test: the directory's cap, now 50, and its total; amendment B12: listDepartmentCounts)
    └── people-changes.ts     + addEmployee, editEmployee, exitEmployee, editOwnContact (+ test)

tests/
├── helpers/fake-tx.ts        + A fake transaction for the write tests (imports neither lib/data/db nor postgres)
├── target-source.test.ts     + No hand-made employee target; no id argument on per-person data functions
└── write-coverage.test.ts    + No transaction or write outside saveChange

scripts/
└── measure.ts                ~ The new addresses
```

**Structure Decision**: the phase 1 layout, unchanged. New code goes under `app/(app)/people/`,
`components/people/`, `lib/domain/` and `lib/data/`, as the 001 plan said later phases would.

## Complexity Tracking

No constitution violation. Three points are recorded so nobody is surprised:

| Point | Why it is needed | Simpler choice turned down |
|---|---|---|
| A fourth grant-free read, `getEmployeeFacts()`. 001 research 3 lists three and calls the list fixed | `can()` needs the target's manager before any grant exists. 001 research 2 already says the guard loads those ids. It returns two ids, and only the guard calls it | Authorising with a made-up target first: it would be right only for actions that ignore the manager |
| Phase 2 writes `onboarding_tasks` rows, a phase 4 table | The owner chose this in Clarifications, following Principle IV ("copy onboarding tasks when HR adds an employee") | Leaving new hires with no checklist until phase 4, then fixing them up |
| Exit clears `demo_login_order` and `demo_login_note` | The database refuses an Exited person on the sign-in list (001 data-model §2) | Refusing to exit a sign-in user: the PRD has no such rule |

## Open Points for the Owner

1. **001 research 3 should say four grant-free reads, not three.** This plan adds
   `getEmployeeFacts()` for the guard. I may not edit `specs/001-foundation`. Please ask planner1
   to add one line there, so the two documents agree.
2. **The 001 guard-coverage test keeps working as written.** Every new page and action calls
   `authorize(`. The four server actions are in `app/(app)/people/actions.ts`, the only kind of
   file where that test allows `"use server"`. No change to that test is planned.
3. **`CLAUDE.md`**: done. It points at `specs/002-people/plan.md` (commit ecf2768).
4. **Exiting a sign-in user removes them from the sign-in list** until the sample data is
   reloaded. If Priya and the other HR admin are both exited, nobody can undo it from the app;
   `npm run db:seed` restores everything. This follows the spec (Edge Cases). With one database,
   the live site's sign-in list loses that person too, until the reload.
5. **"Fail together" is proved by a unit test with a fake transaction, plus Postgres's own
   guarantee.** There is no automated test against a real database for a half-failed save. Say if
   you want one; it would need a script that writes to the one database, which the live site also
   uses.
6. **Phase 4 note.** People added from phase 2 on already have their checklist. Phase 4 must not
   copy it again.
7. **Local checks change what the live site shows.** There is one database (001 amendment A5). The
   walkthrough, the speed run at 500 people and every `npm run db:seed` change the live site's
   data at once. Each check ends with `npm run db:seed`, which puts back the 150 sample people and
   empties the activity log. This is how 001's own checks work (001 quickstart section 8).
8. **Database functions (001 CR9 and CR9b).** 001's review found that a new database function
   would start with the EXECUTE right for PUBLIC. The fix (revoke that right by default, and widen
   the `db:check` line) is routed to phase 3's first migration (001 log, 2026-12-04 02:38). The
   rule for this plan: if phase 2 added a database function, the fix would have to land in phase
   2's first migration instead. **Phase 2 adds no database function and no migration, so the fix
   stays with phase 3.** `pg_advisory_xact_lock` and `gen_random_uuid` are built into Postgres;
   phase 2 calls them and creates nothing. If a task ever seems to need a migration or a function,
   the builder stops and reports.
9. **Browser tab titles**: decided. 001 amendment A7 gave every page a tab title after this plan
   was first written. The coordinator added FR-041 to the spec (2026-12-04), and
   `contracts/routes.md` lists the titles for the new pages, by 001's rule (the heading, then
   " · PeopleHub"). It adds no new wording.
10. **The directory shows at most 100 people** (amendment B11; owner's decision, 2026-12-04). At
    497 rows the live page took 2.4 seconds, over SC-008's 2. The cut is in the one query, with
    the number that match; search and filters still reach everyone; no paging and no "Show
    more". With the 150 sample people the default list holds 147, so the demo shows the line
    "Showing the first 100 of 147 people. Search to find others." T071 builds it; T072 measures
    it on the live URL. *Replaced by point 11.*
11. **The directory is search-first** (amendment B12; owner's direction and coordinator's
    decision, 2026-12-04). The owner saw the 100 rows and said nobody wants them. The page has
    two jobs: find a person, and see who is in a team. With no search and no filter it shows
    the search form, "<n> people work here" and "Browse by department", with no table. With a
    search or filter it shows at most 50 rows and, when more match, a line that says to add to
    the search. Same for every role; no new data, no new permission, no migration; the numbers
    come from one grouped query (research 6, "A search-first directory"). New files:
    `components/people/department-list.tsx` only. T073 builds it on
    `hotfix/directory-search-first`; T074 checks it on the live URL.
