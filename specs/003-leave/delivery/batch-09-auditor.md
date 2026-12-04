VERDICT: IN SCOPE

# Audit: 003-leave batch 09 (C2 catch-up 1, T059, T060, T061)

2026-12-04. Branch `feature/003-leave`, HEAD `5deca79`, uncommitted changes only. `.delivery/` and
`.env*.local` were not opened. In the delivery folder I read only the batch 09 builder report.
Uncommitted spec docs (C3) were ignored, apart from the task ticks.

## What I ran

- `npm test` (database variables unset): 1551 passed, 1 skipped. `npm run lint`: clean.
- `write-coverage` and `target-source` tests: 39 passed.
- Searches and code reading for the review claims.
- Not run: `build`, `db:check`, `db:seed`, the browser log walkthrough, `test:race`.

## Scope and process

- Code changes: `leave-decisions.ts` and its test (catch-up 1), `components/leave/text.ts` (S1),
  `lib/data/leave.ts` (S2). Task ticks for T059 to T061. Nothing else in code.
- No write, guard, permission, migration or screen text changed.
- Catch-up 1 matches `contracts/changes.md` section 1, step 3 (C2): a missing requester gives
  `not_found` with no `details`; an Exited one still gets `requester_exited` with the first name.
  Apart from that, only two comments changed.
- Test-first: the report shows both changed tests failing on the old code (2 failed, 97 passed).
  I did not replay it. Opus use rests on the report.

## The two cleanups

| Cleanup | Behaviour |
|---|---|
| S1: `MessageDetails` is now `NonNullable<LeaveRefusal["details"]>` | Type only. The nine fields are the same as the removed copy |
| S2: `getApplyChoices` calls `loadHolidayDates` | Same SQL and same two years, still started together with the other reads. Holiday dates are unique, so the returned list and the cards are unchanged |

## Review findings checked against the code

| Finding | Result |
|---|---|
| F1 / CR1: an Exited person's former Manager can open the reject page for a pending request | True. `leaveRequestTarget()` keeps `managerId`, and the page shows the summary. Approve and reject are refused. `permissions.md` ("Exited people") says the target does not clear it; the spec's edge case says a Manager no longer sees an Exited former report's leave. The two do disagree |
| CR2: approve and reject do not re-check the manager under the lock | True |
| CR3: end date before start shows "no working days" | True |
| CR4: reject page shows the form for an Exited requester | True: the page checks only the request's status |
| F2: the person's leave page reads the work email | True. Phone and emergency contact are a separate read that the page does not call |
| T059: only the guard imports `leave-facts`; `filterDecidable` used; no client file imports `lib/data` or `lib/auth` (type imports aside); each action asks the guard | Confirmed by search |
| T061: the only app `.begin(` is in `write.ts`; no shared `sql` in the two change files; lock 7003 first; no `Promise.all` on `tx` | Confirmed. The one query returned without `await` (`loadHolidays`) is awaited by all three callers |

## Not confirmed

`db:check` (17 lines), the quickstart log counts (0 to 10 rows), the closing reseed and the build.

## For the coordinator (none changes the verdict)

1. **Wrong count in the report**: T061 says the lock is first in "3 functions in
   `leave-changes.ts`". There are four (apply, approve, reject, cancel). All four do take it
   first, so the clause still passes.
2. **Q1 needs a ruling before release**, as the builder says. T059's clause on an Exited former
   report passes for leave view and the profile link, not for the reject page. Not fixing it
   follows the contract; changing it needs the docs first, then `[Rule]` code on Opus.
3. The new ticks are `[x]`; the rest of `tasks.md` uses `[X]`. Make them match before commit, so
   a search for ticked tasks does not miss them.
4. T061's log walkthrough wrote to the shared database, which the live site also uses, then
   reloaded the sample data. The task asks for it; the batch plan did not list batch 09 as one
   that changes data.
