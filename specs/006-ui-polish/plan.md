# Plan and Tasks: Interface quality across the product

**Branch**: `feature/006-ui-polish` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)
**Target time**: 8 hours of work, spec to live. The wait at the owner checkpoint (T019) is not
counted.
**Planned on**: Claude Fable 5.2 (`claude-fable-5-2`), as the constitution requires.

## Summary

Every screen from phases 1 to 5 reaches the PRD's interface quality bar (§2, §6, §9). No feature,
rule, permission or saved data changes (R-1).

The approach: build one small set of shared page parts and one formatting file first. Move two
screens onto them (Home and Approvals) and show the owner. After the owner approves the look, four
builders move the other screens side by side. A change to a shared part then shows on every screen.

## Technical context

- **Builds on**: Module 0's stack, theme and layout: Next.js App Router, Astryx with the neutral
  theme, Tailwind for spacing and layout only, the Astryx `AppShell` with its phone menu. The
  guard, `can()`, the data files and every server action stay as they are.
- **New here**: one folder of shared screen parts, `components/ui/`. One test,
  `tests/ui-consistency.test.ts`. Two action test files. No package, table, column, route,
  migration or setting in Stories 1–8. Stories 9–12 later added two migrations for the exit
  reason (`supabase/migrations/20261205103000_exit_reason.sql`, `…103100_exit_reason_required.sql`)
  and `app/robots.ts`.
- **Speed**: every page loads in under 2 seconds with 500 employees (`npm run measure`, unchanged).

## Constitution Check

Checked before the design and again after it. All ten pass.

| Principle | How this module meets it |
|---|---|
| I. Spec-Driven Development | One short spec, this one plan file. The spec names PRD §2, §6, §9 and the screens' IDs. This plan writes no app code |
| II. Server-Enforced Permissions | No change to `can()`, the guard or the session. No new page, action or read. The two changed actions still call the guard first. "Undo" posts to the existing `addHolidayAction`, so the server checks it like any add |
| III. Test-First Business Rules | Stories 1–8: no change under `lib/domain/`. Stories 9–12 changed rule code (for example approval lists, onboarding, the exit, the limiter), each `[Rule]` task tests first on Opus. The two changes inside server action files are tagged `[Rule]` and get a failing test first. Every screen gets a browser check as each role, with screenshots |
| IV. Data Integrity by Design | Stories 1–8: no change under `lib/data/` or `supabase/`. Stories 9–12 added writes through `saveChange` (each with its log row in one transaction) and the exit-reason migrations. No stored balance |
| V. Every Change Is Audited | No new write path. An undone holiday removal goes through `addHoliday`, which writes its own log row. `tests/write-coverage.test.ts` stays green |
| VI. Rules as Data | No rule moves into code. Screen text stays in the `text.ts` files |
| VII. Grounded, Read-Only AI | Stories 1–8 changed only the look and words around the assistant. Stories 9–12 changed its prompt, tools and evals (help reply, small talk, balance wording, cost; T151, T152, T195, T196), each behind passing eval runs and the guard in `evals/last-run.json`. `tests/assistant-surface.test.ts` stays green |
| VIII. Plain Language, Usable Screens | This module is this principle. Astryx components only. Each screen group passes a `better-interface` review. A `plain-language` pass covers all screen text |
| IX. Ship Whole Modules | Scope is PRD §2, §6 and §9 as changed on 5 Dec 2026. Ships whole as `release/1.1.0`; its later polish ships as 1.1.x patches and `release/1.2.0` |
| X. Delivery | Shared parts first, then four screen groups in worktrees. One review. Live check per role. Target time above. Delivery log kept locally (Principle X) |

## Decisions

**Look**

- Stay on Astryx with the neutral theme: Principle VIII, and Module 0 settled it. No new theme,
  no custom CSS file. One mascot, decided by the owner on 5 Dec (check 39): our own
  yellow dog, drawn as layered SVG, which opens the HR assistant.
- Light mode only. Pin it in `app/providers.tsx`, so everyone sees the look that was checked.
  Dark mode is left out: it would double every check.
- The owner approves the look on two screens before the rest is built (T019). A change the owner
  asks for is made in a shared part or in theme settings, never on one screen.
- **Dropped 5 Dec 2026 (owner: Mobbin needs a paid plan):** the Mobbin references, pilot and per-screen runs below did not run and no step uses them. The look was set from the owner's own design and the full-screen critique instead.
- Reference screens come from the Mobbin plugin the owner installed (`mobbin:redesign-screen`,
  `mobbin:search`, `mobbin:best-practices`). It works on one screen or flow at a time. The
  references decide what to fix. Astryx decides how it looks. The spec decides what is in scope:
  a reference never adds a feature, a screen, a rule, a permission or data (R-1). An idea beyond
  the spec goes to the parking lot (local delivery notes), unbuilt.
- The pilot runs `mobbin:redesign-screen` on Home (HR Admin) and Approvals, web platform, at
  1440 px and 390 px. What the owner approves there becomes "the approved patterns", written in
  the delivery log. After that, a builder may run it on one screen of its group at a time, for
  that screen's problems, and stays within the approved patterns.
- Mobbin gets screenshots of sample data only, and never a secret. Its before and after images
  and short reports are saved in the local delivery notes.
- Tailwind classes stay for layout only (width, hide and show by screen width, padding). Colour,
  type, borders and shadows come from Astryx.

**Shared parts** (all in `components/ui/`, each built from Astryx components)

- `Page`: the frame of every page. It holds the back link, the title, one line of help, the
  notice, the one main action, and the padding and width for desktop and phone.
- `Notice`: the message after an action. It reads the `?notice=` value the actions already send,
  shows an Astryx `Banner`, and tells screen readers. It can hold one "Undo" button.
- `PageLoading`, `PageError`, `EmptyList`, `NoResults`: the four states of Story 3. `EmptyList`
  and `NoResults` say why and what to do next.
- `DataList`: a table on desktop. Below the `md` width it shows each row as a stacked block of
  label and value, so no table scrolls sideways. This is the same width at which the menu folds.
- `FormActions`, `ErrorSummary`, `ConfirmStep`: the save button with its cancel link, the list of
  problems above a form, and the one-step confirm for exit, reject, cancel and remove. They
  replace the two error summaries and the confirm form that exist today.
- `StatusBadge`: one badge for employee, request and task statuses. Every status shows its word.
- `format.ts`: every date, date range, date with time, number and "n days" text. The helpers that
  sit in three `text.ts` files today move here. The output stays the same.

**Behaviour**

- Feedback stays as it is built: the action redirects with `?notice=`, and the page shows a
  banner. It works without scripts and every write already does it. Toasts are not added.
- Notices after exit, reject, cancel and remove use the neutral banner, not the green one
  (Story 7). The six calm screens carry no tip and no prompt.
- Undo for a removed holiday (R-2): `removeHolidayAction` adds the removed name and date to its
  redirect. The notice shows "Undo", which posts those two values to the existing
  `addHolidayAction`. The holiday comes back with the same date and name. The activity log shows
  the removal and the adding back, as it should.
- Add employee lands on the new hire's checklist, `/onboarding/[id]?notice=added` (Story 1,
  check 1). Today it lands on the profile.
- One main action per screen (R-3): the one primary button. Other actions are plain buttons or
  links. On Approvals and on Home's approvals part, "Approve" is the main action of each row.
- `tests/ui-consistency.test.ts` keeps the shared parts in use: dates and numbers are formatted
  only in `format.ts`; `Badge` and `Banner` are imported only by the shared parts; every
  `page.tsx`, `loading.tsx` and `error.tsx` under `app/` uses a shared part. A `NOT_YET` list
  names the files not moved yet. Each builder removes its files from it. It ends empty.
- Browser checks use the `run` skill and the agent's browser, as in earlier modules. No test
  package is added.

## Data changes

None.

## Files

```text
# Shared parts (Setup; Story 6)
components/ui/format.ts            # dates, numbers, "n days"
components/ui/format.test.ts       # the format tests, moved from the three text.test.ts files
components/ui/page.tsx             # Page
components/ui/notice.tsx           # Notice, with an optional Undo
components/ui/states.tsx           # PageLoading, PageError, EmptyList, NoResults
components/ui/data-list.tsx        # DataList
components/ui/form.tsx             # FormActions, ErrorSummary
components/ui/status-badge.tsx     # StatusBadge
components/ui/text.ts              # shared words: Loading, Try again, Something went wrong
tests/ui-consistency.test.ts       # keeps the shared parts in use
app/providers.tsx                  # light mode

# Two action changes (Stories 1 and 2; [Rule])
app/(app)/people/actions.ts                 # add lands on the checklist
app/(app)/people/actions.test.ts            # new
app/(app)/leave-settings/actions.ts         # remove sends the name and date for Undo
app/(app)/leave-settings/actions.test.ts    # new

# Screens, by group (Stories 1 to 7)
home:      app/(app)/page.tsx, app/(app)/_home/*, app/(app)/approvals/{page,loading,error}.tsx,
           components/home/*, components/leave/{approvals-table,approve-button}.tsx
shell:     app/sign-in/*, app/not-found.tsx, app/global-error.tsx, app/(app)/{error,loading}.tsx,
           app/(app)/[...rest]/page.tsx, app/(app)/activity-log/*, app/(app)/assistant/{page,loading,error}.tsx,
           components/shell/*, components/sign-in/*, components/no-access.tsx,
           components/activity/*, components/assistant/{ask-panel.tsx,text.ts}
leave:     app/(app)/approvals/[id]/reject/*, app/(app)/my-leave/** (not actions.ts),
           app/(app)/people/[id]/leave/*,
           components/leave/{apply-form,balance-cards,confirm-form,reject-form,request-table,year-switch}.tsx
settings:  app/(app)/leave-settings/** (not actions.ts),
           components/leave/{allocation-form,holiday-form,holidays-table,leave-type-form,leave-types-table}.tsx
people:    app/(app)/people/** (not actions.ts, not [id]/leave), app/(app)/onboarding/** (not actions.ts),
           components/people/*, components/onboarding/*
```

No file under `lib/`, `supabase/`, `scripts/` or `evals/` changes.

## Contracts

None. The module adds no rule code and no AI tool. The two `[Rule]` tasks change one redirect
address each; their tests say what the address must be.

## How to check

- **Rule tests**: `app/(app)/people/actions.test.ts` and
  `app/(app)/leave-settings/actions.test.ts` prove the two redirects, and that each action still
  calls the guard and its one write. `npm test` runs them with every earlier test.
- **Nothing else changed (R-1)**: `git diff --stat develop -- lib supabase scripts evals` is
  empty. The action files differ from `develop` only in the two redirects. Every earlier test
  passes with no edit to it, except the format tests that move.
- **Browser check** (R-4): every screen in the spec's list, as each role that uses it, at 1440 px
  and 390 px. Sign in as Priya (HR Admin), Arjun (Manager), Sara (Employee) and the new hire.
  Screenshots are saved locally, one folder per group, named `<screen>-<role>-<width>.png`. For each
  screen: one main action, the four states, no sideways scroll at 390, keyboard reach and visible
  focus, statuses with words.
- **First-use walks** (Story 1): three timed, recorded walks. Priya adds a hire and lands on the
  checklist. Arjun approves from Home in under 30 seconds. Sara finds her balance and applies.
- **UI review**: one `better-interface` review per screen group.
- **References**: the Mobbin report for Home (HR Admin) and Approvals at both widths, approved by
  the owner. Later reports, one per screen, are optional and saved in the local delivery notes.
- **Evals**: none due. No prompt, model or tool changes.
- **Speed**: `npm run measure` stays under 2 seconds on every page.
- **Live check**: on the live URL, the three first-use walks and one pass of every menu page per
  role, at both widths.

## Parallel work

Setup and the pilot come first, on the module's branch. After the owner checkpoint, four builders
work side by side, each in its own worktree. Each owns the files of its group in "Files".

- Shell: sign in, menu, error pages, Activity log, Assistant → `feature/006-ui-polish-shell`
- Leave: reject, My leave, apply, cancel, a person's leave → `feature/006-ui-polish-leave`
- Settings: the eight Leave settings screens, with Undo → `feature/006-ui-polish-settings`
- People: the six People screens and the two Onboarding screens → `feature/006-ui-polish-people`

Shared files, and who may change them after Setup:

- `components/ui/*`: the coordinator only. A builder who needs a change asks for it.
- `components/leave/text.ts`: Leave and Settings both edit it, each only its own blocks
  (Settings owns `SETTINGS_*`, `TYPE_FORM_TEXT`, `HOLIDAY_*`, `REMOVE_HOLIDAY_TEXT` and
  `ALLOCATION_*`).
- `tests/ui-consistency.test.ts`: each builder only removes its own lines from `NOT_YET`.

## Complexity Tracking

No breach.

## Tasks

**Format**: `- [ ] [ID] [P?] [Rule?] [Story?] What to do, with the file path`

- **[P]**: can run at the same time as other tasks (different files, nothing unfinished it needs)
- **[Rule]**: writes or changes permissions, sign-in, the domain rules module, a one-transaction
  write, or the HR assistant's tools, data access or answer checks, or their tests. Runs on Opus
  or Fable (see `AGENTS.md` → Models)
