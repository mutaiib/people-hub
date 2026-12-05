# Implementation Plan: Foundation (Phase 1)

**Branch**: `feature/001-foundation` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-foundation/spec.md`
**Planned on**: Claude Fable 5.2 (`claude-fable-5-2`), as the constitution requires.

## Summary

Phase 1 gives PeopleHub a base that later phases can build on safely. Anyone can open the live
URL, sign in as one of six sample people, and see the shell for that person's role. One pure
function, `can()`, decides every permission. One guard is the only door to data. Nine tables hold a
realistic sample company that one command loads. A public status address shows the live version.

The main design choices (details in [research.md](./research.md)):

- A signed cookie holds only the employee id. The server reads the person again on every request.
- `can()` is pure. The caller passes in "whose record" and "who is their manager".
- Data functions demand a grant that only the guard can make, so a route cannot skip the check.
- The menu and the pages use the same rule, so they cannot disagree.
- The app talks to Postgres with a driver, so later phases get real transactions.
- The onboarding template lives in `onboarding_tasks`, so there are still nine tables.

## Technical Context

**Language/Version**: TypeScript 5 in strict mode, on Node.js 22
**Primary Dependencies**: Next.js 16 (App Router), React 19, Astryx (`@astryxdesign/core`,
`@astryxdesign/theme-neutral`, and its peer `@stylexjs/stylex`), Tailwind CSS for spacing and
layout only (Astryx's documented "Next.js + Tailwind" setup), `postgres` (postgres.js). Dev only:
Vitest, `tsx`, Supabase CLI, `@astryxdesign/cli`, ESLint
**Storage**: Supabase Postgres, reached only from server code. Schema through Supabase CLI
migrations in `supabase/migrations/`. One project, `peoplehub-dev`: the laptop and the live site
both use it
**Testing**: Vitest for unit tests (`npm test`); `npm run db:check` for database rules;
`npm run measure` for speed; a browser walkthrough per role ([quickstart.md](./quickstart.md))
**Target Platform**: one Render web service (Node), deploying `main`; modern desktop browsers
**Project Type**: web application: one Next.js app, no separate backend
**Performance Goals**: every page under 2 seconds with 500 employees, on a warm app (SC-006)
**Constraints**: no secret reaches the browser; no `NEXT_PUBLIC_*` variables; every read and write
passes `can()`; nine tables; no stored balances; sample data only
**Scale/Scope**: 10 addresses, 6 sign-in users, about 150 sample employees (500 for the speed test),
9 tables, 12 permission actions

No item is marked NEEDS CLARIFICATION. The spec's Clarifications session settled the open points,
and [research.md](./research.md) settles the technical ones.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before design | After design | How this plan meets it |
|---|---|---|---|
| I. Spec-Driven Development | Pass | Pass | Spec approved and clarified. This plan writes no app code. Every FR and SC is mapped below |
| II. Server-Enforced Permissions | Pass | Pass | One `can()`; one guard; grants required for data; coverage test; no public secrets (research 2, 3, 10) |
| III. Test-First Business Rules | Pass | Pass | `can()`, the menu, the session token and the seed generator are pure and tested first (research 5) |
| IV. Data Integrity by Design | Pass | Pass | No balance column; date-only columns; database checks; copied onboarding tasks; a driver that supports transactions (research 0, 6) |
| V. Every Change Is Audited | Pass | Pass | `activity_log` exists with its final shape. Phase 1 has no screen that changes data, so nothing can skip the log. See the note below |
| VI. Rules as Data | Pass | Pass | Leave types, allocations, holidays, the onboarding template, the policy and the sign-in list are all rows. The time zone is a setting |
| VII. Grounded, Read-Only AI | Pass (not in this phase) | Pass | Only a placeholder page. `policy_documents` is ready for phase 5 |
| VIII. Plain Language, Usable Screens | Pass | Pass | Screen text is fixed in `contracts/routes.md`. Loading, empty and error states are listed. Tasks include a `plain-language` pass and a `better-interface` review |
| IX. Ship Whole Phases | Pass | Pass | This is PRD phase 1, shipped as `release/0.1.0`. Nothing from later phases is half-built |

**Technology constraints**: the stack matches the constitution. Nine tables. Versioned migrations.
Render deploys `main`. Demo sign-in with sample data. Speed is measured.

**Notes for Principle V**: signing in and switching user change a cookie, not data, so they write
no log row (DA-2 lists creates, updates, approvals and task changes). The seed empties the log on
purpose. Phase 2 adds the first write and, with it, the helper that writes the change and its log
row in one transaction.

**Result**: all gates pass, before and after design. No violations to justify.

## Requirement Map

| Requirement | Covered by |
|---|---|
| FR-001, FR-002, FR-005 Sign-in list | `contracts/routes.md` (sign-in page); `employees.demo_login_order` and `demo_login_note` (data-model §2) |
| FR-003 Sign in with no password | research 1; `contracts/routes.md` (actions) |
| FR-004 Switch user | research 1 and 4; `contracts/routes.md` |
| FR-006 Name, role, app name | `contracts/routes.md` (every signed-in page) |
| FR-007 Menu by role | `contracts/permissions.md` (`section.view`); research 3 |
| FR-008 Placeholders | `contracts/routes.md` (placeholder pages) |
| FR-009 One server-side check | research 2 and 3 |
| FR-010 §5 table | `contracts/permissions.md` (actions) |
| FR-011 No self-approval | `contracts/permissions.md`; database check on `leave_requests` (data-model §5) |
| FR-012 Exited has no rights | research 1; `contracts/permissions.md` (order of checks); data-model §2 |
| FR-013 Plain refusal | research 4; `contracts/routes.md` (what a visitor sees) |
| FR-014 Menu from the same rules | research 3; menu test (research 5) |
| FR-015 Tests first, every cell | research 5; `contracts/permissions.md` (required tests) |
| FR-016 Nine kinds of records | data-model §1–§9; `db:check` |
| FR-017 Rules that protect data | data-model §2 and §5; `contracts/seed.md` (`db:check`) |
| FR-018 No stored balances | data-model (rules, §4); `db:check` |
| FR-019 One command | `contracts/seed.md`; research 7 |
| FR-020 No salary, IDs or real people | `contracts/seed.md` (guarantees); data-model §2 |
| FR-021 Calendar dates, IST | research 6; data-model (rules) |
| FR-022 Runs on the live URL | Project Structure (`render.yaml`); quickstart (deploy) |
| FR-023 Status address | `contracts/status.md`; research 8 |
| SC-001 Sign in in 2 clicks | `contracts/routes.md` (one button per person) |
| SC-002 Right name, role, menu | quickstart walkthrough; menu test |
| SC-003 100% of cells tested | research 5 (completeness test) |
| SC-004 No crash on refusal | research 4; quickstart (typed addresses for every role) |
| SC-005 One command, under 2 minutes | research 7; `contracts/seed.md` |
| SC-006 Under 2 seconds at 500 | research 9 (`npm run measure`) |
| SC-007 Version within 1 minute | research 8; `contracts/status.md` |

**PRD IDs carried over from the spec**:

| PRD ID | What phase 1 does | What is left |
|---|---|---|
| ER-1 Required employee fields | `employees` has every field, with a unique work email | The add and edit screens (phase 2) |
| ER-2 Status values and filter | The three statuses exist; `status` is indexed; HR keeps access to Exited records | The directory and its filters (phase 2) |
| ER-4 Manager rules | The database refuses "own manager". The seed checks for loops | Loop and exit rules as tested domain rules (phase 2) |
| LV-5 Approvals | `can()` refuses self-approval and routes no-manager requests to HR. The database refuses self-decision | The approval screens (phase 3) |
| DA-2 Activity log | `activity_log` has its final shape | Log writes (from phase 2) and the log screen (phase 4) |

## Project Structure

### Documentation (this feature)

```text
specs/001-foundation/
├── plan.md              # This file
├── research.md          # Decisions and reasons
├── data-model.md        # Tables, rules, sample data
├── quickstart.md        # Setup, then the walkthrough for six users
├── contracts/
│   ├── permissions.md   # can(): actions, targets, answers, required tests
│   ├── routes.md        # Addresses, who may open them, screen text
│   ├── status.md        # /api/status response
│   └── seed.md          # Seed and database commands
├── checklists/requirements.md
└── tasks.md             # Made by /speckit-tasks, not by this command
```

### Source Code (repository root)

```text
app/
├── layout.tsx                  # Root layout, Astryx provider
├── globals.css
├── not-found.tsx               # "Page not found"
├── global-error.tsx            # "Something went wrong"
├── sign-in/
│   ├── page.tsx                # The six sample users (public)
│   ├── loading.tsx, error.tsx
│   └── actions.ts              # signIn, switchUser
├── api/status/route.ts         # Version and health (public)
└── (app)/                      # Everything that needs a signed-in person
    ├── layout.tsx              # Shell: app name, person, role, menu, Switch user
    ├── loading.tsx, error.tsx
    ├── page.tsx                # Home
    ├── people/page.tsx
    ├── my-leave/page.tsx
    ├── approvals/page.tsx
    ├── leave-settings/page.tsx
    ├── onboarding/page.tsx
    ├── activity-log/page.tsx
    ├── assistant/page.tsx
    └── [...rest]/page.tsx      # Guard, then "Page not found"

