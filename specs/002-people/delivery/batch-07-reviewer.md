VERDICT: PASS

# Batch 07: reviewer report (002-people)

Scope: B7 catch-up (T051, T053, T054) and T057 to T063. Reviewer: Opus 5.5. I looked only at
uncommitted changes, outside `.delivery/` and `specs/002-people/delivery/` (I read only the builder
report there). I did not open any `.env*.local` file. I changed no code or spec.

There are no blockers and no major findings. There are three minor findings, three items for the
planner or owner, and two notes for before release.

## 1. Checks I ran

| Check | Result |
|---|---|
| `npm test` | pass: `tsc` clean, 27 files, 958 tests |
| `npm run lint` | pass |
| Test-first, B7 (T053/T054) and the T061 `formatDate` fix | I copied the repo to the scratchpad, put back the HEAD versions of `lib/domain/people-decisions.ts` and `components/people/text.ts`, and ran the three test files. 7 tests failed, all for the right reason: the code under test was missing. The 3 `decideOwnContact` Exited cases got `ok: true` or field errors instead of `exited_read_only`. `editOwnContact` with an Exited row under the lock returned `{ ok: true … }`. `formatDate` threw `RangeError: Invalid time value` for `2026-13-01` and `tomorrow`, and gave "2 March 2026" for `2026-02-30`. None failed from a typo, an import or a mock. |
| `[Rule]` work on Opus | The builder report (section 1) says T053/T054, T060, T061 and T062 ran in fresh Opus subagents. It includes the failing output from before the B7 code, which matches what I got. |

## 2. B7 catch-up

- **T053**: the two new tests match the task text. `decideOwnContact` with an Exited `current` returns
  `exited_read_only` with the full name in `names.exited_read_only.first` and no `set`
  (`lib/domain/people-decisions.test.ts:729-747`). It does this for three kinds of `raw`, including
  one that has field errors, so the Exited check really runs first. When the row loaded under the
  lock is Exited, `editOwnContact` returns that refusal, with no update and no log row
  (`lib/data/people-changes.test.ts:1058-1064`).
- **T054**: the Exited check comes first, before `checkContactInput`
  (`lib/domain/people-decisions.ts:406-413`), as `contracts/changes.md` lines 246-247 say.
  `lib/data/people-changes.ts` is unchanged. It already passes the refusal on (`:303-304`). This is OK.
- **T051**: `components/people/exit-confirm.tsx:24-35`. On `exit_has_reports` or `already_exited` it
  shows the message and a back link, with no confirmation text and no button. That meets the B7
  part of `contracts/routes.md` lines 203-205, apart from finding m1.

## 3. T060 to T062 findings: are they true?

I checked these myself:

- **T060**: `getEmployeeFacts` is called only in `lib/auth/guard.ts:69`. No `"use client"` file
  imports `@/lib/data` or `@/lib/auth`. No `sql.unsafe`, `truncate`, `merge into` or `delete from`
  appears in `app/` or `lib/` outside tests. Nothing casts to `Grant` except in
  `lib/auth/guard.test.ts` and `lib/data/write.test.ts`. No `.employeeId` or `.managerId` read is in
  `lib/data/people.ts` or `lib/data/people-changes.ts`. The B7 check holds:
  `decideEdit` (`people-decisions.ts:279`), `decideExit` (through `checkExit`, `:359`) and
  `decideOwnContact` (`:406`) each refuse an Exited row read under the lock. The two private helpers
  the builder named (`loadEmployeeRow` `:78`, `loadPeopleReportingTo` `:106`) are not exported.
  They are called only with the id from `grantedEmployeeId` or from the row that id loaded. The
  finding is true.
- **T061 #1**: true. I reproduced it in the test-first check above (RangeError, and the 2 March
  rollover).
- **T062**: `.begin(` is only in `lib/data/write.ts:55`. `insert into` is only in `write.ts:63` and
  `people-changes.ts:148,184`. `update employees` is only in `people-changes.ts:220,263,314`, on the
  `tx` handle. This is true. I did not re-run the log count against the database (section 6).

## 4. The T059/T061 fixes: any change in behaviour beyond `contracts/routes.md`?

None found.

