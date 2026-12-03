# Clarify questions: Assistant and release (Phase 5)

**From**: planner5 | **Date**: 2026-12-04 | **Spec**: [../spec.md](../spec.md)
**For**: the owner. Agents don't answer these.

Five questions. Each has a recommended answer, and the spec already uses that answer as a working
assumption. Reply with one line, for example: `Q1: yes, Q2: A, Q3: yes, Q4: B, Q5: A`. "yes" takes
the recommendation. Nothing is written into the spec's Clarifications section until you answer.

---

### Question 1 of 5: Follow-up questions

**Where this comes from**: spec FR-007 and Edge Cases "Each question stands alone". PRD AI-1 says
"Employees ask in plain language" and gives two single questions as examples.

**What's unclear**: whether the assistant remembers what was just said. Example: Sara asks "How
many sick days do I have left?" and gets "7". Then she types "And casual?" Does the assistant
know she means casual leave days left?

**Why it matters**: it decides how the page feels and how much is built and tested. To follow
up, each question must carry the earlier ones with it. Those earlier lines come back from the
browser, so the server must treat them as untrusted, and one long chat costs more for each new
question.

**If we leave it open**: the plan builds single questions, and the first person who types "and
casual?" in the demo gets a reply asking for the whole question.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Each question stands alone. The page shows this visit's questions and answers, but the assistant doesn't remember them | Least to build and test. Every answer can be checked by itself. "And casual?" gets "Please ask the whole question." The page says so up front |
| B | The assistant remembers this visit's questions and answers, up to the last 10. Nothing is stored; it is gone on reload | Follow-ups work. More work: the earlier lines travel with each question, need checks, and the source line must cover only the new answer. More to test |
| C | As B, and conversations are saved so a person can come back to them | Most work. Needs a new kind of record, which the constitution allows only with a stated reason, and a rule for who may read saved chats |

**Recommended:** Option A. AI-1's examples are single questions, the brief asks for the minimum
that meets the PRD, and answers that stand alone are the easiest to prove grounded (AI-2). B is a
fair later step. C needs a tenth kind of record.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 2 of 5: Does "balances" include requests

**Where this comes from**: spec FR-011 and User Story 3 scenario 7. PRD AI-2 says answers come
from "the leave policy, the holiday list and the asker's own balances".

**What's unclear**: whether the assistant may also read the asker's own leave requests. Example:
Sara asks "Is my leave next week approved?" or "When did I last take sick leave?" Her balance
cards hold four numbers per leave type. They don't hold dates or statuses.

**Why it matters**: it decides a whole kind of question the assistant can answer, and one more
thing it can read. Each thing it can read is a rule and tests that run on the strongest model
(AGENTS.md, `[Rule]` tasks). It also sets what "names its source" lists: three sources or four.

**If we leave it open**: the plan gives the assistant balances only, and questions about a
person's own requests get "I can't see requests. My leave shows them."

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Balances only: allocated, used, pending and available for each leave type, this year and next | Matches AI-2 word for word. Three sources. Request questions are pointed to My leave |
| B | Balances, plus the asker's own leave requests: type, dates, working days and status. Not the reason or the approver's comment | Answers "is my leave approved?". A fourth source, "Your leave requests", with its own rule and tests. Goes one step past AI-2's list |
| C | As B, with reasons and comments too | The assistant can repeat free text people wrote. More risk for little gain |

**Recommended:** Option A. AI-2 lists three sources and says "only". The constitution repeats the
same three (Principle VII). B is useful but adds a source the PRD doesn't name, so it needs a PRD
change first.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 3 of 5: A screen to edit the policy

**Where this comes from**: spec FR-056 and User Story 2 scenario 10. The constitution, Principle
VI, says "HR MUST be able to change leave types, yearly allocations, holidays, the onboarding
template and the leave policy as data. None of these changes may need new code."

**What's unclear**: whether phase 5 builds a screen where Priya edits the leave policy text. The
text is already stored as data, and the assistant reads it fresh for every question. But today
only someone with database access can change it. Example: the client moves to 20 days of annual
leave. Priya changes the allocation in Leave settings. Can she also correct the policy text
herself, so the assistant stops saying 18?

**Why it matters**: it decides whether phase 5 has one more screen, with its form, checks, log
entry and a new permission. PRD §5 has no row for it, and LV-7 lists "leave types, yearly
allocations and holidays" only. It is the same question as the onboarding template in phase 4,
where you chose "no screen".

**If we leave it open**: the plan builds no policy screen, and a reviewer may read Principle VI
as broken.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | No screen in the MVP. The policy stays data that the owner changes in the database or the sample data | Nothing extra to build. AI-1 to AI-4 are met. The plan records the same reading of Principle VI as phase 4 did |
| B | HR Admins can edit the policy title and text in Leave settings | One more form, its checks, a log entry kind and a permission. §5 doesn't list that permission, so the PRD needs a row first |
| C | No edit screen, but everyone can read the policy text on a page | A small read-only page. People can check the assistant against the text. Still a new screen the PRD doesn't name |

