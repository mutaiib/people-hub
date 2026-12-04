VERDICT: IN SCOPE

# Batch 06 audit: T012, T013, T014, T016, T017

Date: 2026-12-04. Uncommitted changes only, against `74f43f7`, checked against the amended text of
T013, T014 and T017. I did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch
changes. I did not open or print any `.env*.local` file: a scratchpad script loaded
`DATABASE_ADMIN_URL` from `.env.local` into `psql` without showing it, inside a read-only
transaction that was rolled back.

## Out-of-scope items

None.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `supabase/migrations/20261203182555_foundation.sql` | T012 | 4 enums, 9 tables. Columns, defaults, keys, unique rules, checks and indexes match data-model.md. No extra column; no balance, used or remaining. No row level security or grants |
| `supabase/migrations/20261203182820_lockdown.sql` | T013 | Exactly the amended statements: 9 enable, 9 + 9 table revokes, 2 revokes on all sequences and functions, 3 default-privilege lines. No policy |
| `lib/data/db.ts` | T014 | `server-only`; `ssl: "require"`, `prepare: false`, `max: 5`, `connect_timeout: 5`; reused on `globalThis` outside production |
| `lib/seed/generate.ts`, `lib/seed/holidays.ts` | T016 | Pure; mulberry32 with a fixed seed; fixed name lists; hashed ids; dates from `today`; one array per table; 20 requests. Holidays: the four fixed dates for 2026 and 2027, with `TODO(T040)` |
| `scripts/seed.ts` | T017 | Size 150, IST today, one transaction, truncate with `restart identity cascade`, dependency order, managers set after, count per table, `DATABASE_ADMIN_URL`, `ssl: "require"`. No T041 safety checks or options |
| `specs/001-foundation/tasks.md` | – | Ticks for T012, T013, T017. T014 and T016 were ticked in `74f43f7` (`log.md` 00:02) |
| `data-model.md`, `contracts/seed.md` | – | Not the builder's. The diffs match `docs-a4-planner.md` section 1(d) word for word, and the files were last changed at 00:01, before the builder resumed |

- Dependencies: `package.json` and the lock file are unchanged.
- Tables and columns: only those in data-model.md.
- Routes and screen text: none.
- Extra exports are row types, `Company` and `Holiday`: types only.

## Dev database, read by me

| T013 done-check | Expected | Result |
|---|---|---|
| Row level security on the tables in `public` | `true` on all 9 | 9 of 9 |
| `anon` select on `employees` | `false` | `f` |
| `service_role` select on `employees` | `false` | `f` |
| `anon` usage on `activity_log_id_seq` | `false` | `f` |
| `pg_default_acl` count for `anon`, `authenticated` | `0` | `0` |

Also: no table grant for `anon`, `authenticated` or `service_role` in `public`; no sequence right
for `anon` or `authenticated`; 0 policies; 0 functions; the connecting user owns all 9 tables.
T012: both migration versions are recorded, and the column lists match. T017: departments 6,
employees 150, leave types 4, allocations 891, requests 20, holidays 8, onboarding tasks 48,
activity log 0, policy 1.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass |
| Spec, plan, research, test files, `config.jsonc` unchanged since `HEAD` | Pass |
| No commits by the builder | Pass: `HEAD` is still `74f43f7` |
| Consent for the apply | `log.md` 00:00 and 00:02: coordinator's consent for dev only. The builder stopped at the CLI's gate and did not answer it before that |
| No `NEXT_PUBLIC_*` | Pass |
| Nothing from a later task | Pass: no `lib/data/employees.ts`, `lib/auth/`, `validate.ts` or `db-check.ts` |
| `npm test`, `npm run lint` | Run by me: 95 of 95 pass; lint clean. I did not run the build or the seed |
| `[Rule]` on Opus (T013) | Reported by the builder. I cannot check the model |

## Notes for the coordinator (they do not change the verdict)

1. **A rule in the sample policy that no document gives.** `lib/seed/generate.ts:192`: "Ask for
   leave before you take it. If you are sick, ask as soon as you can." The rest of the policy
   follows PRD sections 4.2 and 8. T016 and data-model.md ask only for "a short leave policy", so I
   count the text under T016. But in phase 5 the assistant answers from this document (AI-2), and
   would quote that line as company policy. I suggest removing it unless the owner wants it.
2. **A second working-day check.** `lib/seed/generate.ts:130-133` (`isWorkingDay`) places the
   sample requests, which T016 needs. Principle III puts working-day rules in the domain module.
   The phase 3 rule should replace this helper, so the two cannot differ.
3. **Docs no longer match an owner decision.** `log.md` 00:06: one Supabase instance now serves
   local and live. research.md section 7, `contracts/seed.md`, T041 and T043 assume two, with dev
   refusing to run against live, and `_common.md` says never touch the live database. These need a
   planner amendment before T041, and before any further seed run once the site is live.
4. Commit the two planner doc changes with this batch; `74f43f7` left them out.
