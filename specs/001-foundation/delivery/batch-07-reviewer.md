VERDICT: PASS

# Batch 07: reviewer report (T022, T023, both [Rule])

Date: 2026-12-04. Reviewer: Opus. I checked only uncommitted changes:
- `lib/data/db.ts` (changed)
- `lib/data/db.test.ts`, `lib/data/employees.ts` and `lib/auth/session.ts` (new)
- the T022 and T023 ticks in `tasks.md`

I checked T022 against its amended text at 30f4502. I skipped `.delivery/`,
`specs/001-foundation/delivery/` and `.env*.local`, did not open them, and did not touch the
database.

## 1. What I ran myself

| Check | Result |
|---|---|
| Existing test files compared with HEAD | No change |
| `npm test` | Exit 0. `Test Files 7 passed (7)`, `Tests 97 passed (97)` |
| `npm run lint` | Exit 0 |
| `npm run build` | Exit 0. Routes `/` and `/_not-found` |
| Fail-first for `db.test.ts`, on a scratchpad copy with the HEAD `db.ts` | Both tests fail, for the right reason (section 2) |
| A build of a scratchpad copy with `DATABASE_URL` and `SESSION_SECRET` unset, plus a dynamic route that imports `employees.ts` and `session.ts` | Exit 0. Batch 06 F1 is fixed |
| Offline check of the `sql` Proxy, pointed at a closed local port | It acts like the client (section 2) |

I deleted the scratchpad copy afterwards. Nothing temporary went into the repo.

## 2. T022 [Rule]: the lazy client, then the two grant-free reads

**Is `lib/data/db.test.ts` covered by a task? Yes.** T022's amended text (tasks.md:86 at 30f4502)
names the file and both of its tests. It says to write `lib/data/db.test.ts` with `DATABASE_URL`
unset and the module freshly loaded, then check two things:
- `import('@/lib/data/db')` does not throw.
- Using `sql` as a query tag throws the `getConfig()` error that names `DATABASE_URL`.

It also says to "watch it fail, then change `db.ts`". The file holds exactly those two tests and
nothing more. AGENTS.md's `[Rule]` list does not name the db client. T022 is tagged `[Rule]`
anyway, so the change was done test-first, on Opus.

**Test-first, which I checked myself.** I put the HEAD `db.ts` into a scratchpad copy:
- "can be imported with DATABASE_URL unset" fails: `promise rejected "Error: Missing setting:
  DATABASE_URL…" instead of resolving`.
- "throws … when used as a query tag" fails with the same error, thrown when the file is imported.

Both fail because the old `db.ts` calls `getConfig()` on import, which is exactly what the test is
for. With the new `db.ts`, both pass. The test is sound:
- It deletes `DATABASE_URL` and the cached client on `globalThis`, and calls `vi.resetModules()`,
  so `config.ts` and `db.ts` load afresh.
- It puts all three back afterwards.
- It never reaches a database.

**`db.ts` against T022 and T014:**
- Nothing runs at import: no `getConfig()` and no `postgres()`.
- The export is still named `sql`, with type `postgres.Sql`.
- It uses a `Proxy` as the task suggests. Calling it, reading a property, or checking `in` creates
  the client once, then passes everything through.
- The T014 options are unchanged (`ssl: "require"`, `prepare: false`, `max: 5`,
  `connect_timeout: 5`), and so is the reuse on `globalThis` outside production.
- If a setting is missing, nothing is cached, so the next use tries again.

My offline check, with fake settings and a closed port:
- `typeof sql` is `"function"`.
- `begin`, `end`, `unsafe`, `json`, `array` and `reserve` are all functions, and `"begin" in sql`
  is `true`.
- `sql(["a","b"])` works as the identifier helper.
- A tagged query and `sql.begin(...)` both reject with a connection error. That shows the real
  client ran.
- The client is kept on `globalThis`, and loading the module again reuses it.

**No build needs secrets any more** (batch-06-reviewer.md F1). I rebuilt the same kind of copy that
failed in batch 06, with both settings unset and a dynamic route that imports `listDemoUsers`,
`getSessionUser` and `readSessionEmployeeId`. `next build` passed, and the route was listed as
`ƒ /api/probe`. In batch 06 this failed with `Missing setting: DATABASE_URL`.

**`employees.ts` against T022 and research.md section 3:**
- It imports `server-only`, and reaches the client through `./db`, which T005's lint rule allows
  inside `lib/data/`.
- `listDemoUsers()` returns `id`, `fullName`, `role`, `status` and `demoLoginNote`, for rows with
  a `demo_login_order` and status other than `exited`, ordered by `demo_login_order`.
- `getSessionUser(id)` returns a `CurrentUser` (`id`, `fullName`, `role`, `status`, `managerId`)
  or `null`, by primary key.
- The comment at lines 5-8 says these two and the database ping are the only functions that take
  no grant. That matches research.md:94-95.
- `getSessionUser` returns Exited people too, and its comment leaves that decision to the caller.
  That is correct: T025 says `getCurrentUser()` is the one that returns `null` for an Exited
  person.
- The non-UUID question (builder question 1) is deferred to T050, as the coordinator said. I note
  only that both ways in are already closed: a session id can come only from a token the server
  signed, and sign-in checks the UUID shape (T011) before it signs one.

**Note (no action needed):** both reads return postgres.js `RowList` arrays. If T028 passes
`listDemoUsers()` straight to a client component, React sends them as plain arrays, and their extra
fields (`count`, `command`) are dropped. That is harmless.

## 3. T023 [Rule]: session cookie

`lib/auth/session.ts` against T023 (tasks.md:87) and research.md:37-38:

| Asked for | Code | Verdict |
|---|---|---|
| Imports `server-only` | line 1 | Yes |
| `readSessionEmployeeId()` reads `ph_session` and checks it with `verifySession` | lines 11-15. A missing cookie gives `null` | Yes |
| `setSession(employeeId)`: `httpOnly`, `secure` in production, `sameSite: 'lax'`, `path: '/'`, no `maxAge` or `expires` | lines 18-25, exactly those four options and nothing else | Yes |
| `clearSession()` deletes the cookie | `(await cookies()).delete("ph_session")` | Yes |
| `cookies()` is awaited (Next.js 16) | Every call awaits it | Yes |

The secret comes from `getConfig().SESSION_SECRET`, which requires 32 characters (T004). The
builder's subagent checked the cookie on a production server: `Path=/; Secure; HttpOnly;
SameSite=lax`, no expiry, and clearing it expires it. I did not repeat that browser-level check.
T027 to T031 will use these functions for real.

## 4. [Rule] handling

The builder's report says one Opus subagent wrote all four files, and the builder wrote no
`[Rule]` code. The subagent also ran `listDemoUsers()` and `getSessionUser()` once, read-only,
against the shared `peoplehub-dev` database, without opening or printing the settings. That
database is now also the live one, under the A5 decision. The run only read data.

## 5. Findings

None.
