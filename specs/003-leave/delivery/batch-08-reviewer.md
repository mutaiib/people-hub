VERDICT: PASS

# Batch 08 review: 003-leave polish (T001, T002b and T030 ticks; T056, T057, T058)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/003-leave`. I reviewed the uncommitted changes
only, in the files this batch wrote:
- `app/(app)/my-leave/page.tsx`, `app/(app)/approvals/page.tsx` and
  `app/(app)/leave-settings/page.tsx`;
- `components/leave/approvals-table.tsx` and `components/leave/approve-button.tsx`;
- `scripts/measure.ts`;
- the ticks in `tasks.md`.

The planner's C2 changes are also uncommitted (`contracts/changes.md`, `contracts/routes.md`,
`plan.md`, `quickstart.md`, the C2 text in `tasks.md`). I did not review them, apart from the
date-field line that T058 points to. I read the builder report. I did not read the rest of
`specs/003-leave/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` | 37 files pass, 1 skipped (the race test). 1551 tests pass |
| `npm run lint` | exit 0 |
| `npm run build` | Not run by me. A `next dev` server is running in this folder and shares `.next`. The builder reports exit 0 |
| `npm run measure`, `db:check`, `test:race` | Not run: they reach the shared database or need a production server |

None of these tasks is `[Rule]`, and no `[Rule]` file changed. So Sonnet without an Opus subagent
is right.

## The three ticks

| Task | What I could check | Verdict |
|---|---|---|
| T001 | The seven listed files exist. `lib/data/db.ts` holds `query_timeout: 10` and `max_pipeline: 1`. `npm test` and lint pass | Accept |
| T002b | `supabase/migrations/20261204044427_function_lockdown.sql` is committed, and the 001 migrations are unchanged. Applying it, and `db:check` passing, are recorded in `delivery/t002b-t030-builder.md`, which I was told not to open. The builder's seed checksum matches the one that report gives | Accept on that evidence. I did not reproduce it |
| T030 | The race test file and the `test:race` script are unchanged since my batch 05 review. The 100 rounds are recorded in the same delivery file | Accept on that evidence. I did not reproduce it |

A note on order: the builder ticked these on "the evidence in `t002b-t030-builder.md`". Batch 07's
builder rightly refused to tick them. Here the coordinator named them in the brief, so ticking
them is in scope.

## T056: measure addresses

The task asks for:
- `/my-leave`, `/my-leave?year=<next year>` and `/my-leave/apply` for all six users;
- `/approvals` and `/leave-settings` for the users who may open them;
- `/people/<Sara's id>/leave` for Priya and Arjun.

What the script now does:
- It adds `/my-leave?year=<next year>` (from `parseYear` on the company's date) and
  `/my-leave/apply` for all six users.
- It adds one row, `/people/<Sara's id>/leave`, loaded only as Priya and Arjun.
- `/my-leave`, `/approvals` and `/leave-settings` were already in the script, as menu sections
  for all six users.
- The first output line's address count now counts the extra row.

Nothing else changed. The time zone falls back to `"Asia/Kolkata"`, the same default as
`lib/config.ts`. The builder's local times are reported and not judged, as the task says.
SC-011 is judged in T064.

- **Deviation 1, accepted.** `/approvals` and `/leave-settings` are still loaded by all six
  users, so their medians mix real pages with the quick "no access" page. The builder says so.
  The worst case is still measured, because every allowed user loads the real page.

## T057: plain language

No text changed, which is allowed when no better wording is needed. The builder checked all 209
strings against the contracts. The longest sentence is 22 words. There is no jargon and no
audience terms. I did not repeat the pass, and I also found no audience product names in
`app/` or `components/` in batch 07.

- **Deviation 2, accepted.** The task says to change the contract and the file together. The
  builder was told not to edit 003 docs, so it parked four wordings (Q2) instead. Q2.1 is a real
  accuracy point. "Leave requests across it will use one more day" is wrong for a half day (half a
  day more) and for rejected or cancelled requests (no change). The planner should take it.

## T058: UI review and its two fixes

**1. A status region for notices (My leave, Approvals, Leave settings).** Each page now has a
hidden `role="status"` element that is always there and holds the notice text. It is right when
the same page re-renders with a new `?notice=`. Approving on `/approvals` is the main case, and
the builder heard it update there. It is weaker when the notice arrives with a new page (apply,
cancel, reject, settings saves). There, the region is inserted already filled, and many screen
readers stay silent. The builder says so. It uses only Astryx parts and adds no new text.
- One cost: a screen reader in reading mode now meets the notice twice, once in the hidden
  region and once in the visible Banner. LOW, see R1.

**2. "Approve" and "Reject" on one line.** `ApproveButton` now takes the row's "Reject" link as
`children` and puts it in one `HStack` beside the button. A refusal shows under both. A link
inside the form submits nothing. Both screen reader labels are unchanged
(`APPROVALS_TEXT.approveLabel` and `rejectLabel`).
- **Deviation 3, accepted.**

**The C2 sentence on "mm/dd/yyyy".** T058 now says that the empty hint in a date field is the
browser's own and is not a finding, and that no date field may be swapped. This matches the new
"A date" row in `contracts/routes.md`: the page can't change the empty hint, the order follows the
browser's language, the field reads "3 December 2026" when filled, and the rule refers to 002's
"Join date". The builder treated it as not a finding and swapped no field. That is right.

**The rest of the checklist.**
- What the report covers: axe on all 14 pages; tab order; form errors that move focus and set
  `aria-invalid`; the live count; colour not used alone; every tab title; the 320 px layout.
- The nine form-page error screens were proved with a temporary `throw`. `git diff` shows no
  leftover change in `my-leave/apply/page.tsx`.
- Not verified, as the report says: a real screen reader, 200% zoom, and a browser set to Indian
  or British English.
- The builder reseeded at the end: 150 employees, 20 requests, `activity_log` 0.

The builder's two parked MEDIUMs are both doc matters:
- The zero text when the end date is before the start date (Q1). This is the same as my batch 07
  R1.
- The double "Cancel request" link name (Q4).

Neither needed a code change without a contract line.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| R1 | LOW | the three pages with a status region | A screen reader in reading mode reads the notice twice: once in the hidden region and once in the Banner. The region also doesn't help when the notice comes with a new page | Better: make the Banner's own container the always-present `role="status"` region, so there is one copy. Or accept it as built for the demo. Either way, record the choice in the routes contract with Q4 |
| R2 | LOW (doc) | `remove holiday` text | Q2.1 is right: "will use one more day" is not true for a half day, or for a rejected or cancelled request | Planner: change the contract and `text.ts` together |
| R3 | NOTE | `scripts/measure.ts` | `hotfix/directory-search-first` (T073, in `people-hub-rel`) also edits this file: the `ADDRESS_WIDTH` line and the same `const addresses = [...]` line. When that hotfix is merged into `develop` and then into this branch, the two will conflict | When merging, keep both: the department address from the hotfix and the leave addresses from here. Keep `ADDRESS_WIDTH` at 56 |
| R4 | Not verified | T002b, T030 | I did not apply the migration, or see `db:check` or the race test pass, myself | None, if the coordinator accepts `t002b-t030-builder.md` as the evidence |

## Note for the coordinator

`specs/003-leave/tasks.md` holds both this batch's ticks and the planner's C2 text. Commit them
the way you planned, with C2's docs or in a separate commit. Either way, the C2 docs have not had
a review here.
