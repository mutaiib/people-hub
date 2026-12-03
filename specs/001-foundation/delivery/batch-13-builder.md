# Batch 13: builder report (T040, T042, T044, T045)

Date: 2026-12-04. Stopped after these four. Nothing committed.
`npm test`, lint and build are green.

## 1. Tasks done (ticked)

T040, T042, T044, T045. No `[Rule]` tasks, so no Opus subagent. T045 was done before T044
(test first).

## 2. Files changed (`git status --short -uall`)

```
 M lib/seed/generate.test.ts                    T040 test
 M lib/seed/holidays.ts                         T040
 M specs/001-foundation/tasks.md                four ticks
?? app/api/status/route.test.ts                 T045
?? app/api/status/route.ts                      T044
?? lib/data/status.ts                           T044
?? scripts/db-check.ts                          T042
?? specs/001-foundation/delivery/batch-13-builder.md
```
Also modified, not mine: `specs/001-foundation/delivery/log.md`.

## 3. T040: holiday sources (checked 2026-12-04)

All from the Department of Personnel and Training, Annexure-I (Delhi / New Delhi gazetted list).

| What | Order | URL |
|---|---|---|
| 2026 | F.No.12/2/2023-JCA, 3 July 2025 | https://documents.doptcirculars.nic.in/D2/D02est/Holidays%20to%20be%20observed%20in%20Central%20Government%20Offices%20during%20the%20year%2020265vgBs.pdf |
| 2026 change | F.No.12/3/2023-JCA, 22 May 2026 | https://documents.doptcirculars.nic.in/D2/D02est/Change%20in%20the%20date%20of%20holiday%20of%20Id-ul-Zuhamg709.PDF |
| 2027 | F.No.12/2/2023-JCA, 16 July 2026 | https://dopt.gov.in/static/uploads/2026/08/2ffd159748162a48c025f7e6ca5807d5.pdf |

- The 2027 copy on doptcirculars.nic.in is byte-for-byte the same as the dopt.gov.in file.
- The 2026 order is a scan. I read the dates from the page image. The 2027 annexure was read as
  text and checked against the page image.
- A script gave the weekday of every entry. They match the orders' "Day" column (Bakrid 2026 uses
  the new date, 28 May, a Thursday).
- I looked for other changes in the listing page
  https://doptcirculars.nic.in/Default.aspx?URL=dFaVfDsok83H and saw only the Bakrid one. A change
  announced only through news or PIB would not show there.
- 2026 has 17 dates. 2027 has 17 holidays on 16 dates.

The new test (26 January in both years, no repeated date) **passed on its first run**, before the
new dates, because the old fixed list already met both. It guards the data; it was not a
fail-first test.

## 4. Test output

T045 before T044: `npx vitest run app/api` failed, 1 file, no tests run: the imports
`@/lib/data/status` and `./route` did not exist.

Final:
```
 Test Files  14 passed (14)
      Tests  422 passed (422)
```
`npm run lint`: clean. `npm run build`: passed; `/api/status` is listed as dynamic.

### T042: `npm run db:check` against the DEV database (exit 0)
```
PASS  the public schema has exactly the 9 tables
PASS  no column name contains balance, used or remaining
PASS  row level security is on for all 9 tables
PASS  anon, authenticated and service_role have no rights on any table
PASS  anon and authenticated have no rights on any sequence
PASS  anon and authenticated have no rights on any function
PASS  anon and authenticated get no rights on new tables, sequences or functions
PASS  two employees with the same work email, in different letter case
PASS  an employee who is their own manager
PASS  a leave request decided by the person who asked
PASS  a leave request that ends before it starts
PASS  a rejected request with no comment
PASS  a template task with a due date
PASS  a checklist task without a due date
```

**What "read-only" means here:** the task and contracts/seed.md require trying bad changes, so the
script does send inserts and updates, inside one transaction that is always rolled back. A database
`read only` transaction could not test them. Nothing was saved: row counts and a content hash of
all 9 tables were the same before and after (checked with a throwaway read-only script in the
scratchpad). Each bad change passes only if the expected named rule refuses it.

### Quick check of `/api/status` (production build; not T046, which is not ticked)
- Real settings: 200, `{"version":"dev","status":"healthy"}`, `cache-control: no-store`.
- Unreachable database address: 503, `{"version":"dev","status":"cant_reach_data"}`. The reason
  appeared in the server log only. Both test servers were stopped.

## 5. Questions
1. In 2027, Independence Day and Id-e-Milad are both 15 August, and a date can appear only once. I
   used one entry, "Independence Day and Milad-un-Nabi (Id-e-Milad)". Is that name right?
2. The list is the Delhi central government gazetted list (17 a year; the task says "about 15").
   Is Delhi the right list for the sample company?
3. The DEV database still holds the old 8 holidays. It changes at the next `npm run db:seed`
   (T043). The live site uses the same database. I did not reseed.

## 6. Deviations from the task text
- T040: the four fixed holidays keep their earlier names (for example "Gandhi Jayanti", where the
  orders say "Mahatma Gandhi's Birthday"). Other names are shortened or tidied from the orders.
  No other deviation.
- T042, T044, T045: none.

## 7. Parking-lot ideas added
None.
