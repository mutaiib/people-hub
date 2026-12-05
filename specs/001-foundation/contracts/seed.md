# Contract: Seed and database commands

Commands the owner runs from the repo root (FR-019, FR-020, SC-005).

## Commands

| Command | What it does | Reads |
|---|---|---|
| `npm run db:migrate` | Applies new migrations to the database | `DATABASE_ADMIN_URL` |
| `npm run db:seed` | Wipes and loads the sample company | `DATABASE_ADMIN_URL`, `DATABASE_URL` |
| `npm run db:check` | Proves the database refuses bad data (see below) | `DATABASE_ADMIN_URL` |

There is one database, the Supabase project `peoplehub-dev`. The laptop and the live site both use
it, so every command here changes what the live site shows.

Since 006 (Story 9, check 1), **Reset demo data** on the sign-in page loads the same sample
company. It shares `loadCompany` in `lib/data/sample-data.ts` with the seed.

## Seed options

| Option | Default | Meaning |
|---|---|---|
| `--size <n>` | 150 | Number of employees. `500` is for the speed test |
| `--today <YYYY-MM-DD>` | today in `Asia/Kolkata` | The date that "recent" dates are worked out from |
| `--dry-run` | off | Build and check the data, print the counts, write nothing |

## What it does, in order

1. Prints the target before it writes anything: the host and the project ref. Never prints a
   password.
2. Stops if the target is not the expected project: `DATABASE_ADMIN_URL` and `DATABASE_URL` must
   name the same project.
3. Stops if the newest version in `supabase_migrations.schema_migrations` is not the newest file in
   `supabase/migrations/`.
4. Builds the sample company in memory from a fixed random seed.
5. Checks it: counts, unique emails, no reporting loops, the six sign-in users, the four edge
   cases, no overlapping leave, every request within its allowance, no banned fields.
6. In one transaction: empties all nine tables, inserts everything, commits.
7. Prints one line per table with its row count, then the time taken.

## What "the same project" means

Supabase's pooler host is shared by many projects in a region, so the host does not tell projects
apart. The user name does: it is `postgres.<project ref>`. The seed takes the project ref from
the user name of each address and stops unless the two are equal. It also stops if either
address is missing or has no project ref. So the seed can only load the database that the app on
this laptop reads.

## Guarantees

- The same options on the same day give the same data, ids included.
- If any step fails, the database keeps what it had before.
- It never creates or changes tables. Only migrations do that.
- It loads no salary, no government ID numbers and no real people. Emails end in
  `@peoplehub.example`.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | Loaded (or dry run passed) |
| 1 | The generated data failed its own checks. Nothing was written |
| 2 | Refused: the target is not the expected project, or migrations are behind |
| 3 | Database error. Everything was rolled back |

## `db:check`

Inside one transaction that is always rolled back, it tries each bad change and expects the
database to refuse it (FR-017):

- two employees with the same work email, in different letter case;
- an employee who is their own manager;
- a leave request decided by the person who asked;
- a leave request that ends before it starts;
- a rejected request with no comment;
- a template task with a due date, and a checklist task without one.

It also confirms that there are exactly nine tables and that none has a balance column (FR-016,
FR-018). And it confirms the lockdown (Principle II): row level security is on for all nine
tables, and `anon`, `authenticated` and `service_role` have no rights on any table, sequence or
function in `public`, now or by default later. 003 widened this check to functions and to
`service_role`.
