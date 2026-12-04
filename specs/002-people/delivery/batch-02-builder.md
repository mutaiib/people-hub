# Batch 02: builder report (002-people)

Tasks asked for: T007 to T019, plus amendment B1. All done. T007 to T019 are ticked (T005 and T006,
where B1 lives, were already ticked). Stopped there. Builder: Sonnet 5.5. Nothing committed.

## 1. Tasks done

Every one is `[Rule]` and ran in a fresh Opus subagent. I wrote no app or test code myself.

| Subagent | Tasks | Wave |
|---|---|---|
| 1 | B1: `employeeTarget()` returns the stored id | 1 |
| 2 | T007, T008 `diffFields` | 1 |
| 3 | T012, T013 `isCalendarDate`, `addDays` | 1 |
| 4 | T009, T010 fake transaction, `saveChange` | 2 |
| 5 | T014, T015 reporting rules | 2 |
| 6 | T016, T017 checklist copy | 2 |
| 7 | T018, T019 input checks | 2 |
| 8 | T011 write coverage test | 3, alone |

Subagents in one wave ran at the same time on separate files. I ran `npm test` myself after
waves 1 and 2, and test, lint and build at the end.

No migration, no new package, nothing written to the database, so no `npm run db:seed` was needed.

## 2. Files changed (`git status --short`)

```text
 M lib/auth/guard.test.ts                 (B1)
 M lib/auth/guard.ts                      (B1)
 M lib/domain/dates.test.ts
 M lib/domain/dates.ts
 M specs/002-people/delivery/log.md       (not this batch: coordinator's line)
 M specs/002-people/tasks.md              (ticks only)
?? lib/data/write.test.ts
?? lib/data/write.ts
?? lib/domain/change-log.test.ts
?? lib/domain/change-log.ts
?? lib/domain/employee-input.test.ts
?? lib/domain/employee-input.ts
?? lib/domain/onboarding-copy.test.ts
?? lib/domain/onboarding-copy.ts
?? lib/domain/reporting.test.ts
?? lib/domain/reporting.ts
?? tests/helpers/                         (fake-tx.ts)
?? tests/write-coverage.test.ts
```

Plus this report.

## 3. Test output

### Final

```text
npm test       Test Files  24 passed (24)
                    Tests  797 passed | 2 skipped (799)
npm run lint   exit 0
npm run build  exit 0
```

Before this batch: 639 passed, 2 skipped. The 2 skipped are still the id-parameter checks for
`lib/data/people.ts` and `lib/data/people-changes.ts` (T022, T033).

### Failing first, for the right reason

**B1** (test added, `guard.ts` unchanged):

```text
× gives the id as stored, not as typed, for a known id typed in upper case (B1)
-   "employeeId": "c3e5a7b9-2d4f-4b6c-8d8e-3f5a7b9c1d33",
+   "employeeId": "C3E5A7B9-2D4F-4B6C-8D8E-3F5A7B9C1D33",
Tests  1 failed | 46 passed (47)
```

The target held the typed text. After: 47 of 47.

**T007 → T008**

```text
Error: Cannot find package '@/lib/domain/change-log' imported from .../change-log.test.ts
lib/domain/change-log.test.ts(2,28): error TS2307: Cannot find module '@/lib/domain/change-log'
```

After: 7 of 7.

**T009 → T010**

```text
Error: Cannot find package '@/lib/data/write' imported from .../lib/data/write.test.ts
lib/data/write.test.ts(3,43): error TS2307: Cannot find module '@/lib/data/write'
```

After: 6 of 6.

**T012 → T013**

```text
lib/domain/dates.test.ts(2,10): error TS2305: Module '"@/lib/domain/dates"' has no exported member 'addDays'.
TypeError: addDays is not a function
Tests  11 failed | 2 passed (13)
```

The 11 new tests failed; the 2 old ones passed. After: 13 of 13.

**T014 → T015**

```text
Error: Cannot find package '@/lib/domain/reporting' imported from .../reporting.test.ts
lib/domain/reporting.test.ts(2,71): error TS2307: Cannot find module '@/lib/domain/reporting'
```

After: 36 of 36.

**T016 → T017**

```text
Error: Cannot find package '@/lib/domain/onboarding-copy' imported from .../onboarding-copy.test.ts
lib/domain/onboarding-copy.test.ts(2,51): error TS2307: Cannot find module '@/lib/domain/onboarding-copy'
```

After: 8 of 8.

**T018 → T019**

```text
Error: Cannot find package '@/lib/domain/employee-input' imported from .../employee-input.test.ts
lib/domain/employee-input.test.ts(2,55): error TS2307: Cannot find module '@/lib/domain/employee-input'
```

After: 67 of 67.

