VERDICT: IN SCOPE

# Batch 08 audit: B8 catch-up (T051, T061), m2 run-time states (002-people)

Scope and process only: the four component files and the new test. Out-of-scope items: **none**.
One judgement call on the new test file (note 1).

## Every change has a task

Wording checked against the last commit (`48d5282`), not the working copy of the specs.

| File:line | Change | Task |
|---|---|---|
| `components/people/exit-confirm.tsx:24-33` | After a refused exit: message only, second back link removed; comment updated | T051 (B8); `routes.md`, "Confirm exit": the link is shown once |
| `components/people/text.ts:3,25,31` | `formatDate` uses `isCalendarDate` | T061 (B8); `research.md` 7 allows the import |
| `components/people/employee-form.tsx:16,131` | `NO_MANAGER` in place of `"none"` | T061 (B8) |
| `components/people/text.test.ts:54-59` | A year below 100 comes back as typed | T061 (B8) |
| `components/people/exit-confirm.test.ts` (new) | Both refusals: message, no link, no button. Before a refusal: text, button, Cancel | T051 (B8) |

## Behaviour

- Exit refusal: matches `routes.md`. The page's own top link is unchanged.
- `NO_MANAGER` is `"none"`: no change. No other `"none"` copy is left in `components/`.
- `formatDate`: by reading both checks, the difference is years 0000 to 0099, which now come back
  as typed. Real join and exit dates read as before.
- No new screen text.

## Process

- No commit by the builder; last commit is `48d5282`.
- No dependency, route, table, column or export added. No `NEXT_PUBLIC_*` in the diff.
- `git status` shows no change to spec, plan, contracts or `tasks.md`. Nothing new ticked; T063
  stays open.
- The builder's temporary script `scripts/.b08-activity.tmp.ts` is gone.
- m2 produced no code change, which matches the diff.
- `npm test`: 28 files, 962 tests pass. `npm run lint`: clean.

## Notes for the coordinator (not scope breaches)

1. **`exit-confirm.test.ts` is a new file that neither `plan.md` nor `tasks.md` names**, and T051
   does not ask for a test. I count it as in scope because it tests only the T051 (B8) change.
   `components/people/text.test.ts` is not in the plan's file list either. If the rule on new
   files is meant to cover test files, this needs a ruling.
2. **The failing run is only summarised** ("3 failed, 11 passed"). The task rules say to put the
   failing output in the report.
3. **m2 is only partly done:** the four form-page loading screens and the search submit were not
   seen at run time. The builder says so.
4. **The query hung twice more** (builder report, section 4), on the database the live site uses.
   The builder continued the m2 checks after the first one and stopped after the second. The cause
   is not verified.
5. **T063 and SC-008 stay open:** the speed run, SC-001 and the walkthrough were not run.

## Not checked

`npm run build`, `npm run db:check`, anything in a browser or the database, the speed figures and
the builder's failing run. I did not read the m2 finding in its source: one command of mine that
also searched `.delivery/` and opened the batch 07 reviewer report was denied, and I did not retry
those two reads.
