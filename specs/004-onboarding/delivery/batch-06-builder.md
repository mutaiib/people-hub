# Batches 06 and 07: builder report (004-onboarding)

**Who**: builder (Sonnet); T040, T041, T042 each on a fresh Opus subagent | **When**: 2026-12-04

## Result: green, with two tasks left open and one item not changed

`npm test`, `npm run lint` and `npm run build` pass. No browser walkthrough. Nothing committed.

- **T039 is not ticked.** Its browser proofs were not run.
- **T042 is not ticked.** Its last step, the SC-006 log count, needs changes to data.
- **The From and To date fields are unchanged.** They already work as 003's date fields do
  (section 4, Q1).

## 1. Tasks

| Task | State | Ran on |
|---|---|---|
| T037 measure address, local times | Done, ticked | builder |
| T038 plain-language pass | Done, ticked. No text changed | builder |
| T039 UI and dataviz review | **Part done, not ticked** | builder |
| T040 permission review | Done, ticked. Every clause passes | Opus subagent |
| T041 code review and simplify | Done, ticked. One fix | Opus subagent |
| T042 Principles IV and V | **Every check but SC-006 passes, not ticked** | Opus subagent |

### T037: speed on the laptop (reported, not judged; SC-012 is judged in T045)

`npm run build && npm start`, then `npm run measure`. 20 addresses, 6 users, 5 loads each. Every
load answered as the script expects, and the server log showed no error. The server is stopped.

| Address | Median | Slowest |
|---|---|---|
| `/sign-in` | 201 ms | 311 ms |
| `/api/status` | 197 ms | 1438 ms |
| `/` | 1330 ms | 3159 ms |
| `/people` | 718 ms | 934 ms |
| `/my-leave` | 1412 ms | 2253 ms |
| `/approvals` | 633 ms | 1254 ms |
| `/leave-settings` | 409 ms | 1185 ms |
| `/onboarding` | 674 ms | 1431 ms |
| `/activity-log` | 410 ms | 1557 ms |
| `/assistant` | 407 ms | 618 ms |
| `/people?q=an` | 973 ms | 1425 ms |
| `/people?status=exited` | 918 ms | 1232 ms |
| `/no-such-page` | 407 ms | 612 ms |
| `/people?department=<largest>` | 1020 ms | 1433 ms |
| `/people/<Meera's id>` | 1702 ms | 2455 ms |
| `/my-leave?year=2027` | 1330 ms | 2049 ms |
| `/my-leave/apply` | 1115 ms | 1836 ms |
| `/people/<own id>` | 2050 ms | 2651 ms |
| `/people/<Sara's id>/leave` | 1890 ms | 2804 ms |
| `/onboarding/<Kabir's id>` (Priya, Arjun, Kabir) | 1016 ms | 1395 ms |

Script verdict: `FAIL: 2 seconds or more` on `/`, `/my-leave`, `/my-leave?year=2027`, both profile
rows and Sara's leave. `/` has the slowest single load (3159 ms). **Watch it in T045.**

### T038: plain language

