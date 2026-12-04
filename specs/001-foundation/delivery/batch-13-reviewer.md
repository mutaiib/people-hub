VERDICT: PASS

# Batch 13 review: T040, T042, T044, T045

Scope: uncommitted changes only:

- `lib/seed/holidays.ts` and `lib/seed/generate.test.ts` (T040)
- `scripts/db-check.ts` (T042)
- `lib/data/status.ts` and `app/api/status/route.ts` (T044)
- `app/api/status/route.test.ts` (T045)
- 4 ticks in `tasks.md`

I read every new file in full. I did not open `.delivery/`, `.env*.local` or `delivery/`, except the builder report I was pointed to. None of these tasks is `[Rule]` (tasks.md:214), so Sonnet was allowed.

## What I ran

- `npm test`: tsc is clean. 14 files and 422 tests pass.
- `npx eslint`: clean (exit 0).
- I did not run `npm run db:check`. It needs `.env.local`, which I may not open, and the dev database. The builder's run is in its report §4: 14 PASS lines, exit 0.

## T040: holidays against the official source

I downloaded the three orders cited in `holidays.ts` into a fresh scratchpad folder and checked them myself.

- **2027** (dopt.gov.in, O.M. F.No.12/2/2023-JCA, 16 July 2026, Annexure-I, read as text): **all 17 holidays match** the file's 16 dates exactly. Independence Day and Milad-un-Nabi are both "August 15, Sunday", so they rightly share one entry. Each date checked: 26 Jan, 10 Mar, 23 Mar, 26 Mar, 15 Apr, 19 Apr, 17 May, 20 May, 16 Jun, 15 Aug, 25 Aug, 2 Oct, 9 Oct, 29 Oct, 14 Nov, 25 Dec.
- **2026** (doptcirculars.nic.in, O.M. of 3 July 2025, Annexure-I page 4, a scan read from the page image): **all 17 match**: 26 Jan, 4 Mar, 21 Mar, 26 Mar, 31 Mar, 3 Apr, 1 May, Bakrid (see the next point), 26 Jun, 15 Aug, 26 Aug, 4 Sep, 2 Oct, 20 Oct, 8 Nov, 24 Nov, 25 Dec.
- **The 2026 change** (O.M. F.No.12/3/2023-JCA, May 2026, a scan): it moves Id-ul-Zuha (Bakrid) "to 28th May, 2026 in place of 27th May" for Delhi/New Delhi offices. The file uses 2026-05-28. Correct.
- The source and the date it was checked are in the comment at the top of the file, as the task asks. The new test checks 26 January in both years and that no date repeats. It passes, and the builder says plainly that it passed on its first run (it guards the data; it was not a fail-first test). The task did not ask it to fail first.
- **Builder's questions** (owner or planner, not blockers):
  - Q1: the shared 15 Aug 2027 name is reasonable. The order lists both names on that date.
  - Q2: the Delhi Annexure-I list is the one official list with fixed dates, since other states pick their own. 17 a year fits "about 15".
  - Q3: reseeding is T043, not this batch. The builder was right not to reseed the shared database.
- Using the old short names ("Gandhi Jayanti" and the like) breaks nothing. No contract fixes holiday names.

## T042: `scripts/db-check.ts` against the task and contracts/seed.md "db:check"

- It connects with `DATABASE_ADMIN_URL` and `...connectionSecurity()`, as T014a asks. Everything runs in one `sql.begin` that always ends by throwing `RollBack`, so it never commits. Each bad change runs on its own savepoint.
- **All 7 bad changes from the contract are there**: duplicate email in another letter case, own manager, self-decided request, end before start, rejected request with no comment, template task with a due date, checklist task without one.
- **Each check is strict.** It passes only if the database refuses with the expected SQLSTATE *and* the expected named constraint. A refusal for any other reason fails and is reported with the reason. That is stronger than the task asks.
- **It makes its own test rows** (a department, a leave type and a person with random ids), so it works on an empty database too. All of them are rolled back.
- **The shape checks:**
  - exactly the 9 tables, naming any missing or extra;
  - no column matching `balance|used|remaining`;
  - row level security on all 9.
- **The lockdown checks:**
  - no `anon`, `authenticated` or `service_role` rights on any table (any one of the 7 rights counts as a fail);
  - no `anon` or `authenticated` rights on any sequence or function;
  - the `pg_default_acl` count, using T013's query word for word (`defaclrole = current_user`).
- It prints one PASS or FAIL line per check and sets exit code 1 on any failure. Connection errors also exit 1.
- The builder's note on what "read-only" means is right: the checks must send writes, and they are always rolled back. The builder's before-and-after row counts and table hash back this up.

## T044 and T045: `/api/status` against contracts/status.md, line by line

| Contract says | Code | Result |
|---|---|---|
| `GET /api/status`, open to everyone | `route.ts` calls no guard. It is on T035's public list, and the guard-coverage test passes | Match |
| Exactly 2 fields, `version` and `status` | `Response.json({ version, status })` | Match |
| `version`: first 7 characters of `RENDER_GIT_COMMIT`, or `dev` | `getVersion()` = `RENDER_GIT_COMMIT?.slice(0, 7) \|\| "dev"` (`lib/config.ts:40`) | Match |
| 200 `healthy` / 503 `cant_reach_data` | `reachable ? 200 : 503`, same strings | Match |
| `Cache-Control: no-store` | Header set on both answers | Match |
| One `select 1`, 3-second limit, reads no table | `sql\`select 1\`` raced against a 3000 ms timer, which also cancels the query | Match |
| The reason for a failure goes to the server log only | `console.error(...)`, then `false`. No error text reaches the body | Match |
| Needs no sign-in, sets no cookie | No cookies are read or set | Match |
| `export const dynamic = 'force-dynamic'` (T044) | Present | Match |

- **Robustness:**
  - A late rejection after the timeout is still handled, because `Promise.race` keeps handlers on both promises.
  - The timer is cleared in `finally`.
  - Missing settings throw inside the lazy client, within the `try`, so the answer is 503, not a crash.
  - `getVersion()` cannot throw.
- **T045** mocks `@/lib/data/status` and `@/lib/config` and checks both cases: the exact two keys, the exact body, the 200 and 503 codes, and the `no-store` header. The builder says the test was written first and failed on the missing modules.
- The builder's check on a production build (200 healthy, 503 with the database address broken, reason in the log only) agrees. T046 remains open, as it should.

## Findings

None.
