VERDICT: IN SCOPE

# Audit: 003-leave batch 07 (T023, T024, T031 to T033, T037, T046 to T048, T052 to T054)

2026-12-04. Branch `feature/003-leave`, HEAD `877fcb1`, uncommitted changes only. `.delivery/` and
`.env*.local` were not opened. In the delivery folder I read the builder report and `c1-planner.md`.

## What I ran

- `npm test` (database variables unset): 1551 passed, 1 skipped. `npm run lint`: no findings.
- Not run: `npm run build`, the app in a browser, anything against a database. Browser results
  below are the builder's.

## Scope and process

- All changed and new app files belong to the 12 tasks. `tasks.md` has those 12 ticks only.
- No migration, package, rule, guard or write function changed. None of the 12 tasks is
  `[Rule]`, so no Opus subagent was needed.
- `lib/data/leave.ts` adds the reads of T023, T031, T046 and T052. It also moves the holiday read
  of `getLeaveOverview` into a shared helper, with the same query.
- `specs/002-people/delivery/log.md` has coordinator lines (B12, hotfix 2, media). They are not
  this batch. Keep them out of its commit.

## Texts against `contracts/routes.md`

I compared the new screens, `components/leave/text.ts` (unchanged in this batch) and the
messages with the contract: headings, back links, labels, help texts, buttons, columns, captions,
screen reader labels, notices, empty and error texts, and redirects. No wording mismatch found.
Where the contract asks for a back link under a "can't" message (apply with no types, cancel,
reject), the one link at the top of the page serves, in line with amendments B7 and B8.

## Guard calls

- Every page makes the calls in the contract's table, in order. `/my-leave` adds
  `authorize('leave.apply', target)` for the button, as T024 says.
- All nine actions ask the guard again. Cancel, approve and reject start with
  `leaveRequestTarget()`; apply takes the person from `requireUser()`; the six settings actions
  call `authorize('leave.configure', none)`. A refusal returns before any data call.

## Ids passed to data functions

- No page or action passes an employee id or a request id. The reads and changes for apply,
  approve, reject and cancel get the grant only. Bound request ids go to `leaveRequestTarget()`.
- Leave type ids and holiday ids are passed (`getLeaveType`, `getHoliday`, `editLeaveType`,
  `editHoliday`, `removeHoliday`). The contract's signatures require this: they are settings.
- C1 is followed: cancel reads `getRequestSummary` before `cancelLeave`; remove reads
  `getHoliday` before `removeHoliday`; redirect years, field names and the Approvals holiday
  years are as amended.

## Tab titles and error screens

- All titles match the table. Fixed pages use `metadata`; the `[id]` pages use
  `generateMetadata` with "Page not found" for an unknown id and no title on refusal. The cancel
  title is fixed text, so it needs no read for a name.
- All nine form and confirm pages have their own `error.tsx` that renders the app's error screen.
  `/approvals` and `/leave-settings` have their "We can't load …" screens and skeletons;
  `/my-leave` and `/people/[id]/leave` already had theirs.

## Deviations (builder section 5)

| Deviation | View |
|---|---|
| T024: no live count when the two years are more than one apart | Reasonable, and the server still refuses those dates. It changes what the user sees, and `AGENTS.md` says to update the spec first. The contract should be amended before the merge |
| T037: `ConfirmForm` also takes `children` | Needed for "message only, no text" after a form error. In scope |
| T037: cancel answers `not_found` when the summary is missing | Matches the T054 pattern. In scope |

## For the coordinator (none changes the verdict)

1. Amend `contracts/routes.md` for the count limit (Q1), and settle Q2 (count help shows only
   with the count) in the same edit.
2. Not yet seen by anyone, by the builder's account: a successful save, a refused approval, the
   loading and error screens, and "Set days for everyone" against the real database. These stay
   with the browser tasks. `better-interface` is still due before the feature merges.
3. The builder's browser look ran while `test:race` was running on the shared database. The one
   form sent was empty and refused.
4. The builder saw a development console message about `performance.measure` on the cancel and
   reject "Page not found" views. Cause not confirmed.