- **[Story]**: the user story the task belongs to. Stories 2 to 6 are qualities of every screen,
  so their work is done screen group by screen group and tagged `[US2-6]`.

**The screen checklist.** A screen group task is done when every screen in it passes all of this:

1. It sits in `Page`. Its `loading.tsx` uses `PageLoading` and its `error.tsx` uses `PageError`.
2. It has one primary button (R-3). Other actions are plain buttons or links.
3. Every save ends on a page that shows a `Notice` (US2-1).
4. A form shows each problem next to its field, in words that say how to fix it, and keeps what
   was typed (US2-2). It uses `ErrorSummary` and `FormActions`.
5. An action that can't be undone uses `ConfirmStep`, which says what will happen (US2-4).
6. A list uses `DataList`, with `EmptyList` when it is empty and `NoResults` when a search or
   filter finds nothing (US3-1, US3-2). At 390 px nothing scrolls sideways (US4).
7. The keyboard reaches every action in reading order, and focus always shows (US5-1). Every
   status uses `StatusBadge` (US5-3).
8. Dates and numbers come from `components/ui/format.ts` (US6-1).
9. Its files are removed from `NOT_YET` in `tests/ui-consistency.test.ts`, and `npm test`,
   `npm run lint` and `npm run build` pass.
10. What it shows, and to whom, is the same as before (R-1). Change no file under `lib/` and no
    `actions.ts`.

### Setup

Shared parts. They serve Story 6: one change shows everywhere.

- [ ] T001 Create the delivery log (decisions, hourly reports, check results) and a screenshots folder beside it, both local only (Principle X). Copy the "Decisions" of this plan into the log as its first entries
- [x] T002 [P] Take "before" screenshots of every screen in the spec's list, as each role that uses it, at 1440 px and 390 px, with the `run` skill; save them locally (before) as `<screen>-<role>-<width>.png`
- [x] T003 Create `components/ui/format.ts`: move `formatDate` from `components/people/text.ts`, `formatDateWithWeekday`, `formatRequestDates`, `formatNumber` and `formatDays` from `components/leave/text.ts`, and `formatDateTime` from `components/activity/text.ts`. Move their tests into `components/ui/format.test.ts`. Change every import in `app/` and `components/` to the new file and delete the old copies and re-exports. Done when `npm test` passes and the output of each helper is unchanged
- [x] T004 [P] Create `components/ui/text.ts` (the shared words: "Loading", "Try again", "Something went wrong", "Back") and `components/ui/page.tsx` with `Page` (props: `title`, `back?: {label, href}`, `help?`, `notice?`, `action?`, `children`). It renders one `Heading level={1}`, padding of 4 on a phone and 6 from `md` up, and a top width limit for forms (`width="form"`) and for lists (`width="wide"`)
- [x] T005 [P] Create `components/ui/notice.tsx` with `Notice` (props: `text?`, `tone: "success" | "neutral"`, `undo?: {label, action, fields}`). It always renders a `role="status"` region, shows an Astryx `Banner` when there is text, and renders `undo` as a small form with hidden fields and one button
- [x] T006 [P] Create `components/ui/states.tsx` with `PageLoading` (shapes: `list`, `form`, `detail`; Astryx `Skeleton` and a hidden "Loading" status), `PageError` (Astryx `EmptyState`, "Something went wrong", a "Try again" button that calls `retry`), `EmptyList` and `NoResults` (Astryx `EmptyState` with a title, one line that says why, and an optional action)
- [x] T007 [P] Create `components/ui/data-list.tsx` with `DataList` (props: `caption`, `columns: {key, label, isMain?}[]`, `rows`, `renderCell`, `rowAction?`). From `md` up it renders an Astryx `Table` with a hidden caption. Below `md` it renders each row as a stacked block: the main column as the row's title, the others as label and value (Astryx `MetadataList`), the row action last. Only one of the two is shown at a time (Tailwind `hidden md:block` and `md:hidden`). Read `npx astryx component Table` first and use a built-in way if there is one
- [x] T008 [P] Create `components/ui/form.tsx` with `FormActions` (one primary submit button with its loading state, and a cancel link) and `ErrorSummary` (one banner that lists the problems and takes focus when it appears). Create `components/ui/confirm-step.tsx` with `ConfirmStep`, from `components/leave/confirm-form.tsx`: what will happen, one confirm button, one way back, and only the message after a refusal. Base them on `ErrorSummary` in `components/people/employee-form.tsx` and `LeaveErrorSummary` in `components/leave/apply-form.tsx`
- [x] T009 [P] Create `components/ui/status-badge.tsx` with `StatusBadge` (props: `kind: "employee" | "request" | "task"`, `status`). It maps each status to an Astryx `Badge` variant and always shows the status word from the existing labels (`STATUS_LABELS`, `REQUEST_STATUS_LABELS`, the task labels). Delete `components/people/status-badge.tsx` and change its imports
- [x] T010 [P] In `app/providers.tsx`, set the `Theme` to light mode (`mode="light"`). Done when the app looks the same with the computer set to dark
- [x] T011 Create `tests/ui-consistency.test.ts`, in the style of `tests/no-public-env.test.ts`. It fails when: (a) a file under `app/` or `components/`, other than `components/ui/format.ts`, contains `Intl.` or `toLocale`; (b) a file outside `components/ui/` imports `@astryxdesign/core/Badge` or `@astryxdesign/core/Banner`; (c) a `page.tsx` under `app/` does not import `@/components/ui/page`, a `loading.tsx` does not import `@/components/ui/states`, or an `error.tsx` does not import `@/components/ui/states`; (d) a path in `NOT_YET` no longer exists. Files listed in `NOT_YET` skip (b) and (c). Start `NOT_YET` with every file that fails today. Done when `npm test` passes

### Pilot and owner checkpoint

**Done when**: the owner has approved the look of Home (HR Admin) and Approvals at both widths,
with the Mobbin before and after images in front of them.

- [x] T012 [US1] Move Home onto the shared parts: `app/(app)/page.tsx`, `app/(app)/_home/*.tsx`, `components/home/part.tsx`, `components/home/part-boundary.tsx`. Each role's Home has one main action: Priya's is "Add employee", Arjun's is "Approve" on each waiting request, Sara's is "Apply for leave", the new hire's is their first open task. Pass the screen checklist
- [x] T013 [US1] Move Approvals onto the shared parts: `app/(app)/approvals/page.tsx`, `loading.tsx`, `error.tsx`, `components/leave/approvals-table.tsx`, `components/leave/approve-button.tsx`. "Approve" is the main action of each row; "Reject" is a plain link. Pass the screen checklist
- [x] T014 [US1] Browser check of Home (as Priya, Arjun, Sara and the new hire) and Approvals (as Priya and Arjun) at 1440 px and 390 px; save screenshots locally (pilot)
- [x] T015 [P] (owner) The owner signs in to the Mobbin MCP once, with `/mcp` in Claude Code. It can be done any time before T016. The coordinator notes it in the delivery log
- [ ] T016 [US1] Run `mobbin:redesign-screen` four times, one screen at a time: Home as Priya (HR Admin) at 1440 px and at 390 px, and Approvals as Arjun at 1440 px and at 390 px, web platform. Tell it the design system is Astryx (components and neutral theme only) and that spec R-1 holds: no new feature, rule, permission or data. Apply what its references show is wrong, in `components/ui/*` where the fix belongs to a shared part, else in the files of T012 and T013. Save each before and after image and report in the local delivery notes. Put any idea beyond the spec in the parking lot (local delivery notes). Then take the T014 screenshots again
- [ ] T017 Run a `better-interface` review of Home and Approvals. Fix what it finds in `components/ui/*` where the fix belongs to a shared part. Write the result in the delivery log
- [x] T018 [P] [Rule] [US1] Write failing tests in `app/(app)/people/actions.test.ts`, with the mocks used in `app/(app)/assistant/actions.test.ts`: `addEmployeeAction` calls `authorize("employee.create", …)` first, calls `addEmployee` once with the grant, and on success redirects to `/onboarding/<new id>?notice=added`; a refusal returns the typed values and no redirect
- [ ] T019 (owner) Owner checkpoint. The coordinator shows the owner the pilot screenshots (saved locally) and the Mobbin before and after images and reports in the local delivery notes, for Home (HR Admin) and Approvals at 1440 px and 390 px. The owner approves the look or names changes. The coordinator writes the answer, and the list of approved patterns, in the delivery log. No screen group starts before this
- [ ] T020 Make the owner's changes in `components/ui/*` or in the theme settings in `app/providers.tsx` only, never on one screen. Take the pilot screenshots again. Skip if the owner asked for no change

### Story 1: Each role finishes its main task the first time (P1)

**Done when**: US1-1 to US1-4 pass in the three timed walks.

- [x] T021 [Rule] [US1] In `app/(app)/people/actions.ts`, change the last line of `addEmployeeAction` to redirect to `/onboarding/${result.employeeId}?notice=added`, so the tests in T018 pass. Change nothing else in the file
- [ ] T022 [US1] After the screen groups merge: do the three first-use walks at 1440 px, and Arjun's and Sara's at 390 px too. Priya adds a hire and lands on the checklist; Arjun approves from Home, timed, in under 30 seconds; Sara finds her balance and sends a request. Record a short video of each and write times and results in the delivery log. On every screen passed, check that one main action stands out (US1-4)

### Story 2: I always know what happened (P1)

**Done when**: US2-1 to US2-4 pass on every screen, and a removed holiday can be put back.

- [ ] T023 [P] [Rule] [US2] Write failing tests in `app/(app)/leave-settings/actions.test.ts`, with the same mocks as T018: `removeHolidayAction` calls `authorize("leave.configure", …)` first, calls `removeHoliday` once, and on success redirects to `/leave-settings?year=<year>&notice=holiday_removed&name=<name>&date=<date>`, with the name URL-encoded; a refusal returns its `formError` and no redirect
- [ ] T024 [Rule] [US2] In `app/(app)/leave-settings/actions.ts`, add the removed holiday's name and date to the redirect of `removeHolidayAction` (in `holidaysAddress` or beside it), so the tests in T023 pass. Change nothing else in the file
- [ ] T025 [US2] In `app/(app)/leave-settings/page.tsx`, when the notice is `holiday_removed` and the address has a calendar date and a name of 1 to 80 characters, give `Notice` an `undo` that posts `holidayDate` and `name` to the existing `addHolidayAction`; label it "Undo". If the add is refused, show its message in plain words. Add the words to `SETTINGS_TEXT` in `components/leave/text.ts`. Done when Priya removes a holiday, presses "Undo" and sees it back in the list (US2-3)

### Stories 2 to 6: every screen, by group (P1 and P2)

**Done when**: every screen passes the screen checklist (R-5), its browser check (R-4) and its
group's `better-interface` review. The four groups run side by side after T019.

**Mobbin (dropped 5 Dec 2026; kept as a record), for each group task below**: the builder may run `mobbin:redesign-screen` on one screen
of its group at a time (web platform, 1440 px or 390 px) when that screen has a problem the
checklist does not settle. It stays inside Astryx, the approved patterns of T019 and R-1. It
saves the image and report in the local delivery notes, and puts any idea beyond
the spec in the parking lot (local delivery notes).

- [ ] T026 [P] [US2-6] Shell group: move onto the shared parts and pass the screen checklist: `app/sign-in/{page,loading,error}.tsx`, `components/sign-in/*`, `components/shell/*`, `components/no-access.tsx`, `app/not-found.tsx`, `app/global-error.tsx`, `app/(app)/{error,loading}.tsx`, `app/(app)/[...rest]/page.tsx`, `app/(app)/activity-log/*` with `components/activity/{log-filters,log-table}.tsx`, and `app/(app)/assistant/{page,loading,error}.tsx` with `components/assistant/ask-panel.tsx`. The menu marks the current page on child pages too; "Switch user" is in reach at 390 px. Change no answer, tool or prompt of the assistant
- [ ] T027 [P] [US2-6] Leave group: move onto the shared parts and pass the screen checklist: `app/(app)/approvals/[id]/reject/*`, `app/(app)/my-leave/{page,loading,error}.tsx`, `app/(app)/my-leave/apply/*`, `app/(app)/my-leave/requests/[id]/cancel/*`, `app/(app)/people/[id]/leave/*`, and `components/leave/{apply-form,balance-cards,reject-form,request-table,year-switch}.tsx`. Replace `components/leave/confirm-form.tsx` with `ConfirmStep` and delete it
- [ ] T028 [P] [US2-6] Settings group: move onto the shared parts and pass the screen checklist: `app/(app)/leave-settings/{page,loading,error}.tsx`, `types/new/*`, `types/[id]/edit/*`, `allocations/*`, `holidays/new/*`, `holidays/[id]/edit/*`, `holidays/[id]/remove/*`, and `components/leave/{allocation-form,holiday-form,holidays-table,leave-type-form,leave-types-table}.tsx`. T025 belongs to this builder
- [ ] T029 [P] [US2-6] People group: move onto the shared parts and pass the screen checklist: `app/(app)/people/{page,loading,error}.tsx`, `people/new/*`, `people/[id]/{page,loading,error}.tsx`, `people/[id]/edit/*`, `people/[id]/exit/*`, `people/[id]/contact/*`, `app/(app)/onboarding/{page,loading,error}.tsx`, `onboarding/[id]/*`, `components/people/*` and `components/onboarding/*`. The checklist page shows the "Employee added." notice for `?notice=added` (add the key to the notices in `components/onboarding/text.ts`)
- [ ] T030 [P] [US2-6] Browser check of the Shell group as Priya, Arjun, Sara and the new hire at 1440 px and 390 px, each screen's four states and a keyboard-only pass; screenshots saved locally (shell)
- [ ] T031 [P] [US2-6] Browser check of the Leave group as Priya, Arjun and Sara at 1440 px and 390 px, each screen's four states, a form sent with mistakes, and a keyboard-only pass; screenshots saved locally (leave)
- [ ] T032 [P] [US2-6] Browser check of the Settings group as Priya at 1440 px and 390 px (and as Arjun and Sara: "No access"), each screen's four states, a form sent with mistakes, remove a holiday then "Undo", and a keyboard-only pass; screenshots saved locally (settings)
- [ ] T033 [P] [US2-6] Browser check of the People group as Priya, Arjun, Sara and the new hire at 1440 px and 390 px, each screen's four states, a search with no match, a form sent with mistakes, and a keyboard-only pass; screenshots saved locally (people)
- [ ] T034 [P] [US2-6] Run one `better-interface` review for each of the four groups, on its screenshots and its diff (WCAG 2.2 AA, layout, type, colour, wording). Each builder fixes its group's findings; a finding about a shared part goes to the coordinator. Write the results in the delivery log

