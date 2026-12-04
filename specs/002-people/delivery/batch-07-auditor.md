VERDICT: IN SCOPE

# Batch 07 audit: B7 catch-up (T051, T053, T054), T057 to T063 (002-people)

Scope and process only. Uncommitted changes, leaving out `.delivery/`, `specs/002-people/delivery/`
and `.env*.local`. Out-of-scope items: **none**.

## Every change has a task

| File:line | Change | Task |
|---|---|---|
| `lib/domain/people-decisions.ts:397-413` | Exited check first in `decideOwnContact`, and its comment | T054 (B7) |
| `lib/domain/people-decisions.test.ts:729-747` | Refusal test, three inputs | T053 (B7); `changes.md` §3 "whatever raw holds" |
| `lib/data/people-changes.test.ts:1058-1064` | Exited row under the lock | T053 (B7) |
| `components/people/exit-confirm.tsx:24-35` | After `exit_has_reports` or `already_exited`: message and back link only | T051 (B7) |
| `scripts/measure.ts` | People addresses, own-profile row, Meera's id, wider column, a stop if Meera is missing | T057 |
| `components/people/employee-form.tsx:15,149` | `format={formatDate}` on "Join date" | T059 (B6) |
| `components/people/employee-form.tsx:110` | `select()` built from `text()` | T061, finding 5 |
| `components/people/directory-filters.tsx:51,62` | Arrow wrappers removed | T061, finding 6 |
| `app/(app)/people/[id]/edit/page.tsx:13,88` | `NO_MANAGER` in place of `"none"` | T061, finding 7 |
| `app/(app)/people/[id]/exit/page.tsx:13,46-49` | `checkExit` in place of the hand-written rule | T061, finding 8 |
| `components/people/text.ts:19-31`, `text.test.ts:46-51` | `formatDate` returns text that is not a real date as it is | T061, finding 1 |
| `specs/002-people/tasks.md` | Only T057 to T062 changed from `[ ]` to `[X]` (word diff) | process |

## The T059 and T061 fixes: behaviour

None goes beyond `contracts/routes.md`.

- `formatDate`: real dates read as before. The old code gave an invalid date for `2026-13-01` and
  2 March for `2026-02-30` (checked in Node). Only text that is not a real date behaves differently.
  `format` is a real `DateInput` setting, and `routes.md` ("A date") asks for it if it exists.
- `select()`: same name, value, change handler, status and width.
- Directory filters: the state setter is passed straight in. Same effect.
- `NO_MANAGER`: its value is `"none"`.
- `checkExit`: same order (Exited first, then reports), same keys, name and count. The count still
  comes from `getProfile`'s direct reports, which leave out Exited people.

## Process

- Last commit is still `ca27dce`. No commit by the builder.
- No change to spec, plan, contracts or `package.json`. No new file besides the builder report, and
  no new export, route, dependency, table, column or screen text. No `NEXT_PUBLIC_` in the diff.
- T063 is not ticked. T064 and T065 are untouched.
- `npm test`: 27 files, 958 tests pass. `npm run lint`: clean.

## Review tasks: are the findings true?

**T058: true.** I compared the texts in `text.ts` with `routes.md` by eye. They match.

**T060: true on what I checked, with one qualification.**
- Confirmed by search or reading: no client component imports `lib/data` or `lib/auth`;
  `getEmployeeFacts` is called only from `lib/auth/guard.ts`; only the guard builds an `employee`
  target; `Grant` casts appear only in tests of refusals; no `sql.unsafe`, `truncate`, `merge into`
  or renamed `sql` client in `app/` or `lib/`; search text is escaped and passed as a parameter;
  `listDirectory` and `getProfile` select no phone or emergency contact; the four actions ask the
  guard before the change function and pass no id; all three changes refuse an Exited row.
- `tests/target-source.test.ts` and `tests/write-coverage.test.ts`: 33 of 33 pass together.
- Qualification: the task says no function in `people-changes.ts` that reads one person takes an id
  from its caller. `loadEmployeeRow` (`lib/data/people-changes.ts:78`) and `loadPeopleReportingTo`
  (`:106`) do. Both are private. The first gets the id from `grantedEmployeeId`; the second gets
  `current.id`, from the row loaded with that id (`:254`). The builder reported this as "Info" and
  asked (question 2). "All checks pass" holds only if the rule means exported functions. That needs
  a ruling; no code in this batch added it.

**T061: the findings I checked are true** (1; 2, the link shows twice; 4, `manager_required` for an
unknown id spelling; 5 to 8). I did not check 9 to 18, and did not rerun the failing tests for 1.

**T062: the search result is true.** The only `.begin(` is in `lib/data/write.ts`; every
`insert into` and `update` is there or in `lib/data/people-changes.ts` on `tx`; no `delete from`.
The log counts (0 to 5) need the database, which I did not touch.

## Notes for the coordinator (not scope breaches)

1. **T059 is ticked, but part of it was not checked.** The task lists loading and error states and
   announced errors. The builder says loading and error screens were not seen at run time, and no
   real screen reader, dark theme or 200% zoom was tried.
2. **The new T051 branch has no recorded check.** No test covers it, and the builder report names
   no browser run of an exit refused by the action after the page opened.
3. **Two links after that refusal** (`exit/page.tsx:54` and `exit-confirm.tsx:31`). T051's B7 text
   asks for the second one; `routes.md` says "the same as the page shows". Builder question 1.
4. **T063 and SC-008 stay open:** the last speed run failed, SC-001 was not timed validly, and a
   database query hung twice with no verified cause.

## Not checked

`npm run build`, `npm run db:check`, the speed runs, anything in a browser, and the Opus subagent's
failing output. I did not open the parking-lot or log changes.
