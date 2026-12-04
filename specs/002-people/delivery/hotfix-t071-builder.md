# Hotfix build: T071, the directory shows the first 100 people (amendment B11)

Builder (Sonnet 5.5), 2026-12-04, finished about 10:33 laptop time. Folder `people-hub-rel`, branch
`hotfix/directory-speed` (from b92da84). Nothing committed, merged or pushed.

## 1. Tasks done

- T071, ticked in `tasks.md`. It is not `[Rule]`, so no Opus subagent was used.
- T072 not started (after the release).

## 2. Files changed (`git status --short`)

```
 M app/(app)/people/page.tsx
 M components/people/directory-table.tsx
 M components/people/text.test.ts
 M components/people/text.ts
 M lib/data/people.ts
 M specs/002-people/tasks.md
?? lib/data/people.test.ts
?? specs/002-people/delivery/hotfix-t071-builder.md
?? specs/002-people/delivery/hotfix-t071-builder.md   (this report)
```

- `lib/data/people.ts`: `DIRECTORY_LIMIT = 100`; the one query also counts every match and stops
  at 100; `where` and `order by` are unchanged; it returns `{ rows, total }`, and no row carries
  `total`.
- `components/people/text.ts`: `directoryCount(shown, total)`.
- `components/people/directory-table.tsx`: takes `total` and shows the new count line.
- `app/(app)/people/page.tsx`: passes `rows` and `total`.
- `components/people/text.test.ts` (5 new cases) and `lib/data/people.test.ts` (new, 6 tests).

## 3. Test output

### Failing first (tests written, no code yet)

`npm test` stopped at the type check:

```

> people-hub@0.1.0 test
> tsc --noEmit && vitest run

components/people/text.test.ts(2,10): error TS2305: Module '"./text"' has no exported member 'directoryCount'.
lib/data/people.test.ts(106,19): error TS2339: Property 'total' does not exist on type 'DirectoryRow[]'.
lib/data/people.test.ts(107,19): error TS2339: Property 'rows' does not exist on type 'DirectoryRow[]'.
lib/data/people.test.ts(108,19): error TS2339: Property 'rows' does not exist on type 'DirectoryRow[]'.
lib/data/people.test.ts(108,29): error TS7006: Parameter 'r' implicitly has an 'any' type.
lib/data/people.test.ts(109,28): error TS2339: Property 'rows' does not exist on type 'DirectoryRow[]'.
lib/data/people.test.ts(117,19): error TS2339: Property 'total' does not exist on type 'DirectoryRow[]'.
```

Because of that, Vitest did not start, so I also ran `npx vitest run` to see the tests fail:

