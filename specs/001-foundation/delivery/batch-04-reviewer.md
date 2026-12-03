VERDICT: PASS
TEST-FIRST: FAILS FOR THE RIGHT REASON

# Batch 04: reviewer report (T010, T015, T018, T020), test-only

Date: 2026-12-03. Reviewer: Opus. I checked only uncommitted changes: six new test files and four
ticks in `tasks.md`. I skipped `.delivery/`, `specs/001-foundation/delivery/` and `.env*.local`,
and did not open them. No code under test is in the repo: `lib/domain/` and `lib/seed/` hold test
files only.

## 1. Test-first gate

**In the repo:**
- `npm test` exits 1 at `tsc`, with 33 errors:
  - 6 × TS2307 "Cannot find module", one for each module these tests need: `@/lib/domain/sign-in`,
    `dates`, `session-token`, `permissions`, `sections`, and `@/lib/seed/generate`.
  - 26 × TS7006 (implicit `any`) and 1 × TS2339. All of these follow from the missing modules:
    with nothing to import, the values have no type. 25 of the TS7006 errors and the TS2339 are in
    `generate.test.ts`, and the last TS7006 is in `sections.test.ts`.
- `npx vitest run`: 6 of 6 files fail at line 2 (the import), and no test runs. Vitest's message
  says "Cannot find package '@/lib/…'". That is how it reports an aliased path whose file does not
  exist. The stub run below shows the `@/` alias itself works.
- `npm run build` exits 1 on the same TS2307 errors, as the coordinator expected.
- `npm run lint` exits 0.

**Proof that nothing else is wrong.** I made a copy in my scratchpad (no `.env` files, no `.git`)
and added six typed stubs whose only job is to throw `Error("REVIEWER STUB")`. They follow the
signatures the tests use, with no logic. Results:
- `tsc --noEmit` exits 0. So no test file has a type error, a bad import path or a broken helper
  of its own.
- Vitest's JSON reporter shows **95 of 95 tests failed, every one with `Error: REVIEWER STUB`.**
  Per file: sign-in 7, dates 2, session-token 9, permissions 51, sections 4, generate 22. That
  matches the builder's counts.
- I deleted the copy afterwards.

So every test fails because the code under test is missing, and for no other reason.

**[Rule] handling:** the builder's report says T010, T018 and T020 were written by an Opus
subagent, and T015 (not `[Rule]`) by the builder. That is what AGENTS.md requires.

## 2. Each test file against its task text

**T010** (tasks.md:63):
- `sign-in.test.ts` covers each case the task lists:
  - Listed and not Exited → ok. It tests both an `active` and an `onboarding` person.
  - A valid UUID that is not listed → refused.
  - A non-UUID string, `""` and `undefined` → refused.
  - A listed person who is `exited` → refused.

  A good touch: the non-UUID string (`"priya-nair"`) is put *on* the list. So only a UUID check can
  refuse it, not the "not listed" check.
- `dates.test.ts` uses exactly the two times the task gives: 18:00Z → `2026-12-03` and 19:00Z →
  `2026-12-04` in `Asia/Kolkata`.

**T015** (tasks.md:73): every count and property the task lists has its own test:
- 6 departments; 150 employees; 2 HR admins; 142, 5 and 3 people by status.
- The six sign-in users with their order and labels, word for word from the data-model.md table.
- Vikram has no manager. Meera has 12 reports. Arjun has 8, including Sara and Kabir. Kabir is
  onboarding.
- Exited people have no reports and no `demo_login_order`.
- Emails are unique, ignoring case (ER-1), and end in `@peoplehub.example`.
- No one is their own manager, and the reporting tree has no loops.
- 4 leave types with their allowances. 891 allocations, checked key by key, not only by count.
- 20 requests, 8 template tasks, 8 checklist tasks per onboarding person (40 in all), 1 policy
  document, an empty activity log.
- The same inputs give deeply equal data (`toStrictEqual`).
- At size 500: 500, 492, 5 and 3 people by status, and the same sign-in users.

The numbers agree with each other: 142 + 5 + 3 = 150, 450 + 441 = 891, and 492 + 5 + 3 = 500.

**T018** (tasks.md:79): `session-token.test.ts` covers a valid round trip, a changed id, a changed
signature, a wrong secret, an empty string, a missing part (each of the three parts, in turn), and
a `v2` prefix.
- The changed-signature case changes the *first* character. Its comment explains why: in
  base64url, the last character can carry unused bits, so changing it might not change the bytes.
- The missing-signature case makes the signatures different lengths. Node's `timingSafeEqual`
  throws on that, but this test expects `null`. So T019 must check the lengths first. That is
  correct.

**T020** (tasks.md:81):
- `permissions.test.ts` has the 24-cell `section.view` table as one `it.each` data table. Each
  cell matches contracts/permissions.md:58-67.
- It also covers: an onboarding Employee may see `onboarding` and an active one may not; an Exited
  user of each role is refused all 8 sections (24 cases); an unknown action is refused.
  - The unknown-action case uses a target that `section.view` would allow (HR Admin, `home`). So a
    `can()` that ignored the action name would fail it.
- `sections.test.ts` gives Priya 8, Arjun 6, Sara 4 and Kabir 5 sections, in the order of
  contracts/routes.md:11-18. Each list matches the contract's table.
