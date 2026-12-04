# Batch 02: planner answers (002-people), amendment B2

**Who**: planner (Fable) | **When**: 2026-12-04 04:58 | **Not committed.**
Questions: `delivery/batch-02-builder.md` section 4, items 1 to 11.
Files changed: `contracts/changes.md` and `tasks.md` only. No scope or behaviour changed.
Line numbers are as the files stand after B2.

## Answers

| # | Question | Answer | Doc changed? |
|---|---|---|---|
| 1 | Form field names | NOT IN DOCS (design gap). **Accept** the builder's nine camelCase names. They are now the contract: `FieldName`, the keys of `raw`, `EmployeeInput` and `fieldErrors`, and each form field's `name`. `EmployeeInput` always holds `phone` and `emergencyContact` (null on Add), which fits `data-model.md` "Add: … `phone`, `emergency_contact` … stay empty". Column names stay in queries and in the log only (`data-model.md`, "Field names in `before` and `after` are the column names") | Yes: `contracts/changes.md` §3 "`employee-input.ts`", first paragraph; T035 |
| 2 | `MessageKey` written twice | The docs already name the owner: T019 says `employee-input.ts` exports "the `EmployeeInput`, `FieldName` and `MessageKey` types that the other files use". `text.ts` was written earlier (T002), so it had to hold its own copy. A file in `components/` may import from `lib/domain` (only `lib/data` and `lib/auth` are barred). So: one source, and `text.ts` imports it | Yes: `contracts/changes.md` §2 (under `ChangeResult`); T035 does the import, first |
| 3 | `names.first` for `already_exited` and `exited_read_only` | NOT IN DOCS (design gap). `contracts/routes.md` "Messages" needs a first name for `already_exited` and a full name for `exited_read_only`, and `names` is the only carrier. **Accept** the builder's proposal: both go in `names.first`. The contract now has a table of what `names` holds for every key that needs it | Yes: `contracts/changes.md` §3 "`people-decisions.ts`" (the `names` table; the `decideEdit` and `decideExit` test lines) |
| 4 | Email check is literal; `@company.com` passes | **Accept as built**: it is exactly the rule in `data-model.md` "Field rules", `work_email` ("one `@`, no spaces, a dot in the part after `@`"). Not changed, because it is not on the B2 list and it changes what is refused. See "For the coordinator" below | No |
| 5 | Lengths count code points; an unknown role gives `role_required` | **Accept** both. The database counts the same way (`char_length` in the `employees.full_name` check, foundation migration), and `data-model.md` "Field rules" gives `role` only `role_required` and `role_has_reports`, so `role_required` is the only key that fits | No |
| 6 | `addDays` throws on bad text | NOT IN DOCS (design gap). **Keep the throw.** The contract now says: `addDays` throws when the date is not a real calendar date, and callers check first. Principle III wants the boundary tested, so two test lines are added | Yes: `contracts/changes.md` §3 "`dates.ts`"; T012 (two tests; they should pass at once, and only record the rule) |
| 7 | `checkExit` order | NOT IN DOCS as a rule, though §2 `exitEmployee` step 2 already lists `already_exited` first. **Accept** the builder's order; it is now stated, with one test line (an Exited person with 2 reports → `already_exited`) | Yes: `contracts/changes.md` §3 "`reporting.ts`"; T014 |
| 8 | `diffFields` treats missing as null and compares with `===` | **Accept.** The contract says "`null` and `undefined` count as the same", and every field phase 2 logs is text, an id, a date or null (`data-model.md`, "`activity_log`"). Note for the phase 3 planner, who reuses it: plain values only | No |
| 9 | `fake-tx.ts` answers helper calls such as `tx(rows, "id")` | **Accept, keep it.** It is needed, not ahead of need: T033 says "Insert the checklist rows in one statement" and T042 says "Build the `update` from the keys of `set` only", and both tests (T032, T041) run on this fake | No |
| 10 | Limits of the write-coverage test | The contract asks only for `sql` tagged templates, so the test is right as built. The gaps (`sql.unsafe`, a renamed client, `truncate`, `merge into`) are now listed in the contract and handed to the T060 review to check by reading | Yes: `contracts/changes.md` §1 "Coverage test"; T060 |
| 11a | Should the id-parameter check count destructured names? | NOT IN DOCS (design gap). **Yes.** Otherwise `({ employeeId })` would bring back the id argument that research 2a removed. `({ employeeId })` and `({ id: employeeId })` both fail | Yes: `contracts/changes.md` §5 "Coverage test"; T066 (test-first: scanner checks fail, then the scanner changes) |
| 11b | The check should fail, not skip, once the files exist | **Yes** (the batch 01 reviewer is right: a skip that never ends checks nothing). T028 makes the `people.ts` check always run; T033 does the same for `people-changes.ts`. Both are `[Rule]` tasks, so the guard's test is changed on Opus | Yes: same contract paragraph; T028, T033 |

## What the builder does next with B2

In ticked tasks, as with B1 (test first, on Opus, all `[Rule]`): T012 (two `addDays` tests), T014
(one `checkExit` test), T066 (destructured names in the scanner). The rest rides in tasks not yet
started: T028, T033, T035, T060. Items 1, 3 and 7 need no code change now: the code already does
what the contract now says.

## For the coordinator

- **Item 4, your decision.** FR-013 says the work email "MUST be a valid email address". The
  design rule in `data-model.md` lets `@company.com` through, because it never says the part
  before the `@` must not be empty. If you want it closed, the smallest change is five words in
  that rule ("at least one character before the `@`"), one test line in §3, and a small
  test-first change in `employee-input.ts`. I have not applied it.
- Deviation 2 in the builder's report (a plain null instead of `tx.json(null)`) stores the same
  value the contract asks for ("`before` null"). No ruling was asked; I see no conflict.

## `/speckit-analyze` after B2

51 requirements, 67 tasks, coverage 100% (the tables did not change). Constitution: no conflict.
`[Rule]` check: every B2 change to rule code or its tests sits in a `[Rule]` task (T012, T014,
T066, T028, T033, T060). T035 is not `[Rule]`: it only moves a type import in screen text.
0 critical, 0 high, 1 medium, 1 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| U1 | Underspecification | MEDIUM | `data-model.md` "Field rules", `work_email`; FR-013 | An address with nothing before the `@` passes the design rule | Item 4 above: coordinator decides |
| I1 | Inconsistency | LOW | T012, T014, T066 | Three ticked tasks now carry B2 text that is not built yet | Expected, as with B1. The ticks hold again once the next batch applies B2 |

Nothing blocks batch 03.
