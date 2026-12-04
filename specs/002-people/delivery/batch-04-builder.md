# Batch 04: builder report (002-people)

Asked for: the catch-up on amended ticked tasks (B2, B3, B4), then T030 to T038. All done. Stopped
after T038. Builder: Sonnet 5.5. Nothing committed. One data change was made (the T038 add), and
`npm run db:seed` was run after.

## 1. Tasks done

| Work | Who |
|---|---|
| Catch-up (a) `addDays` bad text (B2) and unreal result (B4), T012/T013 `[Rule]` | fresh Opus subagent |
| Catch-up (a) destructured-id check, T066 `[Rule]` (B2) | fresh Opus subagent |
| Catch-up (a) Exited with 2 reports → `already_exited` (B2), and (b) `countDirectReports` plus the not-Exited filter, T014/T015/T022 `[Rule]` (B3) | one fresh Opus subagent |
| Catch-up (c) `saveChange` calls `assertGrant`, T009/T010 `[Rule]` (B4) | fresh Opus subagent |
| Catch-up (c) `join_date` 1900 to 2100, T018/T019 `[Rule]` (B4) | fresh Opus subagent |
| T030, T031 `decideAdd` `[Rule]` | fresh Opus subagent |
| T032, T033 `addEmployee` `[Rule]` | fresh Opus subagent |
| T036 `addEmployeeAction` `[Rule]` | fresh Opus subagent |
| T034, T035, T037, T038 | builder (Sonnet) |

T030 to T038 are ticked. The catch-up tasks were already ticked. I ran the tests myself after the
subagents and did not edit their code.

## 2. Files changed (`git status --short`)

```text
 M app/(app)/people/page.tsx             T037
 M components/people/text.ts             T035
 M lib/data/people.ts                    B3 (Opus); T034 (builder)
 M lib/data/write.test.ts                B4
 M lib/data/write.ts                     B4
 M lib/domain/dates.test.ts              B2, B4
 M lib/domain/dates.ts                   B2, B4
 M lib/domain/employee-input.test.ts     B4
 M lib/domain/employee-input.ts          B4
 M lib/domain/reporting.test.ts          B2, B3
 M lib/domain/reporting.ts               B3
 M specs/002-people/delivery/log.md      not mine: coordinator
 M specs/002-people/tasks.md             ticks only
 M tests/helpers/fake-tx.ts              T032 (helper call, B2 item 9)
 M tests/target-source.test.ts           B2; T033
?? app/(app)/people/actions.ts           T036
?? app/(app)/people/new/                 T037
?? components/people/employee-form.tsx   T035
?? lib/data/people-changes.test.ts       T032
?? lib/data/people-changes.ts            T033
?? lib/domain/people-decisions.test.ts   T030
?? lib/domain/people-decisions.ts        T031
```

Plus this report.

## 3. Test output

### Final

```text
npm test       Test Files  27 passed (27)
                    Tests  866 passed (866)      nothing skipped
npm run lint   exit 0
npm run build  exit 0   (routes now include /people/new)
```

### Failing first

**B2 `addDays`** (`addDays('2026-02-30', 1)`). `addDays('tomorrow', 1)` already threw, so that test
only records the rule.

```text
 FAIL  lib/domain/dates.test.ts > addDays > throws for 30 February
AssertionError: expected [Function] to throw an error
      Tests  1 failed | 14 passed (15)
```

**B4 `addDays`:**

```text
 FAIL  lib/domain/dates.test.ts > addDays > throws when the result is past year 9999
AssertionError: expected [Function] to throw an error
      Tests  1 failed | 15 passed (16)
```

**B2 destructured ids:**

```text
 × catches ({ employeeId }) and ({ managerId }), destructured by name (amendment B2)
 × catches ({ id: employeeId }) and ({ id: managerId }), destructured under another name (amendment B2)
 × catches the names inside nested and array patterns (amendment B2)
AssertionError: expected [] to deeply equal [ 'a({ employeeId })' ]
      Tests  3 failed | 5 passed | 1 skipped (9)
```

**B3 `countDirectReports`** (all five new tests). The B2 `checkExit("exited", 2)` test passed at
once: the code already did this.

```text
 FAIL  lib/domain/reporting.test.ts > countDirectReports (B3: Exited people are not counted) > counts 0 when nobody reports to the person
TypeError: countDirectReports is not a function
      Tests  5 failed | 37 passed (42)
```

