# Doc amendment A4: planner report

Date: 2026-12-04. Approval: `delivery/log.md`, coordinator decision at 2026-12-04 00:00 (Q2 and Q3).
Background: `delivery/batch-06-builder.md`, section 5.

**Done:** the wording is changed in `tasks.md` (T013, T014, T017, T042), `research.md` section 0,
`data-model.md` and `contracts/seed.md`. Nothing else changed. I ticked nothing; the ticks on T014
and T016 in the working copy are the builder's. Nothing committed.

**Not verified:** I did not run the new SQL checks against a database. I may not touch one. The
builder's first run of T013's done-check is the test of my SQL.

**Analyze:** no critical finding. Two findings need action in batch 06 (X1, X2). One needs a
coordinator decision (X3).

Paths are inside `specs/001-foundation/`. `…` stands for text I did not touch.

## 1. The changes

### (a) Encrypted connections: T014 and T017

`tasks.md:69` (T014):

```diff
-… with `prepare: false`, `max: 5` and `connect_timeout: 5`. …
+… with `ssl: 'require'`, `prepare: false`, `max: 5` and `connect_timeout: 5`. …
```

`tasks.md:75` (T017):

```diff
-… Use `DATABASE_ADMIN_URL`. …
+… Use `DATABASE_ADMIN_URL`, with `ssl: 'require'` on the `postgres` client. …
```

### (b) Lockdown: T013 (`tasks.md:68`)

```diff
 … then `alter default privileges in schema public revoke all on tables from anon, authenticated;`.
+Also `revoke all on all sequences in schema public from anon, authenticated;` and `revoke all on all functions in schema public from anon, authenticated;`, the same `alter default privileges in schema public revoke all on … from anon, authenticated;` line for `sequences` and for `functions`, and, for each of the 9 tables, `revoke all on public.<table> from service_role;`.
 Run `npm run db:migrate`. Done when, in the dev database, … shows `true` for all 9 tables,
-and `select has_table_privilege('anon', 'public.employees', 'select')` returns `false`.
+`select has_table_privilege('anon', 'public.employees', 'select')` returns `false`,
+`select has_table_privilege('service_role', 'public.employees', 'select')` returns `false`,
+`select has_sequence_privilege('anon', 'public.activity_log_id_seq', 'usage')` returns `false`, and
+`select count(*) from pg_default_acl d, aclexplode(d.defaclacl) a where d.defaclnamespace = 'public'::regnamespace and pg_get_userbyid(d.defaclrole) = current_user and pg_get_userbyid(a.grantee) in ('anon', 'authenticated')` returns `0`.
```

(The task is one line in the file; it is wrapped here to be readable.)

The last check covers the default rights for tables, sequences and functions in one query: it
counts every default grant in `public` that the migration's own role would give to `anon` or
`authenticated`.

### (c) `db:check`: T042 (`tasks.md:139`)

```diff
-… row level security is on for all 9 tables and `has_table_privilege` is false for `anon` and `authenticated` on each. …
+… row level security is on for all 9 tables; `has_table_privilege` is false for `anon`, `authenticated` and `service_role` on each; `has_sequence_privilege` is false for `anon` and `authenticated` on every sequence in `public`; `has_function_privilege` is false for `anon` and `authenticated` on every function in `public` (there are none in this phase); and T013's `pg_default_acl` count is `0`. …
```

### (d) The descriptions

`research.md` section 0 (`research.md:15-22`):

```diff
 - The app uses `DATABASE_URL`: the pooler in transaction mode, with prepared statements off.
+- Every connection the app and the scripts open asks for an encrypted link (`ssl: 'require'`).
 - Migrations and the seed use `DATABASE_ADMIN_URL`: …
 - Every table has row level security turned on with no policies, and `anon` and `authenticated` have
-  no grants. So the Data API can read nothing, even if a key leaks. The app's own connection owns
-  the tables and is not affected.
+  no grants on the tables, sequences or functions in `public`, now or by default later.
+  `service_role` has no grants on the nine tables. So the Data API can read nothing, even if a key
+  leaks. The app's own connection owns the tables and is not affected.
```

`data-model.md:10-11`:

```diff
-- Row level security is on, with no policies. `anon` and `authenticated` have no grants.
+- Row level security is on, with no policies. `anon`, `authenticated` and `service_role` have no
+  grants.
```

`contracts/seed.md:77-79` (what `db:check` confirms):

