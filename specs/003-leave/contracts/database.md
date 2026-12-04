# Contract: Database lockdown for functions (Phase 3)

**Feature**: `specs/003-leave` | **Date**: 2026-12-04 | **Added in**: Round 3

This closes two findings from 001's code review (`specs/001-foundation/delivery/batch-16-builder.md`,
T051, CR9 and CR9b). It serves Principle II and 001 research section 0: the Data API can reach
nothing, even if a key leaks.

Phase 3 itself creates **no** table, column, index or database function. The one lock it uses,
`pg_advisory_xact_lock`, is built into Postgres and is not in the `public` schema. This migration
only removes rights. It is here so the gap is closed before any later phase adds a function.

## 1. The gap

| Finding | What is wrong today |
|---|---|
| CR9 | Postgres lets **PUBLIC** (every role) run every new function. 001's lockdown took the right from `anon` and `authenticated` by name, but both roles also get it through PUBLIC. So a function added by a later migration could be run through the Data API |
| CR9b | `service_role` still gets rights on tables that a later migration creates in `public` (REFERENCES, TRIGGER, TRUNCATE and MAINTAIN, as measured in batch 01), and it can run a later function through PUBLIC (CR9). 001 took its rights from the nine tables only |

No function exists in `public` today, so nothing is exposed yet.

**Measured in batch 01 (amendment B01)**: on this database `service_role` already gets nothing
on sequences. The one sequence, `activity_log_id_seq`, gives rights to its owner only, and the
migration role's defaults give `service_role` nothing on a new sequence. So the sequence part of
CR9b is already closed here. The table part and CR9 are open, as the review said.

## 2. Decisions

1. **PUBLIC loses the right to run functions**, for functions that exist in `public` and for every
   function the migration role creates later.
2. **The later-functions rule is set for the role, not for the schema.** Postgres adds a
   schema-level default to the global one, so a schema-level line can't take away a right that is
   given globally. `alter default privileges in schema public revoke … from public` would run
   without error and change nothing. The line has no `in schema`.
3. **`service_role` gets nothing in `public`, now or later**: no rights on tables, sequences or
   functions. The app never uses the Data API (001 research section 0), so no key should open
   anything. This makes `service_role` match `anon` and `authenticated`.
4. **No grant is added.** The app connects as the role that owns the tables and runs the
   migrations. An owner keeps its own rights when PUBLIC loses them. "Grant only what the app role
   needs" is therefore nothing today. A later phase that adds a separate app role must grant
   `execute` to it by name, function by function.
5. **Only objects made by the migration role are covered.** Every schema change goes through
   `supabase/migrations/`, so that is all of them. Nobody creates objects in the Supabase
   dashboard.

## 3. The migration

File: `supabase/migrations/<timestamp>_function_lockdown.sql`, made with
`npx supabase migration new function_lockdown`. Its content, and nothing else:

```sql
-- Function lockdown (Principle II; 001 review CR9 and CR9b; 003 contracts/database.md).
-- No Data API role can run a function in public, now or later. PUBLIC loses the right too,
-- because anon and authenticated also get rights through PUBLIC.
-- service_role gets no rights on anything made later in public.
-- The app's own connection owns these objects, so none of this limits it.

-- Functions and procedures that exist now.
revoke execute on all routines in schema public from public;
revoke all on all routines in schema public from anon, authenticated, service_role;

-- Sequences that exist now (001 covered anon and authenticated).
revoke all on all sequences in schema public from service_role;

-- Functions made later by this role. No "in schema": a schema-level line can't remove a right
-- that is given globally.
alter default privileges revoke execute on functions from public;

-- Tables, sequences and functions made later in public by this role.
alter default privileges in schema public revoke all on tables from service_role;
alter default privileges in schema public revoke all on sequences from service_role;
alter default privileges in schema public revoke all on functions from service_role;
```

### Safe with the code already live

There is one database (001 log, A5 and Y1). This migration is safe to apply while the live site
runs phase 1 or phase 2 code, because:

- it creates, changes and drops no table, column, index or function;
- the live code calls no function in `public`. Built-in functions are in `pg_catalog` and are not
  touched;
- the app connects as the owning role, which keeps every right;
- each statement only removes a right from a role the app never uses.

It can be applied before or after the phase 3 code deploys. Order does not matter.

### One effect on other branches

