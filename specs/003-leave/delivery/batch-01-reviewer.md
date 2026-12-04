VERDICT: PASS

# Batch 01: reviewer report (003-leave)

Scope: T001, T002a (I reviewed only the script, as a test; the task is not ticked) and T003 to T006.

What I read:
- uncommitted changes only, on `feature/003-leave`
- in `specs/003-leave/delivery/`, only the builder report
- `specs/003-leave/tasks.md`, the ticks only

I did not open `.delivery/` or any `.env*.local` file. I did not connect to the database. I changed
no code or spec.

Reviewer: Opus 5.5. No findings against T003 to T006. T002a waits on the planner (section 5).

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 1012 tests |
| `npm run lint` | pass |
| No temporary file left behind | `lib/data/zz-bad.ts` is not in `git status`. `supabase/migrations/` holds only the two 001 files. |
| `[Rule]` on Opus | The builder report (section 1) says T002a, T003/T004 and T005/T006 each ran in a fresh Opus subagent. The failing output in the report matches what I got below. |

### Test-first: I ran each failing test myself

Each time I worked on a copy of the repo in the scratchpad, with the code under test put back to
HEAD.

| Test | Code put back to HEAD | Result | Reason |
|---|---|---|---|
| T003 | `lib/domain/permissions.ts` | 2 failed, 457 passed: `leave.list_pending` for `hr_admin` and for `manager`, "→ yes" | Right reason: `can()` had no rule yet. The "no" rows pass on the old code, because an action with no rule answers no. Every 001 and 002 row stayed green. |
| T005, guard | `lib/auth/guard.ts` and `lib/data/employees.ts`, with `lib/data/leave-facts.ts` removed | 28 failed, 51 passed, matching the builder's count | Right reason, the code under test was missing: `leaveRequestTarget is not a function` (12), `filterDecidable is not a function` (6), `grantedLeaveRequestId` is `undefined` (`expectNoRequestId` checks the type first, so a missing function can't pass as a refusal), the Exited `employeeTarget` case kept the manager's id, and Arjun was allowed `leave.view` of an Exited former report. |
| T005, scanner self-tests | `ID_PARAMETERS` set back to `employeeId, managerId` | 3 failed: plain, destructured, and by property name | Right reason: `requestId` was not yet in the set. |
| T005, hand-made target check | Added a temporary `lib/data/zz-bad.ts` with the task's object | Failed, naming `lib/data/zz-bad.ts` | Right reason. |

## 2. T003 and T004 against `contracts/permissions.md`

- **`lib/types.ts:44`.** `leave.list_pending` is in `ACTIONS` right after `leave.view`.
  `lib/types.ts:59`: the `leave_request` target gains `requestId: string`. Nothing else in the file
  changed.
- **`lib/domain/permissions.test.ts`:**
  - Every existing `leave_request` target now has `REQUEST_ID`, and no expected answer changed.
  - The table rows are HR Admin yes, Manager yes and Employee no, all with target `none` (`:346-349`).
  - The Exited rows come from 001's loop over every role and every action in `ACTIONS` (`:577-585`),
    so all three Exited roles are covered for the new action.
  - Both named cases from "Required tests" were added (`:843-870`): an HR Admin approves and
    rejects the request of someone who has another manager, and `leave.view` of an Exited target
    is yes for an HR Admin.
- **`lib/domain/permissions.ts:70-73`.** The rule is target `none`, and only `hr_admin` or
  `manager`. It sits inside step 3, so the Exited check and the unknown-action check still come
  first. No other rule changed.

## 3. T005 and T006 against `contracts/permissions.md`, "Guard additions" and "Exited people"

### `leaveRequestTarget` (`guard.ts:85-100`)

It follows the contract's four steps in order:
1. It calls `requireUser()`.
2. It tests the id with `UUID_PATTERN` from `lib/domain/sign-in.ts`, with no second pattern.
3. It reads the request through `getLeaveRequestFacts`.
4. It returns all three ids as the facts give them.

It never calls `can()`.

The tests cover every case the contract lists:
- signed out: a redirect and no lookup (`guard.test.ts:550`)
- 5 kinds of non-UUID text, each giving null with no lookup (`:557`)
- an unknown id gives null (`:569`)
- a known id gives the target (`:576`)
- a person with no manager gives `managerId` null (`:588`)
- an id typed in upper case gives the stored, lower-case ids (`:604`)

### `grantedLeaveRequestId` (`guard.ts:151-157`)

It calls `assertGrant` first, then refuses any target that is not `leave_request`.

The tests cover:
- the right action gives the id
- one of several allowed actions gives the id
- another action throws
- `employee` and `none` targets, each on a real grant, throw
- a grant forged with a cast throws
- a `{ ...grant }` copy throws

Each refusal test also shows that the real grant still works.

### `filterDecidable` (`guard.ts:164-176`)

It is pure and keeps the rows' order. It asks `can(user, 'leave.approve', …)` for each row, building
the target from that row.

