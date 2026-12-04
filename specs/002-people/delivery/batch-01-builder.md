# Batch 01: builder report (002-people)

Tasks asked for: T001, T002, T003, T004, T005, T006, T066, T067. All done and ticked. Stopped there.
Builder: Sonnet 5.5. Nothing committed.

## 1. Tasks done

| Task | What | Who |
|---|---|---|
| T001 | Confirm 001 is built, then seed | Sonnet |
| T002 | `components/people/text.ts` and its test | Sonnet |
| T003, T004 | Five new actions and their `can()` rules | fresh Opus subagent 1 |
| T005, T006 | `employeeTarget()` and `getEmployeeFacts()` | fresh Opus subagent 2 |
| T066, T067 | Grants carry their target; `grantedEmployeeId()`; coverage test | fresh Opus subagent 3 |

I used one fresh Opus subagent per test-first pair, run one after another. After each I read its
diff and logs and re-ran `npm test` myself (T067: logs and diff read, then the final run below).

### T001 results (before any change)

- `npm test`: 16 files, 480 tests passed. `npm run lint`: clean. `npm run build`: passed.
- `npm run db:check`: every line PASS (14 lines).
- `npm run db:seed`: exit 0; 150 employees, 6 departments, 48 onboarding tasks, 0 activity-log rows.
- 001 ticks: all of T001 to T053 are ticked **except T008** (owner: create the Supabase project).
  See Deviations 1.

### Database

No migration, no database function. The only write to the database in this batch was T001's
`npm run db:seed`. No later step changed data (the new tests mock the database), so the database is
still in the clean seeded state.

## 2. Files changed (`git status --short`)

```text
 M lib/auth/grant.type-test.ts
 M lib/auth/guard.test.ts
 M lib/auth/guard.ts
 M lib/data/employees.ts
 M lib/domain/permissions.test.ts
 M lib/domain/permissions.ts
 M lib/types.ts
 M specs/001-foundation/delivery/log.md     (not this batch: coordinator's lines)
 M specs/002-people/delivery/log.md         (not this batch: coordinator's line)
 M specs/002-people/tasks.md                (ticks only)
?? components/people/                       (text.ts, text.test.ts)
?? specs/002-people/delivery/batch-plan.md  (not this batch)
?? tests/target-source.test.ts
```

Plus this report. The temporary proof files of T066 are deleted.

## 3. Test output

### Final, after all eight tasks

```text
npm test      Test Files  18 passed (18)
                   Tests  639 passed | 2 skipped (641)
npm run lint  clean (exit 0)
npm run build passed (exit 0)
```

The 2 skipped tests are the id-parameter checks for `lib/data/people.ts` and
`lib/data/people-changes.ts`, which do not exist yet. They run once T022 and T033 create them.

### Test-first evidence

**T003 → T004** (rows written, no rules yet):

```text
 FAIL  lib/domain/permissions.test.ts > can: employee.view of an Exited person > lets role employee view an Exited person's profile
AssertionError: expected false to be true
 Test Files  1 failed | 16 passed (17)
      Tests  48 failed | 566 passed (614)
```

Right reason: `can()` had no rule for the new actions, so every new "yes" row fell to the default
"no". The new "no" rows and all of 001's rows passed. After T004: 614 of 614 passed.

**T005 → T006** (tests written, no `employeeTarget` yet):

```text
lib/auth/guard.test.ts(5,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'employeeTarget'.
 FAIL  lib/auth/guard.test.ts > employeeTarget > calls redirect('/sign-in') when there is no user, and looks nobody up
TypeError: employeeTarget is not a function
 Test Files  1 failed | 16 passed (17)
      Tests  9 failed | 614 passed (623)
```

Right reason: the function did not exist. After T006: 623 of 623 passed.

**T066 → T067** (tests and type check written, `guard.ts` unchanged):

