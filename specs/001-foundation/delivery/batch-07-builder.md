# Batch 07: builder report (T022, T023)

Date: 2026-12-04. Stopped after T023. Nothing committed.

Both tasks are done and ticked. `npm test`, lint and build are green.

## 1. Tasks done

| Task | Files | Who |
|---|---|---|
| T022 `[Rule]` | `lib/data/db.test.ts` (new), `lib/data/db.ts`, `lib/data/employees.ts` (new) | Opus subagent |
| T023 `[Rule]` | `lib/auth/session.ts` (new) | same Opus subagent |

I wrote no `[Rule]` code. I read all four files and reran the tests, lint and build.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M lib/data/db.ts
 M specs/001-foundation/tasks.md          (ticks for T022 and T023 only)
?? lib/auth/session.ts
?? lib/data/db.test.ts
?? lib/data/employees.ts
?? specs/001-foundation/delivery/batch-07-builder.md   (this report)
```

## 3. Test output

**Before the `db.ts` change** (subagent): both new tests failed, because importing the old file threw.

```
FAIL lib/data/db.test.ts > database client > can be imported with DATABASE_URL unset
AssertionError: promise rejected "Error: Missing setting: DATABASE_URL. See…" instead of resolving
FAIL lib/data/db.test.ts > database client > throws the missing-setting error naming DATABASE_URL when used as a query tag
Error: Missing setting: DATABASE_URL. See .env.example.
Test Files  1 failed (1)   Tests  2 failed (2)
```

**After** (rerun by me):

```
 Test Files  7 passed (7)
      Tests  97 passed (97)
```

`npm test`: exit 0. `npm run lint`: exit 0. `npm run build`: exit 0 (routes `/`, `/_not-found`).

## 4. Other checks (run by the subagent; I did not rerun them)

- **Lazy client, offline** (fake address, closed port): no client is made on import; `sql` still works as a query tag and with helpers, `begin` and `end`.
- **No secrets needed to build** (batch 06 reviewer finding F1): in a scratch copy with no env file and temporary routes importing the new files, `next build` passed. With the old `db.ts` it failed with "Missing setting: DATABASE_URL". The repo's own build cannot show this yet, because no route imports these files.
- **Cookie** (production server in the scratch copy, fake secret): set as `ph_session` with `Path=/; Secure; HttpOnly; SameSite=lax`, no expiry; a changed id or no cookie reads as `null`; clearing expires it. `Secure` being off in development was not tried.
- **Read-only database check:** it ran only `listDemoUsers()` and `getSessionUser()` against the shared `peoplehub-dev` database, using the settings in `.env.local` without opening or printing them. The six sign-in people came back in order; Priya and Kabir had the right manager; an unknown id gave `null`. This is the first real use of `lib/data/db.ts`, with TLS required. Nothing was written, and `db:migrate` and `db:seed` were not run.

## 5. Questions

1. **For the planner (T025).** `getSessionUser` with text that is not a UUID makes the database raise "invalid input syntax for type uuid" instead of returning `null`. Today the id can only come from a cookie the server signed, and sign-in checks the UUID shape first. Should the function or the guard still return `null` for it? Nothing was added.

## 6. Deviations from the task text

None. Choices the task text left open:

- `db.ts` uses the task's `Proxy` example. If a setting is missing, nothing is cached and the next use tries again.
- `listDemoUsers()` returns a type, `DemoUser`, that is not exported, because the task names no export for it. A later task can use `Awaited<ReturnType<typeof listDemoUsers>>`.
- `getSessionUser` returns Exited people too; refusing them is the guard's job (T025).

## 7. Parking-lot ideas

None.
