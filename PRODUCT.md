# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three roles, from the PRD (`../PeopleHub-PRD.md`, section 2), at a company of 50 to 500
employees that runs HR on spreadsheets, email and chat:

- **HR admin (Priya):** keeps the directory, sets up leave, tracks onboarding, checks the
  activity log. A team of 2 looks after about 150 people.
- **Manager (Arjun, team of 5 to 12):** approves leave fast, sees who is off, tracks new joiners.
- **Employee (Sara):** checks balances, applies for leave, finishes onboarding tasks.

A second, equal audience: people who open the live demo cold to judge it. They sign in as a
sample person from the sign-in page and try that role's main task with no help. Design for both:
real daily HR work, and a first try that succeeds without a guide.

## Product Purpose

One place for an employee's time from hire to exit: one trusted directory with reporting lines,
leave with no manual maths, an onboarding checklist for every new hire, a home page by role, a log
of every change, and an HR assistant for leave questions. A person still submits and approves
everything.

Success (PRD section 2): HR finds anyone and their manager in under 10 seconds; every balance is
worked out by the system; a manager approves from the home page in under 30 seconds; every new
hire has a checklist with an owner and due date per task; each role finishes its main task on
first use with no help.

## Positioning

Three things together, as one promise:

1. **Numbers you can trust.** Balances are never typed in. The system works them out and each
   leave card shows how: the days given for the year and each request that used or holds days.
2. **An assistant that only says what it can back up.** It answers from the leave policy, the
   holiday list and the asker's own data, names its source, and says so when it doesn't know.
3. **No training needed.** Every screen has one clear main action and says what happened after
   each action. Reversible actions can be undone from the message that confirms them.

## Operating Context

- Demo sign-in page lists sample people by role, says what each can try in demo order, and has a
  Reset demo data button. People added in the app also appear there.
- Five-minute demo: Sara asks the assistant and applies for 2 days; Arjun approves from his home
  page and sees Sara on leave; Priya adds a new engineer, opens the checklist, then the activity log.
- One country, one company time zone; dates are calendar dates.
- Live site on Render; data in Supabase Postgres; Next.js App Router. The HR assistant calls the
  OpenAI API from the server only.

## Capabilities and Constraints

- **Design system:** build screens from Astryx components, templates and themes (`themes/`,
  `astryx.config.mjs`), not hand-made wrappers. Binding.
- **Permissions:** every request passes one server-side check, `can(user, action, target)`. The
  screen hides only what the server would refuse. Design never invents a permission, a number or
  a rule; rules live in the domain rules module. Binding.
- **Words:** screen text uses the HR users' own plain words. Never use the pitch audience's
  product names or sales terms. Binding.
- **Interface quality (PRD section 6):** works at desktop and phone widths with nothing scrolling
  sideways; every list and page has empty, loading and error states; every action gives visible
  feedback; the same kind of thing (date, number, status, button, form) looks and reads the same
  everywhere.
- **Out of scope:** attendance, payroll, performance, recruiting, documents and e-signature,
  notifications, single sign-on, integrations, multi-country rules, mobile apps. Salary and
  government ID numbers are never stored.
- **Scope rule:** every screen and feature traces to the PRD. New scope needs a PRD change first.

## Evidence on Hand

- Sample company data from `npm run db:seed`; six sample people listed in `README.md`.
- All people and data are made up. Do not add testimonials, customers, usage numbers or client
  names.

## Product Principles

1. Show the working. A number on screen can be traced to where it came from.
2. One main action per screen, and say what happened after it.
3. The server decides; the screen reflects. Never show a choice the server would refuse.
4. Plain HR words over system words.
5. A first-time visitor in any role succeeds without help.

## Accessibility & Inclusion

The PRD (section 6) requires WCAG 2.2 AA on every screen, checked in a browser as each role at
desktop and phone widths.
