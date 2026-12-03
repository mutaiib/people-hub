VERDICT: IN SCOPE

# Batch 07 audit: T022, T023 ([Rule])

Date: 2026-12-04. Uncommitted changes only, against `30f4502`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## `lib/data/db.test.ts`

**Covered by T022** (`tasks.md:86`, amended in `30f4502`). The task says to write this file, test
first. Its two tests (`db.test.ts:29-36`) are the two the task describes: importing with
`DATABASE_URL` unset does not throw, and using `sql` as a query tag throws the error that names
`DATABASE_URL`. The setup and clean-up (lines 6-26) only serve those two. No extra test.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `lib/data/db.ts` | T022 | Nothing calls `getConfig()` or `postgres()` on import. Export name `sql` and type kept; a `Proxy`, as the task suggests. T014's options and `globalThis` reuse are unchanged |
| `lib/data/db.test.ts` | T022 | See above |
| `lib/data/employees.ts` | T022 | `server-only`. `listDemoUsers()` returns the 5 named fields, only rows with a `demo_login_order`, not `exited`, in that order. `getSessionUser(id)` returns `CurrentUser` or `null` by primary key. The comment names the three grant-free functions. No other data function |
| `lib/auth/session.ts` | T023 | `server-only`; the three named functions; cookie `ph_session`; `httpOnly`, `secure` in production, `sameSite: "lax"`, `path: "/"`, no `maxAge` or `expires`; `cookies()` awaited |
| `specs/001-foundation/tasks.md` | – | Ticks for T022 and T023 only |

- Dependencies: `package.json` and the lock file are unchanged.
- Exports: only `sql`, the two reads and the three session functions. `DemoUser` and the cookie
  name are not exported.
- Routes, tables, columns, screen text: none.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass |
| Spec, plan, research, data-model, quickstart, contracts unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `30f4502` |
| No `NEXT_PUBLIC_*` | Pass |
| Nothing from a later task | Pass: no `guard.ts`, guard tests, sign-in actions or `status.ts` |
| `npm test`, `npm run lint` | Run by me: 97 of 97 pass; lint clean. I did not run the build |
| `[Rule]` on Opus, and fail-first for `db.test.ts` | Reported by the builder, with the failing output. I cannot check the model or the order |

## Notes (they do not change the verdict)

1. Builder report section 4: the subagent ran the two new reads against the shared `peoplehub-dev`
   database, which the owner has since made the live one too (`log.md` 00:06). It reports reads
   only, through `.env.local` without opening it. `_common.md` still says never touch the live
   database. The coordinator should say plainly what builders may run there, before the site is
   live.
2. The non-UUID question is deferred to T050 by the coordinator. The T050 text does not mention
   it, so, like the earlier deferrals, it lives only in `log.md` and must be handed to whoever runs
   T050.

## Not checked

The builder's offline, cookie and no-secrets build checks.
