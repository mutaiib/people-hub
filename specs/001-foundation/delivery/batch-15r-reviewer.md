VERDICT: PASS

# Batch 15r: reviewer report (fix round 1 of batch 15: T049 not-found landmark, T047 time zone)

Date: 2026-12-04. Reviewer on Opus. I looked only at uncommitted changes. I used
`batch-15-builder.md` sections 10 and 11 as the builder report. I did not open `.delivery/`, other
delivery files or `.env*.local`.

This is not a test-only batch, and it has no `[Rule]` task.

## Correction to my batch 15 report

**Finding 1 in `batch-15-reviewer.md` was wrong. I withdraw it, and the "out of the diff" note
about the shell missing on "Page not found".** In the running app, "Page not found" is drawn inside
the shell. The shell's main area is a `div` with `role="main"`, not a `<main>` tag. With the
round 0 change (no `as="main"`), the page has exactly one main landmark. Putting `as="main"` back
(round 1) gave two, one inside the other, as the builder found. My throwaway app did not match the
real one. Its first HTML was the Next error page (`<html id="__next_error__">`), and its shell used
a `<main>` tag, so it was not a fair copy. I did not test further why it behaved differently. The
running app is what counts.

## Check in the running app

`npm run build` passed. `npm start` ran on port 3000 against the project database, reading only.
I used my own browser session (`CHROME_DEVTOOLS_AXI_SESSION=reviewer`, auto-connect unset). I
signed in by clicking "Sign in as Sara, Employee", which went to `/` (heading "Home").

| Case | `<main>` tags | `[role=main]` | Main landmarks (both together) | Nested | Heading inside it | Shell shown | Result |
|---|---|---|---|---|---|---|---|
| Signed out, `/no-such-page` (sent to `/sign-in`) | 1 | 0 | 1 | no | "Sign in to PeopleHub" | no (correct) | pass |
| Sara signed in, `/no-such-page` (full page load) | 0 | 1 (`div`) | 1 | no | "Page not found" | yes | pass |

Accessibility tree for the signed-in case: "Skip to content" (pointing to
`#astryx-app-shell-main`), then `navigation "Side navigation"` holding "PeopleHub", Home, People,
My leave, HR assistant, "Sara Khan", "Employee" and the "Switch user" button. Then one `main` holding
`heading "Page not found"` (level 1) and the link "Go to Home". This matches the route map: an
Employee sees those four sections, and the shell shows the name, role, menu and "Switch user"
(FR-006).

I stopped the server and my browser session afterwards.

## The diff for this round

| File | Now | Result |
|---|---|---|
| `app/not-found.tsx` | Round 0 version: `VStack` without `as="main"`, with the comment "Shown inside the shell, which already has the page's one 'main' area." | Correct, and the comment is true (see above) |
| `scripts/measure.ts:60` | `generateCompany({ size: 150, today: "2026-01-01" })`. The `"Asia/Kolkata"` string and the `todayInZone` import are gone | Closes my batch 15 finding 3. In batch 15, I checked that the six ids do not depend on the date or the size. `lib/config.ts` starts with `import "server-only"`, so a script cannot import it, as the builder said. The fixed date is the right choice |

## My other batch 15 findings

- **Finding 2 (Astryx's "Loading" text not in the contract):** closed. The amended
  `contracts/routes.md` ("Loading, and text the design system supplies") now allows it.
- **Finding 3 (time zone):** closed, see above.

## Tests

| Check | Result |
|---|---|
| `npm test` (`tsc --noEmit && vitest run`) | 14 files, 422 tests passed |
| `npm run lint` | exit 0 |
| `npm run build` | passed |

## Notes, not findings

- The changes to `contracts/routes.md`, `spec.md` and `tasks.md` (new T049a) are the planner's
  amendment, not this round's work, so I did not judge them here.
- Until T049a is done, the code does not match the amended contract in two places. The sign-in
  refusal still reads "That person can't sign in." (the contract now adds "Choose someone else.").
  The tab title is still "PeopleHub" (I saw it on `/no-such-page`). This is expected, and T049a is
  open.

## Files I wrote

This report only. Nothing else in the repo changed. `git status` shows only the files that were
there before I started.
