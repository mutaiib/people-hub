# C2: planner answers to the remaining parked questions (003-leave)

**Who**: planner (Fable 5.2) | **When**: 2026-12-04 | **Not committed.** Docs only; no app code touched.
Asked: `delivery/batch-03-builder.md` section 4 (Q1, Q2), `delivery/batch-05-builder.md` section 4
(Q1 to Q6; the request named Q1 to Q5, the report has six), `delivery/batch-06-builder.md`
section 4, `delivery/batch-07-builder.md` section 4 (Q1 to Q4), and the coordinator's note in
`delivery/log.md` (19:4x: empty date fields show "mm/dd/yyyy").
Files changed: `contracts/changes.md`, `contracts/routes.md`, `plan.md` (two file-list lines),
`quickstart.md` (section 3, steps 2 and 3), `tasks.md`. `spec.md`, `data-model.md` and
`research.md` are unchanged.

## Read first

- **One code change comes out of this round: catch-up 1, `[Rule]`, for batch 09** (section 5).
  It is two changed tests and one changed line in a pure rule. Nothing a user can reach today
  changes.
- **Batch 08 has no catch-up.** T058 gets one sentence: the "mm/dd/yyyy" hint is not a finding.
- **Every other answer confirms the code as built** and writes it into the docs.
- **Batch 06 has nothing left**: C1 answered all ten of its questions.
- **These changes were applied without a separate owner approval step**, because the request said
  to write them (as with C1). Section 6 lists them so the coordinator can strike any.
- **I ran nothing.** I read code and docs; no test, build or query.

## 1. Answers: batch 03

| # | Answer | From | Docs changed |
|---|---|---|---|
| Q1 | **As built; the task text was wrong.** `COMMON_TEXT` holds "Page not found" and "Try again" only. "Something went wrong" is written once, in `app/(app)/error.tsx`, and the nine form pages render that file. `components/leave/text.ts` needs no entry for it | `contracts/routes.md:49` ("renders the default export of `app/(app)/error.tsx` … It writes no text"); `plan.md:238` | T002 (ticked; records the code as built) |
| Q2 | **No "(half day)", as built.** The overlap message shows the other request's date, or "start to end" | **NOT IN DOCS** (design gap). `contracts/routes.md` says "<dates of the other request>", and the "Dates of a request" label has a half-day form; but `details` carries only `start` and `end` (`contracts/changes.md` §1, `decideApply` step 3). Decided from `spec.md:602` ("Any overlap blocks. Two half days on the same date still overlap"): the half day does not matter for the refusal, and naming it could suggest the other half is free. `spec.md:401` (FR-013) asks only for the dates | `contracts/routes.md` (`overlap` row); `contracts/changes.md` §1 (`decideApply` step 3); T002 |

**Turned down for Q2**: adding `halfDay` to `details`. It changes built and reviewed `[Rule]`
code and its tests for a word that does not help the person choose other dates.

## 2. Answers: batch 05

