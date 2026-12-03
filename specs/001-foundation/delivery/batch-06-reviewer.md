VERDICT: PASS

# Batch 06: reviewer report (T012, T013 [Rule], T014, T016, T017)

Date: 2026-12-04. Reviewer: Opus. Scope:
- Uncommitted changes, with T012, T013, T014 and T017 checked against their amended text at
  74f43f7. T016 was not amended.
- The final state is builder report section 7, "After consent".
- I skipped `.delivery/` and `specs/001-foundation/delivery/` (I read only `log.md` for the
  consent line).
- I did not open, print or `cat` any `.env*.local` file. For the database checks, a Node one-liner
  read `DATABASE_ADMIN_URL` from `.env.local` straight into `psql`, and I hid any address in the
  output. I also printed only the user name and port of each setting, to confirm the target is
  the dev project (`postgres.mbdnavnrexczxvkxghwe`, as in log.md:11).
- Every database query ran inside `begin read only … rollback`, with `PGSSLMODE=require`. psql
  reported `transaction_read_only = on`. I changed nothing in the database.

## 1. What I ran myself

| Check | Result |
|---|---|
| Test files compared with HEAD | No change |
| `npm test` | Exit 0. `Test Files 6 passed (6)`, `Tests 95 passed (95)` |
| `npm run lint` | Exit 0 |
| `npm run build` | Exit 0. Routes `/` and `/_not-found`. `AGENTS.md` and `CLAUDE.md` unchanged |
| T013's five done-checks, word for word, on dev | All pass (section 2) |
| Wider lockdown checks on dev | No table, column or sequence right left for `anon`, `authenticated` or `service_role`. Section 2 has one note about tables made later |
| The T012 schema on dev | 4 enums, the constraints expected, 23 indexes, 0 banned column names. Both migrations recorded |
| The T017 data on dev | Every count and edge case holds. The employee ids in the database match what `generateCompany` makes (same md5 fingerprint) |
| A build of a scratchpad copy with no settings, plus a route that imports `sql` | Fails while collecting page data. See F1 |

## 2. T013 [Rule]: lockdown

**The file against the amended text (tasks.md:67 at 74f43f7):**
- For each of the 9 tables: `enable row level security`, `revoke all … from anon, authenticated`,
  and `revoke all … from service_role`.
- `revoke all on all sequences` and `on all functions … from anon, authenticated`.
- Three `alter default privileges … revoke all on tables / sequences / functions from anon,
  authenticated`.
- Nothing more, and no policies. It matches the text line for line. The builder's report says an
  Opus subagent wrote the file.

**The done-checks, word for word, on dev:**

| Done-check | Expected | Result |
|---|---|---|
| `relrowsecurity` for the 9 tables | all `true` | all `t` |
| `has_table_privilege('anon', 'public.employees', 'select')` | `false` | `f` |
| `has_table_privilege('service_role', 'public.employees', 'select')` | `false` | `f` |
| `has_sequence_privilege('anon', 'public.activity_log_id_seq', 'usage')` | `false` | `f` |
| `pg_default_acl` count for `anon` and `authenticated` (current user, `public`) | `0` | `0` |

