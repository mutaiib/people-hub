VERDICT: PASS

TEST-FIRST: FAILS FOR THE RIGHT REASON (B1, T007, T009, T012, T014, T016, T018; I re-ran them myself, see section 3)

# Batch 02: reviewer report (002-people)

Tasks: T007–T019, plus amendment B1 (in T005/T006). Reviewer: Opus 5.5.

## 1. What I checked

- Uncommitted changes only: `git status --short` and `git diff`. I read every new file in full:
  `lib/data/write.ts`, `write.test.ts`, `tests/helpers/fake-tx.ts`, `tests/write-coverage.test.ts`,
  and the five `lib/domain` files with their tests. For `employee-input.test.ts` I read the test
  names and the checks, not every fixture line.
- From `specs/002-people/delivery/` I opened only the builder report named in the brief. I did not
  open `.delivery/` or `.env*.local`.
- Compared against: tasks.md T007–T019; `contracts/changes.md` §1, §3 and §5 (B1);
  data-model.md "Field rules" and "Reporting rules"; research.md §2–§4; the foundation migration
  (`activity_log` columns); the constitution (III, IV, V); and AGENTS.md.
- `npm test` (`tsc --noEmit`, then vitest): **24 files, 797 passed, 2 skipped, exit 0.** The same
  2 skips as in batch 01 (`people.ts` and `people-changes.ts` don't exist yet).
- `npm run lint`: **exit 0.** This covers `peoplehub/database-boundary`: `write.ts` takes `sql` from
  `./db` and never imports `postgres`.
- I did not run `npm run build`; the builder reports it passed. There is no migration and nothing
  was written to the database.
- [Rule] on Opus: the builder report (section 1) says every task and B1 ran in a fresh Opus
  subagent, eight in all, and that the builder (Sonnet) wrote no app or test code. I can't check
  the models beyond that report.
- `tasks.md`: only T007–T019 were ticked. The text is unchanged.

## 2. Per task

| Task | Result | Notes |
|---|---|---|
| B1 | OK | `employeeTarget` returns `facts.id` (`lib/auth/guard.ts:71`). The new test types Sara's id in upper case and expects the stored id back, and also checks that the lookup got the typed text. It matches `changes.md` §5 step 4 and its required test. |
| T007/T008 | OK | All 7 required cases are covered. `diffFields` compares only the keys of `after`, treats null and undefined as the same, records undefined as null, and returns null when nothing differs. It's pure. |
| T009 | OK | The fake records each query's text, values and handle in order. It returns queued rows matched by a fragment, can fail on a fragment with `code` and `constraint_name`, and records committed or rolled back. It imports neither `@/lib/data/db` nor `postgres`. `write.test.ts` gets Priya's grant from `authorize()` and casts no grant. All four required cases are there: `saved` (one insert, same handle, last query, actor from the grant), `no_change`/`refused`, `work` throws, and the log insert fails. |
| T010 | OK | Matches §1. It imports `server-only`; exports `LogEntry` and `WorkResult`; `WriteTx` is branded with an unexported `unique symbol`, and its shape comes from `sql.begin`'s callback. `saved` inserts one `activity_log` row with `tx` and `actor_id = grant.user.id`. `no_change` and `refused` throw a private `NotSaved` inside `begin` and catch it outside, so the transaction rolls back and the caller still gets `result`. Other errors pass on. It never calls `can()`. See note 5.1 on null `before`. |
| T011 | OK | It scans `app/` and `lib/`, skipping test files. It fails, naming the file, on `.begin(` outside `write.ts`, and on insert, update or delete in any letter case inside a template tagged `sql`. It uses the TypeScript parser, so `tx` templates, comments and untagged strings are not flagged. 19 self-checks cover upper case, typed templates, line breaks, aliases, nested templates and `.tsx`. The builder's proof with `zz-bad.ts` is in their report. That file is gone. |
| T012/T013 | OK | All required date cases are covered. Both functions use `Date.UTC` and read no clock and no zone. `todayInZone` is unchanged. See minor finding 1. |
| T014/T015 | OK | Every required case is covered: loops of 2, 3 and 5; an unrelated branch; Exited; Employee role; HR Admin; an unknown id; data that already holds a loop; an add; all `checkRoleChange` and `checkExit` cases. There are also tests that check the order of checks. The order and types match §3. The walk stops after `people.length` steps. `chain` runs from the chosen manager to the employee. |
| T016/T017 | OK | All 8 required cases are covered. `buildChecklist` sorts a copy and never changes its input or assumes 8 tasks. |
| T018/T019 | OK | Every case in §3 and every field rule in data-model.md is covered. It returns all errors at once, trims, maps empty optional values to null, lower-cases nothing, and maps `none` to null. Lengths count code points, the way `char_length` does. It exports `EmployeeInput`, `FieldName` and `MessageKey`, as the task asks. That `MessageKey` is now written twice (here and in `components/people/text.ts`) is planner question B2-2. I'm not judging it here. |

## 3. Test-first, re-run by me

I made a scratch copy from `git archive HEAD` with only the batch's test files added (and the
fake). So `guard.ts` and `dates.ts` were as at HEAD, and `write.ts`, `change-log.ts`,
`reporting.ts`, `onboarding-copy.ts` and `employee-input.ts` were absent. I made no change to the
working tree, and I deleted the copy afterwards.

