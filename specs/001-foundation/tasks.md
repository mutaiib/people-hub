---

description: "Task list for Foundation (Phase 1)"
---

# Tasks: Foundation (Phase 1)

**Input**: Design documents from `specs/001-foundation/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Written on**: Claude Fable 5.2, as the constitution requires.

**Tests**: Tests for `can()`, the guard, the session and the other pure rules are MANDATORY and come
first: write them, run them, see them fail, then write the code (constitution, Principles II and
III). Other tests are included only where the plan asks for them.

**Organization**: Tasks are grouped by user story. Paths are from the repository root.

## Format: `[ID] [P?] [Rule?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Rule]**: Touches permissions, the guard, or how the server knows who is signed in. Runs on
  Opus; other tasks run on Sonnet (see `AGENTS.md` → Models)
- **[Story]**: The user story the task belongs to (US1 to US4)
- **(owner)**: A step only the owner can do. Stop and ask; do not guess or skip it

## Rules for every task

- Read the named contract or section before writing code. Do not invent behaviour.
- Screen text comes from `contracts/routes.md`, word for word.
- Before using an Astryx component, look it up: `npx astryx component <Name> --dense`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- Never add a `NEXT_PUBLIC_*` variable. Never import `lib/data/` or `lib/auth/` from a client
  component.
- Do not commit. The owner commits.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: An empty app that builds, with the tools every later task needs.

