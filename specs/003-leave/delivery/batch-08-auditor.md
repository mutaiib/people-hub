VERDICT: IN SCOPE

# Audit: 003-leave batch 08 (ticks T001, T002b, T030; tasks T056, T057, T058)

2026-12-04. Branch `feature/003-leave`, HEAD `248d318`, uncommitted changes only. `.delivery/` and
`.env*.local` were not opened.

**Limit of this audit**: the evidence for the T002b and T030 ticks is in
`delivery/t002b-t030-builder.md`. I did not read it. My command that included it was denied by the
permission check (the delivery folder is outside what I was told to open), and I did not try
another way. In that folder I read only the batch 08 builder report.

## What I ran

- `npm test` (database variables unset): 1551 passed, 1 skipped. `npm run lint`: no findings.
- Not run: `npm run build`, `db:check`, `db:seed`, `test:race`, `measure`, the browser.

## Ticks

| Task | What I could confirm | What I could not |
|---|---|---|
| T001 | 001 is unticked only at T008 (owner) and T054, which is outside the range. 002 is unticked only at T064 and T065. The named files exist; `db.ts` has `query_timeout: 10` and `max_pipeline: 1` | `db:check`, build, seed |
| T002b | The migration matches `contracts/database.md` section 3, and it is committed | That it is applied and that `db:check` passes. The builder's closing `db:seed` exit 0 suggests it is applied, because the seed stops otherwise |
| T030 | The race test and script are committed and unchanged in this batch | The 100 rounds and the seed's row counts |

**Coordinator**: check `t002b-t030-builder.md` yourself shows `db:check` all passing and 100 of
100 rounds before these ticks are committed.

## Scope and process

- App changes: `scripts/measure.ts` (T056) and five screen files (T058). No rule, guard, data,
  migration or package change. No `[Rule]` task, so no Opus subagent was needed.
- `tasks.md` mixes this batch's six ticks with C2 text (including T024, T037 and T060). The
  other 003 docs changes are C2. Decide how to split or label the commit.

## T056

- The next-year, apply and Sara's leave addresses are added; Sara's is loaded as Priya and Arjun
  only. `/my-leave`, `/approvals` and `/leave-settings` were already there as menu sections.
- So `/approvals` and `/leave-settings` are also loaded for users who may not open them, and
  their medians mix in the "no access" page. Disclosed. Allow for it when reading T064.
- The only other edit is the address count in the first output line.
- Local times are reported, not judged, as the task says.

## T057

- No text changed; builder reports all strings match the contract.
- Parked wording Q2.1 is more than style: "Leave requests across it will use one more day." is
  wrong for a half day. The builder was told not to edit docs. Settle it with a contract change.

## T058

- Both fixes are in scope and use Astryx parts only: a hidden `role="status"` region on My leave,
  Approvals and Leave settings, and "Reject" on one line with "Approve". A refusal now shows
  under both, which fits "in that row, under the buttons". No new screen text.
- The C2 sentence on "mm/dd/yyyy" agrees with `contracts/routes.md` ("A date"). The builder
  followed it: not a finding, and no date field was swapped.
- Temporary `throw` proof reported; `my-leave/apply/page.tsx` has no diff, and the nine form-page
  `error.tsx` files are identical.
- Not all findings are fixed. One MEDIUM (the count says "no working days" when the end date is
  before the start date) needs a contract line, and three LOW are left. The notice fix is partial
  for notices that arrive with a new page. No HIGH.
- Not verified, by the builder's account: a real screen reader, 200% zoom, an India or UK English
  browser, and some empty, loading and section error states (code only).

## Data

The browser checks cancelled one request and approved two on the one shared database, which the
live site also uses. The builder reports `db:seed` ran last and succeeded.
