VERDICT: IN SCOPE

# Audit: 003-leave batch 10 (T061a; T062 with T018, T025, T034, T038, T041, T049, T055)

2026-12-04. Branch `feature/003-leave`, HEAD `61b861b`, uncommitted changes only. `.delivery/` and
`.env*.local` were not opened. In the delivery folder I read only the batch 10 builder report.

**One thing to close before commit: part of T018 has no evidence (finding 1).**

## What I ran

- `npm test` (database variables unset): 1560 passed, 1 skipped. `npm run lint`: clean.
- Viewed all 13 screenshots.
- Not run: `build`, `db:check`, `test:race`, `db:seed`, the walkthrough itself.

## Scope and process

- Code changes are T061a only: `lib/auth/guard.ts`, `lib/data/leave-facts.ts`,
  `lib/auth/guard.test.ts`. No page, action, rule or `can()` change. No walkthrough fix.
- `quickstart.md`: box ticks only. `tasks.md`: the nine ticks. T063 and T064 stay open.

## T061a

- Matches the task and `contracts/permissions.md` (C3): the query adds `requesterStatus`, the
  type and two comments are updated, `leaveRequestTarget` gives `managerId: null` for an Exited
  requester, and the target gains no field.
- The five named tests are there (nine cases). No existing test changed.
- Test-first: the reported failures are the three the task predicts (3 failed, 1557 passed),
  and the totals fit the 1560 passing now. Opus use rests on the report.

## T062 and the story ticks

The quickstart boxes all have a matching line in the report. The screenshots agree with what
they show: Sara's cards (18, 0, 3, 15), the 3-day count from Thursday to Monday, the cancel
page, Arjun's list with no Manager column, the empty-comment refusal, the approved and rejected
rows on Sara's leave, Leave settings and its forms. Most other boxes (refusals, balances, the
log, the Exited requester) have no picture and rest on the report.

| Check | Result |
|---|---|
| Four commands and the race test | `test` and `lint` confirmed. `build`, `db:check`, 100 race rounds and the seed counts: report only |
| T025, T034, T038, T041, T049, T055 database checks | Reported as passing. The log rows are not listed ("rows as described") |
| T061a browser proof (Exited requester boxes) | Reported in detail. No picture |
| T018 | See finding 1 |

## Findings

1. **T018 extra step not reported.** T018 also says "open My leave as Priya, Arjun and Kabir".
   The report does not mention Kabir, or opening My leave as Priya or Arjun. Have the builder
   do it or point to where it was seen, or untick T018 until then.
2. **Screenshot claim is wrong for one picture.** The report says the Next.js dev badge was
   hidden. In `02-sara-apply-form.png` it shows and covers "Switch user". Retake it before any
   use in the pitch or README.
3. `05-arjun-reject-request.png` shows "Enter a comment…" over a box that already holds a
   comment (typed after the refusal). Correct as evidence, confusing as a demo picture.
4. **Timings are scripted.** The report gives 15.7 s to apply (SC-004) and 5.9 s to approve
   (SC-003), with forms filled and clicked by script. This shows the app is quick enough, not
   how long a person takes.
5. Some report rows are thin. For Study leave, Volunteer day, switching a type off and "set
   Annual 2027 to 20", it says "Pass" without saying Sara's card or apply form was seen. T062
   asks for pass or fail per box; the rows are grouped.

## Noted

- Ticking boxes in `quickstart.md` is disclosed, and the story tasks ask for it.
- The walkthrough and race test wrote to the shared database, which the live site also uses.
  The report says it was reloaded at the end (150 employees, 0 log rows).
