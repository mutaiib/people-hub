# B01: planner ruling on T002a (003-leave)

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.** Docs only.
Asked: `delivery/batch-01-builder.md`, "Needs a ruling".
Files changed: `contracts/database.md` (sections 1 and 5), `tasks.md` (T002a, T002b).

## Ruling

**Three failures is the right test-first result. T002a can be ticked. T002b writes the file from
section 3, word for word, and applies it when the coordinator says.**

| Question | Answer | From |
|---|---|---|
| Is "3, not 5" a failed test? | No. The contract's five was a guess about this database. The check measured it: `service_role` holds nothing on the one sequence, and gets nothing on a new one. The builder was right to stop: T002a and section 5 both said so | `batch-01-builder.md` (the `db:check` output: both sequence lines PASS; the table probe fails for `service_role`) |
| Do the three failures cover the gap? | Yes. PUBLIC can run a later function (CR9). `service_role` gets rights on a later table (CR9b). The defaults line fails because of those two | `contracts/database.md` section 1 |
| Do the two sequence lines stay in `db:check`? | Yes, as guards. They are not this migration's test, because they never failed. They fail if the fact ever stops holding. 002 kept tests of the same kind ("pass at once, and only record the rule") | 002 amendment B2, item 6 |
| Does the section 3 SQL change? | No. Its two sequence statements do nothing today: revoking a right nobody holds is not an error. They stay because decision 3 says "`service_role` gets nothing in `public`, now or later: no rights on tables, sequences or functions", and the migration should state all of it. Without them that part would rest on platform defaults no file here records | `contracts/database.md` section 2, decision 3 |
| Is T002a still a test for T002b? | Yes. Three lines fail before the migration and must pass after it. The task still fails for the right reason | constitution, Principle III; `tasks.md` "Test-first pairs" |

**Turned down**: dropping the two sequence statements from the SQL (less to read, but the
migration would no longer say the whole of decision 3); dropping the two sequence lines from
`db:check` (a later change to the defaults would go unseen); keeping "five" and calling the run a
failure (the docs would stay wrong about the database).

## Docs changed

| Document | Change |
|---|---|
| `contracts/database.md` section 1 | CR9b row says what was measured: tables (REFERENCES, TRIGGER, TRUNCATE, MAINTAIN) and functions through PUBLIC. New paragraph: sequences are already closed on this database |
| `contracts/database.md` section 5 | Step 1 expects exactly three names. New part "Why three, and why the two sequence lines and statements stay" |
| `tasks.md` T002a | "exactly the three names", with the two sequence lines among those that pass |
| `tasks.md` T002b | One sentence: keep the two sequence statements |

Sections 2, 3 and 4 of the contract are unchanged. `scripts/db-check.ts` as the builder widened
it needs no change.

## What the builder does next

1. Tick T002a. No re-run is needed: the output in the report is the failing result the contract
   now asks for.
2. T002b: `npx supabase migration new function_lockdown`, fill it from section 3 word for word.
   Tell the coordinator before applying. Then `npm run db:migrate`, `npm run db:check` (all 17
   lines PASS), `npm run db:seed` (this also settles T001's owed seed), `npm test`.
3. If any line fails after the migration, stop and report; do not change the SQL to fit.

## One thing I could not check

The "why" behind the two passing lines (the sequence's ACL, the role's defaults) comes from the
subagent's read-only queries, which the builder did not repeat and I can't run. The ruling does
not rest on them: it rests on the `db:check` output, which shows the two lines pass and the
other three fail.

## `/speckit-analyze` after B01

71 requirements, 66 tasks, 34 `[Rule]`, coverage 100% (no requirement or task added or
removed). Constitution: no conflict; Principle II is served as before, and Principle III holds
(T002a fails first on the three lines the migration fixes). `[Rule]` check: T002a and T002b
keep their tags. 0 critical, 0 high, 0 medium, 1 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | LOW | T002a | The task is not ticked though its work is done | Tick it now |