**Recommended:** Option A. It is the answer you gave for the template in phase 4, and LV-7 names
no policy editing. B and C need a PRD change first (AGENTS.md, "Scope comes from the PRD only").

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 4 of 5: A limit on questions

**Where this comes from**: spec FR-033 and Edge Cases "Many questions". The PRD says nothing
about limits. PRD §5 says sign-in is a demo page that anyone can use, and §8 lists "Demo sign-in
is not real security" as a risk.

**What's unclear**: whether PeopleHub limits how many questions a person can ask. Every question
costs money on your account with the AI provider. The live URL is open: anyone who finds it can
choose "Sign in as Sara" and ask questions all day, or run a script that does.

**Why it matters**: it is your money and your key. It decides whether the plan builds a counter
and its message, and how the release is protected while the link is shared.

**If we leave it open**: the plan builds no limit, and the only guard is whatever spending limit
you set with the AI provider.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | No limit in PeopleHub. You set a monthly spending limit with the AI provider. Questions stay short (500 characters) and each has a cap on its work | Nothing extra to build. If the spending limit is hit, the assistant shows "isn't available" for everyone and the rest of the app works |
| B | As A, plus a simple limit: 20 questions an hour for each signed-in person. Past that: "You have asked a lot of questions. Try again in a while, or ask the HR team." | A small counter and one more message. The counter is kept in memory, so it resets when the site restarts, and it doesn't stop someone who signs in as each sample user in turn |
| C | As A, plus a limit for the whole site: for example 200 questions a day | Caps the cost whoever asks. One busy visitor can use up the day for everyone. Needs a count that outlives a restart, so it may need stored data |

**Recommended:** Option B. It stops the common case (one person or one script hammering "Ask")
for little work, and needs no stored data. Your spending limit with the provider stays the real
ceiling in every option, so please set one.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 5 of 5: What the README holds

**Where this comes from**: spec FR-053 and User Story 6 scenarios 7 and 8. PRD §7 names "README"
as phase 5 work and says no more. AGENTS.md says audience research "is used only in the pitch,
the demo script and the README (PRD phase 5)".

**What's unclear**: who the README is for and whether it carries anything written for the demo
audience. Example: is it a plain "what this is and how to run it" page for any developer, or
does it also hold a section that says why PeopleHub fits the people you will show it to?

**Why it matters**: it decides what the agents write and what stays your own work. Agents may
not let the audience add scope, and they should not guess at a pitch.

**If we leave it open**: the plan writes a developer README with the PRD's demo steps, and no
audience section.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | A README for a newcomer to the repository: what it is, what it does and leaves out, live URL and sign-ins, how to run and test it, how permissions and the assistant work, the PRD's three demo steps, known limits. No audience section | Agents can write and check all of it from the PRD and the code. The pitch and any audience notes stay with you, outside this spec |
| B | As A, plus a short "Why this fits" section for the demo audience, written from the audience research | One more section. You would need to give or approve the wording, since agents must not turn audience wishes into claims about the product |
| C | As A, plus a separate demo script file with speaker notes for the five minutes | One more document. The steps come from PRD §9; the speaker notes would need your input |

**Recommended:** Option A. It is what §7 asks for and can be checked line by line (every command
run as written). You can add an audience section yourself at any time without touching the spec.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

## Smaller points the spec assumed without asking

These have a clear enough answer in the PRD, the constitution or earlier phases, so they are not
questions. Tell the coordinator if any is wrong.

