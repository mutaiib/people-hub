VERDICT: PASS

# Batch 09 review: 003-leave catch-up 1, T059, T060, T061

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/003-leave`. I reviewed the uncommitted code
changes only:
- `lib/domain/leave-decisions.ts` and its test (catch-up 1);
- `components/leave/text.ts` and `lib/data/leave.ts` (simplify S1 and S2);
- the three ticks in `tasks.md`.

I read the builder report, and I checked its review findings against the code and the
contracts. I ignored the other uncommitted spec docs (the planner's C3 work in progress). I did
not read the rest of `specs/003-leave/delivery/`, `.delivery/` or `.env*.local`. I changed no code.

## What I ran myself

| Check | Result |
|---|---|
| Test-first: HEAD plus only the changed `leave-decisions.test.ts`, in a separate worktree (removed afterwards) | 2 failed, 97 passed. These are the two "requester is not there, with not_found and no details" cases, for approve and reject, as the report says |
| `npm test` on the change | 37 files pass, 1 skipped. 1551 tests pass |
| `npm run lint` | clean |
| `npm run build`, `db:check`, the T061 log walkthrough | Not run by me. Build would clash with the running dev server's `.next`, and the other two reach the shared database. The builder reports all three passing |

## Catch-up 1 ([Rule], test-first on Opus)

The change matches T060's first step and `contracts/changes.md` §1, `decideApprove` step 3
(amendment C2):
- A null requester now gives `{ ok: false, fieldErrors: {}, formError: "not_found" }`, with no
  `details`.
- An Exited requester still gives `requester_exited` with `details.firstName`.
- The `requester ? … : {}` spread went away, because it can no longer be null at that point.

`checkDecidable` is shared, so approve and reject both change. Nothing else in the file changed
except the two comments that had become untrue. Both tests now compare the whole refusal, so
"no `details`" is really checked. The report says Opus wrote it, and I can't check the model from
the files. The red-then-green order is shown by my own run.

This path can't happen today, because no employee row is ever deleted. It is a guard, and it
shows less, not more.

## The two simplify cleanups: no behaviour change

**S1, `components/leave/text.ts`.** `MessageDetails` is now
`NonNullable<LeaveRefusal["details"]>`. I compared the two. They have the same nine optional
fields of the same types (`available`, `needed`, `typeName`, `start`, `end`, `firstName`, `year`,
`thisYear`, `nextYear`). The import is `import type`, so nothing reaches the client bundle, and it
is from `lib/domain`, which T002's "no `lib/data` or `lib/auth`" rule allows. The only other user,
`apply-form.tsx`, still type-checks. It changes types only.

**S2, `lib/data/leave.ts`, `getApplyChoices`.** The inline holiday query is replaced by
`loadHolidayDates(new Set([thisYear, thisYear + 1]))`. That runs the same SQL
(`extract(year …)::text in (…)` with the same two years), on the same shared client, still inside
the same `Promise.all`. That is allowed for reads outside a transaction (`contracts/changes.md`
§3). The return is the same: `holidays` is a list of date strings in the order the database gave
them (a `Set` keeps insertion order), and `buildCards` gets an equal `Set`. Duplicates can't
happen, because `holiday_date` is unique.

Neither file is `[Rule]` code.

## Are the review findings true?

| Finding | Checked | Verdict |
|---|---|---|
| T059 clauses, all PASS | They agree with what I found in batch 07: the guard calls, no person or request id passed to a data function, the `generateMetadata` order, `filterDecidable`, and no `lib/data` or `lib/auth` imports in client files | True |
| F1 / CR1: the former Manager can open the reject page for an Exited report's pending request | True. `leaveRequestTarget()` keeps `facts.managerId` (`lib/auth/guard.ts`, about line 95), while `employeeTarget()` clears it for `exited`. `contracts/permissions.md` "Exited people" chooses this on purpose. `spec.md` (Edge Cases, "Requester has exited") says "A Manager no longer sees an Exited former report's leave". The reject page shows type, dates and reason. Approve and reject are refused by `requester_exited`. It needs the request's UUID typed in | True, and a real conflict between spec and contract. Severity LOW is fair: it is a read of a few fields, and only by someone who has the id. The release needs a ruling (Q1) |
| F2: `getProfile` returns the work email to the person's leave page | True. `app/(app)/people/[id]/leave/page.tsx` calls `getProfile` (T039 names it), uses only the name, and keeps it on the server. T059's clause is about the new leave reads, and none of them returns email | True; false positive as classed |
| F3 to F8, F10 to F12 | Consistent with the code I have read in batches 05, 07 and 08: bound ids go through the guard, tagged-template SQL, fixed redirect paths, `parseYear` | True |
| F9 / CR2: no re-check under lock 7003 that the decider is still the manager | True. `decideApprove` and `decideReject` check `employeeId === deciderId` but not the manager relation. The guard checks it just before the transaction opens. The window is a manager change between `authorize` and the lock | True; nit. Q2 is fair |
| CR3: the zero text for end before start | True. The same as my batch 07 R1 | True |
| CR4: the reject page shows the form for an Exited requester | True. The page checks only `status === "pending"`, and the refusal comes on submit | True; nit |
| T061: the lock is the first query and every `tx` query is awaited | Confirmed for `leave-changes.ts` in batch 05. In `leave-settings-changes.ts` I see `lockLeave(tx)` at the top of six `work` functions, and no `Promise.all` or `allSettled` in either file | True |
| T061: the log counts (+10 rows for 12 actions, the refused apply and the unchanged edit write nothing) | Matches the contract: a refusal and `no_change` roll back with no log row | Plausible. I did not re-run it |

S3 to S13 are parked, and S14 to S17 are left as matters of taste or contract. I agree with the
split: each parked one would touch `[Rule]` code or a contract signature.

## Findings

No HIGH or MEDIUM findings in this batch's changes.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| R1 | LOW (doc, carried) | spec Edge Cases vs `contracts/permissions.md` "Exited people" | F1/Q1 is a real disagreement between spec and contract. Under the contract as written, the code is right | The planner or owner rules before the 0.3.0 release. If the spec wins, it becomes a `[Rule]` change to the guard, test-first |
| R2 | NIT | `tasks.md` lines 251 to 253 | T059 to T061 are ticked `[x]`. Every other tick in the file is `[X]` (53 of them) | Use `[X]`, in case a script counts upper case |
| R3 | NOTE | T061 | The log check wrote to the shared database, which also serves the live site, then reloaded it (`activity_log` back to 0, 150 employees). The batch plan didn't list batch 09 as changing the database, though T061's own text asks for it | The coordinator updates the batch plan, or accepts it as done |

## Note for the coordinator

- `specs/003-leave/delivery/log.md` and `parking-lot.md` (11 lines from S3 to S13) are uncommitted.
  The builder says the log line is yours.
- The C3 docs are being written at the same time. Keep them out of this batch's commit unless
  you mean to include them.
