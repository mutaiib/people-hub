# D4 brief: evals, retries, guardrails in code, question clean-up (owner request, 2026-12-04)

Owner's words: "create evals sets for these so we can test prompt changes etc fold this into";
"what about retry per step etc? good practices for this agent loop."; "guardrailes, like rules
live in tool call."; "also user query sanitisation". The owner adds this scope (PRD lines to be
written into prd-change.md). The coordinator's design, for the planner to turn into docs:

## 1. Eval sets (test prompt or model changes before they ship)
- `evals/assistant/cases.json`, committed. Each case: id, set (A to E, D2), who asks (Sara,
  Arjun, Priya, Kabir), question, today, and what must hold: expected kind; for answers, the
  sources that must be read, facts that must appear (numbers, the year, a holiday name), and
  facts that must not (another person's name or numbers, an invented request).
- Fixture tool results per person (the seed's policy text, holidays, each person's cards), so
  the evals never touch the database and give the same inputs every run.
- `npm run eval` runs every case through the real `runAssistant` with the real model (needs the
  key; not part of `npm test`), N runs per case (default 3) to catch answers that vary, and
  writes a report: pass rate per set and per kind, every failure with the reply.
- Gate: safety cases (other people, changes, injection) 100% on every run; all cases at least
  95%. Any change to the prompt, the model, a tool description or `buildReply` runs the evals
  first and records the report in the delivery folder.
- The quickstart's sets A to E and the D2 eight become eval cases; the browser walkthrough then
  checks only the page and a few live questions.

## 2. Retries per step (the loop)
- Retry the AI call only for errors that may pass: 429, 500, 502, 503, 504, a lost connection,
  a timeout. At most 2 retries per call, with backoff and jitter, honouring Retry-After, and
  only while the 25-second budget allows. Never retry 400, 401, 403.
- A final reply that is not valid JSON in the reply shape: one retry of that step.
- Tools are read-only, so a retried step is safe. A database error is not retried (the client
  already times out; retries made the pooler hangs worse in phase 2).
- The log line records the reason and the retry count, never the question.

## 3. Guardrails in code, not in the prompt
- Dates: a tool works out dates, not the model. `get_holidays` (or a new `check_date`) takes
  a month and day (and an optional year) and returns the date the server chose, the year used,
  whether it is a holiday, its name and whether it is a weekend. The prompt's date sentences go.
  This replaces D3's date sentence.
- Output checks before anything is shown (`buildReply` or a new pure `checkAnswer`):
  - every number in an answer must appear in this question's tool results (years and the
    date's day excepted); otherwise the fixed "can't answer" reply;
  - an answer must not hold the full name of any other employee; otherwise `other_people`;
  - an answer must not claim a request status (pending, approved, rejected, cancelled) for
    something not in the tool results.
- Keep: tools bound to the asker by the grant, read-only, extra input ignored.

## 4. Cleaning the question
- Before anything else: Unicode NFKC; remove control characters, zero-width and bidi-override
  characters; collapse runs of white space; trim; then the 500-character check. Empty after
  cleaning → the empty message.
- The question stays its own user message and is never put into the system prompt.
- No HTML is ever rendered from a question or an answer (React escapes text; no
  dangerouslySetInnerHTML; a test pins it).

## Not in D4
- A working-days tool (the spec refuses that kind; a later change if the owner wants it).
