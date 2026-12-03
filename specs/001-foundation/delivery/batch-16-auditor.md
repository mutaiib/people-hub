VERDICT: IN SCOPE

# Batch 16: auditor report (T049a, T050 [Rule], T051 [Rule])

Uncommitted changes only, against HEAD 7a5dba6. Every changed line traces to a task in the batch.
Three process points need your eye (section 5); none is untraced code.

## 1. Out of scope items
None.

## 2. Trace

| File | Change | Task |
|---|---|---|
| 8 section pages under app/(app)/ | `metadata` export from `section.label` (+ type import); `authorize` untouched | T049a (2) |
| app/(app)/[...rest]/page.tsx:6-7 | the one `metadata` line; `requireUser()`/`notFound()` untouched | T049a (2), amended text |
| app/layout.tsx:6, app/not-found.tsx:6, app/sign-in/page.tsx:10 | title template, two titles | T049a (2) |
| app/sign-in/page.tsx:24 | new refusal text, word for word with routes.md | T049a (1) |
| both loading.tsx | `VisuallyHidden as="div" role="status"` "Loading" | T049a (3) |
| lib/auth/guard.ts, guard.test.ts | frozen grant and user, only issued grants pass | T050; T051 CR12 |
| lib/auth/grant.type-test.ts, `readonly` in guard.ts | read-only grant type | T051 CR6 |
| lib/domain/session-token.ts + test, sign-in.ts:13 (new export `UUID_PATTERN`) | non-UUID id counts as not signed in | T050 |
| eslint.config.mjs, new eslint.config.test.ts | second boundary rule `peoplehub/database-boundary`; T005's rule kept | T050 |
| new app/sign-in/actions.test.ts | tests only; actions code unchanged | T050 |
| lib/data/connection-security.test.ts | pins the one root certificate | T050 (routed R2); T051 CR3 |
| tests/guard-coverage.test.ts | .js/.jsx routes, "use server" only in actions.ts | T050; T051 CR4 |
| lib/seed/generate.ts (new export `TABLES`, map removed), scripts/seed.ts, scripts/db-check.ts | cleanups | T051 S1-S3 |
| tasks.md | ticks T049a, T050, T051; T049a text amended (section 5) | |

Screen text: only the refusal, "Loading" and the tab titles; all match contracts/routes.md.
package.json and lock file unchanged. No edits to spec, plan, contracts, research or data-model.
No new route, table or column. No `NEXT_PUBLIC_*`. No commit.
The two new test files are not named in plan.md; I count them as T050's "tests first".

## 3. Test-first for the [Rule] changes

I put the new tests on a `git archive` copy of HEAD (old source, no .env files; copy removed after).

| Change | Against old code | Matches report |
|---|---|---|
| Grant freeze and forging (T050 1, 2) | 5 guard tests fail | yes |
| CR12 frozen signed-in user | 1 guard test fails | yes |
| Non-UUID token (T050 3) | 5 fail | yes |
| Lint boundary (T050 4) | 17 fail | yes |
| CR6 read-only type | `tsc`: 2 errors in grant.type-test.ts | yes |

28 tests fail on old source, 77 pass. In the current tree: `vitest run` 480/480, `eslint .` exit 0.

- T050 5, 6, 7 and CR3, CR4 change tests only. They guard code that was already right, so they pass
  on HEAD. The builder's "shown failing on a broken copy / probe files" I did not repeat.
- S1-S3 are refactors with no new tests. I checked S1 and the seed output: identical before and
  after at sizes 44-53, 150 and 500 (including which sizes throw).
- `sign-in.ts` only exports an existing pattern.
- This proves each test fails without its fix. It cannot prove the order they were written in, or
  that the [Rule] work ran on Opus; I have only the builder's word for both.

## 4. Contract behaviour

No contract behaviour changed.
- Routes, actions, refusals and redirects are as before, apart from T049a's new text and titles.
- A signed cookie with a non-UUID id now means "not signed in" (sent to /sign-in) instead of a
  database error. That agrees with routes.md and research.md section 1.
- The stricter grant is internal; who may do what (`can()`) is untouched.
- Seed output, table order and exit codes are unchanged.
- research.md sections 1 and 3 no longer describe all of it (run-time grant check, wider lint and
  coverage tests). The builder lists this for the planner (section 15, item 6).

## 5. Process points

1. **tasks.md T049a text was changed**, not only ticked: it now allows and requires the
   `[...rest]/page.tsx` line the old text forbade. The builder's round 1 stopped there, as told.
   I take this to be the planner's amendment, but git cannot show the author. Please confirm.
2. **T051 "one line per finding" is not fully met.** Section 13 folds S4-S18 (15 findings) into one
   line with shared reasons. I could not judge those 15. Ask for 15 lines, or accept it.
3. **T050 was ticked with two declared gaps:** the `security-review` skill could not start (method
   applied by hand), and the Data API was proven from the database catalog only, not over HTTP (no
   anon key in the repo). `.git/refs/remotes/origin/HEAD` was set at 02:38:56, after the builder
   report, so the skills may now start if you want a skill run.

## 6. Not-changed items: are the reasons good?

| Item | Judgement |
|---|---|
| Grant not tied to its target | Plausible; routing to 002 is in log.md, which I was told to ignore, so unchecked. Phase 1 has only section targets (my reading of the report) |
| CR1 / cookie never expires | Partly. research.md section 1 chooses no expiry and no session table. Its "known limit" is about restored tabs, not a copied cookie. Needs the written acceptance the builder asks for (15.2) |
| CR2 check is per file | Good: T035 prescribes it |
| CR5 createRequire not caught | Good: stated in the comment; nothing uses it as far as the report says |
| CR7, CR6, CR3, CR4, CR12 | Fixed |
| CR8 loading announcement | Good: T049a prescribes the markup |
| CR9 PUBLIC function right | Routed to phase 3, as you said. Fact check: the lockdown migration (lines 47-51) revokes defaults from anon and authenticated only, and there are no functions today. So contracts/seed.md's "or by default later" is **not true yet** for functions. The phase 3 item should close that |
| CR9b service_role defaults | Acceptable as a planner item. db:check covers service_role on the tables |
| CR10 sizes about 46-52 | **Reason is thin.** "Only 150 and 500 are used", but contracts/seed.md takes any `--size`. My run: 46 and 50-52 pass validation and give Exited (or onboarding) people leave requests, so they would load into the shared database; 47-49 fail validation; 45 and below throw. Not caused by this batch. Worth a parking-lot or planner line |
| CR11 seed fails from late 2027 | Good as a deferral: data-model.md:209-210 fixes 2026 and 2027. The date itself I did not test |
| CR13 bad option exits 1 | Good: contracts/seed.md has no code for it |
| CR14 address on the command line | Good: T041 prescribes it |
| CR15 metadata route files | Good: I found none |
| M1 time zone in seed.ts | Good: T017 and contracts/seed.md say Asia/Kolkata |
| M2 grant set per module copy | Note only; fine |
| S4-S18 | Not judged (section 5, point 2) |

Not run by me: `npm run build`, browser checks, `db:check`, the bundle search. I opened no
`.env*.local` file.
