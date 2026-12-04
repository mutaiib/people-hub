# Batch 06: planner answers (002-people), amendment B7

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.**
Questions: `delivery/batch-06-builder.md` section 5, items 1 to 4.
Files changed: `contracts/changes.md`, `contracts/routes.md`, `tasks.md`. No screen text, file,
task or package added. Still 68 tasks.

## Answers

| # | Question | Answer | Doc changed? |
|---|---|---|---|
| 1 | §3 required tests still say "the first name in `names.already_exited.first`" | **Reword; my slip in B6.** B6's `names` table is the rule (full names; `messageText` cuts the first name), and the code is right to follow it. The test line now says full name | Yes: `contracts/changes.md` §3, `decideExit` tests. No code change |
| 2 | Should `editOwnContact` refuse an Exited row? | **Yes.** FR-018: "An Exited person's record MUST be read-only". Spec Assumptions: "An Exited person can't sign in and has no rights". `research.md` 4: rules are "checked against the data at the moment of saving", under the lock. The guard's look at the person's status happens before the lock, so an exit can slip in between. `editEmployee` and `exitEmployee` already check the locked row; own contact was the one change that did not (Principles II and IV). It refuses with the existing key `exited_read_only`; no new text. The person then lands on sign-in at their next click, as "Exit while signed in" already shows | Yes: `contracts/changes.md` §2 `editOwnContact` step 1; §3 one `decideOwnContact` test and one change-function test; T053, T054, T060 |
| 3 | A crafted post that leaves a field out, or sends it twice, clears it | **Accept, no change.** `contracts/changes.md` §3 takes `raw` as `Record<string, string \| undefined>` and "turns empty optional text into null"; `data-model.md` says "empty is stored as null". The sender can only do what the form lets them do anyway: clear their own phone, or (HR) a field HR may edit. Required fields left out are refused as empty. The change is logged like any other | No |
| 4 | After the exit action refuses, the confirm text and button stay | **Amend, small.** `contracts/routes.md` "Confirm exit" says "no button" when people report to the person or they are already Exited. That holds however the page learns of it. So the form shows the message and the link back only. Pressing the button again would only repeat the refusal, so this is tidiness, not safety | Yes: `contracts/routes.md` "Confirm exit", one bullet; T051 |

## Not asked, but checked (builder's section 6)

Deviations 2 to 4 and 6 fit the docs. On 3: `text.ts` may import a type from `lib/domain/`
(B5). On 5 (one `eslint-disable` line for two unused arguments of `exitEmployeeAction`): the
task's signature needs the arguments, so the line is fair; T061's review can prefer another
spelling.

## Code changes for batch 07, test-first

`[Rule]` work, on Opus. Tests first; watch them fail; then the code.

| Step | Task | File | Change |
|---|---|---|---|
| 1 | T053 | `lib/domain/people-decisions.test.ts` | Failing test: `decideOwnContact` with an Exited `current` → `exited_read_only`, full name in `names.exited_read_only.first`, no `set` |
| 2 | T053 | `lib/data/people-changes.test.ts` | Failing test: `editOwnContact` when the row loaded under the lock is Exited → that refusal, no `update`, no `activity_log` insert |
| 3 | T054 | `lib/domain/people-decisions.ts` | The Exited check in `decideOwnContact`, before the input check |
| 4 | T054 | `lib/data/people-changes.ts` | Only if step 2 still fails after step 3: pass the refusal on |

Not `[Rule]`, on Sonnet:

| Task | File | Change |
|---|---|---|
| T051 | `components/people/exit-confirm.tsx` | On `exit_has_reports` or `already_exited` from the action: the message and the back link only |

Question 1 needs no code. The contact form already shows a form error above the form, so the
new refusal needs no screen change.

## `/speckit-analyze` after B7

51 requirements, 68 tasks, coverage 100% (FR-018 gains test cases, not tasks). Constitution: no
conflict; Principles II and IV are better served (all four changes now decide on the locked
row). `[Rule]` check: the rule change sits in T053 and T054, both `[Rule]`; T051 is screen code.
0 critical, 0 high, 0 medium, 1 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | T051, T053, T054 | Ticked tasks carry B7 text not built yet | Expected, as with B1 to B6; batch 07 catch-up |

Still open for the coordinator from B4: the spec's "any calendar date" wording against the 1900
to 2100 limit (`delivery/b4-planner.md`).
