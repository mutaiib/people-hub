VERDICT: PASS

# Batch 14 review: T041, T037, T043, T046

Scope: uncommitted changes only. The builder's files are `scripts/seed.ts`, `scripts/db-migrate.sh`, `package.json` and `.env.example` (T041), plus the ticks for T037, T041, T043 and T046 in `tasks.md`. T037, T043 and T046 are checks, so the evidence is the builder report. I did not open `.delivery/`, `.env*.local` or `delivery/`, except the builder report I was pointed to. None of these tasks is `[Rule]`.

Also uncommitted but **not from this batch**: `.specify/memory/constitution.md` (1.0.0 → 1.0.1), `plan.md` Open Points 1, and the "Release gate" note in `tasks.md`. See "Outside this batch" at the end.

## What I ran

- `npm test`: tsc is clean. 14 files and 422 tests pass.
- `npx eslint`: clean.
- T041's done-check `grep -rn -i "live" package.json scripts/db-migrate.sh .env.example`: prints nothing (grep exit 1). **Pass.**
- I recomputed the checksum offline. `generateCompany({ size: 150, today: "2026-12-04" })` hashes to `d3f20e36…f029`, with 33 holidays and 150 employees. This matches the checksum in the builder report §4.

## The one database: is it back in the sample state? **Not confirmed by me**

I tried to read the database's state in a read-only transaction: row counts, ids compared with `generateCompany(150, 2026-12-04)`, the sign-in list and Meera's reports. **The tool permissions refused it** ("Unauthorized Access": it would have loaded `.env.local`). I did not try another way round.

The builder's evidence that it ends in the sample state:

- **The last writes were seeds.** T037's exit test was followed by `npm run db:seed` (§3). T043 then ran two real seeds with matching counts (§4). T046's wrong `DATABASE_URL` was set for one process only and wrote nothing (§5).
- **Nothing after those seeds saved anything.** `db:check` (14 of 14 PASS) always rolls back.
- **The final state** (§6) is a fresh 150-person seed for 2026-12-04, with the 33 official holidays. The checksum above matches that seed.

**For the coordinator:** to confirm it for yourself, run `npm run db:check`, plus one read-only count query, or let the reviewer run a read-only `begin read only` script.

## T041: `scripts/seed.ts` against contracts/seed.md (with A5 and A6: one database)

| Contract / task says | Code | Result |
|---|---|---|
| 1. Print the target first: host and project ref, never the password | `checkTarget()` prints `Target: <host> (project <ref>)` before any connection. A bad address prints "unknown" and is never repeated | Match |
| 2. Stop (exit 2) unless both addresses have a project ref and the refs are equal | Missing or ref-less address → `Stop(2)`. Refs differ → `Stop(2)`. This runs before `postgres()` is called, so nothing connects. The builder's strace saw 0 connections | Match |
| 3. Stop (exit 2) if the newest applied migration is not the newest file's timestamp | `max(version)` compared with the first part of the newest `.sql` file name. A missing migration table counts as "behind" | Match |
| 4–5. Build from a fixed seed, then check with `validateCompany`. A problem → nothing written, exit 1 | `buildCompany()`. A generator error is also exit 1, before any write | Match |
| 6. One transaction: empty the 9 tables, insert everything, commit | `sql.begin`: `truncate … restart identity cascade`, then inserts. Employees go in without managers first, then managers are set (foreign key order). The activity log is left empty | Match |
| 7. Row count per table, then the time taken | Real run: counts read back inside the transaction. Dry run: counts from the generated data | Match |
| Also print the edge-case line and a SHA-256 checksum (T041) | `edgeCases()` and the checksum of `JSON.stringify(company)` | Match |
| `--size`, `--today`, `--dry-run` | `parseArgs`. A positive whole number for size. Today is checked to be a real date, with Asia/Kolkata as the default | Match |
| Database error → rolled back, exit 3 | Anything that is not a `Stop` is exit 3. An error inside `sql.begin` rolls back | Match |
| Never creates or changes tables | Only truncate, insert and update | Match |
| A5/A6: one database. Remove `*:live`; `db-migrate.sh` takes no argument, reads `DATABASE_ADMIN_URL` from `.env.local`, prints `Target: <host>`, adds `sslmode=verify-full` and `sslrootcert=supabase/prod-ca-2021.crt` and keeps other parameters; `.env.example` loses the `LIVE_*` lines and says "for the project" | All done as written. Parameters are set with `URL.searchParams`, so existing ones stay. The value is read with Node's `parseEnv`, so nothing in the file runs as shell code | Match |

