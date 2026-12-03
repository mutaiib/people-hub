# Batch 15: builder report (T047, T048, T049)

Date: 2026-12-04. All three are run and ticked. Nothing committed. `npm test`, lint, build and
`db:check` pass. The database holds 150 people again.

**One thing needs the planner:** the T049 review verdict is **Block** on one wording finding
(section 5, row 1). The fix changes screen text in `contracts/routes.md`, so I did not make it.
Untick T049 if you want it open until that is decided.

## 1. Tasks

No `[Rule]` tasks, so no Opus subagent. No rule code, `can()`, guard or session code changed.

| Task | State |
|---|---|
| T047 | Done, ticked |
| T048 | Done, ticked. No screen text changed |
| T049 | Done, ticked. Four fixes; open items need new screen text or an owner or planner call |

## 2. Files changed (`git status --short -uall`)

```
 M app/not-found.tsx                        T049
 M app/sign-in/error.tsx                    T049
 M app/sign-in/loading.tsx                  T049
 M app/sign-in/page.tsx                     T049
 M components/shell/switch-user-button.tsx  T049
 M components/sign-in/sign-in-entry.tsx     T049
 M specs/001-foundation/tasks.md            three ticks
?? scripts/measure.ts                       T047
?? specs/001-foundation/delivery/batch-15-builder.md
```
`specs/001-foundation/delivery/log.md` is also modified, not by me.

## 3. Test output (final run)

```
 Test Files  14 passed (14)
      Tests  422 passed (422)
```
`npm run lint`: exit 0. `npm run build`: passed (run after the last code change).
`npm run db:check`: 14 PASS, 0 FAIL, exit 0. No test file was added: the tasks name none.

## 4. T047: speed at 500 people (production build on the laptop)

`npm run db:seed -- --size 500` (500 employees, checksum
`51bd2d5f99458e453a9d61804f1e43037b7b42444b246de5013b9dee2bd4ad8f`), `npm run build && npm start`,
`npm run measure`:

```
Measuring http://localhost:3000: 11 addresses, 6 users, 5 loads each.
Address               Median   Slowest
/sign-in              202 ms    609 ms
/api/status           199 ms    705 ms
/                     402 ms   1027 ms
/people               409 ms    618 ms
/my-leave             410 ms   1021 ms
/approvals            414 ms    619 ms
/leave-settings       409 ms   1020 ms
/onboarding           405 ms   1006 ms
/activity-log         411 ms    717 ms
/assistant            414 ms   1229 ms
/no-such-page         409 ms    825 ms
PASS: every load took less than 2 seconds.
```
Exit 0. SC-006 holds locally. The measure ran before the T049 screen fixes and was not repeated.

| Extra check | Result |
|---|---|
| Wrong `SESSION_SECRET` | stops: "SESSION_SECRET does not match the site's secret.", exit 1 |
| `--url` with nothing listening | "fetch failed (connect ECONNREFUSED ...)" |
| Reseed 150 (`npm run db:seed`) | exit 0, 150 employees, checksum `d3f20e36...f029`, same as batch 14 |

Choices where the task text is silent:
- "anything else" in the route map is measured as `/no-such-page`.
- All 11 addresses are loaded for each of the six users, so each row covers 30 loads.
- The run also stops with exit 1 if an address answers with anything but 200 (404 for the unknown
  address). A fast error page would otherwise count as a pass.
- A request that does not answer within 30 seconds stops the run.

## 5. T049: interface review

**Scope:** sign-in page, shell, placeholder pages, "no access", "Page not found", and their
loading, empty and error states. Next.js 16, Astryx, Tailwind for layout only. Project docs read:
`AGENTS.md`, `CLAUDE.md`, `contracts/routes.md`.

| Domain | Evidence | Result |
|---|---|---|
| Accessibility | accessibility tree, keyboard walk, 320px | findings below |
| Layout | 1280px and 320px, loading shape | 1 finding, fixed |
| Writing | every screen string against the contract | findings below |
| Typography | rendered sizes, 24px down to 12px | Clear |
| Colors | contrast measured from rendered colours | Clear: lowest 7.66:1 light, 6.43:1 dark |
| UI polish | focus, waiting, skeletons, reduced-motion rule in Astryx | 1 finding, fixed |

