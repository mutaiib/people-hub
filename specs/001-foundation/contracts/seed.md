# Contract: Seed and database commands

Commands the owner runs from the repo root (FR-019, FR-020, SC-005).

## Commands

| Command | What it does | Reads |
|---|---|---|
| `npm run db:migrate` | Applies new migrations to the dev database | `DATABASE_ADMIN_URL` |
| `npm run db:migrate:live` | Applies new migrations to the live database | `LIVE_DATABASE_ADMIN_URL` |
| `npm run db:seed` | Wipes and loads the sample company in dev | `DATABASE_ADMIN_URL` |
| `npm run db:seed:live -- --confirm <live project ref>` | The same, on live | `LIVE_DATABASE_ADMIN_URL` |
| `npm run db:check` | Proves the database refuses bad data (see below) | `DATABASE_ADMIN_URL` |

## Seed options

| Option | Default | Meaning |
|---|---|---|
| `--size <n>` | 150 | Number of employees. `500` is for the speed test. Refused on live |
| `--today <YYYY-MM-DD>` | today in `Asia/Kolkata` | The date that "recent" dates are worked out from |
| `--confirm <project ref>` | – | Required with `--live`, and only then. Must match the live project ref exactly |
| `--live` | off | Target the live database. Set by `db:seed:live` |
| `--dry-run` | off | Build and check the data, print the counts, write nothing |

## What it does, in order

1. Prints the target before it writes anything: the host and the project ref. Never prints a
   password.
2. **Dev** (no `--live`): stops if `DATABASE_ADMIN_URL` and `LIVE_DATABASE_ADMIN_URL` point at the
   same database. **Live** (`--live`): stops unless `--confirm` matches the live project ref.
3. Stops if the newest version in `supabase_migrations.schema_migrations` is not the newest file in
   `supabase/migrations/`.
4. Builds the sample company in memory from a fixed random seed.
5. Checks it: counts, unique emails, no reporting loops, the six sign-in users, the four edge
   cases, no overlapping leave, every request within its allowance, no banned fields.
6. In one transaction: empties all nine tables, inserts everything, commits.
7. Prints one line per table with its row count, then the time taken.

## What "the same database" means

Supabase's pooler host is shared by many projects in a region, so dev and live can have the same
host. A database is identified by **host plus user name**. The user name is
`postgres.<project ref>`, and the project ref tells the projects apart. Dev mode compares both.
`LIVE_DATABASE_ADMIN_URL` is read from the environment or, if `.env.live.local` exists, parsed
from that file without loading it into the environment.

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
| 2 | Refused: live without a matching `--confirm`, dev pointing at the live database, migrations behind, or `--size` on live |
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
FR-018). And it confirms the lockdown: row level security is on for all nine tables, and `anon`
and `authenticated` have no rights on any of them (Principle II).
