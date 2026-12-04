VERDICT: PASS

# Batch 16: reviewer report (T049a, T050 [Rule], T051 [Rule])

Date: 2026-12-04. Reviewer on Opus. I looked only at uncommitted changes, and read the two new
files (`app/sign-in/actions.test.ts`, `eslint.config.test.ts`) in full. I used sections 9 to 16 of
`batch-16-builder.md` as the final state. I did not open `.delivery/`, other delivery files or
`.env*.local`.

This is not a test-only batch, so there is no TEST-FIRST line. Below, I check the `[Rule]` work
by reverting each fix.

## What I ran

| Check | Result |
|---|---|
| `npm test` (`tsc --noEmit && vitest run`) | 16 files, 480 tests passed |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0 |
| Files in `.next/static` that contain `DATABASE_URL`, `SESSION_SECRET` or `postgres` | 0 |
| `grep -rn "can't sign in" app components` | one line, `app/sign-in/page.tsx:24`, ends "Choose someone else." |

I did not run the app or open a browser this time. The title checks in a browser are the
builder's (sections 3 and 10).

## [Rule] work: was it test-first?

The builder says T050 and T051 ran in an Opus subagent, and the simplify reviewers too. Git cannot
show the order in which uncommitted work was done. So I checked the next best thing: each new test
fails when only its fix is taken away, and fails for the right reason. I did this in a copy of the
repo in my scratch folder, with its own `.git` folder. The real repo was not touched (`git status`
was the same before and after).

| Fix taken away (put back to `HEAD`) | Tests that fail | Reason | Verdict |
|---|---|---|---|
| `lib/auth/guard.ts` (fixes 1, 2, CR12, CR6) | 6 in `guard.test.ts`: forged by a cast, a copy, grant frozen, new action or role refused, signed-in person frozen, grant keeps its own copy. `tsc`: `grant.type-test.ts(20,3)` and `(22,3)` "Unused '@ts-expect-error'" | the assertions about freezing and forgery fail; the type test fails because `Grant` is writable | right reason |
| `lib/domain/session-token.ts` (fix 3) | 5 of 15 in `session-token.test.ts` (word, number, SQL text, extra character, braces) | `verifySession` returns the id instead of null | right reason |
| `eslint.config.mjs` (fix 4) | 17 of 30 in `eslint.config.test.ts`, all of them "refuses" cases (odd paths, re-exports, `import()`, `require()`, the driver in `lib/data/x.ts`) | "expected [] to not deeply equal []": no boundary message. No parse error | right reason |

These changes only add tests, and the code under them did not change. They pass on the current
code: `app/sign-in/actions.test.ts` (fix 5), the CA pin in `connection-security.test.ts` (fix 6,
CR3), and the `"use server"` and file-type checks in `tests/guard-coverage.test.ts` (fix 7, CR4).
The builder reports they were shown failing on broken copies. I did not repeat that. They read
correctly. The pinned fingerprint is the same as the one in task T014a (`tasks.md:75`).

The seed and script changes (S1, S2: `lib/seed/generate.ts`, `scripts/seed.ts`,
`scripts/db-check.ts`) are not rule code. `decided_by: person.manager_id` is the same value as the
removed `byId` lookup. The builder reports the checksums are unchanged at 150 and 500, and the
dry-run checksum is `d3f20e36…f029`.

## Did any contract behaviour change?

No.

- **Session token:** `verifySession` now refuses a signed token whose id is not a UUID, so the
  visitor counts as not signed in and is sent to `/sign-in`. Before, that id reached the database
  lookup and caused a database error. The new behaviour is what `contracts/routes.md` asks for: no
  address ends in a crash (FR-013), and a visitor without a valid session goes to `/sign-in`.
  research.md section 1 still holds. The `v1.<id>.<signature>` format and the HMAC are unchanged.
- **Guard:** grants and the signed-in person are now frozen, and `assertGrant` also checks at run
  time that `authorize()` made the grant. This changes nothing a user sees: the same `can()`
  decides, with the same results. `CurrentUser` is flat (`lib/types.ts:22-28`), so a shallow freeze
  covers all of it.
- **Lint boundary and coverage test:** stricter checks, no app behaviour.
- **T049a:** the refusal text, tab titles and "Loading" match the amended `contracts/routes.md`
  ("Browser tab titles", "Loading, and text the design system supplies", the Actions table). Each
  section title comes from `section.label`, not typed again. The `authorize` calls are untouched.
  `app/global-error.tsx` still has `<title>PeopleHub</title>`. The `[...rest]` line matches the
  amended T049a text word for word.

## Findings

### 1. T051, builder report section 13 row "S4–S18": MINOR. Fifteen findings share one line

