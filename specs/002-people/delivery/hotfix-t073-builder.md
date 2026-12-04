# T073: a search-first directory

Run by the builder (Sonnet 5.5), 2026-12-04. Branch `hotfix/directory-search-first`.
Nothing committed, merged or pushed.

**T073 is done and ticked.** The database is back to 150 people (reseeded 13:26). The server on
port 3001 is stopped.

## 1. Tasks done

T073. Not `[Rule]`, so no Opus subagent.

## 2. Files changed (`git status --short`)

```
 M app/(app)/people/page.tsx
 M components/people/directory-table.tsx
 M components/people/text.test.ts
 M components/people/text.ts
 M lib/data/people.test.ts
 M lib/data/people.ts
 M scripts/measure.ts
 M specs/002-people/tasks.md
?? components/people/department-list.tsx
?? specs/002-people/delivery/hotfix-t073-builder.md
```

Outside the repo: `people-hub-media/phase-2/b12-opening.png` and `b12-department.png`.

## 3. Test output

### Failing first (tests written, no code yet)

`npm test` stopped at the type check:

```

> people-hub@0.1.0 test
> tsc --noEmit && vitest run

components/people/text.test.ts(2,65): error TS2305: Module '"./text"' has no exported member 'worksHere'.
lib/data/people.test.ts(3,10): error TS2724: '"@/lib/data/people"' has no exported member named 'listDepartmentCounts'. Did you mean 'listDepartments'?
```

`npx vitest run`, to see each test fail:

```
 FAIL  components/people/text.test.ts > directoryCount > (50 shown, 51 match) → Showing the first 50 of 51 people. Add more to your search to narrow it down.
AssertionError: expected 'Showing the first 50 of 51 people. Se…' to be 'Showing the first 50 of 51 people. Ad…' // Object.is equality
 FAIL  components/people/text.test.ts > directoryCount > (50 shown, 109 match) → Showing the first 50 of 109 people. Add more to your search to narrow it down.
AssertionError: expected 'Showing the first 50 of 109 people. S…' to be 'Showing the first 50 of 109 people. A…' // Object.is equality
 FAIL  components/people/text.test.ts > worksHere > 1 → 1 person works here
 FAIL  components/people/text.test.ts > worksHere > 147 → 147 people work here
TypeError: worksHere is not a function
 FAIL  lib/data/people.test.ts > listDirectory (amendment B11) > counts everyone who matches and cuts at 50 in that query
AssertionError: expected [ null, null, null, null, null, …(3) ] to include 50
 FAIL  lib/data/people.test.ts > listDepartmentCounts (amendment B12) > runs one query
TypeError: listDepartmentCounts is not a function
 FAIL  lib/data/people.test.ts > listDepartmentCounts (amendment B12) > groups by department and counts Onboarding and Active people only
TypeError: listDepartmentCounts is not a function
 FAIL  lib/data/people.test.ts > listDepartmentCounts (amendment B12) > gives counts as numbers, in the order given
TypeError: listDepartmentCounts is not a function
 FAIL  lib/data/people.test.ts > listDepartmentCounts (amendment B12) > keeps a department with nobody
TypeError: listDepartmentCounts is not a function
 FAIL  lib/data/people.test.ts > listDepartmentCounts (amendment B12) > gives an empty list for no rows
TypeError: listDepartmentCounts is not a function
 FAIL  lib/data/people.test.ts > listDepartmentCounts (amendment B12) > throws before any query on a grant for another action
TypeError: listDepartmentCounts is not a function
 Test Files  2 failed | 27 passed (29)
      Tests  11 failed | 972 passed (983)
```

Why they failed:
- `directoryCount` (2): the code still had B11's sentence, "Search to find others."
- `worksHere` (2): the function did not exist.
- `listDirectory` cut (1): the query still held 100.
- `listDepartmentCounts` (6): the function did not exist.

The `directoryCount` cases `(1, 1)`, `(42, 42)` and `(50, 50)` passed before the code, as expected:
the old code already gave those.

