VERDICT: PASS

# Batch 06 (with 07) review: 004-onboarding T037, T038, T039 (part), T040, T041, T042 (part)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/004-onboarding`, on top of `cc8caab`. I reviewed
the uncommitted changes only:
- `components/activity/text.ts`, the T041 fix;
- `scripts/measure.ts`, T037;
- `tests/target-source.test.ts`, T040;
- the ticks in `tasks.md`.

I also checked the builder's review claims for T040, T041 and T042 against the code. I did not
read the rest of `specs/004-onboarding/delivery/`, `.delivery/` or `.env*.local`. I changed no
code. As asked, Q2 (the Exited new hire's task target) and Q3 (an unexpected error from "Approve"
on Home) are going to the planner as E2, so they are not findings here.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` | 47 files pass, 1 skipped. 1922 tests pass. Batch 05 had 1920; the 2 new tests are the 2 new `PER_PERSON_FILES` rows |
| `npx tsc --noEmit` | ok |
| `npm run lint` | exit 0 |
| `fieldLabel` after the T041 fix, run with `tsx` | `employee_id` → "Employee", `leave_type_id` → "Leave type", `days` → "Days". These are the same words as before, and as the contract's "Field labels" |
| Importers of `onboarding-facts` | Only `lib/auth/guard.ts`. `employees.ts` only names it in a comment |
| Writes in `app/` and `lib/` | Every `insert into`, `update` and `delete from` outside `write.ts` runs on `tx` inside `saveChange`. Phase 4's two updates are in `onboarding-changes.ts`. The only `insert into onboarding_tasks` is `people-changes.ts:184`. No `update` or `delete` touches `activity_log` |
| `npm run build`, `measure`, `db:check` | Not re-run by me. They need the production server, or they reach the shared database. The builder reports all three |

## T041: the one fix

`components/activity/text.ts` now takes three field labels from 003's `APPROVALS_TEXT.columns`
instead of typing them again:
- `employee_id` from `.employee`;
- `leave_type_id` from `.leaveType`;
- `days` from `.days`.

Those values are "Employee", "Leave type" and "Days" (`components/leave/text.ts:154-158`), so
the screen text is unchanged. My run above confirms it. This follows the rule in "Text that phases
2 and 3 already hold": import, don't retype. The fix:
- is not `[Rule]` code;
- needs no new test, since the existing label tests and `describe.test.ts` still pass;
- adds no import from `lib/data` or `lib/auth` to `components/`.

**Correct.**

The other 32 lines of T041 are verdicts with no change. I checked the ones that touch behaviour:
- **No. 1 and No. 5** are Q2 and Q3, now with the planner as E2.
- **No. 2** (`hire_not_onboarding` has no name) was already raised in my batch 04 F2.
- **No. 3** (a page past the end says "No activity yet") is true. The empty text is chosen only
  by whether a filter is on. It is LOW and parked.
- **No. 6** ("Who did it" is blank for a valid actor not in the list) is true. The `Selector` has
  no option for that value. It is LOW and parked.
- **No. 26** (no `actor_id` index) needs a migration, so parking it is right.

None of these needs a fix in this batch.

## T040: permission review

The table matches what I found in batches 04 and 05, and my spot checks above:
- the guard comes before data on every page, part and action;
- each action re-checks;
- `user.id` comes from the gate;
- no id is passed to a data function;
- only the guard imports `onboarding-facts`;
- `generateMetadata` makes the guard calls in order;
- the lists use the guard's filters;
- every log filter is a parameter;
- no phone, emergency contact or email is read outside the log's own values;
- no component imports `lib/data` or `lib/auth`.

The one change is `lib/data/home.ts` and `lib/data/activity.ts` added to `PER_PERSON_FILES` now
that both exist. With that, all four new data files are listed, as `contracts/permissions.md`
asks. The test stays green. **Correct. T040 is rightly ticked.**

## T037: measure

- `KABIRS_CHECKLIST` (`/onboarding/<Kabir's id>`) is loaded only as Priya, Arjun and Kabir, on one
  row, the same way as `SARAS_LEAVE`.
- Kabir is found by name, with a clear error if missing.
- The count line says `+ 3`.
- Nothing else in the script changed.

The times are reported and not judged, as T037 says. SC-012 is judged on the live URL in T045.
**Correct.**

For T045: `/` has the slowest single load (3159 ms on the laptop), and six addresses have medians
over 2 s on the laptop. That is worth watching.

## T038: plain language

No text changed. I compared the three text files with `contracts/routes.md` word for word in
batches 04 and 05. The only later change is the T041 import, which gives the same words. **T038
is rightly ticked.**

## T039 and T042: rightly not ticked

- **T039.** The source checks are reported. But these all need a browser:
  - one Home part failing while the others show;
  - the three `throw` proofs;
  - keyboard and focus order;
  - the refusals announced;
  - a 320 px width;
  - axe;
  - rendered contrast.

  None was run, so the task stays open. That is correct.
- **T042.** Every code check passes, and my own write search agrees. The SC-006 count (one change
  of each kind, against the log rows) needs a walkthrough that writes data. It stays open, which
  is correct.

The builder's Q4 (when to run them) is the coordinator's call. They fit in T043's walkthrough.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (repeated from batch 05 F3) | Builder report, T039 table | It still says the bar colour has "17.2:1 light, 13.4:1 dark" contrast. From Astryx's tokens it is about 5.4:1 (`#0064E0` on `#FFFFFF`) and 3.5:1 (`#0171E3` on `#1F1F22`). Both pass the 3:1 that T039 asks for, but the stated numbers are wrong, and this is the report T039 will be ticked on | Use the right numbers, or measure the rendered colours, when T039 is finished in the browser |
| F2 | LOW (builder Q1, for the coordinator) | `components/activity/log-filters.tsx` | The brief asked for a date-field fix. The builder made none, and explains why: the fields already match 003's date fields; a filled field shows "4 December 2026" and sends `from=2026-12-04`; and the empty "mm/dd/yyyy" hint is the browser's own, which 003's C2 contract says is not changed. That is consistent with 003 as reviewed (my 003 batch 08 review) and closes my batch 05 F1 from the served page | Accept, unless the check-05 screenshots show a **filled** field reading mm/dd/yyyy. Then it needs a contract change first |
| F3 | NIT | T039 note | "Mark <title> as done" puts the visible words "Mark as done" in the spoken name, but not in one piece (WCAG 2.5.3, label in name). The words are the contract's, and the builder parked it | For the planner with E2, if wanted: for example "Mark as done: <title>". That needs a contract change |

## Note for the coordinator

The changes are ready to commit. T039 and T042 stay open for the T043 walkthrough. That
walkthrough should cover:
- the T039 browser proofs;
- the SC-006 count;
- the batch 05 screen checks (headcount 147, one part failing alone, the bars in dark mode).

Reload the sample data afterwards.
