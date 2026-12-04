# Research: Foundation (Phase 1)

**Feature**: `specs/001-foundation` | **Date**: 2026-12-03

The constitution fixes the stack, so this file does not compare stacks. It records the decisions the
spec leaves open. Each one has a decision, a reason, and what we turned down.

## 0. Data access and transactions

This decision comes first because the others build on it.

**Decision**: Server code talks to Supabase Postgres with the `postgres` driver (postgres.js), over
Supabase's connection pooler. We do not use `supabase-js` or the Supabase Data API.

- The app uses `DATABASE_URL`: the pooler in transaction mode, with prepared statements off.
  Since phase 2 the app's client also gives up on any query after 10 seconds
  (`query_timeout: 10`; `specs/002-people/research.md` 10, amendment B9, 002 task T069), and
  sends one query at a time on each connection (`max_pipeline: 1`; same section, amendment B10,
  002 task T070), because this pooler hangs on queries sent ahead of their answers.
- Every connection the app and the scripts open is encrypted, and checks the server before it
  sends the password. It checks the server's certificate against Supabase's public root
  certificate, kept in git at `supabase/prod-ca-2021.crt` ("Supabase Root 2021 CA", valid to
  2031), with `rejectUnauthorized: true`. It also sets `require_auth: 'scram-sha-256'`, so it
  never answers a request for a plain or MD5 password. One helper, `connectionSecurity()` in
  `lib/data/connection-security.ts`, gives every client the same settings.
- Why not `ssl: 'require'`: in postgres.js that setting encrypts but does not check the
  certificate, so an impostor server could ask for the password and get it.
- Why not `channel_binding: 'require'`: it works only if the pooler offers SCRAM-SHA-256-PLUS, and
  we have not shown that it does. `require_auth` needs only plain SCRAM. With the certificate
  check it closes the same gap.
- In the Supabase dashboard, "Enforce SSL on incoming connections" is switched on, so the server
  refuses unencrypted connections too.
- Migrations and the seed use `DATABASE_ADMIN_URL`: the pooler in session mode. It lives only on the
  owner's laptop, never on Render.
- There is one database. The laptop and the live site both use it (section 7, Environments).
- Every table has row level security turned on with no policies, and `anon` and `authenticated` have
  no grants on the tables, sequences or functions in `public`, now or by default later.
  `service_role` has no grants on the nine tables. So the Data API can read nothing, even if a key
  leaks. The app's own connection owns the tables and is not affected.

**Why**: Principles IV and V need real transactions: "approve and check the balance in one
transaction" and "write the log row in the same transaction". The Data API cannot hold a transaction
open across steps. A driver can, and the rules stay as tested TypeScript (Principle III).

**Turned down**:
- *`supabase-js` plus database functions for each write.* It moves business rules into SQL, away
  from the tested domain module.
- *An ORM.* One more layer to learn, and nine tables do not need it.

## 1. Demo sign-in session

**Decision**: A signed session cookie that holds only the employee id.

- Format: `v1.<employee id>.<signature>`. The signature is HMAC-SHA256 with `SESSION_SECRET`, made
  with Node's built-in `crypto`. The server compares signatures in constant time.
- Cookie `ph_session`: `HttpOnly`, `Secure` in production, `SameSite=Lax`, `Path=/`, and no expiry
  date. A cookie with no expiry ends when the browser closes.
- The browser cannot change who it is: without the secret, any edited cookie fails the check.
- One cookie per browser means one signed-in person per browser. Two browsers do not affect each
  other.
- On every request the server reads the employee again by id (one primary-key lookup, shared across
  that request). If the person is missing or Exited, the request counts as not signed in and goes to
  `/sign-in`. So an exit takes effect on the very next request (FR-012).
- Sign-in accepts only the six people marked for demo sign-in, and never an Exited person. Typing
  another id into the form is refused. One pure rule, `checkSignIn(employeeId, demoUsers)` in
  `lib/domain/sign-in.ts`, makes that decision, so it can be tested first.
- "Switch user" deletes the cookie and goes to `/sign-in`.

**Why**: The server decides who you are on every request, with no session table. That keeps the nine
tables (constitution) and still refuses exited people at once.

**Turned down**:
- *A sessions table.* It would be a tenth table for no gain here.
- *A plain cookie with the id.* Anyone could type another id and become that person.
- *A session library.* The token is 20 lines of tested code; a package adds risk and no value.

**Known limit**: some browsers restore session cookies when they reopen tabs. This is a demo
sign-in with sample data only (spec, Assumptions), so we accept it.