**Wider checks, all clean:**
- None of the 9 tables gives `anon`, `authenticated` or `service_role` any of the 8 table rights
  (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`, `MAINTAIN`). The raw
  ACL of every table and of the sequence is `postgres` only. `PUBLIC` has nothing. There are no
  column-level rights.
- No sequence right is left for `anon` or `authenticated`.
- 0 functions, 0 policies, 0 tables with forced row level security. `postgres` owns all 9 tables.
  The app connects as `postgres`, so row level security does not block it.
- `supabase_admin` has default rights that reach `anon` and `authenticated`. They apply only to
  objects that `supabase_admin` creates. Our migrations run as `postgres`, so they do not apply
  here.

**Note: tables made later (log X5, already decided "no change").** The default rights for
`postgres` in `public` still give `service_role` `MAINTAIN`, `TRIGGER`, `REFERENCES` and `TRUNCATE`
on any table made later, though not `SELECT`, `INSERT`, `UPDATE` or `DELETE`. This does not break
T013's text, which revokes `service_role` on the 9 tables only. But every later migration that adds
a table must repeat `revoke all … from service_role`, and T042 (`db:check`) should check all tables,
not a fixed list of nine.

## 3. T012: schema

I compared the migration with data-model.md, table by table. Every column, type, default, foreign
key, unique rule, check and index the data model lists is there, including:
- Email unique ignoring case (a unique index on `lower(work_email)`).
- `manager_id <> id`.
- `exit_date` set exactly when the person is Exited.
- An Exited person has no `demo_login_order`.
- `end_date >= start_date`; `half_day` only on a one-day request; `decided_by <> employee_id`;
  `decided_by` and `decided_at` set together; a comment on every rejection.
- A template task versus a checklist task.
- The activity log's identity column and its two indexes.

There is no row level security and no grants in this file: that is T013's job, as the task says.
On dev: the 4 enums have the data-model values in order, there are 23 indexes, no column is named
like balance, used or remaining, and `supabase_migrations.schema_migrations` lists both versions.

The builder's choices where the text was open are all reasonable:
- No database default for `id`. The seed supplies the ids, and data-model.md lists no default.
- `activity_log.id` is an identity column.
- The constraints have names.

## 4. T014: db client

`lib/data/db.ts` matches tasks.md:68 at 74f43f7 point by point:
- It imports `server-only`.
- It exports one `sql` client from `postgres`, built from `getConfig().DATABASE_URL`.
- It sets `ssl: "require"`, `prepare: false`, `max: 5` and `connect_timeout: 5`.
- In development it keeps the client on `globalThis`, so a hot reload reuses it.

T005's lint rule allows this file to import `postgres`. Nothing imports `db.ts` yet. See F1 for
what happens when something does.

## 5. T016: seed generator

`lib/seed/generate.ts` and `holidays.ts` match tasks.md:74:
- It uses mulberry32 with a fixed seed, and fixed name lists.
- Ids are the SHA-256 of a stable key, with version-4 and variant digits set. They pass T011's
  `UUID_PATTERN` under either reading of "UUID".
- Dates are worked out from `today`, and the code never reads the clock.
- It returns one array per table, with columns named as in the data model.
- `holidays.ts` exports `HOLIDAYS_2026` and `HOLIDAYS_2027`, with the four fixed dates and a clear
  `TODO(T040)` that says not to write the moveable holidays from memory.

T015 passes 22 of 22, and the test file is unchanged.

**The 20 leave requests break no rule.** I checked this in the code and in the dev database:
- One request per person, so there are no overlaps. A query for overlaps on dev returns 0.
- Every decision is made by the requester's own manager, never by the requester (0 found on dev).
- Each of the 3 rejected requests has a comment.
- Start and end fall on working days: 0 weekend edges and 0 holidays inside a request.
- No request crosses a year end.
- Pending and cancelled requests are all in the future.
- `decided_at` is never later than two days before today.

Other properties:
- The two HR admins are Priya and an "HR Manager", both in People.
- Onboarding and Exited people are leaves of the tree: no one reports to them.
- Each onboarding person keeps at least one open task (task 6 is never done), so their status
  stays true to the data model.
- Sign-in names cannot clash with generated names, because no generated first name is Priya,
  Arjun, Sara, Vikram, Kabir or Meera. So emails stay unique.

## 6. T017: seed script and the loaded company

`scripts/seed.ts` matches tasks.md:75 at 74f43f7:
- `generateCompany` with size 150, and today from `todayInZone('Asia/Kolkata', new Date())`.
- One transaction: `truncate … restart identity cascade` on all 9 tables, then inserts in the order
  the task gives. Employees go in with no manager first, then one `update` sets the managers.
- One line per table with its count.
- `DATABASE_ADMIN_URL`, with `ssl: "require"`.
- The header says it is a basic version with no safety checks, to run only on dev.

Read back from dev:
- departments 6, employees 150, leave_types 4, leave_allocations 891, leave_requests 20, holidays 8,
  onboarding_tasks 48, activity_log 0, policy_documents 1.
- 142 active, 5 onboarding, 3 exited.
- 2 `hr_admin`.
- One person with no manager (Vikram).
- No Exited person has reports.
- 150 different emails, all at `@peoplehub.example`.
- The longest management chain is 3, with no loop.
- The six sign-in users have order 1 to 6, with the exact labels. Arjun has 8 reports, including
  Sara and Kabir, who is onboarding. Meera has 12.

The md5 of the sorted employee ids on dev matches `generateCompany({ size: 150 })` for both 3 and
4 December. The ids do not depend on the date. So the database holds exactly what the generator
makes.

## 7. Findings

### F1: minor, needs a planner ruling, not a builder defect

- **Task:** T014. **File:** `lib/data/db.ts:19`.
- **What happens:** `export const sql = store.peopleHubSql ?? createClient()` calls `getConfig()`
  as soon as the module is imported. `getConfig()` then requires both `DATABASE_URL` and
  `SESSION_SECRET`. I proved the effect on a scratchpad copy with no `.env` files: I added one route
  that imports `sql` and ran `next build`. The build failed at "Collecting page data" with
  `Missing setting: DATABASE_URL`. Next imports route modules during the build, even dynamic ones.
- **Against the docs:** T014's text asks for an exported `sql` client, and the builder did exactly
  that. But T004 asks `lib/config.ts` to read the settings "lazily", and its comment says why: "so a
  build needs no secrets". `db.ts` undoes that. From T022 (the session lookup used by every page) or
  T044 (`/api/status`), every `npm run build` will need both secrets.
- **Why minor:** no doc says a build must work without settings. The laptop build reads
  `.env.local`, and as far as I know Render makes service settings available during the build. I
  did not test a Render build. So nothing described in the docs breaks today.
- **Options for the planner:**
  1. Accept it, and write in quickstart.md that a build needs the settings.
  2. Make the client lazy without changing its name: create it on the first query, for example
     behind a small wrapper. `postgres()` itself does not connect until the first query, so only
     the `getConfig()` call needs to move.
  3. Change the interface to a `getSql()` function. That would change the T014, T022 and T044 text.

  It is best decided before T022.

## 8. Notes, no action needed in this batch

- **Seed safety and the owner's decision of 2026-12-04 00:06 (log.md:73), "one Supabase instance
  only".** If dev is now also the live database:
  - The basic `db:seed` from this batch, which has no safety checks, now wipes the data that the
    live site shows.
  - contracts/seed.md:29-30 ("dev stops if `DATABASE_ADMIN_URL` and `LIVE_DATABASE_ADMIN_URL` point
    at the same database"), the `db:*:live` scripts, and T041/T054 all assume two projects.

  The planner should bring those docs into line before T041.
- **TLS (builder note, for T050):** `ssl: "require"` in postgres.js encrypts the connection but
  does not check the server's certificate. I agree with sending this to T050. Both connections
  worked with TLS required: the builder's seed, and my `psql` with `PGSSLMODE=require`.
- **"Byte-identical" (research.md §7):** the generator is deterministic, but the database fills
  `created_at` and `updated_at` on `departments`, `employees` and `policy_documents` with `now()`
  when the rows are inserted. So two seed runs on the same day match on every generated value and
  id, but not on those timestamps. contracts/seed.md:49 ("same data, ids included") is still met
  in substance. If research.md's "byte-identical" is meant literally, T041 could set those columns
  from `today`.
- **Rejection comment:** the check is `decision_comment is not null`. An empty string would pass.
  data-model.md says only "required", so this meets the text. T042's `db:check` tests a missing
  comment, not an empty one.
- **Uncommitted docs, not the builder's:** `contracts/seed.md` and `data-model.md` carry the A4
  wording about `service_role`, sequences and functions. The deployed lockdown matches that
  wording. The coordinator should commit them with this batch, or on their own.
- **Process:** the consent to migrate was the coordinator's documented decision, for dev only
  (log.md:68). The builder used `SUPABASE_YES=true` for that one command only, and before the
  consent it refused to answer the CLI's prompt itself. That was correct.
