# Batch 16: builder report (T049a, T050, T051)

Date: 2026-12-04. **Stopped inside T049a. T050 and T051 are not started. Nothing is ticked.**
Nothing committed. The server and browser are stopped. No database write in this batch.

**Why I stopped:** T049a says: "If the unknown address does not get its title from
`app/not-found.tsx`, stop and report; do not edit `app/(app)/[...rest]/page.tsx`." It does not.
As Priya, `/nothing-here` has the tab title "PeopleHub", not "Page not found · PeopleHub".

## 1. Tasks

| Task | State | Opus subagent |
|---|---|---|
| T049a | Changes made. One done-check fails. **Not ticked** | none (not `[Rule]`) |
| T050 `[Rule]` | Not started | none yet |
| T051 `[Rule]` | Not started | none yet |

## 2. The failing check

| Where | Seen |
|---|---|
| `document.title` on `/nothing-here`, 5 seconds after load | "PeopleHub" |
| `<title>` tags in the page | one: "PeopleHub" |
| Server HTML for `/nothing-here` | status 200, `<title>PeopleHub</title>`; "Page not found · PeopleHub" appears nowhere |
| The page itself | heading "Page not found", inside the shell |

`app/not-found.tsx` does export `metadata` with `title: "Page not found"`, and the build accepts
it. Next 16.5 does not use it when `[...rest]/page.tsx` calls `notFound()`.

## 3. T049a: the other checks

| Check | Result |
|---|---|
| `npm test` | 14 files, 422 tests passed |
| `npm run lint` | clean |
| `npm run build` | compiled |
| `grep -rn "can't sign in" app components` | one line, `app/sign-in/page.tsx:24`, ends "Choose someone else." |
| Refusal on screen (`/sign-in?error=cant_sign_in`) | "That person can't sign in. Choose someone else." |
| `/sign-in` tab | "Sign in · PeopleHub": pass |
| Eight section addresses as Priya | "Home", "People", "My leave", "Approvals", "Leave settings", "Onboarding", "Activity log", "HR assistant", each " · PeopleHub": pass |
| Menu click (no full page load) to People | "People · PeopleHub": pass |
| `/approvals` as Sara (refused) | "Approvals · PeopleHub", as the contract says |
| `/nothing-here` as Priya | **fail** (section 2) |
| Sign-in loading screen | "Loading" in the accessibility tree, as a status (streamed page with scripts removed) |
| Signed-in loading screen | not caught in a browser; checked in code (`app/(app)/loading.tsx`) |
| Crash screen title | `app/global-error.tsx` not changed; not re-run |

## 4. Files changed

```
 M app/(app)/page.tsx and the seven section pages   metadata export only
 M app/(app)/loading.tsx                            "Loading"
 M app/layout.tsx                                   title template
 M app/not-found.tsx                                metadata export (has no effect today)
 M app/sign-in/loading.tsx                          "Loading"
 M app/sign-in/page.tsx                             new refusal text, metadata export
?? specs/001-foundation/delivery/batch-16-builder.md
```
`specs/001-foundation/delivery/log.md` is also modified, not by me. `tasks.md` is unchanged.

## 5. T050 and T051 findings

None: not started. The items routed to T050 are all still open: grant mutable, grant forged by a
cast, non-UUID id in a signed cookie, lint boundary gaps, no test for the sign-in actions, CA not
pinned in the connection-security test.

## 6. Questions
1. How should the unknown address get its title? The obvious option, which I have **not** tried:
   export `metadata` with `title: "Page not found"` from `app/(app)/[...rest]/page.tsx`. T049a
   forbids that edit, so the planner must change the task first.
2. Should T050 and T051 run now, before question 1 is settled? They do not depend on it. Say so
   and I will start them.

## 7. Deviations from the task text
None. I stopped where T049a says to stop.

## 8. Parking-lot ideas added
None.

## 9. Round 2: summary (replaces the "stopped" state in sections 1, 5 and 6)

Date: 2026-12-04. **T049a, T050 and T051 are done and ticked.** Nothing committed. The server is
stopped, port 3000 is free, and nothing was written to the database in this batch.

| Task | State | Who |
|---|---|---|
| T049a | Done | builder |
| T050 `[Rule]` | Done. One part of one check is **not verified** (section 12) | Opus subagent |
| T051 `[Rule]` | Done | Opus subagent (its four simplify reviewers also on Opus) |

