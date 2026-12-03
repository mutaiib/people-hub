VERDICT: IN SCOPE

# Batch 13: auditor report (T040, T042, T044, T045)

Date: 2026-12-04. Scope and process only, not code quality.

## Out-of-scope items

None.

## Needs a coordinator decision (a run, not a change in the diff)

The builder ran `npm run db:check` and a "real settings" check of `/api/status` against the database.
- contracts/seed.md: there is **one** database, `peoplehub-dev`, and the live site uses it. The
  builder calls it "DEV" and also says the live site uses it.
- `_common.md` says "Never touch the live database".
- `db:check` sends inserts and updates, in a transaction that is rolled back. Running it is T043,
  which is not in this batch. T042 only asks to create the script.
- The builder reports the same row counts and content hash before and after. I did not verify this.

Nothing in the diff comes from the run, so the verdict is not changed. Please confirm the run was
allowed, or say how `_common.md` applies when dev and live are the same database.

## Changes checked

| Change | Task |
|---|---|
| `lib/seed/holidays.ts` | T040 |
| `lib/seed/generate.test.ts` (holiday tests) | T040 |
| `scripts/db-check.ts` (new; plan.md:188) | T042 |
| `lib/data/status.ts` (new; plan.md:181) | T044 |
| `app/api/status/route.ts` (new) | T044 |
| `app/api/status/route.test.ts` (new) | T045 |
| `specs/001-foundation/tasks.md`: four ticks, no other change | batch |

## T040: dates checked against the cited orders

I downloaded all three URLs in the file's comment. All three loaded.

- 2027 (dated July 2026, F.No.12/2/2023-JCA), Annexure-I, read as text: **all 17 entries match**,
  including 10 Mar Id-ul-Fitr, 23 Mar Holi, 17 May Bakrid, 29 Oct Diwali and 14 Nov Guru Nanak.
  Independence Day and Id-e-Milad are both 15 August in the order.
- 2026 (dated 3 July 2025), Annexure-I, read from the page image: **all 17 entries match**, with
  Bakrid as printed (27 May) before the change.
- 2026 change (F.No.12/3/2023-JCA, May 2026), read from the page image: Bakrid moves from 27 to
  28 May. `holidays.ts` has 28 May.
- The source and the date checked are in the comment at the top of the file, as the task asks.
- I did not search for later changes to either year.

The two holiday tests match the task. The builder says they passed on the first run. T040 does not
ask for fail-first.

## /api/status against contracts/status.md: matches

| Contract | Code |
|---|---|
| `GET`, open to everyone, no sign-in | route.ts:7; on the guard test's public list |
| JSON with exactly `version` and `status` | route.ts:9-12 |
| `healthy` with 200, `cant_reach_data` with 503 | route.ts:10-11 |
| `Cache-Control: no-store` | route.ts:11 |
| No cookie | none set; no `proxy.ts` or `middleware.ts` |
| One `select 1`, 3-second limit, reads no table | status.ts:4, 14-21 |
| Failure reason to the server log only | status.ts:23-25 returns only `false` |
| `version`: first 7 characters of `RENDER_GIT_COMMIT`, or `dev` | `getVersion()` in lib/config.ts |
| `dynamic = 'force-dynamic'` (T044) | route.ts:4 |

`pingDatabase()` takes no grant. It is one of the three on the fixed list in research.md section 3.

## T042 and T045
- T042: every bad change and every shape and lockdown check in contracts/seed.md and the task is
  there, and nothing else. The made-up rows (db-check.ts:65-79) are needed to try the changes and
  are inside the rolled-back transaction. One line per check; exit code 1 on a failure.
- T045: mocks both modules; checks the two keys, 200 and 503, and `no-store`.

## Process
- Ticks match the batch. T041, T043 and T046 are unticked.
- No spec, plan or contract edits. No new commit: HEAD is `a8afa3b`.
- `package.json` is not changed: no new dependency. No table or column. The only new route is
  `/api/status`. No new screen text. No `NEXT_PUBLIC_*`.
- Nothing from a later phase or task. The old `db:*:live` scripts are still there (T041).
- `npm test`, run by me: 14 files, 422 tests passed.
- I did not rerun lint, build, `db:check` or the live `/api/status` check (they use `.env.local`).

## Notes (not scope findings)
1. T040 says "about 15 a year"; the list has 17 dates in 2026 and 16 in 2027. It follows the
   official list.
2. T040: some names differ from the orders ("Gandhi Jayanti" for "Mahatma Gandhi's Birthday", and
   the joined 15 August 2027 entry). No contract fixes holiday names.
3. Builder questions 1 to 3 (the joined name, Delhi as the list, reseeding at T043) are open. T043
   will reseed the database the live site uses.

## Not checked
`.delivery/`, `.env*.local` and `specs/001-foundation/delivery/` as changes (ignored, as told). From
that folder I read only the builder report.
