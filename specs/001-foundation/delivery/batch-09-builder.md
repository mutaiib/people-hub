# Batch 09: builder report (T025)

Date: 2026-12-04. Stopped after T025. Nothing committed.

T025 is done and ticked. `npm test`, lint and build are all green. No test looked wrong.

## 1. Tasks done

| Task | File | Who |
|---|---|---|
| T025 `[Rule]` | `lib/auth/guard.ts` (new) | new Opus subagent |

It was told to write from the task text, `research.md` section 3 and the contracts, and not to read any earlier stand-in. I wrote no `[Rule]` code. I read the file and reran the commands in section 3.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M specs/001-foundation/tasks.md          (tick for T025 only)
?? lib/auth/guard.ts
?? specs/001-foundation/delivery/batch-09-builder.md   (this report)
```

`lib/auth/guard.test.ts` and `lib/auth/grant.type-test.ts` are unchanged: checksums taken before the subagent started match.

## 3. Test output

**Before** (subagent): `npm test` failed with the three `tsc` errors from batch 08; `npx vitest run` showed `Test Files 1 failed | 7 passed (8)`.

**After** (rerun by me):

```
 Test Files  8 passed (8)
      Tests  113 passed (113)
```

`npm test`: exit 0, with `tsc --noEmit` clean (so the forged grant is refused by the type check). All 16 guard tests pass. `npm run lint`: exit 0. `npm run build`: exit 0 (routes `/`, `/_not-found`).

The build does not yet exercise the guard inside Next.js, because no page imports it. T029 and T030 will.

## 4. Checks beyond the tests

- **`cache()`** (batch 08 question; subagent's temporary check, not rerun by me): `getCurrentUser` is the function React's `cache()` returned, and calling `getCurrentUser`, `requireUser` and `authorize` together read the cookie and the person once. In the file I read, it is wrapped in `cache()`.
- **Brand:** the symbol is not exported (subagent: importing it fails to compile).
- **`can()`** (my search of `app/`, `components/`, `lib/`, `scripts/`, tests left out): called only in `lib/auth/guard.ts`, and in `lib/domain/sections.ts`, the menu rule that `research.md` section 3 names.

## 5. Questions (security, from the Opus subagent; nothing was changed for them)

For the planner, or the T050 security review. Nothing in phase 1 is exposed by them today, because the only action in use is `section.view` and nothing keeps or edits a grant.

1. **A grant names the action, not the target.** Once later phases add actions such as `leave.view`: a grant Sara gets for their own record would also pass a data function asked for someone else's id. Should the grant carry the target, or should data functions take ids only from the grant? This needs deciding before phases 2 and 3.
2. **A grant can be changed after it is made.** `grant.action` and `grant.user.role` can be reassigned, and `user` is the object shared for the whole request. Make them read-only or frozen?
3. **A cast can forge a grant** (`as unknown as Grant`). The brand works only at compile time, and `assertGrant` does not check it while running. Add a runtime check, or leave it to code review?
4. **A kept grant never expires.** Code that stored one outside the request could reuse it after the person exits. `authorize()` itself checks on every request. Forbid storing grants by rule or test?

## 6. Deviations from the task text

None. Choices the text left open: the brand is a real `Symbol`, so making a grant needs no cast; `assertGrant` returns nothing and its error message is the subagent's wording (not screen text); the result type of `authorize` is not exported.

## 7. Parking-lot ideas

None.
