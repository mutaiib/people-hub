# Batch 04: planner answers (002-people), amendment B5

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.**
Questions: `delivery/batch-04-builder.md` section 5, items 1 to 7 (item 8 is parked).
Files changed: `contracts/changes.md`, `contracts/routes.md`, `research.md`, `tasks.md`, and for
the reviewer's finding 1 also `plan.md`. No behaviour or screen text changed. Four small files
and one task (T068) were added for finding 1.

## Answers

| # | Question | Answer | Doc changed? |
|---|---|---|---|
| 1 | Scanner: should `({ employeeId: id })` fail? And `input.employeeId`? | **Yes to the first.** The rule is "a function in `lib/data/` that reads or changes one employee has no employee id parameter. The id comes only from `grantedEmployeeId`" (`contracts/changes.md` §5, "Rule for data functions"). With `({ employeeId: id })` the caller still passes an id; B2 named only the bound name, which was too narrow. The property name now counts. **`input.employeeId` on a plain object** can't be seen by a scan of parameter lists, and T053's test already needs `input` to be able to hold a stray `employeeId` that is ignored. So that one goes to the T060 review, by reading | Yes: `contracts/changes.md` §5 "Coverage test"; T066 (self-tests first); T060 |
| 2 | Empty template: no checklist insert | **Accept.** The contract already wants the outcome ("an empty template → ok with no tasks and `checklist_tasks` 0", §3 `decideAdd`), and `data-model.md` says the code never assumes 8. The step now says to run no insert when there are no rows | Yes: `contracts/changes.md` §2 `addEmployee`, step 4 |
| 3 | `decideAdd`: `after` holds `id` and `status`; every check runs even when other fields fail | **Accept both.** `data-model.md` "`activity_log`": the add row's `after` is "every field set on add, plus `checklist_tasks`", and "what each change sets" lists `id` and `status = 'onboarding'` for Add. `contracts/changes.md` §3: "A refusal lists every field error it finds, not only the first" | No |
| 4 | `people-decisions.ts` takes `LogEntry` from `lib/data/write`; it repeats the `none` reading | **Amend, both.** Principle III and plan.md ("Rules live in `lib/domain/` as pure functions") keep the rules free of the data layer; `lib/data/write.ts` imports `server-only` and the database client. A type import does not run them, but it points the wrong way. `LogEntry` moves to `lib/domain/change-log.ts`, the file that already owns the log's `before` and `after`; `write.ts` imports it. And `employee-input.ts` exports its one reading of `none`, since §3 says that file is where "the manager value `none` becomes null" | Yes: `contracts/changes.md` §1 (where `LogEntry` lives) and §3 "`employee-input.ts`"; T008, T010, T019, T031 |
| 5 | The form imports `FormState` from `actions.ts` (T036), but `research.md` 7 says a component declares its own props | **Accept the build; T036 wins, and the research line was too wide.** That line (added in the sync check) was about row types from `lib/data`, which 001's test forbids. `actions.ts` is not `lib/data` or `lib/auth`, and T036 says in words "Export the `FormState` type the forms use". The research line now says what a component may import | Yes: `research.md` 7, one sentence |
| 6 | The join date field follows the browser's format | **Accept.** `contracts/routes.md` "Add employee" gives the field's kind as "date", which is the browser's date field. The label "3 December 2026" is for dates the app shows. The labels table now says so | Yes: `contracts/routes.md` "Labels used on every screen", one sentence |
| 7 | The comment on `saveChange` does not mention the grant check | **Update the comment.** My B4 line on T010 said "Change nothing else", which wrongly ruled the comment out. It now allows the comment | Yes: T010 |

## Not asked, but checked (builder's section 6)

- Deviation 4 (the add action reads seven fields, not nine): fits B2, "`phone` and
  `emergencyContact` … are null when the form has no such field (Add)". Accept.
- Deviation 6 (`addDays` messages and an extra guard for an impossible `n`): the contract fixes
  when it throws, not the words. Accept.

## What the builder does next with B5

All in `[Rule]` tasks, on Opus: T066 (scanner: self-tests fail first, then the change); T008,
T010, T031 (move `LogEntry`, comment, imports) and T019, T031 (the `none` reading). The moves
change no behaviour, so their proof is that the existing tests stay green unchanged, plus
`npm run lint` and `npm run build`. Nothing here blocks batch 05; T039 onward builds on
`people-decisions.ts`, so do the T031 move first.

## Added to B5: reviewer's findings (`delivery/batch-04-reviewer.md` section 5)

### Finding 1 (major): `/people/new` has no `error.tsx` → one new task, T068

The reviewer is right, and it is a plan gap, not a build fault. `contracts/routes.md` "Actions"
says "Something unexpected → the phase 1 error screen, 'Something went wrong' and 'Try again'",
and Principle VIII wants a correct error state on every screen. But the plan's file tree named
an `error.tsx` only for the directory and the profile. Next.js uses the nearest one above a
page, so `/people/new` would show "We can't load the directory.", and the coming edit, exit and
contact pages would show "We can't load this profile."

**Ruling for all four form pages now**, so it is not found again in batches 05 to 07: each gets
its own `error.tsx` that shows the phase 1 screen.

| Document | Change |
|---|---|
| `plan.md`, file tree | Names the four files: `new/error.tsx`, `[id]/edit/error.tsx`, `[id]/exit/error.tsx`, `[id]/contact/error.tsx` |
| `contracts/routes.md`, "Addresses" | One bullet: these four addresses show "Something went wrong" and "Try again" on an unexpected failure; only `/people` and `/people/[id]` show the "We can't load …" texts |
| `tasks.md` | New **T068** (US3, not `[Rule]`: it calls no guard and holds no rule), placed after T038 and run before US4. Each file renders the default export of `app/(app)/error.tsx`, so the words stay in one place and no new text is written. It has a proof step (a temporary throw on `/people/new`). Order line and coverage table updated |

No new screen text: both phrases are phase 1's (`specs/001-foundation/contracts/routes.md`).

### Finding 2 (minor): the form imports `FormState` from `actions.ts`

Already answered above (question 5): accept the build; `research.md` 7 now says a form may import
that type. No further change.

No other finding in that section is a doc gap.

## `/speckit-analyze` after B5

51 requirements, 68 tasks (T068 added), coverage 100%. T068 traces to SC-009, Principle VIII
and `contracts/routes.md`. Constitution: no
conflict; Principle III is better served (no rule file imports the data layer). `[Rule]` check:
every B5 code change is in a `[Rule]` task. 0 critical, 0 high, 0 medium, 2 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | T008, T010, T019, T031, T066 | Ticked tasks carry B5 text not built yet | Expected, as with B1 to B4 |
| U1 | Underspecification | LOW | `tests/target-source.test.ts` | The scan can't see `input.employeeId` on a plain object | Now a named line in T060 |

Still open from B4 for the coordinator: the spec's "any calendar date" wording against the 1900
to 2100 limit (`delivery/b4-planner.md`, "For the coordinator", item 1).
