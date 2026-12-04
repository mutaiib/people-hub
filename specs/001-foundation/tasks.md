---

description: "Task list for Foundation (Phase 1)"
---

# Tasks: Foundation (Phase 1)

**Input**: Design documents from `specs/001-foundation/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Written on**: Claude Fable 5.2, as the constitution requires.
**Amended after /speckit-analyze on 2026-12-03 (fixes D1–U6).**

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
- Before using an Astryx component, look it up: `npx astryx component <Name>`. Use Astryx
  components only; no custom CSS where Astryx has a component.
- Never add a `NEXT_PUBLIC_*` variable. Never import `lib/data/` or `lib/auth/` from a client
  component.
- Do not commit. The owner commits.
- There is one database, the Supabase project `peoplehub-dev`. The laptop and the live site both
  use it. Where a ticked task says "dev database", or names a `live` script, `.env.live.local` or
  a `LIVE_*` variable, T041 replaces that part.
- Every `postgres` client takes `...connectionSecurity()` from `lib/data/connection-security.ts`
  (T014a). Never write `ssl: 'require'`; where a ticked task says it, T014a replaces that part.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: An empty app that builds, with the tools every later task needs.

- [X] T001 Scaffold a Next.js 16 app in the repo root: App Router, TypeScript, ESLint, Tailwind (for spacing and layout only; Astryx does everything else), no `src/` folder, import alias `@/*`. The folder is not empty, so run `npx create-next-app@latest` in a temporary folder and move its files in. Keep `.claude/`, `.specify/`, `specs/`, `AGENTS.md` and `CLAUDE.md` untouched, and merge (do not replace) `.gitignore` so that `!.env.example` is the last env line, after `.env*`. Set `"strict": true` in `tsconfig.json`. Delete the sample page content in `app/page.tsx`. In `next.config.ts`, do not turn on `cacheComponents` or `partialPrefetching`: every page is rendered fresh per request (research.md section 4), and T044 needs `export const dynamic`. Set `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.ts` so Next does not write into `AGENTS.md`. Done when `npm run build` passes.
- [X] T002 Install and wire up Astryx exactly as `node_modules/@astryxdesign/core/README.md` says in "Next.js + Tailwind" (read it after installing; our app uses `app/`, not `src/app/`). Run `npm i @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex postgres server-only` and `npm i -D @astryxdesign/cli vitest tsx supabase`. Write `app/globals.css` with the README's layer order and imports, using the neutral theme. Create `app/providers.tsx` (client component: `Theme` with `neutralTheme` from `@astryxdesign/theme-neutral/built`, and `LinkProvider` with Next's `Link`) and use it in `app/layout.tsx` (title "PeopleHub", `lang="en"`). Done when `npm run build` passes, `npx astryx component Button` prints the component's docs, and a temporary page with one Astryx `Button` renders styled in `npm run dev`; then delete that page.
- [X] T003 Add npm scripts to `package.json`: `test` (`tsc --noEmit && vitest run`), `db:migrate` (`bash scripts/db-migrate.sh dev`), `db:migrate:live` (`bash scripts/db-migrate.sh live`), `db:seed` (`tsx --env-file=.env.local scripts/seed.ts`), `db:seed:live` (`tsx --env-file=.env.live.local scripts/seed.ts --live`), `db:check` (`tsx --env-file=.env.local scripts/db-check.ts`), `measure` (`tsx --env-file=.env.local scripts/measure.ts`). Create `vitest.config.mts` with the `@/` alias, test files `**/*.test.ts`, and `passWithNoTests: true`, and an alias that maps `server-only` to an empty stub file `tests/stubs/server-only.ts`. Done when `npm test` type-checks the project and then Vitest passes with no test files.
- [X] T004 [P] Create `.env.example` with the names from research.md section 10 and no values: `DATABASE_URL`, `DATABASE_ADMIN_URL`, `SESSION_SECRET`, `COMPANY_TIME_ZONE=Asia/Kolkata`, plus commented `LIVE_DATABASE_ADMIN_URL` and `LIVE_SESSION_SECRET` lines for `.env.live.local`. Create `lib/config.ts`: it imports `server-only`, reads `DATABASE_URL`, `SESSION_SECRET` (at least 32 characters) and `COMPANY_TIME_ZONE` (default `Asia/Kolkata`) lazily through a `getConfig()` function, and throws an error naming the missing variable. Export `getVersion()`: the first 7 characters of `RENDER_GIT_COMMIT`, or `dev`. Done when `git check-ignore .env.example` prints nothing and `git check-ignore .env.local` prints `.env.local`.
- [X] T005 [P] [Rule] Add an ESLint `no-restricted-imports` rule in `eslint.config.mjs`: the `postgres` package may be imported only in `lib/data/db.ts` and `scripts/**`; the database client `lib/data/db.ts` may be imported only in `lib/data/**` and `scripts/**`, whether the import is written as `@/lib/data/db` or as a relative path (for example `../lib/data/db` or `../data/db`). Done when `npm run lint` passes, and `npx eslint --stdin --stdin-filename <file>` fails with `no-restricted-imports` for `import { sql } from "../lib/data/db"` as `app/x.ts`, for `import { sql } from "../data/db"` as `lib/auth/x.ts`, and for `import x from "postgres/src/index.js"` as `app/x.ts`, but passes for `import { sql } from "./db"` as `lib/data/x.ts`.
- [X] T006 [P] Create `render.yaml`: one web service, `runtime: node`, `region: singapore`, `plan: free`, `branch: main`, `buildCommand: npm ci && npm run build`, `startCommand: npm start`, `healthCheckPath: /api/status`, and env vars `NODE_VERSION=22`, `COMPANY_TIME_ZONE=Asia/Kolkata`, `DATABASE_URL` and `SESSION_SECRET` (both `sync: false`).
- [X] T007 [P] Run `npx supabase init` to create `supabase/config.jsonc`. Create `scripts/db-migrate.sh`: it takes `dev` or `live`, loads `.env.local` or `.env.live.local`, and runs `npx supabase db push --db-url "$DATABASE_ADMIN_URL"` (for `live`: `"$LIVE_DATABASE_ADMIN_URL"`). It prints the host only, never the password, and exits with an error if the variable is empty.
- [ ] T008 (owner) Create the Supabase project `peoplehub-dev` in Singapore. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` (Connect → Transaction pooler), `DATABASE_ADMIN_URL` (Connect → Session pooler) and `SESSION_SECRET` (`openssl rand -base64 32`). In the Supabase dashboard, switch on "Enforce SSL on incoming connections" (database settings, SSL Configuration). The agent stops here until the owner says this is done.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The schema, the sample people, the permission rule and the guard. Every story needs them.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Shared types and small rules

- [X] T009 [P] Create `lib/types.ts` with the shared types from data-model.md (Enums) and contracts/permissions.md (Inputs): `Role`, `EmployeeStatus`, `LeaveRequestStatus`, `OnboardingOwner`, `SectionId` (the 8 ids), `CurrentUser` (`id`, `fullName`, `role`, `status`, `managerId`), `Action` (the 12 action names as a union, plus an exported `ACTIONS` array), and `Target` (a union of the 5 target kinds with the fields in the contract). Types only; no logic.
- [X] T010 [P] [Rule] Write failing tests for two small rules. (1) `lib/domain/sign-in.test.ts` for `checkSignIn(employeeId, demoUsers)`, where `demoUsers` is a list of `{ id, status }` and the result is `{ ok: true }` or `{ ok: false }`: one of the listed people who is not Exited → ok; a valid UUID that is not listed → refused; a non-UUID string, an empty string and `undefined` → refused; a listed person whose status is `exited` → refused. (2) `lib/domain/dates.test.ts` for `todayInZone(zone, now)`, which returns `YYYY-MM-DD`: with zone `Asia/Kolkata`, `2026-12-03T18:00:00Z` (23:30 IST) gives `2026-12-03` and `2026-12-03T19:00:00Z` (00:30 IST) gives `2026-12-04`. Run `npm test` and confirm they fail.
- [X] T011 [Rule] Create `lib/domain/sign-in.ts` (`checkSignIn`) and `lib/domain/dates.ts` (`todayInZone`, using `Intl.DateTimeFormat` with the `timeZone` option) to make T010 pass. Both pure: no database, no cookies, no reading the clock inside.
### Data

- [X] T012 Write the migration. Run `npx supabase migration new foundation` and fill `supabase/migrations/<timestamp>_foundation.sql` from data-model.md: the 4 enums, the 9 tables with every column, default, foreign key, unique rule, check and index listed there. Row level security and grants are T013's job, not this task's. No balance, "used" or "remaining" column anywhere. Then run `npm run db:migrate`. Done when it applies cleanly to the dev database.
- [X] T013 [Rule] Lock the tables down in a second migration. Run `npx supabase migration new lockdown` and fill `supabase/migrations/<timestamp>_lockdown.sql`: for each of the 9 tables, `alter table public.<table> enable row level security;` (no policies) and `revoke all on public.<table> from anon, authenticated;`, then `alter default privileges in schema public revoke all on tables from anon, authenticated;`. Also `revoke all on all sequences in schema public from anon, authenticated;` and `revoke all on all functions in schema public from anon, authenticated;`, the same `alter default privileges in schema public revoke all on … from anon, authenticated;` line for `sequences` and for `functions`, and, for each of the 9 tables, `revoke all on public.<table> from service_role;`. Run `npm run db:migrate`. Done when, in the dev database, `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'` shows `true` for all 9 tables, `select has_table_privilege('anon', 'public.employees', 'select')` returns `false`, `select has_table_privilege('service_role', 'public.employees', 'select')` returns `false`, `select has_sequence_privilege('anon', 'public.activity_log_id_seq', 'usage')` returns `false`, and `select count(*) from pg_default_acl d, aclexplode(d.defaclacl) a where d.defaclnamespace = 'public'::regnamespace and pg_get_userbyid(d.defaclrole) = current_user and pg_get_userbyid(a.grantee) in ('anon', 'authenticated')` returns `0`.
- [X] T014 Create `lib/data/db.ts`: imports `server-only`; exports one shared `sql` client from the `postgres` package using `getConfig().DATABASE_URL`, with `ssl: 'require'`, `prepare: false`, `max: 5` and `connect_timeout: 5`. Reuse one client across hot reloads in development (store it on `globalThis`).
- [X] T014a Make every database connection check the server before it sends a password (this replaces `ssl: 'require'` in T014 and T017). The coordinator puts Supabase's public root certificate at `supabase/prod-ca-2021.crt`; run `openssl x509 -in supabase/prod-ca-2021.crt -noout -subject -enddate -fingerprint -sha256` and stop unless it shows `Supabase Root 2021 CA`, an end date in 2031 and the SHA-256 fingerprint `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`. Write `lib/data/connection-security.test.ts` first, watch it fail, then create `lib/data/connection-security.ts` (no `server-only` import, so scripts can use it; it holds no secret): `connectionSecurity()` returns `{ ssl: { ca, rejectUnauthorized: true }, require_auth: 'scram-sha-256' }`, where `ca` is the text of that file, read on the first call from `process.cwd()`. The test checks `rejectUnauthorized` is `true`, `require_auth` is `'scram-sha-256'` and `ca` contains `BEGIN CERTIFICATE`. In `lib/data/db.ts` and `scripts/seed.ts`, put `...connectionSecurity()` in place of `ssl: 'require'` and change nothing else. Done when `npm test`, `npm run lint` and `npm run build` pass; `grep -rnE "ssl: *['\"]require|rejectUnauthorized: *false" lib scripts` prints nothing; `npm run db:seed` loads the company (session pooler) and the sign-in page lists the six people in `npm run dev` (transaction pooler); and a throwaway script in the scratchpad that connects to `DATABASE_ADMIN_URL` with a freshly made self-signed certificate as `ca` (`openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=not-supabase`) fails with a certificate error. If a connection fails with `AUTH_METHOD_REFUSED`, stop and report; do not loosen the setting.

### Sample people

- [X] T015 [P] Write failing tests in `lib/seed/generate.test.ts` for `generateCompany({ size, today })`. Check, for size 150 and a fixed `today`: 6 departments; exactly 150 employees; 2 `hr_admin`; exactly 142 active, 5 onboarding and 3 exited; the six sign-in users from data-model.md with `demo_login_order` 1 to 6 and their labels; Vikram has no manager; Meera has exactly 12 direct reports; Arjun has 8 including Sara and Kabir; Kabir is `onboarding`; no Exited person has reports or a `demo_login_order`; every email is unique and ends in `@peoplehub.example`; no one is their own manager and the tree has no loops; 4 leave types (Annual 18, Sick 10, Casual 6, Unpaid with no allowance); exactly 891 allocations (3 paid types × 150 for 2026, plus × 147 for 2027); exactly 20 leave requests; 8 template tasks with no employee; 8 checklist tasks for each onboarding person; 1 policy document; an empty activity log; and two calls with the same inputs return deeply equal data. For size 500: exactly 500 employees, 492 active, 5 onboarding, 3 exited, and the same six sign-in users. Run `npm test` and confirm they fail.
- [X] T016 Create `lib/seed/holidays.ts` and `lib/seed/generate.ts` to make T015 pass. `generate.ts` is pure: a small seeded random generator (mulberry32 with a fixed seed), fixed name lists, ids derived from a hash of a stable key (formatted as UUIDs), and dates worked out from `today`. It returns one object with an array per table, shaped like the table columns. Add exactly 20 leave requests in mixed statuses that break no rule (no overlaps, never decided by the person who asked, a comment on every rejection). `holidays.ts` exports the 2026 and 2027 lists; for now include only the fixed-date holidays (26 January, 15 August, 2 October, 25 December) and leave a clear `TODO(T040)` for the moveable ones.
- [X] T017 Create `scripts/seed.ts`, basic version: build the company with `generateCompany` (size 150, today from `todayInZone('Asia/Kolkata', new Date())`), then in ONE transaction `truncate` all 9 tables (`restart identity cascade`) and insert every array in dependency order (departments, employees without managers then managers set, leave types, allocations, requests, holidays, onboarding tasks, policy). Print one line per table with its row count. Use `DATABASE_ADMIN_URL`, with `ssl: 'require'` on the `postgres` client. This basic version has no safety checks yet (T041 adds them), so run it only against the dev database. Run `npm run db:seed`. Done when the dev database holds the sample company.

### Permission rule and guard

- [X] T018 [P] [Rule] Write failing tests in `lib/domain/session-token.test.ts` for `signSession(employeeId, secret)` and `verifySession(token, secret)`: a signed token verifies and returns the id; a changed id, a changed signature, a wrong secret, an empty string, a missing part and a wrong version prefix all return `null`. Run `npm test` and confirm they fail.
- [X] T019 [Rule] Create `lib/domain/session-token.ts` to make T018 pass, as research.md section 1 describes: format `v1.<employee id>.<signature>`, HMAC-SHA256 from `node:crypto`, base64url signature, constant-time comparison with `timingSafeEqual`. Pure: the secret is a parameter.
- [X] T020 [P] [Rule] Write failing tests in `lib/domain/permissions.test.ts` and `lib/domain/sections.test.ts`. For `can(user, 'section.view', { kind: 'section', section })`: every cell of the `section.view` table in contracts/permissions.md (8 sections × 3 roles), written as one data table run with `it.each`; an Employee with status `onboarding` may view `onboarding` and an `active` one may not; an Exited user of each role is refused every section; an unknown action is refused. For `visibleSections(user)`: it returns the sections in contract order for Priya (8), Arjun (6), Sara (4) and Kabir (5). Run `npm test` and confirm they fail.
- [X] T021 [Rule] Create `lib/domain/permissions.ts` and `lib/domain/sections.ts` to make T020 pass. `can()` is pure and follows the order of checks in contracts/permissions.md: Exited → no; unknown action → no; then the rule. Implement only `section.view` now; every other action returns `false` until T033. `sections.ts` exports `SECTIONS` (id, label, href, phase text from contracts/routes.md, in contract order) and `visibleSections(user)`, which filters `SECTIONS` with `can()`. No other list of who-sees-what may exist.
- [X] T022 [Rule] Create `lib/data/employees.ts` with the two grant-free reads research.md section 3 allows: `listDemoUsers()` returns `id`, `fullName`, `role`, `status` and `demoLoginNote` for rows with a `demo_login_order` and a status that is not `exited`, in that order; `getSessionUser(id)` returns a `CurrentUser` or `null`, by primary key. Both import `server-only`. Add a comment that these two and the database ping are the only functions that take no grant. First, make the client in `lib/data/db.ts` start on first use, test first: write `lib/data/db.test.ts` (with `DATABASE_URL` unset and the module freshly loaded, `import('@/lib/data/db')` does not throw, and using `sql` as a query tag throws the `getConfig()` error that names `DATABASE_URL`), watch it fail, then change `db.ts` so nothing calls `getConfig()` or `postgres()` when the file is imported. Keep the export name `sql` and its type (for example a `Proxy` that creates the client the first time `sql` is called or one of its properties is read, then passes everything through), and keep the options and the `globalThis` reuse from T014.
- [X] T023 [Rule] Create `lib/auth/session.ts` (imports `server-only`): `readSessionEmployeeId()` reads the `ph_session` cookie and verifies it with `verifySession`; `setSession(employeeId)` sets the cookie with `httpOnly`, `secure` in production, `sameSite: 'lax'`, `path: '/'` and no `maxAge` or `expires`; `clearSession()` deletes it. `cookies()` is async in Next.js 16.
- [X] T023a [Rule] Write `lib/auth/session.test.ts` for the code T023 made. The code exists, so these tests must pass as written; do not change `lib/auth/session.ts`. Mock `next/headers` so `cookies()` returns a fake store that records `get`, `set` and `delete`, and mock `@/lib/config` to give a fixed `SESSION_SECRET`. Test: `setSession(id)` sets exactly one cookie named `ph_session`, whose value `verifySession` turns back into the id, with options exactly `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `secure: false`, and no `maxAge` or `expires`; with `NODE_ENV` set to `production`, `secure` is `true`; `readSessionEmployeeId()` returns the id for a good token, and `null` for a changed token and for no cookie; `clearSession()` deletes `ph_session`. To show the tests can fail: in a scratchpad copy or a change you undo at once, flip `httpOnly` to `false`, then `sameSite` to `'none'`, and report that the test fails each time. Also correct the comment above `UUID_PATTERN` in `lib/domain/sign-in.ts`: it must say that sign-in accepts any well-formed UUID, whatever made it, and must not say that seed ids have no version or variant bits (they do). Leave the pattern as it is. Done when `npm test` passes and `git diff lib/auth/session.ts` is empty.
- [X] T024 [Rule] Write failing tests for the guard before writing it. In `lib/auth/guard.test.ts`, use `vi.mock` for `@/lib/auth/session`, `@/lib/data/employees` and `next/navigation` (make `redirect` throw a marker error), and mock React's `cache` to return the function unchanged. Test: `getCurrentUser()` returns `null` with no cookie, with an id that has no employee, and for an Exited employee, and returns the person otherwise; `requireUser()` calls `redirect('/sign-in')` when there is no user; `authorize()` returns `ok: false` when `can()` refuses (Sara asking for `section.view` of `activity_log`) and `ok: true` with a grant when it allows (Priya, same section); `assertGrant()` throws for a grant of another action and passes for the right one. Also create `lib/auth/grant.type-test.ts`, checked by `tsc` only (not by Vitest): import the `Grant` type and assign a hand-made object `{ user, action: 'section.view' }` to a `Grant` variable, on the line after `// @ts-expect-error A grant can only be made in guard.ts`. Run `npm test` and confirm it fails.
- [X] T025 [Rule] Create `lib/auth/guard.ts` (imports `server-only`) as research.md section 3 describes, to make T024 pass. `getCurrentUser()`: wrapped in React `cache()`; reads the session id, loads the person with `getSessionUser`, and returns `null` if there is no cookie, no such person, or the person is Exited. `requireUser()`: returns the user or calls `redirect('/sign-in')`. `authorize(action, target)`: calls `requireUser()`, then `can()`, and returns `{ ok: true, user, grant }` or `{ ok: false, user }`. `Grant` is a branded type (a `unique symbol` field) that only this file can create; it carries `user` and `action`. Export `assertGrant(grant, ...allowedActions)`, which throws if the grant's action is not in the list. This is the only file that calls `can()` to decide access. Do not export the brand symbol. Done when `npm test` passes, including `tsc --noEmit` over `lib/auth/grant.type-test.ts`.

### Shared screens

- [X] T026 Create the shared screens with Astryx components and the exact text in contracts/routes.md: `components/no-access.tsx` ("You don't have access to this" and a "Go to Home" link to `/`); `components/placeholder.tsx` (a title and one line of phase text); `app/not-found.tsx` ("Page not found" and "Go to Home"); `app/global-error.tsx` ("Something went wrong" and a "Try again" button); and `components/reload-on-restore.tsx`, a client component that reloads the page when a `pageshow` event has `persisted === true`. Done when `npm run build` passes.

**Checkpoint**: `npm test`, `npm run lint` and `npm run build` pass, and the database holds the sample company.

---

## Phase 3: User Story 1 - Sign in as a sample user and see my role's home (Priority: P1) 🎯 MVP

**Goal**: Anyone can pick one of six sample people and see the shell and menu for that person's role.

**Independent Test**: Run `npm run dev`. Sign in as Priya, Arjun, Sara and Kabir in turn and check the name, role and menu each time (quickstart.md section 4).

- [X] T027 [Rule] [US1] Create `app/sign-in/actions.ts` with two server actions. `signIn(formData)`: read `employeeId`; load the six with `listDemoUsers()` and pass both to `checkSignIn`; when it refuses, `redirect('/sign-in?error=cant_sign_in')`; otherwise `setSession(id)` and `redirect('/')`. `switchUser()`: `clearSession()` then `redirect('/sign-in')`. Each action is a plain form post.
- [X] T028 [US1] Create the sign-in page from contracts/routes.md ("The sign-in page"): `app/sign-in/page.tsx` (server component; calls `listDemoUsers()`), `components/sign-in/sign-in-list.tsx` and `components/sign-in/sign-in-entry.tsx`. Show the heading, the demo notice, and one form per person with a button "Sign in as <first name>, <role label>" (labels: "HR Admin", "Manager", "Employee") and the person's note. Each form posts to `signIn` with a hidden `employeeId`. Show "That person can't sign in." when `?error=cant_sign_in` is present, and the empty state when the list is empty. Add `app/sign-in/loading.tsx` (skeleton in the list's shape) and `app/sign-in/error.tsx` ("We can't load the sample users. Try again." with a retry button). `searchParams` is a Promise in Next.js 16.
- [X] T029 [US1] Create the signed-in shell: `app/(app)/layout.tsx` calls `requireUser()` and renders `components/shell/shell.tsx` with the app name "PeopleHub", the person's full name and role label, the menu from `visibleSections(user)` (each item links to its `href`), and a "Switch user" button that posts a form to `switchUser`. Include `<ReloadOnRestore />`. Add `app/(app)/loading.tsx` and `app/(app)/error.tsx` ("Something went wrong" with "Try again"). The menu must come only from `visibleSections`; do not write a second list.
- [X] T030 [US1] Create the eight section pages under `app/(app)/`: `page.tsx` (Home), `people/page.tsx`, `my-leave/page.tsx`, `approvals/page.tsx`, `leave-settings/page.tsx`, `onboarding/page.tsx`, `activity-log/page.tsx` and `assistant/page.tsx`. Each one starts with `const gate = await authorize('section.view', { kind: 'section', section: '<id>' })`, returns `<NoAccess />` when `gate.ok` is false, and otherwise returns `<Placeholder />` with that section's title and phase text from `SECTIONS`. Remove the scaffold's `app/page.tsx` so `/` is served by `app/(app)/page.tsx`.
- [X] T031 [US1] Check the story in a browser (`npm run dev`, with `chrome-devtools-axi` if available). Tick quickstart.md section 4 for "Before signing in", Priya, Arjun (menu only), Sara (menu only), Vikram, Kabir (menu only) and Meera: scenarios US1-1 to US1-7. Fix what fails. Report each line as pass or fail. (Run in batch 10: every line passed except "a signed-out visitor at an unknown address is sent to the sign-in list". T034 builds that. Check that one line again after T034, then tick this task.)

**Checkpoint**: Each of the six people can sign in, sees their own name, role and menu, and can switch user.

---

## Phase 4: User Story 2 - Only allowed actions, checked every time (Priority: P1)

**Goal**: `can()` covers every cell of the PRD §5 table, and no page, action or route can skip the guard.

**Independent Test**: `npm test` is green, including the matrix, the completeness test and the guard coverage test. Signed in as Sara, typing `/activity-log` shows "You don't have access to this".

- [X] T032 [P] [Rule] [US2] Extend `lib/domain/permissions.test.ts` with failing tests for the other 11 actions in contracts/permissions.md. Write the "Actions" table as one data table: a row per action, role and relation (self, direct report, indirect report, someone else, or none) with the expected answer, run with `it.each`. Add every named case under "Required tests": a manager and a non-report; a manager and an indirect report; an employee and someone else's balances; self-approval as HR Admin, Manager and Employee; an Exited user of each role refused for every action in `ACTIONS`; the manager with no manager (may approve a direct report, may not approve their own request, an HR Admin may); the four `onboarding.complete_task` rules in order. Add a completeness test: for every action in `ACTIONS` and every role, the data table has at least one row. Run `npm test` and confirm the new tests fail.
- [X] T033 [Rule] [US2] Complete `can()` in `lib/domain/permissions.ts` to make T032 pass, exactly as contracts/permissions.md says. Self-approval is refused before the role is checked. "Direct report" is `target.managerId === user.id`; never look anything up. Keep the function pure. Done when `npm test` is green.
- [X] T034 [Rule] [US2] Create `app/(app)/[...rest]/page.tsx`: call `requireUser()`, then `notFound()`. A signed-out visitor to an unknown address goes to `/sign-in`; a signed-in one sees "Page not found".
- [X] T035 [P] [Rule] [US2] Create `tests/guard-coverage.test.ts`. It reads every `page.tsx`, `route.ts` and `actions.ts` under `app/` from disk and fails, naming the file, if the file contains neither `authorize(` nor `requireUser(` and is not on the public list: `app/sign-in/page.tsx`, `app/sign-in/actions.ts`, `app/api/status/route.ts`. It also checks that every entry in `SECTIONS` has a page file at its `href` (the file is `app/(app)` + `href` + `/page.tsx`, so `/` is `app/(app)/page.tsx` and `/people` is `app/(app)/people/page.tsx`) and that the file calls `authorize('section.view'` with that section's id. Done when `npm test` is green.
- [X] T036 [P] [US2] Create `tests/no-public-env.test.ts`: it scans the repo's source files (not `node_modules`, `.next`, `specs`, `.specify` or `.claude`) and fails if the text `NEXT_PUBLIC_` appears. It also fails if any file under `components/` or any file containing `"use client"` imports from `@/lib/data` or `@/lib/auth`.
- [X] T037 [US2] Check the story in a browser. As Arjun, Sara and Kabir, type every address their role may not open (quickstart.md section 4) and confirm each shows "You don't have access to this" with a link home, with no crash and no blank page (US2-1, SC-004). Check the Back button after a switch, and the two-browser case. Do the Back-button check on a production build (`npm run build && npm start`), because it relies on how Next clears its in-page cache, and confirm there that a signed-in page's `Cache-Control` header contains `no-store`. Then do quickstart.md section 6: set Sara to `exited` in the database while she is signed in, reload, and confirm she is sent to the sign-in list and is no longer on it (FR-012). Run `npm run db:seed` to restore the data. Report each line as pass or fail.

**Checkpoint**: Every §5 cell has a passing test, and every address refuses the wrong role with a plain message.

---

## Phase 5: User Story 3 - A realistic sample company, loaded with one command (Priority: P2)

**Goal**: The seed is safe to run anywhere, checks its own data, and gives the same result every time.

**Independent Test**: Run `npm run db:seed -- --dry-run` twice and compare the checksums. Run `npm run db:check`.

- [X] T038 [P] [US3] Write failing tests in `lib/seed/validate.test.ts` for `validateCompany(company)`, which returns a list of problems (empty when all is well). Start from a valid generated company and break one thing per test: a duplicate email in different letter case; a reporting loop; a missing sign-in user; a `demo_login_order` on an Exited person; fewer than 12 reports for Meera; two overlapping leave requests for one person; a request decided by the person who asked; approved days above the allowance; a field named like salary or a government ID. Each must produce a problem. Run `npm test` and confirm they fail.
- [X] T039 [US3] Create `lib/seed/validate.ts` to make T038 pass. Pure. Add a test that `generateCompany` output for sizes 150 and 500 has no problems.
- [X] T040 [US3] Fill in the moveable Indian public holidays for 2026 and 2027 in `lib/seed/holidays.ts` (about 15 a year). Take the dates from an official source, such as the Government of India's published holiday lists, and put the source and the date you checked it in a comment at the top of the file. Do not write dates from memory. If no official 2027 list can be found, stop and ask the owner. Add a test in `lib/seed/generate.test.ts` that 26 January is a holiday in both years and that no date repeats.
- [X] T041 [US3] Finish `scripts/seed.ts` to match contracts/seed.md in full. Options: `--size`, `--today` and `--dry-run`. Before writing anything, print the target host and project ref (the project ref is the part after `postgres.` in the user name), never the password. Refuse with exit code 2 unless `DATABASE_ADMIN_URL` and `DATABASE_URL` both have a project ref and the two are equal. Stop with exit code 2 if the newest `version` in `supabase_migrations.schema_migrations` is not the timestamp prefix of the newest file in `supabase/migrations/`. Run `validateCompany` and write nothing if it reports a problem (exit code 1). Print the row count per table, the line "Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1", a SHA-256 checksum of the generated data, and the time taken. A database error rolls back and exits with code 3. Also remove what only served a second database (this replaces those parts of T003, T004 and T007): in `package.json`, delete the `db:migrate:live` and `db:seed:live` scripts and make `db:migrate` run `bash scripts/db-migrate.sh`; in `scripts/db-migrate.sh`, take no argument, always read `DATABASE_ADMIN_URL` from `.env.local`, print `Target: <host>`, and add `sslmode=verify-full` and `sslrootcert=supabase/prod-ca-2021.crt` as query parameters to the address it gives the Supabase CLI (keep any parameters the address already has), so the CLI also checks the server's certificate (T014a); in `.env.example`, delete the two `LIVE_*` lines and their comment, and change "for the dev project" to "for the project". Done when `grep -rn -i "live" package.json scripts/db-migrate.sh .env.example` prints nothing, and `bash scripts/db-migrate.sh`, run on a scratchpad copy with no `.env.local`, says `DATABASE_ADMIN_URL` is empty and exits 1, and `npm run db:migrate` still runs without an error against the database (there is nothing new to apply). If the CLI refuses the two parameters, stop and report; do not remove them.
- [X] T042 [P] [US3] Create `scripts/db-check.ts` as contracts/seed.md ("`db:check`") describes. Connect with `DATABASE_ADMIN_URL` and `...connectionSecurity()` (T014a). Inside one transaction that is always rolled back, try each bad change listed there and expect the database to refuse it. Also confirm the `public` schema has exactly the 9 tables, that no column name contains `balance`, `used` or `remaining`, and the lockdown from T013: row level security is on for all 9 tables; `has_table_privilege` is false for `anon`, `authenticated` and `service_role` on each; `has_sequence_privilege` is false for `anon` and `authenticated` on every sequence in `public`; `has_function_privilege` is false for `anon` and `authenticated` on every function in `public` (there are none in this phase); and T013's `pg_default_acl` count is `0`. Print one pass or fail line per check and exit 1 on any failure.
- [X] T043 [US3] Run `npm run db:seed -- --dry-run` twice and confirm the checksums match. Run `npm run db:seed` twice and confirm it prints the target first, the counts match, and the run takes under 2 minutes. Then, for one run, set `DATABASE_URL` in the shell to an address with a different project ref (`DATABASE_URL='postgresql://postgres.wrongref:x@localhost:6543/postgres' npm run db:seed -- --dry-run`) and confirm it refuses with exit code 2 and connects to nothing. Run `npm run db:check`. Tick quickstart.md section 5 (US3-1, US3-2, US3-3, SC-005). Report each line as pass or fail.

**Checkpoint**: One command loads the same clean company every time, and the database refuses bad data.

---

## Phase 6: User Story 4 - Know which version is live (Priority: P3)

**Goal**: A public address shows the running version and whether the app can reach its data.

**Independent Test**: Open `/api/status` with a good and a wrong `DATABASE_URL`.

- [X] T044 [US4] Create `lib/data/status.ts` with `pingDatabase()`: run `select 1` with a 3-second limit; return `true` or `false`; on failure write the error to the server log and never return it. It takes no grant (it is on the fixed list in research.md section 3). Create `app/api/status/route.ts` to match contracts/status.md exactly: `export const dynamic = 'force-dynamic'`; a `GET` that returns only `version` (from `getVersion()`) and `status`; 200 with `healthy`, 503 with `cant_reach_data`; header `Cache-Control: no-store`; no cookies.
- [X] T045 [P] [US4] Write `app/api/status/route.test.ts`: mock `@/lib/data/status` and `@/lib/config`; check that the body has exactly the two keys `version` and `status` in both cases, the status codes are 200 and 503, and the `Cache-Control` header is `no-store`.
- [X] T046 [US4] Check quickstart.md section 7: `/api/status` shows `{"version":"dev","status":"healthy"}`; with a wrong `DATABASE_URL` it shows `cant_reach_data` with status 503, and the sign-in page shows "We can't load the sample users. Try again." (US4-1, US4-2). Report each line as pass or fail.

**Checkpoint**: The status address tells the truth in both cases and shows nothing else.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Speed, wording, UI and security checks, then the live deploy.

- [x] T047 Create `scripts/measure.ts` as research.md section 9 describes: option `--url` (default `http://localhost:3000`); for each of the six sign-in users, make the `ph_session` cookie with `signSession(id, secret)`, taking the ids from `generateCompany({ size: 150, today })` (the same ids every run) and the secret from `SESSION_SECRET` (Render uses the same value, so it also works for the live URL; if a signed-in address answers with a redirect to `/sign-in`, stop with a message that says the secret does not match the site's); do not post the sign-in form, because server action ids change with each build; then load every address in contracts/routes.md five times; print the median and slowest time per address; exit 1 if any time is 2 seconds or more. Then seed 500 people (`npm run db:seed -- --size 500`), run `npm run build && npm start`, run `npm run measure`, and reseed 150 (quickstart.md section 8, SC-006).
- [x] T048 [P] Plain-language pass with the `plain-language` skill on every screen text, error and empty state in `app/` and `components/`. The text must still match contracts/routes.md; if a better wording is found, change the contract and the screen together and say so in the report.
- [x] T049 [P] UI review with the `better-interface` skill on the sign-in page, the shell, a placeholder page, the "no access" page and "Page not found": loading, empty and error states; keyboard use and focus order; WCAG 2.2 AA contrast and labels; Astryx components only. Fix what it finds.
- [x] T049a Make the three text changes from the T049 review, exactly as contracts/routes.md now says. (1) In `app/sign-in/page.tsx`, the refusal reads "That person can't sign in. Choose someone else." (this replaces the text in T028). (2) Tab titles: in `app/layout.tsx` set `metadata.title` to `{ template: '%s · PeopleHub', default: 'PeopleHub' }`; export `metadata` with `title: 'Sign in'` from `app/sign-in/page.tsx`, with `title: 'Page not found'` from `app/not-found.tsx` and also from `app/(app)/[...rest]/page.tsx` (Next ignores the `not-found.tsx` title when the catch-all page calls `notFound()`; in that file add only the line `export const metadata = { title: "Page not found" }` and change nothing in its `requireUser()` and `notFound()` calls), and with the section's own `label` from `SECTIONS` (do not type the label again) from each of the eight section pages under `app/(app)/`. Add only the `metadata` export to those pages; do not touch their `authorize` call. Leave `app/global-error.tsx` titled "PeopleHub". (3) In `app/sign-in/loading.tsx` and `app/(app)/loading.tsx`, add the text "Loading" inside Astryx's `VisuallyHidden` (look it up with `npx astryx component VisuallyHidden`) as a block element with `role="status"`. Done when `npm test`, `npm run lint` and `npm run build` pass; `grep -rn "can't sign in" app components` prints one line and it ends with "Choose someone else."; and on a production build the browser tab shows "Sign in · PeopleHub" on `/sign-in`, "<section title> · PeopleHub" on each of the eight section addresses as Priya, and "Page not found · PeopleHub" on `/nothing-here` as Priya; and both loading files show "Loading" in the accessibility tree or, where the loading screen cannot be caught in a browser, in the code. If the unknown address still does not show that title, stop and report.
- [x] T050 [Rule] Permission review with the `security-review` skill, on Opus or Fable: every page, action and route passes the guard; the session cookie cannot be forged or reused for another person; no secret or server-only module reaches the browser bundle (search the `.next/static` output for `DATABASE_URL`, `SESSION_SECRET` and `postgres`); the Supabase Data API can read none of the 9 tables. Fix what it finds, tests first.
- [x] T051 [Rule] Run the `code-review` skill, then the `simplify` skill, over all code in this feature, on Opus or Fable (never a weaker model than the one that wrote the code). Fix real problems; changes to `[Rule]` code stay test-first. Report one line per finding: what it was and what changed.
- [x] T052 Confirm Principle V holds for this phase: search `app/` and `lib/data/` for `insert`, `update` and `delete` statements and confirm there are none outside `scripts/`. Phase 1 has no write path, so no activity log row is due. Report the result in one line.
- [x] T053 Run `npm test` (type checking and tests), `npm run lint`, `npm run build` and `npm run db:check`, then every section of quickstart.md from 2 to 8 on the local app. Report each box as pass or fail.
- [ ] T054 (owner) Deploy, following quickstart.md section 9: create the Render service from `render.yaml` and set `DATABASE_URL` and `SESSION_SECRET` there to the same values as `.env.local`; run `npm run db:migrate` and `npm run db:seed`. The owner decides when to merge into `develop` and ship `release/0.1.0` (see "Open Points" in plan.md).
- [x] T055 After the deploy, check the live site: `/api/status` shows the shipped commit within a minute (SC-007); repeat quickstart.md section 4 on the live URL; run `npm run measure -- --url <live URL>` on a warm app. Report each line as pass or fail.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: starts at once. T008 is an owner step and blocks T012, T013 and T017.
- **Foundational (Phase 2)**: needs Setup. Blocks every story.
- **US1 (Phase 3)**: needs Foundational.
- **US2 (Phase 4)**: needs Foundational. T035 and T037 also need US1's pages (T030).
- **US3 (Phase 5)**: needs Foundational only. Can run beside US1 and US2.
- **US4 (Phase 6)**: needs Foundational only. Can run beside the others.
- **Polish (Phase 7)**: needs all four stories.

### Order inside the phases

- Setup: T001 → T002 → T003, then T004 to T007 in parallel, then T008.
- Foundational: T009 first, then T010 → T011. Then three lines in parallel: data (T012 → T013 → T014),
  sample people (T015 → T016 → T017, where T017 also needs T013, T014 and T011), and rules
  (T018 → T019; T020 → T021). Then T022 → T023 → T024 → T025 (T025 needs T014, T019, T021).
  T026 can run any time after T002. T014a needs T014 and T017, and comes before T042.
  T023a needs T023.
- US1: T027 (needs T011) → T028 → T029 → T030 → T031.
- US2: T032 → T033. T034, T035 and T036 in parallel after T030. T037 last.
- US3: T038 → T039; T040; then T041 (needs T039 and T040); T042 in parallel; T043 last.
- US4: T044 → T045 → T046.

### Test-first pairs (the test task must fail before its partner starts)

T010 → T011 · T015 → T016 · T018 → T019 · T020 → T021 · T024 → T025 · T032 → T033 · T038 → T039

### `[Rule]` tasks (Opus)

T005, T010, T011, T013, T018, T019, T020, T021, T022, T023, T023a, T024, T025, T027, T032, T033, T034, T035, T050, T051

---

## Parallel Example: Foundational

```bash
# After T009, start these together (different files):
Task: "T012 Write the migration in supabase/migrations/"
Task: "T015 Write failing seed generator tests in lib/seed/generate.test.ts"
Task: "T018 [Rule] Write failing session token tests in lib/domain/session-token.test.ts"
Task: "T020 [Rule] Write failing section.view tests in lib/domain/permissions.test.ts"
```

## Parallel Example: after User Story 1

```bash
Task: "T032 [Rule] Write failing §5 matrix tests in lib/domain/permissions.test.ts"
Task: "T038 Write failing validateCompany tests in lib/seed/validate.test.ts"
Task: "T044 Create the status address in app/api/status/route.ts"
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
2. US3: seed safety, so the shared database can be loaded.
3. US4: the status address, which Render needs as its health check.
4. Polish, then the owner deploys (T054) and the live checks run (T055).

Phase 1 of the PRD is done when T055 passes on the live URL.

---

## Requirement coverage

| Requirement | Tasks | Check |
|---|---|---|
| FR-001 Sign-in list | T022, T028, T031 | test + browser |
| FR-002 Six people | T015, T016, T028, T031 | test + browser |
| FR-003 No password | T010, T011, T027, T031 | test + browser |
| FR-004 Switch user | T027, T029, T031 | browser |
| FR-005 Demo notice | T028, T031 | browser |
| FR-006 Name and role | T029, T031, T049a | browser |
| FR-007 Menu by role | T020, T021, T029 | test |
| FR-008 Placeholders | T026, T030 | browser |
| FR-009 One server-side check | T024, T025, T030, T035 | test |
| FR-010 §5 table | T032, T033 | test |
| FR-011 No self-approval | T032, T033, T042 | test + database |
| FR-012 Exited has no rights | T010, T011, T020, T024, T025, T032, T037 | test + browser |
| FR-013 Plain refusal | T026, T030, T034, T037 | browser |
| FR-014 Menu from the same rules | T021, T035 | test |
| FR-015 Tests first | T010, T020, T024, T032 | test |
| FR-016 Nine tables | T012, T042 | database |
| FR-017 Data rules | T012, T042 | database |
| FR-018 No stored balances | T012, T042 | database |
| FR-019 One command | T017, T041, T043 | run |
| FR-020 No salary, IDs or real people | T016, T038, T039 | test |
| FR-021 IST dates | T012, T010, T011, T017 | test |
| FR-022 Live URL | T054, T055 | owner + browser |
| FR-023 Status address | T044, T045, T046 | test + browser |
| SC-001 Two clicks | T031 | browser |
| SC-002 Right name, role and menu | T020, T031 | test + browser |
| SC-003 Every §5 cell tested | T032 | test |
| SC-004 No crash on refusal | T035, T037 | test + browser |
| SC-005 Seed under 2 minutes | T041, T043 | run |
| SC-006 Under 2 seconds at 500 | T047, T055 | script |
| SC-007 Version within a minute | T055 | browser |

Also covered, from the constitution rather than a requirement: the table lockdown (T013,
Principle II), no public secrets (T036, T050), the checked database connection (T014a,
Principle II), the session cookie tests (T023a, Principle III), and the pre-release reviews
(T048, T049, T050, T051).

---

## Owner decisions, not tasks

- **Release gate** (plan.md, Open Points 1): resolved by constitution 1.0.1. The release branch
  is checked, merged into `main`, checked on the live URL, and only then tagged.
- **Render free plan sleeps** (Open Points 2): decide before the client demo whether to warm the
  site a minute early or use a paid plan.
- **Who counts as a Manager** (Open Points 4): a question for the phase 2 spec, not this feature.
- **Holiday dates** (Open Points 3): handled by T040. The owner only answers if no official 2027
  list exists.
- **Owner steps**: T008 (database and `.env.local`) and T054 (Render, deploy).

---

## Notes

- 58 tasks: Setup 8, Foundational 20 (with T014a and T023a), US1 5, US2 6, US3 6, US4 3, Polish 10 (with T049a).
- [P] tasks touch different files and have no unfinished dependencies.
- [Rule] tasks run on Opus, in a subagent if needed. Everything else runs on Sonnet.
- (owner) tasks: T008 and T054. The agent stops and asks.
- If something fails twice, stop and explain the cause before changing more.
- Not in scope for this phase: any screen that changes data, the activity log helper, the HR
  assistant, a README, and anything not in spec.md.
