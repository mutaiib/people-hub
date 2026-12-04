VERDICT: IN SCOPE

# Audit: 004-onboarding batch 08 (T042a, T043 with T013, T019, T028, T036, T039, T042)

2026-12-04. Branch `feature/004-onboarding`, HEAD `a0e1a8e`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read the batch 08 builder report, and
my own earlier verdicts and the batch 04 and 05 builder reports as context.

## What I ran

- `npm test` (database variables unset): 1931 passed, 1 skipped. `npm run lint`: clean.
- Read the code diff against T042a and `contracts/permissions.md`.
- Opened 29 of the 67 screenshots.
- Not run: `build`, `db:check`, the browser, anything against the database.

## T042a ([Rule], E2)

| Check | Result |
|---|---|
| Code | Only what the task names: `hireStatus` in the one query and type, the one `managerId` line, two comments and the `employees.ts` line. The target gains no field |
| Untouched | `can()`, the filters, `lib/domain/`, the save, pages and actions |
| Tests | The named block, in the named place, nine cases; real `can()`. No existing test changed (one optional field on the mock's type) |
| Test first, Opus | By the report. The three failures shown are the three the task predicts; 1922 + 9 = 1931 |

The open Exited point from batches 01, 02+03 and 04 is closed.

## Scope and process

- Code changes are T042a only. `tasks.md`: ticks only; T044 and T045 open.
- The temporary proof changes are gone: nothing under `app/` differs from HEAD, no added `throw`,
  and `PAGE_SIZE` is 50.

## Walkthrough: ticks against screenshots

| Claim | Seen |
|---|---|
| Kabir: three Home parts; same balances as My leave; 63%, then 75% with the notice | Yes (02 to 05) |
| Arjun: three waiting; "Request approved." on Home; off this week; Onboarding shows Kabir only, no Manager column | Yes (12, 14, 15, 17). 12 to 14 are 29 s apart, under SC-002's 30 |
| Priya: 147 with 39, 33, 29, 21, 19, 6, as on People; five onboarding | Yes (24 to 26) |
| Last task makes Kabir Active; "This task is already done." | Yes (30, 31) |
| New people; "No manager" has Manager buttons; Exited checklist has none; Arjun refused | Yes (35b, 36, 38, 41) |
| Log: ten entries in order; "Status: Onboarding → Active" only on Priya's task; no ids | Yes (45, 46) |
| Filters, no-match text, paging with the filter kept | Yes (51, 52, 58) |
| One Home part fails; "Approve" error stays in its part; refusal on Approve; log error screen | Yes (59, 62 to 64) |
| SC-006: 20 changes, 20 rows, 15 kinds | The table adds up (10 in the walkthrough, the job title edit, 9 more). Newest rows seen (55) |

The database claims (log rows per task, the two queries at 0, count 8, the final `db:seed`) rest on
the report; I did not check them.

## For the coordinator (none changes the verdict)

1. **Two times in one log entry differ by a minute, and the report does not say so.** In 45, 46,
   52 and 55, "When" is a minute earlier than "Done at" or "Decided at". "When" is the database's
   clock; the other two come from the app's. This laptop's clock is not synchronised (NTP
   inactive), which very likely explains it. Compare the two on the live site in T045.
2. **T039 is ticked with limits.** No screen reader and no automated WCAG audit ran. Keyboard,
   320 px, contrast and loading skeletons rest on the report alone. The grey meter track is under
   3:1; the value is always text beside it. The label-in-name finding stays parked. Accept this
   before reading the tick as a full WCAG 2.2 AA pass.
3. The tasks ask for each line or box as pass or fail. The report groups them by person. The
   quickstart boxes themselves are the only line-by-line list.
4. Screenshots 65 and 66 (edit Sara, the exit question for Kabir) are not explained in the report.
5. The data was not reloaded between stories (disclosed; T043 asks for one sitting).
