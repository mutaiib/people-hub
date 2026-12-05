# Module Specification: Interface quality across the product

**Branch**: `feature/006-ui-polish` | **Created**: 2026-12-05 | **Status**: Draft
**PRD requirements covered**: §2 goal "Easy without training", §6 "Interface quality", §9 interface
line (all added 5 Dec 2026), applied to the screens of ER-1–4, LV-1–7, OB-1–3, DA-1–2, AI-1–4
**Input**: "UI polish: not a new phase, but the interface quality the PRD now asks of every screen."

## What this module does

Every screen built in phases 1 to 5 reaches the same bar: HR Admins, managers and employees
(new hires too) finish their main task the first time, without help, on a desktop or a phone.
Nothing new is added: no feature, rule, permission or data changes. How it looks is decided in
the plan, not here.

## User stories

### Story 1: Each role finishes its main task the first time (P1) · §2, ER-1, LV-2, LV-5, DA-1

As a first-time user, I finish my main task without help, so that nobody needs training.

1. Given Priya has never used PeopleHub, when she adds a new hire, then she lands on their
   checklist without asking for help.
2. Given Arjun has a request waiting, when he opens Home, then he approves it in under 30 seconds.
3. Given Sara has never used PeopleHub, when she opens it, then she finds her balance and sends a
   leave request without help.
4. Given any screen, when it opens, then one main action stands out from everything else on it.

### Story 2: I always know what happened (P1) · §6, LV-4, LV-5, LV-6, OB-3

As any user, after every action I see what happened and what I can do next.

1. Given any form, when I save it, then I see that it worked and where I am now.
2. Given a form with a mistake, when I send it, then each problem shows next to its field in
   plain words that say how to fix it, and nothing I typed is lost.
3. Given a holiday, when Priya removes it, then she can undo that straight away.
4. Given an action that can't be undone (exit, reject, cancel), when I start it, then I see what
   will happen and confirm it in one clear step.

### Story 3: Every list and page has a clear state (P1) · §6, Principle VIII

As any user, I never face a blank or confusing screen.

1. Given a list with nothing in it, when it opens, then it says why and what I can do.
2. Given a search with no match, when it runs, then it says so and how to widen it.
3. Given a slow page, when it loads, then I see that it is loading.
4. Given a page that fails, when it opens, then I see a plain message and a way to try again.

### Story 4: It works on a phone (P2) · §6

As a manager or employee on a phone, I can do everything I can do on a desktop.

1. Given any screen at phone width (390 px), when it opens, then nothing scrolls sideways and
   every action is in reach.
2. Given any table at phone width, when it opens, then each row is readable without zooming.

### Story 5: Everyone can use it (P2) · §6, Principle VIII

As a user with a keyboard, a screen reader or low vision, I can use every screen.

1. Given any screen, when I use only the keyboard, then I reach every action in a sensible order
   and always see where I am.
2. Given any screen, when it is checked, then it meets WCAG 2.2 AA.
3. Given any status, when it shows, then it has a word or icon, never colour alone.

### Story 6: The same thing looks and reads the same everywhere (P2) · §6

As any user, once I learn how something looks on one screen, I know it on every screen.

1. Given dates, numbers of days, statuses, buttons, forms and confirmations, when they appear on
   any two screens, then they look and read the same.
2. Given screen text, when I read it, then it uses the HR users' own plain words.
3. Given a change to how one kind of thing looks, when it is made, then every screen shows it.

### Story 7: Sensitive screens stay calm (P3) · ER-1, LV-5, LV-6, DA-2, Principle VII

As HR or a manager, I see sensitive screens in a neutral tone.

1. Given Exit employee, Reject request, a person's leave, contact details, Cancel request or the
   Activity log, when it opens, then there is no celebration, prompt or tip on it.
2. Given contact details, when another person's profile opens, then phone and emergency contact
   show only to those already allowed to see them.

## Rules

- **R-1**: No rule, permission, number or saved data changes. Every screen shows the same facts to
  exactly the same people. Only two things change where a user lands or what a notice offers:
  Add employee lands on the new hire's checklist, and removing a holiday offers Undo.
- **R-2**: Undo is offered only where an existing action can put things back: removing a holiday
  (it comes back with the same name and date; the Activity log shows the removal and the add).
  Every other action that changes data keeps one clear confirm step.
- **R-3**: Every screen has exactly one main action; an approval list may have one per row.
- **R-4**: Every check runs as each role that uses the screen, at 1440 px and 390 px wide, with
  screenshots.
- **R-5**: A screen counts as done only when it passes R-3, Stories 2–6 and a `better-interface`
  review.

## Screens in scope

Sign in · Home (HR Admin, Manager, Employee, new hire) · `/approvals` · `/approvals/[id]/reject` ·
`/people` · `/people/new` · `/people/[id]` · `/people/[id]/edit` · `/people/[id]/exit` ·
`/people/[id]/contact` · `/people/[id]/leave` · `/my-leave` · `/my-leave/apply` ·
`/my-leave/requests/[id]/cancel` · `/onboarding` · `/onboarding/[id]` · `/leave-settings` ·
`/leave-settings/types/new` · `/leave-settings/types/[id]/edit` · `/leave-settings/allocations` ·
`/leave-settings/holidays/new` · `/leave-settings/holidays/[id]/edit` ·
`/leave-settings/holidays/[id]/remove` · `/activity-log` · `/assistant` · the menu, header and
Switch user · Not found, No access and Something went wrong.

## Left out

- New features, screens, notifications, reports or a team calendar (PRD "After the MVP").
- Changes to the assistant's answers, tools or prompt (its evals stay as they are).
- Specific visual choices (colour, type, spacing, layout, a mascot): decided in the plan.

## Assumptions

- Phone width is 390 px and desktop is 1440 px, as in earlier browser checks.
- The demo sign-in stays; only its look and words may change.
- Light mode is required; a dark mode is optional and decided in the plan.