## 2. `can(user, action, target)`

**Decision**: One pure function in `lib/domain/permissions.ts`. It takes plain values and returns
`true` or `false`. It never touches the database, the clock or the network.

- **The caller supplies the facts.** The target carries the ids the rule needs: whose record it is
  (`employeeId`) and who that person's manager is (`managerId`). "Direct report" is then one
  comparison: `target.managerId === user.id`. The guard loads those two ids before it asks.
- **Order of checks**: (1) an Exited user gets `false` for everything; (2) an unknown action gets
  `false`; (3) the rule for that action decides. Anything not listed is refused.
- **Self-approval** is refused before the role is looked at, so it holds for every role (FR-011).
- The full action list, target shapes and the answer for every role are in
  `contracts/permissions.md`.

**Why**: A pure function can be tested cell by cell against the PRD §5 table, and it cannot be
slow or flaky.

**Turned down**:
- *Letting `can()` look up the manager itself.* It would need the database, so it would stop being
  pure and each test would need data set up.
- *Database row security as the permission system.* Rules would live in SQL policies, split from
  the one function the PRD asks for.

## 3. Enforcement: one guard, and no way around it

**Decision**: One module, `lib/auth/guard.ts`, is the only door to data.

- `authorize(action, target)` reads the session, loads the user, calls `can()`, and returns either
  a **grant** or a refusal. It is the only code that calls `can()` for access decisions.
- **Every page, server action and route handler calls `authorize()` first.** Pages show the
  "no access" screen on a refusal; actions return a "no access" result; route handlers answer 403.
- **Data functions demand a grant.** Every function in `lib/data/` takes a grant as its first
  argument and checks that the grant is for the action it expects. Only `guard.ts` can make a grant
  (TypeScript branded type). So code that skips the guard does not compile, and code that asks for
  the wrong permission fails at once.
- Three functions need no grant, and the list is fixed: the sign-in list (six names, shown before
  sign-in), the session lookup (used by the guard itself), and the database ping (status address).
- **The menu comes from the same rule.** `visibleSections(user)` filters the section list with
  `can(user, 'section.view', …)`. Each section page calls `authorize('section.view', …)` with the
  same section id. There is no second list to drift (FR-014).

**How we stop a new route from skipping it**:
1. The grant type: no grant, no data (compile time).
2. A lint rule: only `lib/data/` may import the database client.
3. A test, `tests/guard-coverage.test.ts`: it scans every `page.tsx`, `route.ts` and `actions.ts`
   under `app/` and fails if a file neither calls `authorize(` nor is on the short public list
   (`/sign-in`, `/api/status`).

**Turned down**:
- *Checking only in a shared layout.* Layouts do not run again on every navigation, so a page could
  render without a check.
- *Checking only in middleware.* It cannot see the target's facts, and it sits far from the data.

## 4. Refused, not found, not signed in, and stale pages

**Decision**:

| Situation | What the person sees |
|---|---|
| Not signed in, any address except `/sign-in` and `/api/status` | Sent to `/sign-in` |
| Signed in, section not allowed (typed address included) | "You don't have access to this" with a "Go to Home" link, inside the normal shell |
| Signed in, address does not exist | "Page not found" with a "Go to Home" link |
| Something breaks while loading | "Something went wrong" with "Try again" |
| The app can't reach its data | The same error screen; the sign-in page shows a banner with "Try again" |

- A catch-all route inside the signed-in area handles unknown addresses. It runs the guard first,
  so a signed-out visitor goes to sign-in and a signed-in one gets "Page not found".
- The "no access" screen is a normal page (status 200), not a real 403. Next.js's `forbidden()`
  would give a real 403, but it is still experimental, so we do not build on it.

**No stale content after a switch**:
- Every signed-in page reads the session cookie, so it is rendered fresh for each request and sent
  with `Cache-Control: no-store`.
- Sign-in and "Switch user" are plain form posts to a server action that sets or deletes the
  session cookie and then redirects. With JavaScript on, the redirect is an in-page navigation,
  not a full page load. Because the action changed a cookie, Next drops every page the browser's
  in-page router had kept, and draws the new page for the new person. (Next's own docs:
  `node_modules/next/dist/docs/app/guides/redirecting.md:83` and
  `node_modules/next/dist/docs/app/glossary.md:51`.) Without JavaScript the form post is a normal
  full page load.
- A small script reloads the page if the browser restores it from its back-forward cache
  (`pageshow` with `persisted`). So Back after a switch shows the new person's page or the sign-in
  list, never the previous person's content.

