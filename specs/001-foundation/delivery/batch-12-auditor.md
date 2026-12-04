VERDICT: IN SCOPE

# Batch 12: auditor report (T031 re-check, T033, T034, T035, T036, T039)

Date: 2026-12-04. Scope and process only, not code quality. Section 8 of the builder report is
taken as the final state.

## Out-of-scope items

None.

## Changes checked

| Change | Task |
|---|---|
| `lib/domain/permissions.ts` | T033 |
| `app/(app)/[...rest]/page.tsx` (new; in plan.md:158) | T034 |
| `tests/guard-coverage.test.ts` (new; plan.md:197) | T035 |
| `tests/no-public-env.test.ts` (new; plan.md:198) | T036 |
| `lib/seed/validate.ts` (new), `lib/seed/generate.test.ts` (size 150 and 500 test) | T039 |
| `specs/001-foundation/tasks.md`: ticks for T031, T033 to T036, T039, no other change | batch |

## T033 against contracts/permissions.md: matches

| Contract | permissions.ts |
|---|---|
| Order 1: Exited → no | line 13, first |
| Order 2: unknown action → no | line 16, second |
| Order 3: the action's row decides | lines 19-58 |
| `employee.create`, `leave.configure`, `activity_log.view`: HR Admin | 20-23 |
| `employee.edit`, `employee.exit`: HR Admin | 25-27 |
| `leave.apply`, `leave.cancel`: self only, every role | 30-33 |
| `leave.approve`, `leave.reject`: self refused before role; HR Admin all; Manager direct reports; Employee no | 35-42 |
| `leave.view`: HR Admin all; Manager self and direct reports; Employee self | 44-48 |
| `onboarding.complete_task`: four rules, first match wins, same order | 74-91 |
| `section.view` table | 95-116 (unchanged by this batch) |
| Self and direct report defined from the target's ids; no lookups; pure | 64-71; imports only types and `ACTIONS` |

A target of the wrong kind is refused. This follows the contract's "Target" column.

## T034, T035, T039
- T034: `requireUser()` then `notFound()`, nothing else. No new screen text: "Page not found" and
  "Go to Home" come from the existing `app/not-found.tsx`.
- T035: file names, public list, both guard calls, and the `SECTIONS` page check match the task.
  Either quote style is the same call. The "finds the pages to check" test (lines 39-41) is part of
  the same check.
- T039: one export, type-only imports. Each check traces to contracts/seed.md step 5, the T038
  cases, or the numbers in data-model.md "Sample data". Its messages are not screen text.

## T036: the reading of "source files" is acceptable
- The task says "source files". Code, settings files and `.env.example` fit that. Documents do not,
  and scanning them would fail on rule text that only names the prefix
  (`.delivery/roles/auditor.md`). `.delivery` is not on the task's skip list, so this reading is
  what keeps the test passable.
- Skipping `.git` adds nothing to scan or hide: it holds no source files.
- Checked by name: outside `.delivery`, `specs`, `.specify`, `.claude` and `.env*.local`, no
  tracked or new file mentions the prefix. The tracked files the test does not read are
  `.gitignore`, `supabase/.gitignore`, `AGENTS.md`, `CLAUDE.md`, the favicon, the certificate and
  non-code files of that kind. `.env.example` is read.
- Limit: a `.env` or `.env.production` added later would not be scanned (line 12 matches only
  `.env.example`). Next.js reads those files, so a public variable set there would pass this test.
  None is tracked today.

## Process
- Ticks match the batch. T037 and T040 onward are unticked.
- No spec, plan or contract edits. No new commit: HEAD is `69880ee`.
- `package.json` is not changed. No new route beyond the planned catch-all, no table or column.
- No `NEXT_PUBLIC_*`. Nothing from a later task or phase.
- `lib/domain/permissions.test.ts` and `lib/seed/validate.test.ts` are unchanged.
- `npm test`, run by me: 13 files, 418 tests passed. This meets "Done when `npm test` is green" for
  T033 and T035.
- I did not rerun lint, build (it loads `.env.local`) or the browser checks. Those results are the
  builder's.

## Notes for the coordinator (not scope findings)
1. T031: the task says "Tick quickstart.md section 4". Every box in that file is still empty, and
   the file is unchanged. The evidence for the tick is the pass or fail report (batch 10, plus the
   carried line here). Decide who ticks quickstart.md, or accept the report in its place.
2. T039 and constitution III: `lib/seed/validate.ts` has its own loop, overlap and day-count logic
   (lines 70-82 and 136-191), outside the domain module. The task needs these checks, and the domain
   rules are phase 2 and 3. If nobody joins them up then, there will be two versions of the same
   rule. T039 is not tagged `[Rule]` in tasks.md; the builder reports that the coordinator decided
   this.
3. T039 counts only pending and approved requests for overlap and allowance. LV-4 says "overlaps
   another request" without naming statuses. This is the builder's reading, for the reviewer.
4. Builder question 2 (a signed-in unknown address returns HTTP 200) is still open. routes.md names
   no status code.
5. I could not check from the diff which model did each task. The builder reports an Opus subagent
   for T033 to T035, the three `[Rule]` tasks.

## Not checked
`.delivery/`, `.env*.local` and `specs/001-foundation/delivery/` as changes (ignored, as told). From
that folder I read only the builder report. I did not see the parking-lot line.
