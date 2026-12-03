# Batch 03: planner answer (T009, T026)

Date: 2026-12-03. Answer to `batch-03-builder.md`, section 4.

**Answer: the text was not in `contracts/routes.md`. It is now.** I added one line to the
contract, as the coordinator approved. Nothing else changed. No task ticked. Nothing committed.
`/speckit-analyze` on the change: no findings that need action.

Paths below are inside `specs/001-foundation/`.

## 1. What the docs said before the change

- `contracts/routes.md` had "You don't have access to this", "Go to Home" and "Page not found"
  (`contracts/routes.md:19` and `:26`). It had "Try again" only as part of the sign-in page's own
  error (`contracts/routes.md:75`, line 73 before the change). It did not have "Something went
  wrong".
- The words came from three other places, and they agree with each other:
  - `research.md:123`: Something breaks while loading → "Something went wrong" with "Try again".
  - `plan.md:140`: `global-error.tsx # "Something went wrong"`.
  - `tasks.md:90` (T026): `app/global-error.tsx` ("Something went wrong" and a "Try again" button).
- So the builder used the right words. The screen text in `app/global-error.tsx:18-20` matches.

Why it was a gap: the rules for every task say "Screen text comes from `contracts/routes.md`, word
for word" (`tasks.md:30`), T026 says to use "the exact text in contracts/routes.md" (`tasks.md:90`),
and T048 checks that screen text still matches that file (`tasks.md:165`). For this one screen the
contract had nothing to copy or compare.

It is a doc gap, not a behaviour gap. `research.md:123` already fixed what the person sees.

## 2. The change

`contracts/routes.md`, under "What a visitor sees":

```diff
 - No address ends in a crash or a blank page (FR-013, SC-004).
+- If something breaks while a page loads, the person sees "Something went wrong" and a
+  "Try again" button.
 - All signed-in pages are sent with `Cache-Control: no-store`.
```

The line also covers `app/(app)/error.tsx`, which T029 builds with the same words (`tasks.md:104`).
The sign-in page keeps its own error text (`contracts/routes.md:75`, `tasks.md:103`).

No code change is needed. T026 stays ticked and stays correct.

## 3. `/speckit-analyze` result

Run on the changed files. It reads only. I skipped its optional commit hooks; only the coordinator
commits.

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| U1 | Underspecification | LOW | `quickstart.md:108-113`, `tasks.md:154` | No walkthrough step makes "Something went wrong" appear. The only failure the walkthrough causes is a wrong `DATABASE_URL`, which shows the sign-in page's own error | No change. The text is checked by T048 against the contract. A step that breaks a signed-in page on purpose would be new work no doc asks for |

No other finding.

| Check | Result |
|---|---|
| Requirements (FR and SC) | 30, all with at least one task (100%) |
| Tasks | 55, each ID used once |
| The new line against the other docs | Same words in `research.md:123`, `plan.md:140`, `tasks.md:90` and `tasks.md:104`. No doc says anything different |
| Constitution | Principle VIII asks for an error state on every data screen and plain words. The line records text that already met it. No principle touched |
| `[Rule]` tags | Not affected. No task text changed |
| Critical / High / Medium / Low | 0 / 0 / 0 / 1 |

## 4. Next steps

None for the builder. The coordinator can commit `contracts/routes.md` with batch 03.
