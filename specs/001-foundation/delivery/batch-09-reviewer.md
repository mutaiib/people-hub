VERDICT: PASS

# Batch 09: reviewer report (T025 [Rule], the guard)

Date: 2026-12-04. Reviewer: Opus. I checked only uncommitted changes: `lib/auth/guard.ts` (new)
and the T025 tick in `tasks.md`. I skipped `.delivery/` and `specs/001-foundation/delivery/` (I
read only the last lines of `log.md`, for how the questions were routed), and did not open
`.env*.local`. I did not touch the database. The builder's report says a new Opus subagent wrote
the file.

## 1. What I ran myself

| Check | Result |
|---|---|
| `guard.test.ts` and `grant.type-test.ts` compared with HEAD | No change |
| `npm test` | Exit 0. `tsc --noEmit` is clean, so the forged grant in `grant.type-test.ts` is refused. `Test Files 8 passed (8)`, `Tests 113 passed (113)`. The guard's own 16 tests pass |
| `npm run lint` | Exit 0 |
| `npm run build` | Exit 0. Routes `/` and `/_not-found` |
| The guard inside Next: a scratchpad copy with one page that calls `authorize("section.view", home)`, built with no settings, then run with fake settings (the database on a closed local port) | Section 3 |

## 2. `guard.ts` against T025 (tasks.md:89) and research.md section 3

| T025 asks for | Code | Verdict |
|---|---|---|
| Imports `server-only` | line 1 | Yes |
| `getCurrentUser()` wrapped in React `cache()` | line 29: `export const getCurrentUser = cache(async () => …)` | Yes. This answers my batch 08 note: I checked it by reading the code, as I said I would |
| … reads the session id, loads the person with `getSessionUser`, and returns `null` with no cookie, no such person, or an Exited person | lines 30-34. The lookup runs only when there is an id | Yes |
| `requireUser()` returns the user or calls `redirect('/sign-in')` | lines 38-42 | Yes |
| `authorize(action, target)` calls `requireUser()`, then `can()`, and returns `{ ok: true, user, grant }` or `{ ok: false, user }` | lines 45-49 | Yes |
| `Grant` is a branded type with a `unique symbol` field, carries `user` and `action`, and only this file can make one | lines 14-21. `GRANT_BRAND` is a module-level `const` that is not exported | Yes |
| `assertGrant(grant, ...allowedActions)` throws when the grant's action is not in the list | lines 52-57. With no actions listed, it always throws, which is the safe default | Yes |
| The only file that calls `can()` to decide access | Searched `app/`, `components/`, `lib/` and `scripts/`, tests left out. `can()` is called only here and in `lib/domain/sections.ts:70`, the menu rule that research.md:96-99 asks for. `sections.ts` makes no grant | Yes |
| Do not export the brand symbol | It is not exported. With no way to name its type, no other file can write a `Grant` literal. Batch 08's variants B and C show the type test catches a missing or optional brand | Yes |
| Done when `npm test` passes, including `tsc` over `grant.type-test.ts` | Exit 0 | Yes |

Also checked:
- Exited people are refused on every request, because `getCurrentUser` reads the person again on
  each request (research.md:41-43, FR-012).
- The error text in `assertGrant` is a server error, never shown on screen. So it does not have to
  come from routes.md.

## 3. The guard inside Next.js (my scratchpad check)

No page imports the guard yet (T029 and T030 will), so I checked it in a copy:
- **Build with `DATABASE_URL` and `SESSION_SECRET` unset:** exit 0. The page is dynamic
  (`ƒ /probe`). So `server-only`, React `cache()` and `next/headers` all build as a server
  component, and no settings are needed. Batch 06 F1 stays fixed.
- **Running it, with no cookie:** `307` to `/sign-in`.
- **With a forged cookie** (a real-looking id, a signature of all `A`s): `307` to `/sign-in`. The
  database on the closed port was never reached, and the server log has no connection error, so
  the signature check refused it before any lookup.
- **The redirect is sent with** `Cache-Control: private, no-cache, no-store, max-age=0,
  must-revalidate`.

I stopped the server and deleted the copy.

## 4. The builder's grant questions: are any blockers for phase 1?

**None is a blocker for phase 1.** In phase 1, no function asks for a grant:
- The only data functions are the three grant-free ones: `listDemoUsers`, `getSessionUser`, and
  `pingDatabase` (T044, which "takes no grant").
- `section.view` decides only which page to show.

So no grant reaches data yet. My view on each:

| Question | Phase 1 blocker? | View |
|---|---|---|
| Q1: a grant names the action, not the target | No | This is the real one. Once a function like "get the leave history for employee X" takes a `leave.view` grant, a grant Sara got for herself must not work for anyone else. I agree with the coordinator's routing: the 002 contracts must bind the grant to its target (or let data functions take ids only from the grant) before the first per-person read ships |
| Q2: a grant can be changed after it is made | No | Only our own server code holds a grant, and no user input reaches its fields. A cheap fix at T050: `Object.freeze` the grant (and a copy of `user`). Note that `user` is the object `cache()` shares for the whole request |
| Q3: a cast (`as unknown as Grant`) can forge a grant | No | The brand stops accidents, not deliberate casts. At T050, `assertGrant` could check at runtime that this file issued the grant (see the next row) |
| Q4: a kept grant never expires | No | **Not routed in log.md:** the 00:32 decision covers Q1 to Q3 only. I suggest sending it to T050 with Q3. One change covers both: keep the issued grants in a `cache()`-scoped `WeakSet` (one per request), and make `assertGrant` check that the grant is in it. A cast object fails, and so does a grant from another request |

## 5. Findings

None.

## 6. Note for T029 and later (no action now)

`requireUser()` and `authorize()` throw Next's redirect signal when nobody is signed in. A page or
server action that wraps them in `try`/`catch` must re-throw it (or call `unstable_rethrow`).
Otherwise a visitor who is not signed in would get a "no access" screen or an error instead of
being sent to `/sign-in`.
