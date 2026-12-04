# Sync check: 002-people against 001 as built

**Who**: planner (Fable) | **When**: 2026-12-04 04:28 | **Branch**: `feature/002-people` at ecf2768
**Asked by**: coordinator. **Not committed.** The optional git-commit hooks of `/speckit-analyze`
were ignored, as `_common.md` says.

## 1. Result

- 002's scope and behaviour are unchanged. `spec.md` is not touched. No requirement, screen,
  field, rule or permission answer changed.
- Seven files changed, all under `specs/002-people/`: `plan.md`, `research.md`, `data-model.md`,
  `quickstart.md`, `tasks.md`, `contracts/changes.md`, `contracts/routes.md`.
  `contracts/permissions.md` needed no change (it matches the 12 real actions and `can()`).
- Still 67 tasks, same numbers, same order, same `[Rule]` tags.
- `/speckit-analyze` after the edits: 0 critical, 0 high, 2 medium, 5 low (section 5).
- **Two points need the coordinator's eye**: tab titles (section 3, item e) and M1/M2 in section 5.

## 2. What I compared

002's documents against: `lib/auth/guard.ts` and its tests, `lib/auth/grant.type-test.ts`,
`lib/auth/session.ts`, `lib/domain/session-token.ts`, `lib/domain/sign-in.ts`,
`lib/domain/dates.ts`, `lib/domain/sections.ts`, `lib/types.ts`, `lib/config.ts`,
`lib/data/db.ts`, `lib/data/employees.ts`, `lib/seed/generate.ts`, `scripts/seed.ts`,
`scripts/measure.ts`, `scripts/db-check.ts`, `scripts/db-migrate.sh`, both migrations,
`eslint.config.mjs` and its test, `tests/guard-coverage.test.ts`, `tests/no-public-env.test.ts`,
`vitest.config.mts`, `app/(app)/people/page.tsx`, `app/(app)/[...rest]/page.tsx`,
`app/layout.tsx`; and 001's log, `batch-16-builder.md` section 15, `contracts/routes.md`,
`research.md` section 3 and `quickstart.md`.

## 3. What changed, and why

### (a) One database for local and live (001 amendment A5, rule Y1)

| Found | Fix |
|---|---|
| The documents said "dev database" and "the owner reloads the live sample data", as if live had its own data | `quickstart.md`: new line 3 in section 1 (one database; every change and reload shows on the live site; always end with `npm run db:seed`); "dev database" → "the database" (3 places); section 5 ends with `npm run db:seed` and says no `db:migrate` is needed. `tasks.md`: T038, T045 wording; T064 and T065 rewritten; a new line in "Rules for every task" |
| Nothing said why phase 2 is safe with the code already live | `research.md` section 10: phase 2 has no migration, so Y1 is met with nothing to do; it lists what the live code sees of phase 2's new rows (all safe). `plan.md`: Summary, Storage, Technology constraints, Open Points 7. `data-model.md`: opening paragraph and "Sample data" |
| 002 never had live scripts or live settings | Confirmed. `plan.md` and `tasks.md` Notes now say so in words |
| The speed check lacked 001's "open the app once first" step (001 A9) | `quickstart.md` section 4 and section 5 |
| `plan.md` Open Points 4 and 5 | Now say the live sign-in list is affected too, and that a real-database test would write to the one database |

No 002 migration exists, so there is no migration to make safe. I checked the lockdown migration:
the app's connection owns the tables, so it may already insert and update. Phase 2 needs no grant.

### (b) 001 T050 and T051 changes

