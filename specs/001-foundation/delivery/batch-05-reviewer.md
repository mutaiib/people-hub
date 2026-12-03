VERDICT: PASS

# Batch 05: reviewer report (T011, T019, T021, all [Rule])

Date: 2026-12-03. Reviewer: Opus. I checked only uncommitted changes: five new files in
`lib/domain/` and three ticks in `tasks.md`. I skipped `.delivery/`,
`specs/001-foundation/delivery/` and `.env*.local`, and did not open them.

## 1. What I ran myself

| Check | Result |
|---|---|
| Test files compared with HEAD (`git diff --quiet HEAD -- lib/domain/*.test.ts lib/seed/*.test.ts`) | No change. The batch 04 tests were not edited to make the code pass |
| `npx vitest run` | `Test Files 1 failed \| 5 passed (6)`, `Tests 73 passed (73)`. The only failure is `lib/seed/generate.test.ts`, which cannot load `@/lib/seed/generate` (T016) |
| `npm test` | Exit 1 at `tsc`. All 27 errors are in `lib/seed/generate.test.ts`, none anywhere else |
| `npm run build` | Exit 1: "Compiled successfully", then "Failed to type check". All 27 errors are in the same file |
| `npm run lint` | Exit 0 |
| Section texts, by script, compared with `contracts/routes.md` | All 8 labels, phase texts and addresses match word for word, in contract order |
| Search for other places that decide access by role or status (`app/`, `components/`, `lib/`, not tests) | Only `lib/domain/permissions.ts`. `lib/types.ts` matched too, but it only defines the `Role` type |
| My own extra checks, from a scratchpad script, nothing in the repo | 0 failures (details in sections 2 to 4) |

**[Rule] handling:** the builder's report says a new Opus subagent wrote all three tasks, working
from the task text and contracts only. The builder wrote no `[Rule]` code. The failing run before
the code was recorded in batch 04, and I confirmed it there.

## 2. `can()` against contracts/permissions.md

**Order of checks (permissions.md:24-28): followed exactly.**
1. `user.status === "exited"` → `false`, before anything else (`permissions.ts:13`).
2. An action not in `ACTIONS` → `false` (`:16`).
3. Then the rule for the action (`:19-25`).
   - Only `section.view` is built. Every other action returns `false`, as T021 says.

**The `section.view` table (permissions.md:58-67): every cell matches.** I checked the full grid
of 3 roles × 3 statuses × 8 sections (72 cells) against my own copy of the contract table:
- Exited → no.
- `onboarding` for an Employee → yes only while their status is `onboarding`.
- HR Admin and Manager → by role alone. That is how the contract's table reads ("Yes" in their
  columns).

Also checked: each of the other 11 actions returns `false` for every user and target, and
`section.view` with a target that is not a `section`, or an unknown section id, returns `false`.

**Other contract points:**
- Pure: the only import is the types module. No database, no clock, no network (permissions.md:3).
- `PermissionUser` is `id`, `role` and `status`: exactly the User fields in permissions.md:8-9.
  A `CurrentUser` fits it.
- "No other list of who-sees-what may exist" (T021): `SECTIONS` holds only id, label, address and
  phase text, with no access fields. `visibleSections` only filters it with `can()`. No other
  non-test file compares a role.

## 3. Session token against research.md section 1

| research.md / T019 asks for | Code | Verdict |
|---|---|---|
| Format `v1.<employee id>.<signature>` (research.md:35) | `signSession` returns exactly that. I checked a real token against `^v1\.<uuid>\.[A-Za-z0-9_-]{43}$` | Yes |
| HMAC-SHA256 from `node:crypto`, base64url (T019) | `createHmac("sha256", secret)…digest("base64url")` | Yes |
| Constant-time comparison (research.md:36, T019 "with `timingSafeEqual`") | `timingSafeEqual` on the signature as given and the expected signature, after a length check (`session-token.ts:28-32`) | Yes |
| Pure: the secret is a parameter (T019) | No cookies, no settings, no clock | Yes |

About the length check: `timingSafeEqual` throws when the two lengths differ, so the length must be
checked first. The check reveals only the length, and every SHA-256 base64url signature is 43
characters, so that reveals nothing secret. This is the usual safe pattern.

My extra checks: each of these returns `null` and does not throw.
- An `=` added on the end.
- A fourth part.
- An empty id.
- A signature one character short, and one character long.
- A signature of non-ASCII characters with the same character count.
- An uppercase `V1`.
- A leading space.
- A real signature taken from a different id.
- A signature with a different last character that decodes to the same bytes. Comparing the text,
  not the decoded bytes, refuses it. So only the one exact signature is accepted, as the comment
  at `:27` says.

## 4. Sign-in and dates

- `checkSignIn` follows T010 and contracts/routes.md:64: it refuses a value that is not a UUID,
  an id that is not listed, and an Exited person. It is pure.
- My extra checks refused all of these: an uppercase copy of a listed id, a leading space, a
  trailing newline, a number, `null`, `{}`, an array, the all-zero UUID (when not listed), and the
  32 hex digits without dashes.
- It accepted a listed id that has no version or variant digits.
- `todayInZone` uses `Intl.DateTimeFormat` with `timeZone`, as T011 says, and never reads the clock.
  Extra checks: UTC on 31 December gives `2026-12-31`. Los Angeles at 07:30Z on 1 January 2027
  gives `2026-12-31`. An invalid zone throws `RangeError`.

## 5. Builder report sections 4 and 5

**UUID reading (section 4): agree.** `UUID_PATTERN` accepts any 8-4-4-4-12 hex string, in either
letter case, with any version and variant digits. That is the first option I suggested in
batch-04-reviewer.md section 4. It also matches what Postgres's `uuid` type accepts in this form,
so the T016 ids will pass if they have this shape. The id must then exactly match a listed id.
That is fine: the form posts back the ids the sign-in page shows, and those come from Postgres in
lowercase. The planner may still want to write this reading into T011's text, so the docs agree
with the code. If the planner also wants T015/T016 to check every generated id against the same
pattern, `UUID_PATTERN` would need to be exported. That is a planner decision, not a change for
this batch.

**Names for later tasks (section 4): agree.**
- `SECTIONS` entries are `{ id, label, href, phaseText }`. Using `label` as the placeholder title
  fits: routes.md:43-52 gives the same names in the "Section" column, and those are the titles
  T030 will show.
- `checkSignIn(employeeId: unknown, …)` is wider than the tests need. That suits a form value,
  which may be a string, a file or missing.

**Assumptions (section 5):**

| Assumption | Verdict |
|---|---|
| The signature covers `v1.<employee id>`, not the id alone | Agree. research.md:35 does not say what is signed. Signing the version too means a future `v2` token can never be mistaken for a `v1` one |
| The token functions do not check the id's shape or the secret's length | Agree. `lib/config.ts:27-29` already requires a 32-character secret. Without the secret, nobody can make a valid token for a non-UUID id, and the T010 sign-in check stops one being issued |
| `todayInZone` lets `Intl` throw on an invalid zone name | Agree for this module. **Note for the planner (not a finding):** `getConfig()` does not check `COMPANY_TIME_ZONE`, so a typo in that setting on Render would only show as a `RangeError` the first time a date is worked out. If wanted, a check in `getConfig()` would be a change to T004, so it needs a docs change first |
| HR Admins and Managers see Onboarding whatever their status; an Employee only while `onboarding` | Agree. That is the contract's table (permissions.md:65). I checked all 72 cells |
| Every action other than `section.view` returns `false` until T033 | Agree. This is T021's own text. I checked it for all 11 actions |

## 6. Findings

None.
