# Batch 03: builder report (002-people)

Tasks asked for: T020 to T029. All done and ticked. Stopped there. Builder: Sonnet 5.5. Nothing
committed. One data change was made for the "On leave" check, and `npm run db:seed` was run after.

**Read first:** question 1 (Exited people still count as direct reports) needs a ruling before the
edit and exit tasks.

## 1. Tasks done

| Tasks | Who |
|---|---|
| T020, T021 `parseDirectoryQuery` `[Rule]` | fresh Opus subagent |
| T028 profile page `[Rule]` | second fresh Opus subagent |
| T022, T023, T024, T025, T026, T027, T029 | builder (Sonnet) |

I read the `[Rule]` code and ran `npm test` myself after each subagent. I did not edit it.

## 2. Files changed (`git status --short`)

```text
 M app/(app)/people/page.tsx
 M specs/002-people/delivery/log.md                  (not mine: coordinator)
 M specs/002-people/tasks.md                         (ticks only)
 M tests/target-source.test.ts                       (T028, Opus)
?? app/(app)/people/[id]/                            (page, loading, error; Opus)
?? app/(app)/people/error.tsx
?? app/(app)/people/loading.tsx
?? components/people/directory-filters.tsx
?? components/people/directory-table.tsx
?? components/people/profile.tsx
?? components/people/status-badge.tsx
?? lib/data/people.ts
?? lib/domain/directory-query.test.ts                (Opus)
?? lib/domain/directory-query.ts                     (Opus)
?? specs/002-people/delivery/phase-foundational-reviewer.md   (not mine: reviewer)
```

Plus this report.

## 3. Test output

### Final

```text
npm test       Test Files  25 passed (25)
                    Tests  828 passed | 1 skipped (829)
npm run lint   exit 0
npm run build  exit 0   (routes include /people and /people/[id])
```

Before this batch: 797 passed, 2 skipped. The 1 skipped is the id-parameter check for
`lib/data/people-changes.ts` (T033).

### Failing first

**T020 → T021** (`npx vitest run lib/domain/directory-query.test.ts`, before the code existed):

```text
 FAIL  lib/domain/directory-query.test.ts [ lib/domain/directory-query.test.ts ]
Error: Cannot find package '@/lib/domain/directory-query' imported from /home/joj/work/apply/fde/people-hub/lib/domain/directory-query.test.ts
 Test Files  1 failed (1)
      Tests  no tests

lib/domain/directory-query.test.ts(2,37): error TS2307: Cannot find module '@/lib/domain/directory-query' or its corresponding type declarations.
```

After: 30 of 30.

**T028**, the `tests/target-source.test.ts` change. The page itself has no unit test in the task.
The subagent pointed the check at `lib/data/people-MISSING.ts` for one run each way, then
restored the path.

```text
before the change:
 ↓ tests/target-source.test.ts > a data function about one person takes no id > lib/data/people-MISSING.ts: no exported function has a parameter named employeeId or managerId
      Tests  2 passed | 2 skipped (4)

after the change:
 FAIL  tests/target-source.test.ts > a data function about one person takes no id > lib/data/people-MISSING.ts: no exported function has a parameter named employeeId or managerId
AssertionError: lib/data/people-MISSING.ts is missing: expected false to be true // Object.is equality
      Tests  1 failed | 2 passed | 1 skipped (4)

real path restored:
      Tests  3 passed | 1 skipped (4)
```

## 4. Browser checks

Local app only (`npm run dev`, port 3000, now stopped), `CHROME_DEVTOOLS_AXI_SESSION=builder`,
auto-connect off. Searches went through the real form. The tool's `wait` and `fill` failed inside
scripts ("fn is not a function"), so the scripts used timed pauses and typed into the focused
field.

### T025 (quickstart section 3)

| Line | Result | Seen |
|---|---|---|
| Sara 1 (US1-1, US1-7) | pass | five columns, "147 people", only Active and Onboarding |
| Sara 3 "arj" | pass | 1 person, Arjun Mehta |
| Sara 4 "ARJUN.MEHTA@" | pass | Arjun Mehta |
| Sara 5 Finance | pass | 19 people, all Finance |
| Sara 6 Exited | pass | 3 people |
| Sara 7 "a", Engineering, Active | pass | 37 people, all match |
| Sara 8 "zzzz" | pass | "No people match your search"; "Clear search" brings back 147 |
| Priya: directory opens | pass | 147 rows, no "Add employee" button yet |
| Arjun: directory opens | pass | 147 rows, no "Add employee" button |

