# Research: People (Phase 2)

**Feature**: `specs/002-people` | **Date**: 2026-12-03

Phase 1 fixed the stack, the guard and the tables. This file records only what phase 2 must
decide. Each point has a decision, a reason, and what we turned down. "001" means
`specs/001-foundation`.

## 1. New permission actions

**Decision**: add five actions to `can()`. Keep the three HR actions from 001 as they are.

| Action | Target | Why a new action |
|---|---|---|
| `employee.list` | none | The directory (ER-2). Every signed-in person |
| `employee.view` | employee | A profile's job details, manager and direct reports (ER-3) |
| `employee.view_contact` | employee | Phone and emergency contact: self and HR only (Clarifications) |
| `employee.view_team_today` | employee | Working or On leave for a person's direct reports: HR for anyone's team, a Manager for their own team (ER-3) |
| `employee.edit_own_contact` | employee | Self only, any role (ER-3) |

The full table is in `contracts/permissions.md`. That makes 17 actions.

**Why**: 001's data functions demand a grant for a named action, so each kind of read needs its
own name. The 001 completeness test then forces a test row for every new action and role.

**Turned down**:
- *Reuse `section.view` `people` for the directory data.* A section grant would then open
  employee data, and the grant check in the data function would mean nothing.
- *Reuse `leave.view` for "On leave today".* `leave.view` lets an Employee see their own leave.
  Sara would then see her own status on Arjun's profile, and FR-030 says an Employee sees none.
- *One `employee.view` with a "fields" argument.* `can()` answers yes or no. A field list would be
  a second rule set hidden in an argument.

## 2. How a page gets the facts about a person

**Decision**: the guard gains one function, `employeeTarget(employeeId)`. It calls
`requireUser()` first. Then it returns `{ kind: 'employee', employeeId, managerId }`, or `null`
when the id is not a UUID or no such person exists. Pages and actions pass that target to the
existing `authorize(action, target)`. `authorize()` keeps its arguments and result shape. The
UUID check uses `UUID_PATTERN` from `lib/domain/sign-in.ts`, the same pattern 001's sign-in and
session token use; phase 2 writes no second pattern.

It reads through one new grant-free function in `lib/data/employees.ts`,
`getEmployeeFacts(id)`, which returns only `id` and `manager_id`.

**Why**: `can()` needs "whose record" and "who is their manager" before it can answer, and 001
says "the guard loads those two ids before it asks" (001 research 2). A data function that needs a
grant can't supply the facts the grant depends on. Because `requireUser()` runs first, a
signed-out visitor never learns whether an id exists.

**This extends 001's fixed list of grant-free reads.** 001 research 3 names three functions that
take no grant (the sign-in list, the session lookup and the database ping) and says "the list is
fixed". Phase 2 adds a fourth, `getEmployeeFacts()`. From phase 2 on, the list is these four and
no more. The 001 documents are not edited; this section is the record of the change (coordinator
decision, 2026-12-03, `delivery/log.md`).

Why a fourth is needed, and why it is safe:

- A grant comes from `can()`. For a person, `can()` must first know whose record it is and who
  their manager is. So the read that supplies those two facts can't itself ask for a grant.
- 001 research 2 already says "the guard loads those two ids before it asks". 001 had no page
  about one person, so it never needed the function. Phase 2 has the first such pages.
- It returns only `id` and `manager_id`. No name, email, status or contact detail.
- Only `lib/auth/guard.ts` may call it, and only after `requireUser()`. The permission review
  (T060) checks that no other file imports it.

**Turned down**:
- *Authorise with a made-up target, then load the real one.* It works only for actions that ignore
  the manager, and it invites a wrong check later.
- *A new `authorizeEmployee()` wrapper.* 001's guard-coverage test looks for the text
  `authorize(` (or `requireUser(`). Keeping the same call means that test still covers every new
  page.

## 2a. A grant carries its target

