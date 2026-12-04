VERDICT: PASS

# Batch 12 review: T031 (re-check), T033, T034, T035, T036, T039

Scope: uncommitted changes only:

- `lib/domain/permissions.ts` (T033)
- `app/(app)/[...rest]/page.tsx` (T034)
- `tests/guard-coverage.test.ts` (T035)
- `tests/no-public-env.test.ts` (T036)
- `lib/seed/validate.ts` and `lib/seed/generate.test.ts` (T039)
- the ticks in `tasks.md`

I read every new file in full. I did not open `.delivery/`, `.env*.local` or `delivery/`, except the builder report I was pointed to. Section 8 of that report is the final state.

## What I ran

- `npm test`: tsc is clean. 13 files and 418 tests pass.
- `npx eslint`: clean (exit 0).
- `git diff lib/domain/permissions.test.ts lib/seed/validate.test.ts`: empty. The test-first tests (T032, T038) were not changed to fit the code.
- I did not run `npm run build`, because it rewrites `.next` while the builder may be using it. The builder's §8 says it compiled, passed the type check and built 12 of 12 pages. My `tsc --noEmit` agrees on types.

## T033: `can()` against contracts/permissions.md (exact, order included)

- **Order of checks**: (1) Exited → no, (2) action not in `ACTIONS` → no, (3) the action's rule. The order is unchanged from T021, `permissions.ts:13-19`.
- Each rule matches the contract table row for row:
  - `employee.create`, `leave.configure` and `activity_log.view`: target `none`, HR Admin only.
  - `employee.edit` and `employee.exit`: target `employee`, HR Admin only.
  - `leave.apply` (target `employee`) and `leave.cancel` (target `leave_request`): self only, for every role.
  - `leave.approve` and `leave.reject`: **self is refused before the role is checked** (Notes, FR-011, LV-5). Then HR Admin is yes, and Manager is yes only for a direct report. An Employee is always no ("Role decides, not the tree").
  - `leave.view`: HR Admin sees everyone, a Manager sees self and direct reports, an Employee sees self.
  - `onboarding.complete_task`: rules 1 to 4, first match wins. Rule 3 needs a direct report *and* the role Manager or HR Admin ("An HR Admin counts here only as that person's manager").
  - `section.view`: unchanged.
- **Direct report** is `target.managerId === user.id`, and **self** is `target.employeeId === user.id`, as the contract's Terms say. Nothing is looked up, so the function stays pure.
- A target of the wrong kind is refused. The contract does not say this, but it only refuses, so the result can only be stricter. That is safe.
- The tests catch mistakes here: in batch 11, four wrong versions of `can()` each failed between 1 and 10 tests.

## T034: `app/(app)/[...rest]/page.tsx`

- It calls `requireUser()` and then `notFound()`, exactly as the task says. It sits inside `(app)`, so the layout's `requireUser()` runs too.
- The builder's browser check: signed out at `/nothing-here` → `/sign-in` (curl shows `307 -> /sign-in`). This closes the line T031 carried over.
- **Question 2 (HTTP 200 for "Page not found")**: contracts/routes.md names the screen text and no status code. The contract is met. If a real 404 is wanted, that is a spec change for the planner or owner, not a defect here.

## T035: `tests/guard-coverage.test.ts`

- It walks `app/`, collects every `page.tsx`, `route.ts` and `actions.ts`, and fails, naming the files, when one has neither `authorize(` nor `requireUser(` and is not on the public list. The public list matches the task text word for word.
- For every entry in `SECTIONS`, it checks for a page at `app/(app)` + href (with `/` becoming `app/(app)/page.tsx`). That page must call `authorize("section.view"` with that section's id.
- Accepting either quote style is a fair reading of the task. The task quotes the call with `'`, but the pages are written with `"`. The regex still ties the call to the section id.
- Limits that come from the task's own design, not defects: it is a text check, so a comment that says `authorize(` would pass. It also does not see a `"use server"` action written outside a file named `actions.ts`. T050 (the security review) is the place for both.

