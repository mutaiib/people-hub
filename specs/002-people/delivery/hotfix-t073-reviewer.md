VERDICT: PASS

# T073 review: a search-first directory (002 amendment B12)

Reviewer: Opus 5.5, 2026-12-04. Folder `people-hub-rel`, branch `hotfix/directory-search-first`,
nothing committed (HEAD 33ebaf4). I read the diff, the two new files, the builder report, the B12
planner notes, spec FR-001, `contracts/routes.md` "Directory", `contracts/changes.md` §4 and task
T073. I left `.env*.local` alone and changed no code.

## What I ran myself

| Check | Result |
|---|---|
| Test-first: HEAD plus only the two changed test files, in a separate worktree (removed afterwards) | 11 failed, 19 passed. These are the same 11 the builder lists: 2 `directoryCount`, 2 `worksHere`, 1 `listDirectory` at 50, 6 `listDepartmentCounts`. The `(1,1)`, `(42,42)` and `(50,50)` cases passed already, as expected |
| `npm test` on the change | 29 files, 983 tests pass |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0 |
| Old text left in the code (`first 100`, `Search to find others`) | None in `app`, `components`, `lib` or `scripts` |

## Checks the brief asked for

**1. Test-first.** Confirmed by my own run above. It agrees with the builder's report. The tests
match T073 (1) and (2), and the six "Required tests for `listDepartmentCounts`" in
`contracts/changes.md` §4: one query; `group by` and both statuses in the text; counts given as
text come back as numbers, in order; a department with "0" is kept; no rows gives `[]`; a grant
for another action throws before any query.

**2. The two views.** `page.tsx` decides on `query.isFiltered` from `parseDirectoryQuery`, and
`directory-query.ts` is unchanged. The page calls only one of the two reads:
- not filtered: `listDepartmentCounts` → `DepartmentList`, and `listDirectory` is never called;
- filtered: `listDirectory` → `DirectoryTable`.

The two guard calls, the heading, "Add employee" and `DirectoryFilters` are unchanged. So each
view runs two queries: departments for the form, then counts or rows. `DirectoryTable` lost its
`isFiltered` prop and its empty-company branch, so no rows always gives "No people match your
search" with "Clear search". The empty-company state moved to `DepartmentList`: when the counts
add up to 0, it shows "There are no people yet." alone, with no count line and no list. That is
the routes "States" table. `department-list.tsx` is a server component with no `"use client"`.
It imports only Astryx parts and `components/people/text`. The `List` header is drawn outside
the `<ul>`, and the list points to it with `aria-labelledby`, so the h2 is in the right place.

**3. The 50 cut and the count in one query.** `DIRECTORY_LIMIT = 50`. The `listDirectory` query
is unchanged apart from the number: the same `where` and `order by`, `count(*) over () as total`,
`limit ${DIRECTORY_LIMIT}`. The test checks for one query, `count(*) over`, `limit` and the
value 50.

**4. Department counts.** `listDepartmentCounts(grant)` first calls
`assertGrant(grant, "employee.list")`. Then it runs one query: `departments` left-joined to
`employees` on the department, with `status in ('onboarding', 'active')` in the join, so a
department with nobody stays at 0. It groups by `d.id, d.name`, orders by `d.name`, and turns
`count` into a number. It reads no names or other fields of any person. There is no new grant
or action. The page passes `listGate.grant`, the `employee.list` grant it already holds.

**5. Screen text** against `contracts/routes.md` and `text.ts`:

| Where | Contract | Code | |
|---|---|---|---|
| Opening line | "1 person works here" / "<n> people work here" | `worksHere` | Match |
| Heading 2 | "Browse by department" | `DIRECTORY_TEXT.browseHeading` | Match |
| Department number | "1 person" / "<n> people", "0 people" | `peopleCount(count)` | Match |
| Count over 50 | "Showing the first 50 of <n> people. Add more to your search to narrow it down." | `directoryCount` | Match |
| Count up to 50 | "1 person" / "<n> people" | `directoryCount` → `peopleCount` | Match |
| No results | "No people match your search" + "Clear search" → `/people` | unchanged | Match |
| Empty company | "There are no people yet." | `DIRECTORY_TEXT.empty` | Match |
| Department link | `/people?department=<id>` | same | Match |

**6. Screenshots** (500 people, Priya, 1440 wide):
- `b12-opening.png`: form, "497 people work here", h2 "Browse by department", six linked
  departments with Engineering 109, Finance 89, Operations 91, People 6, Product 99 and Sales 103.
  No table and no "Clear search". The numbers match the planner's generator figures.
- `b12-department.png`: Engineering chosen, "Clear search" shown, "Showing the first 50 of 109
  people. Add more to your search to narrow it down.", then the table in name order.

**7. Scope.** No files were changed outside what T073 lists. `loading.tsx`, `error.tsx`,
`directory-filters.tsx`, `directory-query.ts` and the migrations are untouched. `tasks.md`
changes only T073's tick. T073 is rightly not `[Rule]`: it adds one read behind an existing
grant. `scripts/measure.ts` adds `/people?department=<id>` for the largest department. It is
picked from the 150-person generator, but department ids are hashed from the name
(`idFor("department:<name>")`), so the address is valid at 500 too. At both sizes it is
Engineering.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| R1 | LOW | `lib/data/people.test.ts` | The test called "in the order given" shows that rows come back in the order they arrive. It does not check that the query sorts by name (`order by`). The code does sort, and the contract asks for no such test | Optional: add `expect(query.text).toContain("order by")` |
| R2 | LOW (builder's, accepted) | opening view | The department named "People" is a link with the same name as the "People" menu link, but it goes somewhere else | Accept. The name comes from the data, and the contract makes it the link |
| R3 | Not verified | opening view | Dark theme, 200% zoom and a screen reader were not checked by the builder, and not by me. I did not open a browser. I relied on the builder's quickstart run and the two screenshots | Cover these in the release `better-interface` and `run` walkthrough |

## Note for the coordinator

The builder seeded 500 people into the one shared database for the screenshots. For about 35
seconds (13:25:50 to 13:26:25) the live site showed 500 people. It is back at 150 now. There was
no harm, but any future screenshot seed will do the same to the live site.
