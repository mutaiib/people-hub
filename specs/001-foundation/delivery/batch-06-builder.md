# Batch 06: builder report (T012, T013, T014, T016, T017)

Date: 2026-12-03. Nothing committed.

**The batch is not finished. The Supabase CLI needs consent before it will apply a migration. I need a decision (question 1). T014 and T016 are done. The files for T012, T013 and T017 are written but have not been run. The dev database is unchanged (no tables).**

## 1. Tasks

| Task | State | Who |
|---|---|---|
| T012 | **Not ticked.** Migration written, not applied | me |
| T013 `[Rule]` | **Not ticked.** Migration written, not applied, done-checks not run | Opus subagent (file only) |
| T014 | Done, ticked | me |
| T016 | Done, ticked. `generate.test.ts` 22 of 22, test unchanged | me |
| T017 | **Not ticked.** `scripts/seed.ts` written and type-checked, never run | me |

## 2. What stopped it

`npm run db:migrate` (target: dev) answered, exit 1:

```
HostedMutationConsentRequiredError: "Confirmation required: Apply 1 migration (target: custom Postgres
(aws-1-ap-southeast-1.pooler.supabase.com:5432)). This run can't ask because it is running in agent mode.
Nothing was changed."  suggestion: "This is an agent run: ask the user before re-running with --yes."
```

I had piped `y` into the command; that did not count. I did **not** use `--yes`, `SUPABASE_YES` or `--agent no`: the gate asks for the user's consent, and I will not answer it myself. A read-only query afterwards shows 0 tables in `public`.

Before the attempt I checked, without printing any value, that `DATABASE_ADMIN_URL` and `DATABASE_URL` both use the dev project's user (`postgres.mbdnavnrexczxvkxghwe`, from `log.md`), and that `.env.local` sets no live URL.

## 3. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M specs/001-foundation/tasks.md          (ticks for T014 and T016 only)
 M specs/001-foundation/delivery/log.md   (not mine)
?? lib/data/db.ts
?? lib/seed/generate.ts
?? lib/seed/holidays.ts
?? scripts/seed.ts
?? supabase/migrations/20261203182555_foundation.sql
?? supabase/migrations/20261203182820_lockdown.sql
?? specs/001-foundation/delivery/batch-06-builder.md   (this report)
```

## 4. Test output

`npm test`: exit 0.

```
 Test Files  6 passed (6)
      Tests  95 passed (95)