```

 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub-rel

 ❯ components/people/text.test.ts (16 tests | 5 failed) 37ms
   ❯ directoryCount (5)
     × (1 shown, 1 match) → 1 person 3ms
     × (42 shown, 42 match) → 42 people 1ms
     × (100 shown, 100 match) → 100 people 0ms
     × (100 shown, 101 match) → Showing the first 100 of 101 people. Search to find others. 0ms
     × (100 shown, 497 match) → Showing the first 100 of 497 people. Search to find others. 0ms
 ❯ lib/data/people.test.ts (6 tests | 4 failed) 20ms
   ❯ listDirectory (amendment B11) (6)
     × counts everyone who matches and cuts at 100 in that query 7ms
     × gives back the rows and the total, with no total on a row 2ms
     × gives the total as a number when the database gives it as text 1ms
     × gives no rows and a total of 0 when nobody matches 4ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 9 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  components/people/text.test.ts > directoryCount > (1 shown, 1 match) → 1 person
 FAIL  components/people/text.test.ts > directoryCount > (42 shown, 42 match) → 42 people
 FAIL  components/people/text.test.ts > directoryCount > (100 shown, 100 match) → 100 people
 FAIL  components/people/text.test.ts > directoryCount > (100 shown, 101 match) → Showing the first 100 of 101 people. Search to find others.
 FAIL  components/people/text.test.ts > directoryCount > (100 shown, 497 match) → Showing the first 100 of 497 people. Search to find others.
TypeError: directoryCount is not a function
 ❯ components/people/text.test.ts:70:12
     68|     [100, 497, "Showing the first 100 of 497 people. Search to find ot…
     69|   ])("(%i shown, %i match) → %s", (shown, total, text) => {
     70|     expect(directoryCount(shown, total)).toBe(text);
       |            ^
     71|   });
     72| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/5]⎯

 FAIL  lib/data/people.test.ts > listDirectory (amendment B11) > counts everyone who matches and cuts at 100 in that query
AssertionError: expected 'select e.id, e.full_name as "fullName…' to contain 'count(*) over'

Expected: "count(*) over"
Received: "select e.id, e.full_name as "fullName", e.job_title as "jobTitle", e.status, d.name as "departmentName", m.id as "managerId", m.full_name as "managerName" from employees e join departments d on d.id = e.department_id left join employees m on m.id = e.manager_id where ($1::text is null or e.full_name ilike $2 or e.work_email ilike $3) and ($4::uuid is null or e.department_id = $5::uuid) and case when $6::text is null then e.status in ('onboarding', 'active') else e.status::text = $7::text end order by e.full_name, e.work_email"

 ❯ lib/data/people.test.ts:96:24
     94|
     95|     const [query] = fake.queries;
     96|     expect(query.text).toContain("count(*) over");
       |                        ^
     97|     expect(query.text).toContain("limit");
     98|     expect(query.values).toContain(100);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/5]⎯

 FAIL  lib/data/people.test.ts > listDirectory (amendment B11) > gives back the rows and the total, with no total on a row
AssertionError: expected undefined to be 250 // Object.is equality

- Expected:
250

+ Received:
undefined

 ❯ lib/data/people.test.ts:106:26
    104|     const result = await listDirectory(await grantFor("employee.list")…
    105|
    106|     expect(result.total).toBe(250);
       |                          ^
    107|     expect(result.rows).toHaveLength(3);
    108|     expect(result.rows.map((r) => r.fullName)).toEqual(["Asha", "Bala"…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/5]⎯

 FAIL  lib/data/people.test.ts > listDirectory (amendment B11) > gives the total as a number when the database gives it as text
AssertionError: expected undefined to be 250 // Object.is equality

- Expected:
250

+ Received:
undefined

 ❯ lib/data/people.test.ts:117:26
    115|     const result = await listDirectory(await grantFor("employee.list")…
    116|
    117|     expect(result.total).toBe(250);
       |                          ^
    118|   });
    119|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/5]⎯

 FAIL  lib/data/people.test.ts > listDirectory (amendment B11) > gives no rows and a total of 0 when nobody matches
AssertionError: expected [] to deeply equal { rows: [], total: +0 }

- Expected:
{
  "rows": [],
  "total": 0,
}

+ Received:
[]

 ❯ lib/data/people.test.ts:123:20
    121|     const result = await listDirectory(await grantFor("employee.list")…
    122|
    123|     expect(result).toEqual({ rows: [], total: 0 });
       |                    ^
    124|   });
    125|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/5]⎯


 Test Files  2 failed | 27 passed (29)
      Tests  9 failed | 966 passed (975)
   Start at  10:31:15
   Duration  1.66s (transform 42%, import 30%, tests 27%, worker 1%)

```

Why they fail: `directoryCount` did not exist (5 tests). `listDirectory` had no count and no limit
in its query, and returned a bare list instead of `{ rows, total }` (4 tests).

Two of the 6 new `listDirectory` tests passed before the change: "runs one query" and "throws
before any query on a grant for another action". Both describe behaviour that was already there
and had to stay.

### After the code

`npm test`:

```

> people-hub@0.1.0 test
> tsc --noEmit && vitest run


 RUN  v5.1.2 /home/joj/work/apply/fde/people-hub-rel


 Test Files  29 passed (29)
      Tests  975 passed (975)
   Start at  10:31:56
   Duration  1.62s (import 43%, tests 37%, transform 18%, worker 2%)

```

- `npm run lint`: passes, no errors and no warnings. (The first run had one warning, an unused
  variable in my new code. I fixed it, then ran test, lint and build again.)
- `npm run build`: passes (exit 0).

### Browser, `npm run dev` on port 3002, signed in as Sara

| Check | Result |
|---|---|
| People: the line above the table | Pass: "Showing the first 100 of 147 people. Search to find others." |
| People: table rows | Pass: 100 |
| Search "arj" | Pass: "1 person", 1 row (Arjun Mehta) |
| Search "zzzz" | Pass: "No people match your search" and "Clear search" |
| Status Exited (extra, to check the data) | "3 people", 3 rows |

## 4. Questions

None.

## 5. Deviations from the task text

none

## 6. Parking-lot ideas

None.

## Data and machine

- **No seed was run and nothing was written to the database.** It already held the clean sample:
  147 in the default list plus 3 exited, so 150.
- Speed at 500 people (SC-008) was not measured here. That is T072, after the release.
- Port 3000 already had a server running. I left it alone and used 3002, which is stopped now.
- The browser check ran in its own `chrome-devtools-axi` session (`t071`), now stopped.
- The build output (`.next`, ignored by git) is still in `people-hub-rel`.
- I did not use the coordinator's shell pane.
