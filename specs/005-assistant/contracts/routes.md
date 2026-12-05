# Contract: Route and screen text for the HR assistant (Phase 5)

The one address phase 5 changes, who may open it, and the exact words on screen. Copy the text
word for word. Everything in the route contracts of 001 to 004 still holds: the shell, "You don't
have access to this", "Page not found", "Something went wrong" and `Cache-Control: no-store`.

Words in `<angle brackets>` are filled in.

## Address

| Address | What it is | Who may open it | Guard calls |
|---|---|---|---|
| `/assistant` | HR assistant (replaces the placeholder) | Any signed-in person | `authorize('section.view', assistant)` |

- The guard refuses → "You don't have access to this" (`<NoAccess />`).
- The menu entry doesn't change. Its phase text in `SECTIONS` stays but is no longer shown.
- The page reads no data. It renders `<AskPanel />` and nothing else under the heading.

## Browser tab title

001's rule holds (`specs/001-foundation/contracts/routes.md`, "Browser tab titles"): a page's tab
title is its heading, then " · PeopleHub". As built, the placeholder page already exports
`metadata = { title: section.label }`, which gives "HR assistant · PeopleHub". Keep that export
as it is. No new words, and no `generateMetadata`: the address has no id.

## Error screens

Next.js shows the nearest `error.tsx` above a page (002 T068).

| Address | Its `error.tsx` | Text |
|---|---|---|
| `/assistant` | its own, `app/(app)/assistant/error.tsx` | "We can't load the HR assistant." |

- It is a `"use client"` file in the shape of `app/(app)/my-leave/error.tsx`. Its props are
  `error` and `retry`. "Try again" is `COMMON_TEXT.tryAgain` from `components/people/text.ts`.
- `/assistant` has no page below it: no form page, no confirm page, no `[id]` page. So phase 5
  needs no file like `app/(app)/people/new/error.tsx`.
- A question that fails never reaches this screen. The panel calls `askAction` itself and
  catches what it throws, so the person sees the `unavailable` message and keeps their question.
  `error.tsx` shows only if the page itself fails to load.

## HR assistant: `/assistant`

Module 006 changed this screen. A suggested question is sent at once, and the question shows
while the answer is worked out (006 spec, Story 11, check 7). Links to Apply for leave and My
leave show under a balance or leave answer, outside its text (Story 10, check 12). Some words
changed too, such as "Try asking" for "Examples". `components/assistant/text.ts` holds the
current words. The fixed replies, messages and rules below still hold.

- Heading 1: "HR assistant"
- Intro, under the heading: "Ask about your leave balances, company holidays and the leave
  policy."
- Second line, in the secondary text style: "It can only see your own balances, and it can't
  change anything. Each question is answered on its own, so ask the whole question each time."
- The form:
  - Label of the box: "Your question"
  - Hint under the box: "Up to 500 characters."
  - Button: "Ask"
  - The box is a text area of 3 rows with `maxLength` 500. Enter adds a line; the button sends.
- Under the form, the heading 2 "Examples" and three buttons, each of which puts its text in the
  box and moves focus to the box. It does not send.
  1. "How many sick days do I have left?"
  2. "Is 26 January a holiday?"
  3. "Do unused days carry over to next year?"
- Above the form, once there is at least one question: the heading 2 "This visit" and the list
  of questions and replies, oldest first. Each item shows:
  - "You asked:" and the question, as text.
  - The reply, as text, with line breaks kept.
  - For an answer: the source line under it, in the secondary text style.
- The list is a region with `aria-live="polite"`, so a new reply is read out.
- The list lives in the page's memory only. Leaving, reloading or switching user clears it.

### The source line

| Sources read | Text |
|---|---|
| one | "Source: <name>" |
| two or three | "Sources: <name>, <name>" (in the order policy, holidays, balances) |

| Source | Name |
|---|---|
| `policy` | "Leave policy" |
| `holidays` | "Holiday list" |
| `balances` | "Your leave balances" |

### Fixed replies

Shown as the reply, with no source line. The AI's own words are never shown for these.

| Key | Text for an Employee | Added for a Manager or an HR Admin |
|---|---|---|
| `not_in_sources` | "I can't answer that. I can help with your own leave balances, company holidays and the leave policy. For anything else, please ask the HR team." (006 Story 12 check 2; the help examples show under it) | – |
| `other_people` | "I can only see your own leave balances. I can't look up other people's records." | " You can see a team member's leave from their profile in People." |
| `cannot_change` | "I can't change anything in PeopleHub. To apply for leave or cancel it, use My leave." | " To approve or reject a request, use Approvals." |
| `own_requests` | "I can't see your leave requests. You can see them in My leave." | – |
| `working_days` | "I don't count working days. The apply form in My leave shows the working days before you submit." | – |
| `whole_question` | "I don't remember earlier questions. Please ask your whole question again." | – |

