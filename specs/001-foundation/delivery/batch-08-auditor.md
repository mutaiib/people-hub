VERDICT: IN SCOPE

# Batch 08 audit: T024 ([Rule], TEST)

Date: 2026-12-04. Uncommitted changes only, against `fc615dc`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `lib/auth/guard.test.ts` | T024 | See below |
| `lib/auth/grant.type-test.ts` | T024 | Imports the `Grant` type; assigns a hand-made `{ user, action: "section.view" }` (line 15) on the line after the exact `@ts-expect-error` comment (line 14) |
| `specs/001-foundation/tasks.md` | – | Tick for T024 only |

T024 item by item: mocks for the session, the employee lookup and `redirect` (throws a marker),
and `cache` returning the function unchanged (lines 9-49). `getCurrentUser`: no cookie, unknown
id, Exited, the person (112-136). `requireUser` redirects with no user (140). `authorize`: Sara
refused and Priya allowed on `activity_log` (168-187). `assertGrant`: wrong action throws, right
one passes (197-210).

## Beyond T024's wording

Counted as in scope: each tests behaviour that T025's text gives the same guard, so none adds
behaviour. The builder listed them all.

| Lines | Extra | Source |
|---|---|---|
| 131 | Kabir (Onboarding) gets their record | T025: only Exited is refused |
| 146-156 | `requireUser`: Exited is redirected; a signed-in user is returned | T025 |
| 160-166 | `authorize` redirects a signed-out visitor | T025: `authorize` calls `requireUser()` |
| 189-193 | Sara may view `home` | T025: `authorize` calls `can()` with the target |
| 202-215 | `assertGrant` with several allowed actions | T025: `...allowedActions` |
| `grant.type-test.ts:12` | Type check of `user` and `action` alone | Supports the T024 forged line |

No new dependency, route, table, screen text or production file. `lib/auth/guard.ts` does not
exist.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass |
| Fails as expected | Run by me: `tsc` gives only the three errors from the missing module; Vitest 1 file fails to load, the other 7 pass (97 tests). Lint is clean |
| Source files, spec, plan, research, contracts unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `fc615dc` |
| No `NEXT_PUBLIC_*` | Pass |
| Nothing from a later task | Pass |
| `[Rule]` on Opus | Reported by the builder. I cannot check the model |

For the coordinator: commit these tests before T025 writes the guard, as with batch 04.

## Note on builder question 1

No test covers wrapping `getCurrentUser` in React `cache()`. T024 asks only to mock it, and T025
asks for the wrap. Checking it in the T025 review needs no change; a new test would need a task
change first.

## Not checked

The builder's stand-in guard runs, and `npm run build`.
