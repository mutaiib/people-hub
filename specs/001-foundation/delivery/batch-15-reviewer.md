VERDICT: CHANGES

# Batch 15: reviewer report (T047, T048, T049)

Date: 2026-12-04. Reviewer on Opus. I looked only at uncommitted changes. I did not open
`.delivery/`, the other files in `specs/001-foundation/delivery/`, or `.env*.local`. The only
exception is the builder report, which the coordinator named.

This is not a test-only batch, so there is no TEST-FIRST line.

## What I ran

| Check | Result |
|---|---|
| `npm test` (`tsc --noEmit && vitest run`) | 14 files, 422 tests passed |
| `npx tsc --noEmit` on its own | exit 0 |
| `npm run lint` | exit 0 |
| The six sign-in ids from `generateCompany` at size 150 and 500, and on two different dates | all the same. None of the six is Exited (one is Onboarding), so no signed-in load should be sent to `/sign-in` |
| Where Next 16.5 shows `app/not-found.tsx` when a page in `app/(app)/` calls `notFound()` | tested in a throwaway app in my scratch folder (finding 1) |

I did not run the app against the project database, and I did not rerun `npm run measure`.

## [Rule] check

No `[Rule]` task is in this batch. The diff touches no `can()`, guard, session, domain rule,
transaction or assistant code. No Opus subagent was needed.

## Findings

### 1. T049, `app/not-found.tsx:8`: MAJOR. The fix removes the page's only `main` area

- **What changed:** fix 4 removed `as="main"`. The new comment says the page is "Shown inside the
  shell, which already has the page's one 'main' area."
- **That is not what happens.** An unknown address is served by `app/(app)/[...rest]/page.tsx`,
  which calls `notFound()`. Neither `app/(app)/` nor `app/(app)/[...rest]/` has its own
  `not-found.tsx`. Next 16.5 hands the root `app/not-found.tsx` only to the boundary on the root
  layout's children (`node_modules/next/dist/server/app-render/create-component-tree.js:310`,
  `notFoundComponent = isChildrenRouteKey ? notFoundElement : undefined`). That boundary sits
  outside `app/(app)/layout.tsx`. So "Page not found" replaces the whole shell.
- **Evidence:** I built a throwaway app with the same layout: a root layout, a `(g)` layout that
  draws `<div id="SHELL"><main>`, `(g)/[...rest]/page.tsx` calling `notFound()`, and a root
  `not-found.tsx`. In the page data, the not-found element sits on the root's children router,
  and the `(g)` and `rest` routers have `notFound: undefined`. In Chrome at `/no-such-page`:
  `{shell: false, main: 0, notFound: true}`.
- **Result of this batch:** a signed-in person on an unknown address now gets a page with no
  `main` area. Before the change it had exactly one. The builder report's row 4 ("A second
  'main' area nested inside the shell's") and the "one main area" check do not match this.
- **Rule broken:** T049, "Fix what it finds", and WCAG 2.2 AA (constitution VIII), 1.3.1 Info
  and Relationships. The page's main content is no longer marked as its main area.
- **Fix:** put `as="main"` back on the `VStack` in `app/not-found.tsx` and delete the new comment.
  No screen text changes.

### 2. T049, `components/sign-in/sign-in-entry.tsx:36`, `components/shell/switch-user-button.tsx:18`: MINOR. New spoken text the contract does not name

- `isLoading` makes the Astryx Button announce "Loading" through a live area
  (`node_modules/@astryxdesign/core/dist/Button/Button.js:548`). This text is new in this batch.
  `contracts/routes.md` does not name it.
- **Rule:** `.delivery/roles/_common.md`, scope rules: "No ... screen text that the plan and
  contracts don't name." The text comes from Astryx, like "Skip to content", which is already on
  screen. The builder reported it (report section 6).
- **Fix:** none needed in code. When the contract is amended, add a line saying that text Astryx
  supplies ("Skip to content", the navigation labels, "Loading") is allowed.

### 3. T047, `scripts/measure.ts:63`: MINOR. Hard-coded company time zone