Read the three text files against `contracts/routes.md`. They match. No audience product names or
sales terms in `app/`, `components/` or `lib/` (search for the audience's name). No change.
Known wordings that need a contract change first stay parked ("had 1 days", "Empty → …").

### T039: UI review (`better-interface`, `dataviz`)

**Scope**: Home, Onboarding, a checklist, Activity log. Evidence: source, plus read-only page
requests to the local production build (no browser).

| Item | Result |
|---|---|
| Tab titles (FR-052) | Seen in the served pages: "Home", "Onboarding", "Kabir Das's checklist", "My checklist" (as Kabir), "Activity log", each with " · PeopleHub" |
| Refusal by address | Arjun on `/activity-log`: "You don't have access to this" |
| Loading, empty, error states | Present in the source |
| Refusal under "Mark as done" and "Approve" | `role="alert"` in the source. Not seen |
| "Overdue" without colour | A badge with the word, or "<n> overdue" as text |
| Filter form | Hidden legend; all four fields have labels |
| Headcount bars | Ranked, one colour (`--color-accent`), `aria-hidden`, every number as text |
| Contrast of the bar colour on the surface | From the theme's values: 17.2:1 light, 13.4:1 dark |
| Progress meter | Accent fill, `aria-hidden`, the value as text beside it |

One LOW finding, parked: the spoken name "Mark <title> as done" does not hold the visible words in
one piece (WCAG 2.5.3). The words are the contract's. No HIGH finding in what was read. No code
changed for T039, apart from the date question below.

**Not run, so T039 stays open**: one Home part failing while the others show; the temporary `throw`
proof of the three "We can't load …" screens; keyboard use and focus order; hearing the two
refusals; 320 px width; an axe run; rendered contrast. These need a browser. **They fit in T043's
walkthrough, or say if a targeted browser check should run now.**

### T040: permission review (Opus)

All clauses pass; the `security-review` identification step found nothing HIGH or MEDIUM.

| Clause | Result |
|---|---|
| Guard before any data function (pages, parts) | Pass; `tests/guard-coverage.test.ts` green |
| Each action re-checks | Pass: `onboarding/actions.ts:25-28`, `(app)/actions.ts:19-22` |
| `user.id` from the guard's `requireUser()` | Pass |
| No id passed to a data function | Pass (`listActivity`'s actor filter is a list filter, not such an id) |
| Only the guard imports `onboarding-facts` | Pass (`guard.ts:7`; otherwise test mocks) |
| `generateMetadata` guard order | Pass (`onboarding/[id]/page.tsx:28-34`) |
| Manager refused an Exited former report's checklist | Pass; guard test green |
| No `lib/data` or `lib/auth` in `components/` or client files | Pass |
| Lists use the guard's filters | Pass |
| Manager gets no HR part of Home | Pass |
| `listActivity` binds every filter value | Pass; no `sql.unsafe` |
| No phone, emergency contact or email outside the log's values | Pass |
| `home.ts` and `activity.ts` in `PER_PERSON_FILES` | Added; green |

Not verified: no browser or database check; typed-address refusals rest on tests and reading.

### T041: code review (high) and simplify (Opus)

| # | Finding | Verdict |
|---|---|---|
| 1 | `onboardingTaskTarget` keeps an Exited new hire's manager (`guard.ts:120`) | No change: Q2 |
| 2 | `hire_not_onboarding` never shows the first name | No change: ruled (batch 04 Q1) |
| 3 | A log page past the end says "No activity yet" | No change: parked (batch 05) |
| 4 | `/onboarding/[id]` reads the checklist twice | Parked |
| 5 | An unexpected error from "Approve" on Home shows in the part, not on the page error screen | No change: Q3 |
| 6 | "Who did it" is blank for a valid actor id not in the list | Parked |
| 7 | "Employee", "Leave type", "Days" typed again in `components/activity/text.ts` | **Fixed**: imported from `APPROVALS_TEXT`; same words |
| 8 | "had 1 days" | No change: parked |
| 9 | "Manager" typed again | No change: judgement call |
| 10 | `weekLine` builds "X to Y" itself | No change: own contract wording |
| 11 | `approveFromHomeAction` copies 003's approve action | Parked |
| 12 | Home approvals table copies 003's | Parked |
| 13 | `renderAction` written twice | No change: tidying only |
| 14 | `exitedLine` and `hire_exited` hold one sentence | No change: tidying only |
| 15 | `onboardingTaskTarget` return type spelled out | No change: parked (batch 01) |
| 16 | `PERSON_KEYS` written twice | Parked |
| 17 | `LOG_KINDS` not `as const` | Parked |
| 18, 19 | "Is a filter on?" written three times; `page` passed twice | No change: tidying only |
| 20 | `employeeStatusLabel` has no caller | Parked |
| 21 | Permission cases and guard filters repeat | Parked |
| 22, 23 | Extra `taskId` and rename; `offThisWeek` filters again | No change: tidying only |
| 24, 25 | `listMyTasks` filters in code; `loadNames` round trips | Parked |
| 26 | No `actor_id` index on `activity_log` | Parked (needs a migration) |
| 27 | Formatters built per row; hires × tasks loop | No change: tidying only |
| 28 | Three round trips under lock 7002 | Parked |
| 29 | When "Mark as done" shows is worked out in three places | Parked |
| 30 | "Off this week" row key | Parked |
| 31 | Lint-disable lines and `name` spread follow the project pattern | No change |
| 32 | Each Home part works out today | Parked |
| 33 | `PER_PERSON_FILES` kept by hand | No change: would be a new test |

No `[Rule]` code changed, so no new test.

### T042: Principles IV and V (Opus)

| Check | Result |
|---|---|
| `write-coverage`, `target-source`, `log-kinds` tests | Pass (59 tests) |
| Every write in `app/`, `lib/` is in `write.ts` or on `tx` inside `saveChange` | Pass. One test file, `approval-race.db.test.ts` (003, opt-in), sets up rows with the shared client; not an app write path |
| Only `insert into onboarding_tasks` is `people-changes.ts:184` | Pass |
| No `update` or `delete` of `activity_log` | Pass (`scripts/seed.ts` truncates all tables: the reset tool) |
| `completeTask` takes lock 7002 first | Pass (`onboarding-changes.ts:87`) |
| Every `tx` query awaited, one at a time | Pass |
| `npm run db:check` | Exit 0, all 17 lines PASS, nine tables, no balance column; it rolls itself back |
| No migration added | Pass |
| **SC-006: log count against changes saved, 15 kinds** | **Not done**: needs changes to data; no walkthrough in this batch |

## 2. Files changed (`git status --short`)

```
 M components/activity/text.ts                     (T041)
 M scripts/measure.ts                              (T037)
 M specs/004-onboarding/delivery/log.md            (the coordinator's, not mine)
 M specs/004-onboarding/delivery/parking-lot.md
 M specs/004-onboarding/tasks.md                   (ticks T037, T038, T040, T041)
 M tests/target-source.test.ts                     (T040)
```

(plus this report)

Data: nothing was changed. The measure run and my page requests only read; `db:check` rolls back.

## 3. Test output

Final run, after all changes:

```
npm test        Test Files  47 passed | 1 skipped (48)
                Tests  1922 passed | 1 skipped (1923)
npm run lint    eslint, no output
npm run build   exit 0
```

The two new tests since batch 05 are the two new `PER_PERSON_FILES` rows. No fix needed a failing
test first.

## 4. Questions (none answered by me)

1. **Date fields on Activity log.** `components/activity/log-filters.tsx` already sets what 003's
   leave forms set: `presentation="native"`, `format={formatDate}`, `placeholder=""`. In the page
   served for `?from=2026-12-04&to=2026-12-05`, the fields read "4 December 2026" and
   "5 December 2026", and send `from=2026-12-04` and `to=2026-12-05`. "mm/dd/yyyy" is the browser's
   own hint in an **empty** field, and 003's Start date and End date show it too. 003's contract
   says the page can't change it and no field is swapped to change it
   (`specs/003-leave/contracts/routes.md:106`, amendment C2; 003 T058: not a finding). So I changed
   nothing. If the empty hint must go, that is a contract change first. I did not open the check-05
   screenshots (outside the repo); if they show a **filled** field reading mm/dd/yyyy (for example
   while it has focus, when the browser draws its own parts), say so.
2. **Exited new hire, "Mark as done" (planner).** `contracts/permissions.md` "Exited people"
   (lines 94-97) says `onboardingTaskTarget` keeps the manager "as `leaveRequestTarget()` does".
   The code follows the contract, but `leaveRequestTarget()` as built sets the manager to null.
   Effect: a former Manager is refused the checklist page, but a hand-made post of the action
   answers `hire_exited`, which holds the first name. Nothing is saved. Which is meant?
3. **"Approve" on Home, unexpected error (planner).** `contracts/routes.md` "Actions" says the
   phase 1 screen shows. From reading the code (not seen), the part's own box catches it: the same
   words, "Something went wrong" and "Try again", inside that part. Change the contract or the code?
4. **T039 and T042.** When should the browser proofs and the SC-006 count run: in T043, or sooner?

## 5. Deviations from the task text

1. T039: the browser proofs were not run ("No browser walkthrough"). Left unticked.
2. T042: the SC-006 count was not run, for the same reason. Left unticked.
3. The brief's date-field fix: no change made (Q1).

## 6. Parking-lot ideas

Sixteen lines added: one from T039 (label in name), fifteen from T041.