### Findings

| # | Severity | Where | Before | After | State |
|---|---|---|---|---|---|
| 1 | HIGH | `app/sign-in/page.tsx` | "That person can't sign in." names no next step | Suggested: "That person can't sign in. Choose someone else." | **Open: planner** (contract text) |
| 2 | MEDIUM | `app/layout.tsx:6` | Every page's tab title is "PeopleHub" (WCAG 2.4.2) | Suggested: "<page heading> · PeopleHub", for example "People · PeopleHub" | **Open: planner** (new text) |
| 3 | MEDIUM | `components/shell/shell.tsx` | Narrow windows (seen at 320px) put name, role, menu and "Switch user" behind a menu button. FR-006 says every signed-in page shows them | Keep Astryx's mobile menu, or say in the spec that desktop width is meant | **Open: planner/owner** |
| 4 | MEDIUM | `app/not-found.tsx` | A second "main" area nested inside the shell's | Removed `as="main"` | Fixed |
| 5 | MEDIUM | `app/sign-in/page.tsx`, `app/sign-in/error.tsx` | The two sign-in errors were not marked as alerts | `role="alert"` on both banners | Fixed |
| 6 | MEDIUM | `sign-in-entry.tsx`, `switch-user-button.tsx` | No sign of waiting after a click | Astryx `isLoading` while the form is sent. Both files are now browser components | Fixed |
| 7 | LOW | `components/sign-in/sign-in-entry.tsx` | The line under each button was not tied to it | `aria-describedby` | Fixed |
| 8 | LOW | `app/sign-in/loading.tsx` | Skeleton bars did not match the page (narrow buttons, wide notes) | Full-width button bars, short note bars | Fixed |
| 9 | LOW | both `loading.tsx` files | A screen reader hears nothing while a page loads (skeletons are hidden from it) | Needs a text such as "Loading" | **Open: planner** (new text) |
| 10 | LOW | error screens | After "Try again" fails again, focus drops to the top and nothing visibly changes | None proposed in this batch | Open |

**Verdict: Block** (row 1). The six sample people are listed right under that message, so a user
can recover, but the message does not say so.

### Verification (browser session `builder`, auto-connect unset, production build)

| Check | Result |
|---|---|
| Tab through sign-in and the shell | order follows the screen; 2px focus outline on every stop; "Skip to content" comes first |
| Sign in with Enter | works |
| 320px: sign-in, Home, People, no access | no sideways scrolling |
| Mobile menu | Enter opens it, focus moves inside, Escape returns focus to the button, a link closes it |
| Dark mode (second session `builder-dark`): sign-in, Home, no access | contrast passes |
| Sign-in with unreachable data (second server, wrong address for that process only) | contract text and "Try again"; the button asks the server again |
| Signed-in page with unreachable data | "Something went wrong" and "Try again"; the button asks again |
| After fixes: alert role, six descriptions, waiting spinner (request held back), one main area, sign-in and Switch user | pass, no console errors |
| Sign-in loading skeleton (streamed page with scripts removed) | matches the list shape |
| Astryx components only | pass (plus the hidden form field) |

**Not verified:**
- The empty sign-in list ("No sample users yet..."): it needs an empty database. Read in code only.
- The signed-in loading skeleton: read in code only.
- A real screen reader, and 200% browser zoom (320px width was used instead).
- Dark mode on the error screens and "Page not found".
- The automated audit (`lighthouse`) and `emulate` fail in this `chrome-devtools-axi` version.
  Contrast was computed by a script in the page instead.

## 6. T048: plain-language pass

Every screen string in `contracts/routes.md` is in the code word for word (checked by script).
All sentences are short, active and in everyday words. No change made.

Wording the planner may want to change (contract first):
1. "That person can't sign in." → "That person can't sign in. Choose someone else." (row 1 above).
2. The placeholder lines say "phase 2" to "phase 5". HR users do not know build phases. FR-008
   asks for the phase, so this needs a spec change if you agree. I would leave it for the demo.

Text on screen or read aloud that the contract does not name:
- From Astryx: "Skip to content", "Side navigation", "Navigation", "Mobile navigation",
  "Open navigation", "Close navigation", and "Loading" on a waiting button (new with fix 6).
