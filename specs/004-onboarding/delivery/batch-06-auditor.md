VERDICT: IN SCOPE

# Audit: 004-onboarding batch 06 (T037, T038, T039 part, T040, T041, T042 part)

2026-12-04. Branch `feature/004-onboarding`, HEAD `cc8caab`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 06 builder report
(it is headed "Batches 06 and 07"). Builder questions 2 and 3 go to the planner as E2 and are not
treated as findings here.

## What I ran

- `npm test` (database variables unset): 1922 passed, 1 skipped (1920 plus the two new
  `PER_PERSON_FILES` rows). `npm run lint`: clean.
- `write-coverage`, `target-source`, `log-kinds` and `guard-coverage`: 75 passed.
- Searches for writes, importers and `sql.unsafe`.
- Not run: `build`, `db:check`, `measure`, the browser.

## Scope and process

- Three files changed: `scripts/measure.ts` (T037), `tests/target-source.test.ts` (T040),
  `components/activity/text.ts` (T041). No rule, guard, data, page, migration or package change.
- `tasks.md`: ticks only, on T037, T038, T040 and T041. T039 and T042 are rightly open.
- T040 to T042 ran on fresh Opus subagents, by the report.

## T041's one fix

"Employee", "Leave type" and "Days" in the log's field labels now come from
`APPROVALS_TEXT.columns`. The words are the same, so nothing on screen changes, and
`contracts/routes.md` ("Import these; do not type them again") asks for it. It is not `[Rule]` code,
so no failing test was needed. The existing tests pass.

## Checks

| Task | Result |
|---|---|
| T037 | Only Kabir's checklist address was added, loaded as Priya, Arjun and Kabir. Times reported (20 addresses), not judged, as the task says |
| T038 | No text changed. A search for the audience's name in `app/`, `components/`, `lib/` finds nothing |
| T039 | Open. What was not run is listed plainly |
| T040 | Every clause has a line. `home.ts` and `activity.ts` are in `PER_PERSON_FILES`. Confirmed: only the guard imports `onboarding-facts`; no `sql.unsafe` |
| T041 | One line per finding. One fixed; the rest parked, ruled or left with a reason |
| T042 | Open for SC-006 only. Confirmed: the one log insert is in `write.ts` and nothing updates or deletes the log; the only app insert into `onboarding_tasks` is `people-changes.ts:184` (the seed and `db:check` scripts have their own) |

## For the coordinator (none changes the verdict)

1. **Give T039 and T042 a home before release.** T043 ticks the lines of T013, T019, T028 and
   T036 only. Its walkthrough does not by itself cover T039's browser proofs (a failing Home part,
   the three error screens, keyboard, 320 px, axe) or T042's SC-006 count. Say so in the batch
   brief, or they can be missed.
2. **Speed to watch in T045.** On the laptop the script says FAIL (2 seconds or more) on `/`,
   `/my-leave`, next year's My leave, both profile rows and Sara's leave. `/` had a 3159 ms load;
   the own-profile median is 2050 ms. SC-012 is judged on the live URL.
3. The T038 report does not say the `plain-language` skill was run, which the task names.
   Confirm with the builder.
4. Builder question 1 (date fields): the log's filter already sets the same date-field options as
   003's forms. The "mm/dd/yyyy" hint in an empty field is covered by 003 C2. I did not see the
   served page.
