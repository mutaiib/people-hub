# B4: planner decisions on phase review findings 4 and 5 (002-people)

**Who**: planner (Fable) | **When**: 2026-12-04 | **Not committed.**
Source: `delivery/phase-foundational-reviewer.md`, findings 4 and 5.
Files changed: `data-model.md`, `contracts/changes.md`, `tasks.md`. No new screen text, file,
message key or package.

## Finding 4: a join date in year 9999 ends in a server error → amended

**Decision**: the join date's year must be from 1900 to 2100. Outside that, the field shows the
existing message `join_date_invalid` ("Enter a real date"). And `addDays` throws if its result is
not a real date, instead of returning broken text.

**Why, from the docs**:

- Principle VIII and FR-039: a person's mistake gets a plain message beside the field, not
  "Something went wrong".
- FR-038: the server checks every input, "a real calendar date" included. A year of 9999 is a
  slip of the finger, not a date anyone joins on.
- The limit has room on both sides. `due_offset_days` is a `smallint`, so a due date is at most
  about 90 years after the join date: 2100 plus 90 years is far below what a date can hold.
  1900 is earlier than any working person's join date.
- The limit lives in the input rule (`checkEmployeeInput`), not in `isCalendarDate`, which keeps
  its one meaning ("a real date written `YYYY-MM-DD`") for phases 3 and 4.
- No new message: adding one would be new screen text for a typo case.

**Turned down**: accepting it (leaves a known server error on a form); a limit inside
`isCalendarDate` (holidays and leave dates in later phases would inherit a rule made for join
dates); only making `addDays` throw (honest, but still a server error).

| Document | Change |
|---|---|
| `data-model.md` "Field rules", `join_date` | Adds "with a year from 1900 to 2100" |
| `contracts/changes.md` §3 "`employee-input.ts`" | Four test cases: `1899-12-31` and `2101-01-01` refused; `1900-01-01` and `2100-12-31` accepted |
| `contracts/changes.md` §3 "`dates.ts`" | `addDays` throws when its result is not a real date; one test (`addDays('9999-12-20', 30)`) |
| `tasks.md` | B4 lines on T012, T013, T018, T019 (all `[Rule]`, ticked: redo test-first, as with B1 to B3) |

## Finding 5: `saveChange` does not check the grant → amended (one line)

**Decision**: yes, it is worth the line. `saveChange` calls `assertGrant(grant, grant.action)`
before it opens the transaction.

**Why, from the docs**:

- Principle V: each log row "records who acted". That is `grant.user.id`. A forged grant here
  would write a false name into the audit record, which is worse than a failed save.
- Principle II and `research.md` 2a: a grant counts only if `authorize()` made it. Today that is
  true for `saveChange` only because every caller remembers its own check.
- `contracts/changes.md` §1 says phases 3 and 4 reuse `saveChange`. The check then protects
  callers that do not exist yet. This also answers L2 from the sync check.
- Cost: one line and one import. `assertGrant(grant, grant.action)` needs no change to the
  guard: the action test passes by itself, so what is left is the "made by `authorize()`" check.
- It does not replace the change function's own `assertGrant` or `grantedEmployeeId`: only those
  say *which* action is allowed. `saveChange` still never calls `can()`.

**Not changed** (the second half of finding 5): `entityId` still comes from `work`, not from
`grant.target`. An add has no employee target (`{ kind: 'none' }`), so the grant can't supply it.
T060 already checks that each change function uses the granted person.

| Document | Change |
|---|---|
| `contracts/changes.md` §1, Rules | One new rule: the check, and why |
| `contracts/changes.md` §1, Required tests | A forged grant and a copied grant: throws, `begin` not called, `work` not run |
| `tasks.md` | B4 lines on T009 (tests first) and T010 (the one line); both `[Rule]` |

## For the coordinator

1. **Spec wording (your call; not applied).** `spec.md` Edge Cases says "Join date: any calendar
   date, past or future". The year limit narrows "any". If you want the spec to say it, the
   smallest change is to that line: *"any calendar date, past or future, with a year from 1900
   to 2100"*.
2. Six ticked tasks now carry B4 text that is not built yet (T009, T010, T012, T013, T018, T019).
   They can ride with the B2 catch-up in batch 04; T012 and T013 are the same file as finding 1.

## `/speckit-analyze` after B4

51 requirements, 67 tasks, coverage 100% (FR-038 and FR-034 gain test cases, not tasks).
Constitution: no conflict; Principles II, V and VIII are better served. `[Rule]` check: every B4
change is in a `[Rule]` task. 0 critical, 0 high, 1 medium, 1 low.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | MEDIUM | `spec.md` Edge Cases "Join date"; `data-model.md` `join_date` | The spec says "any" date; the field rule now has a year limit | Item 1 above |
| I2 | Inconsistency | LOW | T009, T010, T012, T013, T018, T019 | Ticked tasks carry B4 text not built yet | Expected, as with B1 to B3 |
