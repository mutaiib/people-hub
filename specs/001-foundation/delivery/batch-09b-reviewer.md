VERDICT: PASS

# Batch 09b review: T014a, T023a (and the F3 comment fix)

Reviewer (Opus). Read-only. I reviewed only uncommitted changes: `lib/data/db.ts`, `lib/domain/sign-in.ts`, `scripts/seed.ts`, `specs/001-foundation/tasks.md` (ticks only), and the new files `lib/auth/session.test.ts`, `lib/data/connection-security.ts`, `lib/data/connection-security.test.ts` and `supabase/prod-ca-2021.crt`, each read in full. I checked them against the task text as amended in b621d33 (A6) and research.md §0 and §1. I did not open `.delivery/`, `specs/001-foundation/delivery/` (except the builder report) or `.env*.local`.

## 0. Checks run

| Check | Result |
|---|---|
| `npm test` | 10 files, 125 tests pass (tsc clean) |
| `npm run lint` | exit 0 |
| `grep -rnE "ssl: *['\"]require\|rejectUnauthorized: *false" lib scripts` | prints nothing |
| `git diff lib/auth/session.ts` | empty (T023a's done-check) |
| `openssl x509 -in supabase/prod-ca-2021.crt -noout -subject -enddate -fingerprint -sha256` | `CN = Supabase Root 2021 CA`; `notAfter=Apr 26 10:56:53 2031 GMT`; `sha256 Fingerprint=80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`. All three match T014a exactly. The file holds one certificate and no private key |
| `git check-ignore supabase/prod-ca-2021.crt` | not ignored, so it will ship to Render with the repo |
| T023a [Rule] done on Opus | yes, an Opus subagent (batch-09b-builder.md §1) |
| `npm run build`, `db:seed`, the dev sign-in list, the self-signed rejection | not rerun by me (they need the database or `.env.local`). The builder reports all pass. A self-signed `CA` failed with `SELF_SIGNED_CERT_IN_CHAIN`, and the real `CA` connected on both poolers |

## 1. T014a — certificate check and SCRAM only

- `connectionSecurity()` (`lib/data/connection-security.ts:10-17`) returns exactly `{ ssl: { ca, rejectUnauthorized: true }, require_auth: 'scram-sha-256' }`. It reads the file on the first call from `process.cwd()` and has no `server-only` import, as T014a says.
- `db.ts:12` and `seed.ts:26` spread it where `ssl: "require"` was, and change nothing else.
- The host name is checked too, not only the chain. postgres.js passes `servername: host` to `tls.connect` (`node_modules/postgres/src/socket.js:56, 151`). With `rejectUnauthorized: true`, Node's default host check applies, so a valid Supabase certificate issued for another host is refused.
- Test first: the builder shows the TS2307 failure before the module existed, which is the right reason. The three assertions match T014a.
- If the file is missing or the server runs from another folder, the read throws and no connection is made. It fails closed.
- research.md:16-25 (A6) describes exactly this code.

**OK.**

## 2. T023a — session cookie tests (they describe code that already exists)

- They cover every point in T023a. Exactly one `set` of `ph_session`, whose value `verifySession` turns back into the id. Options `toStrictEqual({ httpOnly: true, secure: false, sameSite: 'lax', path: '/' })`, plus explicit checks that there is no `maxAge` or `expires`. `secure: true` under `NODE_ENV=production`. A good token gives the id; a changed id, a changed signature or no cookie gives `null`. `clearSession` deletes `ph_session`.
- The mocks are the ones the task names (`next/headers`, `@/lib/config`), and the real signing code is used. `NODE_ENV` is stubbed and undone after each test.
- **Can the tests fail? Checked myself** on a scratch copy of the working tree (`/tmp/claude-1000/s/085043371111/scratchpad/flip`, repo untouched):
  - Unchanged: 9 passed.
  - `secure: true` always: **1 failed** ("uses exactly httpOnly, sameSite lax, path / and not secure…").
  - `path: "/app"`: **2 failed** (both option tests).
  - The builder's subagent reports `httpOnly: false` and `sameSite: "none"` each fail 2 tests.
  - So a wrong flag fails the suite. The strict equality also catches any extra option, such as a `maxAge` that was added.
- Deviation (three extra checks in the same file: the swapped id, the cookie name passed to `get`, and nothing set by `clearSession`). They stay inside T023a's own test file and topic. **Accepted.**

**OK.**

## 3. F3 comment, `lib/domain/sign-in.ts:9-10`

It now says sign-in accepts any well-formed UUID, whatever made it, and no longer makes the false claim about seed ids. The pattern is unchanged. This matches T023a's wording. **OK.**

## 4. Findings

None.

Notes, not findings:
- The ticked T014 and T017 texts still say `ssl: 'require'`. tasks.md:39-40 (A6) states that T014a replaces that part, so the docs are consistent.
- T014a has no `[Rule]` tag. Connection settings are not in AGENTS.md's `[Rule]` list, so the builder doing it is within the rules.