- From the sample data, outside `app/` and `components/`: the six labels under the sign-in buttons.
  Priya's label is "HR Admin", which repeats her button.

## 7. Questions
1. Row 1: approve the new wording, or accept the message as it is?
2. Rows 2, 3 and 9: add the text or the note to the contract or spec, or leave for phase 1?

## 8. Deviations from the task text
- T048: none. T047: none (choices listed in section 4).
- T049: findings that need new screen text are listed, not fixed, as the batch brief says.

## 9. Parking-lot ideas added
None.

## 10. Fix round 1

Date: 2026-12-04. Both asked changes are made. **The browser check for (1) fails: a signed-in
unknown address now has two main landmarks, one inside the other.** I changed nothing more.
Nothing committed.

### Changes
| # | File | Change |
|---|---|---|
| 1 | `app/not-found.tsx` | `as="main"` is back on the `VStack`; the new comment is deleted. The file now matches the last commit |
| 3 | `scripts/measure.ts` | The time zone string and `todayInZone` are gone. The ids come from a fixed date, `2026-01-01`; they do not depend on it. `lib/config.ts` was not used: it is server-only, so a script cannot import it |

### Checks
`npm test`: 14 files, 422 tests passed. `npm run lint`: clean. `npm run build`: compiled.
`npm run measure` (150 people): all 11 addresses under 2 seconds, slowest 820 ms, exit 0.

### Main landmarks (production build, browser session `builder`, auto-connect unset)
| Case | `<main>` | `[role=main]` | Landmarks | Shell shown | Result |
|---|---|---|---|---|---|
| Signed out, `/no-such-page` (lands on `/sign-in`) | 1 | 0 | 1 | no | pass |
| Sara signed in, `/no-such-page` typed, **with** `as="main"` (now) | 1 | 1 | **2, nested** | yes: menu, "Sara Khan", "Switch user" | **fail** |
| Sara signed in, unknown address, **without** `as="main"` (earlier, section 5) | 0 | 1 | 1 | yes | passed |

Accessibility tree now: `navigation "Side navigation"`, then `main` > `main` >
`heading "Page not found"`. No console errors. Screenshot:
`/tmp/claude-1000/s/463199613113/scratchpad/notfound-round1.png`.

### Reviewer finding 1 does not match the running app
The finding says "Page not found" replaces the shell, so removing `as="main"` left no main area.
In this app the shell stays. Its main area is an element with `role="main"`, not a `<main>` tag,
so a count of `<main>` tags alone reads 0 after the removal. I did not test why the reviewer's
throwaway app behaved differently.

The same applies to the reviewer's "out of the diff" note: the signed-in page does show name,
role, menu and "Switch user".

### Question for the coordinator
Should `app/not-found.tsx` go back to my round 0 version (no `as="main"`)? That gave exactly one
main landmark. The comment there was accurate. I recommend it.

### Deviations
None from the fix-round instructions. The confirmation asked for in (1) did not hold for the
signed-in case, as above. `tasks.md` changed on disk during this round; I did not edit it.
Section 5, row 4 describes the round 0 change, which is now undone.

## 11. Round 1b

Date: 2026-12-04. Done as the coordinator ruled. Nothing committed.

- `app/not-found.tsx`: back to the round 0 version (no `as="main"`, with the comment).
- `scripts/measure.ts`: the round 1 change is kept.
- `npm test`: 14 files, 422 tests passed. `npm run lint`: clean. `npm run build`: compiled.

Landmark check (production build, browser session `builder`, auto-connect unset):

| Case | `<main>` | `[role=main]` | Landmarks | Nested | Heading inside it | Shell | Result |
|---|---|---|---|---|---|---|---|
| Signed out, `/no-such-page` (lands on `/sign-in`) | 1 | 0 | 1 | no | "Sign in to PeopleHub" | no | pass |
| Sara signed in, `/no-such-page` | 0 | 1 | 1 | no | "Page not found" | yes: menu, "Sara Khan", "Switch user" | pass |

The accessibility tree for the signed-in page has one `main`, holding "Page not found" and
"Go to Home". No console errors. The server and browser are stopped.

Questions: none. Deviations: none.
