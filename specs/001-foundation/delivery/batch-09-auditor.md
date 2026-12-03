VERDICT: IN SCOPE

# Batch 09 audit: T025 ([Rule] guard)

Date: 2026-12-04. Uncommitted changes only, against `ef4d04e`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `lib/auth/guard.ts` | T025 | See below |
| `specs/001-foundation/tasks.md` | – | Tick for T025 only |

| T025 asks for | `guard.ts` | Result |
|---|---|---|
| `server-only` | line 1 | Pass |
| `getCurrentUser()` in React `cache()`; `null` for no cookie, no person, Exited | 29-35 | Pass |
| `requireUser()` returns the user or redirects to `/sign-in` | 38-42 | Pass |
| `authorize()` calls `requireUser()` then `can()`; the two result shapes | 45-49 | Pass |
| Branded `Grant` with a `unique symbol` field, made only here, carrying `user` and `action` | 14-21, 48 | Pass |
| `assertGrant(grant, ...allowedActions)` throws if not listed | 52-58 | Pass |
| Brand symbol not exported | 14 | Pass |
| Only file that calls `can()` to decide access | – | Pass. The other caller is `lib/domain/sections.ts:70`, the menu rule research.md section 3 names |

- Exports: `Grant` (type), `getCurrentUser`, `requireUser`, `authorize`, `assertGrant`. All are
  named in T025. The result type is not exported.
- No new dependency, route, table or screen text. The error text at line 55 is for developers.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass |
| Tests unchanged | Pass: no diff in any `*.test.ts` or `grant.type-test.ts` against `HEAD`, where the red tests were committed |
| Other source files, spec, plan, research, contracts unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `ef4d04e` |
| No `NEXT_PUBLIC_*` | Pass |
| Nothing from a later task | Pass |
| `npm test`, `npm run lint` | Run by me: 113 of 113 pass, `tsc` clean inside `npm test`; lint clean. I did not run the build |
| `[Rule]` on Opus | The builder reports a fresh Opus subagent. I cannot check the model |

## The grant security questions: any blocker for phase 1?

**No. None blocks phase 1.** No function in `lib/data/` takes a grant yet, and the only action in
use is `section.view`.

| Question | Phase 1 | When it matters |
|---|---|---|
| 1. A grant names the action, not the target | Not a blocker | Before the first per-person read ships. Routed to planner2 |
| 2. A grant and its `user` can be changed | Not a blocker | Once data functions trust a grant. Routed to T050 |
| 3. A cast can forge a grant | Not a blocker | Same. Routed to T050 |
| 4. A kept grant never expires | Not a blocker | Once something could keep a grant past its request |

**One gap in the routing.** The builder's report asks **four** questions. The `log.md` decision
(00:32) covers 1, 2 and 3 only. Question 4 has no owner yet: please route it, for example with 2
and 3 to T050. The T050 text names none of these deferrals, so whoever runs it must be handed
them from `log.md`.