Also seen: no "Add employee" for Sara; tab title "People · PeopleHub"; table caption "People";
`%` and `_` match only themselves; a bad `status` or `department` in the address is ignored.

### T029

| Line | Result | Seen |
|---|---|---|
| Sara 9 | pass | Arjun: job details, manager, 8 reports; no contact, no Working/On leave |
| Sara 10 | pass | manager link and a report link each open that profile |
| Sara 16 | pass | both addresses: "Page not found", tab "Page not found · PeopleHub" |
| Arjun 1 | pass, with a change to the SQL | see below; Sara "On leave", the other 7 "Working" |
| Arjun 2 | pass | no contact details on Sara |
| Arjun 3 | pass | Meera's 12 reports show no status |
| Arjun 5 | pass | Vikram: "No manager" |
| Arjun 6 | pass | "Nobody reports to Sara." |
| Priya 1, timed | pass | 8.6 s, scripted, on the dev server, with the script's own pauses. No hand timing |
| Priya 2 | pass | "Contact details" shows; reports show Working or On leave |

Also seen: Sara's own profile shows "Contact details" ("Not added" twice); an upper-case id opens
the same profile with contact details; `?notice=saved` shows "Changes saved."; an unknown notice
shows nothing; no buttons on any profile.

**The "On leave" SQL.** Run as written, it inserted a leave day for 3 December (the database's
`current_date`, UTC) while the app's today was 4 December (`Asia/Kolkata`), so Sara showed
"Working", which is right for that row. I then moved that one row to
`(now() at time zone 'Asia/Kolkata')::date`, and she showed "On leave". Then `npm run db:seed`
(150 employees, 20 leave requests, activity log 0). The scratch script used `DATABASE_ADMIN_URL`
from `.env.local`.

**Not checked in the browser:** the loading and error screens, "There are no people yet.", and
keyboard-only use of the form.

**One server error, seen once.** Early in the first scripted visit the dev log showed
`Error: The destination stream errored while writing data.` and a matching browser Suspense
message. It did not come back. I think a navigation cut off a response, but I did not prove it.

## 5. Questions (for the planner)

1. **Exited people still count as direct reports.** Exit keeps `manager_id`, and the three seeded
   Exited people have managers (Amar Patel, Gaurav Rai, Divya Ghosh). Seen: Aditi Reddy (Exited)
   is listed under Amar Patel's "Direct reports" as "Working". `data-model.md` says only that an
   Exited person has no reports of their own. And if the exit and role-change rules count Exited
   reports (`contracts/changes.md` §2, "its direct reports"), these managers could never be exited
   or made Employee, because an Exited record can't be edited to move it. Should the list and the
   counts leave Exited people out? This touches `getProfile` and T042 onwards. I changed nothing.
2. **Quickstart "On leave" SQL** uses `current_date`. From midnight to 05:30 in India it gives
   yesterday. It should use the company time zone's date.
3. **Count with no rows:** I show only the empty-state text, no "0 people". Right?
4. From the T021 subagent: `q` is cut to 100 after trimming, so it can end in a space; the cut
   counts JavaScript units, so it can split an emoji; `department` and `status` are matched
   exactly, so `Active` is ignored. Keep as is?

## 6. Deviations from the task text

1. **T023: `directory-filters.tsx` is a client component, not a server component.** Astryx
   `TextInput` and `Selector` hold their value only through React state, so in a server component
   the fields could not be changed. It is still a plain GET form to `/people`, imports nothing
   from `lib/data` or `lib/auth`, and is keyed by the query so it refills from the address. The
   cost: the two selects need JavaScript. The other choice, native `<select>` and `<input>`,
   breaks "Astryx components only". `research.md` 6 ("works without browser code") may need a line.
2. **T025, T029: I did not tick `quickstart.md`.** The tasks say to; my role file says never to
   edit it. The results are in section 4.
3. **T029: the "On leave" SQL was adjusted** after running it as written (section 4).
4. **T020:** the failing run used `vitest` on the one file plus `tsc`, not the whole `npm test`,
   because I was editing other files at the same time.

Choices where the task is silent: names and managers in the table and profile are underlined
links. On the profile page, if the person disappears between the id check and the read, it shows
"Page not found"; if there is no contact row, "Contact details" is left out.

The optional `speckit-git-commit` hooks were not run (only the coordinator commits).

## 7. Parking-lot ideas added

None.
