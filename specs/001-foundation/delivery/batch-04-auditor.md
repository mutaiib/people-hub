VERDICT: IN SCOPE

# Batch 04 audit: T010, T015, T018, T020 (test only)

Date: 2026-12-03. Uncommitted changes only, against `4693229`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None in the repo.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `lib/domain/sign-in.test.ts` | T010 | Every case in the task. The onboarding row (line 25) is a listed, not-Exited person |
| `lib/domain/dates.test.ts` | T010 | The two Kolkata cases, with the task's times and dates |
| `lib/seed/generate.test.ts` | T015 | Every item in the task is asserted. One assertion goes further (choice A below) |
| `lib/domain/session-token.test.ts` | T018 | Signed token; changed id, changed signature, wrong secret, empty string, missing part, wrong version |
| `lib/domain/permissions.test.ts` | T020 | 24 cells, the two onboarding cases, Exited × 3 roles × 8 sections, unknown action. Nothing from T032 |
| `lib/domain/sections.test.ts` | T020 | Priya 8, Arjun 6, Sara 4, Kabir 5, in contract order |
| `specs/001-foundation/tasks.md` | – | Ticks for the four tasks only |

No new dependency, route, table, export or screen text. No code under test in `lib/domain/` or
`lib/seed/`.

## Interface choices (builder report section 4)

| Choice | Against the docs | Ruling |
|---|---|---|
| `generateCompany({ size, today: "YYYY-MM-DD" })`; arrays keyed by table name; snake_case columns | Table and column names match data-model.md. T016 says "one object with an array per table, shaped like the table columns"; research.md section 7 gives `todayInZone`'s string as "today" | Consistent |
| Numbers for days and years; `null` for empty `manager_id`, `demo_login_order`, `days_per_year`, template `employee_id` | These are the optional columns in data-model.md sections 2, 3 and 7 | Consistent |
| `checkSignIn` accepts `undefined`, returns exactly `{ ok: true }` or `{ ok: false }`; onboarding is let in | T010; `contracts/routes.md` refuses only non-UUID, unlisted and Exited; Kabir is on the sign-in list | Consistent |
| `todayInZone(zone, now: Date)` | T010, T011, research.md section 7 | Consistent |
| `signSession` and `verifySession` synchronous; `verifySession` returns `string \| null` | T018, T019, research.md section 1 | Consistent |
| `visibleSections` returns objects with an `id` | T021: `SECTIONS` entries have id, label, href, phase text | Consistent. The tests do not check label, href, phase text |
| 24-cell table uses Active users, so Employee × `onboarding` is `false` | `contracts/permissions.md`, `section.view` table | Consistent |

Two things the code batches should know:

- **A. Not listed in section 4:** `generate.test.ts:192-196` requires the six sign-in users to have
  the **same ids** at size 150 and size 500. T015 says only "the same six sign-in users". It fits
  T016 (ids hashed from a stable key) and I count it as in scope, but it binds T016.
- **B. UUID format (builder question 1):** a real gap. `contracts/routes.md` and research.md
  section 1 say "UUID" without saying how strict. The `checkSignIn` tests use version-4 shaped ids,
  and no test checks the shape of seed ids or feeds a seed id to `checkSignIn`. So a strict check
  in T011 plus unversioned hash ids in T016 could pass every unit test and refuse all six
  sign-ins. The planner should settle it before T011 and T016.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass |
| Tests fail, as expected | Pass: I ran `npx vitest run`. All 6 files fail, each on its missing module. T011, T016, T019, T021 are unticked |
| Spec, plan, contracts unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `4693229` |
| No `NEXT_PUBLIC_*` | Pass: none in `lib/`, `app/`, `components/` |
| Nothing from a later task | Pass in the repo |
| Working code written outside the repo | **Breach of the brief**, see below |

**Builder deviation 2.** The Opus subagent wrote working versions of five modules (T011, T019, T021)
in a scratchpad folder and ran the tests against them, though the batch said not to write the code
under test. None of it is in the repo, so the verdict stands. The builder says the folder is
deleted; I cannot check that. For the coordinator: commit these tests before any implementation
(research.md section 5), so any later change to a test shows in the diff, and have T011, T019 and
T021 written fresh, as the builder says.

## Not checked

- The builder's stub runs (95 tests compile and run) and the `[Rule]` subagent's model.
- I did not run `npm test`, `npm run build` or lint.