In the five "cannot find module" cases no test body ran before the code existed. The failure is the
missing file under test, not a fault in the tests, and the same tests pass once it exists.

**T011** checks the codebase, so it passes on the current tree. Its proof, with a temporary
`lib/data/zz-bad.ts` holding `` sql`update employees set phone = null` `` (deleted afterwards):

```text
FAIL  tests/write-coverage.test.ts > only saveChange writes > no sql`...` template inserts, updates or deletes (writes use the tx handle)
AssertionError: These files write with sql`...` instead of tx: lib/data/zz-bad.ts
Tests  1 failed | 21 passed (22)
```

Without the file: 22 of 22.

## 4. Questions (for the planner; nothing here blocks batch 02)

1. **Form field names** (needed by T031, T035, T036, T040, T054). The documents don't spell them
   out. T019 chose camelCase, the same for raw input keys and `FieldName`: `fullName`,
   `workEmail`, `jobTitle`, `departmentId`, `managerId`, `role`, `joinDate`, `phone`,
   `emergencyContact`. `EmployeeInput` includes `phone` and `emergencyContact` (null when missing).
2. **`MessageKey` is written twice**: `employee-input.ts` and `components/people/text.ts` hold the
   same 23 keys. Should a later task make `text.ts` import it? (Batch 01 question 3, still open.)
3. **`names.first`** for `already_exited` (first name) and `exited_read_only` (full name): still not
   in the contract. Needed before T039, T043, T046, T050. (Batch 01 question 4.)
4. **Email check is literal**: one `@`, no spaces, a dot after the `@`, at most 254 characters. So
   `@company.com` passes. Tightening it would be a data-model change.
5. **Input choices not in the documents**: lengths count characters as the database does (code
   points); a role outside the three gives `role_required`.
6. **`addDays` throws** on text that is not `YYYY-MM-DD`. The contract says nothing about bad input,
   and no test covers it. Keep or remove?
7. **`checkExit` order**: the contract gives none. `already_exited` is checked before
   `exit_has_reports`, and carries the count it was given.
8. **`diffFields`** records a missing or undefined value as null, and compares with `===`, so it
   suits plain values only (text, ids, dates, null).
9. **`fake-tx.ts`** also answers a helper call such as `tx(rows, "id")`, expecting T033 and T042 to
   need it. Remove if you count it as ahead of need.
10. **Write coverage limits**: it sees `sql` tagged templates, as the contract says. It would not
    see `sql.unsafe(...)`, a renamed client, `truncate` or `merge into`. For the T060 review.
11. Batch 01 question 2 (should the id-parameter check count destructured names?) and the batch 01
    reviewer's note (that check should fail, not skip, once T022 and T033 are done) are still open.

## 5. Deviations from the task text

1. T007 to T019 say "run `npm test` and confirm they fail". Because subagents in a wave shared the
   working tree, each showed the failure with `npx vitest run <its file>` plus the `tsc` errors for
   its files, and ran `npm test` after its code.
2. T010: for a null `before` or `after`, `write.ts` passes a plain null instead of `tx.json(null)`.
   The stored value is the same (SQL null).
3. Tests beyond the contract lists, all on the functions these tasks build: one more in
   `write.test.ts`; extra cases in `employee-input.test.ts` and `reporting.test.ts`; 19 checks of
   the scanner itself in `write-coverage.test.ts`.
4. A few extra exported types (`FieldDiff`; `ManagerCheck`, `RoleChangeCheck`, `ExitCheck`;
   `ContactInput`, `FieldErrors`, `RawInput`, `InputCheck`).
5. The optional `speckit-git-commit` hooks were not run (only the coordinator commits).

## 6. Parking-lot ideas added

None.

## Outside this batch

001 T055 stays unticked, as you decided (001 log, 2026-12-04 04:48): SC-007's timing is to be
measured again on the 0.2.0 deploy.

## 7. Fix round 1

Auditor finding: `batch-02-auditor.md` item 1. Because `fake-tx.ts` belongs to T009 (`[Rule]`), a
fresh Opus subagent made the fix. This settles question 9.

`tests/helpers/fake-tx.ts`, the only file changed in this round:

- Removed the non-template helper call signature on `FakeHandle`, with its comment.
- Removed the `FakeHelper` type.
- Removed the helper branch in `makeHandle()`.
- To keep it compiling: the handle's first parameter is now typed `TemplateStringsArray` (it was
  `unknown`), and `isTemplate()`, which only that branch used, is gone.

After the fix, run by me:

```text
npm test       Test Files  24 passed (24)
                    Tests  797 passed | 2 skipped (799)
npm run lint   exit 0
npm run build  exit 0
```

Nothing written to the database. Nothing committed. `contracts/changes.md` and the other batch-02
reports show in `git status` too; they are not from this round.

Deviations: only the two compile changes above.
