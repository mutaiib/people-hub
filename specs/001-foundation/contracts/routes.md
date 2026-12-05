# Contract: Route map

Every address in phase 1, who may open it, and what everyone else sees. Later modules add their
own addresses in their own `contracts/routes.md`.

## Addresses

| Address | What it is | Who may open it | Guard call |
|---|---|---|---|
| `/sign-in` | The list of six sample users | Everyone | public |
| `/api/status` | Version and health | Everyone | public |
| `/` | Home | Any signed-in person | `section.view` `home` |
| `/people` | People (phase 2) | Any signed-in person | `section.view` `people` |
| `/my-leave` | My leave (phase 3) | Any signed-in person | `section.view` `my_leave` |
| `/approvals` | Approvals (phase 3) | HR Admin, Manager | `section.view` `approvals` |
| `/leave-settings` | Leave settings (phase 3) | HR Admin | `section.view` `leave_settings` |
| `/onboarding` | Onboarding (phase 4) | HR Admin, Manager, Employee while onboarding | `section.view` `onboarding` |
| `/activity-log` | Activity log (phase 4) | HR Admin | `section.view` `activity_log` |
| `/assistant` | HR assistant (phase 5) | Any signed-in person | `section.view` `assistant` |
| anything else | – | – | signed-in check, then "Page not found" |

## What a visitor sees

| Visitor | Allowed address | Address their role may not open | Unknown address |
|---|---|---|---|
| Not signed in | – | Sent to `/sign-in` | Sent to `/sign-in` |
| Signed in | The page | "You don't have access to this" + "Go to Home" | "Page not found" + "Go to Home" |
| Exited, or the person no longer exists | Sent to `/sign-in` | Sent to `/sign-in` | Sent to `/sign-in` |

- No address ends in a crash or a blank page (FR-013, SC-004).
- If something breaks while a page loads, the person sees "Something went wrong" and a
  "Try again" button.
- All signed-in pages are sent with `Cache-Control: no-store`.

## Every signed-in page shows (FR-006)

- The app name, "PeopleHub".
- The person's full name and role ("HR Admin", "Manager", "Employee").
- The menu: only sections that `can(user, 'section.view', section)` allows, in the order above.
- A "Switch user" button.

On a narrow window, all four sit behind the design system's menu button. One press or Enter
opens it.

## Browser tab titles

Each page's tab title is its heading, then " · PeopleHub". The sign-in page uses the short form
"Sign in":

| Page | Tab title |
|---|---|
| `/sign-in` | "Sign in · PeopleHub" |
| A section page | The section's title, for example "People · PeopleHub" or "Home · PeopleHub" |
| Unknown address | "Page not found · PeopleHub" |

A page that shows "You don't have access to this" or "Something went wrong" keeps the title of
its address. The screen that replaces the whole app after a crash is titled "PeopleHub".

## Loading, and text the design system supplies

- While a page loads, the loading screen carries the text "Loading" for screen readers only. It
  is not shown on screen.
- Astryx supplies some text itself. It is allowed and is not listed word for word here: "Skip to
  content", the labels of the navigation and its menu button, and "Loading", which a button
  speaks to screen readers while its form is being sent.

## Placeholder pages (FR-008)

Each section shows its title and one line naming the phase that adds it:

| Section | Text |
|---|---|
| Home | "Your home page arrives in phase 4. For now, use the menu to look around." |
| People | "The employee directory arrives in phase 2." |
| My leave | "Leave balances and requests arrive in phase 3." |
| Approvals | "Leave approvals arrive in phase 3." |
| Leave settings | "Leave types and holidays arrive in phase 3." |
| Onboarding | "Onboarding checklists arrive in phase 4." |
| Activity log | "The activity log arrives in phase 4." |
| HR assistant | "The HR assistant arrives in phase 5." |

Phases 2 to 5 replaced each placeholder with its section.

## Actions

| Action | From | What it does | Refusals |
|---|---|---|---|
| Sign in | `/sign-in`, one button per person: "Sign in as Priya, HR Admin" | Sets the session, goes to `/` | An id that is not one of the six, or an Exited person: back to `/sign-in` with "That person can't sign in. Choose someone else." |
| Switch user | Every signed-in page | Ends the session, goes to `/sign-in` | – |

Both are form posts. The new page appears without a full page load. Because each action sets or
deletes the session cookie, the browser drops every page it had kept for the previous person.

Sign-in decides with one pure rule, `checkSignIn(employeeId, demoUsers)` in
`lib/domain/sign-in.ts`. It refuses a value that is not a UUID, an id that is not one of the six
sign-in users, and an Exited person. It is tested first, like `can()`.

## The sign-in page (FR-001, FR-002, FR-005)

- Heading: "Sign in to PeopleHub".
- A notice: "This is a demo. Everyone here is made up, and all data is sample data."
- Six entries in `demo_login_order`: Priya, Arjun and Sara first, then the three edge-case users.
  Each shows the button text "Sign in as <first name>, <role>" and the person's label.
- States: loading; error ("We can't load the sample users. Try again."); empty ("No sample users
  yet. Load the sample data first.").

Changed in 006 (Story 8 check 7; Story 9 checks 1 and 2; Story 11 checks 5 and 26): people HR
adds also appear on the list and may sign in. Each person shows as a card with their role and
what to try, and one click signs in. The page has a **Reset demo data** button. The page's words
now live in `components/sign-in/text.ts`.
