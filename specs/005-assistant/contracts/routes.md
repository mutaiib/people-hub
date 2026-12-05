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
- (Amended 5 Dec 2026, 006.) The menu lists "HR assistant" only when Biscuit is set to Off on this
  device (My profile, This device). Otherwise Biscuit, the pet on every page, opens the same chat
  in a bubble.
- The page reads no data, with one exception from 006: the new hire's "Read the leave policy" task
  opens `/assistant?topic=leave_policy`, which shows the policy above the chat, read with the
  `assistant.read_policy` grant. Otherwise it renders `<AskPanel />` and nothing else under the
  heading.

## Browser tab title

001's rule holds (`specs/001-foundation/contracts/routes.md`, "Browser tab titles"): a page's tab
title is its heading, then " · PeopleHub". As built, the placeholder page already exports
`metadata = { title: section.label }`, which gives "HR assistant · PeopleHub". Keep that export
as it is. No new words, and no `generateMetadata`: the address has no id.

## Error screens

Next.js shows the nearest `error.tsx` above a page (002 T068).

| Address | Its `error.tsx` | Text |
|---|---|---|
| `/assistant` | its own, `app/(app)/assistant/error.tsx` | "We can't load the HR assistant." (006 named Biscuit here until 6 Dec 2026; the error can't know the look) |

- It is a `"use client"` file in the shape of `app/(app)/my-leave/error.tsx`. Its props are
  `error` and `retry`. "Try again" is `COMMON_TEXT.tryAgain` from `components/people/text.ts`.
- `/assistant` has no page below it: no form page, no confirm page, no `[id]` page. So phase 5
  needs no file like `app/(app)/people/new/error.tsx`.
- A question that fails never reaches this screen. The panel calls `askAction` itself and
  catches what it throws, so the person sees the `unavailable` message and keeps their question.
  `error.tsx` shows only if the page itself fails to load.

## HR assistant: `/assistant`

Module 006 changed this screen, and these are its words as built (amended 5 Dec 2026). The same
chat opens in Biscuit's bubble on every page; the bubble's differences are noted.

- Heading 1: "HR assistant"
- One line under the heading, in the secondary text style: "Orange answers from your leave,
  holidays and the leave policy. It sees only your own data." It names the look's pet (006 Story
  12 check 37, 6 Dec 2026): Orange, the default, or Biscuit when this device has Pup, Corgi, Orb,
  Mochi or Off. The server sends both and CSS shows one from `<html data-pet-look>`, so the right
  name is there from the first paint.
- The chat, as Astryx chat parts (`ChatLayout`, `ChatComposer`):
  - The box's label: "Your question". Its placeholder: "Your question" on the page, "Ask Orange
    about your leave…" in the bubble ("Ask Biscuit…" for the other looks). Up to 500 characters; it grows to 4 lines. Enter sends;
    Shift+Enter starts a new line.
  - The send button is an arrow. It is off while a reply is on its way and when no questions are
    left.
  - Under the box, a quiet line with the questions left (below). Its height is kept from the start.
- Before the first question: the bubble's hello ("Hi <first name>! What would you like to know?"),
  the line "Try asking" and three buttons. A tap sends that question at once.
  1. "How many sick days do I have left?"
  2. "Is 26 January a holiday?"
  3. "Do unused days carry over to next year?"
- Each question shows at once as the person's message. The reply shows under it under the look's name (Orange, or Biscuit),
  with the source line under an answer, then any questions to tap and any links to Apply for leave
  or My leave (006 Story 10 check 12), outside the reply's text. In the bubble, an answer fades in
  word by word and each message shows its time on the 24-hour clock on hover.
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
| `unavailable` | "The HR assistant isn't available right now. You can see your balances in My leave, or ask the HR team." | In an alert under the form, with the button "Try again" |
| `out_of_credits` | "I've run out of credits for now ☹️ You can still see your balances in My leave, or ask the HR team." | As the reply to that question, with the My leave link under it; the pet looks sad (ears down, a small frown) until the next question or for a minute (owner, 5 Dec 2026) |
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
| Loading the page | A skeleton in the shape of the page |
| Empty (no question yet) | The line under the heading, "Try asking" and the three questions |
| Waiting for a reply | The question as the person's message, then the assistant's message "Looking that up…" with three dots (`role="status"`). The box and the send button are off |
| The reply takes longer than 30 seconds in the browser | The `unavailable` message and "Try again" |
| The action fails or the connection drops | The `unavailable` message and "Try again" |
| The page itself fails | "We can't load the HR assistant." and a button "Try again" (`error.tsx`) |

## Action

**`app/(app)/assistant/actions.ts`**

| Action | From | Guard calls | Calls | Returns |
|---|---|---|---|---|
| `askAction(question)` | `/assistant` | `authorize('assistant.ask', none)`; then `authorize('assistant.read_policy', none)`, `authorize('assistant.read_holidays', none)`, `employeeTarget(user.id)`, `authorize('leave.view', target)` | `checkQuestion`, `smallTalk` (help and small talk, `contracts/assistant.md` §9a and §9b), `getAssistantClient`, `questionLimiter.tryTake`, `makeToolRunner`, `runAssistant`, `decideReply` (D4) | An `AskResult` (`contracts/assistant.md` §9) |
| `questionsLeftAction()` (006) | the chat, when it opens | `authorize('assistant.ask', none)` | `questionLimiter.remaining`, `freesAt` | The questions left, or null (`contracts/assistant.md` §9c) |

- The action takes the question and nothing else. It takes no person, no year and no history.
- It never redirects and never calls `revalidatePath`. It changes nothing.
- The panel turns an `AskResult` into what shows: `answer` → the text and the source line;
  `fixed`, `limited` and `out_of_credits` → the text; `invalid` → the box's error; `unavailable` and a thrown error
  → the `unavailable` message; `no_access` → its message.

## Text file

`components/assistant/text.ts` (no `"use client"`, no imports from `lib/data`, `lib/auth` or
`lib/assistant`) exports every string above: `ASSISTANT_TEXT` (the heading, the line, the label,
the placeholders, "Try asking", "Looking that up…", the error line, and Biscuit's and This
device's words), the three examples, the help reply and its questions, `questionsLeftText`,
`sourceName(key)`, `sourceLine(sources)`, `fixedReplyText(key, role)`, `questionErrorText(error)`,
`limitedText`, `unavailableText`, `outOfCreditsText`, the next-step links and "Try again". "Try again" is not
typed again: it is `COMMON_TEXT.tryAgain` from `components/people/text.ts`, re-exported. The
page's own "You don't have access to this" is `<NoAccess />`, as on every page. Its test checks
`sourceLine` for one, two and three sources, `fixedReplyText` for every key and role, and that
`not_in_sources` is word for word the sentence in spec FR-022.
