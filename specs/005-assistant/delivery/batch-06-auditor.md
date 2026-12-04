VERDICT: IN SCOPE

# Audit: 005-assistant batch 06 (T021, T022, T028-T030 ticked; T035 written, open)

2026-12-04. Branch `feature/005-assistant`, HEAD `1df4353`, uncommitted changes only. `.delivery/`
and `.env*.local` were not opened. In the delivery folders I read only the batch 06 builder report;
`d2-evidence.md` was not opened. AI answer quality is not judged here (amendment D2).

## What I ran

- `npm test` (database variables unset, key empty): 2237 passed, 1 skipped. `npm run lint`: clean.
- Compared the README's permission table with PRD §5 by script: identical. Searched the README for
  `sk-`, `postgres://`, `password` and the audience's name: no hit.
- Not run: `build`, the browser, the app, anything against the database or OpenAI. I did not compare
  the README with `.env.local` values.

## Scope and process

- Changed: `app/(app)/assistant/page.tsx`. New: its `loading.tsx` and `error.tsx`,
  `components/assistant/ask-panel.tsx`, `README.md`. No rule, guard, data, action, text or package
  change. No `[Rule]` task.
- `tasks.md`: ticks only on T021, T022, T028, T029, T030. T035 is rightly open.

## Checks

| Check | Result |
|---|---|
| Panel | As `contracts/routes.md`: box (3 rows, 500, hint), examples fill and focus without sending, "This visit" oldest first with source lines, waiting state, checks before sending, what empties the box and joins the list, "Try again" |
| Failures | A thrown error or 30 seconds with no reply shows the "isn't available" alert (`role="alert"`) |
| Safety | Plain text only; state in memory only; the panel imports no `lib/data`, `lib/auth` or `lib/assistant` |
| Page | Same guard call and `metadata`; reads no data; heading, two lines, panel |
| Loading, error | Skeleton with the hidden "Loading"; "We can't load the HR assistant." in the shape of the other sections |
| README | The 12 sections in order, 222 lines; sample users match the seed data; scope, stack and design decisions match the PRD; no audience section |

## For the coordinator (none changes the verdict)

1. **Fix one README line before T035 is ticked.** Under the walkthrough: "If the current week is
   nearly over, pick later dates and check the profile on one of those days." A reader can't do that
   in five minutes: later dates don't show Sara on leave until that day. Past dates are allowed
   (003), so say to pick days earlier in this week. Today is a Friday.
2. **Two ticks rest on no browser.** T022's "asking shows the unavailable message" was checked from
   the server's answer, not on screen. T030 is a code review: phone width, zoom, tab order, screen
   reader and contrast are open (disclosed). Put them in the walkthrough. The box error's spoken
   alert relies on Astryx and was not heard.
3. **Builder Q1 needs your ruling.** The clean-copy run needs your `.env.local` and reloads the live
   site's data. On `test:race`, `contracts/release.md` §2 says it is not run again unless leave code
   changes, while `contracts/readme.md` says to run every command of section 7. Say which.
4. The README's live URL and sign-in table are not yet checked against the live site, and its
   assistant steps work there only after 1.0.0 is deployed.
5. The example buttons still work while a question is waiting, and an answer then clears what was
   picked. Already parked.
