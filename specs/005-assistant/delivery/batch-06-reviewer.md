VERDICT: PASS

# Batch 06 review: 005-assistant T021, T022, T028, T029, T030 (T035 written, not ticked)

Reviewer: Opus 5.5, 2026-12-04. Branch `feature/005-assistant`, on top of `1df4353`. I reviewed the
uncommitted changes only:
- `components/assistant/ask-panel.tsx`;
- `app/(app)/assistant/page.tsx`, `loading.tsx` and `error.tsx`;
- `README.md`;
- the ticks in `tasks.md`.

I read them against `contracts/routes.md` ("Error screens", "HR assistant", "Action"),
`contracts/readme.md`, PRD §3, §5, §6 and §9, `lib/seed/generate.ts` and `package.json`, and the
builder report. I did not read the rest of `specs/005-assistant/delivery/` (this includes
`d2-evidence.md` and the parking lot), `.delivery/` or `.env*`. As asked, I did not judge the
quality of the AI's answers; that belongs to D2. I changed no code, and I used no browser and no
database.

## What I ran myself

| Check | Result |
|---|---|
| `npm test` with `OPENAI_API_KEY` empty | 56 files pass, 1 skipped. 2237 tests pass (no new tests; the batch names none) |
| `npm run lint` | exit 0 |
| The surface test's check 7 now reads the real `page.tsx` and `ask-panel.tsx` | green: no `dangerouslySetInnerHTML` |
| `README.md` searched for `sk-`, `postgres://` and `password` | no hit. 222 lines |
| `npm run build`, `measure`, the clean-copy run | Not re-run by me (shared `.next` and database). The builder reports build passes and lists `/assistant` |

## The panel (T021): `components/assistant/ask-panel.tsx`

I checked it against every line of "HR assistant", "Messages" and "States":

| Contract | As built |
|---|---|
| A text area of 3 rows, `maxLength` 500, with the label and hint; Enter adds a line | Astryx `TextArea`, `rows={3}`, `maxLength={QUESTION_MAX}`, the label and description from `text.ts`. Only the button submits the form |
| "Ask"; while waiting it is disabled, reads "Asking…", and the box stays readable | `isDisabled={isWaiting}` (Astryx uses `aria-disabled`, so it keeps focus); the label swaps; the box is `isReadOnly` |
| "Looking that up…" with `role="status"` | The `role="status"` wrapper is always on the page, and the text appears inside it, so it is announced |
| "This visit" above the form, from the first question, oldest first; "You asked:", the question, then the reply with line breaks kept, and the source line in the secondary style | Yes. The list is an `ol` inside an `aria-live="polite"` region that is always on the page. `pre-wrap` and `overflow-wrap: anywhere` are on the question and the reply |
| The three examples fill the box and move focus to it, without sending | `pickExample`: sets the text, clears the box's error, and focuses the box |
| `empty` and `too_long` checked with `checkQuestion` before sending | Yes. The error goes on the box, and focus goes back to the box |
| `unavailable` in an alert under the form, with "Try again"; `no_access` in the alert | An Astryx `Banner` with `role="alert"`. "Try again" only for `unavailable` |
| A thrown error, or no reply in 30 s → `unavailable` | `replyInTime` resolves `unavailable` on a rejection or after 30 000 ms, and clears its timer. A late reply is then ignored |
| The box is emptied and focused after an answer or a fixed reply. The question stays after `unavailable`, `limited`, `empty`, `too_long` and `no_access` | Yes |
| `limited` joins the list as the reply; `unavailable` does not | Yes |
| "Try again" sends the text in the box again | `sendAgain` focuses the box (the alert is about to go), then calls `send()` |
| The state lives only in the component: no storage, cookie or address; never HTML | Only `useState` and `useRef`. No `localStorage`, cookie, router or `dangerouslySetInnerHTML` |
| Imports | `text.ts` and `lib/domain/assistant` only, with no `lib/data`, `lib/auth` or `lib/assistant`. The action comes in as the `ask` prop |

**The box's error and `role="alert"`.** Astryx's `FieldStatus` does not put `role="alert"` on
the message. It says so in its source: it speaks errors through a live region that is always
there and assertive. That region gives the same announcement, and it also works the first time
the message appears. The message is tied to the box (`aria-describedby`, `aria-invalid`). I
accept the builder's reading. A second `role="alert"` would make the error be read twice.

The form uses a plain `<form>` and two plain `div`s, for the live region and the line breaks. Ten
other components in the repo use a plain `<form>`, so this is how the repo already works.

## The page, loading and error screens (T022)

- **`page.tsx`**:
  - keeps `authorize('section.view', …)`, `<NoAccess />` and the `metadata` export, so the tab
    still reads "HR assistant · PeopleHub";
  - shows heading 1, the intro, and the second line as `type="supporting"`, then
    `<AskPanel ask={askAction} />`;
  - reads no data. The placeholder import is gone, and `SECTIONS` is unchanged.