- `todayInZone("Asia/Kolkata", new Date())` writes the time zone as a literal. The setting is
  `COMPANY_TIME_ZONE` (`lib/config.ts:34`).
- **Rule:** constitution VI: assumptions from PRD §8 "MUST live in data or settings, never in
  code."
- **Effect:** none today. I checked that the six ids do not depend on the date. `scripts/seed.ts:51`
  already uses the same literal (not in this diff).
- **Fix:** read the zone from config, or pass a fixed date, since the ids do not depend on it.
  It can wait for T051 (simplify).

## Strings in the T049 fixes, checked against `contracts/routes.md`

| String in the diff | Contract | Result |
|---|---|---|
| "That person can't sign in." (`app/sign-in/page.tsx:21`, only re-wrapped) | Actions table, Sign in refusal | matches word for word |
| "We can't load the sample users. Try again." (`app/sign-in/error.tsx:15`, unchanged; `role` added) | Sign-in page states, error | matches |
| "Try again" (unchanged) | "What a visitor sees", error | matches |
| `` `Sign in as ${firstName}, ${ROLE_LABELS[role]}` `` (moved into `Submit`, unchanged) | "Sign in as <first name>, <role>" | matches |
| "Switch user" (moved into `Submit`, unchanged) | Actions table | matches |
| "Page not found" (unchanged) | "What a visitor sees" | matches |
| `sign-in-note-${id}` | – | an element id, not on screen |
| "Loading" (from Astryx, through `isLoading`) | not named | finding 2 |

The new code adds no screen text of its own.

## Other checks that passed

- **T047 against its task text and research.md section 9:** it has `--url` with the right
  default. It makes cookies with `signSession(id, SESSION_SECRET)`, using ids from
  `generateCompany({ size: 150, today })`. It does not post the sign-in form. It loads all 11
  addresses in the route map ("anything else" as `/no-such-page`) five times per user. It prints
  the median and slowest time, exits 1 at 2 seconds or more, and stops with the
  secret-mismatch message on a redirect to `/sign-in`. `package.json` has `measure`. The extra
  stop on any status other than 200 (or 404 for the unknown address) is stricter than the task,
  and the builder reported it. The builder's run, a 500-person seed and then a reseed back to 150,
  matches quickstart.md section 8. I did not repeat it.
- **T049, `role="alert"` on both Banners:** Astryx Banner adds no live region of its own and
  asks callers to pass `role="alert"` for urgent messages (`Banner.d.ts:31-33`, `Banner.js:485`).
  This is correct.
- **T049, `isLoading`:** Astryx marks the button busy with `aria-busy` but does not disable it
  (`Button.js:571-579`), so focus stays on it. Both `Submit` parts sit inside their `<form>`, so
  `useFormStatus` works. Making both files browser components brings in only
  `components/shell/person-badge.tsx` (Astryx and a label map) and the server action reference.
  No server-only module goes to the browser.
- **T049, `aria-describedby`:** the id is set only when there is a note. This is correct.
- **T049, sign-in skeleton:** layout only, no text.
- **T048:** no code change. The task allows that when no better wording is found. The wording
  ideas went to the report, not the code, as the brief says.
- **tasks.md:** only the three ticks changed.

## Out of the diff, for the coordinator (not a finding against this batch)

- Because of finding 1, a signed-in person on an unknown address sees "Page not found" without the
  shell: no name, role, menu or "Switch user". `contracts/routes.md`, "Every signed-in page shows
  (FR-006)", may cover this page. This was already true before this batch, and the builder's
  review missed it because it assumed the shell was there. Showing the shell would take a
  `not-found.tsx` inside `app/(app)/`. That is a new file the plan does not name, so the planner
  must decide.
- T049 is ticked while builder findings 1, 2, 3, 9 and 10 are still open. You said you will
  handle those after the contract amendment. Consider leaving T049 unticked until then.

## Files I wrote

This report only. My throwaway Next app is in my scratch folder, outside the repo. A short id
check script was put in `scripts/` and deleted in the same command. `git status` shows no file
of mine in the repo apart from this report.
