# PeopleHub

PeopleHub is an HR system for a company of 50 to 500 employees.
It covers an employee's time from hire to exit, for HR admins, managers and employees.
It is a minimum viable product, built in a 48-hour window.
All the people and data in it are made up.

## What it does

**Employee records and reporting lines**

- HR adds, edits and exits employees. Everyone has a job title, department, manager and role.
- **People** lists everyone A to Z with their manager, a page at a time. The list narrows as you
  type a name or work email, with no Enter needed. Department counts and status filter it, and on
  a phone the filters sit behind one **Filters** button. HR can download every match as a CSV file,
  with the same columns as the screen, join date included.
- A profile shows the job details and the reporting line: the manager above, the person, and their
  direct reports below. On **My profile** you edit your own phone and emergency contact, and choose
  how Biscuit looks.
- **People** also has an **Org chart** view: everyone under their manager, folded open one level at
  a time.
- A manager's **My team** shows each direct report, whether they are working or on leave today,
  and their next leave.
- PeopleHub refuses a reporting loop, and it won't exit someone who still has direct reports. The
  exit screen says first what happens to the person's leave and open tasks, and HR can move all
  their direct reports to one new manager in one step.

**Leave**

- **My leave** opens on your year as a strip, then one card per leave type with days left as a
  bar, used and waiting days, and how the number is worked out. Then your requests: coming,
  waiting and past. Someone who joins during the year gets days only for the months left.
- You apply for leave and see the number of working days before you submit. Weekends and company
  holidays don't count, and the calendar marks them and the days you already booked. A half day
  counts as 0.5. Send stays off when the dates overlap your own leave or ask for more days than you
  have left. Leave across New Year is saved as one request per year.
- Your manager approves or rejects your request. Each waiting request shows how many days the
  person will have left after it. A rejection needs a comment, and an approval can carry a note.
  Nobody approves their own. A manager can tick several requests and press **Approve selected**:
  each one is checked as if approved alone, and the message names any that stay waiting and why.
  An approval can be undone from the message that confirms it.
- HR approves for people with no manager and for HR's own team. HR can still open every waiting
  request and step in, record leave for anyone, and cancel anyone's leave.
- You can cancel a waiting request, or approved leave before it starts. Leave that has started can
  be ended early: the days from today on go back to your balance.
- HR sets up leave types, yearly allocations and holidays on screen.
- Small actions open in a dialog over the page you are on: reject, approve with a note, cancel a
  request, end leave early, and add, edit or remove a holiday. Closing it leaves you where you were.

**Onboarding**

- Adding an employee creates a checklist of 8 tasks, each with an owner and a due date. If the
  join date is more than 30 days ago, HR chooses: a new hire (with a checklist) or someone already
  working here (Active, no checklist).
- HR and managers see each new hire's progress, overdue tasks and next task.
- The new hire's contact task is done by saving their phone and emergency contact. A task marked
  done by mistake can be undone from the message that confirms it.
- When the last task is done, the new hire's status changes to Active.

**Home page and activity log**

- Home is each role's dashboard, with pictures where they read faster than words. It greets you
  with your job title written beside your name. Everyone has a My leave card: days left as rings
  with a small key (left, waiting, used), and the month as a calendar. An employee also sees their
  coming requests and the next company holidays. Managers and HR see the requests waiting for them,
  their onboarding tasks for this week and next, and Who's off: today, or the next day in the coming
  two weeks when someone is off. HR also sees how many requests wait with managers and each new hire's checklist as a
  progress bar. A new hire sees a welcome and how far through their checklist they are. Home also
  lists what changed for you in the last 7 days. On a phone, what needs you comes first.
- My leave, a person's leave, Approvals and the Holidays tab can switch to a month calendar. Each
  day shows its date; point at it, tab to it or tap it to see who is off and whether it is approved.
- The message after an action shows as a toast that moves nothing on the page. One with Undo stays
  until you close it; the others close after a few seconds.
- HR can read and filter a log of changes: who made each one, when, and the values before and after.

**Biscuit, the HR assistant**

- Biscuit is a small pet at the bottom-right of every page: a yellow pup, or a navy orb if you
  prefer (My profile). It watches the pointer, says hello, and naps when you're away. Drag it to
  another corner and it stays there.
- Click it to open the chat. You ask about your leave balances, company holidays or the leave
  policy in your own words. Minimise the chat and come back to it on the same page.

**On a phone**

- A tab bar at the bottom holds each role's main pages, with **More** for the rest. Buttons and
  fields are big enough to tap, and forms keep their buttons at the bottom of the screen.

**Small touches**