```text
lib/auth/grant.type-test.ts(12,34): error TS2344: Type '"user" | "action" | "target"' does not satisfy the constraint 'keyof Grant'.
lib/auth/guard.test.ts(7,3): error TS2305: Module '"@/lib/auth/guard"' has no exported member 'grantedEmployeeId'.
lib/auth/guard.test.ts(385,27): error TS2339: Property 'target' does not exist on type 'Grant'.
 × the grant's target equals the target passed to authorize(): an employee target (Sara, employee.view_contact of herself)
 × grantedEmployeeId > throws for a copy of a real grant, with an employee target
 Test Files  1 failed | 17 passed (18)
      Tests  14 failed | 625 passed | 2 skipped (641)
```

Right reason: grants had no `target` and `grantedEmployeeId` did not exist. All 14 failures are new
tests; 001's guard tests passed. After T067: 639 passed, 2 skipped. 001's guard tests are unchanged
(the only removed lines in `guard.test.ts` are two import lines that gained names).

**T066 coverage test, proof with temporary files** (both deleted afterwards):

```text
 × no file under app/ or lib/ writes kind: "employee" by hand
   These files make an employee target by hand: lib/data/zz-bad.ts
 × lib/data/people.ts: no exported function has a parameter named employeeId or managerId
   lib/data/people.ts has id parameters: getProfile(employeeId), getContact(managerId), listReports(managerId)
```

**T002** is not a `[Rule]` task; its test was written with the code. After it: 485 passed.

## 4. Questions (nothing guessed beyond what is said here)

1. **Upper-case ids.** `employeeTarget()` returns the id as it was typed, as `contracts/changes.md`
   §5 writes it. `UUID_PATTERN` accepts upper case, but `can()` compares ids as text. So someone who
   types their own id in upper case would be refused the "self" actions (contact details, own
   contact edit). It fails closed: nobody gains access. Returning the database's id (`facts.id`)
   would remove it. Planner to decide, before T028.
2. **Destructured parameters.** The id-parameter check in `tests/target-source.test.ts` follows the
   contract: a parameter's own name. It would not catch `getProfile(grant, { employeeId })`.
   Catching that could wrongly flag form input that holds `managerId`. Should it count?
3. **`MessageKey` lives in two places soon.** `text.ts` (T002) had to declare the union itself,
   because `lib/domain/employee-input.ts` does not exist yet. T019 says that file exports
   `MessageKey` and `FieldName` for the others. Should T019 also change `text.ts` to import the
   type? T019 names only the domain files.
4. **What `names.first` holds.** `contracts/changes.md` §3 fixes it for `manager_loop` and the two
   "has reports" messages, not for `already_exited` and `exited_read_only`. `messageText` prints it
   as given: the first name for `already_exited`, the full name for `exited_read_only` (the words in
   `contracts/routes.md` need those). T039, T043, T046 and T050 must fill it the same way.

## 5. Deviations from the task text

1. T001 says T001 to T053 of 001 must be ticked. T008 is not. It is an owner task, the 001 log
   (2026-12-03 23:10) records it as done, the database works, and the coordinator says 001 is
   released. I treated it as a missing tick, went on, and did not touch 001's files.
2. T066: three guard tests beyond the contract's list (`grantedEmployeeId` throws for a
   `leave_request` target; returns the target's id, not the signed-in person's; works with several
   allowed actions).
3. T066: the coverage test is a little wider than the contract: it also matches other spacing and
   backticks, treats `*.type-test.ts` as a test file, sees wrapped exports such as
   `export const f = cache(...)`, and shows a check as skipped while its file is missing. Its second
   half was proved with a temporary `lib/data/people.ts` as well as `zz-bad.ts`.
4. T066: two comments in `lib/auth/grant.type-test.ts` were updated to mention the target.
5. T003: a repeat "Exited user gets no" block for the five new actions (001's general test already
   covers them), kept because the contract names the case.
6. The optional `speckit-git-commit` hooks were not run (only the coordinator commits).

## 6. Parking-lot ideas added

None.
