# Batch 07: builder report (002-people)

Asked for: the B7 catch-up, then T057 to T063. Builder: Sonnet 5.5. Nothing committed.
**T057 to T062 are ticked. T063 is run but NOT ticked: the last speed run failed (section 6).**

The database ends clean: 150 people, activity log 0, 20 leave requests.

## 1. Tasks done

| Work | Who |
|---|---|
| B7: T053, T054 (Exited check in `decideOwnContact`) `[Rule]` | fresh Opus subagent, test-first |
| B7: T051 (`exit-confirm.tsx`) | builder |
| T057, T058, T059 | builder |
| T060 `[Rule]` | fresh Opus subagent |
| T061 `[Rule]` | fresh Opus subagent |
| T062 `[Rule]` | fresh Opus subagent |
| T063 | builder |

## 2. Files changed (`git status --short`)

```text
 M app/(app)/people/[id]/edit/page.tsx       T061
 M app/(app)/people/[id]/exit/page.tsx       T061
 M components/people/directory-filters.tsx   T061
 M components/people/employee-form.tsx       T059 (date format), T061
 M components/people/exit-confirm.tsx        B7 T051
 M components/people/text.test.ts            T061
 M components/people/text.ts                 T061 (formatDate)
 M lib/data/people-changes.test.ts           B7 T053
 M lib/domain/people-decisions.test.ts       B7 T053
 M lib/domain/people-decisions.ts            B7 T054
 M scripts/measure.ts                        T057
 M specs/002-people/delivery/log.md          not mine: coordinator
 M specs/002-people/delivery/parking-lot.md  three lines added
 M specs/002-people/tasks.md                 ticks T057 to T062
?? specs/002-people/delivery/batch-07-builder.md
```

## 3. Checks

| Command | Result |
|---|---|
| `npm test` | pass: type check clean, 27 files, 958 tests |
| `npm run lint` | pass |
| `npm run build` | pass |
| `npm run db:check` | pass: every line PASS |

B7 failing output before the code (from the Opus subagent):

```text
FAIL lib/data/people-changes.test.ts > editOwnContact > a refusal (the row loaded under the lock is Exited)
  expected { ok: true, … } to deeply equal { ok: false, … }   (the Exited row was saved)
FAIL lib/domain/people-decisions.test.ts > decideOwnContact > refuses an Exited person whatever raw holds (3 cases)
Test Files  2 failed | 25 passed (27)
     Tests  4 failed | 951 passed (955)
```

`lib/data/people-changes.ts` needed no change.

## 4. Review findings

### T058, plain language
- No finding. Every text in `text.ts` matches `contracts/routes.md`. Nothing changed.

