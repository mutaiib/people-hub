# Batch 05: builder report (T011, T019, T021)

Date: 2026-12-03. Stopped after T021. Nothing committed.

All 73 tests in `lib/domain` pass. `npm test` and `npm run build` are still red, only because of `lib/seed/generate.test.ts` (T016, next batch).

## 1. Tasks done (all ticked)

| Task | Files | Who |
|---|---|---|
| T011 `[Rule]` | `lib/domain/sign-in.ts`, `lib/domain/dates.ts` | new Opus subagent |
| T019 `[Rule]` | `lib/domain/session-token.ts` | same Opus subagent |
| T021 `[Rule]` | `lib/domain/permissions.ts`, `lib/domain/sections.ts` | same Opus subagent |

The subagent was told to write from the task text and contracts only, and not to look for any earlier version. I wrote no `[Rule]` code.

## 2. Files changed (`git status --short -uall`, without `.delivery/`)

```
 M specs/001-foundation/tasks.md          (ticks for T011, T019, T021 only)
 M specs/001-foundation/delivery/log.md   (not mine)
?? lib/domain/dates.ts
?? lib/domain/permissions.ts
?? lib/domain/sections.ts
?? lib/domain/session-token.ts
?? lib/domain/sign-in.ts
?? specs/001-foundation/delivery/batch-05-builder.md   (this report)
```

**The batch 04 tests are unchanged:** checksums taken before the subagent started all match, and `git diff` against HEAD is empty for every test file.

## 3. Test output

**Before the code** (subagent, `npx vitest run lib/domain`, exit 1): all five files failed with `Cannot find package '@/lib/domain/<module>'`.

```
 Test Files  5 failed (5)
      Tests  no tests
```

**After** (rerun by me):

| Test file | Result |
|---|---|
| `lib/domain/dates.test.ts` | 2 passed |
| `lib/domain/permissions.test.ts` | 51 passed |
| `lib/domain/sections.test.ts` | 4 passed |
| `lib/domain/session-token.test.ts` | 9 passed |
| `lib/domain/sign-in.test.ts` | 7 passed |
| `lib/seed/generate.test.ts` | **fails to load**: `Cannot find package '@/lib/seed/generate'` (its 22 tests do not run) |

```
 Test Files  1 failed | 5 passed (6)
      Tests  73 passed (73)
```

- `npm test`: exit 1. It stops at `tsc --noEmit` with 27 errors, all in `lib/seed/generate.test.ts`; none in any other file.
- `npm run lint`: exit 0.
- `npm run build`: exit 1. "Compiled successfully", then "Failed to type check"; no type error outside the seed test.

I also checked that all 8 phase texts and addresses in `sections.ts` are in `contracts/routes.md` word for word, and that `permissions.ts` is the only non-test file in `app/`, `components/` or `lib/` that compares a role.

## 4. For T016 and later tasks

- **UUID check (answers batch 04 question 1 in code).** `checkSignIn` accepts any 8-4-4-4-12 hex string, either case, with **any version and variant**. So hash-made ids from T016 will pass if they have that shape. The id must then match a listed id exactly. The docs say only "not a UUID" (`routes.md`), so the planner may want to confirm this reading.
- **Names T030 will use.** `SECTIONS` entries are `{ id, label, href, phaseText }`. T030 speaks of "title and phase text"; `label` is used as the title.
- **Interfaces.** `checkSignIn(employeeId: unknown, demoUsers)`. `can()` and `visibleSections()` take `PermissionUser` (`id`, `role`, `status`), which a `CurrentUser` satisfies.

## 5. Assumptions (where the docs are silent)

- The session signature covers `v1.<employee id>`. `verifySession` compares the exact signature text with `timingSafeEqual`, after a length check.
- The token functions do not check the id or the secret length; `lib/config.ts` already requires 32 characters.
- `todayInZone` lets `Intl` throw on an invalid zone name.
- HR Admins and Managers see Onboarding whatever their status; an Employee only while `onboarding`.
- Every action other than `section.view` returns `false` until T033, as T021 says.

## 6. Questions

None that block. See section 4 for the two points the planner may want to confirm.

## 7. Deviations from the task text

None.

## 8. Parking-lot ideas

None.
