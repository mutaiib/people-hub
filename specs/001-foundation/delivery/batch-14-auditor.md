VERDICT: IN SCOPE

# Batch 14: auditor report (T041, T037, T043, T046)

Date: 2026-12-04. Scope and process only, not code quality. The verdict covers the builder's
changes. Three other uncommitted edits belong to no batch task (see "Not part of this batch"), and
I could not confirm the database's contents myself (see "The one database").

## Out-of-scope items in the builder's changes

None.

| Change | Task |
|---|---|
| `scripts/seed.ts` | T041 |
| `scripts/db-migrate.sh`, `package.json`, `.env.example` | T041 |
| `specs/001-foundation/tasks.md`: ticks for T037, T041, T043, T046 | batch |

## Not part of this batch (do not commit as batch 14 without deciding)

| File | What changed | Task behind it |
|---|---|---|
| `.specify/memory/constitution.md` | 1.0.0 to 1.0.1: new release order and tag rule | none |
| `specs/001-foundation/plan.md`, Open Points 1 | marked resolved by 1.0.1 | none |
| `specs/001-foundation/tasks.md`, "Owner decisions" | release gate marked resolved | none |

The builder says others made these while it worked, so I do not count them against the builder.
Two process points for the coordinator and owner:
- The constitution says "the owner approves" each change, through `/speckit-constitution`. The new
  report says the coordinator decided it under delegated authority and the owner sees it later. I
  did not open the log it cites, and could not check which command made the edit.
- It is labelled PATCH, which the constitution defines as "wording only". It changes the order of
  the release gate (merge into `main` now comes before the exit checks) and when the tag goes on.
  That reads as more than wording.

## T041 against contracts/seed.md (after A5 and A6): matches

| Contract / task | Result |
|---|---|
| Options `--size` 150, `--today` (today in `Asia/Kolkata`), `--dry-run` writes nothing | yes |
| 1. Prints host and project ref before writing; never the password | yes |
| 2. Both addresses need a project ref, and the two must be equal; else exit 2, before connecting | yes |
| 3. Newest applied migration must be the newest file; else exit 2 | yes |
| 4, 5. Builds, then `validateCompany`; a problem writes nothing, exit 1 | yes |
| 6. One transaction: empties the nine tables, inserts, commits | yes |
| 7. Row count per table, edge-case line, SHA-256 checksum, time taken | yes |
| Database error: exit 3 | yes |
| Every connection uses `connectionSecurity()` (A6) | yes |
| One database (A5): no `--live`, no `db:*:live`, no `LIVE_*`, no argument to `db-migrate.sh` | yes |
| `db-migrate.sh`: reads `.env.local`, prints `Target: <host>`, adds `sslmode=verify-full` and `sslrootcert`, keeps other parameters | yes |
| `.env.example`: two lines and comment gone; "for the project" | yes |

Where the contract is silent: a bad option also exits 1, and any other unexpected error exits 3,
even if it is not from the database. The builder lists the first. Neither adds scope.

## Checks I ran (no database, no env file)
- `grep -rn -i "live" package.json scripts/db-migrate.sh .env.example`: prints nothing.
- `db-migrate.sh` copied to a scratchpad folder with no `.env.local`: "DATABASE_ADMIN_URL is empty.
  Add it to .env.local.", exit 1.
- Generated the company offline (size 150, 2026-12-04): checksum
  `d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029`, the same as the builder's.
  No validation problems. 6 departments, 150 employees, 4 leave types, 891 allocations, 20
  requests, 33 holidays, 48 onboarding tasks, 0 log rows, 1 policy.
- `npm test`: 14 files, 422 tests passed.
- `supabase/migrations/` holds only the two committed files, so the temporary migration is gone.

## The one database: final state NOT confirmed by me
- I did not connect. Reading it needs the secrets in `.env.local`, which I was told never to open,
  and `_common.md` says never to touch the live database. This is that database.
- The checksum above proves what the code generates today. It does not prove what the database
  holds: the seed prints a checksum of the generated data, not of the stored rows.
- The builder's evidence: reseeded after the Sara exit test (T037), seeded twice more (T043),
  `db:check` rolled back, and T046 only read. It reports a fresh 150-person seed dated 2026-12-04.
  I found nothing in the diff or report that contradicts this.
- To confirm it independently, authorise one read-only query of the nine tables (compare the counts
  above, and that Sara Khan is `active` with a sign-in order), or have the owner run it.

## Process
- Ticks match the batch. No tick beyond it.
- The builder reports no spec, plan or contract edits of its own beyond the ticks. No new commit:
  HEAD is `5aa044c`.
- No new dependency, route, table, column or screen text. No `NEXT_PUBLIC_*`. Nothing from a later
  task or phase.
- T037 writes to the database by hand (Sara set to `exited`, sign-in order cleared). The task asks
  for the first; a database rule forces the second.
- T043 says "Tick quickstart.md section 5". The boxes are still empty; the builder reports the
  results instead. Same open point as T031 in batch 12.
- I did not rerun lint, build, the browser checks, the seed, `db:migrate`, `db:check` or the status
  checks.

## Not checked
`.delivery/`, `.env*.local` and `specs/001-foundation/delivery/` as changes (ignored, as told). From
that folder I read only the builder report.
