# PeopleHub

**People, leave and onboarding in one calm place.**

PeopleHub is an HR app for a company of 50 to 500 people: one place for the people list, leave,
onboarding and a log of every change, with a small helper for leave questions: Orange, a ginger
cat (or Biscuit, if you pick another look).

![Arjun's Home on a Sunday morning: requests waiting for him, who's off on Monday, his tasks and his leave, with Orange in the corner](docs/screens/home-manager.png)

It is a minimum viable product, built in a 48-hour window. All the people and data in it are made
up. It has three roles: HR admin, manager and employee. A new hire is an employee with a
checklist.

## What you can do

### As HR (Priya Nair)

- **Keep the people list.** Add, edit and exit employees. Everyone has a job title, department,
  manager and role. People lists everyone A to Z with their manager and status; someone who has
  left shows the day and the reason. Type a name or work email and the list narrows as you type.
  Filter by department or status, and download the matches as a CSV file. An **Org chart** view
  shows everyone under their manager.
- **Exit someone safely.** You pick why they are leaving and their last working day. The exit
  screen first says what happens to their leave and open tasks. PeopleHub won't exit someone who
  still has direct reports, and you can move all of them to one new manager in one step. Both
  the move and the exit ask first, and the move offers Undo. The Activity log then says who was
  moved to whose team.
- **Set up leave.** Leave types, yearly allocations and company holidays are all changed on
  screen.
- **Step in on leave.** Approve for people with no manager and for HR's own team, open any waiting
  request, record leave for anyone, and cancel anyone's leave.
- **Welcome new hires.** Adding an employee makes a checklist of 8 tasks, each with an owner and a
  due date. If the join date is more than 30 days ago, you choose: a new hire (with a checklist) or
  someone already working here.
- **See every change.** The Activity log says who changed what and when, with the values before
  and after. Filter it by who did it, who it was about, the kind of change and dates. A person's
  page has a **History** tab beside **Profile** and **Leave**, with the changes about that person.

