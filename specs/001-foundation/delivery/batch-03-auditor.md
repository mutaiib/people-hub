VERDICT: IN SCOPE

# Batch 03 audit: T009, T026

Date: 2026-12-03. Uncommitted changes only, against `3d8b4ca`. I opened no `.env*.local` file. I
did not audit `.delivery/` or `specs/001-foundation/delivery/` as batch changes.

## Out-of-scope items

None.

## Trace of changes

| File | Task | Check |
|---|---|---|
| `lib/types.ts` | T009 | The four enums match data-model.md. 8 section ids, 12 actions in `ACTIONS`, 5 target kinds with the contract's fields, `CurrentUser` with the 5 named fields. No logic |
| `components/no-access.tsx` | T026 | Text matches; link goes to `/` |
| `components/placeholder.tsx` | T026 | Title and one line of text, both passed in. No text of its own |
| `app/not-found.tsx` | T026 | Text matches; link goes to `/` |
| `app/global-error.tsx` | T026 | Heading and button as T026 says. It brings its own `html`, styles and theme because it replaces the root layout |
| `components/reload-on-restore.tsx` | T026 | Reloads only on `pageshow` with `persisted === true` |
| `specs/001-foundation/tasks.md:62, :90` | – | Ticks only |

- Files: all six are in the plan's source tree or named in the task.
- Dependencies: `package.json` and the lock file are unchanged.
- Exports: only the T009 types, the three components T026 names, and the two default page exports.
- Routes, tables, columns: none added.
- No custom CSS or `className`.

## Screen text, word for word against `contracts/routes.md`

| Text | Where | In `contracts/routes.md` |
|---|---|---|
| "You don't have access to this" | `components/no-access.tsx:7` | Yes |
| "Go to Home" | `components/no-access.tsx:11`, `app/not-found.tsx:13` | Yes |
| "Page not found" | `app/not-found.tsx:9` | Yes |
| "PeopleHub" (tab title) | `app/global-error.tsx:14` | Yes, the app name |
| "Something went wrong" | `app/global-error.tsx:18` | **No** |
| "Try again" (button) | `app/global-error.tsx:20` | **No** for this screen. The words appear only inside the sign-in page's error line |

The last two are not out of scope: T026 names both exactly, `research.md:123` has the same words,
and `plan.md:140` names "Something went wrong". Noted, not blocking: the planner is checking
whether the contract should carry them. T048 compares screen text with that file, and T029 uses the
same two strings.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Pass: T009 and T026 only |
| Spec, plan, contracts unchanged | Pass |
| No commits by the builder | Pass: `HEAD` is still `3d8b4ca` |
| No `NEXT_PUBLIC_*` | Pass: none in `app/`, `lib/`, `components/` |
| Nothing from a later task | Pass: no shell, section pages, `app/(app)/`, domain rules or tests. `app/page.tsx` is untouched |
| Temporary screen-check pages | Pass: none in the repo |
| `[Rule]` | Neither task is tagged, and neither touches an item on the `AGENTS.md` list |

## Not checked

I did not re-run the tests, lint, build or the builder's screen check.