Final run, repeated by me after T051:

| Command | Result |
|---|---|
| `npm test` | 16 files, **480 passed** (422 before this batch) |
| `npm run lint` | exit 0 |
| `npm run build` | compiled |
| `npm run db:check` | 14 PASS, 0 FAIL |
| `npm run db:seed -- --dry-run --today 2026-12-04` | 150 employees, checksum `d3f20e36…f029`, unchanged |
| Search of `.next/static` for `DATABASE_URL`, `SESSION_SECRET`, `postgres` | 0 files |

## 10. T049a finished

Added the one line `export const metadata = { title: "Page not found" };` to
`app/(app)/[...rest]/page.tsx`; `requireUser()` and `notFound()` are unchanged. Production build,
browser session `builder`: `/nothing-here` as Priya is "Page not found · PeopleHub"; the eight
section addresses and `/sign-in` keep their titles; signed out, `/nothing-here` lands on
"Sign in · PeopleHub". No console errors. The other checks are in section 3.
The new line sits between the file's comment and the function the comment describes.

## 11. T050 findings (one line each)

The `security-review` skill could not start (the repo has no `origin/HEAD`), so its method was
applied by hand to all feature code. Every fix was test-first.

| # | Finding | What changed |
|---|---|---|
| 1 | Routed: a grant could be changed after it was made | `lib/auth/guard.ts` freezes the grant and its user; 3 tests |
| 2 | Routed: a grant could be forged by a cast or a copy | `assertGrant` accepts only grants `authorize()` made (private `WeakSet`); 3 tests |
| 3 | Routed: a non-UUID id in a signed cookie raised a database error | `verifySession` returns null; `UUID_PATTERN` exported from `sign-in.ts`; 6 tests |
| 4 | Routed: the lint boundary missed odd paths, `import()`, `require()` | New rule `peoplehub/database-boundary` in `eslint.config.mjs`; new `eslint.config.test.ts` (30 cases) |
| 5 | Routed (R1): sign-in actions had no test | New `app/sign-in/actions.test.ts` (8 tests), shown failing on a broken copy; code unchanged |
| 6 | Routed (R2): the CA was not pinned | Fingerprint and subject test, shown failing on a fake certificate; code unchanged |
| 7 | New: the guard-coverage test missed `.js`/`.jsx` routes and inline `"use server"` | `tests/guard-coverage.test.ts` hardened, shown failing with two temporary probe files (removed) |
| – | Grant not tied to its target | Not changed: routed to the 002 contracts (log.md, 00:32) |
| – | Cookie never expires and cannot be revoked | Not changed: accepted in research.md section 1 |

Red excerpts: 5 of 22 guard tests failed before fixes 1 and 2; 5 token cases before fix 3; 17
lint cases before fix 4; 4 of 8 and 1 of 4 against the broken copies for 5 and 6; 2 of 11 for 7.
All green after.

## 12. T050: the four checks

| Check | Result |
|---|---|
| Every page, action and route passes the guard | Pass: read by hand, coverage test, live requests; a cross-site action post is refused |
| The cookie cannot be forged or reused for another person | Pass: unit tests and live requests with tampered cookies, all sent to `/sign-in` |
| No secret or server-only module in the browser bundle | Pass: names, server markers and the secret values (compared without printing) absent from `.next/static` |
| The Supabase Data API can read none of the 9 tables | **Pass on the database side** (`db:check`, read-only catalog queries). **HTTP not verified:** the repo holds no anon or publishable key |

## 13. T051 findings (one line each)

`code-review` ran twice (working tree, then the whole feature), then `simplify`. `[Rule]` changes
were test-first.