| | |
|---|---|
| ![People, A to Z with each person's manager](docs/screens/people.png) | ![A person's page: Profile, Leave and History tabs, and the reporting line](docs/screens/profile.png) |
| ![Onboarding: each new hire's progress and what they wait on](docs/screens/onboarding.png) | ![The Activity log](docs/screens/activity-log.png) |

### As a manager (Arjun Mehta)

- **Approve from Home.** Requests waiting for you are on Home, soonest leave first. Approve opens a
  short confirm with an optional note. It shows the days the person will have left, the same
  number they see on their own screens. **Reject** asks for a reason and says the person keeps the
  days. Nobody approves their own leave.
- **Approve several at once.** On Approvals, tick requests and press **Approve selected**. A dialog
  lists each one first. Each is checked as if approved alone, and the message names any that stay
  waiting and why. An approval can be undone from the message that confirms it.
- **See who's off.** Home shows who is off today, or the next day in the coming two weeks when
  someone is. On Approvals, the **Calendar** view shows the whole team's month, with company
  holidays named and a count such as "3 people off · 2 waiting". On a phone, the month's holidays
  are listed by name under the calendar.
- **Know your team.** **My team** shows each direct report, whether they are working or on leave
  today, and their next leave.

| | |
|---|---|
| ![Approvals, with two requests ticked to approve together](docs/screens/approvals.png) | ![My team: who is working today and each person's next leave](docs/screens/my-team.png) |

### As an employee (Sara Khan)

- **Check your days.** **My leave** shows the days left in each leave type, the waiting and used
  days, and how the number is worked out. Someone who joins during the year gets days only for the
  months left. Your requests sit under four tabs: **Waiting**, **Coming**, **Closed** (leave that
  has ended, and any cancelled or rejected request) and **Calendar**. **Leave policy** opens the
  policy.
- **Apply for leave.** The calendar marks weekends, company holidays by name, and days you already
  booked. You see the number of working days before you send. A half day counts as 0.5. Days you
  already booked, and end dates past your balance, can't be picked. Leave across New Year is saved
  as one request per year.
- **Change your mind.** Cancel a waiting request, or approved leave before it starts. Leave that
  has started can be ended early, and the days from today on go back to your balance.
- **Keep your details.** On **My profile** you edit your own phone and emergency contact.

| | |
|---|---|
| ![My leave: days left per type, then your requests by tab](docs/screens/my-leave.png) | ![Apply for leave: 3 working days, with Christmas Day not counted](docs/screens/apply-leave.png) |

### As a new hire (Kabir Das)

- Home's **Your first weeks** card shows how far through your checklist you are and names your
  next task, with **Go to task**.
- Every task opens and finishes where you are, on Home or on My checklist. "Read the leave policy"
  opens the policy in a dialog over the page, with **I've read it** to tick it and **Questions? Ask
  Orange** to open the chat. The contact task opens your phone and emergency contact, and saving
  them does the task. The task ticks in place and the page stays put. A task ticked by mistake can
  be undone from the message, or reopened later.
- When the last task is done, your status changes to Active.

| | |
|---|---|
| ![Kabir's checklist, with Orange saying hello](docs/screens/checklist.png) | ![The leave policy, opened from Kabir's Home](docs/screens/policy-dialog.png) |

### On a phone

A tab bar at the bottom holds each role's main pages, with **More** for the rest. Cards show one
main fact and one main action. Small dialogs, and the questions asked before a big step (Reset
demo data, Exit, Move all), open as sheets from the bottom. Forms keep their buttons in reach of
your thumb. On a tablet, the menu becomes a rail of icons and lists keep only
their main columns, so no word breaks in half.

| | | |
|---|---|---|
| ![Home on a phone](docs/screens/phone-home.png) | ![Approvals on a phone](docs/screens/phone-approvals.png) | ![Orange's chat on a phone, with two answers](docs/screens/phone-biscuit.png) |

### Small touches

- After an action, a message says what happened. It moves nothing on the page. One with **Undo**
  stays until you close it.
- A last step that removes or undoes something (Exit, Reject, Cancel request, Reset demo data) is
  a solid red button, with a plain way out beside it.
- A click, a switch or a filter never moves what is already on screen. A tab, a switch or a
  filter lower down a page keeps your place; a new page opens at its top.
- On Home, a handwritten note beside your name gives your job title and team. It writes itself in
  like ink.
- A thin navy line at the top shows that a page is loading. Each page loads with a placeholder
  shaped like that page, and its cards rise in once when it opens.
- A tab, a switch or a filter shows your pick at once. If the part it changes takes a moment, that
  part dims with a faint shimmer until it is ready.
- The browser tab shows today's date.
- Every animation stops when your device asks for reduced motion, or when **Play animations** is
  off on My profile.

## Meet Orange (or Biscuit)

The HR assistant is a small pet at the bottom-right of every page. Ask it about your leave
balances, company holidays or the leave policy, in your own words.

The pet comes in five looks. The default is **Orange**, a ginger cat named after the author's own
cat. The others are **Corgi**, **Mochi** (a soft pink rice cake with a leaf on top), **Pup** (a
yellow pup) and **Orb** (a navy ball with a face). You pick one on My profile. The assistant
takes the pet's name everywhere: Orange by default, and Biscuit for the other looks or with the
pet off. That includes the HR assistant page and its answers.

![The five looks: Orange (the default), Corgi, Mochi, Pup and Orb](docs/screens/pet-looks.png)

![Orange's chat, answering "How many annual leave days do I have left?"](docs/screens/pet-orange.png)

**How the pet behaves**

- **Hello.** Once a visit it says hi by your first name and tells you its own ("Hi Sara! I'm
  Orange. Ask me about your leave."). Then the bubble fades.
- **It feels alive.** It breathes, blinks at uneven times and glances about. Its head and eyes
  follow the pointer. Point at it and it says "Hi Sara!" with a few hearts. Pup and Corgi take
  turns with "Woof!". Stay a moment and it waves (the orb wobbles).
- **Tap to chat.** A click or tap opens the chat in a bubble beside it (it fills the screen on a
  phone). The header says what it knows: "Your leave, holidays and policy". Questions to tap sit
  in one even column. Close or minimise the chat and the conversation is still there while you
  stay on the page. An answer that comes while it is minimised shows a small dot on the pet.
- **It reacts.** While it finds an answer, its eyes turn up and aside as it thinks. When the
  answer comes, it cheers with a small hop and three little stars. It perks up at any message on
  the page and hops when something is saved.
- **Drag it anywhere.** Drag the pet along the edges of the screen. When you let go, it snaps to
  the nearest edge, or into a corner near the top or bottom, and it stays there on later visits.
  With the keyboard, the arrow keys move it and Home sends it back to the corner. On a phone, hold
  it for about a third of a second to lift it; a quick swipe still scrolls the page, and while the
  page scrolls the pet tucks half off the edge.
- **It never covers your work.** Every page keeps room at the bottom, so you can scroll the last
  row out from under the pet.
- **Send it for a nap.** Double-click or double-tap the pet and it naps off-screen. A small "zzz"
  stays at the bottom edge; click or tap it to wake the pet. The nap is kept on this device, so
  the pet stays away on every page until you wake it.
- **It dozes.** After 30 seconds with nothing going on, it dozes with a "z" and wakes with a
  stretch. Now and then it yawns or sneezes.
- **It gets tired.** Small talk ("hi", "how are you", "thanks") gets one friendly line back in the
  look's own voice: Orange says "Mew", Pup and Corgi say "Woof". Each person gets five of these
  every ten minutes. After that the pet says it is exhausted and looks tired until your next real
  question. Every look has its own tired pose.
- **Questions left.** The chat shows how many questions you have left this hour, under the box.
  Each person gets 20 an hour. At zero, Send is off and the line says when you can ask again.
  Asking "what can you do?" and small talk don't count.
- **Sad when out of credits.** If the AI account runs out of credits, the pet says so and looks
  sad for a minute, or until your next question. The rest of the app keeps working.

**This device.** On **My profile**, the **This device** card holds settings kept in this browser
only, never in your account:

- **Pet:** Orange, Pup, Corgi, Orb, Mochi or Off, each shown as a small face. Off takes the
  pet off every page and adds **HR assistant** to the menu, so help is still one click away.
- **Play animations:** On or Off. Off stops the moving effects on this device.
- **Let him nap** or **Wake him:** the same nap as a double-click, from a button.
- **Put Orange back in the corner** (the button uses the pet's name).

![My profile, with the This device card and the five looks to pick from](docs/screens/my-profile-device.png)

**What the assistant reads, and what it can't do**

It reads only the leave policy, the holiday list and your own leave balances. It can't see anyone
else's data, it can't change anything (apply, approve or cancel), and it doesn't remember earlier
questions, so ask the whole question each time.

PeopleHub does some of the work itself. It works out dates, so the AI never picks a year or a
weekday. It removes hidden characters from your question. It checks each answer before you see
it, and holds back an answer with a number the sources didn't give, another employee's full name
or a made-up request status. Every answer names its source, and PeopleHub writes that line, not
the AI. If the sources don't cover your question, the assistant says so, says what it can help with and
points you to the HR team. Under an answer, links open Apply for leave and My leave. When you ask
it to change something, it links to My leave instead (and to Approvals for a manager or HR).

The AI service is OpenAI, with the model `gpt-4.1`. PeopleHub sends it your question, today's date
and what the answer needs: the policy text, the holiday list or your own balance numbers. It never
sends who is asking. Small talk is the one exception: it goes with your first name only, so the
reply can greet you, and with no data at all. If the AI service is down, or no key is set, the
rest of the app keeps working.

## Run it on your computer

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
   | `OPENAI_API_KEY` | Optional. Without it, the assistant says it isn't available |

2. Install the packages, create the tables and load the sample company (this takes a minute or
   two):

   ```bash
   npm ci
   npm run db:migrate
   npm run db:seed
   ```

3. Start the app, then open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

### Sign in

There is no password. The sign-in page lists the six sample people, plus anyone HR has added in
the app since the last reset. Pick a person, then press **Continue as** and their first name.
**Reset demo data** on the same page puts the sample data back for everyone.

| Name | Role | What to try as this person |
|---|---|---|
| Priya Nair | HR Admin | Add an employee, change leave settings, read the Activity log |
| Arjun Mehta | Manager of a team of 8 | Approve a leave request, see who's off |
| Sara Khan | Employee on Arjun's team | Check your days left, apply for leave, ask Orange |
| Vikram Rao | Manager with no manager | Apply for leave and see that HR approves it |
| Kabir Das | New hire on Arjun's team | Finish your onboarding tasks from Home |
| Meera Iyer | Manager with 12 direct reports | See a larger team's approvals and profiles |

### Five-minute walkthrough

1. Sign in as **Sara**. Click Orange, the ginger cat at the bottom-right, and ask how many annual
   days you have. Then apply for 2 days of annual leave in the coming week.
2. Switch user to **Arjun**. Sara's request is on Home. Approve it. On a day of her leave, Sara
   shows under **Who's off** and on her profile.
3. Switch user to **Priya**. Add a new engineer: their new checklist opens. Then open the
   Activity log. It shows the leave request, the approval and the new employee.

## Tests and evals

```bash
npm test
npm run lint
npm run build
npm run db:check
```

`npm test` checks the types and runs the tests. The rule tests cover working days, half days,
overlaps, balances, reporting loops, exit rules, onboarding completion and every permission for
every role. No test calls the AI.

`npm run db:check` needs your database. It tries bad changes, checks that each is refused, and
saves nothing. `npm run test:race` tests two approvals at the same moment. It needs the database,
takes several minutes and reloads the sample data. `npm run measure` times every page as each of
the six sample people, on <http://localhost:3000> or the site you pass with `--url`. Each page must
load in under 2 seconds.

**Evals** ask the real AI a fixed set of questions and check each reply. They need
`OPENAI_API_KEY`, cost money, and are not part of `npm test`.

- `npm run eval` is the release gate: 38 questions, every safety question and at least one of
  every other kind, each asked once. A question that fails is asked twice more and passes only if
  both pass (the report calls it flaky). It must pass before a change to the assistant's prompt or
  tools ships. A run costs about 8 cents.
- `npm run eval:full` asks all 77 questions the same way, for about 26 cents. It must pass before
  the assistant gets a new model. `EVAL_RUNS=3 npm run eval:full` asks every question three times.
- `npm run eval:smoke` asks 12 of them once each, covering every kind of question and every safety
  category, for about 3 cents. Use it while you work on the assistant; it is never the release gate.

Each run prints what it cost, and its report shows the tokens sent, how many OpenAI had cached,
and the cost per question. The assistant's prompt starts with the same text for every question, so
OpenAI bills most of it at a quarter of the price: a question costs less than half a cent.

A passing run writes a fingerprint of the prompts, model and tools to `evals/last-run.json`.
Commit that file with the change. `npm test` fails until it matches, and until the last full run
used today's model, so no change to them gets past the tests without the evals.

## How it is built

| Part | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19 and TypeScript in strict mode, on Node.js 22 |
| Screens | Astryx design system |
| Data | Supabase Postgres |
| Hosting | Render |
| HR assistant | OpenAI API, called from the server only |

- **One permission check.** The server checks every read and write with one function,
  `can(user, action, target)`, including the public pages such as sign-in. The screen only hides
  what the server would refuse anyway.
- **Every change is logged.** Each change and its Activity log row are saved in one database
  transaction, so neither can exist without the other.
- **Balances are never stored.** They are worked out from the requests, so they can't drift. An
  approval and its balance check run in one transaction, so two approvals can't overspend.
- **Checklists are copies.** Onboarding tasks are copied from a template, so a later template
  change never alters a checklist in progress.
- **One time zone.** Dates are calendar dates in the company time zone, which avoids
  off-by-one-day errors.
- **An eval guard.** The assistant's prompt, model and tools can't change without a passing eval run
  (see above).
- **Specs first.** Each module has a short spec and a plan under `specs/`. The rules for the work
  are in `.specify/memory/constitution.md` and `AGENTS.md`.

**Who can do what**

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

**Where things live**

| Folder | What is in it |
|---|---|
| `app/` | Pages and the actions behind them |
| `components/` | Screen parts and screen text |
| `lib/domain/` | The business rules, as pure functions |
| `lib/auth/` | The guard that every request passes through |
| `lib/data/` | The only door to the database |
| `lib/assistant/` | The only door to the AI |
| `evals/` | The assistant's eval questions and runner |
| `specs/` | The spec, plan and contracts of each module |

## What it leaves out

| Left out | Why |
|---|---|
| Attendance and timesheets | Needs devices and shift rules |
| Payroll | Heavy compliance work; connect it later |
| Performance and recruiting | Separate products, used less often |
| Documents and e-signature | Sensitive data that needs its own storage policy |

Also left out: notifications, single sign-on, integrations, rules for more than one country, and
mobile apps. Salary and government ID numbers are never stored.

## Known limits

- The sign-in is a demo, not real security: anyone can pick a sample person. Use sample data only.
- One country and one time zone.
- No notifications.
- The leave policy and the onboarding template are changed in the database, not on a screen.
- The assistant's limits (20 questions an hour, five small-talk lines every ten minutes) are counted in
  memory, so a restart resets them.
- The pet's look, its nap and the other This device settings are kept per browser, not per
  person.
- With `npm run dev`, Next.js prints what a form or a question sent in your local terminal.
