# Batch 09b: builder report (T014a, T023a with the F3 comment fix)

Date: 2026-12-04. Stopped after T023a. Nothing committed.

Both tasks are done and ticked. `npm test`, lint and build pass.

## 1. Tasks done

| Task | Who |
|---|---|
| T014a | builder (the task has no `[Rule]` tag) |
| T023a `[Rule]`, including the `lib/domain/sign-in.ts` comment | Opus subagent |

## 2. Files changed (`git status --short -uall`)

```
 M lib/data/db.ts                            T014a: ...connectionSecurity() for ssl: "require", plus its import
 M lib/domain/sign-in.ts                     T023a: comment above UUID_PATTERN only
 M scripts/seed.ts                           T014a: the same swap, plus its import
 M specs/001-foundation/tasks.md             ticks for T014a and T023a
?? lib/auth/session.test.ts                  T023a
?? lib/data/connection-security.test.ts      T014a
?? lib/data/connection-security.ts           T014a
?? supabase/prod-ca-2021.crt                 T014a
?? specs/001-foundation/delivery/batch-09b-builder.md   (this report)
```

Also modified, not mine: `specs/001-foundation/delivery/log.md`.
`git diff lib/auth/session.ts` is empty.

## 3. The certificate

Checked with `openssl x509` on the source file, then again on the copy:

```
subject=C = US, ST = Delware, L = New Castle, O = Supabase Inc, CN = Supabase Root 2021 CA
notAfter=Apr 26 10:56:53 2031 GMT
sha256 Fingerprint=80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA
```

It matches. The source file held one certificate and no private key. Git does not ignore the copy.
("Delware" is the certificate's own spelling.)

## 4. Test output

**T014a, test first** (before `connection-security.ts` existed):

```
lib/data/connection-security.test.ts(2,36): error TS2307: Cannot find module '@/lib/data/connection-security' or its corresponding type declarations.
 Test Files  1 failed (1)
      Tests  no tests
```

**Final run, after both tasks:**

```
 Test Files  10 passed (10)
      Tests  125 passed (125)
```

`npm run lint`: exit 0. `npm run build`: passes.

**T023a, the tests can fail** (subagent, on a flipped scratchpad copy; not rerun by me). An
unchanged copy in the same setup gave 9 passed.
- `httpOnly: false`: 2 failed, 7 passed (the two cookie-options tests).
- `sameSite: "none"`: 2 failed, 7 passed (the same two).

## 5. T014a done-checks (dev database, `peoplehub-dev`)

| Check | Result |
|---|---|
| `grep -rnE "ssl: *['\"]require\|rejectUnauthorized: *false" lib scripts` prints nothing | pass |
| `npm run db:seed` loads the company (session pooler, port 5432) | pass: 6 departments, 150 employees, 4 leave types, 891 allocations, 20 requests, 8 holidays, 48 onboarding tasks, 0 log rows, 1 policy |
| Sign-in page lists the six people in `npm run dev` (transaction pooler, port 6543) | pass: HTTP 200; Priya, Arjun, Sara, Vikram, Kabir, Meera. Checked with `curl`, not a browser |
| Throwaway script, self-signed `CN=not-supabase` as `ca`, `DATABASE_ADMIN_URL` | pass: fails, `SELF_SIGNED_CERT_IN_CHAIN`, "self-signed certificate in certificate chain" |
| Control in the same script, with `supabase/prod-ca-2021.crt` | connects |

No `AUTH_METHOD_REFUSED` on either pooler. The seed wiped and reloaded the one database, as it
does every time.

**Not checked:** a production server (`npm start`) reaching the database with the certificate file;
a server with a good chain but the wrong host name; the "Enforce SSL" dashboard switch (T008, owner).
`scripts/db-migrate.sh` does not check the certificate yet; T041 adds that.

## 6. Questions

None.

## 7. Deviations from the task text

- T023a: the subagent added three small checks the task does not list, in the same test file: a
  swapped id with the old signature, `get` called with `ph_session`, and `clearSession` setting
  nothing.
- T014a: the throwaway script also ran the control connection above.
- Otherwise none.

## 8. Parking-lot ideas

None added.
