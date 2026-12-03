VERDICT: PASS

# Batch 17: reviewer report (T052, T053)

Date: 2026-12-04. Reviewer on Opus. I looked only at uncommitted changes. I did not open
`.delivery/`, other delivery files or `.env*.local`, except the builder report the coordinator
named.

Not a test-only batch, and no `[Rule]` task, so no Opus subagent was needed.

## What is in the diff

| File | Change | Whose |
|---|---|---|
| `specs/001-foundation/tasks.md` | ticks T052 and T053, nothing else | builder |
| `specs/001-foundation/quickstart.md` | section 8 gets a step 3, "Open `/sign-in` in the browser once, so the app is warm". Section 9's live-site measure line is reworded the same way | planner (A9), not this batch. It appeared while I was reviewing |

No code changed. No leftover files: the two helper scripts the builder put in the repo root are
gone. The root holds only `eslint.config.mjs`, `eslint.config.test.ts`, `next.config.ts` and
`next-env.d.ts`, and `git status` shows no untracked file outside the delivery folder.

## What I ran

| Check | Result |
|---|---|
| `npm test` | 16 files, 480 tests passed |
| `npm run lint` | exit 0 |
| `grep -rniE "\b(insert\|update\|delete)\b" app lib/data` | 4 hits, all JavaScript `delete` in `lib/data/db.test.ts` (lines 13, 16, 22, 24). No SQL write |

I did not run `db:check`, the seed, the app or a browser. Those touch the project's one database,
and the builder's run is the evidence the task asks for.

## T052

The builder's one line agrees with my search. Principle V holds for phase 1: nothing in `app/` or
`lib/data/` writes to the database, so no activity log row is due. **Pass.**

## T053

I checked the builder's sections 3 to 8 against every box in `quickstart.md` sections 2 to 8.

| Quickstart section | Boxes | Reported | Result |
|---|---|---|---|
| 2. Rules (test, `db:check`, dry run twice, build) | 4 | 4, plus lint as T053 asks | all pass |
| 4. Walkthrough | 19 | 19 | all pass |
| 5. Sample data | 4 | 4, plus Meera's 12 reports by a read-only query (US3-3) | all pass |
| 6. An exit takes effect at once | 2 | 2 | pass (see finding 1) |
| 7. Status address | 2 | 2 | pass |
| 8. Speed at 500 | 2 | 2 | first run fail, warm run pass (below) |

Each box is reported as pass or fail, as T053 asks.

**Section 8 (SC-006).** Run 1 failed only because the very first `/sign-in` after the app started
took 3,536 ms. Every other load stayed under 1.04 s. Run 2, on the warm app, passed: slowest
1,436 ms (`/api/status`). `plan.md:37` sets the goal "on a warm app (SC-006)", and research.md
section 9 measures a warm app. So run 2 is the right evidence, as the coordinator ruled. The A9
change to the quickstart now writes the warm-up step down, and the builder's procedure matches it.
The builder's admission that batch 15's pass was also on a warmed app is noted. It does not change
that result.

**Section 7.** The wrong `DATABASE_URL` was set for one process only, and `.env.local` was checked
unchanged by checksum. That keeps the "never touch `.env.local`" rule.

## Findings

### 1. T053, `quickstart.md` section 6 (line "In the database, set her status to `exited` with an exit date"): MINOR. The step cannot be followed as written

- The database refuses it. The check `employees_exited_not_on_sign_in_list`
  (`supabase/migrations/20261203182555_foundation.sql:35`, data-model.md line 52) says an Exited
  person has no `demo_login_order`. The builder also had to clear `demo_login_order` to finish
  the step. This is the second time (batch 14 too). The result is still a valid check of FR-012.
- **Fix:** a planner wording change: "set her status to `exited`, an exit date, and
  `demo_login_order` to empty". It belongs with A9. No code change.

## Notes, not findings

- **Data writes:** every write in this batch was one the quickstart prescribes (seeds in
  sections 5 and 8, Sara's row in section 6). The last write was a 150-person seed with checksum
  `d3f20e36…f029`, which matches batches 14 and 16.
- **Process:** the builder wrote two helper scripts in the repo root to reach the database, then
  deleted them. Next time, use the scratch folder. A file in the repo, even briefly, risks being
  committed or linted.
- The `quickstart.md` boxes stay unticked, because builders may not edit that file. T053 asks
  for a report, not ticks, so this is correct.

## Files I wrote

This report only.