components/
├── shell/                      # Shell, menu, person badge, Switch user button
├── sign-in/                    # Sign-in list and entry
├── placeholder.tsx             # "Arrives in phase N"
├── no-access.tsx               # "You don't have access to this"
└── reload-on-restore.tsx       # Reloads a page restored by the Back button

lib/
├── types.ts                    # Role, status, user, action, target types
├── config.ts                   # Reads and checks settings (server only)
├── domain/                     # Pure rules, each with a test file beside it
│   ├── permissions.ts          # can()
│   ├── sections.ts             # Section list, visibleSections()
│   └── session-token.ts        # Sign and verify the cookie value
├── auth/
│   ├── session.ts              # Read, set and clear the cookie
│   └── guard.ts                # authorize(); the only maker of grants
├── data/                       # The only code that touches the database
│   ├── db.ts                   # The postgres client
│   ├── connection-security.ts  # Certificate check and SCRAM-only, for every client
│   ├── employees.ts            # Sign-in list, session lookup
│   └── status.ts               # Database ping
└── seed/
    ├── generate.ts             # Builds the sample company (pure, tested)
    └── holidays.ts             # India holidays for 2026 and 2027

scripts/
├── seed.ts                     # npm run db:seed
├── db-check.ts                 # npm run db:check
└── measure.ts                  # npm run measure

