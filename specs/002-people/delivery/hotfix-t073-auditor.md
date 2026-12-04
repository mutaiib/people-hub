VERDICT: IN SCOPE

# Audit: hotfix T073 (002 amendment B12), scope and process

2026-12-04. Folder `people-hub-rel`, branch `hotfix/directory-search-first`, HEAD `33ebaf4`.
Code correctness was not reviewed, and tests, lint, build and the browser were not re-run.
`.env*.local` ignored.

## Approval and process

- B12 spec, plan, contracts, quickstart and tasks were committed before the code (`33ebaf4`).
  The planner report records no blocker before T073.
- The owner's direction and the coordinator's B12 decision are in the 002 log in the `people-hub`
  folder. That log also has "B12 accepted ... T073 to builder" (16:5x).
- The branch is the one T073 names. `main` is at `e493c63`, `develop` at `c269ada`. The T073 work
  is uncommitted, and the branch is level with its remote.
- T073 is not `[Rule]`. The diff touches no permission, guard, session, domain rule or write, and
  `lib/domain/directory-query.ts` is unchanged. The new read checks the `employee.list` grant.

## Scope

Every changed file is one T073 names:

| File | Task step |
|---|---|
| `components/people/text.test.ts`, `lib/data/people.test.ts` | (1), (2) |
| `lib/data/people.ts` | (a) |
| `components/people/text.ts` | (b) |
| `components/people/department-list.tsx` (new) | (c) |
| `app/(app)/people/page.tsx` | (d) |
| `components/people/directory-table.tsx` | (e) |
| `scripts/measure.ts` | (f), plus a wider address column for the new address |
| `specs/002-people/tasks.md` | one line: T073 ticked |
| `delivery/hotfix-t073-builder.md` (new) | builder report |

- No migration, package, variable, address parameter or button. `loading.tsx`, `error.tsx` and
  `directory-filters.tsx` are unchanged.
- T072 and T074 are still unticked.
- The reason for the change is the owner's words, not the demo audience.

## Evidence the builder reports (not re-run)

- Tests failing first (11), then 983 passing. Lint and build pass.
- "Sara" lines 1 to 9 and 18 pass, and the opening view was compared as Priya and Arjun.
  Lines 7 and 8 were done by typed address, line 6 by keyboard.
- `better-interface`: one LOW left unfixed (a department link named "People", like the menu link).
  The contract requires the department name as the link.

## Notes (none changes the verdict)

1. T073 asks for `better-interface` before the browser check. The report says it ran "after the
   code, on the running page" and does not show the order. It led to no change.
2. The builder seeded 500 people for screenshots and reseeded 150. T073 does not ask for this.
   The report says the laptop and live site share one database, so the live site showed 500
   people for about 35 seconds. Screenshots are in `people-hub-media/phase-2/`. I found no
   instruction for the seed or screenshots in the files I read; the builder's brief was not
   among them. The coordinator should confirm it was asked for.
3. The log lines approving B12 are uncommitted in the `people-hub` folder (on
   `feature/003-leave`). The hotfix branch's own log does not have them. Carry them over so the
   approval travels with the release.
4. The builder reports that `check-prerequisites.sh` refused the `hotfix/` branch name and that it
   took the feature folder from `.specify/feature.json`. Reasonable, and disclosed.