### After the code (run again after ticking the task)

```

> people-hub@0.1.0 test
> tsc --noEmit && vitest run


 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub-rel


 Test Files  29 passed (29)
      Tests  983 passed (983)
   Start at  13:26:53
   Duration  1.27s (import 41%, tests 34%, transform 22%, worker 2%)

```

`npm run lint`: exit 0, no messages. `npm run build`: exit 0.

## 4. Browser check at 150 people (`npm run dev`, port 3001)

Port 3000 was taken by a server from the main `people-hub` folder. I left it alone and used 3001.

| quickstart section 3, "Sara" | Result |
|---|---|
| 1. Opening view: 147, six departments (39, 19, 21, 6, 29, 33), no table, no "Clear search" | Pass |
| 2. No "Add employee" button | Pass |
| 3. Search "arj": table, count "1 person", Arjun Mehta | Pass |
| 4. "ARJUN.MEHTA@": Arjun found | Pass |
| 5. "Clear search", then "Finance": address, field, "19 people", Finance only, nobody Exited | Pass |
| 6. Engineering in the form, "Search": "39 people", all Engineering (done by keyboard) | Pass |
| 7. Status Exited: three people (by typed address) | Pass |
| 8. "a" + Engineering + Active: "37 people", every row Engineering and Active, Arjun among them (by typed address) | Pass |
| 9. "zzzz": "No people match your search", "Clear search" leads to the opening view | Pass |
| 18. "a": "Showing the first 50 of 147 people. Add more to your search to narrow it down.", 50 rows in name order. "an": "41 people", 41 rows | Pass |

As Priya and as Arjun the opening view reads the same; only Priya has "Add employee".

## 5. `better-interface` on the opening view

Done after the code, on the running page, as Sara. No HIGH or MEDIUM finding, so no change.

| Domain | Checked | Result |
|---|---|---|
| Accessibility | Heading levels (h1 "People", h2 "Browse by department"), tab order, focus rings, link names | One LOW, below |
| Layout | Reading order; 1440 px wide; 320 px wide (no sideways scroll, nothing past the edge) | Clear |
| Writing | Texts against `contracts/routes.md` | Clear |
| Typography | Sizes: 24, 20, 14, and 12 for the numbers | Clear |
| Colors | Light theme contrast: headings and line 21:1, links 17.2:1, numbers 9.3:1 | Clear |
| UI polish | Screenshots | Clear |

LOW, not fixed: the department called "People" is a link named "People", the same as the menu
link, and they go to different places. The contract says the department's name is the link, and
the name comes from the data.

Not verified: dark theme (asking the browser for dark gave the same colors, so I saw no dark
view), 200% zoom, a screen reader, the loading and error states (their files did not change), and
the empty-company state in a browser (it would need other data).

## 6. Screenshots at 500 people (`npm run build && npm start`, port 3001, as Priya, 1440x810)

- Seed 500: 13:25:45 to 13:25:56, 9.7 s (limit 3 minutes).
- `b12-opening.png`: `/people`, "497 people work here", Engineering 109, Finance 89,
  Operations 91, People 6, Product 99, Sales 103. No table.
- `b12-department.png`: Engineering, "Showing the first 50 of 109 people. Add more to your search
  to narrow it down.", 50 rows.
- Seed 150: 13:26:20 to 13:26:26, 6.3 s. The opening view then read "147 people work here".

The laptop and the live site share one database, so the live site showed 500 people from about
13:25:50 to 13:26:25.

## 7. Questions

None.

## 8. Deviations from the task text

None. Two notes on the process:
- `.specify/scripts/bash/check-prerequisites.sh` refused the branch name ("Not on a feature
  branch"). I took the feature folder from `.specify/feature.json` (`specs/002-people`).
- `scripts/measure.ts` has the new address and a wider address column (56) so it lines up. It
  passes the type check and lint. I did not run it; T074 runs it on the live URL. "Most people"
  counts those who have not exited.

## 9. Parking-lot ideas added

None.