| # | Answer | From | Docs changed |
|---|---|---|---|
| Q1 | **Yes, the contract's numbers were wrong; the builder's test is right.** One request can't need 2.5 days: a half day is one date (`spec.md:393`, FR-011). The line is now "used 16.5, allocated 18, request 2 → refused, available 1.5, needed 2" | `contracts/changes.md` §1, `decideApprove` tests | That test line |
| Q2 | **A missing requester row now gives `not_found`, with no `details`.** As built it gives `requester_exited` with no name, and the message would read "undefined has exited" (`components/leave/text.ts:323`). It can't happen today: every request points at an employee row, and no employee is deleted (`data-model.md:17`). Still, a guard should not be able to print that. Exited stays `requester_exited` with the first name | **NOT IN DOCS** (design gap). The contract asked for `details.firstName` in a case that has no name | `contracts/changes.md` §1: `decideApprove` step 3 and the test lines of `decideApprove` and `decideReject`. **Catch-up 1** |
| Q3 | **Yes, as built**: a request whose leave type is not in the snapshot has no limit to check, and the approval goes on. No leave type is ever deleted (`data-model.md:94`), so this is a guard. `typeName` is never needed there, because no balance refusal can follow | **NOT IN DOCS** (design gap) | `contracts/changes.md` §1, new "The request's leave type at step 5" |
| Q4 | **As built: a switched-off type is checked like any other.** No new test | `spec.md:337` ("Requests already made can still be approved, rejected or cancelled"); `quickstart.md` section 3, step 3: the race test's type is switched off and one approval must succeed in each of its 100 rounds | The same new paragraph |
| Q5 | **As built**: code from `makeCode` (`zz_race_test`), unpaid, sort order highest + 1 | **NOT IN DOCS** (design gap). The values follow `decideAddLeaveType` (`contracts/changes.md` §1) | `quickstart.md` section 3, step 3 |
| Q6 | **As built**: the first HR Admin on the sign-in list; any Active person not on that list | Partly in docs: step 2 already said "not a sign-in user" and "one HR Admin" | `quickstart.md` section 3, step 2 |

**Turned down for Q2**: leaving it as built with a note. Cheap to fix now; batch 09 is the
`[Rule]` review batch and would raise it anyway.

## 3. Answers: batch 06

None open. C1 answered Q1 to Q10 (`delivery/c1-planner.md`, section 2).

## 4. Answers: batch 07 and the coordinator's note

| # | Answer | From | Docs changed |
|---|---|---|---|
| Q1 | **Yes, the contract now limits the count, as built**: no count while the two dates' years are more than one apart. The server refuses such dates anyway | **NOT IN DOCS** (design gap). `spec.md` FR-014 (one calendar year, this year or next); messages `crosses_year`, `year_not_allowed` | `contracts/routes.md`, "Apply for leave"; T024 |
| Q2 | **Only with the count, as built.** The sentence explains the number; with no number it explains nothing | **NOT IN DOCS** (design gap). The contract said only "under the count" | `contracts/routes.md`, "Apply for leave"; T024 |
| Q3 | **As built**: the page's text goes in as the form's children, so the form can hide it after a form error | `contracts/routes.md:190` ("The form shows the message only: no text, no button and no second link") asks for the result; T037's four props could not give it | T037; `plan.md` file list. Also recorded there: `cancelLeaveAction` returns `not_found` when `getRequestSummary` finds nothing (builder's section 5), which matches T054 for holidays |
| Q4 | **As built**: `LeaveErrorSummary` and `useAttempt` are exported from `components/leave/apply-form.tsx`. No new file. A shared helper with 002's form is already in the parking lot (last line) | **NOT IN DOCS** (design gap). The plan names no file for it, and the scope rules forbid an unnamed file | `plan.md` file list; T024 |
| Note | **"mm/dd/yyyy" stays. It is the browser's hint, not ours.** The leave date fields are built exactly as 002's "Join date": the browser's own field, filled dates shown as "3 December 2026", our placeholder empty. The empty hint follows the browser's language: US English shows "mm/dd/yyyy", Indian or British English shows "dd/mm/yyyy". The check ran in a US English browser. A page can't set that hint | `specs/002-people/contracts/routes.md:77` ("empty, it shows the browser's own hint"), which 003's `contracts/routes.md:4` keeps in force; `components/leave/apply-form.tsx:106`, `holiday-form.tsx:67` | `contracts/routes.md`, "A date" row; T058 (not a finding; do not swap the fields) |

**Turned down for the note**: text fields with our own "dd/mm/yyyy" hint. That is a new kind of
field, new parsing and new messages on three forms, against a contract that says "date". For the
walkthrough and the demo, a browser set to English (India) or English (UK) shows day first.

## 5. Catch-ups

