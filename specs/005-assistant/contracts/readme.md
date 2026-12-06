# Contract: The README (Phase 5)

**File**: `README.md` at the top of the repository. Phase 5 wrote it. Later modules keep it in
step with the app; this contract sets its shape.
**For**: a newcomer to the repository: a developer or a reviewer who has never seen PeopleHub
(spec Clarifications, Q5).
**Source**: spec FR-053, FR-054, SC-016. PRD §7 phase 5.

**Amended 5 Dec 2026 (006, owner: "see how readmes are written, simple language showcasing
everything, also Biscuit pup and orb and how they interact").** Where this amendment and the rest
of the contract differ, the amendment holds:

- The README shows the app: a picture of Home at the top, and pictures of the main screens by
  role and on a phone. The pictures are small PNG files in `docs/screens/`, taken from a local
  copy on freshly loaded sample data.
- It has no live address. A reader runs it on their own computer; section 4 ("Try it") becomes
  the sign-in part of "Run it on your computer", with the six sample people.
- "What it does" becomes "What you can do", by role: HR, manager, employee, new hire, then a
  phone. A section "Meet Biscuit" shows the looks (five since 6 Dec, below) and says how
  Biscuit behaves, what it reads and what it can't do, and the This device settings on My
  profile. It replaces section 9.
- Sections 7, 8 and 10 become "Tests and evals" and a short "How it is built" that holds the
  PRD §5 table and the folders. Section 12 becomes one line there ("Specs first"). The length may
  run to about 350 lines.
- (Amended 5 Dec 2026, cost.) Section 7: `npm run eval` is the release gate (38 questions, about
  9 US cents) for a change to the prompt or tools; `npm run eval:full` asks all 77 (about 26
  cents) and must pass before a new model; `npm run eval:smoke` costs about 3 cents. The guard on
  `evals/last-run.json` is described. Section 9: small talk is the one thing sent with the
  asker's first name, and it carries no data.
- The check "The live URL and the sign-in table match what the live site shows" no longer
  applies: the README has no live address.

**Amended 6 Dec 2026 (006, v1.2.1, owner: "retake the pictures… keep which are nicer and happier
and welcoming").** "Meet Biscuit" shows the five looks in one picture (Orange, the default, then
Corgi, Mochi, Pup and Orb) and Orange answering a real question in its chat. It says that the name
follows the look ("I'm Orange"), that small talk speaks in the look's voice, that the pet can nap
off-screen, and what the This device card holds. The pictures are retaken when a release changes
the screens, on freshly loaded sample data, with no empty state, error or loading placeholder in
view. Section 7: a gate run costs about 8 US cents.

**Amended 6 Dec 2026 (006, v1.2.4).** The README opens with the sign-in page's tagline, "People,
leave and onboarding in one calm place." The new hire part shows two pictures: the checklist and
the leave policy dialog over the new hire's Home (`docs/screens/policy-dialog.png`). It says that
every task opens and finishes where you are, and the HR part names a person's History tab. The
README carries no video link.

## Rules

- Plain language, with the `plain-language` skill: short sentences, everyday words.
- Every fact comes from the PRD, the specs or the code. Nothing is claimed that isn't built.
- No section written for the demo audience, no audience product names, no sales terms
  (AGENTS.md, "Scope comes from the PRD only").
- No secret and no real person's data. Settings are listed by name, never by value. The sample
  people are made up.
- Every command is copied from `package.json` and run, as written, in a clean copy of the
  repository before the task is done. A command that fails is fixed in the README, not papered
  over.
- No badge, no screenshot, no changelog. One file, about 150 to 250 lines.

## Sections, in this order

| # | Heading | What it holds | Where the facts come from |
|---|---|---|---|
| 1 | `# PeopleHub` | Three or four lines: an HR system for a company of 50 to 500 people; it covers hire to exit for HR admins, managers and employees; it is a 48-hour MVP with sample data | PRD §1 |
| 2 | `## What it does` | One short paragraph or 2 to 4 bullets per module: employee records and reporting lines; leave; onboarding; home page and activity log; HR assistant. Say what a user can do, not how it is built | PRD §4; specs 002 to 005 |
| 3 | `## What it leaves out` | The modules the PRD cut and why, in a short list; and "salary and government ID numbers are never stored" | PRD §3 |
| 4 | `## Try it` | The live URL (the owner gives it). The sign-in page lists six sample people; a table of them: name, role, what to try as them. One line: People opens with a search box and a department list, so search for a name to open a profile | 001 data-model (the six sign-in users); 002 amendment B12 |
| 5 | `## Five-minute walkthrough` | The three steps of PRD §9, as numbered steps a reader can follow on the live URL | PRD §9 |
| 6 | `## Run it on your laptop` | What to install (Node.js 22, a Supabase project); copy `.env.example` to `.env.local` and fill in the names listed there (each name with one line on what it is; `OPENAI_API_KEY` is optional); `npm ci`; `npm run db:migrate`; `npm run db:seed`; `npm run dev`; open `http://localhost:3000`. As built, `.env.example` names `DATABASE_URL`, `DATABASE_ADMIN_URL` (migrations and the seed), `SESSION_SECRET` (at least 32 characters) and `COMPANY_TIME_ZONE`; T003 adds `OPENAI_API_KEY`. Say the seed takes a minute or two | `.env.example`; `package.json`; 001 quickstart |
| 7 | `## Tests` | `npm test`, `npm run lint`, `npm run build`, `npm run db:check`. One paragraph on what the rule tests cover: working days, half days, overlaps, balances, reporting loops, exit rules, onboarding completion and every permission for every role. Say that no test calls the AI. (D4) Then the evals, in two or three lines: `npm run eval` asks a fixed set of questions of the real AI, needs `OPENAI_API_KEY`, costs a few dollars, and must pass before a change to the assistant's prompt, model or tools ships; it is not part of `npm test`. (D5) `npm run eval:smoke` asks 12 of those questions once each, for a few cents, and is never the release gate. One line on `npm run test:race`: it needs the database, takes several minutes and reloads the sample data | `package.json`; constitution III |
| 8 | `## How permissions work` | Every read and write is checked on the server by one function, `can(user, action, target)`. The screen only hides what the server would refuse. The PRD §5 table, copied. One line: the demo sign-in is not real security | PRD §5; constitution II |
| 9 | `## The HR assistant` | What it reads (the leave policy, the holiday list, your own balances). What it can't do (see anyone else's data, change anything, remember earlier questions). Every answer names its source, and PeopleHub writes that line, not the AI. (D4) PeopleHub works out dates itself, cleans hidden characters out of a question, and checks each answer before showing it: no number the sources didn't give, no other employee's name, no made-up request status. A short failure of the AI service is tried again inside the time limit. If the AI is down or no key is set, the rest of the app works. The limit of 20 questions an hour. The AI service and the model's name (OpenAI, `gpt-4.1`), and that a question, the policy text and the asker's own balance numbers are sent to it, but never who is asking | spec 005; plan; research 1, 3, 5 |
| 10 | `## How it is built` | The stack in one short table: Next.js and TypeScript, Supabase Postgres, Astryx, Render, OpenAI API. The four design decisions of PRD §6, one line each. Where things live: `app/`, `components/`, `lib/domain/` (pure rules), `lib/auth/` (the guard), `lib/data/` (the only door to the database), `lib/assistant/` (the only door to the AI), `specs/` | PRD §6; plan |
| 11 | `## Known limits` | Demo sign-in, sample data only; one country and one time zone; no notifications; the leave policy and the onboarding template are changed in the database, not on a screen; the question limit resets on a restart; with `npm run dev`, Next.js prints what a form or a question sent in the local terminal (not on the live site) | PRD §8; plans 002, 004 and 005 |
| 12 | `## How this was built` | A short list: every module has a spec and a plan under `specs/`, and each spec names the PRD requirement IDs it covers; how a module is delivered. The PRD is not in the repository, so don't link to it | constitution I and X |

## Checks before the task is done

- A clean copy: `git worktree add` or a fresh clone into the scratch folder, follow section 6
  word for word with a filled-in `.env.local`, and reach the sign-in page. Time it (SC-016: under
  15 minutes, not counting the Supabase project).
- That run uses the one database, which also serves the live site. `npm run db:migrate` changes
  nothing when the migrations are already applied. `npm run db:seed` reloads the sample data the
  live site shows: ask the coordinator first, and stop it if it runs longer than 3 minutes.
- Run every command in section 7 as written.
- Search the README for `sk-`, `postgres://`, `password` and any value from `.env.local`. No hit.
- The PRD §5 table in section 8 matches the PRD cell for cell.
- The live URL and the sign-in table match what the live site shows.
- A `plain-language` pass.