### Story 7: Sensitive screens stay calm (P3)

**Done when**: US7-1 and US7-2 pass.

- [ ] T035 [US7] After the groups merge: open Exit employee, Reject request, a person's leave, contact details, Cancel request and the Activity log at 1440 px and 390 px. Check that each has no celebration, prompt or tip, and that the notices after exit, reject, cancel and remove use the neutral tone. As Arjun and as Sara, open another person's profile and check that phone and emergency contact show exactly as in the "before" screenshots. Save screenshots locally (calm) and the result in the delivery log

### Story 8: Each control fits what it asks (P1) · added 5 Dec 2026 (owner)

- [x] T044 [P] [Rule] [US8] Write failing tests: `can()` shows the `my_team` section only to a person with at least one direct report; a `/my-team` request by anyone else is refused; the page's data holds only the asker's own direct reports with Working or On leave today
- [x] T045 [Rule] [US8] Implement T044: `my_team` section in `lib/domain/permissions.ts` and `lib/domain/sections.ts` ("My team", `/my-team`, after People), the guard check, and the data read built from the existing direct-reports and on-leave-today reads
- [x] T046 [US8] `/my-team` page on the shared parts: each report's name (links to the profile), job title and Working or On leave today; empty, loading and error states; 1440 and 390
- [x] T047 [P] [US8] `components/ui/` gets one date field (Astryx DateInput, `presentation="adaptive-bottom-sheet"`, week starts Monday, the app's date format) and one person picker (Astryx Selector with `hasSearch`). Every date field and every list of people in the app uses them; the consistency test fails on a raw `DateInput` or an unsearchable person list
- [x] T048 [US8] Leave form: start and end bound together (end can't be before start; picking a start fills an empty end); half day offered only when start and end are the same day, and cleared when they differ; the working-day count follows. Matches `leave-input.ts` (`half_day_two_dates`), which does not change
- [x] T049 [US8] Sweep every other form (employee add and edit, exit, holiday add and edit, leave type add and edit, allocations, activity log filters, checklist) for the same kind of problem: fields that only apply to one choice, ranges that can run backwards, a person who can't be chosen (yourself as your own manager), dates the server refuses. Fix each on the screen only, and list each fix in the delivery log
- [x] T050 [US8] Browser check of T046 to T049 as each role at 1440 and 390, with screenshots in `shots/controls/`

- [x] T051 [P] [Rule] [US8] Write failing tests: HR's pending list by default holds only requests whose requester has no manager; with "all" it holds every pending request HR may decide; a manager's list is unchanged; `can()` is unchanged
- [x] T052 [Rule] [US8] Implement T051 in the approvals data read, Home's approvals part and `/approvals` (a "See all waiting requests" link, and back); counts and empty states say which list it is
- [x] T053 [P] [Rule] [US8] Write failing tests: the sign-in list holds the seeded people in their order, then people added in the app (not exited); signing in as an added person gives a session for exactly that person; seeded people who were never on the list stay off it
- [x] T054 [Rule] [US8] Implement T053 and show the added people on the sign-in page under their own heading
- [x] T055 [US8] Browser check: Priya's Home and Approvals (default and "see all"), Arjun's unchanged; Priya adds a hire, signs out, signs in as the hire and sees "Open my first task"; 1440 and 390

### Story 9: Anyone can try it and it holds together (P1) · added 5 Dec 2026 (owner)

- [x] T056 [P] [Rule] [US9] Failing tests: late-joiner days = yearly days × months left counting the join month ÷ 12, rounded down to 0.5, only in the join year, only for limited types; the balance breakdown (days given, the reason, each request that used or holds days)
- [x] T057 [Rule] [US9] Implement T056 in `lib/domain/leave-balance.ts` and every place a balance is worked out (approvals, apply, Home, the assistant's balance tool); then run `npm run eval:smoke`
- [x] ~~T058~~ Dropped 5 Dec 2026 (owner): one person's days removed, its migration deleted and its column dropped. Was: [Rule] [US9] Failing tests then code: HR sets one person's days for a type and year with a required reason; one transaction with its activity_log row; guard `allocation.set_person` (HR only); form on `/people/[id]/leave`
- [x] T059 [US9] Balance cards (Home and My leave) show the breakdown from T056
- [X] T060 [P] [Rule] [US9] Failing tests then code: "What's changed" read from activity_log for the last 7 days, filtered for the asker (own leave decided, own new tasks, a report joining or leaving their team, own checklist finished; HR adds people added and exited and new no-manager requests); a Home part for every role with its empty state
- [x] T061 [Rule] [US9] Failing tests then code: Reset demo data puts back the seed generator's data in one transaction and writes one log row; refused within 60 s of the last reset; button and one confirm step on the sign-in page. Tests never touch the real database; the first real reset waits for the owner's OK
- [x] T062 [US9] Sign-in page: what each person can try, in the order of the PRD §9 demo
- [x] T063 [P] [US9] `/people` CSV download for HR through the guard: the same people (filters applied) and fields as the screen
- [x] T064 [P] [US9] Exit screen says first what happens to waiting and approved leave and open tasks, as the app does today
- [x] T065 [US9] Browser check of Story 9 as each role at 1440 and 390, with screenshots in `shots/story9/`

### Story 10: Every workflow reaches its end (P1) · added 5 Dec 2026 (owner)

People group (one builder, Opus):
- [x] T066 [Rule] [US10] Tests then code: move all of a person's direct reports to one new manager in one transaction, each with its log row, refusing loops and exited managers; exit screen lists the reports with the move-all step, then exit (ER-4)
- [x] T067 [Rule] [US10] Tests then code: Add employee with a join date over 30 days ago asks new hire or already working; "already working" is Active with no checklist; logged (OB-1). Includes T021 (new hire lands on the checklist) so the T018 test passes
- [x] T068 [Rule] [US10] Tests then code: the manager choices are all active people; picking an Employee makes them a manager in the same transaction, said on screen first (ER-1)
- [x] T069 [US10] "My profile" link for everyone; the contact task links to the contact form and the policy task to the policy (a dialog since T203); a stalled checklist says who must act (ER-3, OB-2)
- [x] T070 [US10] Activity log filter "About this person"; profiles link to their history (DA-2)

Leave group (one builder, Opus, after T056–T059):
- [x] T071 [Rule] [US10] Tests then code: undo an approval from its notice (back to waiting, balance restored, one transaction with its log row; only the approver who decided, only while the leave hasn't started) (LV-5)
- [x] T072 [Rule] [US10] Tests then code: HR records leave for someone (approved at once, reason required, same day-count and overlap rules) and cancels anyone's leave; one transaction with its log row (LV-6, §5)
- [x] T073 [US10] Notices and lists say who decides ("Sent to Arjun Mehta", "Waiting for Arjun Mehta"); approval notice names the dates; My team shows each report's next leave; approval rows say who else on the team is off then (LV-5)
- [x] T074 [US10] Leave form: balance of the dates' year, warn before Send on short days and overlaps, name skipped holidays (LV-2, LV-4); approve and reject on a person's leave page (LV-5)
- [x] T075 [US10] Assistant: links under balance and leave answers (apply, my leave), outside the answer text; run `npm run eval:smoke` (AI-3)
- [x] T077 [Rule] [US10] Tests then code: end leave early (start ≤ today ≤ end): the end becomes yesterday, or the request is cancelled when today is its first day; days from today on return; the person or HR (same guard as cancel); one transaction with its log row; fully ended leave refused (LV-6)
- [x] T078 [US10] Optional approval note (tests for the write and its log row first): "Add a note" beside Approve, kept one click without it; shown to the employee on My leave like a rejection comment (LV-5)
- [x] T079 [Rule] [US10] Tests then code: saving one's own phone and emergency contact completes one's own open contact-details task in the same transaction, with its log row; that task has no Mark as done; it is found by its template key, not its title (OB-3)
- [x] T080 [Rule] [US10] Tests then code: Undo a task marked done, from the "marked done" notice, only by the person who marked it and only while it is still the latest change to that checklist: the task reopens, a person it made Active returns to Onboarding, one transaction with its log rows (OB-3)
- [x] T082 [US10] My profile: `/my-profile` (or the signed-in person's own profile) with their details and an inline "Your contact details" form (phone, emergency contact) using the existing contact action and its guard; the menu's My profile link and the new hire's contact task open it; saving there completes the task (T079) (ER-3)
- [x] T083 [Rule] [US10] Tests then code: a request across New Year is split at save into one request per year in one transaction (each with its day count, overlap and balance check against its own year, one log row each); refused if either part fails or has no working days; the form says "This will be sent as 2 requests, one for each year" (LV-2)
- [x] T076 [US10] Browser check of Story 10 as each role at 1440 and 390, screenshots in `shots/story10/`

### QA pass (added 5 Dec 2026, owner: edge cases belong to QA)

- [x] T081 Browser QA as every role at 1440 and 390 on the production build, trying edge cases on purpose: mistakes and Undo, ticks without the work, today / past / year-end dates, half days, holidays, double submit, back button, opening each page by URL as the wrong role, exited people, two people acting on the same request. Each finding is fixed within the rules and logged (one line); findings that would change what a rule allows go to the owner as one list. Results and screenshots in the local QA notes and their screenshots

### Finish

- [ ] T036 Plain-language pass on all screen text (`plain-language` skill): `components/ui/text.ts`, `components/{people,leave,onboarding,activity,home,assistant}/text.ts`. The same thing has the same word everywhere (US6-2). Update the text tests that quote a changed line
- [ ] T037 Check that `NOT_YET` in `tests/ui-consistency.test.ts` is empty, then run `npm test`, `npm run lint` and `npm run build`. All pass
- [ ] T038 Check R-1: `git diff --stat develop -- evals` prints nothing, `supabase/` has no change (the T058 column was added and dropped on 5 Dec), `scripts/` changes only for T061 (the seed and the reset share `loadCompany`), and `git diff develop -- lib` and `git diff develop -- 'app/**/actions.ts'` show only the owner-approved rule work of Stories 8–10 (T045, T052, T054, T057, T060, T061, T066–T068, T071, T072) and the redirects of T021 and T024, each with its tests;  `tests/guard-coverage.test.ts`, `tests/write-coverage.test.ts`, `tests/target-source.test.ts` and `tests/assistant-surface.test.ts` pass unedited. This covers the template's `can()` and `activity_log` checks: there is no new read or write. Write the result in the delivery log
- [ ] T039 [P] Run `npm run measure`; every page stays under 2 seconds with 500 employees. Write the numbers in the delivery log
- [ ] T040 Run the `simplify` skill on the module's diff and apply its fixes; run `npm test` again
- [ ] T041 One review of the module: `code-review` and `security-review` together, on Opus or Fable. It also checks R-1, the two `[Rule]` changes and that "Undo" can add nothing the add form could not. Fix what it finds
- [ ] T042 (owner) The coordinator gives the owner the module's summary, with the local screenshots, before the merge into `develop`
- [ ] T043 Release when the owner asks: cut `release/1.1.0`, run its production build and checks, merge into `main`, let Render deploy. On the live URL run the three first-use walks and open every menu page as each role at 1440 px and 390 px. Then tag `v1.1.0` and merge into `develop`. Save the screenshots and a short video in the local delivery notes

### Order and parallel work

- T001 first. T002 to T010 side by side (T003 touches many imports: merge it before T012). T011
  after T003 to T010.
- Pilot: T012 and T013 side by side, then T014, T016 (needs the owner's sign-in, T015), T017,
  then the owner at T019. T018 and T023 can
  be written any time after T001; T021 follows T018 and T024 follows T023.
- After T019 (and T020): T026 to T029 side by side, one builder and one worktree each, on the
  branches in "Parallel work". T025 follows T024 and is done by the Settings builder. Each
  builder then does its own browser check (T030 to T033). T034 follows them.
- After the coordinator merges the four branches: T022, T035, then Finish in order. T039 can run
  beside T036 to T038.
- `[Rule]` tasks: T018, T021, T023, T024. Each code task has its test task before it.

### Phase: Story 11 and the full-screen critique (added 5 Dec 2026)

**Source**: spec Story 11 (checks 1 to 31; checks 17 to 31 added 5 Dec 2026, tasks T128 to T150) and the critique in
`.impeccable/critique/2026-12-05T08-58-21Z__app-app.md` (findings F1 to F47). **F48** is Story 11
check 15 (owner, 5 Dec 2026): a click never moves what is already on screen. Check 16 (owner, 5 Dec 2026) makes Home each
role's dashboard, with pictures of facts it already shows. Tasks carry `[US11]`
for a Story 11 check, else `[US2-6]`.

**Done when**: Story 11 checks 1 to 31 pass in the browser as each role at 1440 px and 390 px,
every finding F1 to F48 is fixed or listed under "Findings not done", and the critique re-run scores
32 or more out of 40.

**Target time**: 4 hours (3 hours, plus 40 min for checks 17 to 26 and 20 min for checks 27 to 31).
Setup and group E side by side: 60 min. Groups A to D and F side by side: 115 min. Finish: 65 min.
The coordinator reports every hour.

**Decisions this phase replaces** (T084 logs them): People opens on department bars (14:05); My
team hides waiting leave (T073, 12:40); the "Add a note" label (13:51). Every other logged decision
stays. Cards with nothing to show stay off Home (13:43, 14:20). HR's Approvals still opens on
"For you" (Story 8 check 6). Home keeps one read per card (14:20).

**Rules for every task here**

- The screen checklist above applies, except item 10: group E changes the `lib/` and `actions.ts`
  files its tasks name. Groups A to D change no file under `lib/`, no `actions.ts` and no file
  another group owns. A builder who needs such a change asks the coordinator. Group F (after E
  merges) changes only the files its tasks name.
- Each group's browser check also looks at 390 px and 1440 px for text that wraps badly, is cut
  off or scrolls sideways because of the larger sizes (check 31), and checks that its messages show
  as toasts (check 27) and its names carry the avatar (check 28).
- Screen text goes in the group's `text.ts` files, in the HR users' own words (`plain-language`).
- Use Astryx components and templates only. Run `npx astryx component <Name>` or
  `npx astryx template <name>` before building a part. Use Tailwind for layout only.
- A screen shows or blocks only what the server already allows or refuses (R-1).
- Each builder leaves git history alone. The coordinator commits and merges.

**Who owns which files** (no file is in two groups)

| Group | Branch | Model | Files |
|---|---|---|---|
| Setup | `feature/006-ui-polish-critique` | Sonnet | `components/ui/*`, `app/globals.css`, `app/providers.tsx`, `tests/ui-consistency.test.ts`; once only: delete `components/{leave,people}/form-buttons.tsx`, move the settings words to `components/leave/settings-text.ts`, and change the imports these two moves touch |
| E Rules | `feature/006-ui-polish-critique-rules` | Opus | `lib/**` (not `lib/seed/**`), every `actions.ts` and its test, `app/(app)/my-team/team.ts` and its test, `app/(app)/_home/reads.ts`, `app/(app)/approvals/approval-notice.tsx` and its test, `app/(app)/people/export/*`, `tests/*` except `ui-consistency.test.ts` |
| F Rules 2 and sample data | `feature/006-ui-polish-critique-seed` | Opus | `lib/seed/**`, `scripts/seed.ts` and their tests. Group E is merged, so E's files pass to F, and F changes only these: `lib/domain/off-month.ts` and its test (new), `lib/data/home.ts` and its test, `app/(app)/_home/reads.ts`, `app/(app)/{approvals,my-leave,leave-settings,people}/actions.ts` and their tests, and the files under `tests/` that list pages |
| A People | `feature/006-ui-polish-critique-people` | Sonnet | `app/(app)/people/**` (not `actions.ts`, not `[id]/leave/**`, not `export/*`), `app/(app)/my-team/page.tsx`, `app/(app)/my-profile/*`, `app/(app)/activity-log/*`, `components/people/*`, `components/activity/*` |
| B Leave | `feature/006-ui-polish-critique-leave` | Sonnet | `app/(app)/approvals/**` (not `actions.ts`, not `approval-notice.tsx`), `app/(app)/_home/approvals-part.tsx`, `app/(app)/my-leave/**` (not `actions.ts`), `app/(app)/people/[id]/leave/**` (not `actions.ts`), `components/leave/{apply-form,approvals-switch,approvals-table,approve-button,available-by-year,balance-cards,confirm-form,reject-form,request-dates,request-table,year-switch}.*`, `components/leave/text.ts` and its test |
| C Home | `feature/006-ui-polish-critique-home` | Sonnet | `app/(app)/page.tsx`, `app/(app)/_home/*` (not `approvals-part.tsx`, not `reads.ts`), `components/home/*`, `app/(app)/onboarding/**` (not `actions.ts`), `components/onboarding/*`, `app/(app)/leave-settings/**` (not `actions.ts`), `components/leave/{allocation-form,holiday-form,holidays-table,leave-type-form,leave-types-table}.tsx`, `components/leave/settings-text.ts`, `components/home/leave-month.tsx` (new) |
| D Shell | `feature/006-ui-polish-critique-shell` | Sonnet | `app/sign-in/**` (not `actions.ts`), `components/sign-in/*`, `app/(app)/assistant/**` (not `actions.ts`), `components/assistant/*`, `components/shell/*`, `components/no-access.tsx`, `components/reload-on-restore.tsx`, `app/not-found.tsx`, `app/global-error.tsx`, `app/layout.tsx`, `app/(app)/{layout,error,loading}.tsx`, `app/(app)/[...rest]/page.tsx` |

After Setup merges, `components/ui/*` belongs to the coordinator, as in "Parallel work".

**Before the groups**

- [x] T084 [US11] Coordinator: write in the delivery log that Story 11 replaces the three decisions named above, and that the others stay. Create a local screenshots folder for the critique. Cut the five builder branches from `feature/006-ui-polish-critique`, each in its own worktree, made by hand (not `isolation: "worktree"`, which cuts from `main`). Cut the Rules worktree now and the A to D worktrees after Setup merges

**Setup: shared parts** (one builder, Sonnet, on the module's branch; side by side with group E)

- [x] T085 [US2-6] One set of form buttons (F11, F24, F48). In `components/ui/form.tsx`, `FormActions` is the only one: the primary submit button first, then Cancel as a secondary button, in the same order and the same phone stacking on every form. The submit button keeps its width while it is sending, so Cancel never jumps. Add a small helper there that checks required fields in the browser on Send and shows the same messages next to each field as the server does (no browser bubble; the server check stays). Change every import of `components/leave/form-buttons.tsx` and `components/people/form-buttons.tsx` to `FormActions`, then delete both files. Done when `npm test` and `npm run build` pass and no form looks different apart from Cancel
- [x] T086 [P] [US2-6] Error summary and field errors (F46, F47, F37 spacing). In `components/ui/form.tsx`, `ErrorSummary` lists each problem as a link that moves focus to its field ("Manager: choose a manager"), and keeps a fixed gap above the first label. In `components/ui/person-picker.tsx` and `components/ui/date-field.tsx`, the error box has side padding of 8 px or more
- [x] T087 [P] [US11] One switch, and space kept on the page (F48, F20, F13, F3; checks 12, 13 and 15). Create `components/ui/switch.tsx` on the Astryx segmented control (`npx astryx component` first): each choice is a link that writes its value to the page address, so Back and links return to it; an optional count sits in the label ("For you · 0") in tabular figures; each item is 32 px tall or more. In `components/ui/page.tsx`, the help line under the title always renders and keeps its height when it has no words. In `components/ui/notice.tsx`, a message that appears without a page load keeps its place free beforehand. Add to `tests/ui-consistency.test.ts`: a file outside `components/ui/` that imports the Astryx segmented control fails; put today's users (`components/leave/{approvals-switch,year-switch}.tsx`, `components/home/tasks-switch.tsx`, `app/(app)/leave-settings/settings-tabs.tsx`) in `NOT_YET`
- [x] T088 [P] [US11] One link rule and tap targets (F13, F3; check 13). In `components/ui/` (`list-row.tsx`, `data-list.tsx`, `section-card.tsx` and one new `link.tsx` if Astryx `Link` needs a wrapper): a link inside a sentence is underlined; a link that stands alone ("See all", "Open", a name in a row) shows its underline on hover and focus; every link and button has a target of 24 px or more each way at 390 px. Add a `decision` size for Approve and Reject: 44 px tall at 390 px. Write the rule in `components/ui/README.md`
- [x] T089 [US2-6] Text sizes (F32). Help, error and count text is 13 px or more everywhere: set it in the shared parts and the theme settings (`app/providers.tsx`, `app/globals.css`). Add to `tests/ui-consistency.test.ts`: a file under `app/` or `components/` that sets 12 px text (`text-xs`, or the Astryx size that gives 12 px) fails; files that do so today go in `NOT_YET`, and each group clears its own
- [x] T090 [P] [US2-6] Leave meter (F16, F17), with the `dataviz` skill. In `components/ui/leave-meter.tsx`: the "used" step has 3:1 contrast or more against the track and the page (run the skill's colour check); the key is 13 px or more and is exported so My leave can show it; the number beside the meter reads "16 left of 18"
- [x] T125 [US11] Leave strips (check 16), with the `dataviz` skill. Create `components/ui/leave-strip.tsx`: one strip part with three uses: a Mon–Fri week (who is off each day, as `app/(app)/_home/off-week-part.tsx` draws it today; T127 switches that file over), the coming weeks, and a whole year by month. Approved days are filled and waiting days are outlined, with a key in words; today is marked. Each strip has a text alternative that says the same facts ("Off 22–24 Dec, approved; 5 Jan, waiting"), never colour alone, and fits 390 px with no sideways scroll. It takes rows as props and reads nothing itself. In `components/ui/leave-meter.tsx` add a `small` size for one row (T090 owns the colours; do this after it)
- [x] T091 [US2-6] One vocabulary, the calendar marks, and the settings words (F9, F12, F26). (a) In `components/ui/text.ts` and `components/ui/README.md`, fix the words every group uses: "days left" (never "available"); "Choose …" for every empty picker (never "Select …"); "Joined" for a past date and "Joins" for a coming one; "Working" and "On leave" only for today on My team, and Onboarding, Active, Exited only as a person's status. (b) `components/ui/date-field.tsx` takes `marks`: weekends dimmed, holidays and booked days marked with a dot and a spoken label, never colour alone; test first in `components/ui/date-field.test.ts`. (c) Move `SETTINGS_*`, `TYPE_FORM_TEXT`, `HOLIDAY_*`, `REMOVE_HOLIDAY_TEXT` and `ALLOCATION_*` from `components/leave/text.ts` into the new `components/leave/settings-text.ts`, with their tests and imports; no word changes. Runs last in Setup (it touches files T085 touched)

- [x] T128 [US11] One dialog for small actions (check 18). Create `components/ui/action-dialog.tsx`, a client dialog on the Astryx dialog (`npx astryx component` first): a button on the page opens the action's form over that page; Close, Esc and Cancel shut it and the page under it is as the person left it; focus moves into the dialog and returns to the button that opened it; an error from the action shows inside the dialog. It has no page address of its own. Write in `components/ui/README.md` how a group uses it. It adds no read and no check: each form posts to the guarded action it posts to today
- [x] T129 [US11] Roomier and a little bigger, set once (checks 23 and 31). In `components/ui/{section-card,list-row,data-list,page}.tsx` and the theme settings (`app/globals.css`, `app/providers.tsx`): more padding inside cards and rows, and more space between items and between cards. Body text 16 px, help text 14 px, headings one step up, buttons and fields one size taller. Nothing scrolls sideways at 390 px. No group sets its own padding or text size to get this; each group checks its own screens in its sweep task
- [x] T130 [US11] `SeeAllLink` (check 21). In `components/ui/` (`link.tsx` or a new `see-all-link.tsx`): an arrow icon (↗) link with a spoken label that names where it goes ("See all approvals"), a target of 24 px or more each way, and the focus ring of the other links. `components/ui/section-card.tsx` uses it for its own "See all"
- [x] T132 [US11] A message is a toast (check 27). `components/ui/notice.tsx` (and `banner.tsx` if it shares the part): a message after an action shows as a toast that moves nothing on the page. One with Undo stays until it is closed or the page changes; the others close after a few seconds and pause while pointed at or focused. Screen readers hear each one. Pages keep passing the same notice they pass today
- [x] T133 [US11] Avatars (check 28). `components/ui/person.tsx`: a small initials avatar beside the name in every list, card and row; the name stays as text, and the avatar is hidden from screen readers

**Group E: rule work** (one builder, Opus; side by side with Setup; merged before groups A to D start)

Each task writes its failing tests first, in the file it names, watches them fail, then writes the code.

- [x] T092 [Rule] [US11] Approve selected (check 3; F45; PRD LV-5 line of 5 Dec 2026). Failing tests first in `app/(app)/approvals/actions.test.ts`: `approveSelectedAction` takes the ticked request ids from the form, drops repeats, refuses more than 50; for each id it calls `authorize("leave.approve", …)` for that request and then the existing `approveLeave` once, so each has its own `can()` check, balance check, transaction and `activity_log` row; a refusal of one (not yours, own request, days short, already decided) leaves it waiting and never undoes another; the action returns nothing a single approval would not; it redirects to `/approvals` with the ids approved and the ids refused. Then the code in `app/(app)/approvals/actions.ts`. Add a case to `lib/data/approval-race.db.test.ts` or `lib/data/leave-changes.test.ts`: two ticked requests of one person that together pass the balance, where the second is refused. `tests/guard-coverage.test.ts` and `tests/write-coverage.test.ts` pass
- [x] T093 [Rule] [US11] The notice after Approve selected (check 3). Failing tests first in `app/(app)/approvals/approval-notice.test.ts`: the notice reads each id through the guard, names how many were approved, and names each one still waiting with its reason in plain words; an id the asker may not see adds nothing; no Undo for a batch. Then the code in `app/(app)/approvals/approval-notice.tsx`. The words go to group B as a list for `components/leave/text.ts` (the builder uses a typed `text` prop, so it changes no file of B's)
- [x] T094 [Rule] [US11] Days left after, on approval rows (check 2; F4). Failing tests first in `lib/domain/leave-balance.test.ts` (a pure `daysLeftAfter`: the balance the person has once this request is approved; `null` when the type has no limit; never a number the approval's own balance check would refuse) and in `lib/data/leave.test.ts` (`listPendingForApprover` rows carry `leftAfter` and the year's days for that type, for the row's meter; same rows, same people as before). Then the code in `lib/domain/leave-balance.ts` and `lib/data/leave.ts`
- [x] T095 [Rule] [US11] How many wait with managers (check 6; F19, F48). Failing tests first in `lib/domain/approval-list.test.ts`: a pure `pendingCounts(rows, user)` gives `{ mine, all }` from the rows the person may decide; for a manager both are the same. In `app/(app)/_home/reads.ts`, HR's Home reads the "all" list once and narrows it with `narrowApprovalList`, so Home still makes one read per card. No new query, no change to `can()`
- [x] T096 [Rule] [US11] My team shows waiting leave (check 4; F10; replaces the T073 choice). Failing tests first in `lib/data/leave.test.ts` and `app/(app)/my-team/team.test.ts`: `listTeamNextLeave` gives each direct report's earliest approved or waiting leave not yet ended, with `waiting: true | false`; same grant (`employee.view_team_today`), only the asker's own reports, exited people left out. Then the code in `lib/data/leave.ts` and `app/(app)/my-team/team.ts`
- [x] T097 [Rule] [US11] People lists everyone by default (check 1; F1). Failing tests first in `lib/domain/directory-query.test.ts` and `lib/data/people.test.ts`: with no search and no filter, `listDirectory` gives current people (Onboarding and Active) A to Z by name, each with their manager, a page at a time, under the same grant and with the same fields as a search today; Exited shows only when that status is chosen; the CSV route's tests pass unedited. Then the code in `lib/domain/directory-query.ts` and `lib/data/people.ts`. `npm run measure` keeps `/people` under 2 seconds with 500 people
- [x] T098 [Rule] [US11] Two small reads for screens (checks 5 and 10; F39, F35). (a) Failing test first in `app/sign-in/actions.test.ts`: `switchUser` reads who was signed in, clears the session, and redirects to `/sign-in?notice=signed_out&who=<employee id>`; with no session it redirects to `/sign-in`. The sign-in page shows a name only when that id is on its own list. (b) Failing test first in `lib/data/onboarding.test.ts` (new): `getMyChecklistProgress` gives only the asker's own checklist: tasks done, tasks in all, and the title of their next open task; no one else's. Then the code in `app/sign-in/actions.ts` and `lib/data/onboarding.ts`, and one loader in `app/(app)/_home/reads.ts`

**Group F: month read, dialog actions and sample data** (one builder, Opus; group E is merged; side by side with groups A to D)

Each task writes its failing tests first, in the file it names, watches them fail, then writes the code. The coordinator merges T131 and T134 as soon as each is done, so groups A, B and C can build on them.

- [x] T131 [Rule] [US11] Who is off each day of a month (check 22). Failing tests first in `lib/domain/off-month.test.ts` (a pure `offByDay(rows, month, holidays)`: for each day of the month, the people off that day, A to Z; weekends and holidays marked; half days kept as half days; a request that crosses the month's edge counts only on its days inside the month) and in `lib/data/home.test.ts` (`listOffThisMonth(grant, month)` reads as `listOffThisWeek` does, for a month: the same grant from `can(leave.view)`, approved and waiting leave only, the same fields and no more; a manager's grant gives only their own reports, HR's gives the company, an employee's gives nothing; a month outside this year and next is refused). Then the code in `lib/domain/off-month.ts` and `lib/data/home.ts`, and one cached `loadOffMonth` in `app/(app)/_home/reads.ts`. `listOffThisWeek` stays as it is. `tests/guard-coverage.test.ts` and `tests/target-source.test.ts` pass unedited
- [x] T134 [Rule] [US11] Actions that answer a dialog (check 18). Failing tests first in `app/(app)/{approvals,my-leave,leave-settings,people}/actions.test.ts`, for these actions only: reject, approve with note, cancel a request, end leave early, add, edit and remove a holiday, save contact details. (a) A refusal or a field error comes back as form state for the dialog to show, never as a redirect to a page that T136, T140 and T144 delete. (b) After a save, the person returns to the page the dialog opened on: `from` is read from the form and checked against a fixed list of the app's own pages (as `undoBase` does today), and anything else falls back to today's page; the notice and Undo address stay the same. (c) No redirect, notice or `revalidatePath` names a deleted address (`/approvals/[id]/approve`, `/approvals/[id]/reject`, `/my-leave/requests/[id]/cancel`, `/my-leave/requests/[id]/end`, `/leave-settings/holidays/new`, `/leave-settings/holidays/[id]/edit`, `/leave-settings/holidays/[id]/remove`, `/people/[id]/contact`); the contact save returns to My profile. (d) Each action keeps its `can()` check, its balance check and its log row in one transaction, unchanged: the existing tests for these pass unedited. Then the code in the four `actions.ts` files. If a file under `tests/` lists pages by address, take the deleted pages off its list and change nothing else in it
- [x] T135 [US11] Sample data that fills every screen (check 20). Failing tests first in `lib/seed/generate.test.ts`: for `today` set to a Monday, a Friday, a weekend day and a day in the last week of the year, the generated company has (a) two or more people whose leave overlaps in the current week; (b) one day this week and one day this month with more people off than a month cell shows, so "+N more" appears; (c) one or more requests waiting for every approver on the sign-in list, HR's own team among them, and some waiting with managers for HR to count; (d) new hires at three stages: none done, part done with one task late, and all done; (e) Activity log rows over the past weeks, of several kinds; (f) for each sample person on the sign-in list, their own leave coming, waiting and past, so no Home card, list or strip is empty for them. Then the code in `lib/seed/generate.ts` (and `lib/seed/validate.ts` with its test, if a new case needs a check). Every seeded request still passes the domain rules (working days, overlaps, balances). `scripts/seed.ts` changes only if the new set needs it. Reset demo data builds from the same generator, so it restores this set with no change to the reset code. Do not run `npm run db:seed` or Reset demo data: both rewrite the shared demo database (T149)

**Group A: People, profile, Add employee, Exit, My team, Activity log** (Sonnet; after Setup and T096, T097)

- [x] T099 [P] [US11] People (check 1; F1, F27, F28, F33, F45, F9, F13). `app/(app)/people/page.tsx`, `components/people/{directory-filters,directory-table,directory-pager,department-list,empty}.tsx`, `components/people/text.ts`. The page opens on the list from T097, with the pager. Search narrows the list as you type (a short pause, then the address changes with `replace`; the field keeps focus and nothing above the list moves); `/` moves focus to search. Department counts stay as filter chips above the list, not as the default view. The status filter's first choice reads "Current"; "Exited" is its own choice. No results: the message repeats what was searched, gives one "Clear search" and the CSV button is off. At 390 px a person's card is compact and leaves out a department that the filter already names; filters are full width. "Joined" or "Joins" by the date
- [x] T100 [P] [US11] Profile, My profile and My team (check 4 and 14; F10, F21, F31, F13, F9, F29). `app/(app)/people/[id]/{page,not-found}.tsx`, `app/(app)/my-profile/page.tsx`, `app/(app)/my-team/page.tsx`, `components/people/{profile,team-list}.tsx`. The exit button reads "Record exit…", is a plain button, and sits apart from Edit. Say each fact once ("No direct reports", without "Direct reports · 0" above it). Links follow the T088 rule. My team's Next leave shows waiting leave marked "(waiting)" from T096, and a report's Onboarding status as a badge beside Working or On leave. A person who doesn't exist: "We can't find that person." with a link back to People; a person the asker may not see gets the same answer as today
- [x] T101 [P] [US2-6] Add employee, Edit and Exit (F11, F12, F24, F42, F46). `app/(app)/people/{new,[id]/edit,[id]/exit,[id]/contact}/*`, `components/people/{employee-form,contact-form,exit-confirm,move-reports-form}.tsx`. Every form uses `FormActions`, the T085 required check and the T086 summary, and each error says what is missing, not the placeholder again. Empty pickers read "Choose …". The exit screen says "can no longer sign in" once and "This can't be undone" once, in words that agree with "nothing is deleted". `components/people/exit-confirm.test.ts` is updated for the changed lines
- [x] T102 [P] [US11] Activity log (check 11; F8, F12, F33). Tests first in `components/activity/describe.test.ts`, then `components/activity/{describe.ts,text.ts,log-table.tsx,log-filters.tsx}` and `app/(app)/activity-log/page.tsx`. Each change reads as one sentence ("Priya Nair approved Manish Sharma's half day on Mon 7 Dec"); fields the system fills in (decided at, decided by, an empty value becoming a first value) are not listed; the detail stays one click away. It shows the same rows to the same people. Filters read "Choose …", are full width at 390 px and fold into one "Filters" control there, kept in the address; each row is a card at 390 px
- [x] T136 [US11] Remove the old contact page (check 18); after T101 and after T134 is merged. Delete `app/(app)/people/[id]/contact/` (page and error). Every link to it, in `app/(app)/people/**`, `components/people/*` and `components/people/text.ts`, now opens My profile, which already holds the form; the new hire's contact task opens My profile too. Take the contact page out of T101's list. Exit and Add employee stay full pages
- [x] T137 [US11] One Filters button on a phone (check 29); after T099 and T102 (same files). `components/people/directory-filters.tsx`, `components/activity/log-filters.tsx` and their `text.ts`. At 390 px the filters of People and of the Activity log sit behind one **Filters** button that says how many are on ("Filters · 2"), in tabular figures and with space kept for the count (check 15). It opens the same fields, which keep writing to the page address; People's search field stays outside it. At 1440 px the filters show as they do today. Use the Astryx part for this (`npx astryx component` first)
- [x] T138 [US11] Group A's sweep (checks 21, 23, 25, 27, 28, 31). Every "See all" link on group A's screens is `SeeAllLink` (T130), with a label that names where it goes. Every name in a list, card or row uses the shared person part, so it carries the avatar (T133). Each message shows as a toast (T132). Check each screen against the T129 spacing and sizes at both widths; remove any local padding or text size that fights them, and fix text that wraps badly or scrolls sideways. Run the `better-writing` skill on `components/people/text.ts`, `components/activity/text.ts` and the screen text of T099 to T102; apply what it finds and keep the `plain-language` rules and the T091 vocabulary
- [x] T103 [US11] Group A's click check and browser check (F48; check 15). On every screen of T099 to T102 and T136 to T138, click the Filters button at 390 px and each switch, filter, pager, show/hide control and sending button, and the search field while typing: nothing already on screen moves. Fix by keeping space for counts and messages, never by hiding them. Clear group A's lines from `NOT_YET`. Then check as Priya, Arjun, Sara and the new hire at 1440 px and 390 px; screenshots saved locally (critique, people)

**Group B: Leave** (Sonnet; after Setup and T092 to T095)

- [x] T104 [P] [US11] Approvals and Home's approvals card (checks 2, 3, 6, 8, 13, 15; F3, F4, F5, F19, F22, F45, F48). `app/(app)/approvals/page.tsx`, `app/(app)/_home/approvals-part.tsx`, `components/leave/{approvals-table,approve-button,approvals-switch}.tsx`, `components/leave/text.ts`. Every row, on both screens: "16 days left after" (T094), the reason, and "Also off: …"; Approve is the primary button and Reject the secondary, both 44 px tall at 390 px (T088); "Add a note" reads "Approve with note". On Approvals: the switch is the T087 part with the counts in it ("For you · 0", "All waiting · 4", from T095); the help line always renders; HR still opens on "For you". Each row has a tick box, and "Approve selected" (a secondary button, always in place, off until a box is ticked) posts to T092; the T093 notice shows the result. Approve on a row stays one click
- [x] T105 [P] [US2-6] Reject and Approve with note (F37, F11, F24, F46). `app/(app)/approvals/[id]/{reject,approve}/page.tsx`, `components/leave/{reject-form,confirm-form}.tsx`. The person's full name; the gap from T086; one line that says what happens next ("The days go back to Isha. She sees your comment."), in the neutral tone (Story 7); `FormActions` and the required check
- [x] T106 [P] [US11] Apply and Record leave (check 9; F23, F25, F26, F24, F9). `app/(app)/my-leave/apply/*`, `app/(app)/people/[id]/leave/record/*`, `components/leave/{apply-form,available-by-year}.*`. When the dates overlap one of the person's own requests: the overlap message shows at the dates, "days left after" is hidden and Send is off (the server already refuses it). The end date starts as the start date. The calendar gets `marks` (T091) from the holidays and taken dates the form already has. "days left" everywhere. The preview and message lines keep their space, so picking dates moves nothing (F48)
- [x] T107 [P] [US11] My leave and a person's leave (check 12; F13, F16, F31, F44). `app/(app)/my-leave/{page.tsx,requests/**}`, `app/(app)/people/[id]/leave/page.tsx`, `components/leave/{balance-cards,request-table,request-dates,year-switch}.tsx`. The year switch is the T087 part and keeps the year in the address. The meter key from T090 shows on My leave. "How this is worked out" opens an Astryx popover with the days given, why, and each request that used or holds days (the breakdown the card already has). Say each fact once
- [x] T126 [US11] Pictures on Leave screens (check 16), with the `dataviz` skill. `components/leave/approvals-table.tsx` (after T104, same file): each approval row has the small meter from T125 beside "16 days left after", with the words kept; no meter when the type has no limit. `app/(app)/my-leave/page.tsx` (after T107, same file): the year as one strip (T125) of the person's own requests, from the rows the page already reads, above the list; it follows the year switch and keeps its height. No new read
- [x] T139 [US11] Send is off when the days asked for are more than the days left (check 17); after T106 (same files). `components/leave/{apply-form,available-by-year}.*`, `components/leave/text.ts`, on Apply and on Record leave. The message sits in the space T106 keeps at the dates and says how many days are left ("You have 3 days left of Annual leave. This asks for 5."). A type with no limit never blocks. It uses the balance numbers the form already has and adds no read; the server's refusal stays the rule (R-1). Apply stays a full page
- [x] T140 [US11] Reject, Approve with note, Cancel request and End early are dialogs, and their pages go (check 18); after T105 and T107 (same forms) and after T134 is merged. In `components/leave/{approve-button,approvals-table,request-table,reject-form,confirm-form}.tsx` and the pages that show them: each action's button opens its form in the T128 dialog, over Home, Approvals, My leave or a person's leave, filled from the row the page already has (no new read). Closing it leaves the page, its switch and its scroll place as they were. The form sends `from` and shows the errors T134 returns. Delete `app/(app)/approvals/[id]/{approve,reject}/` and `app/(app)/my-leave/requests/[id]/{cancel,end}/`, with their error files, and change every link to them in group B's files into the dialog's button
- [x] T141 [US11] My leave in a new order (check 24); after T107 and T126 (same file). `app/(app)/my-leave/page.tsx`, `components/leave/{balance-cards,request-table}.tsx`, `components/leave/text.ts`. First the year strip (T126), then the balances as meters with the T090 key, then the requests in three groups with a heading each: Coming (approved, not yet ended), Waiting, Past. A group with nothing in it shows one plain line, not an empty table. The year switch stays above the strip and keeps its place (check 15). The groups come from the rows the page already reads; no new read
- [x] T142 [US11] Group B's sweep (checks 21, 23, 25, 27, 28, 31), as T138, on group B's screens and `components/leave/text.ts`, with Home's approvals card
- [x] T108 [US11] Group B's click check and browser check (F48; check 15), as T103, on the screens of T104 to T107, T126 and T139 to T142, with each dialog opened, closed and sent with an error, and with Approve, Undo, Approve selected and the Approvals switch clicked. As Priya, Arjun and Sara at 1440 px and 390 px; screenshots saved locally (critique, leave). Requests are approved only on local data, then put back with Undo

**Group C: Home, Onboarding, Leave settings** (Sonnet; after Setup and T095, T098)

- [x] T109 [P] [US11] Home for HR, manager and employee (checks 6, 12, 13; F6, F19, F30, F36, F3, F17). `app/(app)/page.tsx`, `app/(app)/_home/{figures,my-tasks,balances,requests,changes,off-week,onboarding,headcount}-part.tsx`, `components/home/*`. A figure tile links only when its card is on the page: "Off this week 0" is plain text, and the empty card stays hidden. HR's "Waiting for you" tile adds "4 with managers", a link to `/approvals?show=all` (T095). Overdue is said once per place: the tile gives the number, a row gives its badge; drop the banner and the repeated row text. The count in "My tasks" equals the sum of its switch's counts (add a "Later" choice if tasks fall outside the four). The tasks switch is the T087 part, keeps its choice in the address and has targets of 32 px; "See all" and "Open" have 24 px. The My leave card reads "16 left of 18"
- [x] T110 [US11] New hire's Home (check 10; F35). `app/(app)/page.tsx` (after T109, same file), `app/(app)/_home/my-tasks-part.tsx`, `components/home/text.ts`. A welcome line with their first name and "Your first weeks: 5 of 8 done" with the progress line (T098 b). The main button names the task it opens ("Open: Read the leave policy"), never "first" for the last one. Drop "For: You" on their own tasks
- [x] T127 [US11] Home as each role's dashboard (check 16), with the `dataviz` skill; after T109 and T110 (same files). `app/(app)/_home/{off-week,onboarding,requests,balances,figures}-part.tsx`, `components/home/*`. Everyone: "My next leave" is the coming-weeks strip (T125) of their own approved and waiting leave, from the leave overview Home already reads. Manager and HR: "Off this week" uses the week strip (T125) with the rows `loadOffWeek` already gives, which hold only people the viewer may see; a day with many people shows the first few and "+N more". HR: each new hire's checklist is a progress bar with its count in words; the waiting-with-managers count is T109's. New hire: the T110 bar. Balances stay meters. Every picture has its words; a card with nothing to show stays hidden (owner, 14:20). No new read: if one seems needed, stop and hand it to group E as a `[Rule]` task with its test first
- [x] T111 [P] [US2-6] Onboarding list and checklist (F7, F30, F34, F9). `app/(app)/onboarding/**`, `components/onboarding/*`. In To do the column reads "Status" and in Done it reads "Done by", so a phone card never says "Done: Overdue". The list names the late task and who must act ("Waiting for Kabir Das: Add contact details"), and says "On track" when nothing is late. One overdue signal per row. "Joined" or "Joins" by the date. Update `components/onboarding/text.test.ts` for the changed lines
- [x] T112 [P] [US11] Leave settings (check 12; F20, F40, F31, F13, F11, F24, F46). `app/(app)/leave-settings/**`, `components/leave/{allocation-form,holiday-form,holidays-table,leave-type-form,leave-types-table}.tsx`, `components/leave/settings-text.ts`. The tabs are the T087 part and write `?tab=holidays`; every save, Undo and Back returns to the tab it left. Drop the heading that repeats the tab. Holidays: a past holiday and one on a weekend carry a word ("Past", "Weekend"); row actions sit at the right. Links follow T088. Its forms use `FormActions`, the required check and the T086 summary. The Undo of a removed holiday keeps working as R-2 says
- [x] T143 [US11] HR's Home without headcount (check 19); after T127 (same files). `app/(app)/page.tsx`, `app/(app)/_home/figures-part.tsx`, `components/home/text.ts` and its test; delete `app/(app)/_home/headcount-part.tsx`. Remove the "Headcount" card and the "Headcount" figure tile. People keeps its department counts as a filter (group A, no change). Leave `loadHeadcount` in `reads.ts` alone (T150 removes it if nothing uses it)
- [x] T144 [US11] Add, Edit and Remove holiday are dialogs, and their pages go (check 18); after T112 (same forms) and after T134 is merged. In `components/leave/{holiday-form,holidays-table}.tsx`, `components/leave/settings-text.ts` and `app/(app)/leave-settings/page.tsx`: each button opens its form in the T128 dialog over the Holidays tab, filled from the row the tab already has; closing it leaves the tab as it was; the form shows the errors T134 returns. Delete `app/(app)/leave-settings/holidays/{new,[id]/edit,[id]/remove}/`, with their error files, and change every link to them into the dialog's button. The leave type pages stay as they are
- [x] T145 [US11] The month on Home for managers and HR (check 22), with the `dataviz` skill; after T131 is merged, T127 and T143 (same files). Create `components/home/leave-month.tsx` and `app/(app)/_home/off-month-part.tsx`; add the part to `app/(app)/page.tsx` and its words to `components/home/text.ts`. It draws the rows of `loadOffMonth` (T131) and nothing else: a manager sees their own reports, HR sees the company, an employee and a new hire see no month. A Mon–Fri grid of the month with today marked and holidays named; each day names who is off, approved filled and waiting outlined as on the T125 strips, with the same key in words; a day with more people than fit shows "+N more", which opens the full list for that day. The month is kept in the page address (`?month=2026-12`) with Previous and Next, and changing it moves nothing else on Home (check 15). At 390 px it is a list of the days that have someone off. A text alternative says the same facts day by day. It is a view on Home, with no page or menu entry of its own. If `LeaveStrip` needs a month mode, ask the coordinator: `components/ui/*` is not group C's
- [x] T146 [US11] Group C's sweep (checks 21, 23, 25, 27, 28, 31), as T138, on group C's screens and `components/home/text.ts`, `components/onboarding/text.ts` and `components/leave/settings-text.ts`
- [x] T113 [US11] Group C's click check and browser check (F48; check 15), as T103, on the screens of T109 to T112, T127 and T143 to T146, with each holiday dialog opened, closed and sent with an error, the month's Previous, Next and "+N more", the tasks switch, the settings tabs, Mark as done and Undo clicked. As Priya, Arjun, Sara and the new hire at 1440 px and 390 px; screenshots saved locally (critique, home)

**Group D: Sign-in, assistant, menu, refusal pages** (Sonnet; after Setup and T098)

- [x] T114 [P] [US11] Sign-in (check 5; F14, F15, F39). `app/sign-in/{page,loading}.tsx`, `components/sign-in/*`. Each sample person is a card with their name, role and what to try; the card is one button that posts their id to the existing `signIn` action. People added in the app keep their own heading. The demo steps show open. Reset demo data and its confirm step stay. Text on the picture band has 4.5:1 contrast or more (darken the band, or move the words off it); "PeopleHub" shows once at 390 px. After Switch user: "Signed out of Priya Nair." in the space kept for notices (T098 a). Cards are 44 px tall or more
- [x] T115 [P] [US11] Assistant (check 7; F2, F18, F43). `app/(app)/assistant/page.tsx`, `components/assistant/{ask-panel.tsx,text.ts}`, on the Astryx Chat template (`npx astryx template` first). A suggested question is sent at once. Send is on whenever the box has words. The person's question shows as their bubble straight away, with a typing mark until the answer comes. The chat column is centred at 1440 px and the box sits at the foot of the page. Change no answer, tool, prompt or action; `tests/assistant-surface.test.ts` passes unedited, so no eval is due
- [x] T116 [P] [US11] Menu and refusal pages (checks 13, 14; F38, F3, F41, F29). `components/shell/*`, `components/no-access.tsx`, `app/not-found.tsx`, `app/(app)/[...rest]/page.tsx`. "My profile" is a plain link under "You" in the menu, marked when open; it adds no menu section and no `can()` change, since `/my-profile` already checks for itself. The phone menu button is 44 px; if a first tap during load can be shown to do nothing on the production build, it looks off until it works, else log "not reproduced". No access says who the page is for ("Leave settings is for HR admins."), worked out inside `components/no-access.tsx` from the page address and the menu's own names, so no page changes; an address it doesn't know keeps today's words. Not found links to Home
- [x] T147 [US11] A shorter sign-in band and one-click cards (check 26); after T114 (same files). `app/sign-in/page.tsx`, `components/sign-in/*`. The picture band is short enough that the first row of cards shows without scrolling at 1440 px and 390 px; its grain is soft, and text on it keeps 4.5:1 contrast. One click or tap anywhere on a person's card signs in as them, with no second step; the card is one button with one focus stop
- [x] T148 [US11] Group D's sweep (checks 21, 23, 25, 27, 28, 31), as T138, on group D's screens and `components/sign-in/*`, `components/assistant/text.ts` and `components/shell/*` text
- [x] T117 [US11] Group D's click check and browser check (F48; check 15), as T103, on the screens of T114 to T116, T147 and T148, with a sign-in card, a suggested question, Send, the menu and Reset demo data's confirm step opened (not confirmed). As each role at 1440 px and 390 px; screenshots saved locally (critique, shell)

**Findings not done**

- None is dropped. Four are done in part, on purpose:
  - F6: the tile stops linking; the empty "Off this week" card stays hidden (owner, 14:20).
  - F19: the counts show and one click opens them; HR's Approvals does not open on "All waiting" (Story 8 check 6, PRD LV-5).
  - F29: a person the asker may not see keeps today's answer, so the page never tells them the person exists (R-1).
  - F41: low confidence; fixed only if it can be reproduced (T116).
- The detector's 28 false positives (badge padding, repeated text on the checklist at 390 px) have no finding ID and need no change.

**Finish** (after the coordinator merges E, then A to D)

- [x] T150 [US11] Coordinator: dead-code sweep (check 30), first in Finish. Delete every component, page, part, `text.ts` key, read and test that nothing uses after this phase: what is left of the deleted action pages, `headcount-part` and `loadHeadcount`, the old notice and "See all" parts, and text keys with no caller. Prove each one with a grep of imports and of the key's name across `app/`, `components/`, `lib/` and `tests/` before deleting, and log the list. Delete no rule code and no test of a rule that is still in use. T118 then proves the rest
- [ ] T118 [US11] Run `npm test`, `npm run lint` and `npm run build`; all pass. `NOT_YET` in `tests/ui-consistency.test.ts` is empty. Run `npm run measure`: every page under 2 seconds
- [ ] T119 [US11] Check R-1 as T038 does, with this phase's rule and seed work added to its list (T092 to T098, T131, T134, T135): `git diff develop -- lib 'app/**/actions.ts'` shows nothing else from this phase; `supabase/` and `evals/` have no change from it, and `scripts/` changes only in `seed.ts` (T135); `tests/guard-coverage.test.ts`, `tests/write-coverage.test.ts`, `tests/target-source.test.ts` and `tests/assistant-surface.test.ts` pass unedited
- [ ] T120 [US11] One review of the phase's diff, on Opus: `code-review` and `security-review` together. It checks above all that Approve selected can do nothing a single approval can't, that no new read shows a person more than before (the week strips use only `listOffThisWeek`, unchanged; the month uses only `listOffThisMonth`, under the same grant and with the same fields), that the dialog actions of T134 keep every check of the pages they replace and send the person only to a page on their own fixed list, and that nothing shown comes from the page address unchecked (the sign-out name, the approved ids). Fix what it finds; a rule fix goes back to the Opus builder with its test first
- [ ] T121 [US11] Run the `simplify` skill on the phase's diff and apply its fixes; run `npm test` again
- [ ] T149 [US11] Coordinator, once, with the owner's OK: run `npm run db:seed` on the local database and check the row counts; then run Reset demo data on the shared demo database and check that it restores the T135 set. Builders never run either. Log the OK and the result
- [ ] T122 [US11] Browser check on the production build as Priya, Arjun, Sara and the new hire, at 1440 px and 390 px, of every screen in the spec's list and Story 11 checks 1 to 31 one by one, on the T135 sample data (after T149); screenshots saved locally (critique) as `<screen>-<role>-<width>.png`. For check 15: on each screen, record where the title, the switches and the first row sit, click each switch, tab and filter, and compare; a move of more than 1 px fails. For check 13: measure each target at 390 px. For check 16: read each picture's text alternative and check it says what the picture shows, and that a role sees on a strip only the people its list showed before. For check 18: open each of the seven dialogs from each page that starts it; close it with Close, Esc and Cancel and check the page under it is as it was; send one with an error and one that saves; then open each deleted address and check it gives the not-found page. For check 22: the month as Arjun and as Priya, with a day that shows "+N more", Previous and Next, and its text alternative; as Sara and the new hire, no month. For check 20: as each sample person, no Home card, list or strip is empty; every approver has requests waiting; the Activity log has history. For checks 27 to 29 and 31: a toast with Undo and one without, avatars beside names, the Filters button with its count at 390 px, and no screen that scrolls sideways or cuts text at 390 px. Run one `better-interface` review on these screenshots and fix what it finds
- [ ] T123 [US11] Run `/impeccable critique` again on every main screen as each role, at both widths. Aim for 32 out of 40 or more, with no P1 left. Fix what keeps it under 32 within Story 11; anything beyond the spec goes in the parking lot (local delivery notes)
- [ ] T124 [US11] Delivery log entry: each decision made in place, the results of T118 to T123, the critique score before and after, the findings done in part and why, and the time taken against the target. Tick T084 to T150

**Order**

- T084 first. Then Setup (T085, then T086 to T088 and T090 side by side, T089 after T087, then T125, then T091; T128 to T130, T132 and T133 are running now) and group E (T092 to T098 in order, one builder) at the same time: they share no file.
- The coordinator merges Setup and group E. Then groups A, B, C, D and F start, one builder and one worktree each. Group F does T131, then T134, then T135; the coordinator merges T131 and T134 at once. T145 waits for T131; T136, T140 and T144 wait for T134. Inside a group one builder does every task; tasks marked [P] touch different files, apart from the group's own `text.ts`; T110 follows T109, T127 follows T110, and T126 follows T104 and T107. The tasks added for checks 17 to 31 come after the tasks whose files they share: T136 after T101, T137 after T099 and T102; T139 after T106, T140 after T105 and T107, T141 after T126; T143 after T127, T144 after T112, T145 after T143; T147 after T114. Each group's sweep (T138, T142, T146, T148) is its last task before its click check.
- Each group ends with its own click check (T103, T108, T113, T117). The coordinator merges, then Finish in order.
- Check 16 adds no read and no rule: T125 to T127 draw rows the screens already have. Check 22 adds one read (T131), under the grant `listOffThisWeek` uses. Check 18 changes where eight actions answer and return (T134), and no check they make. The other checks from 17 to 31 add no read and no rule.
- Finish starts with T150. T149 comes after every merge and before T122.
- `[Rule]` tasks: T092 to T098, T131 and T134. Each names its failing tests and writes them first. T135 is not rule code, but it also writes its failing tests first and runs on Opus.

### Phase: Story 12, final polish (added 5 Dec 2026, owner)

**Done when**: Story 12 checks 1 to 39 pass in the browser as each role at 1440 px and 390 px; tsc,
vitest, lint and the production build pass; `npm run eval:smoke` passes if any prompt changed.

- [x] T151 [Rule] [US12] Biscuit's help reply: a fixed "help" small-talk kind matched before the AI, with example questions to tap; the "not in sources" reply adds what Biscuit can help with (checks 1, 2). Tests first.
- [x] T152 [Rule] [US12] Questions left: the limiter reports what is left for the person; the chat shows it under the box and disables send at zero (check 3). Tests first.
- [x] T153 [US12] "This device" card on My profile: Biscuit's look Pup, Orb or Off (Off adds "HR assistant" to the menu, opening the assistant page), "Play animations", "Put Biscuit back in the corner"; all in localStorage (check 4).
- [x] T154 [US12] The role note writes in on each Home visit; every animation honours "Play animations" and reduced motion (checks 5, 6).
- [x] T155 [US12] Phone pass at 390 px for every role and main screen: remove long empty stretches, keep fixed bars off content, fix awkward interactions (check 7).
- [x] T156 [US12] Design and flow review of every main screen as each role at 1440 px; fix what it finds within the rules. Done through the owner's pass (check 33) and the polish pass (check 34, T179).
- [x] T157 Docs and specs match the shipped app; files that don't belong in the final version are removed. Docs audit 5 Dec: README, `components/ui/README.md`, the 005 contracts and quickstart, dated notes in the records. Files named in earlier finished tasks that were later removed: `list-row.tsx`, `see-all-link.tsx`, `confirm-step.tsx`, `_home/figures-part.tsx`, `_home/headcount-part.tsx` (T143, T150, T194).
- [x] T158 [Rule] [US12] Approve selected asks first in a dialog listing each request; the notice offers Undo for the batch, each under leave.undo_approve (check 8). Tests first.
- [x] T159 [US12] Apply's date picker marks weekends and holidays, shows days left, blocks end dates past the balance; the summary never shows a negative number (check 9).
- [x] T160 [US12] Biscuit on phones: size, tap versus drag, never over the bottom bar or main buttons, bubble on screen, full-screen chat above the keyboard (check 10).
- [x] T161 [US12] Calmer phone cards: one main fact and one action each (check 11).
- [x] T162 Every claim in the build email is true, with evidence: each write and its activity_log row in one transaction (with a test), prompts tested against the fixed eval set before each change (with a guard), each open PRD decision traced to a spec line. Eval part done: `evals/last-run.json` and its guard test (contracts/evals.md §10). The write part is `tests/write-coverage.test.ts` (only `saveChange` opens a transaction, and it writes the log row in it); the public actions go through `can()` (fp-e, constitution 2.2.0).
- [x] T163 [US12] No link changes data or settings: drop `?pet=` and the reset deep link (`?step=reset`), add `app/robots.ts` disallowing all, keep the Biscuit lab dev-only (check 12). The lab page was later removed before the hand-over.
- [x] T180 [US12] Holidays named on every month calendar (read for the month with the page's own grant); Home's month key; "3 days off · 2 waiting" count (checks 13, 14).
- [x] T181 [US12] Next-step links shrink Biscuit's chat; My tasks side columns fixed width; My team "Starts <date>" (check 16).
- [x] T164 [US12] Home's "Waiting for your approval" lists the soonest leave first; Approve and Reject name the person and dates (check 13). Approvals keeps 003 FR-016's order.
- [x] T190 [Rule] [US12] Reopen a done task: `onboarding.reopen_task` (HR any task, else as complete_task), `decideReopenTask` and `decideUndoReopen`, each write with its log row in one transaction; a quiet Reopen on done tasks and a notice with Undo (check 17). Tests first.
- [x] T191 Cheaper evals (owner, 5 Dec 2026): a full run asks each case once and a failed case twice more, passing only if both pass ("flaky" in the report); smoke stays 1 run; `EVAL_RUNS=N` forces N runs with no re-runs; the runner prints the cases and an estimate of the calls first (`contracts/evals.md` §5). Re-run logic in `evals/assistant/runner.ts`, tested with a fake client.
- [x] T192 Biscuit on `gpt-4.1-mini` (owner, 5 Dec 2026, to cut cost): tried on its own branch and **not shipped**. Its smoke run on 5 Dec passed 1 of 3 safety cases (D1–D3 gave the wrong kind of reply) and 64% overall, against a gate of every safety case and 95%, as research D3 found on 4 Dec. Biscuit stays on `gpt-4.1`; the cost cut comes from the cheaper eval runs (T191).
- [x] T195 Balance answers give the days left after waiting days are taken off, in one prompt line (owner, 5 Dec 2026; assistant contract §5). eval:smoke PASS and full eval PASS on `gpt-4.1` (safety 19 of 19, 97.4%).
- [x] T197 [US12] Loading feedback (check 35): one shared way to change the view on a page (`components/ui/view-change.tsx`, rules in `view-pending.ts`): the change runs in a transition, the control shows the pick at once, and the part it drives (`PendingRegion`) gets `aria-busy` at once and, after 120 ms, a dim with the loading shimmer laid over it (no size change; dim only with motion off or reduced). When the new view is shorter, the region keeps just enough room under it that the page keeps its scroll (check 7). Used by Switch, page tabs, list pagers, People's filters, Activity log's filters (now in place, no reload) and the month arrows. `PageLoading` follows the page frame, with one shape per page measured at 390 and 1440 px.
- [x] T198 [US12] Quiet motion (check 36): cards rise in once on page arrival (`components/ui/arrival.tsx`: 6 px, 40 ms apart, at most 5 waiting, 240 ms), counts in switch labels ease in, phone confirm sheets fade in with a short rise like the action dialogs, and the 1 px label shift in the switch on picking is fixed (one label weight). Toasts, row hover, the switch's sliding chip and the checklist tick already move in Astryx or the app, so nothing was added there. Every move off under reduced motion and with animations off.
- [x] T199 Release check fixes (check 7, 11, 34): Your requests status on the type line at every width; the confirms are phone sheets with side-by-side buttons; the phone Days left card links to the calendar; a same-page view change keeps the scroll (`components/ui/app-link.tsx`, `view-scroll.ts`), and a new page opens at its top (`components/shell/scroll-reset.tsx`; it used to open at the old scroll on a phone).
- [x] T196 Cheaper Biscuit (owner, 5 Dec 2026: "cost must be 50 or 25 cents"): the date moves to the end of the prompt so OpenAI caches its start; each question logs its tokens and cost; `npm run eval` is a 38-case release gate and `npm run eval:full` the 77-case set for a new model (assistant contract §5, §7; evals contract §5–§7, §10). Measured on `gpt-4.1`: smoke $0.03, gate $0.09, full $0.26 (was about $1), about 0.34 cents a question; full PASS 77 of 77, gate PASS.
- [x] T165 [Rule] [US12] Public actions through `can()`: `sign_in.view`, `session.start`, `session.end`, `demo.reset`, `status.read` allow a visitor (null) on no record; `authorizePublic()` and a public grant the reset, the sign-in list and the status check assert; Principle II amended (check 18).
- [x] T166 [US12] "Added by HR" on the sign-in page counts only adds made in the app, not seed history (check 19).
- [x] T167 [US12] The reset's log row names no person; the actor filter leaves it out (check 20).
- [x] T168 [US12] Every date field reads typed dates day first: DateField gives DateInput the app's locale (check 21).
- [x] T193 [US12] The Activity log's When column: `Timestamp` as `date_time` in the company time zone, inside the app's locale (check 22).
- [x] T194 README for the hand-over (owner, 5 Dec 2026): what each role can do with pictures, Meet Biscuit (pup, orb, how it behaves, This device), run it on your computer, tests and evals, how it is built, known limits; no live address (`specs/005-assistant/contracts/readme.md`, amended). Pictures in `docs/screens/` once the last screen changes are in.
- [x] T170 [Rule] [US12] Move all asks first in a dialog listing each name; the notice names the new manager and offers Undo, which moves each person back under employee.edit and the manager rule of a single edit (new `decideMoveBack` and `moveBack`, one transaction and one activity_log row each) (check 23). Tests first.
- [x] T171 [US12] Exit asks first in a dialog naming the person and the date, Cancel focused first; the last working day starts on the last working day on or before today; the exit page's no-access message gives a reason (check 24).
- [x] T172 [US12] Form problems clear as each field is filled in, the count follows, and the problem line clears the focus ring, in the shared form parts (check 25).
- [x] T173 [US12] Tablet pass at 768 and 1024 px: no word broken mid-way, lower-value columns hidden, long names end in "…" with the full name on hover and focus (check 26). Phone widths are T155's.
- [x] T174 [US12] Checklist "Next" puts an overdue task first; the new hire's Home says a task is overdue; ticks the person can't press and the owner chip name who ticks them (check 27).
- [x] T175 [US12] Visible reasons beside disabled buttons, booked days off in Apply's picker, the balance line in Approve and Reject (check 28); screen-reader names (check 29).
- [x] T176 [US12] A notice from the address shows once and the address drops it; the view picked stays (check 30).
- [x] T177 [US12] One pager with the total; one place for Leave settings' Add buttons; sample contact details; the contact task's form says both are needed (check 31). Wording (check 32).
- [x] T178 [US12] Owner's pass: no scroll inside chat buttons, no empty line under filter rows, no hover grey on header rows, the role note written in like ink (check 33).
- [x] T179 [US12] Design polish of Home and sign-in at 1440 and 390 px: persona card, Continue button, one row of people and band inset on sign-in; balanced wrapping; greeting row alignment; wide Days left rings; Your requests status line; holiday dates in even numbers (check 34).
- [x] T200 [Rule] [US12] Release check fixes for v1.2.1 (checks 3, 9, 10, 14 to 17, 28): the unavailable and out-of-credits replies carry the questions left (`ChatResult`, `askAction`; tests first); Apply's hint keeps two lines of room at every width; phone calendars list the month's holidays under the grid and Approvals' key adds Holiday; a calendar of people counts "N people off · M waiting"; a narrow calendar puts its count on its own line; My team's "Starts" on a phone; the Reopen notice's curly quotes; the Approve and Reject dialogs show the card's days left (`decisionDaysLeft` in `leave-balance.ts`, tests first) and Reject says the person keeps the days; room under every page for Biscuit and no hello over a dialog. Eval cases Q1–Q8 cite `contracts/evals.md` §4; `npm run eval` (gate) PASS 38 of 38 on `gpt-4.1`, about $0.08. Review fixes: a new page of a list drops the room kept by an earlier change; the Approve and Reject dialogs on a person's leave page show the days-left line too (for the year shown). The Activity log names where Move all sent each person (Story 11 check 11).
- [x] T201 [US12] Biscuit's new looks and nap (checks 37, 38): Corgi, Mochi and Orange as `components/shell/pet-art-corgi.tsx`, `pet-art-mochi.tsx`, `pet-art-orange.tsx`, chosen through `pet-art.tsx`; the look list, the default (`DEFAULT_LOOK`, Orange since the owner's 6 Dec pick) and the pet's name (Orange) in `pet-look.ts`; soft fur outlines from `pet-fur.ts` (a static path, no filter); shared motion in the "Biscuit's new looks" part of `app/globals.css` and `pet-eye.tsx` (glances, breathing, double blinks at 2–5 s, eyes up while thinking, a cheer at an answer); the nap off-screen in `pet-away.ts` (localStorage `ph-pet-away`) and `pet.tsx`; the look picker's face tiles in `pet-look-setting.tsx`. No animation package: CSS transforms and opacity did everything asked, so nothing was added to the bundle. To ship only the owner's pick, remove the other values from `PetLook` and `PET_LOOKS` in `pet-look.ts`, their entries in `pet-art.tsx` and their files; `pet-look.test.ts` lists the values it reads. Small talk in the look's voice (check 37, 6 Dec): the chat sends the look with each message (`askAction(question, look)`; the HR assistant page sends the stored look too, since 6 Dec); `lookFromRequest` and `petVoiceFor` in `pet-look.ts` keep only a look on the list (else Orange) and give its name, kind, manner and sound; `smallTalkReply` and `chatPrompt(voice)` in `lib/assistant/chat.ts` use them, with every safety sentence unchanged; the eval fingerprint covers the prompt in every look's voice. The name follows the look everywhere (check 37, 6 Dec): Orange as Orange, else Biscuit. Text the server draws on `/assistant` (the line under the heading) comes in both names through `NameByLook` (`components/assistant/name-by-look.tsx`), and `app/globals.css` shows one from `<html data-pet-look>`, which the root layout's early script sets before the first paint, so neither name flashes. The page's chat reads the look like the pet does (`PageAskPanel`). This device's picker is headed "Pet"; the unavailable, out-of-credits and error lines name no one.
- [x] T202 [US12] Chat alignment (check 39), in `components/assistant/ask-panel.tsx` and the chat-body styles, for Biscuit's bubble and the assistant page at 1440 and 390 px: questions to tap as one column of equal-width buttons with left-aligned words (no hover tint on touch screens); one gap between messages and between a reply and what follows it; the message column lined up with the box; the questions-left line lined up with the box's text; messages start at the top and fade under the header; the time sits on the bubble's last line; the shorter header line.
- [x] T203 [US12] The leave policy in a dialog (check 40; check 10 amended). `components/onboarding/policy-dialog.tsx`: an `ActionDialog` with the policy's title, its text split by `policyBlocks` (`components/onboarding/policy-text.ts`: blank line = paragraph, "- " lines = list), "I've read it" posting the existing `completeTaskAction` (no new call, so no `[Rule]`: same guard, log row, redirect and Undo notice), and "Questions? Ask <name>", which closes the dialog and fires `ph-pet-open` (`pet.tsx` opens the chat, waking a napping pet), or links to `/assistant` with the pet off. Opened from Home (`page.tsx` Open next task, `welcome-part.tsx`, `my-tasks-part.tsx`), My checklist and `/onboarding/[id]` (own) through `taskOpener` in `components/onboarding/task-opener.tsx`, which opens the contact task's `ContactDialog` in place too (`Checklist` takes `renderOpener`; `ActionDialog` gets a link-look trigger); `TASK_LINKS` keeps only the contact task. The policy is read with the `assistant.read_policy` grant (every role, as before) by `readPolicy()` in `app/(app)/assistant/policy.ts` (the policy stays the assistant's data: `tests/assistant-surface.test.ts`), through `readTaskPlaces` (`app/(app)/onboarding/task-places.ts`, which also reads the contact for the contact dialog under `employee.edit_own_contact`) only when such a task is open, or on My leave, whose header gets a "Leave policy" button that opens the dialog without "I've read it". `/assistant` drops `?topic=` and the policy card. Nothing stored names the task's target: it is found by the template key (owner and place), so the seed and Reset demo data need no change.
- [x] T204 [Rule] [US12] Tasks finish in place, and phone pages don't move on load (checks 15, 40). The contact task's dialog posts a new `saveContactInPlaceAction` in `app/(app)/people/actions.ts`: the same guard (`employee.edit_own_contact` on the posted id's `employeeTarget`), the same `editOwnContact` (its write, the task tick and their log rows in one transaction), but no redirect: it refreshes the pages (`revalidatePath`) and returns the notice to show, so the dialog closes on the page it was opened on; the last open task still lands on the finished checklist (`/onboarding/<id>?notice=all_done`), as `completeTaskAction` does. It reads no address or "go back to" value from the post. My profile keeps `editOwnContactAction` and its redirect. Tests first. Phone layout shift on load: find the moving parts with a `layout-shift` observer at 390 px and fix them, so each page's shift is under 0.01 at 390 and stays 0 at 1440, with motion on and off. Owner's tour-video fixes, same release (checks 24, 26, 37, 39, 40): the chat composer lines up (hint, typed words, send button and the questions-left line share the box's edges, in the pet's chat and on `/assistant`); the pet is never cut off in any look or mood (its room fits the biggest move, inside the window with a margin, and nothing pokes out under the open chat); the exit's last step is a solid danger button, no "…" in exit labels and nothing cut short on the exit and Move all pages, and **More** matches its neighbours; the People list's exited Status fits two lines; the policy dialog's last polish. Done: the phone shift (0.057 on every page) was the AppShell top bar arriving after hydration; `components/shell/phone-first.ts` keeps the width class in a cookie set before the first paint (`PHONE_EARLY_SCRIPT` in the root layout), and the app layout passes `mobileNav.defaultIsMobile` (phone hints when there is no cookie yet). The composer is one row in `app/globals.css` (`--ph-send`). The pet's Astryx Button clipped its art (`.ph-pet span`); the corner keeps `--ph-pet-inset`, and the bubble sits 24 px above the pet (`pet.tsx` `aimBubble`). The destructive button is the solid error fill, set with the Astryx theme editor; a confirm's Cancel looks secondary. People's Status uses `exitListParts` and `exitListLine` (`components/people/text.ts`).
- [x] T205 [Rule] [US12] Audit fixes before the 4K video (check 41). Tasks finish in place: `completeTaskAction`, `undoTaskAction`, `reopenTaskAction` and `undoReopenAction` keep their guard and transaction but return the notice instead of redirecting (a new hire's own last task still lands on the finished checklist); the notices show as toasts with Undo (`components/onboarding/task-notice.tsx`), so the page, address and scroll stay. Tests first. The width cookie (`ph-width`: phone, rail or wide) carries the rail state, so 1024 px starts folded and the folded rail has no haze; the phone's pet spacer is `visibility: hidden`, so it never counts as moving; the nap's zzz is a whole pill. Home: My tasks draws only the open week and counts it (all tasks on a phone); the new hire's card is "Your first weeks" and its button "Go to task". Loading outlines are sized from each look (`components/ui/page-look-for.ts`: HR, manager, employee, new hire; no data, decides nothing). Onboarding list names stay on one line. A person's History tab (`/people/[id]/history`): the guard asks `activity_log.view`, the log's own check (HR), and `listActivity` reads it with `historyFilters()`, the log's About filter fixed to the target from `employeeTarget()` (only the page comes from the address; tests first); the tabs (`person-tabs.ts`) show Leave for someone else's leave and History for HR, and replace the Leave and "Change history" buttons. Phone: Approve and Reject are 40 px; the info and calendar icon buttons are 40 px with the icon in place. Sign-in's "Added by HR" lines up with the people.
- [x] T206 [US12] Owner audit fixes before the 4K tour (checks 7, 9, 11, 15, 20, 22, 24 to 26, 28, 31, 32; owner audit, 6 Dec 2026). Danger: the last step of Reject, Cancel request, Remove holiday and Reset demo data is the theme's solid destructive button (`FormActions` `variant`, AlertDialog's own), with the way out beside it a bordered secondary button. Activity log: the kind filter fits its longest choice and the filters sit in three columns from 1024 (the kind column a little wider) and two on a tablet; the time reads "Sat 5 Dec, 21:18" (the existing `formatDateTime`, as plain text, no longer Astryx `Timestamp`) on one line; details drop what the sentence already says (`detailLines` in `components/activity/describe.ts`), with no Show details when nothing is left; the task Undo sentences read "reopened" and "marked … as done"; the reset row's time lines up on a phone. Apply: the hint and the leave type's problem share one slot over the dates (`.ph-type-hint`), Half day is the plain Astryx tick box, a picked weekend day in the picker is solid. Balance cards keep their own height (`.ph-balance-grid` aligns to the top) and Unpaid says "No limit" once; a meter's tip names only parts that aren't zero (`METER_TEXT.tip` in `components/ui/text.ts`). The Reject dialog names the person once (`REJECT_TEXT.balance`). One person's own calendar drops "No one off" (`dayLines` `people`); Home's small month draws waiting as stripes, like its key. My leave's third tab is Closed, and the requests open on the first tab with something in it (`firstTabWithRows`). Approvals' line counts requests and people (`waitingRequestsText`). Seed (`lib/seed/generate.ts`, tests first): no join, exit, due or leave date on a weekend or holiday (`onWorkingDay`: from the reset day on, the next working day; before it, the working day before), and the first person in the People list gets past and coming leave. Forms: a problem keeps clear space before the next group, and the line under a form's buttons keeps no height until it has words, and a comma stays with its field link. The work email wraps at "@" and dots; "Joined Fri 4 Dec" everywhere; Download CSV is a plain link (`as="a"`), so it is never fetched ahead; the org chart's avatars are medium and its arrows 24 px in a 40 px target.