- A thin navy line at the top shows that a page is loading.
- The browser tab shows today's date.
- Every animation stops when your device asks for reduced motion.

## What it leaves out

| Left out | Why |
|---|---|
| Attendance and timesheets | Needs devices and shift rules |
| Payroll | Heavy compliance work; connect it later |
| Performance and recruiting | Separate products, used less often |
| Documents and e-signature | Sensitive data that needs its own storage policy |

Also left out: notifications, single sign-on, integrations, rules for more than one country, and
mobile apps. Salary and government ID numbers are never stored.

## Try it

Open <https://peoplehub-w1m5.onrender.com>. The sign-in page shows each of the six sample people
as a card with their role and what to try. One click on a card signs you in as them. Anyone HR
adds in the app has a card too. **Reset demo data** puts the sample data back for everyone.

| Name | Role | What to try as this person |
|---|---|---|
| Priya Nair | HR Admin | Add an employee, change leave settings, read the activity log |
| Arjun Mehta | Manager of a team of 8 | Approve a leave request, check who is off this week |
| Sara Khan | Employee on Arjun's team | Check balances, apply for leave, ask Biscuit |
| Vikram Rao | Manager with no manager | Apply for leave and see that HR approves it |
| Kabir Das | Employee, new hire on Arjun's team | Mark your own onboarding tasks as done |
| Meera Iyer | Manager with 12 direct reports | See a larger team's approvals and profiles |

People lists everyone, so type a name to narrow the list and open a profile.

## Five-minute walkthrough

1. Sign in as **Sara**. Click Biscuit, the pup at the bottom-right, and ask how many annual days
   you have. Then apply for 2 days
   of annual leave in the current week.
2. Switch user to **Arjun**. The request is on the home page. Approve it. Sara now shows as on
   leave under "Off this week", or on the profile on a day of the leave.
3. Switch user to **Priya**. Add a new engineer and open the new checklist. Then open the activity
   log. It shows the leave request, the approval and the new employee.

If the current week is nearly over, pick later dates and check the profile on one of those days.

## Run it on your laptop

You need Node.js 22 with npm, and a Supabase project of your own.
**The seed step replaces all PeopleHub data in that database.** Don't point it at a database that
other people use.

1. Copy `.env.example` to `.env.local` and fill in these settings:

   | Setting | What it is |
   |---|---|
   | `DATABASE_URL` | The app's database connection: Supabase's transaction pooler string |
   | `DATABASE_ADMIN_URL` | Used to set up and load the database: the session pooler string |
   | `SESSION_SECRET` | At least 32 random characters. It signs the sign-in cookie |
   | `COMPANY_TIME_ZONE` | The company's time zone. The example file has a value |
   | `OPENAI_API_KEY` | Optional. Without it, Biscuit says it isn't available |

2. Install the packages:

   ```bash
   npm ci
   ```

3. Create the tables:

   ```bash
   npm run db:migrate
   ```

4. Load the sample company. This takes a minute or two.

   ```bash
   npm run db:seed
   ```

5. Start the app, then open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

## Tests

```bash
npm test
npm run lint
npm run build
npm run db:check
```

`npm test` checks the types and runs the tests. The rule tests cover working days, half days,
overlaps, balances, reporting loops, exit rules, onboarding completion and every permission for
every role. No test calls the AI.

`npm run eval` asks a fixed set of 77 questions of the real AI, once each. A question that fails
is asked twice more and passes only if both pass (the report calls it flaky). It prints how many
questions it will ask before it starts, needs `OPENAI_API_KEY` and costs about a dollar. It is not
part of `npm test`. It must pass before a change to the assistant's prompt, model or tools ships.
`EVAL_RUNS=3 npm run eval` asks every question three times instead.

`npm run eval:smoke` asks 12 of those questions once each, covering every kind of question and
every safety category, for about 15 cents. Use it while working on the assistant; it is never the
release gate.

A passing smoke or full run writes its fingerprint of the prompts, model and tools to
`evals/last-run.json`; commit that file with the change. `npm test` fails until it matches, so no
change to them gets past the tests without the evals.

`npm run db:check` needs your database. It tries bad changes, checks that each is refused, and
saves nothing.

`npm run test:race` tests two approvals at the same moment. It needs the database, takes several
minutes and reloads the sample data.

`npm run measure` times every page as each of the six sample people, on
<http://localhost:3000> or the site you pass with `--url`. Each page must load in under 2 seconds.
It reads pages only and changes nothing.

## How permissions work

The server checks every read and write with one function, `can(user, action, target)`. The screen
only hides what the server would refuse anyway.

