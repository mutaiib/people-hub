VERDICT: CHANGES

# Phase-end review: 002 Foundational (T001–T019, T066, T067, B1)

Range: `a399f2a..HEAD` (HEAD = 8a86508). Reviewer: Opus 5.5. Skills run: `code-review` (level high,
on the range) and then `security-review` (on the range, code only; its scan ran in an Opus
subagent).

**Why CHANGES.** The code passed every batch review. But amendment B2 (commit 8a86508) added
requirements to three tasks that were already ticked: T012/T013, T014 and T066. The code and
tests at HEAD don't meet them yet. Findings 1–3 are those gaps. Nothing else in the phase blocks.

## 1. Findings

| # | Task | file:line | Rule broken | Severity | Fix |
|---|---|---|---|---|---|
| 1 | T012/T013 (B2) | `lib/domain/dates.ts:42–48` and `lib/domain/dates.test.ts` | `contracts/changes.md` §3 "`dates.ts`": "`addDays` throws if `date` is not a real calendar date … It never returns a wrong date", and the required tests "`addDays('tomorrow', 1)` and `addDays('2026-02-30', 1)` → throw". tasks.md T012 has the B2 line. | **major** | `addDays` checks only the `YYYY-MM-DD` shape. `addDays('2026-02-30', 1)` returns `'2026-03-03'` (confirmed with the same `Date.UTC` code). Add the two tests first and watch `2026-02-30` fail, then make `addDays` throw when `isCalendarDate(date)` is false. This is a [Rule] task, so it runs on Opus. |
| 2 | T066 (B2) | `tests/target-source.test.ts:94` (the `ts.isIdentifier(parameter.name)` filter) | `contracts/changes.md` §5 "Coverage test": "A name bound by destructuring in the parameter list counts too: `({ employeeId })` and `({ id: employeeId })` both fail". tasks.md T066 has the B2 line, which asks for scanner self-tests first. Principle II. | **major** | The check skips any parameter that isn't a plain name. So `export function getProfile(grant, { employeeId })` in `lib/data/people.ts` would pass, and the guard that stops a grant for one person being used on another would be bypassed without any test failing. Add the two self-tests (watch them fail), then walk `ObjectBindingPattern` and `ArrayBindingPattern` elements, including renamed ones and nested ones. This is urgent now: `lib/data/people.ts` exists in the working tree (batch 03 is in progress), so this check is already running against real code. |
| 3 | T014 (B2) | `lib/domain/reporting.test.ts` (no such case; the closest is line 259, `checkExit("exited", 0)`) | `contracts/changes.md` §3 "`reporting.ts`" required tests: "an Exited person with 2 reports → `already_exited` (B2)". tasks.md T014 has the B2 line. | minor | Add `expect(checkExit("exited", 2)).toEqual({ ok: false, reason: "already_exited", count: 2 })`. The code already checks in this order, so the test only records the rule. Today, swapping the two checks would break no test. |
| 4 | T013 | `lib/domain/dates.ts:48` (`toISOString().slice(0, 10)`) | data-model.md "Field rules": `join_date` is "a real calendar date as `YYYY-MM-DD`, past or future". Principle VIII: a user's mistake should give a field error, not a server error. | minor | `isCalendarDate('9999-12-20')` is true. But `addDays` from there crosses into year 10000, and `toISOString()` gives `+010000-…`, so the result is `'+010000-01'`, which is not a date. When T033 lands, an add with that join date would fail in the database and show "Something went wrong" instead of a field message. If finding 1's fix throws on a bad result as well as a bad input, the error is honest, but it's still a server error. The planner should decide whether to cap the join-date year in the field rule or to accept this. It's a typo case, not one that happens in normal use. |
| 5 | T010 | `lib/data/write.ts:56–64` | None broken. `contracts/changes.md` §1 has the change functions check the grant, not `saveChange`. This is defence in depth, for the planner to decide. | minor | `saveChange` writes `grant.user.id` as `actor_id` without checking that `authorize()` issued the grant. And `entityId` comes from `work`, not from `grant.target`. A future change function that forgot `assertGrant` would let a cast grant log under someone else's name. Neither security pass found an exploit path, because no caller exists yet. Optional fix: call `assertGrant(grant, grant.action)`, or an `issuedGrants` check, at the top of `saveChange`. Otherwise, T060 should check it when `people-changes.ts` lands. |