| 001 as built | What disagreed in 002 | Fix |
|---|---|---|
| `Grant` fields are already `readonly`; `authorize()` already freezes the grant; the user is `SignedInUser` (frozen copy) | T067 told the builder to make the fields `readonly` and add the freeze, as if new. The contract showed `user: CurrentUser` | `contracts/changes.md` §5 and T067 now say: keep what 001 has, add only `readonly target` as a frozen copy |
| `assertGrant` accepts only grants in the `issuedGrants` `WeakSet` | `grantedEmployeeId` was specified without that check, so a forged grant with an employee target would have returned an id. T067 did not say to keep `issuedGrants.add(grant)` | `grantedEmployeeId` now calls `assertGrant(grant, ...allowedActions)` first. T067 keeps the `add`. T066 adds two tests: a forged grant and a copied grant get no id. T060 checks it |
| A cast grant fails `assertGrant` | T009 and `contracts/changes.md` §3 told tests to **cast** a grant (`as unknown as Grant`). Every data test would have thrown | New part "Grants in tests" in `contracts/changes.md` §5: tests get a real grant from `authorize()`, with the mocks `lib/auth/guard.test.ts` uses. T009, T032, T041, T048, T053 and "Rules for every task" follow it. T009 no longer waits for T067 (any real grant will do) |
| `lib/auth/grant.type-test.ts` proves the brand by leaving out only the brand | Once `target` is added, the forged object would lack two things, and the proof would be weak | T066 updates the type-test (`target` in both lines, one more `@ts-expect-error`). Listed in `plan.md` (tree) and `tasks.md` Notes as phase 1 code that changes |
| `getCurrentUser()` returns a frozen copy | No conflict | T006 and T067 say not to change it |
| Lint rule `peoplehub/database-boundary`: only `lib/data/` imports `lib/data/db.ts`; only `db.ts` imports `postgres` (type imports are imports too) | `WriteTx` in `lib/data/write.ts` and the fake in `tests/helpers/fake-tx.ts` would naturally import `postgres` types, and lint would fail | `contracts/changes.md` §1, `research.md` 3, T009, T010: `WriteTx` takes its shape from `sql` in `./db`; the fake imports neither |
| Guard-coverage test: `authorize(` or `requireUser(`; `"use server"` only in `app/**/actions.ts`; the section check for `/people` | 002 described only the `authorize(` text search | `research.md` 2 and 7, `plan.md` Open Points 2, "Rules for every task". 002's one actions file already fits. T024 keeps the `section.view` line (written with the real double quotes) and the `metadata` export |
| `tests/no-public-env.test.ts` reads **every** file under `components/`, type imports included | 002 said only "client components" may not import `lib/data` or `lib/auth`. Its server components (`profile.tsx`, `directory-table.tsx`) would have been free to import row types from `lib/data/people.ts`, and the test would fail | `research.md` 7 and "Rules for every task": no file under `components/` imports them; a component declares its own props |
| `TABLES` export in `lib/seed/generate.ts`, used by the seed and `db:check` | No conflict: 002 adds no table | Said in `data-model.md` and `plan.md`, so nobody edits it |
| `verifySession` refuses non-UUIDs; `UUID_PATTERN` is exported from `lib/domain/sign-in.ts` | T006 said "check the UUID shape with a regular expression": a second pattern | `employeeTarget()` uses `UUID_PATTERN` (`contracts/changes.md` §5, `research.md` 2, T006) |
| `research.md` 2a said a cast can still forge a grant and the freeze was new | Out of date | Rewritten: 001 closed questions 2 and 3; question 4 (a grant never expires) stays open, as before |

### (c) 001 CR9 and CR9b: database functions

**Stated explicitly, in three places** (`plan.md` Open Points 8, `research.md` 10, `tasks.md`
Notes): if phase 2 added any database function, the revoke-from-PUBLIC fix (and the wider
`db:check` line) would have to land in phase 2's first migration, not phase 3's.
**Phase 2 adds no database function and no migration, so the fix stays with phase 3's first
migration**, as the 001 log decided (2026-12-04 02:38).

I checked every SQL call 002 plans: `pg_advisory_xact_lock(7002)` and (in one quickstart line)
`gen_random_uuid()`. Both are built into Postgres. Phase 2 creates nothing. "Rules for every
task" now tells the builder to stop and report if a task ever seems to need a migration or a
function.

### (d) Real file and function names

| Was | Now |
|---|---|
| "error `23505` on the email index" | The real name, `employees_work_email_lower_key` (`data-model.md`, `contracts/changes.md`, T032, T033, T041) |
| "the database refuses own manager / an Exited person on the sign-in list" | The real check names: `employees_not_own_manager`, `employees_exit_date_matches_status`, `employees_exited_not_on_sign_in_list` (`data-model.md`) |
| Checklist row `id`: "new uuid", with no word on who makes it | `onboarding_tasks.id` has no default. `crypto.randomUUID()` in `lib/data/people-changes.ts` (`data-model.md`, `contracts/changes.md` §2, T032, T033) |
| T005: "mock `getEmployeeFacts` the same way" | Names the real hoisted `mocks` object and the `vi.mock("@/lib/data/employees", …)` factory |
| T006: comment "four functions take no grant" | Says what the real comment names today (`listDemoUsers`, `getSessionUser`, the ping) |
| T057: "add addresses … change nothing else" | The real script has one fixed `ADDRESSES` list and a 18-character column. T057 now says how the per-user profile and Meera's id fit in (`generateCompany()`, already called), and allows the wider column |
| `plan.md` "Depends on": names only | Real paths for each thing phase 2 uses, and a list "What 001 already does, and phase 2 must keep" |
| `plan.md` Open Points 3 (`CLAUDE.md`) | Marked done (ecf2768) |
| T064 "(owner)" | Kept as an owner step. Adds one sentence: the owner handed the release flow to the coordinator (001 log, 04:18) |