- [ ] T001 Scaffold a Next.js 16 app in the repo root: App Router, TypeScript, ESLint, Tailwind, no `src/` folder, import alias `@/*`. The folder is not empty, so run `npx create-next-app@latest` in a temporary folder and move its files in. Keep `.claude/`, `.specify/`, `specs/`, `AGENTS.md` and `CLAUDE.md` untouched, and merge (do not replace) `.gitignore`. Set `"strict": true` in `tsconfig.json`. Delete the sample page content in `app/page.tsx`. Done when `npm run build` passes.
- [ ] T002 Install packages and wire up Astryx. Run `npm i @astryxdesign/core postgres server-only` and `npm i -D vitest tsx supabase`. Add the Astryx provider to `app/layout.tsx` (title "PeopleHub", `lang="en"`). For a working provider setup, read `../interview-starter/.claude/scaffold/app/providers.tsx` and `layout.tsx` and copy only the provider wiring. Done when `npm run build` passes and `npx astryx component Button --dense` prints the component's props.
- [ ] T003 Add npm scripts to `package.json`: `test` (`vitest run`), `db:migrate` (`bash scripts/db-migrate.sh dev`), `db:migrate:live` (`bash scripts/db-migrate.sh live`), `db:seed` (`tsx --env-file=.env.local scripts/seed.ts`), `db:seed:live` (`tsx --env-file=.env.live.local scripts/seed.ts --live`), `db:check` (`tsx --env-file=.env.local scripts/db-check.ts`), `measure` (`tsx --env-file=.env.local scripts/measure.ts`). Create `vitest.config.mts` with the `@/` alias, test files `**/*.test.ts`, and an alias that maps `server-only` to an empty stub file `tests/stubs/server-only.ts`. Done when `npm test` runs and reports "no test files".
- [ ] T004 [P] Create `.env.example` with the names from research.md section 10 and no values: `DATABASE_URL`, `DATABASE_ADMIN_URL`, `SESSION_SECRET`, `COMPANY_TIME_ZONE=Asia/Kolkata`, plus a commented `LIVE_DATABASE_ADMIN_URL` for `.env.live.local`. Create `lib/config.ts`: it imports `server-only`, reads `DATABASE_URL`, `SESSION_SECRET` (at least 32 characters) and `COMPANY_TIME_ZONE` (default `Asia/Kolkata`) lazily through a `getConfig()` function, and throws an error naming the missing variable. Export `getVersion()`: the first 7 characters of `RENDER_GIT_COMMIT`, or `dev`.
- [ ] T005 [P] Add an ESLint `no-restricted-imports` rule in `eslint.config.mjs`: the `postgres` package may be imported only in `lib/data/db.ts` and `scripts/**`; `@/lib/data/db` may be imported only in `lib/data/**` and `scripts/**`. Done when `npm run lint` passes.
- [ ] T006 [P] Create `render.yaml`: one web service, `runtime: node`, `region: singapore`, `plan: free`, `branch: main`, `buildCommand: npm ci && npm run build`, `startCommand: npm start`, `healthCheckPath: /api/status`, and env vars `NODE_VERSION=22`, `COMPANY_TIME_ZONE=Asia/Kolkata`, `DATABASE_URL` and `SESSION_SECRET` (both `sync: false`).
- [ ] T007 [P] Run `npx supabase init` to create `supabase/config.toml`. Create `scripts/db-migrate.sh`: it takes `dev` or `live`, loads `.env.local` or `.env.live.local`, and runs `npx supabase db push --db-url "$DATABASE_ADMIN_URL"` (for `live`: `"$LIVE_DATABASE_ADMIN_URL"`). It prints the host only, never the password, and exits with an error if the variable is empty.
- [ ] T008 (owner) Create the Supabase project `peoplehub-dev` in Singapore. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` (Connect → Transaction pooler), `DATABASE_ADMIN_URL` (Connect → Session pooler) and `SESSION_SECRET` (`openssl rand -base64 32`). The agent stops here until the owner says this is done.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The schema, the sample people, the permission rule and the guard. Every story needs them.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Data

- [ ] T009 [P] Create `lib/types.ts` with the shared types from data-model.md (Enums) and contracts/permissions.md (Inputs): `Role`, `EmployeeStatus`, `LeaveRequestStatus`, `OnboardingOwner`, `SectionId` (the 8 ids), `CurrentUser` (`id`, `fullName`, `role`, `status`, `managerId`), `Action` (the 12 action names as a union, plus an exported `ACTIONS` array), and `Target` (a union of the 5 target kinds with the fields in the contract). Types only; no logic.
- [ ] T010 Write the migration. Run `npx supabase migration new foundation` and fill `supabase/migrations/<timestamp>_foundation.sql` from data-model.md: the 4 enums, the 9 tables with every column, default, foreign key, unique rule, check and index listed there. Turn on row level security on all 9 tables with no policies, and `revoke all on <table> from anon, authenticated`. No balance, "used" or "remaining" column anywhere. Then run `npm run db:migrate`. Done when it applies cleanly to the dev database.
- [ ] T011 Create `lib/data/db.ts`: imports `server-only`; exports one shared `sql` client from the `postgres` package using `getConfig().DATABASE_URL`, with `prepare: false`, `max: 5` and `connect_timeout: 5`. Reuse one client across hot reloads in development (store it on `globalThis`).

### Sample people

- [ ] T012 [P] Write failing tests in `lib/seed/generate.test.ts` for `generateCompany({ size, today })`. Check, for size 150 and a fixed `today`: 6 departments; exactly 150 employees; 2 `hr_admin`; statuses about 142 active, 5 onboarding, 3 exited; the six sign-in users from data-model.md with `demo_login_order` 1 to 6 and their labels; Vikram has no manager; Meera has exactly 12 direct reports; Arjun has 8 including Sara and Kabir; Kabir is `onboarding`; no Exited person has reports or a `demo_login_order`; every email is unique and ends in `@peoplehub.example`; no one is their own manager and the tree has no loops; 4 leave types (Annual 18, Sick 10, Casual 6, Unpaid with no allowance); allocations for 2026 and 2027; 8 template tasks with no employee; 8 checklist tasks for each onboarding person; 1 policy document; an empty activity log; and two calls with the same inputs return deeply equal data. Run `npm test` and confirm they fail.
- [ ] T013 Create `lib/seed/holidays.ts` and `lib/seed/generate.ts` to make T012 pass. `generate.ts` is pure: a small seeded random generator (mulberry32 with a fixed seed), fixed name lists, ids derived from a hash of a stable key (formatted as UUIDs), and dates worked out from `today`. It returns one object with an array per table, shaped like the table columns. Add about 20 leave requests in mixed statuses that break no rule (no overlaps, never decided by the person who asked, a comment on every rejection). `holidays.ts` exports the 2026 and 2027 lists; for now include only the fixed-date holidays (26 January, 15 August, 2 October, 25 December) and leave a clear `TODO(T036)` for the moveable ones.
- [ ] T014 Create `scripts/seed.ts`, basic version: build the company with `generateCompany` (size 150, today in `Asia/Kolkata`), then in ONE transaction `truncate` all 9 tables (`restart identity cascade`) and insert every array in dependency order (departments, employees without managers then managers set, leave types, allocations, requests, holidays, onboarding tasks, policy). Print one line per table with its row count. Use `DATABASE_ADMIN_URL`. Run `npm run db:seed`. Done when the dev database holds the sample company.

### Permission rule and guard

- [ ] T015 [P] [Rule] Write failing tests in `lib/domain/session-token.test.ts` for `signSession(employeeId, secret)` and `verifySession(token, secret)`: a signed token verifies and returns the id; a changed id, a changed signature, a wrong secret, an empty string, a missing part and a wrong version prefix all return `null`. Run `npm test` and confirm they fail.
- [ ] T016 [Rule] Create `lib/domain/session-token.ts` to make T015 pass, as research.md section 1 describes: format `v1.<employee id>.<signature>`, HMAC-SHA256 from `node:crypto`, base64url signature, constant-time comparison with `timingSafeEqual`. Pure: the secret is a parameter.
- [ ] T017 [P] [Rule] Write failing tests in `lib/domain/permissions.test.ts` and `lib/domain/sections.test.ts`. For `can(user, 'section.view', { kind: 'section', section })`: every cell of the `section.view` table in contracts/permissions.md (8 sections × 3 roles), written as one data table run with `it.each`; an Employee with status `onboarding` may view `onboarding` and an `active` one may not; an Exited user of each role is refused every section; an unknown action is refused. For `visibleSections(user)`: it returns the sections in contract order for Priya (8), Arjun (6), Sara (4) and Kabir (5). Run `npm test` and confirm they fail.
- [ ] T018 [Rule] Create `lib/domain/permissions.ts` and `lib/domain/sections.ts` to make T017 pass. `can()` is pure and follows the order of checks in contracts/permissions.md: Exited → no; unknown action → no; then the rule. Implement only `section.view` now; every other action returns `false` until T030. `sections.ts` exports `SECTIONS` (id, label, href, phase text from contracts/routes.md, in contract order) and `visibleSections(user)`, which filters `SECTIONS` with `can()`. No other list of who-sees-what may exist.
- [ ] T019 [Rule] Create `lib/data/employees.ts` with the two grant-free reads research.md section 3 allows: `listDemoUsers()` returns `id`, `fullName`, `role` and `demoLoginNote` for rows with a `demo_login_order` and a status that is not `exited`, in that order; `getSessionUser(id)` returns a `CurrentUser` or `null`, by primary key. Both import `server-only`. Add a comment that these two and the database ping are the only functions that take no grant.
- [ ] T020 [Rule] Create `lib/auth/session.ts` (imports `server-only`): `readSessionEmployeeId()` reads the `ph_session` cookie and verifies it with `verifySession`; `setSession(employeeId)` sets the cookie with `httpOnly`, `secure` in production, `sameSite: 'lax'`, `path: '/'` and no `maxAge` or `expires`; `clearSession()` deletes it. `cookies()` is async in Next.js 16.
- [ ] T021 [Rule] Create `lib/auth/guard.ts` (imports `server-only`) as research.md section 3 describes. `getCurrentUser()`: wrapped in React `cache()`; reads the session id, loads the person with `getSessionUser`, and returns `null` if there is no cookie, no such person, or the person is Exited. `requireUser()`: returns the user or calls `redirect('/sign-in')`. `authorize(action, target)`: calls `requireUser()`, then `can()`, and returns `{ ok: true, user, grant }` or `{ ok: false, user }`. `Grant` is a branded type (a `unique symbol` field) that only this file can create; it carries `user` and `action`. Export `assertGrant(grant, ...allowedActions)`, which throws if the grant's action is not in the list. This is the only file that calls `can()` to decide access.

### Shared screens

- [ ] T022 Create the shared screens with Astryx components and the exact text in contracts/routes.md: `components/no-access.tsx` ("You don't have access to this" and a "Go to Home" link to `/`); `components/placeholder.tsx` (a title and one line of phase text); `app/not-found.tsx` ("Page not found" and "Go to Home"); `app/global-error.tsx` ("Something went wrong" and a "Try again" button); and `components/reload-on-restore.tsx`, a client component that reloads the page when a `pageshow` event has `persisted === true`. Done when `npm run build` passes.

**Checkpoint**: `npm test`, `npm run lint` and `npm run build` pass, and the dev database holds the sample company.

---

## Phase 3: User Story 1 - Sign in as a sample user and see my role's home (Priority: P1) 🎯 MVP

**Goal**: Anyone can pick one of six sample people and see the shell and menu for that person's role.

**Independent Test**: Run `npm run dev`. Sign in as Priya, Arjun, Sara and Kabir in turn and check the name, role and menu each time (quickstart.md section 4).

- [ ] T023 [Rule] [US1] Create `app/sign-in/actions.ts` with two server actions. `signIn(formData)`: read `employeeId`; refuse anything that is not a UUID; load the six with `listDemoUsers()` and refuse an id that is not among them (this also refuses Exited people); on refusal `redirect('/sign-in?error=cant_sign_in')`; otherwise `setSession(id)` and `redirect('/')`. `switchUser()`: `clearSession()` then `redirect('/sign-in')`. Each action is a plain form post.
- [ ] T024 [US1] Create the sign-in page from contracts/routes.md ("The sign-in page"): `app/sign-in/page.tsx` (server component; calls `listDemoUsers()`), `components/sign-in/sign-in-list.tsx` and `components/sign-in/sign-in-entry.tsx`. Show the heading, the demo notice, and one form per person with a button "Sign in as <first name>, <role label>" (labels: "HR Admin", "Manager", "Employee") and the person's note. Each form posts to `signIn` with a hidden `employeeId`. Show "That person can't sign in." when `?error=cant_sign_in` is present, and the empty state when the list is empty. Add `app/sign-in/loading.tsx` (skeleton in the list's shape) and `app/sign-in/error.tsx` ("We can't load the sample users. Try again." with a retry button). `searchParams` is a Promise in Next.js 16.
- [ ] T025 [US1] Create the signed-in shell: `app/(app)/layout.tsx` calls `requireUser()` and renders `components/shell/shell.tsx` with the app name "PeopleHub", the person's full name and role label, the menu from `visibleSections(user)` (each item links to its `href`), and a "Switch user" button that posts a form to `switchUser`. Include `<ReloadOnRestore />`. Add `app/(app)/loading.tsx` and `app/(app)/error.tsx` ("Something went wrong" with "Try again"). The menu must come only from `visibleSections`; do not write a second list.
- [ ] T026 [US1] Create the eight section pages under `app/(app)/`: `page.tsx` (Home), `people/page.tsx`, `my-leave/page.tsx`, `approvals/page.tsx`, `leave-settings/page.tsx`, `onboarding/page.tsx`, `activity-log/page.tsx` and `assistant/page.tsx`. Each one starts with `const gate = await authorize('section.view', { kind: 'section', section: '<id>' })`, returns `<NoAccess />` when `gate.ok` is false, and otherwise returns `<Placeholder />` with that section's title and phase text from `SECTIONS`. Remove the scaffold's `app/page.tsx` so `/` is served by `app/(app)/page.tsx`.
- [ ] T027 [US1] Check the story in a browser (`npm run dev`, with `chrome-devtools-axi` if available). Tick quickstart.md section 4 for "Before signing in", Priya, Arjun (menu only), Sara (menu only), Vikram, Kabir (menu only) and Meera: scenarios US1-1 to US1-7. Fix what fails. Report each line as pass or fail.

**Checkpoint**: Each of the six people can sign in, sees their own name, role and menu, and can switch user.

---

## Phase 4: User Story 2 - Only allowed actions, checked every time (Priority: P1)

**Goal**: `can()` covers every cell of the PRD §5 table, and no page, action or route can skip the guard.

**Independent Test**: `npm test` is green, including the matrix, the completeness test and the guard coverage test. Signed in as Sara, typing `/activity-log` shows "You don't have access to this".

- [ ] T028 [P] [Rule] [US2] Extend `lib/domain/permissions.test.ts` with failing tests for the other 11 actions in contracts/permissions.md. Write the "Actions" table as one data table: a row per action, role and relation (self, direct report, indirect report, someone else, or none) with the expected answer, run with `it.each`. Add every named case under "Required tests": a manager and a non-report; a manager and an indirect report; an employee and someone else's balances; self-approval as HR Admin, Manager and Employee; an Exited user of each role refused for every action in `ACTIONS`; the manager with no manager (may approve a direct report, may not approve their own request, an HR Admin may); the four `onboarding.complete_task` rules in order. Add a completeness test: for every action in `ACTIONS` and every role, the data table has at least one row. Run `npm test` and confirm the new tests fail.
- [ ] T029 [Rule] [US2] Complete `can()` in `lib/domain/permissions.ts` to make T028 pass, exactly as contracts/permissions.md says. Self-approval is refused before the role is checked. "Direct report" is `target.managerId === user.id`; never look anything up. Keep the function pure. Done when `npm test` is green.
- [ ] T030 [Rule] [US2] Create `app/(app)/[...rest]/page.tsx`: call `requireUser()`, then `notFound()`. A signed-out visitor to an unknown address goes to `/sign-in`; a signed-in one sees "Page not found".
- [ ] T031 [P] [Rule] [US2] Create `tests/guard-coverage.test.ts`. It reads every `page.tsx`, `route.ts` and `actions.ts` under `app/` from disk and fails, naming the file, if the file contains neither `authorize(` nor `requireUser(` and is not on the public list: `app/sign-in/page.tsx`, `app/sign-in/actions.ts`, `app/api/status/route.ts`. It also checks that every entry in `SECTIONS` has a page file at its `href` and that the file calls `authorize('section.view'` with that section's id. Done when `npm test` is green.
- [ ] T032 [P] [US2] Create `tests/no-public-env.test.ts`: it scans the repo's source files (not `node_modules`, `.next`, `specs`, `.specify` or `.claude`) and fails if the text `NEXT_PUBLIC_` appears. It also fails if any file under `components/` or any file containing `"use client"` imports from `@/lib/data` or `@/lib/auth`.
- [ ] T033 [US2] Check the story in a browser. As Arjun, Sara and Kabir, type every address their role may not open (quickstart.md section 4) and confirm each shows "You don't have access to this" with a link home, with no crash and no blank page (US2-1, SC-004). Check the Back button after a switch, and the two-browser case. Then do quickstart.md section 6: set Sara to `exited` in the dev database while she is signed in, reload, and confirm she is sent to the sign-in list and is no longer on it (FR-012). Run `npm run db:seed` to restore the data. Report each line as pass or fail.

**Checkpoint**: Every §5 cell has a passing test, and every address refuses the wrong role with a plain message.

---

## Phase 5: User Story 3 - A realistic sample company, loaded with one command (Priority: P2)

**Goal**: The seed is safe to run anywhere, checks its own data, and gives the same result every time.

**Independent Test**: Run `npm run db:seed -- --dry-run` twice and compare the checksums. Run `npm run db:check`.

- [ ] T034 [P] [US3] Write failing tests in `lib/seed/validate.test.ts` for `validateCompany(company)`, which returns a list of problems (empty when all is well). Start from a valid generated company and break one thing per test: a duplicate email in different letter case; a reporting loop; a missing sign-in user; a `demo_login_order` on an Exited person; fewer than 12 reports for Meera; two overlapping leave requests for one person; a request decided by the person who asked; approved days above the allowance; a field named like salary or a government ID. Each must produce a problem. Run `npm test` and confirm they fail.
- [ ] T035 [US3] Create `lib/seed/validate.ts` to make T034 pass. Pure. Add a test that `generateCompany` output for sizes 150 and 500 has no problems.
- [ ] T036 [US3] Fill in the moveable Indian public holidays for 2026 and 2027 in `lib/seed/holidays.ts` (about 15 a year). Take the dates from an official source, such as the Government of India's published holiday lists, and put the source and the date you checked it in a comment at the top of the file. Do not write dates from memory. If no official 2027 list can be found, stop and ask the owner. Add a test in `lib/seed/generate.test.ts` that 26 January is a holiday in both years and that no date repeats.
- [ ] T037 [US3] Finish `scripts/seed.ts` to match contracts/seed.md in full: options `--size`, `--today`, `--confirm`, `--dry-run` and `--live`; print the target host and never the password; refuse a non-local host unless `--confirm` matches it; refuse `--size` with `--live`; stop if the database's latest applied migration is not the newest file in `supabase/migrations/`; run `validateCompany` and write nothing if it reports a problem; print the row count per table, a line "Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1", a SHA-256 checksum of the generated data, and the time taken; use the exit codes in the contract. With `--live`, read `LIVE_DATABASE_ADMIN_URL`.
- [ ] T038 [P] [US3] Create `scripts/db-check.ts` as contracts/seed.md ("`db:check`") describes. Inside one transaction that is always rolled back, try each bad change listed there and expect the database to refuse it. Also confirm the `public` schema has exactly the 9 tables and that no column name contains `balance`, `used` or `remaining`. Print one pass or fail line per check and exit 1 on any failure.
- [ ] T039 [US3] Run `npm run db:seed -- --dry-run` twice and confirm the checksums match. Run `npm run db:seed -- --confirm <dev host>` twice and confirm the counts match and the run takes under 2 minutes. Run `npm run db:check`. Tick quickstart.md section 5 (US3-1, US3-2, US3-3, SC-005). Report each line as pass or fail.

**Checkpoint**: One command loads the same clean company every time, and the database refuses bad data.

---

## Phase 6: User Story 4 - Know which version is live (Priority: P3)

**Goal**: A public address shows the running version and whether the app can reach its data.

**Independent Test**: Open `/api/status` with a good and a wrong `DATABASE_URL`.

- [ ] T040 [US4] Create `lib/data/status.ts` with `pingDatabase()`: run `select 1` with a 3-second limit; return `true` or `false`; on failure write the error to the server log and never return it. It takes no grant (it is on the fixed list in research.md section 3). Create `app/api/status/route.ts` to match contracts/status.md exactly: `export const dynamic = 'force-dynamic'`; a `GET` that returns only `version` (from `getVersion()`) and `status`; 200 with `healthy`, 503 with `cant_reach_data`; header `Cache-Control: no-store`; no cookies.
- [ ] T041 [P] [US4] Write `app/api/status/route.test.ts`: mock `@/lib/data/status` and `@/lib/config`; check that the body has exactly the two keys `version` and `status` in both cases, the status codes are 200 and 503, and the `Cache-Control` header is `no-store`.
- [ ] T042 [US4] Check quickstart.md section 7: `/api/status` shows `{"version":"dev","status":"healthy"}`; with a wrong `DATABASE_URL` it shows `cant_reach_data` with status 503, and the sign-in page shows "We can't load the sample users. Try again." (US4-1, US4-2). Report each line as pass or fail.

**Checkpoint**: The status address tells the truth in both cases and shows nothing else.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording, UI and security checks, then the live deploy.

- [ ] T043 Create `scripts/measure.ts` as research.md section 9 describes: option `--url` (default `http://localhost:3000`); for each of the six sign-in users, post the sign-in form, keep the cookie, and load every address in contracts/routes.md five times; print the median and slowest time per address; exit 1 if any time is 2 seconds or more. Then seed 500 people (`npm run db:seed -- --size 500 --confirm <dev host>`), run `npm run build && npm start`, run `npm run measure`, and reseed 150 (quickstart.md section 8, SC-006).
- [ ] T044 [P] Plain-language pass with the `plain-language` skill on every screen text, error and empty state in `app/` and `components/`. The text must still match contracts/routes.md; if a better wording is found, change the contract and the screen together and say so in the report.
- [ ] T045 [P] UI review with the `better-interface` skill on the sign-in page, the shell, a placeholder page, the "no access" page and "Page not found": loading, empty and error states; keyboard use and focus order; WCAG 2.2 AA contrast and labels; Astryx components only. Fix what it finds.
- [ ] T046 [Rule] Permission review with the `security-review` skill, on Opus or Fable: every page, action and route passes the guard; the session cookie cannot be forged or reused for another person; no secret or server-only module reaches the browser bundle (search the `.next/static` output for `DATABASE_URL`, `SESSION_SECRET` and `postgres`); the Supabase Data API can read none of the 9 tables. Fix what it finds, tests first.
- [ ] T047 Confirm Principle V holds for this phase: search `app/` and `lib/data/` for `insert`, `update` and `delete` statements and confirm there are none outside `scripts/`. Phase 1 has no write path, so no activity log row is due. Report the result in one line.
- [ ] T048 Run `npm test`, `npm run lint`, `npm run build` and `npm run db:check`, then every section of quickstart.md from 2 to 8 on the local app. Report each box as pass or fail.
- [ ] T049 (owner) Deploy, following quickstart.md section 9: create `peoplehub-live` and `.env.live.local`; create the Render service from `render.yaml` and set `DATABASE_URL` and `SESSION_SECRET` there; run `npm run db:migrate:live` and `npm run db:seed:live -- --confirm <live host>`. The owner decides when to merge into `develop` and ship `release/0.1.0` (see "Open Points" in plan.md).
- [ ] T050 After the deploy, check the live site: `/api/status` shows the shipped commit within a minute (SC-007); repeat quickstart.md section 4 on the live URL; run `npm run measure -- --url <live URL>` on a warm app. Report each line as pass or fail.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: starts at once. T008 is an owner step and blocks T010 and T014.
- **Foundational (Phase 2)**: needs Setup. Blocks every story.
- **US1 (Phase 3)**: needs Foundational.
- **US2 (Phase 4)**: needs Foundational. T031 and T033 also need US1's pages (T026).
- **US3 (Phase 5)**: needs Foundational only. Can run beside US1 and US2.
- **US4 (Phase 6)**: needs Foundational only. Can run beside the others.
- **Polish (Phase 7)**: needs all four stories.

### Order inside the phases

- Setup: T001 → T002 → T003, then T004 to T007 in parallel, then T008.
- Foundational: T009 first. Then three lines in parallel: data (T010 → T011), sample people
  (T012 → T013 → T014, where T014 also needs T010 and T011), and rules (T015 → T016; T017 → T018).
  Then T019 → T020 → T021 (needs T011, T016, T018). T022 can run any time after T002.
- US1: T023 → T024 → T025 → T026 → T027.
- US2: T028 → T029. T030, T031 and T032 in parallel after T026. T033 last.
- US3: T034 → T035; T036; then T037 (needs T035 and T036); T038 in parallel; T039 last.
- US4: T040 → T041 → T042.

### Test-first pairs (the test task must fail before its partner starts)

T012 → T013 · T015 → T016 · T017 → T018 · T028 → T029 · T034 → T035

### `[Rule]` tasks (Opus)

T015, T016, T017, T018, T019, T020, T021, T023, T028, T029, T030, T031, T046

---

## Parallel Example: Foundational

```bash
# After T009, start these together (different files):
Task: "T010 Write the migration in supabase/migrations/"
Task: "T012 Write failing seed generator tests in lib/seed/generate.test.ts"
Task: "T015 [Rule] Write failing session token tests in lib/domain/session-token.test.ts"
Task: "T017 [Rule] Write failing section.view tests in lib/domain/permissions.test.ts"
```

## Parallel Example: after User Story 1

```bash
Task: "T028 [Rule] Write failing §5 matrix tests in lib/domain/permissions.test.ts"
Task: "T034 Write failing validateCompany tests in lib/seed/validate.test.ts"
Task: "T040 Create the status address in app/api/status/route.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1: Setup (pause at T008 for the owner).
2. Phase 2: Foundational.
3. Phase 3: US1.
4. **Stop and check**: sign in as each sample person on the local app.

### Then, in order

1. US2: the full §5 matrix and the "no way round the guard" tests. Do not ship without it.
2. US3: seed safety, so the live database can be loaded.
3. US4: the status address, which Render needs as its health check.
4. Polish, then the owner deploys (T049) and the live checks run (T050).

Phase 1 of the PRD is done when T050 passes on the live URL.

---

## Notes

- 50 tasks: Setup 8, Foundational 14, US1 5, US2 6, US3 6, US4 3, Polish 8.
- [P] tasks touch different files and have no unfinished dependencies.
- [Rule] tasks run on Opus, in a subagent if needed. Everything else runs on Sonnet.
- (owner) tasks: T008 and T049. The agent stops and asks.
- If something fails twice, stop and explain the cause before changing more.
- Not in scope for this phase: any screen that changes data, the activity log helper, the HR
  assistant, a README, and anything not in spec.md.
