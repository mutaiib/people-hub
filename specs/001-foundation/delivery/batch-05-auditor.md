VERDICT: IN SCOPE

# Batch 05 audit: T011, T019, T021 ([Rule] code)

Date: 2026-12-03. Uncommitted changes only, against `8785e42`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `lib/domain/sign-in.ts` | T011 | `checkSignIn`. Pure |
| `lib/domain/dates.ts` | T011 | `todayInZone` with `Intl.DateTimeFormat` and `timeZone`. Reads no clock |
| `lib/domain/session-token.ts` | T019 | `signSession`, `verifySession`. Pure, secret passed in |
| `lib/domain/permissions.ts` | T021 | `can()`, `section.view` only |
| `lib/domain/sections.ts` | T021 | `SECTIONS` and `visibleSections()` |
| `specs/001-foundation/tasks.md` | – | Ticks for T011, T019, T021 only |

- Extra exports are types only: `SignInResult`, `PermissionUser`, `Section`. `PermissionUser` is
  `id`, `role`, `status`, the same three inputs `contracts/permissions.md` lists for the user.
- No new dependency (only `node:crypto`), route, table or file beyond the above.
- Screen text: the 8 labels, addresses and phase lines in `sections.ts` match
  `contracts/routes.md` word for word.

## `can()` against the order of checks

| Contract step | Code | Result |
|---|---|---|
| 1. `exited` → no, for everything | `permissions.ts:13` | Pass, and it comes first |
| 2. Action not in the list → no | `permissions.ts:16`, from `ACTIONS` | Pass |
| 3. The row for the action decides | `permissions.ts:19-25` | Pass. Only `section.view`; all others `false` until T033, as T021 says |
| `section.view` table | `permissions.ts:29-49` | All 8 rows match. A non-section target or unknown section gives `false` |

`visibleSections()` holds no role rule of its own; it filters through `can()`.

## Session token against research.md section 1

| Point | Result |
|---|---|
| Format `v1.<employee id>.<signature>` | Pass |
| HMAC-SHA256 from `node:crypto`, base64url | Pass |
| Constant-time compare | Pass: `timingSafeEqual` at line 32. The length check before it (line 30) is needed, and the length is not secret |

## Builder report sections 4 and 5

| Point | Ruling |
|---|---|
| UUID means any 8-4-4-4-12 hex, either case, any version | Acceptable. `contracts/routes.md` says only "not a UUID". The id must still match a listed id exactly, so this lets no extra person in. It closes the batch 04 gap and binds T016 only to that shape. The docs still do not say it: the planner should add one sentence |
| `SECTIONS` fields `{ id, label, href, phaseText }`; `label` is the title | Fits T021. `contracts/routes.md` names sections and titles alike |
| `can()` takes `PermissionUser`; `checkSignIn` takes `unknown` | Fits the contract and T010. A `CurrentUser` satisfies the first |
| Signature covers `v1.<employee id>` | Acceptable. research.md does not say what is signed |
| Token functions check neither id nor secret length | Acceptable. `getConfig()` enforces 32 characters. T023 must take the secret from it |
| `todayInZone` lets `Intl` throw on a bad zone | Acceptable. No doc asks for more |
| HR Admins and Managers see Onboarding at any status | Not an assumption: it is the contract table (Exited is refused earlier) |
| Other actions return `false` | Required by T021 |

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass |
| Tests unchanged | Pass: no diff in any `*.test.ts` against `HEAD`, where the red tests were committed |
| `package.json`, lock file, `lib/types.ts`, spec, plan, contracts unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `8785e42` |
| No `NEXT_PUBLIC_*` | Pass |
| Nothing from a later task | Pass: no `lib/data/`, `lib/auth/` or `lib/seed/generate.ts`; no T033 actions |
| `[Rule]` on Opus | The builder reports a fresh Opus subagent. I cannot check the model |

## Tests, run by me

- `npx vitest run`: 73 of 73 pass in the 5 `lib/domain` files. Only
  `lib/seed/generate.test.ts` fails, on its missing module (T016).
- `tsc --noEmit`: 27 errors, all in `lib/seed/generate.test.ts`.
- `npm run lint`: no errors.
- I did not run `npm run build`.