Checked and found right, so not changed: the 12 actions and their order in `lib/types.ts`;
`todayInZone(zone, now)`; `getConfig().COMPANY_TIME_ZONE`; `<NoAccess />`; seed options `--size`
and `--today`; `leave_types.code = 'annual'`; Meera with 12 reports, Vikram with no manager; the
quickstart's SQL insert against the real `leave_requests` columns and checks; `activity_log.id`
is a running number, so `order by id desc` works; 001 quickstart sections 1 and 3 are still the
setup sections; both new coverage tests give no false alarm on today's code (the only
`kind: "employee"` outside tests is the type in `lib/types.ts`, which the test skips).

### (e) One more difference, outside a–d: browser tab titles (001 amendment A7)

001 gave every page a tab title after 002 was planned
(`specs/001-foundation/contracts/routes.md`, "Browser tab titles": the heading, then
" · PeopleHub"). 002's contract named no titles, and the builder may not add text the contract
does not name. So the builder would have stopped, or shipped pages titled only "PeopleHub".

I added a "Browser tab titles" section to `contracts/routes.md`, by 001's rule, with no new
wording: each title is the page's own heading. T028, T037, T044, T051 and T055 each gained one
sentence, and T060 checks it. The four `[id]` pages use `generateMetadata`, which reads the name
only through the guard, and gives "Page not found" for an unknown id (001 found in T049a that
Next.js keeps the page's own title after `notFound()`).

This is the only edit that is not strictly a to d. It is recorded as `plan.md` Open Points 9.
**If the coordinator would rather decide it another way, strike that section and the five
sentences; nothing else depends on them.**

## 4. Not changed, on purpose

- `spec.md`, `checklists/`, `delivery/planning-report.md` and `delivery/clarify-questions.md`
  (history).
- 001's documents. 001 `research.md` section 3 still says three grant-free reads; 002 adds a
  fourth. This is the existing `plan.md` Open Points 1 and the logged decision M1.
- `saveChange()` still does not check the grant itself (see L2).

## 5. `/speckit-analyze` after the edits

50 requirements (FR-001 to FR-040 with FR-014a, SC-001 to SC-009). 67 tasks. Coverage 100%: the
coverage table in `tasks.md` is unchanged and still right. Constitution: no conflict; all nine
principles still pass. `[Rule]` check: no task gained or lost rule work without its tag.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| M1 | Coverage | MEDIUM | `contracts/routes.md` "Browser tab titles"; T028, T037, T044, T051, T055 | The tab titles trace to 001's contract and Principle VIII (WCAG 2.4.2), not to a 002 requirement. `_common.md` says "no task without a spec requirement" | Coordinator decides: accept as 001's standing rule (my recommendation), or ask for one line in 002's spec |
| M2 | Underspecification | MEDIUM | T044, T051, T055 (not `[Rule]`) | These pages now call the guard a second time, in `generateMetadata`. They only call it and change no rule, so by `AGENTS.md` they are not `[Rule]`; T060 reviews them | Leave as is, or tag them `[Rule]` if the coordinator wants Opus on anything that reads a name |
| L1 | Performance | LOW | `[id]` pages | A profile's facts are read once for the title and once for the page (two small extra queries) | T057 measures it against SC-008. No change unless it is slow |
| L2 | Hardening | LOW | `contracts/changes.md` §1 | `saveChange` trusts its grant; every change function checks it first. A future caller that forgot would log the wrong actor | Not in scope now. Park it for phase 3's planner, who reuses `saveChange` |
| L3 | Inconsistency | LOW | 001 `research.md` §3 | Says three grant-free reads; 002 makes it four | Already decided (M1 in 002's log): recorded in 002 only |
| L4 | Ambiguity | LOW | T064 | Tagged "(owner)", and the owner has handed releases to the coordinator | The sentence added to T064 says so. Coordinator may retag |
| L5 | Process | LOW | `quickstart.md` section 3, Arjun line 1 | One check inserts a leave request by hand into the one database | It is a manual check, followed by a reload. Fine for sample data |

No duplication and no unresolved placeholder was found.

**Decided by the coordinator, 2026-12-04**: M1 → FR-041 added to `spec.md`, with a row in the
requirement map (`plan.md`) and the coverage table (`tasks.md`); 51 requirements, coverage still
100%. M2 → left as is.

**Next step**: nothing blocks `/speckit-implement`. T001 can start once the coordinator has read
M1 and M2.
