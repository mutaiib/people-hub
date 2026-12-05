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
  migration or setting.
- **Speed**: every page loads in under 2 seconds with 500 employees (`npm run measure`, unchanged).

## Constitution Check

Checked before the design and again after it. All ten pass.

| Principle | How this module meets it |
|---|---|
| I. Spec-Driven Development | One short spec, this one plan file. The spec names PRD §2, §6, §9 and the screens' IDs. This plan writes no app code |
| II. Server-Enforced Permissions | No change to `can()`, the guard or the session. No new page, action or read. The two changed actions still call the guard first. "Undo" posts to the existing `addHolidayAction`, so the server checks it like any add |
| III. Test-First Business Rules | No change under `lib/domain/`. The two changes inside server action files are tagged `[Rule]` and get a failing test first. Every screen gets a browser check as each role, with screenshots |
| IV. Data Integrity by Design | No change under `lib/data/` or `supabase/`. No stored balance, no schema change |
| V. Every Change Is Audited | No new write path. An undone holiday removal goes through `addHoliday`, which writes its own log row. `tests/write-coverage.test.ts` stays green |
| VI. Rules as Data | No rule moves into code. Screen text stays in the `text.ts` files |
| VII. Grounded, Read-Only AI | Only the look and words around the assistant's panel change. No change under `lib/assistant/`, `lib/data/assistant.ts` or `evals/`, so no eval run is due. `tests/assistant-surface.test.ts` stays green |
| VIII. Plain Language, Usable Screens | This module is this principle. Astryx components only. Each screen group passes a `better-interface` review. A `plain-language` pass covers all screen text |
| IX. Ship Whole Modules | Scope is PRD §2, §6 and §9 as changed on 5 Dec 2026. Ships whole as `release/1.1.0` |
| X. Delivery | Shared parts first, then four screen groups in worktrees. One review. Live check per role. Target time above. Delivery log in `delivery/log.md` |

## Decisions

**Look**

- Stay on Astryx with the neutral theme: Principle VIII, and Module 0 settled it. No new theme,
  no mascot, no custom CSS file.
- Light mode only. Pin it in `app/providers.tsx`, so everyone sees the look that was checked.
  Dark mode is left out: it would double every check.
- The owner approves the look on two screens before the rest is built (T019). A change the owner
  asks for is made in a shared part or in theme settings, never on one screen.
- Reference screens come from the Mobbin plugin the owner installed (`mobbin:redesign-screen`,
  `mobbin:search`, `mobbin:best-practices`). It works on one screen or flow at a time. The
  references decide what to fix. Astryx decides how it looks. The spec decides what is in scope:
  a reference never adds a feature, a screen, a rule, a permission or data (R-1). An idea beyond
  the spec goes to `delivery/parking-lot.md`, unbuilt.
- The pilot runs `mobbin:redesign-screen` on Home (HR Admin) and Approvals, web platform, at
  1440 px and 390 px. What the owner approves there becomes "the approved patterns", written in
  the delivery log. After that, a builder may run it on one screen of its group at a time, for
  that screen's problems, and stays within the approved patterns.
- Mobbin gets screenshots of sample data only, and never a secret. Its before and after images
  and short reports are saved in `delivery/mobbin/`.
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
components/ui/confirm-step.tsx     # ConfirmStep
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
  Screenshots go in `delivery/shots/<group>/`, named `<screen>-<role>-<width>.png`. For each
  screen: one main action, the four states, no sideways scroll at 390, keyboard reach and visible
  focus, statuses with words.
- **First-use walks** (Story 1): three timed, recorded walks. Priya adds a hire and lands on the
  checklist. Arjun approves from Home in under 30 seconds. Sara finds her balance and applies.
- **UI review**: one `better-interface` review per screen group.
- **References**: the Mobbin report for Home (HR Admin) and Approvals at both widths, approved by
  the owner. Later reports, one per screen, are optional and saved in `delivery/mobbin/`.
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

