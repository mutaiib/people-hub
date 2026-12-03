VERDICT: CHANGES

# Phase review: 001 Foundational (T009–T026), range 3d8b4ca..652d1ac

Reviewer (Opus). Read-only. I reviewed the committed range only. I did not look at the working tree.

## 0. What I ran

| Check | Result |
|---|---|
| `npm test` (tsc --noEmit + vitest) on a clean copy of 652d1ac (`git archive`, node_modules linked) | 8 files, 113 tests pass; tsc clean, including `lib/auth/grant.type-test.ts` |
| `npx eslint` on the same copy | exit 0 |
| `code-review` skill, level high, on 3d8b4ca..652d1ac | ran; 8 candidates, checked below |
| `security-review` skill | **could not start**: it runs `git diff origin/HEAD...` and this clone has no `origin/HEAD`. Setting it changes git refs, which my role forbids. Instead, a separate Opus subagent did the same review on the clean copy, reading the library source; 3 candidates, checked below |
| [Rule] tasks done on Opus | yes: T010, T018 (batch-04-builder.md:11,13), T011/T019/T021 (log 23:52), T013 (batch-06-builder.md:12), T022/T023 (batch-07-builder.md:11-12), T024 (batch-08-builder.md:11), T025 (batch-09-builder.md:11) |

Nothing found in: the token format and its check, cookie flags, the guard's handling of Exited people, every `section.view` cell of `can()` (it matches contracts/permissions.md:56-67), `visibleSections` (built only from `can()`), SQL injection (tagged templates only; seed table names come from a fixed list), secrets reaching the browser (no `NEXT_PUBLIC_`; every server file imports `server-only`), the migration compared with data-model.md, and the screen text compared with contracts/routes.md.

## 1. Findings

### F1 — major — T014, T017 (and the T042 text) — the database password can go out in plain text to an impostor server

- **Where:** `lib/data/db.ts:11` (`ssl: "require"`), `scripts/seed.ts:25` (same). tasks.md T042 asks `db-check.ts` to do the same.
- **What's wrong:** In postgres.js 4.2.0, `ssl: 'require'` turns off the certificate check (`node_modules/postgres/src/socket.js:21-22`: `rejectUnauthorized: false`). The client also answers a server's request for a cleartext (type 3) or MD5 (type 5) password. It refuses only when `channel_binding` is `'require'` (`node_modules/postgres/src/startup.js:302-307`), and the default is `'prefer'` (`index.js:520`). The `ssl` option in code also beats `sslmode` in the URL (`index.js:552`: `k in o` wins), so the owner cannot fix this through the setting.
- **Failure:** Someone on the network path between a laptop running `npm run db:seed` or `next dev` and the Supabase pooler shows any certificate and asks for a cleartext password. The client sends the `postgres.<ref>` password. That role owns every table. Since A5 there is only one database, so this is also the live data.
- **Rule broken:** Constitution II, "Secrets MUST stay on the server". research.md:15 says the aim is an "encrypted link", but with no certificate check it gives no protection against an impostor server. The builder followed T014 and T017 word for word, so this is a **task-text gap** for the planner, not a builder error.
- **Already known:** half of it. The missing certificate check was noted "for T050" in batch-06-builder.md:157 and batch-06-reviewer.md:198, but log.md does not route it. The cleartext and MD5 downgrade, and the URL being unable to override `ssl`, are new.
- **Fix (planner amends research.md §0, T014, T017, T042; a builder then makes the change):**
  - Use `ssl: { ca: <Supabase root CA>, rejectUnauthorized: true }` on every client.
  - Add `require_auth: 'scram-sha-256'`. This refuses cleartext and MD5. `channel_binding: 'require'` is an alternative if the pooler supports it.

### F2 — minor — T023 [Rule] — the session cookie code has no test

