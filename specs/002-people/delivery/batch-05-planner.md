# Batch 05: planner answers (002-people), amendment B6

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.**
Questions: `delivery/batch-05-builder.md` section 5, items 1 to 7.
Files changed: `contracts/changes.md`, `contracts/routes.md`, `tasks.md`. No screen text, file,
task or package added. Still 68 tasks.

## Answers

| # | Question | Answer | Doc changed? |
|---|---|---|---|
| 1 | Two messages share one `names`, so the Role message shows the wrong person | **Amend: `names` is keyed by message key.** The docs do not cover two messages at once (design gap). The other option, skipping the role check when the manager has an error, would break "A refusal lists every field error it finds, not only the first" (`contracts/changes.md` §3). So each message gets its own entry: `names.manager_loop`, `names.role_has_reports`, and so on. Nothing can then show another message's name | Yes: `contracts/changes.md` §2 (`ChangeResult`) and §3 (`Refusal`, the `names` table, one new `decideEdit` test) |
| 2 | `checkRoleChange` runs on every edit | **Amend: only when the role changed.** FR-025 and the spec's Clarifications say "A role can't **change** to Employee while people report to that person". The contract already does this for the manager ("checked only when it changed. So HR can still edit the job title…"); the role now follows the same line, for the same reason | Yes: `contracts/changes.md` §2 `editEmployee` step 3 and the note under it; one new test |
| 3 | Messages use the stored name, not one typed in the same save | **Accept.** A refused save changes nothing, so the stored name is the person's name. Now said in the contract, with a test | Yes: one sentence in the `names` note; one test |
| 4 | "First name is the first word" is written twice | **Amend: once, in `components/people/text.ts`.** T002 put `firstName()` there, and `contracts/routes.md` defines it as screen text ("`<first name>` is the first word of the full name"). A rule file can't import from `components/`. So the rules now hand over **full names** only, and `messageText` cuts the first name where the message wants one. The private helper in `people-decisions.ts` goes | Yes: the `names` table (all full names); T002, T040 |
| 5 | The edit page reads the current manager through `employee.view` and `getProfile` | **Amend: `getEmployeeForEdit` returns the manager's `fullName` and `jobTitle`.** The builder's way is inside the contract, but it reads the manager's direct reports for nothing and asks the guard twice more. The two fields are the same ones the manager list already shows HR (`listManagerChoices`, same `employee.edit` grant), so nothing new is exposed | Yes: `contracts/changes.md` §4; T043, T044 |
| 6 | Exited person's edit page keeps the heading "Edit <full name>" | **Accept.** The page's heading 1 and link back are listed for the address as a whole; the Exited line only removes the form. A page needs its heading, and FR-041 makes it the tab title. Now said in words | Yes: `contracts/routes.md` "Edit employee", one sentence |
| 7 | A filled "Join date" shows Astryx's "January 15, 2024"; the profile shows "15 January 2024" | **Fine for now; one look-up added.** Principle VIII: Astryx components only, so the field's look is Astryx's. My B5 sentence said "the browser's own date field", which was wrong for a filled field; corrected. T059 (UI review) now checks whether the component can be set to day, month, year, and sets it if so. If it can't, it stays, and the design pass after phase 5 can pick it up | Yes: `contracts/routes.md` "Labels", one sentence; T059 |

## Not asked, but checked (builder's section 6)

Deviations 2 to 6 fit the docs: a narrower `set` type, a `loadSnapshot` flag and an extra test
change no behaviour; `revalidatePath` before every redirect is what `contracts/routes.md` says
("Each action calls `revalidatePath('/people', 'layout')` before it redirects").

## Code changes for batch 06, test-first

`[Rule]` work, on Opus. Tests first; watch them fail; then the code.

| Step | Task | File | Change |
|---|---|---|---|
| 1 | T039 | `lib/domain/people-decisions.test.ts` | Three new failing tests: loop plus role change in one save (the Vikram case); Employee with reports, role unchanged → ok; refused save with a new name typed → stored name. Existing `names` checks move to the per-key shape with full names |
| 2 | T040 | `lib/domain/people-decisions.ts` | `Refusal.names` keyed by message key, full names as stored; `checkRoleChange` only when the role changed; delete the first-name helper |
| 3 | T043 | `lib/data/people.ts` | `getEmployeeForEdit` also returns the manager's `fullName` and `jobTitle` (left join, same query) |
| 4 | T036, T043 | `app/(app)/people/actions.ts` | `FormState.names` takes the per-key shape. Type only; the actions already pass `names` through |
| – | – | `lib/data/people-changes.ts` | No logic change. It passes the refusal through; only the `ChangeResult` type follows |

Not `[Rule]`, on Sonnet, after step 2:

| Task | File | Change |
|---|---|---|
| T002 | `components/people/text.ts`, `text.test.ts` | `messageText` takes one key's entry and cuts the first name itself; two new tests |
| T035 | `components/people/employee-form.tsx` | Pass `names?.[key]` for each message |
| T044 | `app/(app)/people/[id]/edit/page.tsx` | Use the manager fields from `getEmployeeForEdit`; drop the three extra calls |

Then check the Vikram case in a browser: manager Arjun, role Employee, save. The Manager field
names Arjun and Vikram; the Role field says "7 people report to Vikram. Give them a new manager
first."

US5 (T046 to T052) builds on the new shape from the start: T046, T047 and T050 carry a B6 note.

## `/speckit-analyze` after B6

51 requirements, 68 tasks, coverage 100% (no requirement or task added). Constitution: no
conflict. `[Rule]` check: every B6 change to a rule, to a guarded data function or to the actions
file is in a `[Rule]` task (T039, T040, T043, T036, T046, T047, T050). T002, T035, T044 and T059
change screen code only. 0 critical, 0 high, 0 medium, 2 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | T002, T035, T036, T039, T040, T043, T044 | Ticked tasks carry B6 text not built yet | Expected, as with B1 to B5; batch 06 catch-up |
| A1 | Ambiguity | LOW | T059; `contracts/routes.md` "Labels" | Whether the Astryx date field can show day, month, year is not known until it is looked up | T059 looks it up and reports; either result is allowed |

Still open for the coordinator from B4: the spec's "any calendar date" wording against the 1900
to 2100 limit (`delivery/b4-planner.md`).