- [ ] T001 Create `specs/006-ui-polish/delivery/log.md` (decisions, hourly reports, check results) and the folder `specs/006-ui-polish/delivery/shots/`. Copy the "Decisions" of this plan into the log as its first entries
- [x] T002 [P] Take "before" screenshots of every screen in the spec's list, as each role that uses it, at 1440 px and 390 px, with the `run` skill; save them in `specs/006-ui-polish/delivery/shots/before/` as `<screen>-<role>-<width>.png`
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
- [x] T014 [US1] Browser check of Home (as Priya, Arjun, Sara and the new hire) and Approvals (as Priya and Arjun) at 1440 px and 390 px; save screenshots in `specs/006-ui-polish/delivery/shots/pilot/`
- [x] T015 [P] (owner) The owner signs in to the Mobbin MCP once, with `/mcp` in Claude Code. It can be done any time before T016. The coordinator notes it in `specs/006-ui-polish/delivery/log.md`
- [ ] T016 [US1] Run `mobbin:redesign-screen` four times, one screen at a time: Home as Priya (HR Admin) at 1440 px and at 390 px, and Approvals as Arjun at 1440 px and at 390 px, web platform. Tell it the design system is Astryx (components and neutral theme only) and that spec R-1 holds: no new feature, rule, permission or data. Apply what its references show is wrong, in `components/ui/*` where the fix belongs to a shared part, else in the files of T012 and T013. Save each before and after image and report in `specs/006-ui-polish/delivery/mobbin/`. Put any idea beyond the spec in `specs/006-ui-polish/delivery/parking-lot.md`. Then take the T014 screenshots again
- [ ] T017 Run a `better-interface` review of Home and Approvals. Fix what it finds in `components/ui/*` where the fix belongs to a shared part. Write the result in `specs/006-ui-polish/delivery/log.md`
- [x] T018 [P] [Rule] [US1] Write failing tests in `app/(app)/people/actions.test.ts`, with the mocks used in `app/(app)/assistant/actions.test.ts`: `addEmployeeAction` calls `authorize("employee.create", …)` first, calls `addEmployee` once with the grant, and on success redirects to `/onboarding/<new id>?notice=added`; a refusal returns the typed values and no redirect
- [ ] T019 (owner) Owner checkpoint. The coordinator shows the owner the pilot screenshots in `specs/006-ui-polish/delivery/shots/pilot/` and the Mobbin before and after images and reports in `specs/006-ui-polish/delivery/mobbin/`, for Home (HR Admin) and Approvals at 1440 px and 390 px. The owner approves the look or names changes. The coordinator writes the answer, and the list of approved patterns, in `specs/006-ui-polish/delivery/log.md`. No screen group starts before this
- [ ] T020 Make the owner's changes in `components/ui/*` or in the theme settings in `app/providers.tsx` only, never on one screen. Take the pilot screenshots again into `specs/006-ui-polish/delivery/shots/pilot/`. Skip if the owner asked for no change

### Story 1: Each role finishes its main task the first time (P1)

**Done when**: US1-1 to US1-4 pass in the three timed walks.

- [x] T021 [Rule] [US1] In `app/(app)/people/actions.ts`, change the last line of `addEmployeeAction` to redirect to `/onboarding/${result.employeeId}?notice=added`, so the tests in T018 pass. Change nothing else in the file
- [ ] T022 [US1] After the screen groups merge: do the three first-use walks at 1440 px, and Arjun's and Sara's at 390 px too. Priya adds a hire and lands on the checklist; Arjun approves from Home, timed, in under 30 seconds; Sara finds her balance and sends a request. Record a short video of each and write times and results in `specs/006-ui-polish/delivery/log.md`. On every screen passed, check that one main action stands out (US1-4)

### Story 2: I always know what happened (P1)

**Done when**: US2-1 to US2-4 pass on every screen, and a removed holiday can be put back.

- [ ] T023 [P] [Rule] [US2] Write failing tests in `app/(app)/leave-settings/actions.test.ts`, with the same mocks as T018: `removeHolidayAction` calls `authorize("leave.configure", …)` first, calls `removeHoliday` once, and on success redirects to `/leave-settings?year=<year>&notice=holiday_removed&name=<name>&date=<date>`, with the name URL-encoded; a refusal returns its `formError` and no redirect
- [ ] T024 [Rule] [US2] In `app/(app)/leave-settings/actions.ts`, add the removed holiday's name and date to the redirect of `removeHolidayAction` (in `holidaysAddress` or beside it), so the tests in T023 pass. Change nothing else in the file
- [ ] T025 [US2] In `app/(app)/leave-settings/page.tsx`, when the notice is `holiday_removed` and the address has a calendar date and a name of 1 to 80 characters, give `Notice` an `undo` that posts `holidayDate` and `name` to the existing `addHolidayAction`; label it "Undo". If the add is refused, show its message in plain words. Add the words to `SETTINGS_TEXT` in `components/leave/text.ts`. Done when Priya removes a holiday, presses "Undo" and sees it back in the list (US2-3)