- **B1:** 1 failure: "gives the id as stored, not as typed…". It's an assertion that the target
  holds the typed upper-case text. Right reason.
- **T012:** 11 failures, `isCalendarDate is not a function` (6) and `addDays is not a function` (5).
  `tsc` shows TS2305 for the two missing exports. The 2 old `todayInZone` tests pass. Right
  reason.
- **T007, T009, T014, T016, T018:** each file fails to load with `Cannot find package
  '@/lib/…/<module>'`, and `tsc` shows TS2307 for the same path. The other `tsc` errors (TS7006,
  implicit `any`) follow only from the missing module. Each path is the one the contract names,
  and it resolves once the file exists. So the cause is the missing code, not a bad import path.
- **Do the test bodies fail on their own?** A missing module stops the whole file before any test
  body runs. To check that no test would pass for nothing, I ran those five files against stub
  modules that export the right names but throw. Result: **124 of 124 failed** (6 + 7 + 67 + 8 +
  36, the same counts the builder reports as passing). No test passes without real code behind it.
- **T011:** in the copy without `write.ts`, only "finds the files to check" fails, because it
  expects `write.ts` to exist. As the task says, the check itself passes on a clean tree and is
  proved with a temporary bad file.

## 4. Findings

No blocker or major findings.

1. **minor, T013**, `lib/domain/dates.ts:35` and `:47`. `Date.UTC` reads years 0–99 as 1900–1999.
   So `isCalendarDate("0050-01-01")` gives false, although it's a real date written `YYYY-MM-DD`,
   and `addDays("0050-01-01", 1)` gives `"1950-01-02"`. This can't happen in practice, because
   every join date passes `isCalendarDate` first, and that refuses such years. Optional fix: build
   the date with `setUTCFullYear(year, month - 1, day)`. No action needed for phase 2. It could go
   in the parking lot.

## 5. Notes for the coordinator and planner (not findings)

1. **T010 deviation (null `before`/`after`).** I accept it. A plain `null` is stored as SQL NULL in
   the nullable `jsonb` columns (foundation migration, lines 118–119). `tx.json(null)` would store
   the JSON value `null` instead, so a "`before` is null for a create" check would have to look
   for two kinds of null. The test pins this (`write.test.ts`, the first `saved` case). The
   planner may want `changes.md` §1 to say "null stays SQL null".
2. **A risk for later batches (T022, T040–T042).** `lib/data/db.ts` sets no `types` option, so
   postgres.js gives `date` columns (`join_date`, `exit_date`) back as JS `Date` objects. A `Date`
   is never `===` the `YYYY-MM-DD` text from a form. If a loader passes `join_date` to
   `decideEdit` or `diffFields` as it comes from the database, every edit will look like a
   join-date change. Also, `formatDate(isoDate)` expects text. I suggest the planner tells the
   loaders to select `join_date::text` / `exit_date::text`, or similar, before T022 and T040.
   This is builder question B2-8 seen from the database side.
3. **Builder deviations 1, 3, 4 and 5** are accepted. Each wave used `npx vitest run <file>` plus
   `tsc` because the waves shared one working tree. The extra tests and exported types are all
   about the functions these tasks build.
4. **Builder question B2-9** (`fake-tx` answers helper calls such as `tx(rows, "id")`): this adds
   about 3 lines that nothing uses yet. I don't count it as scope creep. §2's add inserts several
   task rows, which is likely to need it. The planner can decide.
5. The 11 builder questions are routed to the planner (B2), as the brief says. I've judged only
   the diff.