**Turned down**: *relying on `no-store` alone.* Browsers differ on whether Back honours it.

## 5. Tests

**Decision**: Vitest, run with `npm test`. No database is needed for unit tests.

- **Permission matrix** (`lib/domain/permissions.test.ts`): the §5 table is written as a data
  table: one row per capability, role and relation (self, direct report, someone else), with the
  expected answer. `it.each` runs every row. Named cases cover: a manager and someone who is not
  their report; an employee and someone else; self-approval for all three roles; an Exited user of
  each role; the manager with no manager; an indirect report.
- **Completeness check**: a test fails if any action in the action list has no row for any role.
  So nobody can add an action without tests.
- **Menu** (`lib/domain/sections.test.ts`): the FR-007 table, including the Onboarding rule for an
  employee who is onboarding.
- **Session token**: a changed id, a changed signature, a wrong secret and a malformed value are
  all refused.
- **Seed generator**: counts, the four edge cases, no reporting loops, and the same output for the
  same inputs.
- **Guard coverage** and **no public secrets** (section 3 and section 10).

**Fail first (Principle III)**: for each rule module, the task list puts "write the tests" and "run
them and record the failure" before "write the code". The first commit of each test file goes in
before its implementation.

**Turned down**: *Jest* (slower to set up with TypeScript and ES modules); *browser test suites* in
this phase (the role walkthrough in `quickstart.md` covers the screens).

## 6. Schema

**Decision**: nine tables, as named in PRD §6. Full detail is in `data-model.md`.

- **Types**: ids are `uuid`. Role, status, leave request status and task owner are Postgres enums.
  Days are `numeric(4,1)` so half days fit.
- **Dates**: `date` columns for calendar dates (join date, leave dates, holidays, due dates). They
  have no time and no zone, so they cannot shift by a day. Moments ("done at", "decided at", log
  time) are `timestamptz`. "Today" is worked out in the company time zone, `Asia/Kolkata`, from one
  setting.
- **Rules the database enforces**: unique work email (case-insensitive); nobody is their own
  manager; nobody decides their own leave request; end date not before start date; a rejection has
  a comment.
- **No balance column anywhere.** Allocations hold days granted; requests hold dates. Balances are
  computed later (FR-018).
- **The onboarding template lives in `onboarding_tasks`.** A row with no employee is a template
  row and has a due offset in days. A row with an employee is that person's own copy and has a due
  date. Copies do not point back at the template, so later template edits cannot change them
  (Principle IV). HR can edit template rows as data (Principle VI). No tenth table.
- **Two extra columns on `employees`** mark the six sign-in users: `demo_login_order` and
  `demo_login_note`. So the sign-in list is data too.

**Turned down**:
- *A tenth `onboarding_templates` table.* Cleaner on paper, but the constitution asks for a reason
  to add a table and we do not have one.
- *Template as JSON in `policy_documents`.* It hides structured data inside a text record.
- *`timestamptz` for leave dates.* That is exactly how off-by-one-day bugs happen.

**Left for later phases, on purpose**: reporting loops and "cannot exit someone with reports" (ER-4)
are domain rules for phase 2. The seed already checks its own tree for loops.

## 7. Seed

**Decision**: one command, `npm run db:seed`, written in TypeScript. It works out "today" with a
pure helper, `todayInZone(zone, now)` in `lib/domain/dates.ts`, so the company date never depends
on the server's own time zone.

- **Same result every time**: a fixed random seed drives every choice, and ids are derived from
  fixed names. Dates that must be "recent" are worked out from `--today` (default: today in the
  company time zone). The same command on the same day gives byte-identical data.
- **Wipe then load, in one transaction**: empty all nine tables, insert everything, commit. If
  anything fails, the database rolls back to what it had. The live site never shows half a company.
- **It checks itself before it writes**: counts, unique emails, no reporting loops, all four edge
  cases, the six sign-in users, no leave overlaps, and every request within its allowance.
- **Content**: exactly 150 people (142 Active, 5 Onboarding, 3 Exited) in 6 departments; 2 HR
  admins; holidays and allocations for 2026 and 2027; 8 template tasks plus a checklist for each
  onboarding employee; exactly 20 leave requests (data-model.md has every count); one leave policy; an empty activity log. Emails end in `@peoplehub.example`, a domain
  reserved for examples. No salary, no ID numbers, no real people.