**Decision**: a grant now holds the target that `can()` said yes to, as well as the user and the
action. `authorize()` freezes the grant and its copy of the target. Data functions about one
person take no id: they call `grantedEmployeeId(grant, …actions)` and use the id inside the grant.
A target of kind `employee` is made only by `employeeTarget()`. The contract is in
`contracts/changes.md` §5.

**Why**: in phase 1 a grant named the action but not the target. The 001 builder's security review
asked about it (001 `delivery/batch-09-builder.md`, section 5, question 1), and phase 2 is where
it starts to matter: with a grant for her own contact details, a page bug could have read someone
else's. Now the wrong person can't be asked for, because there is no id argument to get wrong. The
coordinator decided on 2026-12-04 that this must be closed before any per-person read ships.

**What changes with it**: `employee.view_team_today` takes the profile person as its target ("may I
see this person's team's status?") instead of a hand-built target for one direct report. The
answers for each role are the same as before (FR-030). Without this, the page would still have to
write a `managerId` by hand, and `can()` would trust it.

**This changes phase 1 code**: `lib/auth/guard.ts` (`Grant`, `authorize`, one new function), its
tests and `lib/auth/grant.type-test.ts`. `authorize()` keeps its arguments and result shape, so
phase 1's pages do not change.

**What 001 has already closed** (001 task T050, after this section was first written): question 2
(a grant could be changed after it was made) and question 3 (a cast could forge a grant). The
grant is frozen, its fields are `readonly`, and `assertGrant` accepts only a grant object that
`authorize()` itself made, which it remembers in a `WeakSet`. Phase 2 keeps all of that and adds
to it: the target goes into the grant as a frozen copy, the new grant is still added to the
`WeakSet`, and `grantedEmployeeId` makes the same "made by `authorize()`" check before it returns
an id. So a forged or copied grant gets no person out of it.

**What this means for tests**: a cast grant no longer passes. Every test that needs a grant gets
a real one from `authorize()`, with the session and the employee lookup mocked the way
`lib/auth/guard.test.ts` does it.

**Not done here** (the same report, question 4): a grant kept after the request never expires.
That stays with code review and the permission review.

**Turned down**:
- *Keep the id argument and compare it with the grant inside each function.* It works, but every
  new function must remember the comparison. No argument is safer than a checked one.
- *Leave it to the permission review (the round 1 plan).* A review finds mistakes after they are
  written. The type stops them from being written.

## 3. One way to save: the change and its log entry together

**Decision**: one function, `saveChange(grant, work)` in `lib/data/write.ts`, is the only code
that opens a transaction.

- It opens a transaction and hands `work` a **write handle** (`WriteTx`, a branded type that only
  `write.ts` can make).
- `work` does its reads, rule checks and writes with that handle. It returns one of:
  `{ outcome: 'saved', result, log }`, `{ outcome: 'no_change', result }` or
  `{ outcome: 'refused', result }`.
- On `saved`, `saveChange` inserts the `activity_log` row with the same handle, with the actor
  taken from the grant, then commits. On `no_change` or `refused` it writes no log row and rolls
  back. If anything throws, including the log insert, everything rolls back.
- Every function that inserts or updates takes a `WriteTx`, never the shared `sql` client. So a
  write outside `saveChange` does not compile.
- `WriteTx` takes its shape from the `sql` client that `lib/data/db.ts` exports (the type of the
  handle `sql.begin` gives its callback). `write.ts` does not import `postgres`: 001's lint rule
  `peoplehub/database-boundary` lets only `lib/data/db.ts` do that, type imports included.

Three things stop a later phase from skipping the log:
1. The `WriteTx` type: no handle, no write (compile time).
2. `saved` can't be returned without a `log` value (compile time).
3. A test, `tests/write-coverage.test.ts`: it fails if any file except `lib/data/write.ts` calls
   `.begin(`, or if any file under `app/` or `lib/` writes with the shared client (an `insert`,
   `update` or `delete` inside a `` sql` `` template).

The contract is in `contracts/changes.md`.

**Why**: Principle V says no write path may skip the log, and the 001 plan promised this helper
for phase 2. Phases 3 and 4 will reuse it for approvals and task changes.

**Turned down**:
- *A database trigger that writes the log.* It can't know who acted without extra session
  settings, and it hides the rule in SQL, away from the tests.
- *Each action writes its own log row.* One forgotten line and a change goes unlogged.

## 4. Rules checked at the moment of saving

**Decision**: every people change runs inside `saveChange` and starts by taking one lock for
"people changes" (`pg_advisory_xact_lock` with a fixed key). It then reads what the rules need
through the write handle, runs the pure rules, and writes.

- The lock ends with the transaction, so it is safe with the pooler in transaction mode.
- For an add or an edit, it reads every employee's `id`, `manager_id`, `role`, `status` and
  `full_name` (500 small rows at most) and passes them to the pure rules.
- The unique email is checked in the rules for a clear message. The database's unique index stays
  as the backstop; error `23505` on that index maps to the same message.

**Why**: two HR admins saving at once could each pass the loop check and together make a loop. One
lock makes people changes happen one at a time. With 2 HR admins, nobody will notice the wait.

**Turned down**: *serializable transactions with retries* (more code for the same result);
*a recursive SQL query for loops* (the rule would live in SQL, not in the tested module).

## 5. The pure rules

**Decision**: new rule files in `lib/domain/`, each with its test file beside it, and one
addition to `dates.ts`. One more file, `people-decisions.ts`, has one pure function per change
(`decideAdd`, `decideEdit`, `decideExit`, `decideOwnContact`). Each takes the form input and a
snapshot of the data, and returns the errors or exactly what to write and log. The code that
talks to the database only loads, calls it, and writes the answer.

| File | Rules | PRD |
|---|---|---|
| `reporting.ts` | `checkManager` (own manager, loop of any length, manager must exist, not Exited, role Manager or HR Admin); `checkRoleChange` (no change to Employee while people report to them); `checkExit` (not already Exited; nobody reports to them) | ER-4, Clarifications |
| `onboarding-copy.ts` | `buildChecklist(templateTasks, joinDate)`: one copy per template task, same title, owner and order, due date = join date + offset | OB-1 (copy only), Principle IV |
| `change-log.ts` | `diffFields(before, after)`: only the fields that changed; `null` when nothing did | DA-2, FR-035, FR-036 |
| `dates.ts` (add) | `isCalendarDate(text)` and `addDays(date, n)` on `YYYY-MM-DD` text, with no time zone maths | §6 |

Input checks (required fields, email shape, lengths) are in `employee-input.ts`, also pure and
tested first. `directory-query.ts` cleans the three search values from the address. Exact inputs, outputs and required tests are in `contracts/changes.md`.

**Why**: Principle III. Loops and exit rules are named there. All of these need no database, so
their tests are fast and cover both sides of each boundary.

## 6. Search and filters

**Decision**: the directory is a server-rendered page. Search and filters are a plain form that
sends `q`, `department` and `status` in the address (`/people?q=arj&status=exited`).

- Search: trim the text; match `full_name` or `work_email` with a case-insensitive "contains".
  `%`, `_` and `\` in the text are escaped, so they match themselves.
- Status: empty means Onboarding and Active. Otherwise exactly one of the three.
- Department: empty means all. Otherwise one department id.
- Unknown filter values are treated as empty. The page never fails on a typed address.
- Order: by name, then by email.
- No paging. With a search or filter, the page shows a count ("42 people") and at most the
  first 50 matches by name. With neither, it shows no rows: the opening view (amendment B12,
  "A search-first directory" below).

The filter form, `components/people/directory-filters.tsx`, is a small client component
(amendment B3, coordinator ruling 2026-12-04 05:19). The Astryx text field and selects hold
their value in React state, so in a server component they could not be changed. It still submits
a plain GET form to `/people`, imports nothing from `lib/data` or `lib/auth`, and refills from
the address. The page, the table and the query stay on the server. The cost: the fields need
browser code to be changed; a typed or bookmarked address works without it.

**Turned down for the form**: plain `<input>` and `<select>` elements, which would break "Astryx
components only" (Principle VIII).

**Why**: a form with an address can be bookmarked, the Back button works, and the search itself
runs on the server. With 500 rows, a "contains" search needs no special index and takes a few
milliseconds. One page of 500 rows is well inside the 2-second target and `measure` checks it.

**Turned down**: *search as you type* (needs browser code and a debounce, for a gain nobody asked
for); *paging* (more screens and text, and HR finds people by search, not by page 7).

**A cap of 100 rows** (amendment B11; owner's decision, 002 log 2026-12-04 13:3x). *Replaced by
amendment B12, "A search-first directory" below. Kept here as the record of why.* The sentence
above, "One page of 500 rows is well inside the 2-second target", turned out wrong on the live
site: `/people` at 497 rows took 2.4 seconds at the median and 3.4 at the slowest (SC-008 asks
for under 2).

- *Cause* (`delivery/hotfix-directory-speed-builder.md`): not the query. The server spends 110 to
  130 ms of CPU drawing 497 rows of Astryx parts (2.2 MB of HTML), and the live server has about
  a tenth of a CPU, so that becomes seconds.
- *Decision*: `listDirectory` returns at most 100 rows and the number of people who match. The
  cut is in the database query (`limit`), with the total from the same query
  (`count(*) over ()`), so there is still one query and no row is read only to be thrown away.
  When more match, the count line says "Showing the first 100 of <n> people. Search to find
  others."
- *Why a cap fits*: the reason paging was turned down still holds. HR finds a person by search,
  and the search and filters still look at everyone. A list of 497 rows was never read to the
  end. A cap adds one line of text and no screen, address or button.
- *Why 100*: the sample company of 150 shows 147 people by default, so the line shows in the
  demo, and 100 rows measured at about 35% less CPU than 497. At the live server's speed that
  is expected to give about 0.6 to 0.8 seconds (an estimate; T072 measures it).
- *Still turned down*: *paging* and *"Show more"* (owner's decision: neither); *plain HTML rows
  in place of Astryx parts* (against Principle VIII, and expected to stay over 2 seconds at the
  slowest load); *a cap in the page after reading every row* (reads rows it never shows).
- The number 100 is written once, as `DIRECTORY_LIMIT` in `lib/data/people.ts`. It is a display
  limit of one read, not a business rule: it changes no permission, no saved data and no log.

**A search-first directory** (amendment B12; owner's direction and coordinator's decision, 002
log 2026-12-04 15:1x). It replaces the 100-row rule above.

- *What happened*: B11 made the median load faster (847 ms on the live site at 497 people), but
  the owner looked at the page and said: "no one really wants to see 100 people". The first 100
  names in A-to-Z order answer no question anyone brings to the page.
- *What the page is for*: two jobs. **Find a person**: you know a name or an email, so you
  search. **See who is in a team**: you choose a department. Both are inside ER-2 and both
  already had a control on the page. Nobody comes to read the whole company.
- *Decision*: with no search and no filter, the page shows the search form, "<n> people work
  here", and "Browse by department": each department with its number of people, as a link to
  that department's list. No table. With a search or any filter, it shows the matching rows as
  before, at most 50, and when more match: "Showing the first 50 of <n> people. Add more to
  your search to narrow it down."
- *Why this fits*: each job is one step from the opening view. The page opens with a few lines
  where it drew 100 table rows, so the most-opened address does the least work. The department
  numbers tell a newcomer how the company is made up, which a cut-off list never did.
- *Why 50*: a team is rarely larger, so a department list is usually whole. In the sample
  company of 150 no department is expected to pass 50, so the demo shows whole teams. At 500
  the big departments pass it, and the line tells you to add a name. A search that 50 people
  still match is too wide to scan, and the line says so. Fewer rows also means less drawing
  than B11's 100.
- *No new data, no new permission*: the numbers come from one grouped query over `departments`
  and `employees`, through the `employee.list` grant every role already has. Onboarding and
  Active only, the same people the default list showed (FR-005), so the numbers agree with what
  each link opens. The opening view runs two queries (the departments for the form, then the
  counts), the same number as before. The results view runs the same two it always did.
- *Which view*: decided by the address alone, with `isFiltered` from `parseDirectoryQuery`,
  which does not change. So `/people` is the opening view, any bookmarked search still works,
  and "Clear search" leads back to the opening view.
- *Turned down*:
  - *paging* and *"Show more"*: turned down twice already (above). They serve reading the whole
    company, which is neither job.
  - *keeping 100 rows*: the owner's words. It also drew the most on the address opened the most.
  - *the first rows under the department list, as a sample*: the same list nobody reads, only
    shorter.
  - *a box for each department with its people's names*: draws every person again.
  - *search as you type*: still turned down, for the reason above.
  - *numbers that include Exited people, or a status number*: a new thing to explain; the
    status filter already reaches Exited people.
  - *hiding departments with nobody*: a department that vanishes from the page looks like a
    fault. It shows "0 people".
- `DIRECTORY_LIMIT` becomes 50. It is still written once and is still a display limit, not a
  business rule.

## 7. Forms, errors and what the person typed

**Decision**: add, edit and own-contact are forms that post to server actions. Each form is one
small client component that uses React's `useActionState`. The action returns the field errors
and the typed values, and the form shows both. Exit is a separate confirmation page with a plain
form post.

- The page (server) calls the guard, loads the lists, and passes the action to the form as a prop.
  No file under `components/` imports from `lib/data/` or `lib/auth/`, not even a type, and
  neither does any `"use client"` file (001's `tests/no-public-env.test.ts` checks this). A
  component declares the shape of its own props. It may import from `lib/domain/`, types and plain values and pure functions alike (those
  files have no database, clock, network or `server-only` import; amendment B8), and
  a form may import the `FormState` type from `app/(app)/people/actions.ts` (task T036); neither
  is `lib/data` or `lib/auth` (amendment B5).
- The four server actions live in `app/(app)/people/actions.ts`. 001's guard-coverage test allows
  `"use server"` only in `app/**/actions.ts`.
- Every action calls `employeeTarget()` and `authorize()` again. The page's check is not trusted.
- On success the action calls `revalidatePath('/people', 'layout')` and redirects to the profile.
- A refusal from the guard returns "You don't have access to this" in the form.

**Why**: FR-039 asks that a form with an error keeps what was typed. `useActionState` does that
with no custom state code. A confirmation page for exit needs no dialog code and works with the
keyboard by default.

**Turned down**: *a dialog for exit* (focus handling to get right, for one button);
*checking in the browser first* (the server is the check; a second copy of the rules would drift).

## 8. Exit and the sign-in list

**Decision**: exit sets `status = 'exited'`, `exit_date = today` (company time zone), and clears
`demo_login_order` and `demo_login_note`, all in one update.

**Why**: the database refuses an Exited person with a `demo_login_order` (001 data-model §2). So
exiting Sara, who is a sign-in user, would fail without this. The cleared fields are in the log
entry's before and after values, because they changed. Reloading the sample data restores them.

## 9. Working or On leave today

**Decision**: one query returns the direct reports who have an `approved` leave request with
`start_date <= today <= end_date`. Everyone else in the list is "Working". "Today" comes from
`todayInZone()` and the company time zone setting.

**Why**: FR-011 defines it this way. It is a filter, not leave maths: no day counts, no balances.
Phase 3 owns those. A half day today still shows "On leave" (spec, Edge Cases).

## 10. No schema change

**Decision**: phase 2 adds no table, no column, no migration and no database function.

**Why**: `employees` already has every field, `onboarding_tasks` already holds templates and
copies, and `activity_log` already has its final shape (001 data-model). The existing indexes
(`manager_id`, `department_id`, `status`) serve the directory and the profile. The app's
connection owns the tables (001 lockdown migration), so it may already insert and update.

**One database** (001 amendment A5): the laptop and the live site use the same Supabase project.
There are no "live" scripts or settings. 001's rule for later phases (001 log, 2026-12-04 00:15,
Y1) is that a migration must work with the code already live, or be applied at the release.
Phase 2 has no migration, so the rule is met with nothing to do. What phase 2 does change is
rows, and the live code reads them safely:

- A person added in phase 2 is a normal `employees` row with no `demo_login_order`. The live
  sign-in list ignores them.
- An exit clears `demo_login_order`, as the database demands. The live sign-in list then leaves
  that person out, which is what the spec asks for.
- Checklist copies and `activity_log` rows are read by no phase 1 screen.
- `npm run db:seed` puts everything back.

**Database functions** (001 CR9 and CR9b, `specs/001-foundation/delivery/batch-16-builder.md`
section 15, item 1): a function made later would start with the EXECUTE right for PUBLIC. The
fix is routed to phase 3's first migration. If phase 2 added a function, the fix would have to
come first, in phase 2's own first migration. Phase 2 adds none: it only calls
`pg_advisory_xact_lock`, which is built into Postgres. So the fix stays with phase 3.

**A time limit on every app query** (amendment B9; coordinator's decision, 002 log 2026-12-04):
the app's database client gives up on any query after 10 seconds (`query_timeout: 10` in
`lib/data/db.ts`, task T069). The page then shows its error screen and "Try again", and the
connection is replaced.

- Why: five times a read stayed open for minutes and the app stopped answering, once on a
  production build on the app's own connection path (`delivery/batch-07-builder.md` 6,
  `delivery/batch-08-builder.md` 4, `delivery/batch-09-builder.md` 3). Without a limit the
  person sees a page that never finishes; with it they see the error state Principle VIII asks
  for. The cause was found afterwards (next decision); the limit stays as the backstop.
- Why 10 seconds: no app query should take more than a fraction of a second, and SC-008 allows a
  whole page 2 seconds. The slowest page seen on a poor connection took 5.
- A query that runs out of time inside `saveChange` rejects, so the transaction rolls back as a
  whole (Principles IV and V hold). If the limit hits the `commit` itself, the person sees the
  error and can't know whether it was saved; they look at the record before trying again.
- It uses a setting the installed `postgres` 4.2.0 package already has. No new package.
- What it does not do: it frees the app, but it may not end the query inside the database when
  the network is dead. So the 3-minute rule for `npm run db:seed` stays (quickstart section 1).
- The seed, `db:check` and `measure` make their own connections and have no such limit.

**One query at a time on each connection** (amendment B10; coordinator's decision, 002 log
2026-12-04 09:4x): the app's client sets `max_pipeline: 1` in `lib/data/db.ts` (task T070).

- The cause of the hung pages: by default the `postgres` package sends up to 100 queries on one
  connection before their answers come back ("pipelining"). Supabase's pooler on port 6543, in
  transaction mode, hangs on that: the queries are sent and the answers never arrive.
- Evidence, in three parts:
  1. The package's own README (`node_modules/postgres/README.md`, on Supavisor): the pooler
     "before 2.10 … hangs on pipelined queries in transaction mode … Use `max_pipeline: 1` there
     until you are on 2.10 or later."
  2. What was seen all five times: reads shown in the database as active and waiting on the
     client, with no blocker, on pages that make several reads at once (a profile, an exit page).
  3. The coordinator's experiment on the database, read-only (002 log, 2026-12-04 09:4x): four
     reads by id at the same time on one connection. With the default setting it hung at once
     and stayed hung for more than 5 minutes. With `max_pipeline: 1` all 25 rounds ran
     clean, in 55.7 seconds.
- Not checked: the pooler's version. The experiment is enough to act on.
- Cost: queries on one connection now wait for each other. A page's parallel reads spread over
  the 5 connections (`max: 5`) and otherwise queue. At this app's size that is a few
  milliseconds; T065 measures SC-008 on the live URL with the setting in place.
- `query_timeout: 10` stays. In the experiment the time limit did not fire on the hung
  connection; in the app (batch 09) it did, twice. So the limit can't be relied on alone, and
  `max_pipeline: 1` is the fix; the limit covers any other way a query can go silent.
- The 3-minute rule for `npm run db:seed` stays until a full release cycle passes with no hang.
- When Supabase's pooler is on 2.10 or later the setting can go. That is a later phase's call,
  docs first.
- The seed and `db:check` use `DATABASE_ADMIN_URL` (the pooler in session mode), not this
  pooler mode, so they are not changed.

## 11. Speed

**Decision**: add the new addresses to 001's `scripts/measure.ts`: `/people`,
`/people?q=an`, `/people?status=exited`, the signed-in person's own profile, and Meera's profile
(12 direct reports). Same limit: every address under 2 seconds at size 500.

`/people` is already in the script's `ADDRESSES` list, through `SECTIONS`. The two search
addresses are added to that list. The script already calls `generateCompany()` to find the six
sign-in users; Meera's id comes from the same call, and each user's own profile uses the id the
loop already has. The script still only reads pages.

**Why**: SC-008. The directory is one query with two joins. A profile is three small queries.

**After amendment B11** the addresses stay the same. `/people` and `/people?q=an` now draw at
most 100 rows each. T072 ran the script on the live URL at size 500
(`delivery/t072-live-builder.md`): `/people` had a median of 847 ms and one load of 2588 ms.
Two pages that read no employees also had a load near 2.5 seconds, so the slow loads look like
stalls on the free server, not the directory's work. That is not proven.

**After amendment B12** `/people` is the opening view, with no table, and `/people?q=an` draws at
most 50 rows. One address is added, because a department list is now one of the page's two main
paths: `/people?department=<id>`, for the department with the most people in the generated
company. The script finds that id from the `generateCompany()` call it already makes. T074 runs
the script on the live URL at size 500.

## 12. What changed when 001 was finished

This plan was first written while 001 was still being built. On 2026-12-04 it was compared with
001's finished code. The differences, and where each is handled:

| 001 as built | Where this plan handles it |
|---|---|
| One database for the laptop and the live site (A5); migrations must suit the live code (Y1) | Section 10; plan, Open Points 7; quickstart |
| Grants frozen and `readonly`; `assertGrant` accepts only grants `authorize()` made; `getCurrentUser()` frozen | Section 2a; `contracts/changes.md` §5; tasks T066, T067 |
| Tests can no longer cast a grant | Section 2a; `contracts/changes.md` §1 and §3; tasks T009, T032, T041, T048, T053 |
| Lint rule `peoplehub/database-boundary` | Section 3; tasks T009, T010 |
| Guard-coverage test: `authorize(` or `requireUser(`; `"use server"` only in `app/**/actions.ts` | Sections 2 and 7 |
| `tests/no-public-env.test.ts` covers every file under `components/` | Section 7; tasks, "Rules for every task" |
| `UUID_PATTERN`; `verifySession` refuses non-UUIDs | Section 2; task T006 |
| `TABLES` in `lib/seed/generate.ts` | data-model (no new table, so no change) |
| CR9 and CR9b: PUBLIC may run new database functions | Section 10; plan, Open Points 8 |
| Tab titles (A7) | `contracts/routes.md`, "Browser tab titles" |