| Point | What the spec assumes | Why |
|---|---|---|
| Who can use it | Every signed-in person who is not Exited, Onboarding people too | 001 FR-007: HR assistant is "Yes" for all three roles |
| Managers and HR | They get the same assistant as an Employee: their own balances only. Not their reports', not everyone's | AI-2 "the asker's own balances"; AI-4 |
| Whose balances | The server decides from who is signed in. The assistant can't name a person to look up | AI-4; constitution VII |
| Balance numbers | The same four numbers as the My leave cards, from the same rule, for this year and next. The AI never does the sum | 003 FR-001 to FR-005; constitution IV |
| Source line | "Source:" then "Leave policy", "Holiday list" or "Your leave balances". PeopleHub writes it from what was really read; the AI doesn't | AI-2 "Every answer names its source"; makes it testable |
| Not in the sources | A fixed reply: "I can't answer that from the leave policy, the holiday list or your leave balances. Please ask the HR team." No source line | AI-3 |
| "Points to HR" | The words "ask the HR team". No name, email or link; PeopleHub has no HR contact setting | AI-3 |
| Asked to act | It says it can't, and names the screen: My leave or Approvals. It has no way to change any record | AI-4; constitution VII adds "cancel" |
| Working-day counts | The assistant doesn't count working days. It points to the apply form, which shows the count | LV-2; §8 risk "AI gives a wrong answer" |
| General knowledge | Never used. A leave topic the policy doesn't mention gets the "can't answer" reply | AI-2 "only"; AI-3 |
| Storage | Questions and answers are stored nowhere and write no activity log entry | §6 lists nine tables; DA-2 logs changes; 004 plan note 9 |
| AI down | "The HR assistant isn't available right now. You can see your balances in My leave, or ask the HR team." with "Try again". Shown after 30 seconds at most | AI-4 |
| No key set | The app still starts and deploys. Only the assistant shows the message | AI-4 |
| Limits on one question | 1 to 500 characters. One question at a time on the page | §6 "inputs are validated on the server" |
| Examples on the page | The PRD's two example questions and one policy question | AI-1 |
| Language | English. No translation is built | PRD §3: one country |
| Sample data | No new sample records. The one short leave policy from phase 1 is enough | 001 seed |
| Stored data | No new kind of record. Any change must work with the code already live | 001 log, decision Y1 |
| Tests and the AI | Automated tests never call the AI. Real answers are checked by hand on the live URL with fixed question sets | Tests must give the same result each time; SC-001 to SC-006 |
| Permission review | Covers all five phases, not only the assistant. Findings are written down | §7; §9 |
| Fixes from the review | Code that departs from an approved spec is fixed here, as a task naming the old requirement. New behaviour goes to you as a spec change | Constitution I |
| Release checklist | A document in `specs/005-assistant/`: 20 lines for PRD §4, 21 for the §5 cells, the rule tests, one timed demo run | §9 |
| Live checks change data | Allowed. It is sample data, and the sample company is loaded again afterwards | §8 |
| Release | You sign the checklist and ship v1.0.0. Agents don't merge, tag or deploy | Constitution, Gates |

## Notes for the coordinator

- `/speckit-specify` is done: `specs/005-assistant/spec.md` and `checklists/requirements.md`.
- I skipped the `before_specify` git hook and the `speckit-git-commit` prompts, as told. I
  created and switched no branch, and committed nothing.
- `.specify/feature.json` in this worktree now says `specs/005-assistant`.
- `/speckit-clarify`: I did not ask in the terminal. The five questions above are the whole
  queue. The checklist item "No [NEEDS CLARIFICATION] markers remain" stays unticked until the
  owner answers.
- After the owner answers, I will add the `## Clarifications` section, replace each "(working
  assumption, Qn)" in the spec, and tick the last checklist item.
- **Q3 touches the constitution**, the same way 004's Q1 did. Option A reads Principle VI as
  "stored as data, no code change needed", without a screen.
- **Q4 is about the owner's money.** Whatever the answer, the owner should set a spending limit
  on the AI account before the key goes on the live site. That is an (owner) task.
- **The AI key is an (owner) task.** The owner creates it and puts it in the laptop and Render
  settings. No agent should see, print or write its value. The spec requires the app to start
  without it (FR-030), so building and testing don't wait for it.
- Things the plan must settle, not the owner. I used the `claude-api` skill for these:
  - **Which model.** The skill's default is Claude Opus 5.5 (`claude-opus-5-5`), the current
    Opus. I will plan on it unless the owner names another. The questions are simple look-ups,
    so the plan will also set the effort level low; the skill says to measure before raising it.
  - **Messages API with tool use, hosted in our own server.** PRD §6 and the constitution say
    "Claude API from the server, with tool use". The tools must run inside our server so they
    pass `can()` and read through a grant tied to the asker. So the plan will not use Anthropic's
    hosted agents product.
  - **Three read-only tools, none takes a person.** The balance tool reads through 003's
    `buildCards` with a `leave.view` grant for the asker (003 plan, note 8). The plan will say
    how the holiday and policy reads are authorised, since `can()` has no action for them yet.
  - **The source line** is built by the server from the tools that ran (FR-020). The plan will
    say how a reply with no tool call is handled (FR-023).
  - **Failure handling**: one timeout (30 seconds), a cap on tool rounds, the model declining,
    a cut-off reply, a missing key. All end in one of the two fixed messages (FR-022, FR-028).
  - **The per-person limit** (Q4, option B) would live in memory. No table.
  - A new package (the Anthropic SDK) is needed. The plan will name it; nothing else new is
    expected.
- **`[Rule]` tasks.** The assistant's tools and what they can reach are `[Rule]` work
  (AGENTS.md, Models). So are any `can()` or guard changes and their tests. Expect most of the
  assistant's server side to be tagged `[Rule]`.
- **Release work has no code by default.** The permission review, the checklist and the README
  are documents and checks. Any fix they turn up follows FR-042.
- `CLAUDE.md` still points at `specs/001-foundation/plan.md`. I may write only under
  `specs/005-assistant/`, so that line is yours to change after `/speckit-plan`.