| # | Batch | `[Rule]` | What | Where it is written |
|---|---|---|---|---|
| 1 | 09 | Yes (Opus, test-first) | In `lib/domain/leave-decisions.test.ts`, the two null-requester cases (now lines 740 and 941) expect `formError: 'not_found'` with no `details`. See them fail. Then in `lib/domain/leave-decisions.ts`, the shared check (`checkDecidable`, step 3) returns `not_found` for a null requester and keeps `requester_exited`, with the first name, for an Exited one. Nothing else changes; `lib/data/leave-changes.test.ts` uses only the Exited case | T060 (first step); `contracts/changes.md` §1 |

Batch 08: none.

## 6. Every doc change, in one list

| Document | Change |
|---|---|
| `contracts/changes.md` §1 | `decideApply` step 3: `details` does not carry the half day. `decideApprove` step 3 split (null → `not_found`; Exited → `requester_exited`). New paragraph "The request's leave type at step 5". Test lines: null requester for approve and reject; the "0.5 over" numbers |
| `contracts/routes.md` | "A date" row: the date fields and their empty hint. "Apply for leave": when the help text shows; no count across more than one year. `overlap` row: never "(half day)" |
| `plan.md` | Two file-list lines: what `apply-form.tsx` also exports; `confirm-form.tsx` takes children |
| `quickstart.md` section 3 | Step 2: which HR Admin and person. Step 3: code, unpaid, sort order |
| `tasks.md` | New "(C2)" marker in the format list. C2 text in T002, T024, T037 (all ticked; they record the code as built, no rework), T058 and T060. No task added, removed, re-tagged or re-ticked |

`tasks.md` also holds the builder's three new ticks (T001, T002b, T030). I left them as they are.

## 7. What I could not check

- **None of this has run.** Catch-up 1's line numbers are from reading the test file today.
- **The hint in an Indian or British English browser.** I state how browsers behave; nobody has
  looked at these pages in one. A one-minute look during T062 would settle it.
- **Q2 of batch 07** rests on the builder's report that the help text shows with the zero text
  too. I did not read that part of the form.

## 8. `/speckit-analyze` after C2

71 requirements (59 FR, 12 SC), 66 tasks, 34 `[Rule]`, 50 ticked. Coverage 100%: every FR and SC
is named in the tasks, plan or contracts; no requirement or task was added or removed.
Constitution: no conflict. `[Rule]` check: catch-up 1 changes a domain rule and sits in T060,
which is `[Rule]`; T002, T024, T037 and T058 gain only notes on screens and stay untagged.
0 critical, 0 high, 0 medium, 5 low. 0 ambiguities, 0 duplications, no placeholder left.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | `contracts/changes.md` §1 (`decideApprove` step 3); T026, T027 (ticked) | Until catch-up 1 is built, the code gives `requester_exited` for a null requester and the contract says `not_found`. Unreachable today | Closes with T060's first step |
| I2 | Inconsistency | LOW | `contracts/routes.md` ("Dates of a request" and the `overlap` row) | "Dates of a request" has a half-day form, and the overlap message now says it never uses it | Stated in the row itself. Leave it |
| U1 | Underspecification | LOW | `contracts/routes.md`, "Apply for leave"; T024 | The two C2 rules for the live count have no automated test (components have none by plan) | T058 checks the count by hand |
| U2 | Underspecification | LOW | `contracts/changes.md` §1, "The request's leave type at step 5" | A request of a switched-off type has no unit test; only the race test covers it, and that runs on request | Accept. It runs in T062 |
| I3 | Inconsistency | LOW | `delivery/batch-plan.md` (batch 09) | Batch 09 is "reviews"; it now starts with one small rule change | Nothing to do. T060 already allows test-first fixes to `[Rule]` code |

C1's I1, I2, U1 and U2 still stand as accepted. C1's I3 and I4 are closed: this is the planned
round, and T001 and T002b are ticked.

**Next actions**: none blocks. Batch 08 goes ahead as it is. Batch 09 starts T060 with
catch-up 1. The optional commit hooks before and after analyze were not run; only the
coordinator commits.