- **Rule broken:** T051: "Report one line per finding: what it was and what changed." S4 to S18
  are grouped with one shared reason ("low value, blocked by task text, or not checkable without a
  database write"). So I cannot tell which reason goes with which item.
- **Fix:** list S4 to S18 one line each, with its own reason. This is a report change only, no
  code.

### 2. T050, builder report section 12 row 4: MINOR. The Data API check is half done, but T050 is ticked

- T050 asks that "the Supabase Data API can read none of the 9 tables". The database side is
  shown: `db:check` and read-only catalog queries find no grants. The HTTP side was not tried,
  because the repo holds no anon or publishable key.
- **Fix:** either the owner provides the publishable key for a one-time HTTP check (it could
  join T053 or T055), or the coordinator records that the database-side evidence is enough. The
  catalog proof is strong, so I do not block on this.

### 3. T049a, `app/(app)/[...rest]/page.tsx:6`: NIT. The new line sits between the comment and the function it describes

- The builder said so. The task text allowed only that one line, so no change is needed now.
  T051's simplify pass could move the comment later.

## The items left unchanged: are the reasons sound?

| Item | Reason given | My view |
|---|---|---|
| Grant not tied to its target | Routed to the 002 contracts | Sound. Phase 1 has no data function that takes a target |
| Cookie never expires (T050) and CR1 (a copied cookie works) | research.md section 1 | Partly. Section 1 chooses a cookie with no expiry date and accepts restored cookies under "Known limit". It does not say in writing that a copied cookie stays valid until the secret changes. That is not "reused for another person" (T050's wording), because the copy is still the same person. The planner item in section 15.2 to accept it in writing is the right step |
| CR2 guard check per file, not per action | T035 sets it | Sound. T035 checks whole files. The new `"use server"` rule now keeps every action in `actions.ts`, which closes most of the gap |
| CR5 lint misses `createRequire`, `module.require` | Comment says so | Sound. Lint is the second line of defence. The grant type and run-time check are the first |
| CR8 "Loading" status may not be announced | T049a prescribes it | Sound for this batch. The point is real: a status area that already holds its text when it appears is often not read out. Routed in section 15.7 |
| CR9, CR9b | Phase 3 (coordinator) | As you said. Note that research.md section 0 (line 26: "now or by default later") does not match CR9 today, so the fix should update that line too |
| CR10 `--size` about 46 to 52 | Only 150 and 500 are used | Acceptable for phase 1. `contracts/seed.md:20` gives no range, so the contract allows those sizes. Routed in section 15.7 |
| CR11 seed fails from about mid-November 2027 | data-model.md fixes 2026 and 2027 | Sound for the demo, which runs in December 2026 |
| CR13 exit code for a bad option | contracts/seed.md has none | Sound. The exit codes table (`seed.md:54-61`) has no row for it |
| CR14 admin address on the command line | T041 prescribes it | Sound. `scripts/db-migrate.sh` is set by T003, T007 and T041 (`tasks.md:50`, `:54`, `:145`). It is local only |
| CR15 metadata route files | None exist | Sound |
| M1 `scripts/seed.ts` hard-codes `Asia/Kolkata` | T017 and contracts/seed.md | Sound: T017 (`tasks.md:81`) names the literal, and `seed.md:21` names the zone |
| M2 the grant set belongs to one copy of the module | Note only | Sound for phase 1: no production code calls `assertGrant` yet (only tests). See note 1 |

## Notes, not findings

1. **Check this when phase 2 starts:** `assertGrant` now trusts only grants in a module-level
   `WeakSet`. If Next.js ever loads `lib/auth/guard.ts` twice in one server (two module copies), a
   real grant made in one copy would be refused in the other. Nothing calls it in production
   today. Phase 2's first data function should be tried once on a production build before it
   merges. I suggest the planner adds that to a 002 task.
2. **Docs drift (builder section 15.6):** research.md section 3 (lines 107-118) still says the
   grant is checked "at compile time" only. It now also checks at run time and is frozen. The
   planner should update the wording. No behaviour depends on it.
3. **Process (builder section 16):** a T050 subagent ran `pkill -f next-server`, which matched by
   name across the whole machine. `_common.md` ("Never touch ... anything outside this repo")
   argues against broad kills like that. Stop servers by their own process id or task instead. I
   could not check the builder's statement that another project's server was not affected.
4. The `security-review` skill could not start without `origin/HEAD`, so it was applied by hand.
   The builder reported this as a deviation. The owner question in section 16 is the fix.

## Files I wrote

This report only. My copy of the repo for the revert checks is in my scratch folder, outside the
repo, and holds no `.env` file.
