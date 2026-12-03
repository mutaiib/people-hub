VERDICT: PASS

TEST-FIRST: FAILS FOR THE RIGHT REASON (T020→T021; I re-ran it myself, see section 4)

# Batch 03: reviewer report (002-people): directory and profile

Tasks: T020–T029. Reviewer: Opus 5.5.

## 1. What I checked

- Uncommitted changes only. I read every new and changed code file in full:
  - `lib/data/people.ts`, `lib/domain/directory-query.ts` and its test
  - the directory page with its `loading.tsx` and `error.tsx`
  - the three `[id]` files
  - `components/people/{directory-filters,directory-table,status-badge,profile}.tsx`
  - the `tests/target-source.test.ts` diff

  From `specs/002-people/delivery/` I opened only the builder report.
- Compared against:
  - tasks.md T020–T029
  - `contracts/routes.md` (Directory, Profile, tab titles, labels) and 001's `routes.md` ("Loading")
  - `contracts/changes.md` §4 and §5
  - data-model.md "What the directory and profile read"
  - research.md §6 and §9
  - the constitution (II, IV, VIII) and AGENTS.md
- `npm test` (`tsc`, then vitest): **25 files, 828 passed, 1 skipped, exit 0.** The skip is the
  id-parameter check for `people-changes.ts` (T033).
- `npm run lint`: **exit 0.** I didn't run the build; the builder reports it passed.
- [Rule] on Opus: the builder report says T020/T021 and T028 each ran in a fresh Opus subagent.
  The builder (Sonnet) did T022–T027 and T029, which are not [Rule] tasks. That matches AGENTS.md.

## 2. Guards and grants on every new page

| Page or function | Order of calls | Result |
|---|---|---|
| `/people` | `authorize('section.view', people)` → `<NoAccess />`; `authorize('employee.list', none)` → `<NoAccess />`; `listDepartments(listGate.grant)`; `parseDirectoryQuery`; `listDirectory(listGate.grant, query)` | OK, as T024 and routes.md say. The `section.view` call is still the first line, so 001's coverage test passes. |
| `/people/[id]` page | `employeeTarget(id)` → `notFound()`; `authorize('employee.view', target)` → `<NoAccess />`; `getProfile(viewGate.grant)` (null → `notFound()`); `authorize('employee.view_contact', target)`, and `getContact` only if allowed; `authorize('employee.view_team_today', target)` only when there are reports, and `listReportsOnLeave` only if allowed, with `today` from `todayInZone(COMPANY_TIME_ZONE)` | OK, as T028 says, in that order. The `id` from the address goes only to `employeeTarget`. No target is written by hand. Each data function gets only its own grant. |
| `/people/[id]` `generateMetadata` | `employeeTarget` → "Page not found"; `authorize('employee.view')` refused → `{}` (tab shows "PeopleHub"); `getProfile(grant)` → full name | OK, as routes.md "Browser tab titles" says. It reads no contact details. |
| `listDepartments` | `assertGrant(… 'employee.list', 'employee.create', 'employee.edit')` | OK (§4) |
| `listDirectory` | `assertGrant(… 'employee.list')`. It returns only the data-model directory columns: no phone, no emergency contact. | OK |
| `getProfile` | `grantedEmployeeId(grant, 'employee.view')`. Data-model columns. It doesn't select `phone` or `emergency_contact`. Dates come back as `::text` (this deals with my batch 02 note about dates). | OK |
| `getContact` | `grantedEmployeeId(grant, 'employee.view_contact', 'employee.edit', 'employee.edit_own_contact')` | OK (§4) |
| `listReportsOnLeave` | `grantedEmployeeId(grant, 'employee.view_team_today')`. It finds the granted person's reports with an `approved` request where `start_date <= today <= end_date`. | OK (research §9) |

