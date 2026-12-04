VERDICT: PASS
TEST-FIRST: FAILS FOR THE RIGHT REASON

# Batch 08: reviewer report (T024 [Rule], test-only)

Date: 2026-12-04. Reviewer: Opus. I checked only uncommitted changes: `lib/auth/guard.test.ts`,
`lib/auth/grant.type-test.ts`, and the T024 tick in `tasks.md`. I skipped `.delivery/`,
`specs/001-foundation/delivery/` and `.env*.local`, and did not open them.
- `lib/auth/guard.ts` does not exist. `lib/auth/` holds only `session.ts` (committed) and the two
  new files.
- No tracked file under `lib/` and no existing test file changed.
- The builder's report says an Opus subagent wrote both files, as `[Rule]` requires.

## 1. Test-first gate

**In the repo:**
- `npm test` exits 1 at `tsc`, with exactly three errors:
  - `grant.type-test.ts(5,28)` TS2307: cannot find module `@/lib/auth/guard`.
  - `guard.test.ts(2,69)` TS2307: the same module.
  - `grant.type-test.ts(14,1)` TS2578: unused `@ts-expect-error`. This follows from the missing
    module: `Grant` becomes `any`, so the forged line has no error left to expect.
- `npx vitest run`: `guard.test.ts` fails at its import on line 2 ("Cannot find package
  '@/lib/auth/guard'"). The other 7 files pass: `Tests 97 passed (97)`.
- `npm run build` exits 1 with the same three errors and no others. `npm run lint` exits 0.

**Proof that nothing else is wrong.** I made a scratchpad copy with no `.env` files and wrote a
stand-in `guard.ts`. It follows the signatures the tests use, and every function in it only throws
`Error("REVIEWER STUB")`. I tried three versions:

| Stand-in `guard.ts` | `tsc --noEmit` | Vitest (`lib/auth`) |
|---|---|---|
| A: `Grant` branded with a `unique symbol` field | exit 0 | **16 of 16 fail, every one because of the stub**: 7 × `Error: REVIEWER STUB`, 6 × "promise rejected 'REVIEWER STUB' instead of resolving", 3 × "expected REVIEWER STUB to be an instance of RedirectCalled" |
| B: `Grant` with no brand | exit 2, only `grant.type-test.ts(14,1) TS2578` | – |
| C: `Grant` with an *optional* brand | exit 2, only `grant.type-test.ts(14,1) TS2578` | – |

So with the module in place:
- Neither file has a type error of its own.
- Every test runs and fails only because the guard is missing.
- The type test catches both a missing brand and a weak, optional one.

I deleted the copy afterwards.

## 2. The tests against T024 (tasks.md:88)

| T024 asks for | Where | Verdict |
|---|---|---|
| `vi.mock` for `@/lib/auth/session`, `@/lib/data/employees` and `next/navigation`, with `redirect` throwing a marker error | lines 31-42. `RedirectCalled` carries the address | Yes |
| React's `cache` mocked to return the function unchanged | lines 46-49. The rest of React stays real | Yes |
| `getCurrentUser()` returns `null` with no cookie, with an id that has no employee, and for an Exited employee | lines 112-127 | Yes |
| … and returns the person otherwise | lines 129-136 (Sara, Active; Kabir, Onboarding) | Yes |
| `requireUser()` calls `redirect('/sign-in')` when there is no user | lines 140-144 | Yes |
| `authorize()` returns `ok: false` for Sara and `section.view` of `activity_log` | lines 168-175. It also checks `user` and that there is no grant | Yes |
| `authorize()` returns `ok: true` with a grant for Priya, same section | lines 177-187. It also checks `grant.user` and `grant.action` | Yes |
| `assertGrant()` throws for a grant of another action and passes for the right one | lines 197-215 | Yes |
| `lib/auth/grant.type-test.ts`, checked by `tsc` only: a hand-made `{ user, action: 'section.view' }` assigned to `Grant`, on the line after `// @ts-expect-error A grant can only be made in guard.ts` | lines 14-15, word for word | Yes |

The file `grant.type-test.ts` does not match Vitest's `**/*.test.ts` (it ends in `-test.ts`). So
only `tsc` checks it, as T024 asks. `tsconfig.json` includes it.

**The builder's additions (report section 7).** Each one comes from T025's own text or
research.md section 3, and makes the tests harder to fool:
- An Exited person is sent to `/sign-in` by `requireUser`. T025 says `getCurrentUser` gives `null`
  for them, and `requireUser` redirects on `null`.
- `authorize` redirects a visitor who is not signed in. T025 says `authorize` calls `requireUser()`.
- Kabir (Onboarding) gets their record, and Sara may view `home`. Without these, a guard that
  refused everyone, or decided by the person alone, could pass.
- `assertGrant` is tested with several allowed actions. T025 says `assertGrant(grant,
  ...allowedActions)`.
- The extra `fields` line in the type test makes sure `user` and `action` alone type-check. So the
  `@ts-expect-error` line can only be satisfied by the missing brand. Variant C shows this works.
- The mocks also provide `setSession`, `clearSession` and `listDemoUsers`, so a guard that imports
  them still loads.

None of these adds a requirement beyond T025.

Other details I checked:
- The no-cookie test makes the lookup return Priya (`session(null, priya)`). So a guard that looked
  people up without a cookie would fail.
- `beforeEach` resets every mock and puts back the throwing `redirect`, so no answer carries over
  from one test to the next.

## 3. What the tests fix for T025 (builder report section 5)

These all agree with T025's text and research.md section 3:
- `getCurrentUser`, `requireUser` and `authorize` are async.
- `assertGrant` is synchronous and throws on a wrong action.
- `authorize` returns `{ ok: true, user, grant }` or `{ ok: false, user }`.
- A grant is read as `grant.user` and `grant.action`.
- The brand must be a required field: variant C shows an optional brand fails `tsc`. T025 says
  "a `unique symbol` field", so that matches too.

## 4. Builder question 1: is `cache()` tested?

No test checks that `getCurrentUser` is wrapped in `cache()`, and T024 asks only for `cache` to be
mocked. I suggest checking it by reading the code in the T025 review, not with a new test:
- A test here would only prove that `cache` was called, because the mock hands the function back
  unchanged. Proving that one request reads the cookie and the database only once would need a real
  React request scope.
- Adding a test would mean changing T024's text first.

I will check it in the T025 review.

## 5. Findings

None.