### Stories 2 to 6: every screen, by group (P1 and P2)

**Done when**: every screen passes the screen checklist (R-5), its browser check (R-4) and its
group's `better-interface` review. The four groups run side by side after T019.

**Mobbin, for each group task below**: the builder may run `mobbin:redesign-screen` on one screen
of its group at a time (web platform, 1440 px or 390 px) when that screen has a problem the
checklist does not settle. It stays inside Astryx, the approved patterns of T019 and R-1. It
saves the image and report in `specs/006-ui-polish/delivery/mobbin/`, and puts any idea beyond
the spec in `specs/006-ui-polish/delivery/parking-lot.md`.

- [ ] T026 [P] [US2-6] Shell group: move onto the shared parts and pass the screen checklist: `app/sign-in/{page,loading,error}.tsx`, `components/sign-in/*`, `components/shell/*`, `components/no-access.tsx`, `app/not-found.tsx`, `app/global-error.tsx`, `app/(app)/{error,loading}.tsx`, `app/(app)/[...rest]/page.tsx`, `app/(app)/activity-log/*` with `components/activity/{log-filters,log-table}.tsx`, and `app/(app)/assistant/{page,loading,error}.tsx` with `components/assistant/ask-panel.tsx`. The menu marks the current page on child pages too; "Switch user" is in reach at 390 px. Change no answer, tool or prompt of the assistant
- [ ] T027 [P] [US2-6] Leave group: move onto the shared parts and pass the screen checklist: `app/(app)/approvals/[id]/reject/*`, `app/(app)/my-leave/{page,loading,error}.tsx`, `app/(app)/my-leave/apply/*`, `app/(app)/my-leave/requests/[id]/cancel/*`, `app/(app)/people/[id]/leave/*`, and `components/leave/{apply-form,balance-cards,reject-form,request-table,year-switch}.tsx`. Replace `components/leave/confirm-form.tsx` with `ConfirmStep` and delete it
- [ ] T028 [P] [US2-6] Settings group: move onto the shared parts and pass the screen checklist: `app/(app)/leave-settings/{page,loading,error}.tsx`, `types/new/*`, `types/[id]/edit/*`, `allocations/*`, `holidays/new/*`, `holidays/[id]/edit/*`, `holidays/[id]/remove/*`, and `components/leave/{allocation-form,holiday-form,holidays-table,leave-type-form,leave-types-table}.tsx`. T025 belongs to this builder
- [ ] T029 [P] [US2-6] People group: move onto the shared parts and pass the screen checklist: `app/(app)/people/{page,loading,error}.tsx`, `people/new/*`, `people/[id]/{page,loading,error}.tsx`, `people/[id]/edit/*`, `people/[id]/exit/*`, `people/[id]/contact/*`, `app/(app)/onboarding/{page,loading,error}.tsx`, `onboarding/[id]/*`, `components/people/*` and `components/onboarding/*`. The checklist page shows the "Employee added." notice for `?notice=added` (add the key to the notices in `components/onboarding/text.ts`)
- [ ] T030 [P] [US2-6] Browser check of the Shell group as Priya, Arjun, Sara and the new hire at 1440 px and 390 px, each screen's four states and a keyboard-only pass; screenshots in `specs/006-ui-polish/delivery/shots/shell/`
- [ ] T031 [P] [US2-6] Browser check of the Leave group as Priya, Arjun and Sara at 1440 px and 390 px, each screen's four states, a form sent with mistakes, and a keyboard-only pass; screenshots in `specs/006-ui-polish/delivery/shots/leave/`
- [ ] T032 [P] [US2-6] Browser check of the Settings group as Priya at 1440 px and 390 px (and as Arjun and Sara: "No access"), each screen's four states, a form sent with mistakes, remove a holiday then "Undo", and a keyboard-only pass; screenshots in `specs/006-ui-polish/delivery/shots/settings/`
- [ ] T033 [P] [US2-6] Browser check of the People group as Priya, Arjun, Sara and the new hire at 1440 px and 390 px, each screen's four states, a search with no match, a form sent with mistakes, and a keyboard-only pass; screenshots in `specs/006-ui-polish/delivery/shots/people/`
- [ ] T034 [P] [US2-6] Run one `better-interface` review for each of the four groups, on its screenshots and its diff (WCAG 2.2 AA, layout, type, colour, wording). Each builder fixes its group's findings; a finding about a shared part goes to the coordinator. Write the results in `specs/006-ui-polish/delivery/log.md`