`npm run db:seed` stops with exit code 2 when the newest applied migration is not the newest file
in `supabase/migrations/` (001 `contracts/seed.md`, step 3). After this migration is applied,
`db:seed` and `db:migrate` stop on any branch or worktree that does not have this file. They work
again as soon as the file is on that branch.

## 4. `db:check`: the new lines

`scripts/db-check.ts` runs in one transaction that is always rolled back. Its lockdown part
changes as below. The names in bold are the printed check names, word for word.

**Two lines are widened** to include `service_role`:

| Old name | New name | Change |
|---|---|---|
| anon and authenticated have no rights on any sequence | **anon, authenticated and service_role have no rights on any sequence** | add `service_role` to the role list |
| anon and authenticated have no rights on any function | **anon, authenticated and service_role can run no function in public** | add `service_role` to the role list |

`has_function_privilege` also counts rights a role gets through PUBLIC, so the function line fails
if PUBLIC can run any function in `public`.

**One line is widened** to cover the defaults:

| Old name | New name | Change |
|---|---|---|
| anon and authenticated get no rights on new tables, sequences or functions | **anon, authenticated and service_role get no rights on new tables, sequences or functions** | add `service_role` to the grantee list |

**Three new lines use a probe.** Today `public` has no function, so the function line above passes
with nothing to look at. The probe gives it something. After the shape checks, and inside the same
rolled-back transaction, the script runs:

```sql
create function public.db_check_probe() returns integer language sql as 'select 1';
create table public.db_check_probe_table (id bigint generated always as identity primary key);
```

The table brings its own sequence. Then it reports:

| Name | Passes when |
|---|---|
| **a function made later can't be run by PUBLIC, anon, authenticated or service_role** | `has_function_privilege(role, 'public.db_check_probe()'::regprocedure, 'execute')` is false for each of the three roles, **and** no row of `aclexplode(coalesce(proacl, acldefault('f', proowner)))` for the probe has `grantee = 0` (0 means PUBLIC) |
| **a table made later gives anon, authenticated and service_role no rights** | `has_table_privilege(role, 'public.db_check_probe_table', 'select, insert, update, delete, truncate, references, trigger')` is false for each role |
| **a sequence made later gives anon, authenticated and service_role no rights** | `has_sequence_privilege(role, pg_get_serial_sequence('public.db_check_probe_table', 'id'), 'usage, select, update')` is false for each role |

Rules for the probe:

- It runs after "the public schema has exactly the 9 tables", so the probe table is not counted.
- It is never committed. The whole script still ends with a rollback.
- The script still connects with `DATABASE_ADMIN_URL`, the same role that runs migrations. That is
  what makes the probe a true test of that role's defaults.

## 5. Test first

1. Widen `db:check` (section 4). Run `npm run db:check`. It must **fail** on exactly these three
   names, and pass every other line (amendment B01; it said five before):
   - a function made later can't be run by PUBLIC, anon, authenticated or service_role
   - a table made later gives anon, authenticated and service_role no rights
   - anon, authenticated and service_role get no rights on new tables, sequences or functions
2. Add the migration (section 3) and apply it with `npm run db:migrate`.
3. Run `npm run db:check` again. Every line passes.

If step 1 fails on other names, or passes, stop and report. Do not change the migration to fit.

### Why three, and why the two sequence lines and statements stay (amendment B01)

The first version of this section expected five failures. It guessed that `service_role` had
rights on sequences. Batch 01 measured it: it has none (section 1). So these two lines pass
before the migration, and that is right:

- anon, authenticated and service_role have no rights on any sequence
- a sequence made later gives anon, authenticated and service_role no rights

- **The two lines stay in `db:check`.** They did not fail first, so they are not the test for
  this migration. They are guards: they record a fact that holds, and they fail if it ever stops
  holding (002 did the same with tests that "pass at once, and only record the rule", 002
  amendment B2).
- **The SQL in section 3 stays word for word**, its two sequence statements included. Today they
  change nothing: a `revoke` of a right nobody holds does nothing and gives no error. They stay
  because decision 3 is "`service_role` gets nothing in `public`, now or later", and the
  migration should say all of that itself. Without them, the sequence part would rest on the
  platform's defaults, which no file in this repo sets or records.
- **The three failures are the whole gap**: PUBLIC can run a later function (CR9), and
  `service_role` gets rights on a later table (CR9b). The third name fails because the defaults
  that cause those two are still there.
- After the migration all 17 lines pass, as before.
