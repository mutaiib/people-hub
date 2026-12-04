VERDICT: IN SCOPE

TEST-FIRST: PASS (from the builder report's evidence; tests not re-run by me). T066 (B5): the two new scanner checks fail first (2 failed, 9 passed), then pass; 866 → 868 tests. The `LogEntry` move, the `none` reading and the comment change no behaviour. T068 is not `[Rule]`; its proof is the browser check its task asks for.

Batch 04r: fix round 1 of 002 batch 04 (T068 and the B5 code changes).

## Items with no task behind them

None.

## The fix

| File changed in this round | Task |
|---|---|
| `app/(app)/people/new/error.tsx`, `[id]/edit/error.tsx`, `[id]/exit/error.tsx`, `[id]/contact/error.tsx` | T068 |
| `tests/target-source.test.ts` (property name also counts) | T066 (B5) |
| `lib/domain/change-log.ts` (`LogEntry` moved here, fields unchanged) | T008 (B5) |
| `lib/data/write.ts` (imports `LogEntry`; comment on the grant check), `write.test.ts` (import line) | T010 (B5) |
| `lib/domain/employee-input.ts` (`NO_MANAGER`, `readManagerId` exported) | T019 (B5) |
| `lib/domain/people-decisions.ts` (imports both; repeats neither) | T031 (B5) |
| `specs/002-people/tasks.md` (T068 tick) | the round |

- T068: each of the four files is a `"use client"` file that takes the same props as `app/(app)/error.tsx` and renders it. No text or layout of their own, so no new screen text: "Something went wrong" and "Try again" stay in one place. plan.md names all four. The three `[id]` folders hold only this file, as the task allows.
- The temporary `throw new Error("check")` is gone, and `new/page.tsx` reads the same as in batch 04.
- No file in `lib/domain/` imports from `lib/data/`.
- The scanner also counts a quoted property name (`{ "employeeId": id }`). It is the same property name B5 speaks of. No self-test covers that form (declared).

## My earlier findings

| Finding | Now |
|---|---|
| 03: `directory-filters.tsx` built as a client component against T023 | Settled: T023 carries amendment B3 (a coordinator ruling) and `research.md:206` says it is a client component |
| 04 note 4: the form takes `FormState` from `actions.ts` | Settled: `research.md` 7 now allows it (B5) |
| 04 note 4: `lib/domain` imports `LogEntry` from `lib/data/write` | Fixed in code |
| 04, empty template skips the checklist insert | Now in `contracts/changes.md` (B5) |
| 03 and 04: browser tasks ticked, `quickstart.md` not ticked | Still open: `quickstart.md` is unchanged |
| 04 note 3: local checks write to the database the live site shares | Nothing new: the builder reports no data change in this round |

## Process

- Ticks: T030 to T038 (batch 04) and T068. Nothing else ticked or unticked; T068 is the one task added.
- `contracts/changes.md`, `contracts/routes.md`, `plan.md` and `research.md` have B5 amendments in the uncommitted changes. The builder's file list for this round has none of them, and `routes.md` and `plan.md` were written before the round's first code file. File times alone don't show who wrote them.
- No new commit: HEAD is still 9ef2fe7. `package.json` and the lock file are unchanged. No `NEXT_PUBLIC_*` in `app/`, `components/`, `lib/` or `tests/`.

## Not checked

- Code quality. `npm test`, `lint`, `build` and the browser check not re-run. "Try again" was not clicked, and the three `[id]` error screens can't be seen until their pages exist (builder).
- `specs/002-people/delivery/batch-04r-builder.md`: I used section 8 of `batch-04-builder.md`, which your message also names. `.env*` files and `.delivery/` not opened.