## 2. Raised by `code-review` and set aside, with the reason

- **`components/people/text.ts:166`: `MessageKey` written a second time.** It's against B2, but B2
  gives this change to **T035** ("First, make `components/people/text.ts` import the `MessageKey`
  type…"), which isn't due yet. It's not a defect in this phase. T035's review should check it.
- **`lib/domain/employee-input.ts:97`: the email shape lets `@company.com` and `a@b.` through.**
  This matches the literal field rule in data-model.md. B2 accepted it (planner, log 2026-12-04
  05:01: "2,4,5,8 accepted"). Tightening it would change the data model. That's for the owner,
  not this review.

## 3. `security-review` result

**There are no findings at HIGH or MEDIUM.** The scan found none at confidence 0.7 or above, so
the false-positive filter had nothing to check. What it covered and why each held:

- **`can()`**: the rules for `view_contact`, `view_team_today` and `edit_own_contact` match
  `contracts/permissions.md`. A target of the wrong kind is refused, an Exited user is refused
  first, and an unknown action is refused.
- **`employeeTarget`**: the UUID pattern is checked before any query. `requireUser()` runs before
  the lookup, so a signed-out visitor can't probe which ids exist. `managerId` and `id` come from
  the database (B1). The query uses parameters.
- **Grants**: the brand isn't exported, and the WeakSet check refuses casts and copies. The grant
  and its target are frozen, and the target's fields are strings or null. `grantedEmployeeId`
  returns only the grant's own employee id.
- **`getEmployeeFacts`**: it reads no grant but returns only `id` and `managerId`, which any
  signed-in user already sees through `employee.view` (ER-2, ER-3). Its only caller is the guard.
- **`saveChange`**: the log row is written in the same transaction. If the log insert fails, the
  whole change rolls back. `no_change` and `refused` roll back. The actor always comes from the
  grant. `jsonb` values are sent as parameters.
- **Input and pure rules**: there's no I/O. Roles are checked against a fixed list. The
  department and manager ids only reach parameterised queries or exact-match lookups. The walk up
  the reporting line is bounded.

It noted two things below the bar: finding 5 above, and that only a comment and a test keep
`getEmployeeFacts` and hand-made targets out of other files. T060 already covers both.

## 4. Carried over (not findings for this phase)

- **Date columns come back as JS `Date` objects.** `lib/data/db.ts` sets no `types` option.
  Before `lib/data/people.ts` (in progress now) and T040–T042 read `join_date` or `exit_date`,
  they should select them as text (`::text`). Otherwise `formatDate` and `diffFields` will get a
  `Date`, not `YYYY-MM-DD`. I first raised this in batch-02-reviewer §5.2.
- **`isCalendarDate` and `addDays` read years 0–99 as 1900–1999.** I first raised this in
  batch-02-reviewer finding 1. It can't happen in normal use.

## 5. Process notes

- I didn't re-run `npm test` for this review. The working tree now holds batch 03's uncommitted
  files (`lib/data/people.ts`, the directory files), so a run would test more than this range. The
  range's own runs are in the batch 01, 02 and 02r reviews: 797 passed, 2 skipped, lint clean.
- To confirm finding 4, I briefly added a probe test, `lib/domain/zz-probe.test.ts`, and deleted
  it straight after. `git status` shows it's gone. I changed nothing else. Batch 03's builder
  should know a file appeared for a few seconds during their work, in case it showed up in a test
  run.
- If the coordinator wants these done in a fix round: findings 1–3 are [Rule] work on Opus,
  test-first. Finding 2 should land before batch 03's `people.ts` is reviewed.
