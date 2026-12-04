# Batch 14: builder report (T041, T037, T043, T046)

Date: 2026-12-04. All four done and ticked. Nothing committed. `npm test`, lint and build are green.
No `[Rule]` tasks in this batch, so no Opus subagent.

## 1. Files changed

Mine:
```
 M .env.example                                  T041
 M package.json                                  T041
 M scripts/db-migrate.sh                         T041
 M scripts/seed.ts                               T041
 M specs/001-foundation/tasks.md                 four ticks
 M specs/001-foundation/delivery/parking-lot.md  one line
?? specs/001-foundation/delivery/batch-14-builder.md
```
Changed by others while I worked, not mine: `.specify/memory/constitution.md`,
`specs/001-foundation/plan.md`, the "Release gate" note near the end of `tasks.md`,
`delivery/log.md`, `delivery/constitution-1.0.1-planner.md`.

## 2. T041: full seed and one-database cleanup

| Check | Result |
|---|---|
| `grep -rn -i "live" package.json scripts/db-migrate.sh .env.example` | prints nothing: pass |
| `db-migrate.sh` on a scratchpad copy with no `.env.local` | "DATABASE_ADMIN_URL is empty. Add it to .env.local.", exit 1: pass |
| `npm run db:migrate` | exit 0, "Remote database is up to date.": pass |
| CLI really checks the certificate (extra, `db push --dry-run`) | right certificate: exit 0. A throwaway wrong one: "tls error (self signed certificate in certificate chain)", exit 1 |
| Database behind on migrations (temporary migration file, dry run, removed after) | exit 2: pass |
| `--size 40` (too small for the sample company) | "Nothing was written", exit 1 |
| `--today 2026-02-30` | refused, exit 1 |
| Database address that refuses the connection | exit 3 |

## 3. T037: browser check (production build, `npm start`, session `builder`, auto-connect unset)

| Line | Result |
|---|---|
| Arjun types `/leave-settings`, `/activity-log`: "You don't have access to this" + "Go to Home" (`/`) | pass |
| Sara types `/approvals`, `/leave-settings`, `/onboarding`, `/activity-log`: same | pass |
| Kabir types `/approvals`, `/leave-settings`, `/activity-log`: same | pass |
| No crash or blank page; "Go to Home" works; no console errors after the refusal pages | pass |
| Back button after Priya → Switch user → Arjun, pressed 6 times: "Priya Nair" never shown. Her old addresses show Arjun's refusal | pass |
| Signed-in pages send `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` (9 addresses, as Sara and as Priya) | pass |
| Two browsers: Sara stays signed in in the second after the first switches to Arjun (reloaded) | pass |
| Section 6: Sara set to `exited` while signed in; reload goes to `/sign-in`; Sara not listed (FR-012) | pass |
| `npm run db:seed` restores: Sara is listed again and can sign in | pass |

The second browser was a second named session, `builder-second`, also without auto-connect.
To exit Sara I also had to clear `demo_login_order`: a database rule forbids an Exited person on
the sign-in list. So "not listed" is partly forced by that rule. The redirect on reload is the
part that proves the app drops her at once.

## 4. T043: seed run

| Line | Result |
|---|---|
| Two dry runs: same counts and checksum | pass |
| Two real seeds: target printed first, counts match, 15.1 s and 7.1 s (limit 2 minutes) | pass |
| Wrong project ref in `DATABASE_URL`: refused, exit 2 | pass |
| ... and connects to nothing: `strace` saw 0 connections to ports 5432 or 6543 | pass |
| `npm run db:check`: 14 of 14 PASS, exit 0 | pass |

Quickstart section 5:

| Line | Result |
|---|---|
| 150 employees, 6 departments, 4 leave types, 1 policy, 0 log entries | pass |
| Holidays (17 in 2026, 16 in 2027) and allocations (450 and 441) for both years; 26 January in both | pass |
| "Edge cases: no-manager 1, onboarding 5, exited 3, twelve-reports 1" | pass |
| Second run: same counts and checksum | pass |
| US3-3: Meera has 12 direct reports (read-only query) | pass |

Checksum for 2026-12-04, size 150:
`d3f20e36478e2ad16fc7a791a352bc4d02b99009c4b6161cf37628917ea1f029`

## 5. T046: status address (production build)

| Line | Result |
|---|---|
| Real settings: 200, `{"version":"dev","status":"healthy"}`, `no-store`, no cookie (US4-1) | pass |
| Wrong `DATABASE_URL`: 503, `{"version":"dev","status":"cant_reach_data"}` (US4-2) | pass |
| Sign-in page shows "We can't load the sample users. Try again." (US4-2) | pass |
| The reason is in the server log only | pass |
| `.env.local` unchanged (checksum compared). The wrong address was set for one process only | pass |

## 6. Final checks and database state

`npm test`: 14 files, 422 tests passed. `npm run lint`: clean. `npm run build`: passed.

The one database holds a fresh 150-person seed dated 2026-12-04, now with the 33 official
holidays. All test servers and browser sessions are stopped.

## 7. Questions
None.

## 8. Deviations from the task text
- T043: `quickstart.md` boxes are not ticked, because builders may not edit it. The results are in
  section 4.
- T037: a second session name (`builder-second`) for the two-browser line.
- T041: none. Choices where the text is silent: a dry run still reads the migration version; a bad
  option or a generator failure exits 1 (nothing written); a database with no migration table
  counts as behind (exit 2).

## 9. Parking-lot ideas added
- Move `db-migrate.sh` to the Supabase CLI `--remote` option before CLI v4 (`--db-url` is
  deprecated).
