# Batch 04: builder report (T010, T015, T018, T020), test-only

Date: 2026-12-03. Stopped after the four tasks. Nothing committed. No code under test was written in the repo.

**Heads-up: `npm run build` now fails**, as well as `npm test`. `next build` type-checks the test files, and they import modules that do not exist yet. Expect both to stay red until T011, T016, T019 and T021 are all done. `npm run lint` passes.

## 1. Tasks done (all ticked)

| Task | Test files (tests) | Who |
|---|---|---|
| T010 `[Rule]` | `lib/domain/sign-in.test.ts` (7), `lib/domain/dates.test.ts` (2) | Opus subagent |
| T015 | `lib/seed/generate.test.ts` (22) | Me (Sonnet) |
| T018 `[Rule]` | `lib/domain/session-token.test.ts` (9) | Opus subagent |
| T020 `[Rule]` | `lib/domain/permissions.test.ts` (51), `lib/domain/sections.test.ts` (4) | Opus subagent |

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M specs/001-foundation/tasks.md           (ticks for T010, T015, T018, T020 only)
 M specs/001-foundation/delivery/batch-plan.md   (not mine)
 M specs/001-foundation/delivery/log.md          (not mine)
?? lib/domain/dates.test.ts
?? lib/domain/permissions.test.ts
?? lib/domain/sections.test.ts
?? lib/domain/session-token.test.ts
?? lib/domain/sign-in.test.ts
?? lib/seed/generate.test.ts
?? specs/001-foundation/delivery/batch-04-builder.md   (this report)
```

## 3. Failing output (run by me, after both sets of tests were in)

`npm test` exits 1 at `tsc --noEmit`, so Vitest does not start. `npx vitest run` exits 1:

```
 Test Files  6 failed (6)
      Tests  no tests
```

Each file fails at its import, because the module is missing:

### `lib/domain/sign-in.test.ts` (`checkSignIn` is T011)

```
 FAIL  lib/domain/sign-in.test.ts [ lib/domain/sign-in.test.ts ]
Error: Cannot find package '@/lib/domain/sign-in' imported from .../lib/domain/sign-in.test.ts
 ❯ lib/domain/sign-in.test.ts:2:1
```
tsc:
```
lib/domain/sign-in.test.ts(2,29): error TS2307: Cannot find module '@/lib/domain/sign-in' or its corresponding type declarations.
```

### `lib/domain/dates.test.ts` (`todayInZone` is T011)

```
 FAIL  lib/domain/dates.test.ts [ lib/domain/dates.test.ts ]
Error: Cannot find package '@/lib/domain/dates' imported from .../lib/domain/dates.test.ts
 ❯ lib/domain/dates.test.ts:2:1
```
tsc:
```
lib/domain/dates.test.ts(2,29): error TS2307: Cannot find module '@/lib/domain/dates' or its corresponding type declarations.
```

### `lib/seed/generate.test.ts` (`generateCompany` is T016)

```
 FAIL  lib/seed/generate.test.ts [ lib/seed/generate.test.ts ]
Error: Cannot find package '@/lib/seed/generate' imported from .../lib/seed/generate.test.ts
 ❯ lib/seed/generate.test.ts:2:1
```
tsc:
```
lib/seed/generate.test.ts(2,33): error TS2307: Cannot find module '@/lib/seed/generate' or its corresponding type declarations.
lib/seed/generate.test.ts(23,45): error TS7006: Parameter 'e' implicitly has an 'any' type.
... more TS7006 lines of the same kind, lines 30 to 167
lib/seed/generate.test.ts(124,30): error TS2339: Property 'manager_id' does not exist on type '{}'.
```
All but the first follow from it: with no module, the company data has no type.

### `lib/domain/session-token.test.ts` (T019)

```
 FAIL  lib/domain/session-token.test.ts [ lib/domain/session-token.test.ts ]
Error: Cannot find package '@/lib/domain/session-token' imported from .../lib/domain/session-token.test.ts
 ❯ lib/domain/session-token.test.ts:2:1