- **Speed**: about 2,500 rows in a few batched inserts. Expect seconds, far under 2 minutes.
- **Safe on the one database**:
  - It always prints the target (host and project ref, never the password) before it writes.
  - It refuses to run against an unexpected project. The expected project is the one the app
    reads: `DATABASE_ADMIN_URL` and `DATABASE_URL` must name the same project. Supabase's pooler
    host is shared between projects, so "same project" means the same project ref in the user
    name (`postgres.<project ref>`).
  - It needs no `--confirm`: the flag would be typed on every run and become a habit.
  - It stops if the database is not on the latest migration
    (`supabase_migrations.schema_migrations`).

**Environments**: one free Supabase project, `peoplehub-dev`. The laptop and the Render site both
use it, so there is one `.env.local` and no second set of settings. No Docker is needed.
Migrations go to it with the Supabase CLI. What follows from sharing it: a seed or a migration
run from the laptop changes what the live site shows at once. That is accepted, because all data
is sample data and the seed restores it with one command.

**Turned down**: *`supabase/seed.sql`* (it only runs with the local Docker setup, and SQL cannot
easily generate 150 linked people); *seeding inside the Render build* (a deploy must never wipe data).

**To verify during the build**: the dates of India's moveable holidays (Holi, Eid, Diwali and
others) for 2026 and 2027 must be copied from an official list, not from memory. Fixed dates are
safe: 26 January, 15 August, 2 October, 25 December.

## 8. Status address

**Decision**: `GET /api/status`, open to everyone. The full contract is in `contracts/status.md`.

- It returns exactly two fields: `version` and `status` (`healthy` or `cant_reach_data`).
- **Version**: Render sets `RENDER_GIT_COMMIT` on every build. We show its first 7 characters, or
  `dev` on a laptop.
- **Database check**: one `select 1` with a 3-second limit. It reads no table. Any error is written
  to the server log and never sent to the visitor.
- Healthy answers 200. "Can't reach data" answers 503, so Render will not switch to a new version
  that cannot reach its data.
- It is never cached. Render uses it as the health check, so SC-007 holds: once Render switches to
  the new version, the address shows it.

**Turned down**: *showing record counts or the data source* (the owner chose "version and health
only" in Clarifications); *always answering 200* (a broken deploy would go live).

## 9. Speed

**Decision**: measure it, with a script, on a production build.

- Load the database with `npm run db:seed -- --size 500`. The live site shows 500 people until
  the next `npm run db:seed`.
- `npm run measure` acts as each of the six users and loads every address five times. It prints
  the median and the slowest time per address and fails if any is 2 seconds or more.
- It does not post the sign-in form: a server action has a hidden id that changes with each build.
  Instead it makes each session cookie itself with `signSession(id, secret)`. The six ids come
  from `generateCompany`, which gives the same ids every time. The secret is `SESSION_SECRET`.
  Render is given the same value as `.env.local`, so the same cookies work on the live URL.
- Run it against a local production build and again against the live URL after deploy.
- Why it will pass: each request makes one primary-key lookup for the session, and the sign-in
  list reads six rows through an index. Indexes on manager, department and status are in place for
  later phases.

**Known limit**: Render's free plan puts the app to sleep after 15 idle minutes, and the first
request after that takes far longer than 2 seconds. We measure a warm app. Before the client demo,
either open the site a minute early or move to a paid plan. Put Render and Supabase in the same
region (Singapore).

## 10. Secrets and settings

**Decision**:

| Variable | Where | What it is |
|---|---|---|
| `DATABASE_URL` | Render, laptop | App connection (pooler, transaction mode). Secret |
| `SESSION_SECRET` | Render, laptop | 32 or more random bytes for signing the cookie. The same value in both places. Secret |
| `COMPANY_TIME_ZONE` | Render, laptop | `Asia/Kolkata`. Not secret |
| `NODE_VERSION` | Render | `22` |
| `RENDER_GIT_COMMIT` | Render (set by Render) | The deployed version |
| `DATABASE_ADMIN_URL` | laptop only | Migrations, seed and `db:check`. Secret |

- No variable starts with `NEXT_PUBLIC_`. A test scans the repo and fails if one appears.
- `lib/config.ts` reads the variables once and stops the app with a clear message if one is
  missing. It imports `server-only`, and so do `lib/data/` and `lib/auth/`, so the build fails if
  browser code ever imports them.
- Secrets on Render are set in the dashboard (`sync: false` in `render.yaml`), never in git.
  `.env*` files are ignored by git; `.env.example` lists names without values.
- The AI key arrives in phase 5.
