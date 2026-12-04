# Doc amendment A6: planner report

Date: 2026-12-04. Approval: `delivery/log.md`, coordinator decisions at 00:43 and 00:46.
Sources: `delivery/phase-foundational-reviewer.md` (F1, F2, F3) and
`delivery/batch-10-reviewer.md` (D1).

**Done:** two new tasks (T014a, T023a) and matching wording in `research.md`,
`contracts/routes.md`, `quickstart.md`, `plan.md` and `tasks.md`. `spec.md` did not change: no
requirement speaks of how the connection is secured or how the page reloads. I ticked nothing and
committed nothing. There are now 57 tasks.

**Analyze:** no critical finding. Two things must happen before the fix batch starts (Z1). One
gap is left open for the coordinator to decide (Z2).

Paths are inside `specs/001-foundation/` unless they start with another folder.

## 1. F1: check the server before sending the password

### What I checked in the installed driver (postgres.js 4.2.0)

The reviewer's reading is right.

- `ssl: 'require'` turns the certificate check off: `node_modules/postgres/src/socket.js:21-22`.
- An `ssl` object with a `ca` is used as given, so `rejectUnauthorized: true` applies:
  `socket.js:23` and `:26-34`.
- The host name is checked too: the driver passes the host as `servername` (`socket.js:148-151`).
- Both `require_auth` and `channel_binding` exist: `node_modules/postgres/src/index.js:520-521`,
  `:636-657`. With `require_auth` set, any other request from the server ends the connection
  before anything is sent (`node_modules/postgres/src/startup.js:276-283`, `:299`).

### Which one: `require_auth: 'scram-sha-256'`

- `channel_binding: 'require'` works only if the server offers SCRAM-SHA-256-PLUS
  (`startup.js:319-322`). Nobody has shown that Supabase's pooler offers it, and I may not connect
  to find out. If it does not, every connection would fail.
- `require_auth: 'scram-sha-256'` needs only plain SCRAM. It refuses a plain password, MD5, and a
  server that lets the client in with no check at all.
- With the certificate check, an impostor cannot get as far as asking. `require_auth` is the
  second lock.

The task's done-check proves it against the real pooler on both addresses. If the pooler does not
speak SCRAM, the connection fails with `AUTH_METHOD_REFUSED`; the task says to stop and report,
not to loosen the setting.

### New task T014a (`tasks.md:75`, right after T014, not `[Rule]`)

> T014a Make every database connection check the server before it sends a password (this
> replaces `ssl: 'require'` in T014 and T017). The coordinator puts Supabase's public root
> certificate at `supabase/prod-ca-2021.crt`; run `openssl x509 -in supabase/prod-ca-2021.crt
> -noout -subject -enddate -fingerprint -sha256` and stop unless it shows `Supabase Root 2021 CA`,
> an end date in 2031 and the SHA-256 fingerprint `80:70:25:AD:…:CA:FA`. Write
> `lib/data/connection-security.test.ts` first, watch it fail, then create
> `lib/data/connection-security.ts` (no `server-only` import, so scripts can use it; it holds no
> secret): `connectionSecurity()` returns `{ ssl: { ca, rejectUnauthorized: true }, require_auth:
> 'scram-sha-256' }`, where `ca` is the text of that file, read on the first call from
> `process.cwd()`. … In `lib/data/db.ts` and `scripts/seed.ts`, put `...connectionSecurity()` in
> place of `ssl: 'require'` and change nothing else.