The tests cover everything the contract lists:
- Arjun keeps only his direct report's row.
- Priya keeps every row except her own, including one with `managerId` null.
- Sara keeps nothing.
- All three Exited roles keep nothing.
- The order is kept, and the rows come back as the same objects.
- The rows given are not changed.

### The frozen grant

`guard.test.ts:637`: a grant from `authorize('leave.approve', target)` holds a frozen target with
the same `requestId`.

### Exited people

- **`lib/data/employees.ts:56-71`.** `getEmployeeFacts` also selects `status`. The comment at the
  top now names five grant-free reads, and says the list stays at five.
- **`guard.ts:73-76`.** `employeeTarget` gives `managerId: null` when the status is `exited`.
  Nothing else in it changed.
- **No phase 2 answer changes.** I read `can()`: `leave.view` is the only rule that reads
  `managerId` on an `employee` target. `employee.view_contact`, `employee.view_team_today`,
  `employee.edit` and `employee.exit` don't read it. No code under `app/`, `lib/` or `components/`
  reads `target.managerId` outside `can()`. So the contract's line "No phase 2 answer changes"
  holds.
- **The tests.** Active and Onboarding keep the manager's id. The existing tests, which give no
  status, are unchanged and green. With the real `can()`, Arjun is refused `leave.view` of his
  Exited former report and allowed it while she is Active, and Priya is allowed.

### `lib/data/leave-facts.ts`

- It imports `server-only`.
- It makes one query: `leave_requests` joined to `employees` on the person who asked, with the id
  as a parameter. It takes no grant.
- Its comment says this is the fifth grant-free read, for the guard only.
- Only `lib/auth/guard.ts` imports it, apart from the guard test's mock.

### `tests/target-source.test.ts`

- It now also fails on `kind: "leave_request"` in any quote style outside the two skipped files.
- `requestId` is in the scanner's set of id names, with three self-tests.
- As the task says, the two leave files are not added to its file list yet; T022 adds them.

### Guarded functions left alone

`authorize`, `requireUser`, `assertGrant` and `grantedEmployeeId` are unchanged.

## 4. T001

- The builder's checks match the task text.
- T001 is rightly left unticked, because `npm run db:seed` was held back on your instruction.

## 5. T002a: the script, reviewed as a test

The change to `scripts/db-check.ts` matches `contracts/database.md` section 4 word for word.

**The three widened lines:**
- `service_role` is added to the sequence line (`:185`), the function line (`:195`) and the
  grantee list of the default-rights line (`:208`).
- All three are renamed exactly as the contract's table says.

**The probe (`checkProbe`, `:220-256`):**
- It makes the function and the table with the contract's SQL.
- The function line checks the three roles with `has_function_privilege`. It also checks that
  `aclexplode(coalesce(proacl, acldefault('f', proowner)))` has no row with `grantee = 0`, and it
  prints "PUBLIC" when there is one.
- The table line checks the seven table rights.
- The sequence line uses `pg_get_serial_sequence`.
- All three names match the contract word for word.

**Order and rollback:**
- The probe runs after `checkShape`, so the 9-table count can't see the probe table.
- It also runs after `checkLockdown`. That is required. If the function line in the lockdown part
  saw the probe, it would fail today too, giving a sixth failure that the contract's list in
  section 5 does not have.
- The script still connects with `DATABASE_ADMIN_URL`, and still throws `RollBack`, so nothing is
  saved.
- Nothing else in the script changed.

**The planner's question: 3 failures, not 5.** I did not query the database; I read the 001 lockdown
migration instead.
- `supabase/migrations/20261203182820_lockdown.sql:44` revokes sequences only from anon and
  authenticated. Lines 49-51 change the defaults only for anon and authenticated.
- So whether `service_role` holds any sequence rights depends on Supabase's own defaults, not on
  our migrations. The builder's queries found none (the ACL is `{postgres=rwU/postgres}`).
- The script is right against section 4. The guess in section 5, step 1 is what is wrong, for the
  two sequence lines.
- My reading of section 3, not tested: the in-schema revoke for `service_role` on tables closes the
  default-rights line and the table probe line. The global `revoke execute on functions from
  public` closes the PUBLIC part of the function probe line. The two sequence statements would be
  harmless no-ops.
- So I agree with the builder that the section 3 SQL should make every line pass. Whether to amend
  section 5 step 1 is the planner's and owner's decision (`_common.md`: a design gap). I did not
  decide it.

One more point for the coordinator. Until T002b is applied, `npm run db:check` fails on this
branch. That is the expected state of a test-first step. It means any gate that runs `db:check`
(T001, and later batches) is red until the ruling lands.

## 6. Parking lot and deviations

- Builder deviations: the extra read-only queries in T002a, and wrapping `zz-bad.ts` in `export const`.
  Neither changes code beyond the tasks.
- The two parking-lot lines (renaming the test block, and a test that only the guard uses the fact
  reads) are ideas only, and nothing was built.