| # | Finding | What changed |
|---|---|---|
| CR1 | A copied cookie works until the secret changes | Not changed: research.md section 1 (planner item) |
| CR2 | The guard check is per file, not per action | Not changed: T035 sets it (planner item) |
| CR3 | CA test passed with extra certificates in the file | Test requires exactly one; red then green |
| CR4 | `"use server"` search missed two spellings | Pattern widened; 2 red, then 16 green |
| CR5 | Lint rule misses `createRequire` and `module.require` | Comment says so; no code change |
| CR6 | The grant type allowed writes that then threw | `Grant` fields `readonly`; type test red then green |
| CR7 | Misleading token test name | Renamed |
| CR8 | "Loading" status region may not be announced | Not changed: T049a prescribes it (design pass) |
| CR9 | **Important, future:** functions added by a later migration are executable by `anon` through PUBLIC | **Not fixed:** needs a new migration; none exist today, and `db:check` would fail once one appears |
| CR9b | `service_role` keeps some default rights on later tables | Not changed: research.md section 0 (planner item) |
| CR10 | `--size` about 46 to 52 gives Exited or onboarding people leave requests | Not changed: only 150 and 500 are used |
| CR11 | The seed fails from about mid-November 2027 (no 2028 data) | Not changed: data-model.md fixes 2026 and 2027 |
| CR12 | The signed-in user, shared across a request, could be changed | `getCurrentUser()` returns a frozen copy; red then green |
| CR13 | A bad seed option exits 1, which means "bad data" | Not changed: contracts/seed.md has no code for it |
| CR14 | `db-migrate.sh` puts the admin address on the command line | Not changed: T041 prescribes it |
| CR15 | Metadata route files are not covered | Not changed: none exist |
| M1 | `scripts/seed.ts` hard-codes `Asia/Kolkata` | Not changed: T017 and contracts/seed.md say so |
| M2 | The grant set belongs to one copy of the module | Note only |
| S1 | Needless map in the seed generator | Removed; checksums unchanged at 150 and 500 |
| S2 | The nine-table list was typed twice | One `TABLES` export in `lib/seed/generate.ts` |
| S3 | The driver pattern was typed twice in the lint config | Reused |
| S4–S18 | Smaller cleanups (client storage, repeated markup and `Submit`, section lookup, two boundary rules, text-based coverage test, where UUIDs are checked, and others) | Skipped: low value, blocked by task text, or not checkable without a database write |

## 14. Files changed in the whole batch

```
 M app/(app)/**/page.tsx (nine files, with [...rest])      T049a
 M app/(app)/loading.tsx  app/layout.tsx  app/not-found.tsx
 M app/sign-in/loading.tsx  app/sign-in/page.tsx           T049a
 M lib/auth/guard.ts  guard.test.ts  grant.type-test.ts    T050, T051
 M lib/domain/session-token.ts  session-token.test.ts  sign-in.ts
 M lib/data/connection-security.test.ts
 M eslint.config.mjs  tests/guard-coverage.test.ts
 M lib/seed/generate.ts  scripts/seed.ts  scripts/db-check.ts   T051
 M specs/001-foundation/tasks.md                           ticks T049a, T050, T051
?? app/sign-in/actions.test.ts  eslint.config.test.ts      T050
?? specs/001-foundation/delivery/batch-16-builder.md
```
`specs/001-foundation/delivery/log.md` is also modified, not by me.

## 15. For the planner (no change made)

1. **Before phase 3 adds any database function** (CR9, CR9b): a migration that revokes the default
   function right from PUBLIC globally; decide on `service_role`; widen the `db:check` line.
2. Session lifetime (CR1): accept it in writing, or add a maximum age.
3. Guard coverage per action and route method, metadata files, and where "ids are UUIDs" is
   enforced (CR2, CR15, S14, S15).
4. T005 names `no-restricted-imports`; dropping the duplicate rule needs that text changed (S13).
5. `contracts/seed.md`: exit code for bad options; default date and `COMPANY_TIME_ZONE` (CR13, M1).
6. research.md wording: grants are now checked at run time and frozen; the lint rule and coverage
   test now cover more; `"use server"` only in `app/**/actions.ts`; the token refuses non-UUIDs.
7. Later: seed sizes and years (CR10, CR11), the admin address on the command line (CR14), the
   loading announcement (CR8).

## 16. Questions, deviations, notes

- Questions for the owner: the review skills need `origin/HEAD` to start by themselves
  (`git remote set-head origin main`). An HTTP check of the Data API needs an anon key.
- Possible hardening, not built: no security headers are set, so another site could frame the
  sign-in page. It needs a plan change.
- Deviations from the task text: T050 and T051 applied a review skill by hand where it could not
  start or did not cover the whole feature. T050 added two test files beside the code
  (`actions.test.ts`, `eslint.config.test.ts`).
- Process note: the T050 subagent once ran a `pkill -f next-server` that matched its own shell.
  It reports that another project's server on port 3123 was not affected. I did not check that.
- Parking-lot ideas added: none.