The added sentence follows the first text after one space.

### The help reply (006 Story 12 check 1)

Shown at once for "what can you do?" and the like (`contracts/assistant.md` §9b), with no source
line: "I can answer questions about your own leave balances, company holidays and the leave
policy. I can't change anything or see other people's leave."

Under it, and under the `not_in_sources` reply, three buttons in a group named "Questions to
try". A tap sends that question:

1. "How many annual leave days do I have left?"
2. "When is the next company holiday?"
3. "Can I carry leave over to next year?"

### Questions left (006 Story 12 check 3)

A quiet line under the box, its height kept from the start so nothing moves when it fills in:

| Left | Text |
|---|---|
| 2 to 20 | "<n> questions left this hour" |
| 1 | "1 question left this hour" |
| 0 | "No questions left. You can ask again at <HH:MM>." Send and the question buttons are disabled |

### Messages

| Key | Text | Where it shows |
|---|---|---|
| `empty` | "Type a question first." | Under the box, as the box's error (`role="alert"`) |
| `too_long` | "Your question is too long. Keep it under 500 characters." | The same place |
| `limited` | "You have asked a lot of questions. Try again in a while, or ask the HR team." | As the reply to that question |
| `unavailable` | "Biscuit isn't available right now. You can see your balances in My leave, or ask the HR team." | In an alert under the form, with the button "Try again" |
| `out_of_credits` | "Biscuit has run out of credits for now ☹️ You can still see your balances in My leave, or ask the HR team." | As the reply to that question, with the My leave link under it; Biscuit looks sad (ears down, a small frown) until the next question or for a minute (owner, 5 Dec 2026) |
| `no_access` | "You don't have access to this" | In the alert under the form |

- "Try again" sends the text that is in the box again. The question stays in the box after
  `unavailable`, `limited`, `empty`, `too_long` and `no_access`. After an answer or a fixed
  reply the box is emptied and focus goes back to it.
- The page checks `empty` and `too_long` before it sends, with `checkQuestion` from
  `lib/domain/assistant.ts`. The action checks again.
- A question that ended in `unavailable` is not added to the list. A `limited` or `out_of_credits` one is.

### States

| State | What shows |
|---|---|
| Loading the page | A skeleton in the shape of the heading, the two lines and the form |
| Empty (no question yet) | The intro, the second line, the form and the examples. No "This visit" heading |
| Waiting for a reply | "Looking that up…" under the form (`role="status"`). The button is disabled and reads "Asking…". The box stays readable |
| The reply takes longer than 30 seconds in the browser | The `unavailable` message and "Try again" |
| The action fails or the connection drops | The `unavailable` message and "Try again" |
| The page itself fails | "We can't load the HR assistant." and a button "Try again" (`error.tsx`) |

## Action

**`app/(app)/assistant/actions.ts`**

| Action | From | Guard calls | Calls | Returns |
|---|---|---|---|---|
| `askAction(question)` | `/assistant` | `authorize('assistant.ask', none)`; then `authorize('assistant.read_policy', none)`, `authorize('assistant.read_holidays', none)`, `employeeTarget(user.id)`, `authorize('leave.view', target)` | `checkQuestion`, `getAssistantClient`, `questionLimiter.tryTake`, `makeToolRunner`, `runAssistant`, `buildReply` | An `AskResult` (`contracts/assistant.md` §9) |

- The action takes the question and nothing else. It takes no person, no year and no history.
- It never redirects and never calls `revalidatePath`. It changes nothing.
- The panel turns an `AskResult` into what shows: `answer` → the text and the source line;
  `fixed`, `limited` and `out_of_credits` → the text; `invalid` → the box's error; `unavailable` and a thrown error
  → the `unavailable` message; `no_access` → its message.

## Text file

`components/assistant/text.ts` (no `"use client"`, no imports from `lib/data`, `lib/auth` or
`lib/assistant`) exports every string above: the heading, the two lines, the label, the hint, the
button texts, the three examples, "This visit", "You asked:", "Looking that up…", "Asking…",
`sourceName(key)`, `sourceLine(sources)`, `fixedReplyText(key, role)`, `questionErrorText(error)`,
`limitedText`, `unavailableText`, `outOfCreditsText`, "Try again", and the `error.tsx` line. "Try again" is not
typed again: it is `COMMON_TEXT.tryAgain` from `components/people/text.ts`, re-exported. The
page's own "You don't have access to this" is `<NoAccess />`, as on every page. Its test checks
`sourceLine` for one, two and three sources, `fixedReplyText` for every key and role, and that
`not_in_sources` is word for word the sentence in spec FR-022.