- **The other done-checks** are in builder §2:
  - With no `.env.local`, `db-migrate.sh` says "DATABASE_ADMIN_URL is empty" and exits 1.
  - `npm run db:migrate` exits 0.
  - The CLI really checks the certificate: a wrong certificate fails with a TLS error.
  - Exit codes 2, 1, 1 and 3 were shown for the cases that cause them.
- **Choices where the text says nothing:**
  - *A dry run still reads the migration version*, so it needs the database to be reachable. That is allowed, because step 3 comes before step 4.
  - *A bad option exits 1.* The contract's code 1 means "the data failed its checks". Nothing is written either way, so this harms nothing. If the planner wants the table to say "bad option or bad data", that is a one-line docs change. **No action needed.**

## T037, T043, T046: the evidence

- **T037** (production build). For Arjun, Sara and Kabir, every address their role may not open shows "You don't have access to this" with "Go to Home". There was no crash, no blank page and no console errors.
  - Back button after a switch, pressed 6 times: Priya's page never showed.
  - The `Cache-Control` header contains `no-store` on 9 addresses.
  - Two browsers: Sara stays signed in in the second.
  - quickstart §6: Sara set to Exited while signed in → `/sign-in` on reload, and she is not listed. Then a reseed restored her.

  The builder says plainly that a database rule forced them to also clear her sign-in order. The redirect on reload is what proves FR-012. All lines the task names are covered.
- **T043**:
  - The two dry runs match.
  - The two real seeds printed the target first, their counts matched, and they took 15.1 s and 7.1 s (under the 2-minute limit).
  - A wrong project ref → exit 2, with no connection.
  - `db:check` gave 14 of 14 PASS.
  - quickstart §5 holds: 150 people, 6 departments, 4 leave types, 1 policy, 0 log entries; holidays and allocations for both years; the edge-case line; Meera has 12 reports.
- **T046**:
  - `{"version":"dev","status":"healthy"}` with `no-store` and no cookie.
  - With a wrong address: 503 `cant_reach_data`, and the sign-in page shows "We can't load the sample users. Try again."
  - The reason went to the server log only, and `.env.local` was unchanged (checksum).

## Notes (none blocks this batch)

- **N1. quickstart.md boxes are not ticked.** T043 says "Tick quickstart.md section 5", and T031 said the same for section 4. No box in quickstart.md has ever been ticked (0 of them). Results go into the builder reports instead. That matches how earlier batches were accepted, but it does not match the task wording. **Coordinator or planner:** either let a builder tick quickstart.md, or change the wording to "report each line".
- **N2. Parking lot:** the builder notes that `supabase db push --db-url` is deprecated before CLI v4. That is fine as an idea for later, not now.

## Outside this batch (for the coordinator)

The uncommitted constitution change to 1.0.1 (the release gate wording, PATCH) is not the builder's, and I did not review it as part of this batch. Its Sync Impact Report says the coordinator decided it "under the owner's delegated authority", and that the owner sees it in the phase summary.

The constitution's Governance section says: "Change it only through `/speckit-constitution`. Each change … the owner approves it." So please make sure the owner approves it before it is committed. The wording itself looks right to me: Render deploys only `main`, so the old gate could not be met.
