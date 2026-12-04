VERDICT: IN SCOPE

# Batch 15: auditor report (T047, T048, T049)

Uncommitted changes only. Scope and process, not code quality. No tests, build or measure run by me.

## Out of scope items
None.

## Trace of every change

| File:line | Change | Task |
|---|---|---|
| scripts/measure.ts:1-93 (new) | Speed script: `--url` with the localhost default, six users, `signSession` cookie, ids from `generateCompany({ size: 150 })`, secret from `SESSION_SECRET`, wrong-secret stop, five loads, median and slowest, exit 1 at 2 s or more. Posts no form, writes nothing | T047 |
| app/not-found.tsx:5, :8 | Comment; `as="main"` removed | T049 |
| app/sign-in/error.tsx:14 | `role="alert"` | T049 |
| app/sign-in/loading.tsx:12-13 | Skeleton sizes | T049 (loading states) |
| app/sign-in/page.tsx:20-22 | `role="alert"`, line re-wrapped | T049 |
| components/shell/switch-user-button.tsx:1, :3, :10-19 | `"use client"`, local `Submit`, waiting state | T049 |
| components/sign-in/sign-in-entry.tsx:1, :3, :16, :21-24, :33-37 | `"use client"`, local `Submit`, waiting state, `aria-describedby` | T049 |
| specs/001-foundation/tasks.md:171-173 | Three ticks, no other text changed | T047, T048, T049 |

T048 changed no file.

## Extras inside T047 (not in the task text; judged part of the script, builder declared them)
- scripts/measure.ts:13, :25: a request is dropped after 30 s.
- scripts/measure.ts:37-41: the run stops on any answer other than 200 (404 for the unknown address).
- scripts/measure.ts:16-17: "anything else" in the route map is measured as `/no-such-page`.
- scripts/measure.ts:90: the network cause is added to the error message.

None adds a route, export, dependency or screen text.

## Screen text against contracts/routes.md
No written string is added or changed in the diff. Strings on touched lines or files match word for word:

| String | Code | routes.md |
|---|---|---|
| "That person can't sign in." | app/sign-in/page.tsx:21 | :60 |
| "We can't load the sample users. Try again." | app/sign-in/error.tsx:15 | :76 |
| "Try again" | app/sign-in/error.tsx:16 | :31 |
| "Sign in to PeopleHub" | app/sign-in/page.tsx:18, error.tsx:11 | :72 |
| "This is a demo. Everyone here is made up, and all data is sample data." | app/sign-in/page.tsx:19 | :73 |
| "Sign in as <first name>, <role>" | components/sign-in/sign-in-entry.tsx:22 | :75 |
| "Switch user" | components/shell/switch-user-button.tsx:18 | :39, :61 |
| "Page not found" | app/not-found.tsx:10 | :19, :26 |

Note, not a finding: `isLoading` (switch-user-button.tsx:18, sign-in-entry.tsx:36) makes the Astryx
button announce its own "Loading". It is library text, not in routes.md. The builder declared it.
Worth including in the contract amendment with the other "Loading" text.

## Process

| Check | Result |
|---|---|
| Ticks match the batch | Yes: T047, T048, T049 only. T050 on stay open |
| Spec, plan, contract edits | None |
| Dependencies | package.json and package-lock.json unchanged. The `measure` script entry already existed (T003) |
| New exports, routes, tables, columns | None |
| Commits | None: HEAD is still c1f3cd7 |
| `NEXT_PUBLIC_*` | None in app, components, scripts, lib |
| Later phase or later task | None in the diff |

T049 is ticked while some of its findings are still open. Per the batch brief, the coordinator has
decided them and they follow after a contract amendment; not judged here.

## Disclosure
One of my diff commands also printed the uncommitted change to specs/001-foundation/delivery/log.md,
which the brief told me to ignore. It played no part in the verdict. I opened no `.env*.local` file.