| Fix | What I checked | Behaviour |
|---|---|---|
| `formatDate` (`components/people/text.ts:23-32`) | Same `Intl` call for any real date. The new early return applies only when the text is not a real `YYYY-MM-DD` date. The profile (`profile.tsx:76,78`) passes only database dates. | The profile is unchanged. The form now shows a crafted bad date as typed, where before it crashed or showed a different date. |
| Join date `format={formatDate}` (`employee-form.tsx:149`) | In Astryx, `DateInput.format` takes a function. The `native` presentation applies it to its overlay text (`NativeDateField.js:261,270`). | A filled date reads "15 January 2024", as T059/B6 asks. The stored value is unchanged. |
| `select()` (`employee-form.tsx:110`) | `{ ...text(field), width: "100%" }` gives the same four props as before plus the width. `onChange: set(field)` is the same function the old wrapper called. | No change. |
| `NO_MANAGER` on the edit page (`edit/page.tsx:88`) | `NO_MANAGER === "none"` (`lib/domain/employee-input.ts:72`). | No change. |
| `checkExit` on the exit page (`exit/page.tsx:48-49`) | Same order (Exited first, then reports). The same two reasons. The same message arguments (`first`: full name, `count`: number of direct reports). | No change. |
| `onChange={setDepartment}` (`directory-filters.tsx:51,62`) | A React state setter ignores any extra arguments. | No change. |

## 5. Findings

**m1, T051, minor.** `components/people/exit-confirm.tsx:30-32`, together with
`app/(app)/people/[id]/exit/page.tsx:53-55`.
- *Problem:* after the action refuses, the page shows "Back to <first name>'s profile" twice: once
  at the top and once from the component.
- *Rule broken:* `contracts/routes.md` lines 203-205 say the refusal screen must be "the same as the
  page shows for those two cases". When the page itself refuses (lines 199-202, `page.tsx:58-59`),
  it shows the message and only the link at the top.
- *Why the task text doesn't settle it:* T051's B7 text ("that message and the link … only") can
  also be read as asking for the extra link.
- *Fix:* the planner rules on builder question 1. If the contract holds, remove the link inside the
  component.
- *Severity:* minor. The link text and target are identical, so this does not break WCAG 2.4.4.

**m2, T059, minor.** `specs/002-people/tasks.md:217`.
- *Problem:* T059 is ticked, but the builder report (section 4) says some checks were not made:
  - the loading and error states at run time
  - the dark theme
  - a real screen reader
  - 200% zoom
  - Lighthouse
- *Rule:* T059 lists the loading, empty, no-results and error states. Constitution VIII says every
  screen must pass a `better-interface` review before its feature merges.
- *Fix:* do one of these:
  - Check the loading and error states (for example, by throttling, or by forcing an error in
    dev), then record the result.
  - Or have the coordinator record the gap for the owner before T064.
- *Note:* the report states the gaps plainly. Nothing was hidden.

**m3, T061 #7, minor and only for the planner.** `components/people/employee-form.tsx:128` still
writes `"none"` by hand in the manager options, while the edit page now uses `NO_MANAGER`. This is
only half done until builder question 3 is answered. No change in behaviour.

## 6. Questions for the planner or owner

1. Builder question 1 (the duplicated back link) is my finding m1.
2. Builder question 2: T060's text, "no function … takes an id from its caller", reads wider than
   the contract's intent (exported data functions, `contracts/changes.md` §5). The private helpers
   are safe (section 3). The planner should confirm the wording, or change it to say "exported
   function".
3. Builder question 3 (may `components/` import a plain value from `lib/domain/`) is linked to m3.

## 7. Before release (not findings against this batch's code)

- **T063 is rightly left unticked.** SC-008 failed on run 4: `/people` 2920 ms, Meera's profile
  4916 ms, own profile 4272 ms. Runs 2 and 3 passed, and pages this batch did not touch also slowed
  down. The builder reads that as the network, not the code. That is likely, but it is not
  proven. A clean run on a good connection is needed before T064. SC-001 (the 10-second search)
  has no valid timing yet.
- **The query left open in `ClientRead`** (builder report, section 6) has been seen twice and its
  cause is not verified. It holds a lock on `employees` and was seen on the shared database the live
  site reads. The builder rightly stopped after two failures (AGENTS.md). This needs a
  planner/owner decision (`lib/data/db.ts`, pooler, `prepare: false`) before T064.
- **The shared database.** T057, T062 and T063 changed the one database the live site reads, as the
  task text tells them to (T057: "the live site shows 500 people in between"; T064). That clashes
  with `_common.md` "Never touch the live database". It is not the builder's fault. The owner
  should know this setup is how the plan works.

## 8. Deviations the builder reported

The builder reported four deviations (section 9 of their report). All four are stated openly:
- the second session for "Exit while signed in" was a script, not a second browser
- SC-001 was not timed
- one extra refusal was tested in T062
- some T059 run-time checks were not made (finding m2)

None of them changes code beyond the tasks.