### Story 7: Sensitive screens stay calm (P3)

**Done when**: US7-1 and US7-2 pass.

- [ ] T035 [US7] After the groups merge: open Exit employee, Reject request, a person's leave, contact details, Cancel request and the Activity log at 1440 px and 390 px. Check that each has no celebration, prompt or tip, and that the notices after exit, reject, cancel and remove use the neutral tone. As Arjun and as Sara, open another person's profile and check that phone and emergency contact show exactly as in `specs/006-ui-polish/delivery/shots/before/`. Save screenshots in `specs/006-ui-polish/delivery/shots/calm/` and the result in `specs/006-ui-polish/delivery/log.md`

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
- [ ] T065 [US9] Browser check of Story 9 as each role at 1440 and 390, with screenshots in `shots/story9/`

### Story 10: Every workflow reaches its end (P1) · added 5 Dec 2026 (owner)

People group (one builder, Opus):
- [x] T066 [Rule] [US10] Tests then code: move all of a person's direct reports to one new manager in one transaction, each with its log row, refusing loops and exited managers; exit screen lists the reports with the move-all step, then exit (ER-4)
- [x] T067 [Rule] [US10] Tests then code: Add employee with a join date over 30 days ago asks new hire or already working; "already working" is Active with no checklist; logged (OB-1). Includes T021 (new hire lands on the checklist) so the T018 test passes
- [x] T068 [Rule] [US10] Tests then code: the manager choices are all active people; picking an Employee makes them a manager in the same transaction, said on screen first (ER-1)
- [x] T069 [US10] "My profile" link for everyone; the contact task links to the contact form and the policy task to the policy; a stalled checklist says who must act (ER-3, OB-2)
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

- [x] T081 Browser QA as every role at 1440 and 390 on the production build, trying edge cases on purpose: mistakes and Undo, ticks without the work, today / past / year-end dates, half days, holidays, double submit, back button, opening each page by URL as the wrong role, exited people, two people acting on the same request. Each finding is fixed within the rules and logged (one line); findings that would change what a rule allows go to the owner as one list. Results and screenshots in `specs/006-ui-polish/delivery/qa.md` and `shots/qa/`

### Finish

- [ ] T036 Plain-language pass on all screen text (`plain-language` skill): `components/ui/text.ts`, `components/{people,leave,onboarding,activity,home,assistant}/text.ts`. The same thing has the same word everywhere (US6-2). Update the text tests that quote a changed line
- [ ] T037 Check that `NOT_YET` in `tests/ui-consistency.test.ts` is empty, then run `npm test`, `npm run lint` and `npm run build`. All pass
- [ ] T038 Check R-1: `git diff --stat develop -- evals` prints nothing, `supabase/` has no change (the T058 column was added and dropped on 5 Dec), `scripts/` changes only for T061 (the seed and the reset share `loadCompany`), and `git diff develop -- lib` and `git diff develop -- 'app/**/actions.ts'` show only the owner-approved rule work of Stories 8–10 (T045, T052, T054, T057, T060, T061, T066–T068, T071, T072) and the redirects of T021 and T024, each with its tests;  `tests/guard-coverage.test.ts`, `tests/write-coverage.test.ts`, `tests/target-source.test.ts` and `tests/assistant-surface.test.ts` pass unedited. This covers the template's `can()` and `activity_log` checks: there is no new read or write. Write the result in `specs/006-ui-polish/delivery/log.md`
- [ ] T039 [P] Run `npm run measure`; every page stays under 2 seconds with 500 employees. Write the numbers in `specs/006-ui-polish/delivery/log.md`
- [ ] T040 Run the `simplify` skill on the module's diff and apply its fixes; run `npm test` again
- [ ] T041 One review of the module: `code-review` and `security-review` together, on Opus or Fable. It also checks R-1, the two `[Rule]` changes and that "Undo" can add nothing the add form could not. Fix what it finds
- [ ] T042 (owner) The coordinator gives the owner the module's summary, with the screenshots in `specs/006-ui-polish/delivery/shots/`, before the merge into `develop`
- [ ] T043 Release when the owner asks: cut `release/1.1.0`, run its production build and checks, merge into `main`, let Render deploy. On the live URL run the three first-use walks and open every menu page as each role at 1440 px and 390 px. Then tag `v1.1.0` and merge into `develop`. Save the screenshots and a short video in `specs/006-ui-polish/delivery/`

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
