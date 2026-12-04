VERDICT: OUT OF SCOPE

TEST-FIRST: PASS (from the builder report's evidence; tests not re-run by me). T020→T021 fails only because `directory-query.ts` did not exist yet, so no test body ran; then 30 of 30 pass. T028 has no unit test in its task. Its `tests/target-source.test.ts` change is shown skipping before and failing on a missing file after, then passing with the real path. The totals add up (797 + 2 skipped before, 828 + 1 skipped after).

Batch 03 (002-people): T020 to T029. Uncommitted changes only.

SCREEN TEXT: PASS. GUARDS AND GRANTS: PASS.

## Out of scope (one item)

1. `components/people/directory-filters.tsx:1`, `:27-30`: built as a client component with React state.
   - `specs/002-people/tasks.md:113` (T023) says "Server components". `research.md:206` gives "a form with an address works without browser code" as the reason for the design. `plan.md:185-191` marks the three other forms as client components, and this one only as "plain GET form".
   - What the user gets: the two selects need JavaScript. No task or contract covers that.
   - The builder declares it (report, Deviations 1) and gives a reason: Astryx `TextInput` and `Selector` hold their value only in React state. I did not check that. It still submits as a GET form to `/people` and imports nothing from `lib/data` or `lib/auth`.
   - T023 is ticked although it was not built as written. It is not among the questions in section 5, so make sure the planner rules on it: amend T023 and `research.md` 6, or change the component.

Everything else traces to a task.

## Screen text (against `contracts/routes.md`)

- All visible text in the new pages and components comes from `components/people/text.ts`, which is unchanged since batch 01.
- Directory and profile: title, search form labels and options, count, caption, columns, both empty states, back link, headings, labels, "No manager", "Not added", "Working" / "On leave", the four notices and both error screens match.
- "Loading" in the two new `loading.tsx` files is not in the 002 table. It is 001's rule (`specs/001-foundation/contracts/routes.md:58-61`): screen-reader text on every loading screen.
- Tab titles: "People", `<full name>`, "Page not found", and none when the guard refuses.
- No "Add employee", "Edit", "Exit employee" or "Edit my contact details" button yet, as T024 and T028 say.

## Guards and grants

| Where | Calls, in order | Result |
|---|---|---|
| `app/(app)/people/page.tsx:23-26` | `section.view` (people), `employee.list`; either refusal shows `NoAccess` before any read | matches T024 and the contract |
| `[id]/page.tsx:19-24` (`generateMetadata`) | `employeeTarget`, `employee.view`, `getProfile(grant)` | matches |
| `[id]/page.tsx:42-61` | `employeeTarget` → `notFound`; `employee.view`; `getProfile`; `employee.view_contact` → `getContact` only if allowed; `employee.view_team_today` only with at least one report, same target | matches T028 |

- `lib/data/people.ts`: every function takes a grant first and checks it with the actions in `contracts/changes.md` §4. No per-person function takes an id. `listDirectory` and `getProfile` select no phone or emergency contact.
- No target written by hand. `listManagerChoices` and `getEmployeeForEdit` (later tasks) are not there.
- `loading.tsx` and `error.tsx` read no data.

## Scope

| File | Task |
|---|---|
| `lib/domain/directory-query.ts`, `.test.ts` | T020, T021 |
| `lib/data/people.ts` | T022, T026 |
| `components/people/status-badge.tsx`, `directory-table.tsx`, `directory-filters.tsx` (see item 1) | T023 |
| `app/(app)/people/page.tsx`, `loading.tsx`, `error.tsx` | T024 |
| `components/people/profile.tsx` (the `actions` slot is in the task) | T027 |
| `app/(app)/people/[id]/page.tsx`, `loading.tsx`, `error.tsx` | T028 |
| `tests/target-source.test.ts` (`people.ts` must exist; `people-changes.ts` left for T033) | T028 (B2) |
| `specs/002-people/tasks.md` (ten ticks) | the batch |

All new files are named in plan.md. `package.json` and the lock file are unchanged. No migration.

## Process

- `tasks.md`: ticks only. No spec, plan, contract or quickstart edit.
- No commit by the builder seen. No `NEXT_PUBLIC_*` in `app/`, `components/`, `lib/` or `tests/`.

## Notes for the coordinator (not counted in the verdict)

1. T025 and T029 say to tick `quickstart.md` section 3. The builder did not, because its role file forbids editing it, and ticked both tasks. The line-by-line results are in the report, section 4. Someone with the right to edit the quickstart should tick it, or the tasks should stop asking.
2. T029 data writes: the quickstart "On leave" SQL, a hand change to that one row, then `npm run db:seed`. The task orders the SQL and the reseed; the date change is declared (Deviations 3). `plan.md` says the laptop and the live site share one database, so the live site saw these changes until the reseed.
3. Exited people still show under "Direct reports" (report, question 1). The code follows T026 and `data-model.md`; it is with the planner (B3).
4. Not checked in the browser, per the builder: loading and error screens, "There are no people yet.", keyboard-only use of the form. One server stream error was seen once and not explained.

## Not checked

- Code quality. `npm test`, `lint`, `build` and the browser checks not re-run.
- `.env*` files and `.delivery/` not opened. In `specs/002-people/delivery/` I read only the batch 03 builder report.
