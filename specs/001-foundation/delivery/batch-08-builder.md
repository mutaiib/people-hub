# Batch 08: builder report (T024), test-only

Date: 2026-12-04. Stopped after T024. Nothing committed. `lib/auth/guard.ts` was not written.

**`npm test` and `npm run build` are red until T025**, because the new files import a module that does not exist yet. `npm run lint` passes. No push to `main` should happen in this state.

## 1. Tasks done

| Task | Files | Who |
|---|---|---|
| T024 `[Rule]` (ticked) | `lib/auth/guard.test.ts` (16 tests), `lib/auth/grant.type-test.ts` | Opus subagent |

I wrote no test or `[Rule]` code. I read both files and reran the commands in section 3.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M specs/001-foundation/tasks.md          (tick for T024 only)
?? lib/auth/grant.type-test.ts
?? lib/auth/guard.test.ts
?? specs/001-foundation/delivery/batch-08-builder.md   (this report)
```

## 3. Failing output (run by me)

`npm test`: exit 1. It stops at `tsc --noEmit`, so Vitest does not start.

```
lib/auth/grant.type-test.ts(5,28): error TS2307: Cannot find module '@/lib/auth/guard' or its corresponding type declarations.
lib/auth/grant.type-test.ts(14,1): error TS2578: Unused '@ts-expect-error' directive.
lib/auth/guard.test.ts(2,69): error TS2307: Cannot find module '@/lib/auth/guard' or its corresponding type declarations.
```

The second line follows from the first: with no module, `Grant` becomes `any`, so the forged line has no error.

`npx vitest run lib/auth`: the file fails to load at its import of `@/lib/auth/guard` (line 2). The subagent saw the message `Cannot find package '@/lib/auth/guard' imported from .../lib/auth/guard.test.ts`.

```
 Test Files  1 failed (1)
      Tests  no tests
```

`npx vitest run` (all): `Test Files 1 failed | 7 passed (8)`, `Tests 97 passed (97)`.

`npm run lint`: exit 0. `npm run build`: exit 1, "Compiled successfully", then "Failed to type check" with the same three errors and no others.

## 4. Check that nothing else is wrong in the tests

No test body can run without the module, so the subagent also checked them in a throwaway copy (no `.env` values, copy deleted). I did not rerun these.

| Stand-in `guard.ts` in the copy | Result |
|---|---|
| Branded `Grant`, every function only throws `stub` | `tsc` exit 0; all 16 tests run and fail because of the stub |
| `Grant` without the brand | `tsc` fails: `grant.type-test.ts(14,1): Unused '@ts-expect-error' directive`, so the type test catches a missing brand |

Five temporary tests in the copy also showed the mocks work: `redirect` throws the marker, `cache` returns the function unchanged, mocks are reset between tests, and the real `can()` answers as the tests expect. No working guard was written; I found no `guard.ts` left in the repo or the scratchpad.

## 5. What the tests fix for T025

- `getCurrentUser`, `requireUser` and `authorize` are async. `assertGrant` is synchronous and throws on a wrong action (any error message).
- `authorize` returns `{ ok, user, grant }`; on a refusal `grant` is absent or undefined.
- A grant is read as `grant.user` and `grant.action`.

## 6. Questions

1. **For the planner or reviewer:** nothing tests that `getCurrentUser` is wrapped in React `cache()`; T024 only asks for `cache` to be mocked. Check it in the T025 review, or add a test?

## 7. Deviations from the task text

Additions only, nothing left out:

- Extra tests so that a guard which always refuses cannot pass: Kabir (Onboarding) gets their record, `requireUser` returns a signed-in user, Sara may view `home`.
- Extra tests from T025's wording: an Exited person is sent to `/sign-in` by `requireUser`; `authorize` sends a signed-out visitor to `/sign-in`; `assertGrant` with several allowed actions.
- One extra line in `grant.type-test.ts` that type-checks `user` and `action` alone, so the `@ts-expect-error` line can only be satisfied by the missing brand.
- The mocks also provide `setSession`, `clearSession` and `listDemoUsers`, so a guard that imports them still loads.

## 8. Parking-lot ideas

None.