supabase/
├── config.jsonc
├── prod-ca-2021.crt            # Supabase's public root certificate
└── migrations/<timestamp>_foundation.sql

tests/
├── guard-coverage.test.ts      # Every page, action and route calls the guard
└── no-public-env.test.ts       # No NEXT_PUBLIC_ variables

render.yaml                     # One web service, health check /api/status
vitest.config.mts
.env.example                    # Variable names, no values
```

**Structure Decision**: one Next.js app at the repo root. Rules live in `lib/domain/` as pure
functions with tests beside them. `lib/auth/guard.ts` is the one guard. `lib/data/` is the only
place that reaches the database. Later phases add folders under `app/(app)/`, `lib/domain/` and
`lib/data/`; they do not change this layout.

## Complexity Tracking

No constitution violations, so the table is empty. Three points are recorded here so nobody is
surprised later:

- **Nine tables, kept.** The onboarding template shares `onboarding_tasks` (research 6). The
  session needs no table (research 1).
- **Two extra columns on `employees`** mark the sign-in users. They are columns, not a table, and
  they make the sign-in list editable data.
- **No `supabase-js`.** The constitution asks for Supabase Postgres reached from the server; it
  does not name a client. A driver is the only way to meet Principles IV and V (research 0).

## Open Points for the Owner

All four are settled.

1. **Release gate and Render.** Render deploys only `main`, so the live URL can't show a release
   before it merges. The constitution's Gates section now sets the order: test the release
   branch's production build, merge into `main`, run the checks on the live URL, then tag.
2. **Cold starts.** Render's free plan sleeps after 15 idle minutes. The 2-second target is for a
   warm app. Before a demo, open the site a minute early or use a paid plan.
3. **Holiday dates.** The seed uses the official list (see Decisions).
4. **Does a direct report make someone a Manager?** The role decides, not the tree. Since 006
   (Story 10, check 9), choosing an Employee as someone's manager makes them a Manager.

## Decisions

Decisions made during the build that the code still relies on. Each is checked against the code.

- **Database client** (2026-12-04): the app uses Supabase's transaction pooler with prepared
  statements off, at most 5 connections, a 5-second connect limit, a 10-second query limit and
  one query at a time per connection (`lib/data/db.ts`; research 0 and 10). Change these only
  with a new stress test.
- **Encrypted, checked connections** (2026-12-04): every connection checks Supabase's root
  certificate (`supabase/prod-ca-2021.crt`) and signs in only with SCRAM-SHA-256
  (`lib/data/connection-security.ts`). Supabase's "Enforce SSL" setting is on.
- **Client made on first use** (2026-12-04): importing `lib/data/db.ts` reads no settings, so a
  build needs no secrets.
- **One database** (owner, 2026-12-04): one Supabase project serves the laptop and the live site.
  So `db:migrate`, `db:seed` and `db:check` act on live data.
- **Migrations and the live site** (2026-12-04): a migration must work with the code already
  live, or it is applied as part of the release.
- **Lockdown** (2026-12-04): row level security is on for all nine tables. `anon`,
  `authenticated` and `service_role` have no rights on any table, sequence or function in
  `public`, now or later. `PUBLIC` can't run functions either (added by 003). `db:check` proves it.
- **Banned fields** (2026-12-04): the seed's own check refuses any field named like salary,
  Aadhaar, PAN or passport (`lib/seed/validate.ts`; FR-020).
- **HR Admins and their own record** (2026-12-04): an HR Admin may edit and exit their own
  record, and complete an HR or IT task on their own checklist, as PRD §5 allows. They still
  can't approve their own leave.
- **Holidays** (2026-12-04): the gazetted holidays for central-government offices in Delhi, from
  the Department of Personnel and Training, for 2026 and 2027 (`lib/seed/holidays.ts`).