| Capability | HR Admin | Manager | Employee |
|---|---|---|---|
| Add, edit, exit employees | Yes | No | No |
| Apply for and cancel own leave | Yes | Yes | Yes |
| Record or cancel leave for someone else | Yes | No | No |
| Approve or reject leave | All | Direct reports | No |
| View balances and leave history | All | Direct reports | Self |
| Configure leave types and holidays | Yes | No | No |
| Complete onboarding tasks | HR and IT tasks | Own joiners | Own tasks |
| View activity log | Yes | No | No |

The demo sign-in is not real security: anyone can pick a sample person. Use sample data only.

## Biscuit, the HR assistant

**What it reads:** the leave policy, the holiday list and your own leave balances.

**What it can't do:**

- See anyone else's data.
- Change anything. It can't apply for, approve or cancel leave.
- Remember earlier questions. Ask the whole question each time.

PeopleHub does some of the work itself:

- It works out dates, so the AI never picks a year or a weekday.
- It removes hidden characters from your question.
- It checks each answer before you see it. It holds back an answer with a number the sources didn't
  give (years and dates are fine), another employee's full name or a made-up request status.

Every answer names its source. PeopleHub writes that line from what was actually read; the AI
doesn't write it. If the sources don't cover your question, it says so and points you to the HR
team.

Ask it "what can you do?" and it answers at once, with questions to tap; that costs none of
your questions. If the AI service is down, or no key is set, the rest of the app keeps working.
Each signed-in person can ask 20 questions an hour, and the chat shows how many are left. If the AI service fails for a moment, PeopleHub tries again
within the time limit.

The AI service is OpenAI, with the model `gpt-4.1`. PeopleHub sends it your question, today's
date and whatever the answer needs: the policy text, the holiday list or your own balance numbers.
PeopleHub never adds who is asking. What you type in the question is sent too, without the hidden
characters.

## How it is built

| Part | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19 and TypeScript in strict mode, on Node.js 22 |
| Data | Supabase Postgres |
| Screens | Astryx design system |
| Hosting | Render |
| HR assistant (Biscuit) | OpenAI API, called from the server only |

Four design decisions:

- Balances are never stored. They are worked out from the requests, so they can't drift.
- An approval and its balance check run in one database transaction, so two approvals can't
  overspend a balance.
- Onboarding tasks are copied from a template, so a later template change never alters a checklist
  in progress.
- Dates are calendar dates in one company time zone, which avoids off-by-one-day errors.

Where things live:

| Folder | What is in it |
|---|---|
| `app/` | Pages and the actions behind them |
| `components/` | Screen parts and screen text |
| `lib/domain/` | The business rules, as pure functions |
| `lib/auth/` | The guard that every request passes through |
| `lib/data/` | The only door to the database |
| `lib/assistant/` | The only door to the AI |
| `specs/` | The spec, plan and contracts of each module |

## Known limits

- The sign-in is a demo, and the data is sample data.
- One country and one time zone.
- No notifications.
- The leave policy and the onboarding template are changed in the database, not on a screen.
- The limit of 20 questions an hour is counted in memory, so a restart resets it.
- With `npm run dev`, Next.js prints what a form or a question sent in your local terminal. The
  live site doesn't do this.

## How this was built

PeopleHub is built in modules. A module is one part of the product that ships on its own.

- **Foundations first.** The first module settles the stack, the database connection settings,
  the hosting, the look of the screens, sign-in and the permission check. A stress test proves
  the database settings, and page speed is measured on the real host.
- **One short spec per module.** Each has a spec of about two pages under `specs/`: user stories,
  acceptance checks, and the requirement IDs it covers from the product requirements document.
  One plan file holds the plan and the task list.
- **Tests first where a mistake costs most.** Permissions, business rules, one-transaction writes
  and the HR assistant's tools get their tests before their code. Screens get a browser check as
  each role, with screenshots.
- **Work in parallel.** Independent modules and screens go to separate AI agents, each in its own
  copy of the code. A coordinator merges their work.
- **The right model for the job.** A strong AI model plans and writes the rule code. A fast one
  builds screens. One agent carries a module from spec to tested code.
- **One review per module.** Code and security are reviewed together.
- **Evals for the HR assistant.** A small set of questions runs before any change to its prompt,
  model or tools. The full set runs before a release that changes them.
- **Every module goes live.** Release branch, deploy, one scripted check per role on the live
  site, then a version tag.
- **Decisions in the spec.** Each module keeps a delivery log of decisions and checks on the
  builder's computer; it is not in this repository. Every decision the app relies on is written
  into the module's spec or plan.

The rules behind this are in `.specify/memory/constitution.md` and `AGENTS.md`.
The product requirements document is not in this repository.