The two query filters (`getProfile`, `listReportsOnLeave`) have no unit test in the task text. The
browser check in section 4 covers the first.

**B4 `saveChange`:**

```text
 × a grant forged with a cast: throws, begin is never called, and work never runs
 × a copy of a real grant: throws, begin is never called, and work never runs
AssertionError: promise resolved "null" instead of rejecting
      Tests  2 failed | 6 passed (8)
```

**B4 join date:**

```text
 × 1899-12-31 (outside 1900 to 2100) → join_date_invalid
 × 2101-01-01 (outside 1900 to 2100) → join_date_invalid
AssertionError: expected {} to deeply equal { joinDate: 'join_date_invalid' }
      Tests  2 failed | 69 passed (71)
```

**T030 → T031:**

```text
 FAIL  lib/domain/people-decisions.test.ts
Error: Cannot find package '@/lib/domain/people-decisions' imported from .../people-decisions.test.ts
      Tests  no tests
```

After: 9 of 9.

**T032 → T033** (with the target-source change already made):

```text
 FAIL  lib/data/people-changes.test.ts
Error: Cannot find package '@/lib/data/people-changes' imported from .../people-changes.test.ts
 FAIL  tests/target-source.test.ts > a data function about one person takes no id > lib/data/people-changes.ts: ...
AssertionError: lib/data/people-changes.ts is missing: expected false to be true
      Test Files  2 failed | 25 passed (27)
```

After: 866 of 866.

T036 has no unit test in the task. The Opus subagent checked it with a throwaway test in the
scratchpad (not in the repo): 7 of 7.

## 4. Browser checks (T038)

Local app only (`npm run dev`, now stopped), `CHROME_DEVTOOLS_AXI_SESSION=builder`, auto-connect
off. Scripted.

| Check | Result | Seen |
|---|---|---|
| Sara line 2 (US3-5) | pass | no "Add employee" button |
| Priya line 3 (US3-2) | pass | empty save: all seven fields show their message, each tied to its field and marked invalid; "Check the fields below and try again." above the form, with focus |
| Priya line 4 (US3-4) | pass | "Choose a manager", "No manager", then 22 people; the database has 20 managers and 2 HR admins, none Exited. Names and job titles read as managers; I did not match them one by one |
| Priya line 5 (US3-3, FR-039) | pass | Sara's email in capitals: "Someone already has this work email"; the other six fields kept. Same after a second save |
| Priya line 6 (US3-1, SC-003) | pass | 28 s scripted, including the two refused saves; no hand timing. Profile, "Employee added.", status Onboarding |
| Priya line 7 (US3-7) | pass | 8 checklist rows; title, owner and due date (join date + offset) match the template, across the year end |
| Log row (US3-6) | pass | log went 0 → 1; action `employee.create`, actor Priya Nair, `before` null, `after` has `checklist_tasks: 8` |
| Arjun and Sara at `/people/new` | pass | "You don't have access to this"; the tab title stays "Add employee" |
| B3: Amar Patel and Aditi Reddy | pass | Aditi (Exited) is not in Amar's direct reports; her profile still names him as manager |

Then `npm run db:seed` (150 employees, 48 onboarding tasks, activity log 0).

**Fixed during T038:** the empty "Join date" field showed "Select a date", which is not in the
contract. The form now passes an empty placeholder, so only the browser's own date hint shows. I
looked at the empty form again after the change.

**Not checked in the browser:** the "Cancel" link, keyboard-only use, narrow screens, and the
`no_access` message inside the form (it needs the role to change while the form is open).

## 5. Questions (for the planner)

1. **Scanner (T066):** `({ employeeId: id })` passes, because the contract speaks of the bound name.
   Should the property name count too? Nor does it see `input.employeeId` on a plain object
   parameter.
2. **Empty template:** `addEmployee` runs no checklist insert when the template has no rows (an
   insert with no rows is not valid SQL). Worth a line in `contracts/changes.md`.
3. **`decideAdd`:** the log's `after` includes `id` and `status`. The email, department and manager
   checks run even when other fields fail, so every error shows at once. Both as intended?
4. **Layering:** `lib/domain/people-decisions.ts` takes the `LogEntry` type from `lib/data/write`
   (type only). Move the type to `lib/domain/change-log.ts`? It also repeats the `"none"` reading
   that `employee-input.ts` does not export.
5. **Form types:** the form imports the `FormState` type from `actions.ts`, as T036 says.
   `research.md` 7 says a component declares its own props shape.
