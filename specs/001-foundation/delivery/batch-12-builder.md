# Batch 12: builder report (T033, T034, T035, T036)

Date: 2026-12-04. Stopped after T036. Nothing committed. T039 was not written.

**`npm test` and `npm run build` are NOT green.** Lint is green. The only error is
`lib/seed/validate.test.ts` (T038, committed in 69880ee) importing `lib/seed/validate.ts`, which
T039 creates. T039 is outside this batch, so I did not write it.

## 1. Tasks

| Task | Who | State |
|---|---|---|
| T033 `[Rule]` | Opus subagent | Code written. **Not ticked**: "Done when `npm test` is green" is not met |
| T034 `[Rule]` | Opus subagent | Done, ticked |
| T035 `[Rule]` | Opus subagent | Test written and passing. **Not ticked**: same "Done when" |
| T036 | builder | Done, ticked |
| T031 | builder (browser check) | Carried line passed, ticked |

## 2. Files changed (`git status --short -uall`)

```
 M lib/domain/permissions.ts                    T033
 M specs/001-foundation/delivery/parking-lot.md one line added
 M specs/001-foundation/tasks.md                ticks: T031, T034, T036
?? app/(app)/[...rest]/page.tsx                 T034
?? tests/guard-coverage.test.ts                 T035
?? tests/no-public-env.test.ts                  T036
?? specs/001-foundation/delivery/batch-12-builder.md   (this report)
```

Also modified, not mine: `specs/001-foundation/delivery/log.md`.
`lib/domain/permissions.test.ts` is unchanged.

## 3. Test output

### Before T033 (Opus subagent, `npx vitest run`)
2 files failed; 58 tests failed, 336 passed. All 58 failures were "yes" cases in
`permissions.test.ts` for the 11 actions that still returned `false`. The other failed file was
`validate.test.ts` (cannot load). It found no test row that contradicts contracts/permissions.md.

### Final, run by me

`npm test` (exit not zero):
```
> tsc --noEmit && vitest run
lib/seed/validate.test.ts(3,33): error TS2307: Cannot find module '@/lib/seed/validate' or its corresponding type declarations.
```

`npx vitest run`:
```
 FAIL  lib/seed/validate.test.ts
Error: Cannot find package '@/lib/seed/validate' ...
 Test Files  1 failed | 12 passed (13)
      Tests  404 passed (404)
```

`npm run lint`: clean.

`npm run build`:
```
✓ Compiled successfully
  Running TypeScript ...
lib/seed/validate.test.ts(3,33): error TS2307: Cannot find module '@/lib/seed/validate' ...
Failed to type check.
```
`tsc` reports no other error. The build steps after the type check did not run, so they are
**not verified**.

### Proof that the new tests can fail
- T035 (subagent): a throwaway unguarded page and actions file were named in the failure. In a
  scratch copy, a wrong section id and a missing Approvals page each failed. Temporary files removed.
- T036 (me): planted `components/zz-probe.tsx` and `lib/zz-probe-client.ts`. Both tests failed:
  the public-prefix test named `lib/zz-probe-client.ts`; the import test reported
  `components/zz-probe.tsx imports @/lib/data/employees` and
  `lib/zz-probe-client.ts imports @/lib/auth/guard`. Both files removed.

### T031 carried line (browser, `CHROME_DEVTOOLS_AXI_SESSION=builder`, auto-connect unset, `next dev`)
- Signed out, open `/nothing-here` → the "Sign in to PeopleHub" list, path `/sign-in`: **pass**.
- `curl` with no cookie: `307 -> /sign-in`.
- Dev server and browser session stopped afterwards.

### T034 signed in (Opus subagent, `next dev`, not rechecked by me)
An unknown address shows "Page not found" and "Go to Home" inside the menu.

## 4. Questions
1. `npm test`, lint and build had to be green, but build and `npm test` cannot be until T039 exists.
   Run T039 next, then tick T033 and T035 after a green `npm test`? (Recommended.)
2. A signed-in visitor to an unknown address gets "Page not found" with HTTP 200, not 404. The
   subagent thinks `app/(app)/loading.tsx` causes this (not verified). routes.md names no status.
   Is 200 acceptable?

## 5. Deviations from the task text
- T033, T035: "Done when `npm test` is green" is not met (reason above).
- T035: the pages write `authorize("section.view"` with double quotes; the test accepts either quote.
- T036: "source files" is read as code and settings files plus `.env.example`. Documents are not
  scanned (`.delivery/roles/auditor.md` mentions the public prefix and would fail the test). Local
  `.env*` files are not read. `.git` is skipped too.

## 6. Parking-lot ideas added
- T036's import check could also catch relative paths into `lib/data` and `lib/auth`.

## 8. T039 and final state

This section replaces the "not green" state in the sections above, and answers question 1.

### T039 (builder, not `[Rule]`, as the coordinator decided)
- Added the size test to `lib/seed/generate.test.ts`: `generateCompany` at 150 and 500 has no
  problems.
- Failed first (`npx vitest run lib/seed`): both `generate.test.ts` and `validate.test.ts` failed
  with `Cannot find package '@/lib/seed/validate'`.
- Wrote `lib/seed/validate.ts` (pure; imports types only).
- `lib/seed/validate.test.ts` and `lib/domain/permissions.test.ts` are unchanged.

It checks: row counts (data-model.md), unique emails ignoring case, reporting loops, the six
sign-in users, no Exited person on the sign-in list, the four edge cases, no request decided by the
person who asked, no overlapping leave, allowances, and banned field names.

### Final results

`npm test`:
```
 Test Files  13 passed (13)
      Tests  418 passed (418)
```
`npm run lint`: clean.
`npm run build`: compiled, type check passed, 12/12 static pages, `/[...rest]` listed. One
warning: Next.js ignored a `pnpm-lock.yaml` in the home folder, outside the repo.

### T031
**Yes, the carried line passed after T034** (section 3): signed out, `/nothing-here` goes to the
sign-in list. T031 is ticked.

### Ticks
T031, T033, T034, T035, T036, T039. T037 is not done (not in this batch).

### Files changed, final (`git status --short -uall`)
```
 M lib/domain/permissions.ts                    T033
 M lib/seed/generate.test.ts                    T039
 M specs/001-foundation/delivery/parking-lot.md
 M specs/001-foundation/tasks.md
?? app/(app)/[...rest]/page.tsx                 T034
?? lib/seed/validate.ts                         T039
?? tests/guard-coverage.test.ts                 T035
?? tests/no-public-env.test.ts                  T036
?? specs/001-foundation/delivery/batch-12-builder.md
```
Also modified, not mine: `specs/001-foundation/delivery/log.md`. Nothing committed.

### Choices the reviewer should check
- Overlap and allowance count only pending and approved requests (LV-1, LV-4). Rejected and
  cancelled requests take no days.
- The validator has its own small day count (weekends and the company's holidays are free, half
  day is 0.5, LV-3). The domain working-days rule is phase 3.
- The total number of employees is not checked, because `--size` can be any number.
- The size test went into `generate.test.ts`, so `validate.test.ts` stays unchanged.

### Deviations
- T039: none. The "Done when" deviations for T033 and T035 in section 5 no longer apply. The other
  notes in section 5 and question 2 (HTTP 200 for "Page not found") still stand.