### T059, UI review (`better-interface`)
- Join date read in Astryx's own format: set `format={formatDate}`; it now reads "15 January 2024". Fixed.
- No horizontal page scroll at 320px; the table scrolls in its own focusable box. No change.
- Text contrast: no pair under 4.5:1 on the screens measured (light theme). No change.
- Tab order and a 2px focus outline on the exit page; list choice works by keyboard on the directory. No change.
- Empty add form: each field is marked invalid and tied to its message; focus moves to the message above. No change.
- Add, edit, exit and contact pages borrow the directory or profile skeleton while loading: not changed (contract names no form skeleton). Parking lot.
- Inputs are 14px; possible zoom on phones: not changed, not checked on a device. Parking lot.
- Not verified: dark theme (the browser tool's colour-scheme switch errors), Lighthouse (errors), loading and error screens at run time, a real screen reader, 200% zoom.
- The review was done on the main screens as Priya; it was not a separate full report in the skill's table format.

### T060, permission and security review
- `security-review`: no vulnerability. All checks in the task pass. No file changed.
- Info: two private helpers in `people-changes.ts` (`loadEmployeeRow`, `loadPeopleReportingTo`) take an id from their caller; both get it only from `grantedEmployeeId`. Not changed (see question 2).
- Info: a signed-in person can tell "not found" from "no access" for an id. Not changed: ids are random and the directory lists everyone.

### T061, code review and simplify (no `[Rule]` file changed)
1. A crafted join date such as `2026-13-01` crashed the form after refusal; `2026-02-30` showed as 2 March. Fixed test-first in `formatDate` (3 new tests failed, then passed).
2. After a refused exit the page shows the back link twice. Not changed: question 1.
3. Contact form keeps its Save button after `exited_read_only`. Not changed: B7 says no screen change.
4. A hand-posted manager id in another letter case is refused as `manager_required`. Not changed: crafted posts only, safe refusal; would need a contract change.
5. `select()` repeated `text()` in `employee-form.tsx`. Simplified.
6. Needless arrow wrappers in `directory-filters.tsx`. Removed.
7. Edit page wrote `"none"` by hand. Now uses `NO_MANAGER`.
8. Exit page rewrote the exit rule. Now calls `checkExit`.
9. `formatDate` / the form could reuse `isCalendarDate` and `NO_MANAGER`. Not changed: question 3.
10. The four form `error.tsx` files could be one-line re-exports. Not changed: T068 wording.
11. `contact-form.tsx` repeats field code from `employee-form.tsx`. Not changed: refactor with no bug.
12. Pages rebuild option rows with `.map`. Not changed: small gain.
13. A refused action could redirect so the page decides again. Not changed: changes behaviour and contract.
14. `measure.ts` could build one address list. Not changed: T057 says change nothing else.
15. Some reads happen twice or one after another (a few ms each). Not changed: `[Rule]` code or the order T028 sets.
16. Small duplicates in `[Rule]` files (`trimmed`, `hasErrors`, refusal and log blocks, and similar). Not changed.
17. Test setup repeated in three test files. Not changed: would need a new file.
18. The `eslint-disable` line in `actions.ts`. Not changed: the planner called it fair.

### T062, Principle V
- `tests/write-coverage.test.ts`: 22 of 22 pass.
- `.begin(` only in `write.ts`; every `insert into` and `update` is `write.ts` or the `tx` handle in `people-changes.ts`; no `delete from`.
- Log count 0 → 5 for the seven listed actions. The no-change edit and the refusals added nothing. Each row holds only changed fields, and the signed-in actor.
- No finding. No file changed.

## 5. T063, quickstart boxes

Section 2: all four commands pass (section 3 above).

| Section 3 box | Result |
|---|---|
| Sara: directory columns, count, no Exited, no Add button | pass (147 people) |
| Sara: search "arj", search by email in capitals | pass |
| Sara: Finance (19), Exited (3), three filters together (37) | pass |
| Sara: "zzzz" and "Clear search" | pass |
| Sara: Arjun's profile and its links; no contact, no Working or On leave | pass |
| Sara: no Edit or Exit button | pass on the profiles opened |
| Sara: own contact, save a phone, save with no change | pass |
| Sara: four typed addresses, two unknown ids | pass |
| Arjun: Working and On leave (after the quickstart's insert) | pass |
| Arjun: no contact on Sara; no status on Meera's 12; Vikram "No manager"; "Nobody reports to Sara." | pass |
| Arjun: no HR buttons; typed addresses refused | pass |
| Priya: find Sara's manager in under 10 seconds (SC-001) | **not verified**: no valid timing. A scripted run in dev mode took 15 s including fixed waits; the retry on the production build hit section 6 |
| Priya: contact details and today's status | pass |
| Priya: empty add form messages; manager list (22, matches the database) | pass |
| Priya: duplicate email in capitals keeps input; new person saved, Onboarding | pass (scripted, under 1 minute) |
| Priya: 8 checklist tasks, each due date = join date + template offset | pass |
| Priya: edit title; move Sara to Meera; Arjun not in own list; Arjun to Employee refused (7 report) | pass |
| Priya: Meera exit refused, no button (13, after moving Sara) | pass |
| Priya: exit the new person; Exited filter only; edit address says it can't be changed | pass |
| Priya: move a manager's 8 reports one by one, then exit (Gaurav Rai, left with one Exited report) | pass (US5-3 and B3) |
| Priya: Aditi Reddy not in Amar Patel's reports | pass |
| Log: count 14 → 19 for the seven actions; five rows as described | pass |
| Exit while signed in | pass, **with a different method**: a second browser session would not start, so Sara's side was a script holding her session cookie (200 before, sent to `/sign-in` after; she is not on the list) |
| Reload | done |

Section 4 (size 500, production build): **FAIL on the last run.** See section 6. Section 5 is T065.

### Speed runs (slowest load, ms)

| Address | Run 1 (T057) | Run 2 | Run 3 | Run 4 (T063, 07:3x) |
|---|---|---|---|---|
| `/people` | 679 | 602 | under 2000 | **2920** |
| `/people?q=an` | 482 | 480 | under 2000 | **2283** |
| `/people?status=exited` | 471 | 447 | under 2000 | **2897** |
| Meera's profile | **2667** | 1078 | 1060 | **4916** |
| `/people/<own id>` | 1526 | 1062 | 1063 | **4272** |
| Result | FAIL (one load) | PASS | PASS | FAIL |

Run 4: pages this batch did not touch were also 3 to 6 times slower (`/sign-in` median 95 → 411 ms,
`/api/status` 99 → 274 ms), and a plain connection to an unrelated website took 0.38 s. I read that
as a slow network from this machine to the database, not the code. I waited about 8 minutes; it did
not recover, so I did not run it a second time. **SC-008 needs another run on a good connection
before release.** The T057 runs were made before T061's screen changes.

## 6. Problem seen twice: a database query that does not finish

| | First | Second |
|---|---|---|
| When | about 07:10, `npm run dev` | about 07:54, `npm start` |
| Query | `select id, manager_id … from employees where id = $1` (`getEmployeeFacts`) | `select id, full_name, role, status, manager_id … where id = $1` (the signed-in person, phase 1 code) |
| In the database | active, waiting on `ClientRead`, about 6 minutes | the same, at least 3 minutes; gone by 08:00 |
| In the app | pages took 91 to 100 s | a search did not finish in the script's time |

- While open it holds a read lock on `employees`. `npm run db:seed` would have to wait for it. I
  seeded only when no such query was open.
- The database is shared, so a stuck query is on the live project too. Reads kept working.
- **Cause: not verified.** `ClientRead` means the database was waiting for the app's side to send
  the rest of the request. My guess is the pooler connection (`prepare: false`) on a slow network.
  I changed no code, as `AGENTS.md` says to stop after two failures.
- It needs a planner or owner decision before release: look into `lib/data/db.ts`, and check
  whether the live site can hit it.

## 7. Other things to know

- Data changed on the shared database during T057, T062 and T063, including the quickstart's leave
  insert. The sample company was reloaded after each; the live site showed those changes (and 500
  people) in between.
- A first browser script of mine pressed "Switch user" by mistake. It changed no data.
- The optional `speckit-git-commit` hooks were not run (only the coordinator commits).

## 8. Questions

1. After a refused exit, T051 has `exit-confirm.tsx` show "Back to <first name>'s profile", but the
   page already has that link at the top, so it shows twice. `routes.md` says "the same as the page
   shows" (one link). Which holds?
2. Does T060's "no function … takes an id from its caller" cover private helpers? If so the
   contract wording needs it.
3. May a file under `components/` import a plain value (not just a type) from `lib/domain/`?

## 9. Deviations from the task text

1. T063: "Exit while signed in" used a script for Sara's side, not a second browser.
2. T063: SC-001 was not timed validly.
3. T062: the listed "refused exit" is a refusal the page shows with no button; the subagent added
   one refusal through the action as well. Neither wrote a row.
4. T059: not every state was checked at run time (see section 4).

## 10. Parking lot

Three lines added: form-page loading screens, 14px inputs, the stuck query.