- **Where:** `lib/auth/session.ts:11-30`. Also `getSessionUser` in `lib/data/employees.ts:35-47`. `lib/auth/guard.test.ts` mocks both away.
- **Rule broken:** AGENTS.md, "Rule code is test-first", and its [Rule] list includes "How the server knows who is signed in". Nothing tests the cookie flags (`httpOnly`, `secure` in production, `sameSite: 'lax'`, no `maxAge`/`expires`) or the cookie name. A regression in any of them would pass every test.
- **Cause:** the T023 text (tasks.md:87) asks for no test, and batch 07 passed it as written. This is a **task-text gap** for the planner.
- **Fix:** add a test-first task, for example in T050 or as T023a. Mock `next/headers` `cookies()` and check that `setSession` writes `ph_session` with exactly those options, that `readSessionEmployeeId` returns the id for a good token and null for a bad one or no cookie, and that `clearSession` deletes `ph_session`.

### F3 — minor — T011 — a wrong comment in rule code

- **Where:** `lib/domain/sign-in.ts:9-11`.
- **What's wrong:** It says "Ids built from a hash (T016) carry no fixed version or variant bits." But `idFor` in `lib/seed/generate.ts:111-115` sets version `4` and the RFC variant (`8`–`b`). The pattern is right to accept any version (it must not depend on the seed's format), but the stated reason is false. A later editor could tighten or loosen the pattern for the wrong reason.
- **Rule broken:** Constitution VIII (docs must be plain and correct). Minor.
- **Fix:** change the comment to say why: sign-in must accept any well-formed UUID, whatever produced it. Leave the pattern as it is.

## 2. Grant hardening already routed (not repeated as findings)

From log.md 2026-12-04 00:32 (coordinator decision on batch 09's questions):

| # | Point | Routed to |
|---|---|---|
| Q1 | A grant is not bound to its target. `Grant` holds `user` and `action`, and `assertGrant` (`lib/auth/guard.ts:52`) checks only the action. So a grant for one employee passes a data function for another | planner2: 002 contracts bind grants to their target before any per-person read ships |
| Q2 | The grant object can be changed after it is made | T050 security review, fixed test-first |
| Q3 | A grant can be forged with a type cast. There is no runtime brand check | T050 security review, fixed test-first |

The code-review skill raised Q1 again, rated important. It is the same point, so I did not count it twice. It must be closed before 002 adds the first per-person data function.

Other items already routed or decided, also not repeated:
- Lint import boundary bypassed by dynamic import or odd relative paths (log 23:26 F4; 23:33) → T050.
- A non-UUID id inside a validly signed cookie raises a database error instead of null (log 00:21) → T050.
- The cookie has no expiry and cannot be revoked. Accepted in research.md:57-58 ("Known limit").
- `scripts/seed.ts` has no safety checks (T017 text). T041 adds them.
- The lockdown points X4 (functions still callable through `PUBLIC`), X5 (`service_role` gets rights on later tables again) and X6 (default-rights changes cover only the migrating role) were ruled "no change" in docs-a4-planner.md:106-108 and log 00:01. Both reviews raised X4 and X5 again. I did not reopen them. One fact for whoever writes the later migration that X4 relies on: Postgres does not let `alter default privileges in schema public revoke … from public` remove the built-in EXECUTE that PUBLIC gets on functions, because per-schema defaults only add to the global ones. That migration needs the global form (`alter default privileges revoke execute on functions from public;`, with no `in schema`) or a revoke on each function.

## 3. Raised by the skills and rejected

| Candidate | Why rejected |
|---|---|
| Seed breaks for sizes well below 150 (`generate.ts:379`) | data-model.md defines only sizes 150 and 500, and `--size` is T041's job. Nothing calls it with other sizes |
| Seed years are fixed at 2026 and 2027 (`generate.ts:329`) | That is what data-model.md says (891 allocations = 2026 + 2027) |
| A rejection with an empty-string comment passes the database check (`foundation.sql:79`) | Constitution IV names only the unique email and self-manager as checks the database must make. Server-side input checks for rejections come in phase 3 |
| `service_role` and `PUBLIC` lockdown gaps | Already ruled on as X4 and X5 (see section 2) |
