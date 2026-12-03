VERDICT: CHANGES

# Phase-end review: 001 US1 (T027–T031) and fix batch 09b (T014a, T023a, F3)

Range: `git diff 652d1ac bc62033` (3 commits: 8946359, b621d33, bc62033). I did not look at uncommitted files.

## What I ran

- `npm test` and `npx eslint` on a clean copy of bc62033 (`git archive`, in the scratchpad): tsc is clean, 125 of 125 tests pass (10 files), lint is clean.
- `openssl x509` on the committed `supabase/prod-ca-2021.crt`: subject `Supabase Root 2021 CA`, ends 26 Apr 2031, SHA-256 `80:70:25:AD:…:CA:FA`. This matches T014a.
- **code-review** skill (high) on 652d1ac..bc62033: no blockers, 5 nits. I kept 2 of them (below) and dropped 3 (see "Dropped").
- **security-review** skill: **it did not run.** Its setup runs `git diff origin/HEAD...`, and this repo has no `origin/HEAD`, so the skill stopped before it started. I did the security pass by hand on the same range instead (see "Security pass"). If the owner wants the skill's own run, `git remote set-head origin main` would let it start. That changes git config, so it is the coordinator's call.

## Findings

### R1. T027 `app/sign-in/actions.ts:14` and `:29`: the sign-in actions have no test. Severity: minor (gap in the task text)

- **Rule:** AGENTS.md, "Rule code is test-first: write the test, watch it fail, then write the code". AGENTS.md also counts "How the server knows who is signed in (the demo session)" as `[Rule]`. tasks.md:214 lists T027 as `[Rule]`.
- **What is wrong:** no test imports `app/sign-in/actions.ts`. `checkSignIn` is tested, but the action is where the security outcome happens: it must call `setSession` only after `checkSignIn` says yes, and `switchUser` must call `clearSession`. If someone later calls `setSession` before checking `result.ok`, a refused or Exited id gets a session and no test fails. T027 has no test-first pair (tasks.md:210), so the builder followed the task as written. This is the same kind of gap as the Foundational review's F2 (session.ts), which A6 closed with T023a.
- **Fix (planner):** add a T023a-style task, "T027a [Rule] Write `app/sign-in/actions.test.ts`". Mock `next/navigation` (`redirect` throws a marker), `@/lib/auth/session` and `@/lib/data/employees`. Test that:
  - a refused id (not a UUID, not on the list, or Exited) redirects to `/sign-in?error=cant_sign_in` and never calls `setSession`;
  - a listed id calls `setSession(id)` before `redirect('/')`;
  - `switchUser` calls `clearSession()` and then `redirect('/sign-in')`.

  Show that the test can fail by moving `setSession` above the refusal check in a change you undo at once.

### R2. T014a `lib/data/connection-security.test.ts:16`: the test does not pin which certificate is trusted. Severity: minor (gap in the task text)

- **Rule:** research.md §0 says every connection checks the server against "Supabase's public root certificate … ('Supabase Root 2021 CA', valid to 2031)". T014a pins the SHA-256 fingerprint, but only in a one-off manual `openssl` check.
- **What is wrong:** the test only checks that the file contains `BEGIN CERTIFICATE`. If the file is replaced with any other CA, for example a self-signed one for a local proxy, `npm test` stays green, and every client then trusts a server that is not Supabase. The protection T014a added can be undone without any test failing.
- **Fix (planner, then builder):** in the same test, add `new X509Certificate(connectionSecurity().ssl.ca).fingerprint256 === "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA"` (from `node:crypto`). Also check that the subject includes `CN=Supabase Root 2021 CA`. This is a test-only change and touches no code.

## Security pass (by hand, in place of the skill)

I checked each item against the code at bc62033 and found no new problems.

- **Sign-in action (T027):** every redirect goes to a fixed address (no open redirect). The `error` query value is only compared with a fixed string and never shown (no injected text). The session is set only after `checkSignIn` says yes and the value is a string. Next.js server actions check the request's Origin against its Host, so another site can't sign a visitor in or out. `switchUser` needs no grant, and it only deletes the visitor's own cookie.
- **Session (T023, T023a):** `ph_session` is HttpOnly, SameSite=Lax, Path=/, and Secure in production. The token is an HMAC, compared in constant time after a length check, and the tests cover an edited id and an edited signature. A token that never expires is the design in research.md §1, not a defect.
- **Guard use (T029, T030):** the layout calls `requireUser()`, and each of the 8 pages calls `authorize('section.view', …)` itself and shows `<NoAccess />` when refused. The menu is built only from `visibleSections()`. The client component `Menu` receives only id, label and href. No server-only module or secret reaches a client component.
- **Database encryption (T014a):** `ssl: { ca, rejectUnauthorized: true }` is passed straight into `tls.connect`, and postgres.js sets `servername` to the host (`node_modules/postgres/src/socket.js:56,151`), so the hostname is checked too. An explicit `o.ssl` wins over `sslmode` in the address and over `PGSSLMODE` (`postgres/src/index.js`, parseOptions). postgres.js does enforce `require_auth: 'scram-sha-256'` (`postgres/src/startup.js:276-300`): it refuses cleartext, MD5 and a server that skips sign-in ("none") with `AUTH_METHOD_REFUSED`. No `ssl: 'require'` and no `rejectUnauthorized: false` remain in `lib` or `scripts`.
- **Skipped because the log already routes them:** a non-UUID session id raising a database error (→ T050); a grant not bound to its target, a mutable grant, and a grant forged by a type cast (→ planner2 / T050); a signed-out visitor at an unknown address (→ T034).

## Dropped code-review nits (not real problems)

- `connection-security.ts:12` reads the certificate from `process.cwd()`. T014a requires exactly this, and every npm script runs from the repo root.
- `app/sign-in/error.tsx:14` says "We can't load the sample users" even when the sign-in action fails. That only happens when the server is set up wrongly (for example no `SESSION_SECRET`), and contracts/routes.md defines no other text.
- The error boundaries don't log `error` in the browser. Next already logs server errors on the server, and no task or contract asks for browser logging.

## Other checks

- `[Rule]` tasks ran in Opus: batch-10-builder.md:12 (T027) and batch-09b-builder.md:12 (T023a) both say "Opus subagent". batch-10-builder.md:71 also says no test file was added because T027 to T030 name none. That supports R1 being a gap in the task text, not a builder error.
- Screen text in T028–T030 matches contracts/routes.md word for word: heading, notice, error, empty state, button format, the 8 placeholder lines, "You don't have access to this", "Go to Home", "Something went wrong" and "Try again".
- `retry` on the error pages is the right prop name for Next.js 16.5 (`node_modules/next/dist/client/components/error-boundary.js:113-114`).