6. **Join date field:** it is the browser's own date field, so its format follows the browser (here
   mm/dd/yyyy), while the profile shows "28 December 2026". Fine?
7. The comment on `saveChange` does not yet mention that it checks the grant (B4). Comment only.
8. Seen in the dev log: Next.js prints server action arguments in the local terminal, including
   typed form values. It will include phone and emergency contact once those forms exist.

## 6. Deviations from the task text

1. **T038: I did not tick `quickstart.md`.** My role file says never to edit it. Results are above.
2. **T030:** the failing run used `vitest` and `tsc` separately, not `npm test`, because `tsc` was
   already failing on the half-built form.
3. **T033:** no checklist insert when the template is empty (question 2).
4. **T036:** the action reads the add form's seven fields, not all nine. `phone` and
   `emergencyContact` are not on the add form and are never saved by an add.
5. **T035:** the date field's `name` is passed through a spread, because the Astryx props type
   leaves `name` out. It posts correctly.
6. **B4 `addDays`:** an extra guard keeps our own error message for an impossible `n`, and the
   bad-input message now reads "Not a real date written YYYY-MM-DD".
7. **Extra tests** beyond the listed cases: one in T030 (every field error listed), two in T032
   (empty template; another database error rolls back), and "must pass" cases for the scanner.

The optional `speckit-git-commit` hooks were not run (only the coordinator commits).

## 7. Parking-lot ideas added

None.

## 8. Fix round 1

Asked for: T068 and the B5 code changes in `delivery/batch-04-planner.md`. All done. Stopped after
them. Nothing committed. No data changed, so no reseed was needed.

### Tasks done

| Work | Who |
|---|---|
| T066 (B5): the scanner also counts the property name, `({ employeeId: id })` | fresh Opus subagent |
| T008, T010, T031 (B5): `LogEntry` now lives in `lib/domain/change-log.ts` | same Opus subagent |
| T019, T031 (B5): `employee-input.ts` exports the `none` reading (`NO_MANAGER`, `readManagerId`); `people-decisions.ts` uses it | same Opus subagent |
| T010 (B5, comment only): the `saveChange` comment says it checks the grant | same Opus subagent |
| T068: four `error.tsx` files for the form pages | builder (Sonnet) |

T068 is ticked. The B5 tasks were already ticked. No file in `lib/domain/` imports from
`lib/data/` now.

### Files changed in this round

```text
 M lib/data/write.ts
 M lib/data/write.test.ts                 import line only
 M lib/domain/change-log.ts
 M lib/domain/employee-input.ts
 ?? lib/domain/people-decisions.ts
 M tests/target-source.test.ts
 M specs/002-people/tasks.md              T068 tick
 ?? app/(app)/people/new/error.tsx
 ?? app/(app)/people/[id]/edit/error.tsx
 ?? app/(app)/people/[id]/exit/error.tsx
 ?? app/(app)/people/[id]/contact/error.tsx
```

Plus this section. The other changes in `git status` are batch 04's, or the planner's, reviewer's,
auditor's and coordinator's.

### Test output

```text
npm test       Test Files  27 passed (27)
                    Tests  868 passed (868)
npm run lint   exit 0
npm run build  exit 0
```

Failing first, T066 (self-tests added, scanner not yet changed):

```text
 × catches ({ employeeId: id }), destructured by the property name (amendment B5)
 × catches ({ managerId: m }), destructured by the property name (amendment B5)
AssertionError: expected [] to deeply equal [ 'a({ employeeId: id })' ]
AssertionError: expected [] to deeply equal [ 'b({ managerId: m })' ]
      Tests  2 failed | 9 passed
```

The `LogEntry` move, the `none` reading and the comment change no behaviour. Their proof is that
the existing tests pass with no assertion changed.

### T068 proof (browser, local app, as Priya)

| Check | Result | Seen |
|---|---|---|
| Temporary `throw new Error("check")` on `/people/new` | pass | "Something went wrong" and "Try again"; not "We can't load the directory." |
| Line removed | pass | the Add employee form is back; no `throw` left in the file |

The edit, exit and contact folders hold only `error.tsx` until their pages are built, so those
three were not seen in the browser. "Try again" was not clicked.

### Questions

None.

### Deviations

The scanner also counts a quoted property name (`({ "employeeId": id })`). No self-test covers that
form; T066 names the two unquoted ones.

### Parking-lot ideas added

None.