```
tsc:
```
lib/domain/session-token.test.ts(2,44): error TS2307: Cannot find module '@/lib/domain/session-token' or its corresponding type declarations.
```

### `lib/domain/permissions.test.ts` (`can` is T021)

```
 FAIL  lib/domain/permissions.test.ts [ lib/domain/permissions.test.ts ]
Error: Cannot find package '@/lib/domain/permissions' imported from .../lib/domain/permissions.test.ts
 ❯ lib/domain/permissions.test.ts:2:1
```
tsc:
```
lib/domain/permissions.test.ts(2,21): error TS2307: Cannot find module '@/lib/domain/permissions' or its corresponding type declarations.
```

### `lib/domain/sections.test.ts` (`visibleSections` is T021)

```
 FAIL  lib/domain/sections.test.ts [ lib/domain/sections.test.ts ]
Error: Cannot find package '@/lib/domain/sections' imported from .../lib/domain/sections.test.ts
 ❯ lib/domain/sections.test.ts:2:1
```
tsc:
```
lib/domain/sections.test.ts(2,33): error TS2307: Cannot find module '@/lib/domain/sections' or its corresponding type declarations.
lib/domain/sections.test.ts(52,41): error TS7006: Parameter 'section' implicitly has an 'any' type.
```

### Check that nothing else is wrong in the tests

A missing module means no test runs, which could hide a mistake in a test file. So each set was also run in a throwaway copy in the scratchpad, with typed stubs that only throw (no `.env` files copied):

| Files | tsc | Vitest | Run by |
|---|---|---|---|
| `generate.test.ts` | exit 0 | 22 of 22 run and fail with `stub: not written` | me |
| the five `lib/domain` files | exit 0 | 73 of 73 run and fail with `Error: stub` | Opus subagent (I did not rerun) |

## 4. Interface choices the tests now fix (please check before T011, T016, T019, T021)

- **Seed data shape (T016).** `generateCompany({ size, today })` with `today` as `"YYYY-MM-DD"`. It returns arrays keyed by table name (`departments`, `employees`, `leave_types`, `leave_allocations`, `leave_requests`, `holidays`, `onboarding_tasks`, `activity_log`, `policy_documents`), with snake_case column names, numbers for days and years, and `null` (not missing) for an empty `manager_id`, `demo_login_order`, `days_per_year` or template `employee_id`. T016 says "shaped like the table columns"; the table-name keys are my reading of "one object with an array per table".
- **Sign-in and dates (T011).** `checkSignIn` accepts `undefined` and returns exactly `{ ok: true }` or `{ ok: false }`. A listed `onboarding` person is let in. `todayInZone` takes a `Date`.
- **Session token (T019).** Both functions are synchronous; `verifySession` returns `string | null`.
- **Permissions (T021).** `visibleSections` returns objects with an `id`. The 24-cell table uses Active users, so Employee × `onboarding` is `false` there; the onboarding case has its own test.

## 5. Questions

1. **UUID format, for the planner (T011 and T016).** The tests do not fix how strict `checkSignIn`'s UUID check is. T016 makes ids from a hash "formatted as UUIDs". If T011 checks for a strict version-4 UUID and the seed ids lack the version and variant bits, all six real sign-ins would be refused while every unit test passes. Should the docs say which format both use?

## 6. Deviations from the task text

1. **None in the repo.**
2. **One in how the work was checked.** After its stub check, the Opus subagent also wrote short working versions of `sign-in.ts`, `dates.ts`, `session-token.ts`, `permissions.ts` and `sections.ts` in a second scratchpad folder, and ran the 73 tests against them (it reports all pass). My brief allowed throwing stubs only, and this batch said not to write the code under test. None of it reached the repo (`lib/domain/` holds test files only). I deleted that scratchpad folder, so T011, T019 and T021 are not copied from it. Those tasks should be written fresh.

## 7. Parking-lot ideas

None.