```diff
-FR-018). And it confirms the lockdown: row level security is on for all nine tables, and `anon`
-and `authenticated` have no rights on any of them (Principle II).
+FR-018). And it confirms the lockdown: row level security is on for all nine tables; `anon`,
+`authenticated` and `service_role` have no rights on any of them; and `anon` and `authenticated`
+have no rights on any sequence or function in `public`, now or by default later (Principle II).
```

I searched every feature doc for the lockdown and for `ssl`. These were the only places.
`spec.md`, `plan.md`, `quickstart.md` and the other contracts needed no change.

## 2. `/speckit-analyze` checks on the change

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| X1 | Inconsistency | MEDIUM | `tasks.md:69`, `lib/data/db.ts:9`, `scripts/seed.ts:25` | T014 is ticked, but `lib/data/db.ts` has no `ssl` option yet. `scripts/seed.ts` has none either. The lockdown migration on disk has only the old statements | Batch 06 adds them before it closes. Read T014's tick as "old text done" until then |
| X2 | Underspecification | MEDIUM | `tasks.md:139` (T042), `research.md:16` | research.md now says every connection the scripts open asks for an encrypted link. T042 creates `scripts/db-check.ts`, which opens its own connection, and its text does not say `ssl: 'require'`. I was told to change T042 only for the lockdown checks | Add to T042: "Connect with `DATABASE_ADMIN_URL` and `ssl: 'require'`." Not applied. T041 needs nothing: it finishes `scripts/seed.ts`, which T017 already covers |
| X3 | Inconsistency (order) | MEDIUM | `tasks.md:68`, `supabase/migrations/20261203182820_lockdown.sql` | If the lockdown migration has already been applied to dev, editing that file does nothing: Supabase will not run it twice. The log gave consent to apply at 00:00; I cannot see whether it ran | If it has not run: add the new statements to the same file. If it has: the coordinator decides between a third migration and a dev reset. No doc names a third migration, so that would need one more line in T013 |
| X4 | Underspecification | LOW | `tasks.md:68`, `tasks.md:139` | Postgres gives every role the right to run a new function unless that is taken away from "everyone" (`PUBLIC`). The T013 lines take it from `anon` and `authenticated` by name only. Phase 1 has no functions, so nothing is exposed and all checks pass. The first later phase that adds a function will fail T042's function check | No change now. It fails loudly, which is what we want. The phase that adds a function must revoke from `PUBLIC` in its own migration |
| X5 | Underspecification | LOW | `research.md:20-22`, `tasks.md:68` | `service_role` loses its rights on the nine tables only. A table added by a later migration would get Supabase's default rights for `service_role` again. The constitution fixes nine tables, and T042 checks all nine on every run | No change. If a plan ever adds a table, its migration must revoke `service_role` too |
| X6 | Underspecification | LOW | `tasks.md:68` | The default-rights lines, old and new, change defaults only for the role that runs the migration. Supabase's own internal roles keep theirs. The done-check is scoped the same way (`current_user`) | No change. Only our migrations create objects in `public` |

No finding on duplication, ambiguity or placeholders.

| Check | Result |
|---|---|
| Requirements (FR and SC) | 30, all with at least one task (100%) |
| Tasks | 55, each ID used once |
| Coverage of the change | T013 makes it, T042 re-checks it on every `db:check`, T050 reviews it. FR-016 to FR-018 mapping unchanged |
| `[Rule]` tags | T013 is `[Rule]` and stays so. T014, T017 and T042 are untagged, as before; the changes do not move them onto the `[Rule]` list |
| Constitution | Principle II: stronger than before. The "even if a key leaks" sentence now holds for the service key on the nine tables as well. No principle is weakened |
| New dependency, file, route, table, column, screen text | None |
| Critical / High / Medium / Low | 0 / 0 / 3 / 3 |

## 3. Next steps

1. Coordinator: decide X3 (has the lockdown migration run on dev?) and whether to apply X2.
2. Builder, batch 06: add `ssl: 'require'` in `lib/data/db.ts` and `scripts/seed.ts`; add the new
   statements to the lockdown migration (a `[Rule]` task, so on Opus); run T013's four checks.
3. If a check's SQL fails to run, stop and send it back to me. Do not rewrite the check in place.

## Follow-up

X2 is applied (coordinator approved): T042 (`tasks.md:139`) now says "Connect with `DATABASE_ADMIN_URL` and `ssl: 'require'`." right after its first sentence. Nothing else changed, nothing ticked.