(The file has the full fingerprint and the test's three checks.)

Done-checks in the task:

1. `npm test`, `npm run lint` and `npm run build` pass.
2. `grep -rnE "ssl: *['\"]require|rejectUnauthorized: *false" lib scripts` prints nothing.
3. `npm run db:seed` loads the company (session pooler), and the sign-in page lists the six people
   in `npm run dev` (transaction pooler).
4. A throwaway scratchpad script that connects with a freshly made self-signed certificate as `ca`
   fails with a certificate error. This shows the check is really on.

Why one helper file: three clients need the same settings (`db.ts`, `seed.ts`, and `db-check.ts`
in T042). One place means one thing to review. It reads the file on first call, so the lazy start
that T022 added to `db.ts` still holds and `lib/data/db.test.ts` must still pass.

### Other changes for F1

| Where | Change |
|---|---|
| `tasks.md:39-40`, "Rules for every task" | New bullet: every `postgres` client takes `...connectionSecurity()`; never write `ssl: 'require'`; where a ticked task says it, T014a replaces that part. This covers any later script that connects |
| T042 (`tasks.md:146`) | "Connect with `DATABASE_ADMIN_URL` and `ssl: 'require'`" → "… and `...connectionSecurity()` (T014a)" |
| T008, owner (`tasks.md:55`) | Added: switch on "Enforce SSL on incoming connections" in the Supabase dashboard |
| `research.md:16-28`, section 0 (was one line, `research.md:16`) | The one line on `ssl: 'require'` is replaced by five: what every connection now does, why not `ssl: 'require'`, why not `channel_binding`, and that "Enforce SSL" is on |
| `quickstart.md:10` | "Enforce SSL on incoming connections" is on for the project |
| `plan.md`, source tree | Two new lines: `lib/data/connection-security.ts` and `supabase/prod-ca-2021.crt` |
| `tasks.md` order (`tasks.md:201-203`) | T014a needs T014 and T017 and comes before T042 |

T014, T017 and T041 are not edited. T014 and T017 are ticked; T014a reworks their files. T041
never named `ssl`; it finishes `scripts/seed.ts`, which T014a will already have changed.

## 2. F2 and F3: session cookie tests, and the wrong comment

New task T023a (`tasks.md:91`, right after T023, `[Rule]`, so it runs on Opus):

> T023a [Rule] Write `lib/auth/session.test.ts` for the code T023 made. The code exists, so these
> tests must pass as written; do not change `lib/auth/session.ts`. Mock `next/headers` … and mock
> `@/lib/config` to give a fixed `SESSION_SECRET`. Test: `setSession(id)` sets exactly one cookie
> named `ph_session`, whose value `verifySession` turns back into the id, with options exactly
> `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `secure: false`, and no `maxAge` or `expires`;
> with `NODE_ENV` set to `production`, `secure` is `true`; `readSessionEmployeeId()` returns the
> id for a good token, and `null` for a changed token and for no cookie; `clearSession()` deletes
> `ph_session`. To show the tests can fail: … flip `httpOnly` to `false`, then `sameSite` to
> `'none'`, and report that the test fails each time. Also correct the comment above
> `UUID_PATTERN` in `lib/domain/sign-in.ts` … Leave the pattern as it is. Done when `npm test`
> passes and `git diff lib/auth/session.ts` is empty.

- The tests match what T023 asked the code to do (`tasks.md:90`) and what the reviewer listed.
- F3 is in this task, not in T014a, because `lib/domain/sign-in.ts` is rule code. A `[Rule]` task
  on Opus should be the one to touch it, even for a comment.
- T023a is added to the `[Rule]` list (`tasks.md:214`). It is not in the test-first pairs: the
  code came first, and this task repairs that.

## 3. D1: "full page load"

The builder and the reviewer are right. Next's own docs say so:

- "In a Server Action, `redirect` performs a client-side navigation when JavaScript is available.
  Without JavaScript, the form submission uses a 303"
  (`node_modules/next/dist/docs/app/guides/redirecting.md:83`).
- The client cache "can be invalidated programmatically with … `cookies.set`, or `cookies.delete`"
  (`node_modules/next/dist/docs/app/glossary.md:51`).

The reviewer also read the code that does it
(`node_modules/next/dist/server/app-render/action-handler.js:121-124`). I cite the docs in
research.md, because they are the stable source.

`contracts/routes.md:63-64`:

```diff
-Both are form posts followed by a full page load.
+Both are form posts. The new page appears without a full page load. Because each action sets or
+deletes the session cookie, the browser drops every page it had kept for the previous person.
```

`research.md:149-155`, section 4, "No stale content after a switch", second bullet:

```diff
-- Sign-in and "Switch user" are plain form posts followed by a redirect. That is a full page load,
-  which drops anything the browser's in-page router had kept.
+- Sign-in and "Switch user" are plain form posts to a server action that sets or deletes the
+  session cookie and then redirects. With JavaScript on, the redirect is an in-page navigation,
+  not a full page load. Because the action changed a cookie, Next drops every page the browser's
+  in-page router had kept, and draws the new page for the new person. (Next's own docs: … )
+  Without JavaScript the form post is a normal full page load.
```

What the visitor is promised has not changed (`spec.md:150`: content from the previous person
never shows after a switch). Only the explanation changed. No code change.

T037 (`tasks.md:130`) keeps its stale-content check. Added: do the Back-button check on a
production build, because it relies on how Next behaves, and confirm there that a signed-in page's
`Cache-Control` header contains `no-store` (`contracts/routes.md:32`). The builder had not checked
that header.

T031 (`tasks.md:113`): added a note that in batch 10 every line passed except "a signed-out
visitor at an unknown address is sent to the sign-in list", that T034 builds that, and that the
line is checked again after T034 before T031 is ticked.

## 4. `/speckit-analyze` result

Run on the changed files. It reads only. I skipped its optional commit hooks.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| Z1 | Order | MEDIUM | `tasks.md:75`, `tasks.md:55` | Two things T014a relies on are not there yet: the file `supabase/prod-ca-2021.crt` is not in the repo, and "Enforce SSL" is not yet on. Until T014a runs, `lib/data/db.ts:11` and `scripts/seed.ts:25` still say `ssl: "require"` | Coordinator adds the file before the fix batch and switches the setting on after it, as planned. The setting does not block T014a |
| Z2 | Underspecification | MEDIUM, a choice | `scripts/db-migrate.sh`, `tasks.md:54` (T007), `tasks.md:145` (T041) | `npm run db:migrate` does not use our driver. It hands the admin address to the Supabase CLI, which opens its own connection. Nothing in the docs makes that connection check the certificate. So F1 is closed for the app, the seed and `db:check`, and still open for migrations | Not applied; not in A6. Likely fix: have the script add `sslmode=verify-full` and `sslrootcert=supabase/prod-ca-2021.crt` to the address it passes. I have not verified that the CLI honours them; the coordinator's `psql` test suggests the address form works. It could ride on T041, which already reworks that script |
| Z3 | Underspecification | LOW | `tasks.md:75` | `connectionSecurity()` reads the certificate from `process.cwd()`. That is the repo root for `npm run dev`, the scripts, and `npm start` on Render (`render.yaml`). If it were ever not, the app could not reach its data, and `/api/status` would say so | No change. T055 on the live URL is the proof |
| Z4 | Underspecification | LOW | `lib/data/employees.ts:35-47` | The reviewer's F2 also notes that `getSessionUser` has no test. It needs a database, and the reviewer's fix list does not ask for one | No change. Browser checks (T031, T037) and T050 cover it |
| Z5 | Underspecification | LOW | `quickstart.md`, `research.md:55` | The reviewer's note on two tabs of one browser: the second tab keeps its old page until it navigates. research.md sets one signed-in person per browser, and T037 tests two browsers | No change. A two-tab line in the quickstart would be a new check no doc asks for; say if you want it |
| Z6 | Consequence | LOW | `tasks.md:75` | The root certificate ends in 2031. Supabase could also change its root before then. Connections would then fail closed | No change. The error will name the certificate |
| Z7 | Constitution (Principle III) | LOW | `tasks.md:91` | T023a tests rule code after it was written. That is the repair for a gap in T023's text, not a new exception | None. The "show it can fail" step stands in for "watch it fail" |

`[Rule]` check: T023a is tagged. T014a is not, by the coordinator's decision; the database
connection is not on the `AGENTS.md` list (`AGENTS.md:29-36`), so that is consistent.

| Check | Result |
|---|---|
| Requirements (FR and SC) | 30, all with at least one task (100%). The coverage table rows are unchanged |
| Tasks | 57, each ID used once (T014a and T023a are new). 29 ticked, none by me |
| Tasks with no requirement | T014a and T023a come from the constitution, not a requirement. Both are named in the "Also covered" line (`tasks.md:293-296`) |
| Counts line | Updated: "57 tasks … Foundational 20" (`tasks.md:315`) |
| Leftover wording | `ssl: 'require'` remains only in ticked T014 and T017 (the new rules bullet covers them) and in research.md's "why not". "Full page load" remains only where the docs now say there is none |
| New dependency, route, table, column, screen text | None. New files: `supabase/prod-ca-2021.crt`, `lib/data/connection-security.ts` and its test, `lib/auth/session.test.ts` |
| Critical / High / Medium / Low | 0 / 0 / 2 / 5 |

## 5. Next steps

1. Coordinator: add `supabase/prod-ca-2021.crt`; decide Z2.
2. Fix batch: T014a (Sonnet) and T023a (Opus).
3. Coordinator: switch on "Enforce SSL on incoming connections", then note T008.
4. `batch-plan.md` (the coordinator's file) needs the two new tasks.

## Follow-up

Z2 is applied (coordinator approved): T041 (`tasks.md:145`) now has `scripts/db-migrate.sh` add `sslmode=verify-full` and `sslrootcert=supabase/prod-ca-2021.crt` to the address it gives the Supabase CLI, with the done-check that `npm run db:migrate` still runs without an error; if the CLI refuses the parameters, the builder stops and reports. Nothing else changed, nothing ticked.