- **`error.tsx`** has the same shape as `my-leave/error.tsx`, line for line: props `error` and
  `retry`, an `EmptyState` with "We can't load the HR assistant.", and "Try again", taken from
  `COMMON_TEXT` through `tryAgain`. There is no second `error.tsx`, as the contract says.
- **`loading.tsx`** has a hidden "Loading" status and skeletons shaped like the heading, the two
  lines, the label, the box and the button.
- **The width is 560 px**, the same as the forms. This was T030's change from 720 px. The page and
  the skeleton match.
- **The "done when" check** ("asking shows the `unavailable` message") was checked at the server:
  `askAction` gives `{"status":"unavailable"}` with no key, and `invalid` for blanks. It was not
  seen on screen. F2.
- **The builder's six posts to the wrong action id** (`switchUser`) only clear that request's
  sign-in cookie, and write nothing. They are harmless.

## T028, T029, T030

- **T028** changed no file. The builder confirms `ADDRESSES` comes from `SECTIONS`, so
  `/assistant` is loaded for all six users. On the laptop it took a median of 403 ms. These are
  local times, a report only; SC-017 is judged live in T040.
- **T029** changed no text. My batch 01 check, every string word for word against the contract,
  still holds. The FR-022 and FR-028 sentences are unchanged.
- **T030** made three fixes, and none changes text or behaviour:
  - the example buttons wrap their text instead of cutting it off;
  - "This visit" is an ordered list;
  - the page is 560 px wide.

  The review was done from the code only. The rendered checks the task names are still open: the
  page at phone width and 200% zoom, the tab order, a screen reader, and contrast. F2.

## The README (T035, left unticked, correctly)

I checked it section by section against `contracts/readme.md`. **All 12 sections are there, in
the contract's order.**
- **The facts are right**:
  - **Sections 1 and 3**: the PRD §1 summary, and the PRD §3 cut list (four modules, with their
    reasons and the "never stored" line).
  - **Section 4**: six sign-in users. Their names, roles and notes match `lib/seed/generate.ts`.
    Sara Khan and Kabir Das are on Arjun's team, Vikram has no manager, and Meera has 12 direct
    reports.
  - **Section 5**: the walkthrough is PRD §9.
  - **Section 8**: **the PRD §5 table, cell for cell.**
  - **Section 10**: the four design decisions of PRD §6.
  - **Section 9**: the assistant is described as built: `gpt-4.1-mini`, 20 an hour, the source
    line written by PeopleHub, and who is asking never sent.
- **The commands** are all in `package.json`: `npm ci` and the `dev`, `db:migrate`, `db:seed`,
  `test`, `lint`, `build`, `db:check` and `test:race` scripts.
- **Settings** are given by name only, with `OPENAI_API_KEY` marked optional. No secret, no
  audience names, no badges or screenshots.
- **One addition** is sound: a bold warning that the seed replaces every row in the database
  it points at.
- **Still open, as the builder says** (builder Q1, for the coordinator):
  - the clean-copy run from section 6, with its timing (SC-016);
  - `npm run test:race`;
  - checking the URL and the sign-in table against the live site.

  The live site still runs 0.4.0, so the assistant steps in the README only work there after
  1.0.0.

## Findings

No HIGH or MEDIUM findings.

| ID | Severity | Where | Finding | What to do |
|---|---|---|---|---|
| F1 | LOW (the builder parked it) | `ask-panel.tsx`, the example buttons | The examples stay active while a question is waiting, but the box is read-only. Picking one then changes the box under the question being asked. If that question ends in `unavailable` or `limited`, the box holds the example, not the question. "Try again" then sends the example. This goes against "the question stays in the box after `unavailable`" | Add `isDisabled={isWaiting}` to the example buttons (one prop, no text change). Do it before the walkthrough, or record it as accepted |
| F2 | LOW (to finish in the walkthrough) | T022, T030 | Ticked on server and code checks alone. Nobody has yet seen on screen: the `unavailable` alert after a click; the 30-second give-up; the page at 320 px and 200% zoom; the tab order (box, "Ask", the examples, "Try again"); a screen reader on the reply, "Looking that up…" and the box's error; contrast | Cover each of these in the browser walkthrough before `release/1.0.0`, as 004's T043 did |
| F3 | LOW (process, for the coordinator) | T035 | Still to do: the clean-copy run with its timing, `test:race`, and the live check of the URL and the sign-in table. Each needs the shared database, or 1.0.0 on the live site | The coordinator answers the builder's Q1. Tick T035 only after those checks |
| F4 | NIT | `README.md` §2 | The HR assistant has one bullet under "What it does". The contract says "a short paragraph or 2 to 4 bullets". §9 covers it in full | Optional: add "Every answer names its source." as a second bullet |

## Note for the coordinator

The ticked tasks are sound and ready to commit. F1 is a one-prop fix, and worth doing before the
walkthrough. The quality of the AI's answers is out of scope here, as you asked, and stays with
D2.