## T036: `tests/no-public-env.test.ts`, and the builder's reading of "source files"

**The reading is sound. I accept it.**

- **The task supports it.** The task leaves out `specs`, `.specify` and `.claude`, which are the documentation folders. So it means code and settings, not prose. research.md:312 says what the test is for: "No variable starts with `NEXT_PUBLIC_`". A variable can only be defined or read in code, config or env files.
- **Scanning documents would break the test.** The docs that are left (AGENTS.md, CLAUDE.md and the delivery role files) state the rule "no `NEXT_PUBLIC_*`" in words. A scan that included them would fail on the rule text itself.
- **The list covers the repo.** Its extensions are `.js/.jsx/.ts/.tsx` with `c`/`m` variants, `.json/.jsonc`, `.css`, `.sql`, `.sh`, `.yml/.yaml` and `.toml`, plus `.env.example`. That covers every code and config file in the repo now, including `next.config.ts`, `render.yaml` and `package.json`. The test also asserts that `lib/config.ts` is in the scan, so it can't pass by scanning nothing.
- **Leaving out the other env files is right.** `.gitignore:2-3` ignores `.env*` except `.env.example`. So `.env`, `.env.production` and the like can't be committed by accident, and the rules say never to open `.env*.local`. Variables set in Render's dashboard can't be scanned at all. T050's search of `.next/static` covers that route.
- **The import check** uses TypeScript's own import parser (`ts.preProcessFile`), not a regex. It checks every file under `components/` and every file with `"use client"`. The builder's own test files are written so they don't flag themselves.
- **The gap the builder parked** is relative imports into `lib/data` or `lib/auth`. The task names only the `@/lib/...` form, so this is not a defect.
- **The proof it can fail**: planted files were each named in the failure, then removed.

## T039: `lib/seed/validate.ts` and the size test

- It is pure and imports types only. It makes T038 pass unchanged. The size test (150 and 500 → no problems) is in `generate.test.ts`. The task did not say where it goes, and putting it there leaves T038's file untouched.
- It checks what contracts/seed.md step 5 lists:
  - counts, taken from data-model.md, "Sample data";
  - unique emails, ignoring case;
  - reporting loops;
  - the six sign-in users (order, name, role, status, note), and no Exited person on the list;
  - the four edge cases;
  - no request decided by the person who asked;
  - overlaps;
  - allowances;
  - banned fields.
- **The builder's choices, checked:**
  - *Only pending and approved requests count toward overlaps and allowances.* This is right: a rejected or cancelled request takes no days.
  - *Its own day count* skips weekends and holidays and counts a half day as 0.5. data-model.md:101 allows a half day only when start and end are the same day. I ran the generator at 150 and 500, and no half-day request spans more than one day.
  - *A request counts toward the allowance of its start date's year.* This would be wrong for a request that crosses 31 December. The generator makes none (0 at 150 and at 500), so it is not a defect today.
  - *The total head count is not checked.* This is right, because `--size` can be any number.

### Note N1 for the planner (minor, not blocking)

Constitution III says working-day counts, half days, overlaps, balances and reporting loops "MUST be pure functions in one domain module". `validate.ts` now has its own small copy of each.

This is not a builder error. research.md:177 and :230 and contracts/seed.md:33-34 have the seed check these things in phase 1. research.md:216 and data-model.md:55 and :110 put the domain rules in later phases, so there is nothing in `lib/domain` to reuse yet.

The risk is drift. When phase 3 builds working days, half days, overlaps and balances in `lib/domain`, the seed could still pass data that the app counts differently. **Suggested carry-over into the 003 plan:** when those domain rules land, switch `validate.ts` to them and delete its copies, including the year-split rule above.

## T031 (re-check)

The one carried line (signed out, unknown address → sign-in list) passed in the builder's browser session and with curl, so the tick is justified. The other T031 lines passed in batch 10.

## [Rule] check

The builder report §1 says T033, T034 and T035 were done by an Opus subagent. T036 and T039 have no `[Rule]` tag. The coordinator decided T039 is not `[Rule]` (report §8).
