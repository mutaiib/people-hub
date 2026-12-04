VERDICT: IN SCOPE

# Batch 09b audit: T014a, T023a with the F3 comment fix (scope and process)

## 1. Out-of-scope items

None.

| Change | Task |
|---|---|
| `lib/data/connection-security.ts` (new), one export `connectionSecurity()` | T014a |
| `lib/data/connection-security.test.ts` (new), the three checks the task lists | T014a |
| `lib/data/db.ts:4,12` import, and the spread in place of `ssl: "require"` | T014a |
| `scripts/seed.ts:5,26` the same swap | T014a |
| `supabase/prod-ca-2021.crt` (new) | T014a; named in plan.md and research.md section 0 |
| `lib/auth/session.test.ts` (new) | T023a |
| `lib/domain/sign-in.ts:8-11` comment only; the pattern is unchanged | T023a (F3) |
| `specs/001-foundation/tasks.md` | ticks for T014a and T023a only (compared with HEAD) |

## 2. Certificate (checked with openssl)

- Subject and issuer: `C = US, ST = Delware, L = New Castle, O = Supabase Inc, CN = Supabase Root 2021 CA`
- Valid: 28 Apr 2021 to 26 Apr 2031. `CA:TRUE`. It verifies against itself.
- SHA-256: `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`.
  **It matches the fingerprint in T014a.**
- One `BEGIN` block, no private key, not ignored by git.

## 3. T023a: can the tests fail?

**Yes.** I ran `session.test.ts` on a fresh copy in the scratchpad and changed `session.ts` one
setting at a time. The repo was not touched.

| Copy of `session.ts` | Result |
|---|---|
| unchanged | 9 passed |
| `httpOnly: false` | 2 failed, 7 passed |
| `sameSite: "none"` | 2 failed, 7 passed |
| `secure: false` always | 1 failed ("marks the cookie secure in production"), 8 passed |
| `maxAge: 3600` added | 2 failed, 7 passed |

## 4. Process

- `npm test` in the repo: 10 files, 125 tests passed.
- `git diff lib/auth/session.ts` is empty.
- The T014a grep for `ssl: 'require'` or `rejectUnauthorized: false` in `lib` and `scripts` prints
  nothing.
- No change to `package.json`, `package-lock.json`, or any spec file other than the two ticks.
- No new commit (HEAD is `b621d33`). No `NEXT_PUBLIC` in `app`, `components`, `lib` or `scripts`.
- Nothing from a later task: `scripts/db-migrate.sh` is unchanged (T041), no `db-check.ts` (T042).

## 5. Notes (no change to the verdict)

- `lib/auth/session.test.ts:113` (round trip), `:110` and `:136` (`get` called with `ph_session`),
  and `:148-149` (`clearSession` sets nothing, then reads as signed out) go a little past the task's
  list. The builder declared this. All test T023 code inside the file T023a names, so I do not count
  them as out of scope. The changed-signature test (`:126`) falls under "a changed token".
- The builder ran `npm run db:seed`, which wipes and reloads the database. T014a's done-check asks
  for it. Under plan amendment A5 there is one database for the laptop and the live site, while
  `_common.md` says "Never touch the live database". Coordinator: the builder report calls it the
  dev database (`peoplehub-dev`). Make sure the owner knows a seed run reloads what the live site
  reads, and consider rewording that line in `_common.md`.
- T014a says the coordinator puts the certificate at `supabase/prod-ca-2021.crt`. The builder report
  speaks of a "source file" and "the copy", so the builder seems to have copied it in. The
  fingerprint matches, so the content is right. Coordinator: confirm that was the intended handover.

## 6. Not checked by me

- Test-first order for T014a (I rely on the builder's recorded failing run).
- `npm run lint`, `npm run build`, `npm run db:seed`, the sign-in page, and the self-signed
  certificate connection. These are the builder's results. I did not open any `.env*.local` file or
  connect to the database.