- The completeness test from research.md:151 and permissions.md:95 is not here. That is correct:
  T032 owns it, after the other 11 actions arrive (tasks.md:116-118).

## 3. Interface choices (builder report section 4), against the contracts and data-model

| Choice | Verdict | Grounds |
|---|---|---|
| `generateCompany({ size, today })`, with `today` as `"YYYY-MM-DD"` | Agree | Matches `--today <YYYY-MM-DD>` (contracts/seed.md:20) and the string `todayInZone` returns |
| One array per table, keyed by the table's name, with snake_case columns | Agree | T016 says "one object with an array per table, shaped like the table columns" (tasks.md:74). The 9 keys are the 9 table names in data-model.md §1-9, and the column names match data-model.md exactly. This also lets T041 insert the rows with no renaming |
| `null`, not missing, for empty `manager_id`, `demo_login_order`, `days_per_year` and template `employee_id` | Agree | data-model.md marks these columns "optional". `null` maps straight to SQL NULL. A missing key would be a problem in a multi-row insert, where every row must have the same columns |
| Numbers for days and years | Agree | `days_per_year` and `days` are `numeric(4,1)`, and `year` is `smallint` (data-model.md §3-4) |
| `checkSignIn` accepts `undefined` and returns exactly `{ ok: true }` or `{ ok: false }` | Agree | tasks.md:63 names `undefined` and these two results. `toEqual` would fail an extra field, such as a reason, which keeps the result as the contract gives it |
| A listed `onboarding` person is let in | Agree | contracts/routes.md:58 refuses only "an id that is not one of the six, or an Exited person". Kabir (onboarding) is one of the six (data-model.md, sign-in table) |
| `todayInZone(zone, now: Date)` | Agree | research.md:203 and tasks.md:64 ("no reading the clock inside", so `now` is passed in) |
| `signSession` and `verifySession` are synchronous; `verifySession` returns `string \| null` | Agree | `node:crypto` HMAC and `timingSafeEqual` are synchronous (research.md:35-36). `null` is what T018 asks for |
| `visibleSections` returns objects with an `id` | Agree | T021 says `SECTIONS` holds id, label, href and phase text (tasks.md:82). `visibleSections` filters that list, so it returns those objects |
| The 24-cell table uses Active users. Employee × `onboarding` is `false` there, with its own test for the onboarding case | Agree | The contract's cell is "Only while their status is `onboarding`" (permissions.md:65). For an Active user that is "no" |

**One choice the report does not list.** At size 500, `generate.test.ts:192-196` requires the six
sign-in users to have the **same ids** as at size 150. T015's text says only "the same six sign-in
users". The test is stricter, but it agrees with research.md:205 ("ids are derived from fixed
names"), so I accept it. **T016 must know about it:** each id must come from a stable key such as
the person's name, never from their position in a list that changes with `--size`.

## 4. The builder's UUID question: I agree it is a real risk (for the planner)

- contracts/routes.md:64 says `checkSignIn` "refuses a value that is not a UUID". It does not say
  which UUIDs count.
- T016 makes ids "from a hash … formatted as UUIDs" (tasks.md:74). Nothing says whether the version
  and variant digits are set.
- Every UUID in `sign-in.test.ts` happens to be a valid version 4 (third group starts with `4`,
  fourth with `8`, `9` or `a`). So a strict version-4 check in T011 would pass every unit test.
  Then it would refuse all six real sign-ins if T016's hashed ids do not carry those digits.
  Nothing would catch this until a person tries to sign in.
- Postgres's `uuid` type accepts any 32 hex digits in the 8-4-4-4-12 form. The UUID check exists so
  that a junk value never reaches the `uuid` lookup. So the general form is the one that matters.

My suggestion, for the planner to rule on:
1. Write in T011 that `checkSignIn` accepts any 8-4-4-4-12 hex UUID, in any letter case, with no
   version or variant check.
2. Optionally, add a line to T016 to set the version and variant digits anyway, so the ids are
   valid under either reading.
3. Optionally, add a test to T015 that every generated id matches the pattern T011 uses. Ideally
   both would share one exported helper, so the two cannot drift apart.

## 5. Findings

None against this batch.

## 6. Notes, no action needed

- **Builder deviation 2.** The Opus subagent wrote working versions of the five domain modules in
  its own scratchpad, and ran the tests against them. The batch brief allowed only throwing stubs.
  Nothing reached the repo, and the builder deleted the folder. One upside: it shows the tests can
  pass, so none of them contradicts another. My stub check shows the rest. For T011, T019 and T021,
  the coordinator should make sure each new subagent starts fresh and writes the code from the
  task text.
- `npm run build` stays red until T011, T016, T019 and T021 are all done, because `next build`
  type-checks the test files too. Any batch before then that needs a green build (for example a
  browser check) will have to wait or use a copy.
- Things T015 cannot check, so T016 and T041 must cover them: the columns that must be filled in
  (`job_title`, `department_id`, `join_date`, `exit_date` for Exited people, and the rest), and the
  "no rule broken" property of the 20 leave requests. contracts/seed.md:34-35 makes the seed check
  these itself, and the database constraints catch the rest.
