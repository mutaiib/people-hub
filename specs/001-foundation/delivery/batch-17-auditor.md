VERDICT: IN SCOPE

# Batch 17: auditor report (T052, T053)

Uncommitted changes only, against HEAD 3775029.

## 1. Out of scope items
None. No code, test, dependency, route, table or screen text changed.

## 2. Changes in the tree

| File | Change | Behind it |
|---|---|---|
| specs/001-foundation/tasks.md:177-178 | ticks T052 and T053, no other text | T052, T053 |
| specs/001-foundation/quickstart.md:122-123, :138-139 | open `/sign-in` once to warm the app before `npm run measure` (local and live) | not the builder's: changed 04:19:07, during this audit, after the builder report (02:53). It matches the routed fix A9. Git cannot show the author |

Spec, plan and contracts are unchanged. No commit by the builder. The two helper scripts the builder
wrote in the repo root are gone (no untracked or ignored leftovers).

## 3. Process

| Check | Result |
|---|---|
| Ticks match the batch | Yes. T054 and T055 stay open |
| T052 | Repeated: the only `insert`/`update`/`delete` word hits in app/ and lib/data/ are JavaScript `delete` lines in lib/data/db.test.ts. I also searched components/ and lib/ for SQL writes: none |
| T053 "report each box" | Every box in quickstart sections 2 to 8 has a result in the report (some boxes share a row or are split) |
| Seed checksum | My dry run for 2026-12-04 gives the reported `d3f20e36…f029`, with the four edge cases |
| Data writes | Seeds and one `update` of Sara's row, as sections 5, 6 and 8 need; last write a 150-person seed (builder's word) |

Not repeated by me: tests, lint, build, `db:check`, the walkthrough, the status checks, the speed runs.

## 4. Speed (section 8)
Reported honestly: cold run failed (`/sign-in` 3536 ms), warm run passed. You accepted the warm run
under plan.md:37 ("on a warm app"), and the quickstart edit now says to warm the app. For the record:
spec.md SC-006 itself says only "Every page loads in under 2 seconds", without "warm".

## 5. Small notes, no action needed for this verdict
- Section 6: the builder also had to clear `demo_login_order`, because the database refuses an Exited
  person on the sign-in list (migration line 35). quickstart.md section 6 does not say this, and the
  current quickstart edit does not add it. The report says "Deviations: None" but does describe the
  step. Worth adding to the wording fix.
- The builder says the batch 15 speed pass had one `/sign-in` request first, which that report did
  not mention. So the batch 15 pass was also a warm-app pass.
- quickstart.md boxes are not ticked; the builder may not edit that file.