```

`npm run lint`: exit 0. `npm run build`: exit 0 (routes `/`, `/_not-found`). All three are green.

Other checks, none needing the tables:

- **Seed data against the schema rules**, in memory, with a scratchpad script (150 people on two dates, 500 on one): unique ids, emails and names; one person with no manager; exit dates match status; leave requests have active requesters, valid dates, no self-decision, decider is the manager, a comment on each rejection; one request per person, so no overlaps; template and checklist rows fit the table check; every onboarding person still has an open task. No problems found. This is not a substitute for the database refusing bad rows.
- **Lockdown file:** 9 `enable row level security`, 9 `revoke all`, 1 `alter default privileges`, and nothing else.
- **`config.jsonc` (log F5):** the CLI got as far as planning "Apply 1 migration" with no config error. Not fully proven until an apply succeeds.

## 5. Questions

1. **Consent to apply to dev (blocks T012, T013, T017).** One apply now runs both migrations, so the tables never sit unlocked. Choices:
   - **A:** the owner runs `npm run db:migrate` in their own terminal and confirms at the prompt.
   - **B:** you tell me the owner consents, and I run `SUPABASE_YES=true npm run db:migrate` (dev only).

   After that I would run T013's two SQL checks, `npm run db:seed`, and tick the three tasks. A side effect of applying both together: there is no "before the lockdown" reading from T013's checks.
2. **No TLS on database connections (planner / T050).** Neither URL in `.env.local` sets `sslmode`, T014 and T017 name no `ssl` option, and `postgres.js` defaults to `ssl: false` (`node_modules/postgres/src/index.js:518`). As written, the app and the seed would not ask for an encrypted connection to Supabase. I did not test what goes over the wire. Fix choices: `ssl: 'require'` in `lib/data/db.ts` and `scripts/seed.ts`, or `?sslmode=require` in the URLs (`.env.example`, Render, T054).
3. **Leftover rights the lockdown does not cover (planner, from the Opus subagent).** I added nothing beyond T013's text.
   - `anon` and `authenticated` keep Supabase's default rights on the sequence `activity_log_id_seq`, and would get `EXECUTE` on any function added later. `db:check` (T042) looks at tables only.
   - `service_role` keeps full rights and skips row level security. `research.md` section 0 says the Data API can read nothing "even if a key leaks"; that holds for the anon key, not the service key. Revoke it too, or narrow the sentence?

Notes, no answer needed: the CLI warns that `--db-url` is deprecated and goes away in version 4. The app's database user must own the tables, or row level security would silently return no rows; T022 and later will show this.

## 6. Deviations from the task text

1. **T012, T013, T017:** their "run" and "done when" steps have not happened (section 2).
2. **Choices the text left open:**
   - T012: `id` columns have no database default (the data model lists none); `activity_log.id` is an identity column; constraints are named.
   - T016: ids are a SHA-256 of a stable key in version-4 UUID shape. The company has one person with no manager (Vikram), five department heads and team leads under them. The 20 requests are one per person. `holidays.ts` exports `HOLIDAYS_2026` and `HOLIDAYS_2027` with the four fixed dates and `TODO(T040)`.
   - T016: names, job titles, task titles, leave reasons and the policy text are made up. The policy follows PRD section 8 (granted 1 January, no carry-forward, manager approves, HR if none) and the leave types.
   - T017: managers are set with one `update` after the employees are inserted.

## 7. Parking-lot ideas

None.

## 7. After consent

Date: 2026-12-04. This section replaces the "not finished" state above. **All five tasks (T012, T013, T014, T016, T017) are done and ticked.** Nothing committed. Only the dev project was touched.

Consent: coordinator's decision in `log.md` (2026-12-04 00:01), dev only. Before applying and before seeding I checked again, without printing values, that both database settings use the dev project's user and that no live URL is set.

### What changed since section 3

| Change | Who |
|---|---|
| `ssl: "require"` added in `lib/data/db.ts` and `scripts/seed.ts` (amended T014, T017) | me |
| New statements added to the unapplied `20261203182820_lockdown.sql` (amended T013). No third migration | Opus subagent (file only) |
| `tasks.md`: ticks for T012, T013, T017 | me |

The lockdown file holds 9 `enable row level security`, 9 table revokes from `anon, authenticated`, 9 from `service_role`, 2 revokes on all sequences and functions, and 3 `alter default privileges`.

### Apply (T012, T013)

`SUPABASE_YES=true npm run db:migrate`, exit 0:

```
Target (dev): aws-1-ap-southeast-1.pooler.supabase.com
Confirmed by SUPABASE_YES: Apply 2 migrations on custom Postgres (...pooler.supabase.com:5432)
Applying migration 20261203182555_foundation.sql...
Applying migration 20261203182820_lockdown.sql...
Finished supabase db push.
```

This also settles log item F5: `db push` works with `supabase/config.jsonc`.

### T013 done-checks (read-only `psql`)

| Check | Expected | Result |
|---|---|---|
| `relrowsecurity` for tables in `public` | `true` for all 9 | `t` on all 9 |
| `anon` select on `employees` | `false` | `f` |
| `service_role` select on `employees` | `false` | `f` |
| `anon` usage on `activity_log_id_seq` | `false` | `f` |
| `pg_default_acl` count for `anon`, `authenticated` | `0` | `0` |

Extra read-only checks: `anon`, `authenticated` and `service_role` have no table right of any kind on any of the 9 tables; no sequence right is left for `anon` or `authenticated`; 0 functions and 0 policies in `public`; `postgres` (the connecting user) owns all 9 tables; no default rights set for all schemas grant to `anon` or `authenticated`. T012: both versions recorded, 4 enums, 23 indexes, no column named like balance, used or remaining.

There is no "before the lockdown" reading, because both migrations applied in one run.

### Seed (T017)

`npm run db:seed`, exit 0, 14 seconds:

```
departments: 6
employees: 150
leave_types: 4
leave_allocations: 891
leave_requests: 20
holidays: 8
onboarding_tasks: 48
activity_log: 0
policy_documents: 1
```

Read back from dev: 142 active, 5 onboarding, 3 exited; one person with no manager; the six sign-in users in order 1 to 6; Arjun has 8 direct reports (Sara and Kabir among them), Meera 12. The database accepted every row under its own rules.

### Gates

`npm test`: exit 0, `Test Files 6 passed (6)`, `Tests 95 passed (95)`. `npm run lint`: exit 0. `npm run build`: exit 0. Test files unchanged.

### Notes and open points

- **For T050:** in `postgres.js`, `ssl: 'require'` encrypts but does not check the server's certificate (`rejectUnauthorized: false`, `node_modules/postgres/src/socket.js:21-22`). That stops eavesdropping, not an impostor server.
- **Not yet exercised:** `lib/data/db.ts` has not connected to the database (nothing imports it yet). T022 is its first real use.
- **Opus subagent's points:** functions added later stay callable through `PUBLIC`, and later tables get `service_role` rights again. These are X4 and X5, which `log.md` records as no change. Its other doubts (default rights on types, rights through role membership, defaults for all schemas) did not show up in the checks above.
- **Uncommitted docs, not mine:** `contracts/seed.md` and `data-model.md` still show changes in `git status` (the A4 wording about `service_role`, sequences and functions). They are not in commit `74f43f7`; include them in the next commit if that was intended.

### Deviations from the amended task text

None. `SUPABASE_YES=true` was set for the one migrate command, as the consent allowed. The earlier choices in section 6 still stand.
