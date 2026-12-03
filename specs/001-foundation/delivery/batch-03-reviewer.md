VERDICT: PASS

# Batch 03: reviewer report (T009, T026)

Date: 2026-12-03. Reviewer: Opus. I checked only uncommitted changes: six new files and the ticks
for T009 and T026 in `tasks.md`. I skipped `.delivery/`, `specs/001-foundation/delivery/` and
`.env*.local`, and did not open them.

Neither task is tagged `[Rule]`, and I agree that neither fits AGENTS.md's `[Rule]` list:
`lib/types.ts` holds types, not `can()` itself. This is not a test-only batch, so the test-first
gate does not apply.

## 1. What I ran myself

| Check | Result |
|---|---|
| `npm test` | Exit 0 (`tsc --noEmit`, then "No test files found") |
| `npm run lint` | Exit 0 |
| `npm run build` | Exit 0. Routes `/` and `/_not-found`. `AGENTS.md` and `CLAUDE.md` unchanged |
| tasks.md diff | Only T009 and T026 ticked |
| Screen check, on a scratchpad copy with no `.env` files and no `.git`. It had two temporary pages: one shows `NoAccess`, `Placeholder` and `ReloadOnRestore`, the other throws. I used curl, plus my own browser session `reviewer-b03` with auto-connect unset | Section 3. I stopped the server and the browser and deleted the copy. Nothing was added to the repo |

## 2. Task by task

**T009**: meets the task text.
- `Role`, `EmployeeStatus`, `LeaveRequestStatus` and `OnboardingOwner` match data-model.md (Enums)
  value for value.
- `SectionId` has the 8 ids from contracts/permissions.md:58-67, in the menu order of
  contracts/routes.md:11-18.
- `CurrentUser` has the 5 fields the task names (`id`, `fullName`, `role`, `status`,
  `managerId`). The contract's User (permissions.md:8-9) needs only `id`, `role` and `status`, so
  this covers it. `managerId: string | null` fits "no manager has `managerId` empty"
  (permissions.md:73).
- `ACTIONS` lists the 12 actions in permissions.md:34-45, in the same order. `Action` is built from
  that list, so the two cannot drift apart. The task asks for the array by name, so it does not
  break "types only, no logic".
- `Target` has the 5 kinds with exactly the fields in permissions.md:13-19.

**T026**: meets the task text. Each screen's text, compared word for word with the contract:

| File | Screen text | Source |
|---|---|---|
| `components/no-access.tsx` | "You don't have access to this", link "Go to Home" → `/` | routes.md:26 |
| `app/not-found.tsx` | "Page not found", link "Go to Home" → `/` | routes.md:26 |
| `components/placeholder.tsx` | No fixed text. It takes `title` and `text`, and T030 passes the words from routes.md:43-52 | routes.md:41 |
| `app/global-error.tsx` | "Something went wrong", button "Try again" | **Not in routes.md** when the batch started (see section 4). It matches T026 and research.md:123 |
| `components/reload-on-restore.tsx` | No text. It reloads when `pageshow` has `persisted === true` | research.md:134-136 |

- Every screen is built from Astryx components (`EmptyState`, `Link`, `Button`, `Heading`, `Text`,
  `VStack`), with no custom CSS. I checked the props against `npx astryx component EmptyState` and
  `npx astryx component Link`: `title`, `headingLevel`, `actions`, `isStandalone` and
  `hasUnderline` all exist.
- `app/global-error.tsx` follows the Next 16.5 docs bundled in `node_modules`
  (`next/dist/docs/app/api-reference/file-conventions/error.md:117-121` and `:163-201`):
  - It has its own `<html>` and `<body>`, and imports the global styles itself.
  - It uses `retry()`, the documented prop in this version (`reset` is the fallback).
  - It sets the tab title with React's `<title>`, because `metadata` is not supported in this file.

## 3. Screen check (my own)

| Address | HTTP | What I saw |
|---|---|---|
| `/nothing-here` | 404 | `<html lang="en">`, title "PeopleHub", a `<main>` with H1 "Page not found", and a link "Go to Home" to `/` |
| temporary page with `NoAccess` and `Placeholder` | 200 | H1 "You don't have access to this", link "Go to Home" to `/`, then H1 "People" and "The employee directory arrives in phase 2." |
| temporary page that throws | 500 | In the browser: `main`, H1 "Something went wrong", button "Try again". `lang="en"`, font Figtree (the theme font). Clicking "Try again" asked the server again: the error count in the server log went from 1 to 2, and the same screen came back, as it should |
| `ReloadOnRestore` | – | I set a marker in the page. A `pageshow` event with `persisted: false` kept the marker (no reload). A `pageshow` event with `persisted: true` cleared it (the page reloaded) |

The browser console showed two errors on the throwing page: an HTTP 500, and a minified React
error (#441), logged twice. Both come from the temporary page I made throw, once on load and once
on "Try again". They are expected.

As in the builder's check, the reload test used a made-up event, not a real Back button. T031 and
T037 cover the real case.

## 4. "Something went wrong": noted, not blocking (as the coordinator asked)

When the batch started, `contracts/routes.md` did not have the error screen's text. `_common.md`
says screen text is copied word for word from that file. The builder copied it from T026 and
research.md:123 instead, and raised the question in the report.

While I was reviewing, an uncommitted change to `contracts/routes.md` appeared. It is not the
builder's work. The log shows the question went to the planner at 23:37. It adds, at
routes.md:30-31: 'If something breaks while a page loads, the person sees "Something went wrong"
and a "Try again" button.' Both phrases match `app/global-error.tsx:18` and `:20` exactly, so no
code change is needed if that text lands. I did not review that contract change. It is not part of
this batch.

## 5. Findings

None.

## 6. Notes, no action needed

- The "Go to Home" anchors are rendered with an extra `to="/"` attribute next to `href="/"`. It
  comes from Astryx's `LinkProvider`, which passes `to` to Next's `Link`, and Next passes it on to
  the `<a>`. The README sets things up this way, and browsers ignore the attribute. If the
  `better-interface` review before merge flags it, it belongs to the T002 wiring, not this batch.
- I did not reuse the default browser session. I used a named session, `reviewer-b03`, as I
  suggested in batch 01. Another `next-server`, from a different project
  (`/home/joj/work/apply/fde/interview-starter`), is running on this laptop. I did not touch it.
