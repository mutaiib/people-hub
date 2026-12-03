# Contract: Seed and database commands

Commands the owner runs from the repo root (FR-019, FR-020, SC-005).

## Commands

| Command | What it does | Reads |
|---|---|---|
| `npm run db:migrate` | Applies new migrations to the dev database | `DATABASE_ADMIN_URL` |
| `npm run db:migrate:live` | Applies new migrations to the live database | `LIVE_DATABASE_ADMIN_URL` |
| `npm run db:seed` | Wipes and loads the sample company in dev | `DATABASE_ADMIN_URL` |
| `npm run db:seed:live -- --confirm <host>` | The same, on live | `LIVE_DATABASE_ADMIN_URL` |
| `npm run db:check` | Proves the database refuses bad data (see below) | `DATABASE_ADMIN_URL` |

## Seed options

| Option | Default | Meaning |
|---|---|---|
| `--size <n>` | 150 | Number of employees. `500` is for the speed test. Refused on live |
| `--today <YYYY-MM-DD>` | today in `Asia/Kolkata` | The date that "recent" dates are worked out from |
| `--confirm <host>` | – | Required when the database is not on `localhost`. Must match the host exactly |
| `--dry-run` | off | Build and check the data, print the counts, write nothing |

## What it does, in order

1. Prints the target host. Never prints a password.
2. Stops if the host is not local and `--confirm` does not match it.
3. Stops if the database is not on the latest migration.
4. Builds the sample company in memory from a fixed random seed.
5. Checks it: counts, unique emails, no reporting loops, the six sign-in users, the four edge
   cases, no overlapping leave, every request within its allowance, no banned fields.
6. In one transaction: empties all nine tables, inserts everything, commits.
7. Prints one line per table with its row count, then the time taken.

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
| 2 | Refused: missing or wrong `--confirm`, migrations behind, or `--size` on live |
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
FR-018).
