# Batch 06, builder report (005-assistant)

Tasks: T021, T022, T028, T029, T030, T035. Run on Sonnet. None of them is `[Rule]`, so no Opus
subagent was used. No commit. OpenAI was not called. The key's value was never read or printed.
No browser was used.

## 1. Tasks

| Task | State | Note |
|---|---|---|
| T021 panel | done, ticked | `components/assistant/ask-panel.tsx` |
| T022 page, loading, error, tab title | done, ticked | See "What was not seen" |
| T028 measure check | done, ticked | No file changed |
| T029 plain-language pass | done, ticked | No text changed |
| T030 UI review | done, ticked | Code review only; 3 fixes |
| T035 README | **written, not ticked** | The clean-copy sign-in run and `npm run test:race` need the coordinator (Q1) |

## 2. Files changed (`git status --short`)

```text
 M app/(app)/assistant/page.tsx
 M specs/005-assistant/delivery/log.md          (changed before this batch, not by me)
 M specs/005-assistant/delivery/parking-lot.md
 M specs/005-assistant/tasks.md                 (5 ticks)
?? README.md
?? app/(app)/assistant/error.tsx
?? app/(app)/assistant/loading.tsx
?? components/assistant/ask-panel.tsx
?? specs/005-assistant/delivery/batch-06-builder.md
```

## 3. Tests

```text
npm test      Test Files 56 passed | 1 skipped (57); Tests 2237 passed | 1 skipped (2238)
npm run lint  no errors
npm run build passes; /assistant is in the route list
```

No new tests: the batch names none. Lint failed once during T021 (a function named `useExample`
looked like a React hook). I renamed it `pickExample`.

## T022: checked without a browser

The local app (`npm start`) ran with `OPENAI_API_KEY` set to empty in the shell. I first confirmed
that Next.js's env loader leaves an empty value empty. With a signed session for Sara:

- `GET /assistant` → 200, tab title "HR assistant · PeopleHub", heading, box label, hint and
  examples present, no "This visit".
- Posting `askAction` with a question → `{"status":"unavailable"}`.
- Posting it with blanks → `{"status":"invalid","text":"Type a question first."}`.

**What was not seen**: the panel drawing the "isn't available" alert after a click. That needs a
browser. Please look at it in your screen check.

Two side notes. My first posts picked the wrong action id (`switchUser`), 6 posts in all; that
action only clears the sign-in cookie of the request and writes nothing. One
`CONNECT_TIMEOUT` to the Supabase pooler showed once in the local server log; the posts after it
answered.

## T028: measure

Read `scripts/measure.ts`: `ADDRESSES` is built from `SECTIONS`, so `/assistant` is loaded for all
six users, and the script only reads pages. Local run, data as loaded (no reseed):

- `/assistant`: median 403 ms, slowest 717 ms.
- Slowest address: `/people/<own id>`, median 2151 ms, slowest 3788 ms.
- The script printed FAIL (2 seconds or more) for `/`, `/people?q=an`, one profile,
  `/my-leave?year=2027`, `/people/<own id>` and `/people/<Sara's id>/leave`. Local times are a
  report only; SC-017 is judged live in T040.

## T029: plain language

Every string in `components/assistant/text.ts` checked: no sentence over 25 words, no jargon, no
audience product names or sales terms. FR-022 and FR-028 sentences unchanged. No edit.

## T030: UI review (`better-interface`)

Scope: `/assistant` (page, panel, loading, error). Stack: Next.js, Astryx. Read `AGENTS.md` and
the routes contract. All six domain skills loaded.

| Domain | Result |
|---|---|
| Accessibility | 1 finding, fixed. Else clear from code |
| Layout | 1 finding, fixed |
| Writing | Clear (text is fixed by the contract) |
| Typography | 1 finding, fixed |
| Colors | Theme tokens only; contrast **not measured** |
| UI polish | Clear: no custom motion or surfaces |

| Severity | Domain | Location | Before | After | Why |
|---|---|---|---|---|---|
| HIGH | Layout | `ask-panel.tsx`, example buttons | Astryx `Button` is one line and cuts a long label with "…" on a narrow screen | The button's height is `auto` and its text wraps (a small `style` on the Astryx button) | Content clipped at 320px |
| MEDIUM | Accessibility | `ask-panel.tsx`, "This visit" | Questions and replies were plain blocks | An ordered list (`VStack as="ol"` / `"li"`) | The list is a list to a screen reader too |
| MEDIUM | Typography | `page.tsx`, `loading.tsx` | 720px column, about 95 characters a line | 560px, as the forms use | Long answers are easier to read |

From code: the button uses `aria-disabled`, so it keeps focus while waiting; "Try again" moves
focus to the box before the alert goes; the box's error is tied to the box
(`aria-describedby`, `aria-invalid`) and the box gets focus; the `aria-live` and `role="status"`
regions are always on the page; long words wrap (`overflow-wrap: anywhere`); no motion added.

**Not verified** (no browser): the rendered page at 320px and 200% zoom, tab order, what a screen
reader says, contrast. Verdict: **Approve** for what was inspected in code, with those open.

The box's error: Astryx draws it under the box and speaks it through its own `role="alert"`
announcer. The visible message element itself carries no `role` attribute. I took this as meeting
"the box's error (`role="alert"`)". A second alert element would read the error twice.

## T035: README

`README.md`, 222 lines, 12 sections in
the contract's order. Live URL `https://peoplehub-w1m5.onrender.com`, taken from the earlier
phases' delivery logs; the 005 log has no URL line (T004 is open).

Checks done:

| Check | Result |
|---|---|
| Search for `sk-`, `postgres://`, `password` | no hit |
| Search for any value in `.env.local` (compared in a script that prints names only) | no hit, 5 names |
| PRD §5 table against the PRD | same, cell for cell |
| Clean copy in the scratch folder (tracked and new files, no `.env.local`): `npm ci` | pass, 6 s |
| Clean copy: `npm test`, `npm run lint`, `npm run build` | pass (2237 tests, 1 skipped) |
| `npm run db:check` (this folder; one rolled-back transaction) | every line PASS |
| `npm run test:race` | **not run** (writes to the shared database and reseeds it) |
| Clean copy: copy `.env.local`, `db:migrate`, `db:seed`, `dev`, sign-in page, time it | **not run** (Q1) |
| Sign-in table against the live site | **not checked live**; taken from `lib/seed/generate.ts` and 001 data-model |

Also note: the live site still runs 0.4.0, so the README's assistant steps work there only after
the 1.0.0 release.

## 4. Questions (none blocks other work)

- **Q1.** T035's clean-copy run needs your `.env.local` in the clean copy and runs
  `db:migrate` and `db:seed` against the one database that serves the live site. May it run now,
  or will you supply the file and say when? `npm run test:race` (section 7 of the README) also
  reseeds it: run it, or leave it out of the "run every command" check?

## 5. Deviations from the task text

- T022 "asking shows the `unavailable` message": checked at the server (the action's answer), not
  on screen, because this batch had no browser walkthrough.
- T030: reviewed from code only, for the same reason.
- T035: not finished; see the table above. Left unticked.
- Choices the contract does not spell out, for the reviewer: the box is read-only while waiting
  ("the box stays readable"); an invalid question puts focus back on the box; picking an example
  clears the box's error.

## 6. Parking lot

One line added: the example buttons still work while a question is waiting.