None of the three per-person functions takes an id parameter. Search text is safe:
- `q` is sent as a query parameter, and `\`, `%` and `_` are escaped before the `ilike`. `\` is
  Postgres's default LIKE escape character.
- `department` reaches the `::uuid` cast only after `parseDirectoryQuery` has matched it against
  the loaded department ids.
- `status` comes from a fixed list.

The client component `directory-filters.tsx` imports nothing from `lib/data` or `lib/auth`.

## 3. Screen text against `contracts/routes.md`

Every word on these screens comes from `components/people/text.ts`, which I checked word for word
in batch 01. The components contain no literal text of their own except the hidden "Loading" in
the two loading screens, which 001's `routes.md` ("Loading…") requires.

Checked against the contract:
- **Directory:** the heading; the field labels, the "All departments" and "Onboarding and Active"
  first options, and the status options from `STATUS_LABELS`; "Search"; "Clear search", shown
  only when a filter is set; the count above the table; the caption "People"; the five columns;
  name and manager links, or "No manager"; the status badge; "No people match your search" with
  "Clear search"; "There are no people yet."; "We can't load the directory." with "Try again".
- **Profile:**
  - the top: "Back to People"; the full name as heading 1 with the job title and badge under it;
    the four notices, where any other value shows nothing
  - "Job details": the seven labels, with "Exit date" only for an Exited person; dates as
    "3 December 2026"; the manager link or "No manager"
  - "Contact details": only when allowed; "Not added" for an empty value
  - "Direct reports": a link and job title per report; "Working"/"On leave" only when allowed;
    "Nobody reports to <first name>."
  - "We can't load this profile." with "Try again"

  No buttons yet, as T028 says.

## 4. Test-first, re-run by me

These ran in a scratch copy from `git archive HEAD` plus the batch's test files. I made **no change
to the working tree** this time, and deleted the copy afterwards.

- **T020:** with no `directory-query.ts`, the file fails to load with `Cannot find package
  '@/lib/domain/directory-query'`. That's the path T021 names, so the cause is missing code. With
  a stub that exports `parseDirectoryQuery` and throws: **30 of 30 fail.** No test passes without
  real code behind it. Right reason.
- **T028 (`target-source.test.ts`):** with `lib/data/people.ts` absent, the check now fails with
  "lib/data/people.ts is missing" instead of being skipped. That's what B2 asks. The
  `people-changes.ts` check is still skipped until T033, as planned.
- The 30 tests cover every case in T020: trimming, the cut at 100, empty → null, the three
  statuses with others → null, a department only if it's in the list, the first item of an array,
  and `isFiltered`.

## 5. Findings

No blocker or major findings in this batch's tasks.

1. **minor, T023**, `components/people/directory-filters.tsx:1` (`"use client"`). Text broken:
   T023 says the filters are "Server components", and research.md §6 says the form "works
   without browser code". I accept the reason. Astryx `TextInput` and `Selector` require a
   controlled `value` (`node_modules/@astryxdesign/core/dist/TextInput/TextInput.d.ts`:
   `value: string`), and constitution VIII says to use Astryx where it has a component. The form
   is still a plain GET to `/people` and works with the address and the Back button. Fix: the
   planner adds a line to research.md §6 and T023, as builder deviation 1 asks. No code change.

## 6. Open items that touch this batch (not findings against T020–T029)

1. **Phase finding 2 is now live** (`phase-foundational-reviewer.md`, finding 2, major, still
   open). `lib/data/people.ts` exists, and the id-parameter check still ignores destructured
   names. I proved it in the scratch copy: adding
   `export async function leak(grant, { employeeId })` to `people.ts` leaves
   `tests/target-source.test.ts` green (3 passed, 1 skipped). Today's `people.ts` has no such
   parameter, so nothing is exposed. But the check is weaker than `changes.md` §5 says. It should
   be fixed (T066 B2, Opus, test-first) before T033 writes `people-changes.ts`.
2. **Builder question 1 (Exited direct reports).** This is user-visible now. `getProfile`
   lists every row with `manager_id = id`, and the profile shows "Working" beside every report
   that isn't on leave. So an Exited person under Amar Patel shows as **"Working"**. The code does
   what data-model.md says ("Direct reports on a profile exclude nobody"). But that sentence
   assumes an Exited person has no manager, and the seed and the exit rule (`manager_id` is kept)
   don't hold to that. The planner must rule before T042 (role change) and T046/T047 (exit
   counts). That ruling will probably also change `getProfile` and `listReportsOnLeave`, or the
   profile display. I count it as a doc gap, routed to B3, not a builder defect.
   **Update while this report was being written:** an uncommitted change to `contracts/routes.md`
   (the B3 ruling, as it looks) now says "Exited people are not listed" under "Direct reports",
   and "Exited people do not count" for the exit check. It points to a new data-model section,
   "Who counts as a direct report". Under that wording, the direct-reports query in
   `lib/data/people.ts` (`getProfile`, `where manager_id = ${id}`) and the one in
   `listReportsOnLeave` no longer meet the contract. Each needs `and status <> 'exited'`, or
   whatever the data-model section says. This should be a task line, with a test where one is
   possible, before the US phase review. I reviewed the batch against the contract as it stood
   when the batch was built.
3. **Database writes in T029.** The builder ran the quickstart's "On leave" SQL, changed one row,
   and then ran `npm run db:seed`, using `DATABASE_ADMIN_URL`. T029 tells them to. But research.md
   §10 ("One database", 001 amendment A5) says the laptop and the live site share one Supabase
   project, so this reseeded the database the live v0.1.0 site uses. `_common.md` says "Never
   touch the live database". The coordinator should decide whether the task text and that rule
   agree, and whether the live demo data needs checking. Builder question 2 (`current_date` vs.
   company time zone) is part of the same fix to the quickstart.
4. Builder questions 3 (no "0 people" count when empty) and 4 (`q` cut by UTF-16 units) are with
   the planner. Both match the contract as written: the count line isn't in the empty states, and
   the cut is "100 characters".
5. Not checked by anyone yet: the loading and error screens in a browser, "There are no people
   yet.", and keyboard-only use of the form. The `better-interface` review (T061) should cover
   them.
