# Module Specification: Interface quality across the product

**Branch**: `feature/006-ui-polish` | **Created**: 2026-12-05 | **Status**: Draft
**PRD requirements covered**: §2 goal "Easy without training", §6 "Interface quality", §9 interface
line (all added 5 Dec 2026), applied to the screens of ER-1–4, LV-1–7, OB-1–3, DA-1–2, AI-1–4
**Input**: "UI polish: not a new phase, but the interface quality the PRD now asks of every screen."

## What this module does

Every screen built in phases 1 to 5 reaches the same bar: HR Admins, managers and employees
(new hires too) finish their main task the first time, without help, on a desktop or a phone.
Stories 1–7 add nothing new; Stories 8 and 9 (added 5 Dec 2026 by the owner) add the controls and features they list. How it looks is decided in
the plan, not here.

## User stories

### Story 1: Each role finishes its main task the first time (P1) · §2, ER-1, LV-2, LV-5, DA-1

As a first-time user, I finish my main task without help, so that nobody needs training.

1. Given Priya has never used PeopleHub, when she adds a new hire, then she lands on their
   checklist without asking for help.
2. Given Arjun has a request waiting, when he opens Home, then he approves it in under 30 seconds.
3. Given Sara has never used PeopleHub, when she opens it, then she finds her balance and sends a
   leave request without help.
4. Given any screen, when it opens, then one main action stands out from everything else on it.

### Story 2: I always know what happened (P1) · §6, LV-4, LV-5, LV-6, OB-3

As any user, after every action I see what happened and what I can do next.

1. Given any form, when I save it, then I see that it worked and where I am now.
2. Given a form with a mistake, when I send it, then each problem shows next to its field in
   plain words that say how to fix it, and nothing I typed is lost.
3. Given a holiday, when Priya removes it, then she can undo that straight away.
4. Given an action that can't be undone (exit, reject, cancel), when I start it, then I see what
   will happen and confirm it in one clear step.

### Story 3: Every list and page has a clear state (P1) · §6, Principle VIII

As any user, I never face a blank or confusing screen.

1. Given a list with nothing in it, when it opens, then it says why and what I can do.
2. Given a search with no match, when it runs, then it says so and how to widen it.
3. Given a slow page, when it loads, then I see that it is loading.
4. Given a page that fails, when it opens, then I see a plain message and a way to try again.

### Story 4: It works on a phone (P2) · §6

As a manager or employee on a phone, I can do everything I can do on a desktop.

1. Given any screen at phone width (390 px), when it opens, then nothing scrolls sideways and
   every action is in reach.
2. Given any table at phone width, when it opens, then each row is readable without zooming.

### Story 5: Everyone can use it (P2) · §6, Principle VIII

As a user with a keyboard, a screen reader or low vision, I can use every screen.

1. Given any screen, when I use only the keyboard, then I reach every action in a sensible order
   and always see where I am.
2. Given any screen, when it is checked, then it meets WCAG 2.2 AA.
3. Given any status, when it shows, then it has a word or icon, never colour alone.

### Story 6: The same thing looks and reads the same everywhere (P2) · §6

As any user, once I learn how something looks on one screen, I know it on every screen.

1. Given dates, numbers of days, statuses, buttons, forms and confirmations, when they appear on
   any two screens, then they look and read the same.
2. Given screen text, when I read it, then it uses the HR users' own plain words.
3. Given a change to how one kind of thing looks, when it is made, then every screen shows it.

### Story 7: Sensitive screens stay calm (P3) · ER-1, LV-5, LV-6, DA-2, Principle VII

As HR or a manager, I see sensitive screens in a neutral tone.

1. Given Exit employee, Reject request, a person's leave, contact details, Cancel request or the
   Activity log, when it opens, then there is no celebration, prompt or tip on it.
2. Given contact details, when another person's profile opens, then phone and emergency contact
   show only to those already allowed to see them.

### Story 8: Each control fits what it asks (P1) · §6, ER-1, ER-3, LV-2 · added 5 Dec 2026 (owner, from using the app)

As any user, every control behaves the way the question it asks does.

1. Given Arjun manages a team, when he opens the menu, then **My team** lists his direct reports
   and whether each is working or on leave today (ER-3). People with no direct reports don't see it.
2. Given a form that asks for a person (a manager, an owner, a filter), when I open it, then I can
   type part of a name to find them instead of scrolling a long list.
3. Given any date field, when I open it on a desktop or a phone, then the app's own calendar opens,
   never the browser's, and days the form would refuse can't be picked.
4. Given the leave form, when the start and end are the same day, then I can choose a half day;
   when they differ, the half-day choice is not offered and is cleared.
5. Given a control that only matters with another (an end date after a start date, a number that
   only applies to one choice), when I fill the form, then it shows or limits itself to match.
6. Given Priya is HR, when she opens Home or Approvals, then she sees only requests from people with
   no manager and from her own team; "See all waiting requests" shows every one so she can step in (LV-5, PRD line added
   5 Dec 2026). Arjun still sees his team's requests.
7. Given Priya has just added a new hire, when anyone opens the sign-in page, then the new hire is on
   the list, so their first day can be shown (§5 sign-in, PRD line added 5 Dec 2026).

### Story 9: Anyone can try it and it holds together (P1) · ER-1, ER-2, LV-1, LV-7, DA-1, §5 · added 5 Dec 2026 (owner: "a workable MVP, not a bunch of features")

1. Given anyone on the sign-in page, when they press **Reset demo data** and confirm, then the sample
   data is back exactly as first set up, for everyone; a second reset within a minute is refused.
2. Given the sign-in page, when it opens, then it says what each person can try, in the demo's order.
3. Given any Home, when it opens, then **What's changed** lists that person's changes from the last
   7 days (a decision on their leave, a new task, someone joining their team, a checklist finished),
   only from what they may see.
4. Given someone who joined this year, when their balance shows, then each limited leave type gives
   days only for the months left from their join month, rounded down to a half day.
5. (Dropped 5 Dec 2026, owner decision: no per-person days.)
6. Given a balance card, when it shows, then it says how its number is worked out: the days given and
   why (company default, joined this year), and each request that used or holds days.
7. Given Priya exiting someone, when the exit screen opens, then it says first what happens to their
   waiting and approved leave and their open tasks (what the app does today; no rule changes).
8. Given Priya on People, when she downloads the list, then she gets a CSV of the people and fields
   she sees on screen.

### Story 10: Every workflow reaches its end (P1) · ER-1, ER-3, ER-4, LV-2, LV-4, LV-5, LV-6, OB-1, OB-2, DA-2, AI-3 · added 5 Dec 2026 (owner, after a workflow review of every screen)

1. Given Arjun approves Sara's request, then the notice names her dates and offers **Undo**, which
   puts it back to waiting; My team shows each report's next leave.
2. Given Sara sends a request, then the notice and her list say who will decide it.
3. Given the leave form, then it shows the balance of the year the dates fall in, warns before Send
   when days run short or dates overlap, and names the holidays it skips.
4. Given an approval row, then it says who else on that team is off on those dates.
5. Given a waiting request on a person's leave page, then the approver can approve or reject it there.
6. Given Priya on a person's leave page, then she can record leave for them (approved at once, with a
   reason) or cancel theirs; both are logged.
7. Given exiting someone with direct reports, then the screen lists them and Priya can move all of them
   to one new manager in one step, then exit the person.
8. Given Add employee with a join date more than 30 days ago, then Priya chooses new hire (checklist)
   or already working here (Active, no checklist).
9. Given the manager field, then it searches all active people; picking an Employee says they will
   become a manager.
10. Given the new hire's tasks, then the contact task links to their contact form, the policy task
    opens the policy (in a dialog since 6 Dec 2026, Story 12 check 40), and everyone has a **My
    profile** link; a stalled checklist says who must act.
11. Given the Activity log, then Priya can filter by who a change is about, and each profile links to
    its history.
12. Given an assistant answer about balances or leave, then useful links show under it (apply, my
    leave), outside the answer text.
13. Given Sara on leave that has started, when she (or Priya for her) ends it early, then the days
    from today on go back to her balance and the days taken stay used; ended on its first day, the
    request is cancelled. Leave that has fully ended can't change (LV-6).
14. Given Arjun approving, when he wants to, then he can add an optional note that Sara sees on My
    leave; Approve stays one click (LV-5).
15. Given the new hire's contact-details task, when they save their phone and emergency contact,
    then the task is done; it has no tick of its own (OB-3).
16. Given any other task marked done by mistake, when the owner presses Undo on the confirming
    message, then the task reopens, and a person it had made Active is Onboarding again (OB-3).
17. Given anyone, when they open **My profile** from the menu, then they see their own details and
    edit their phone and emergency contact right there; the new hire's contact task opens it (ER-3).
18. Given Sara applying from 29 December to 2 January, when she sends it, then it is saved as two
    requests, one per year, each counted against that year's days; both years must be this year or
    next (LV-2).

### Story 11: Each role's main task works in one obvious move (P1) · §2, §6, ER-2, ER-3, LV-2, LV-5, OB-3, DA-1, DA-2, AI-1 · added 5 Dec 2026 (owner, from a full-screen design critique; 47 findings, F1–F47, plus the owner's own notes)

The owner lifted the 3 PM scope freeze for these checks. Checks 1, 4 and 8 replace decisions logged
earlier the same day.

1. Given anyone opens **People**, then it lists people A to Z, a page at a time, with each person's
   manager. Typing in search narrows the list as you type, with no Enter needed. The department
   counts stay as a filter. This replaces "People opens on department bars" (14:05). (ER-2)
2. Given an approval row on Home or Approvals, then it says how many days the person will have left
   after it. **Approve** is the main button and **Reject** the second, the same on every screen. (LV-5)
3. Given Arjun has several requests waiting, when he ticks some and presses **Approve selected**,
   then each one is checked and saved as if he had approved it alone. Any that can't be approved stay
   waiting, and the notice names them and says why. (LV-5, PRD line added 5 Dec 2026)
4. Given Arjun opens **My team**, then each report's next leave includes waiting requests, marked
   "waiting". This replaces "waiting requests are not shown" (T073). (ER-3)
5. Given the sign-in page, then each sample person shows as a card with their role and what to try.
   One click signs in as them. The demo steps show open, not folded away. (§5 sign-in)
6. Given Priya has no requests of her own waiting, when she opens Home or Approvals, then she sees how
   many wait with managers, and one click shows them. (LV-5)
7. Given the assistant, when someone taps a suggested question, then it is sent at once. Their
   question shows straight away while the answer is worked out. (AI-1)
8. Given an approval row, then the button that approves with a note reads **Approve with note**.
   This replaces "Add a note" (13:51). (LV-5)
9. Given the leave form, when the dates overlap one of your own requests, then Send is blocked and
   the "days left after" line is hidden. The end date starts as the start date. The calendar marks
   weekends, holidays and days already booked. (LV-2)
10. Given a new hire opens Home, then it welcomes them and shows how far through their checklist
    they are ("5 of 8 done"). (OB-3, DA-1)
11. Given the Activity log, then each change reads as one plain sentence, such as "Priya approved
    Manish Sharma's half day on Mon 7 Dec". A change of manager alone (Move all, its Undo) says
    where the person went: "Priya Nair moved Shreya Yadav to Meera Iyer's team" (owner, 6 Dec). (DA-2)
12. Given any tab or switch that changes what a page shows, then the page address keeps it, so Back
    and links return to it.
13. Given a phone, then every button and link is at least 24 px tall and wide, and Approve and Reject
    are at least 44 px tall. (§6, WCAG 2.5.8)
14. Given a page someone may not open, then it says who the page is for. Given a person who doesn't
    exist, then it says so and links back to People.
15. Given any click on a switch, tab, filter or button, then nothing already on screen moves:
    controls keep their place, and counts, help lines and messages appear in space kept for them.
    For example, on Approvals the counts sit in the switch ("For you · 0", "All waiting · 4"), and
    the line under the title shows whether or not the list is empty. (§6; owner, 5 Dec 2026)
    Nothing moves as a page loads either, at phone and computer widths: the bars, the pet and the
    page's parts draw in their final place, and a loading outline is the size of what replaces it
    (owner, 6 Dec 2026; layout shift under 0.01).
16. Given any role opens **Home**, then Home is that role's dashboard: the facts DA-1 lists, shown as
    pictures where a picture reads faster than words. No separate dashboard page. (DA-1; owner,
    5 Dec 2026: "a dashboard and visual representations, e.g. leaves on Home")
    - Everyone: balances as meters (kept); "My next leave" as a strip of the coming weeks, approved
      days filled and waiting days outlined.
    - Manager: "Off this week" as a Mon–Fri strip naming who is off each day; each approval row has
      a small meter of days left after it.
    - HR Admin: the same week strip for the company, each new
      hire's checklist as a progress bar, and how many requests wait with managers.
    - New hire: their checklist as a progress bar ("5 of 8 done") with the next task named.
    - My leave: the year as one strip showing the person's own requests.
    Every picture also says its facts in words for screen readers, uses a word or icon besides
    colour, and follows the `dataviz` skill. Cards with nothing to show stay hidden (owner, 14:20).
    These are fixed views of this week and one's own leave, not a team calendar (PRD "After the MVP").
17. Given the leave form, when the days asked for are more than the days left, then Send is off and
    the message says how many days are left (the server already refuses it). (LV-2; owner, 5 Dec 2026)
18. Given a small action (reject, approve with note, cancel a request, end leave early, add, edit
    or remove a holiday), when someone starts it, then it opens in a dialog over the page they are
    on, and closing it leaves them where they were. The old pages for these actions are removed, and
    so is the old contact page that My profile replaced. Exit, Add employee and Apply stay full
    pages. (Story 2 check 4; owner, 5 Dec 2026: "remove unused things, so remove those pages")
19. Given HR's Home, then it no longer shows headcount by department; People keeps the department
    counts as its filter. (DA-1; owner, 5 Dec 2026)
20. Given the sample data, when anyone tries the demo, then no Home card, list or strip is empty for
    the sample people: leave overlaps this week, several people are off on one day, every approver
    (HR's own team too) has requests waiting, new hires are at different stages, and the Activity
    log has history. Reset demo data restores this set. (§5 sign-in; owner, 5 Dec 2026)
21. Given a "See all" link on a card, then it is an arrow icon (↗) with a spoken label that names
    where it goes, and a 24 px target. (owner, 5 Dec 2026)
22. Given a manager or HR on Home, then a month view shows who is off each day of their team, and a
    day with more people than fit shows "+N more". It shows only leave the viewer may already see.
    It is a view on Home, not a calendar section. (DA-1; owner, 5 Dec 2026)
23. Given any card, row or list, then it has room around it: more padding and space between items,
    set once in the shared parts. (§6; owner, 5 Dec 2026: "roomier and cozy")
24. Given My leave, then it opens on the year strip, then balances as meters, then requests grouped
    as coming, waiting and past. (LV-1; owner, 5 Dec 2026)
25. Given any screen text, then it passes a `better-writing` review. (§6)
26. Given the sign-in page, then its picture band is short with soft grain, and one click on a person's
    card signs in as them. (§5 sign-in; owner, 5 Dec 2026)
27. Given any action that ends with a message, then the message shows as a toast that moves nothing on
    the page. A message with Undo stays until it is closed or the page changes; others close after a
    few seconds and pause while pointed at or focused. Screen readers hear each one. (Story 2; check 15)
28. Given a person's name in a list, card or row, then a small initials avatar sits beside it; the name
    stays as text. (§6)
29. Given a phone, when People or the Activity log opens, then its filters sit behind one **Filters**
    button that shows how many are on. (§6, Story 4)
30. Given the finished module, then no page, part or screen text is left that nothing uses. (§6)
31. Given any screen, then everything reads a little bigger by default: body text 16 px, help text
    14 px, headings one step up, buttons and fields one size taller, set once in the theme. Nothing
    scrolls sideways at 390 px. (§6; owner, 5 Dec 2026)
32. Given any Home, then no two cards show the same facts, and Home fits in about one and a half
    screens at 1440 px. **My leave** is one card: balances as meters, the coming-weeks strip, and
    the next two requests with their status; it replaces the separate "My next leave" and "My
    requests" cards. For managers and HR, **Who's off** is one card with a Week | Month switch in
    the page address; the week strip shows first. On a phone, the cards that need the person come
    first. Every idea of check 16 stays, combined. (DA-1; owner, 5 Dec 2026: "my next leave and my
    requests convey the same thing… I have to scroll down too much")
33. Given a screen that shows leave over time (Home's Who's off, My leave, a person's leave,
    Approvals, the Holidays tab), then it has one switch between its default view and a
    **Calendar** view, kept in the page address; the default view shows first. The Calendar is
    one shared month view: approved days filled, waiting days outlined, holidays named, weekends
    dimmed, "+N more" when a day is full, with a text alternative. It shows only what the page
    already shows, as a calendar. Every calendar and strip cell shows its date; hovering, focusing or
    tapping a cell shows what happens that day (who is off and their status, half day, holiday,
    weekend, or no one off), without moving anything. (LV-1, LV-5, LV-7, DA-1; owner, 5 Dec 2026: "like My leave, we
    can have a calendar view and a default one")
34. Given any page below a menu page (a profile, its leave, its history, a checklist, a form), then
    breadcrumbs above the title show where it sits and link back up: People › Sara Khan › Leave.
    When the person came from another menu page, the first crumb is that page (Approvals › Sara
    Khan › Leave), carried in the address and checked against the menu. On a phone, only the
    step back shows. On a profile, its actions read as buttons at full strength (one primary),
    and avatars are large enough to recognise: large in a profile header, medium in lists.
    (owner, 5 Dec 2026: "add breadcrumbs… the buttons look a little duller in profile and avatars
    are small")
35. Given a page with main sections (Leave settings: Leave types, Allocations, Holidays; a person:
    Profile, Leave, History), then tabs separate them, kept in the page address; the small
    segmented switch is only for views and filters inside a section (Week | Month, For you | All
    waiting). Given an approval, then **Approve** is one button with its note attached: pressing it
    approves in one click, and its attached menu offers "Approve with a note". Given HR's Record
    leave form, then its fields sit together with no large empty gap. (owner, 5 Dec 2026)
36. Given Priya exiting someone, then she picks why they are leaving (Resigned, Let go, Retired,
    Contract ended, Other), may add a note, and sets the last working day (today by default; not in
    the future, not before the join date). The profile then shows "Left on <date>", with
    " · <why>" for HR, the Activity log sentence names why, and an Exited person on People shows
    the same. Only HR sees why and the note. (ER-1 red line of 5 Dec 2026)
37. Given any card, table or page, then each fact shows once and every mark carries information
    (owner review of 5 Dec 2026): a request's status and who decides it share one column; empty
    groups are hidden; a card has at most one legend, or none when its words say it. Home's My
    leave card is meters with words plus the next two requests; Who's off this week is one row per
    day with faces and names together; an approval row is two lines with no table header. My leave
    shows balances first, then its requests with List | Calendar; the year view is gone. Calendar
    cells are light, weekends tinted, and leave fills its cell as a labelled mark. A person's pages
    keep one header across their tabs; only the main button changes. Record exit sits in a "More"
    menu beside Edit.
38. Owner review of 5 Dec 2026, afternoon; it overrides earlier checks where they differ:
    - **Approve** opens a short confirm with an optional note; there is no separate note button
      and no ▾ menu (LV-5 red line). Ticking: the tick column's header selects all; the actions
      column's header holds "Approve selected (n)", off until something is ticked.
    - "Days left after" is removed everywhere; a row warns only when the days would run short. An
      approval row reads "Annual · Mon 14 – Tue 15 Dec · 2 days".
    - Home: no What's changed (DA-1 red line). My tasks has This week | Next week; overdue tasks
      show in This week, marked. My leave shows days left per type as small donut charts and a
      small month calendar of the person's own leave. Who's off shows one day: today, or when no
      one is off today, the next day in the coming 14 that has someone off, with that day in its
      title ("No one off this week" when none has); its link opens the calendar on My leave, where
      managers and HR switch Mine | Team. Onboarding is one line per new hire (name, progress,
      "3 of 8"), at most three. HR with no requests of her own sees how many wait with managers.
    - My leave: balances, then tabs Waiting | Coming | Past | Calendar.
    - A person's profile has no tabs; a "Leave" link opens their leave page, whose breadcrumbs
      lead back.
    - The menu has no My profile item; the person's own card at the foot of the menu opens it.
    - Holidays: one list grouped by year, with Add holiday; no note, no view or year switch.
    - My team: the next leave fits one line ("Mon 14 Dec · waiting"); rows keep one height.
39. Owner's last pass, 5 Dec 2026 evening: small interactions. Nothing moves on click, and every
    motion stops when the person asks for reduced motion.
    - Sign-in: picture on one side, chooser on the other (a short band on a phone). People show
      as initials in a row; picking one shows their name, role and one line about them, with one
      "Continue as <first name>" button. No people cards. That one line says what the person can
      try, so it replaces the numbered list of Story 9 check 2.
    - Onboarding list: Status (Overdue or On track) and Waiting on (who, and which task) are two
      columns. The list shows 10 at a time with All | Overdue.
    - Home cards that show a few rows end with "+ N more" when there are more. Who's off shows at
      most five faces, then "+ N".
    - Calendars: arrow buttons and Today; quick clicks add up and load once; the month title
      changes at once and the title counts that month's days or people off.
    - My profile: one Details card with name, manager, join date, phone and emergency contact;
      "Edit contact details" opens a dialog (the new hire's contact task opens it at once).
    - Home's My leave shows a donut only for types with a yearly limit; more than fit go behind
      "+ N more". Dialog buttons sit at the bottom right, Cancel before the main button.
      Breadcrumbs use "/". A profile's "Leave" link carries no arrow.
    - Each person keeps one soft colour on their initials everywhere, the same as on sign-in;
      the menu's name sits on the sign-in navy, and the chosen menu item and switch take it too.
    - Empty lists show a small grainy illustration above one line of words.
    - People has List | Org chart (ER-3 red line): everyone not Exited under their manager, as an
      opening tree (Astryx TreeList) with avatar, name and job title, each a link to the profile;
      the same people the List shows. A profile shows a Reporting line card: manager above, the
      person, direct reports below. The work email stays on one line.
    - The HR assistant is Biscuit (AI-1 red line), a pet at the bottom-right of every page, and the
      menu no longer lists it. Biscuit is a button, "Ask Biscuit", that opens the chat in a bubble
      beside it (a sheet on a phone), with the same server check. It turns its head and eyes toward
      the pointer, perks up when the pointer comes near, greets the person once per visit, blinks,
      wags over buttons and links, naps when idle, perks up at a message and hops at a success. It
      never covers the last row or moves the layout, and it stays still when motion is turned off.
      People can drag Biscuit anywhere along the screen's edges (arrow keys when it has focus); it
      lands at the nearest edge and stays there on later visits. Biscuit has two looks, a yellow pup
      and an atmospheric orb with eyes; each person picks one on My profile ("Biscuit": Pup | Orb),
      kept on that device. Pup is the default.
    - A checklist reads as a list of steps, not a table: each task has a round tick in front of it
      that the person who may mark it done can press (same server check, Undo in the notice); its
      owner, due date and Overdue badge sit in one quiet line under the title. The next task is
      shown first, with its link. Done tasks fold under "Done · N", open on request. The tick draws
      itself, the progress fills to the new value, and the last task gets a small celebration.
      The new hire's own page has one heading, "My checklist". All of it stays still when motion
      is turned off.
    - No arrow icons on links: a card's title is itself the link to its page, underlined on hover
      and focus; the assistant's next-step buttons have no arrow.
    - The browser tab shows today's date on the grainy navy haze, like a desk calendar; the plain
      haze is the fallback icon.
    - An employee's Home is never thin: beside Days left and the month it shows Your requests (coming
      and waiting, with status, or a prompt to apply when there are none) and Coming holidays (the
      next three). Both read only what the person may already see.
    - Small talk ("hi", "how are you", "thanks") gets one short friendly line from Biscuit that
      steers back to leave. The AI writes it with no data; five a person every ten minutes, then
      Biscuit says it's exhausted. Without the AI, a fixed friendly line by first name.
    - Forms are calm and tidy: fields in short labelled groups with an even rhythm, widths that
      fit what goes in them (dates side by side), help under the label, one reserved line for an
      error, and the actions in one bar at the end (pinned to the bottom on a phone). Apply for
      leave shows its live summary beside the form on a wide screen and under it on a phone.
      Dialog forms follow the same rules.
    - Phone first (390 px): every screen reads and works one-handed. No page scrolls sideways;
      tables become stacked rows or scroll inside their card; tap targets are 44 px or more; the
      main action of a page is within thumb reach; dialogs fit the screen; text never overlaps.
    - A thin navy line at the top of the page shows that a page is loading. Quick loads show
      nothing.
    - Counts change with a short fade; buttons, tabs, dialogs, notices, bars and donuts get short,
      quiet motion.

### Story 12: Final polish before the hand-over (P1) · §2, §6, AI-1, AI-3 · added 5 Dec 2026 (owner, after sending the build email)

1. Given anyone asks Biscuit what it can do ("what else can you do?", "help", "what can I ask?"),
   then Biscuit answers at once, without the AI, with what it can help with and two or three example
   questions to tap. It never answers that question with "I can't answer that". (AI-1)
2. Given a question Biscuit can't answer from its sources, then the reply also says what it can
   help with, so the person knows what to ask next. (AI-3)
3. Given the chat is open, then it shows how many questions are left this hour, under the box. At
   zero the send button is disabled and the line says when asking opens again. (AI-1)
   The help reply of check 1 (no AI at all) and small talk don't count toward the 20 questions.
   A question that ends in "Biscuit isn't available" or "out of credits" still shows the new count
   under the box, so the line never stands still while the count runs down (v1.2.1).
4. Given **My profile**, then a "This device" card holds settings kept only in this browser:
   Biscuit's look (Pup, Orb or Off), "Play animations" (on or off), and "Put Biscuit back in the
   corner". Off removes the pet from every page and adds **HR assistant** to the menu, which opens
   the assistant page, so help is still one click away. Nothing here is saved to the account.
5. Given someone opens Home, then the handwritten note beside the greeting (their job title and
   team) writes itself in
   each time, unless animations are off on this device or the system asks for reduced motion.
6. Given a short, quiet motion fits (a number changing, a step ticked, a row arriving), then it plays
   once, never moves what is already on screen, and stays off when animations are off.
7. Given a phone (390 px), then every main screen fits its content without long empty stretches,
   fixed bars don't cover content, and every control works with a thumb.
   Small dialogs, and the confirms (Reset demo data, Exit, Move all), open as sheets from the
   bottom with Cancel and the main button side by side, and More lists only the pages the tab bar
   lacks, plus My profile and Switch user. A tab, switch, filter or month arrow lower down a screen
   changes what is shown and leaves the screen where it is: it never jumps back to the top (owner,
   5 Dec). Turning a list's page starts the next page from its top, and moving to another page opens
   it at its top.
   The org chart shows each person with a medium avatar, and its open and close arrows are 24 px
   with a 40 px hit area (owner audit, 6 Dec 2026).
8. Given an approver ticks two or more requests and presses **Approve selected**, then a dialog
   lists each person, their dates and days, and asks "Approve N requests?" before anything is
   saved. After approving, the notice offers **Undo**, which undoes each one under the same rule as
   a single Undo. (LV-5)
9. Given someone applies for leave, then the date picker marks weekends and company holidays (by
   name) and shows the days left. End dates past the balance can't be picked, and a hint says the
   last date that fits. The summary never shows a negative number; over the balance, it says how
   many days they picked and how many they have. Types with no yearly limit are unaffected. The
   server check on Send is unchanged. (LV-2)
   The hint over the dates keeps room for two lines at every width, so picking a date never moves
   the Start and End fields (v1.2.1).
   Owner audit (6 Dec 2026): the hint sits just over the dates it is about; Half day is a plain
   tick box, greyed while it can't be used; in the date picker the picked day is solid blue with
   white words (4.5:1 or more), on a weekend too.
10. Given a phone, then Biscuit is sized for it: a tap opens the chat, a drag moves him without
    scrolling the page or opening the chat, he never covers the bottom bar or a main button, his
    bubble fits on screen, and the chat fills the screen with the box above the keyboard.
    A quick swipe on him scrolls the page and a hold of about 0.3 s lifts him to drag; while the
    page scrolls he tucks half off the edge. The assistant page has no pet at any width.
    Every page leaves room under its last row, so the row scrolls clear of him, and his hello
    bubble hides while any dialog is open (v1.2.1).
11. Given a phone, then each card shows one main fact and one main action at a glance. Extra
    detail moves behind "+ N more" or a link, and legends that only the desktop needs are dropped.
    Lists show a name and one quiet line per row; the rest is one tap away on the row's page. On
    Home, My tasks lists the next three by due date with no week switch, and the month grid becomes
    a "See calendar" link to My leave (an exception to Story 11 check 32, phones only).
    On My leave and a person's leave, opening one balance card's Details grows only that card, and
    Unpaid says "No limit" once (owner audit, 6 Dec 2026).
12. Nothing that changes data or settings can be triggered from a link: Biscuit's look is set only on
    My profile (no `?pet=`), and Reset demo data opens its confirm only by a click. The demo is not
    indexed by search engines (`/robots.txt` disallows all). The Biscuit lab, a page for trying
    Biscuit's moves while building, was removed before the hand-over.
13. Given an approver opens Home, then "Waiting for your approval" lists the leave that starts
    soonest first (the same start: sent first), so a request for this week is in view, not behind
    "+ N more". Each row's dates read in the main text colour, and Approve and Reject name the
    person and the dates ("Approve Sara Khan's leave, Thu 10 – Fri 11 Dec"). Approvals keeps oldest
    first (003 FR-016). (LV-5)
14. Company holidays show on every month calendar (Home, My leave, Approvals, a person's leave)
    with the holiday's name, and on Home's small month a grey bar with a key (Off, Waiting, Holiday).
    On a phone, where a day's holiday is a grey bar, the month's holidays are named in a list under
    the grid ("Fri 25 Dec · Christmas Day"). The Approvals calendar's key adds Holiday when the month
    has one (v1.2.1).
15. A month's count on one person's calendar counts only approved days as off: "3 days off · 2
    waiting". Waiting days use the dashed style (a light bar on Home), never colour alone.
    A calendar of people counts the same way: "3 people off · 2 waiting", where only someone with
    approved leave that month is off. The count is never cut off: on a narrow calendar it sits on
    its own line under the month's name (v1.2.1).
    Owner audit (6 Dec 2026): Home's small month draws waiting days as a striped bar, like its key,
    so Off, Waiting and Holiday differ by more than colour. On one person's own calendar a day with
    nothing on it says only its date, never "No one off". Approvals says what each count counts:
    the list's line counts requests and the people who sent them ("3 requests from 2 people"), and
    the calendar counts people in its month.
16. Following a next-step link in Biscuit's chat shrinks the chat back to Biscuit and keeps the
    conversation. Home's My tasks keeps its "For" and "Due" columns at fixed widths. My team shows
    "Starts Mon 14 Dec" for someone whose join date is still ahead, on a phone too (v1.2.1).

17. Given a done task on a checklist that isn't finished, then the person who marked it done, or
    HR, can reopen it with a quiet **Reopen** beside it, with no question asked. The notice says
    "Reopened “<task>”." and offers **Undo**. The reopen is logged ("Arjun Mehta reopened
    “Welcome meeting and team introductions” for Dev Malhotra"), and the progress count and Home's
    onboarding bars count it as open again. (OB-3; owner, 5 Dec 2026)
    The notice uses the same curly quotes as the Activity log (v1.2.1).
18. The public actions (the sign-in page, signing in, Switch user, Reset demo data, `/api/status`)
    each ask `can()` first, as a visitor who is not signed in; `can()` allows a visitor those five
    actions on no record, and nothing else. What anyone sees or may do is unchanged (Principle II).
19. Given the sign-in page, then "Added by HR" lists only people added in the app since the last
    reset (their add's log row is no older than their record), never seed history; with none, the
    part is hidden.
20. Given the Activity log, then a reset reads "The demo data was reset" with no person or avatar,
    and the "Who did it" filter never lists or matches it. The stored actor stays the sample HR
    Admin, because the column can't be empty without a migration.
    A change's details list only the facts its sentence doesn't already say; a change with nothing
    more to say has no Show details. On a phone the reset row's time lines up with the other rows
    (owner audit, 6 Dec 2026).
21. Given any date field, then a typed date reads day first in the app's locale (en-GB):
    "07/12/2026" is 7 December, as "14/12/2026" is 14 December.
22. Given the Activity log, then each change's time reads day first in the company's time zone,
    like every other date in the app ("5 Dec 2026, 21:18"), never month first or in UTC.
    Since 6 Dec 2026 (owner audit) the time reads like the app's other dates: "Sat 5 Dec, 21:18",
    with the year only when it isn't this year.
23. Given HR moves a leaving person's team on Record exit, then **Move all N people** first opens a
    dialog, "Move N people to Meera Iyer?", that lists each name; nothing moves before Move. The
    notice after it says "N people now report to Meera Iyer" and offers **Undo**, which moves each
    one back under the same rule as a single manager edit, each with its own activity_log row in one
    transaction. Anyone who can't move back stays, and the next notice says how many. (ER-4)
24. Given HR records an exit, then **Exit** opens a dialog, "Exit Arjun Mehta on Fri 4 Dec?", that
    lists what happens, with Cancel focused first and Exit in the danger colour. The last working day
    starts on the last working day on or before today (a weekend or company holiday steps back).
    The exit page's "no access" message says why, as the other refusals do. (FR-019)
    The page's **Exit employee** and the dialog's **Exit Ananya** are solid danger buttons (white
    words on full red), with Cancel a plain secondary button beside them. No label on the person
    page, the exit page or Move all ends in "…", and no name, title or date there is cut short
    with "…": each has room to show in full. The person page's **More** is a menu button the same
    height and weight as the buttons beside it. (owner, 6 Dec 2026, after the tour video)
    Every last step that removes or undoes something is a solid danger button: Reject in the Reject
    dialog, Cancel request, Remove holiday and Reset demo data, as well as Exit. The button that only
    opens such a dialog stays secondary, and the way out beside the danger button ("Keep the data",
    "Keep request") is a secondary button with a visible border (owner audit, 6 Dec 2026).
25. Given a form shows a problem under a field, then the problem clears as soon as that field is
    filled in, and the count under the buttons ("2 fields need attention") goes down with it. The
    problem line sits clear of the field's focus ring.
    A problem under a field keeps clear space before the next field or group heading, and a form's
    card ends close under its buttons, with no empty band (owner audit, 6 Dec 2026).
26. Given a tablet (768 to 1100 px), then names, dates and statuses never break mid-word: the menu
    becomes a rail of icons (each keeps its name on hover and for screen readers), and lists drop
    their lower-value columns (People: Department and Manager; Onboarding and Approvals: Manager).
    A date stays whole; a range breaks only at its dash. A long name wraps between words in a list;
    where it must stay on one line (Home's onboarding card) it ends in "…" and shows in full on
    hover. Phones (under 768 px) are check 7.
    At every width, the People list's Status for someone who left fits on at most two lines: the
    "Exited" badge, then "Left 7 Sep 2026 · Contract ended" (no weekday), and never runs past the
    list's right edge. (owner, 6 Dec 2026)
    At 1024 px the Activity log's filters sit in even rows with no field alone on a row, every
    "Kind of change" choice shows in full, and a change's time stays on one line. A work email
    wraps only at its "@" or a dot, never mid-word (owner audit, 6 Dec 2026).
27. Given a checklist, then "Next for you" is the viewer's own open task, overdue first, then the
    soonest due (when they have none, "Next" is the soonest due). The new hire's Home says when
    their next task is overdue. A tick the person can't press says who ticks it ("Arjun Mehta ticks
    this"), and the owner chip names that person ("You" on the new hire's own list; HR and IT stay
    teams).
28. A disabled button's reason is a visible line next to it: Approve selected says "Tick one or more
    requests first" under it, and Download CSV says why there is nothing to download. In Apply's date picker,
    days already booked can't be picked and read "Your leave". The Approve and Reject dialogs show
    the person's balance for that type.
    The dialogs' days left are the ones the person's own balance shows, with waiting days (this
    request's too) taken off: Approve says "Sara has 11 days of Annual left, with this request taken
    off"; Reject says "Sara has 11 days of Annual left; 13 after this" and "Sara keeps these days"
    (v1.2.1).
    Since 6 Dec 2026 (owner audit) Reject names the person once: "Sara has 11 Annual days left,
    and 13 if you reject this. They'll see your comment." Download CSV is a plain download link, so
    the People page never fetches the file ahead of a click.
29. A screen reader hears each control's own name: optional fields aren't announced as required,
    each holiday's Edit and Remove name the holiday, two requests from one person differ by their
    dates, the selected department chip is announced as pressed, and calendar days can be reached
    by keyboard.
30. A notice that came with the page address shows once: after it shows, the address drops it, so a
    refresh doesn't show it again. The view the person picked (This week or Next week) stays.
31. Every list's pager looks the same, sits in the same place under the list and says the total
    ("1–10 of 135"). On Leave settings, each tab's Add button sits in the same place. The sample
    people have a phone number and emergency contact, except the new hire whose task is to add them.
    On that task, the contact form says both are needed to finish the task.
    After a reset, the first person in the People list has past and coming leave of their own, and no
    join date, exit date, task due date or leave date falls on a weekend or company holiday: a date
    from the reset day on moves on to the next working day, and an earlier one back to the working
    day before it, so past things stay past (owner audit, 6 Dec 2026).
32. Wording: "cancelled their leave" when someone cancels their own; "reopened … for a decision" rather than "undid the approval" (a task's Undo reads "reopened", like check 17's Reopen, and an Undo of a reopen "marked … as done", since 6 Dec 2026);
    "You can't send yet" with the reason beside it; "Left in 2026 after this"; a request's dates
    say when the leave starts ("started 4 days ago"), so they don't read as when it was sent; the done notice names the task; the Reject comment is marked required; a
    title already naming the department isn't followed by it again ("Head of People", not "Head of
    People · People").
    Owner audit (6 Dec 2026): a meter's tip names only the parts that aren't zero ("Casual: 6 of 6
    left", "Annual: 14 of 18 left, 1 waiting, 3 used"); a join date reads "Joined Fri 4 Dec"
    everywhere, with no "on". The third tab of a person's requests is **Closed**: leave that has
    ended, and every cancelled or rejected request whatever its dates, so nothing in it reads as
    still to come under "Past". The requests open on the first tab that has something in it.
33. Owner's pass (5 Dec 2026): a button in Biscuit's chat never shows a scrollbar of its own; a
    search or filter row keeps no empty problem line under its fields, so the list sits close under
    it; a table's header row never greys on hover; and Home's role note writes itself in like ink,
    left to right at a steady pace with a soft leading edge, in full colour from the first letter. Biscuit's chat times use the 24-hour clock like the rest of the app; a wide Days left card spaces its
    rings evenly; and the sample data always has someone on Arjun's team off in the next two weeks, so
    his Who's off is never empty, even on a weekend.
34. Design polish of Home and sign-in (5 Dec 2026), in the current look, nothing new added:
    - Sign-in: the chosen person's card centres its words in its box; "Continue as …" is a full-size
      button on a computer; on a phone the six sample people sit on one row, and the name band's
      words line up with the form under it.
    - Headings and short paragraphs wrap in balanced lines, never leaving one word alone on a line.
    - Home: the buttons beside the greeting line up with the greeting, with the date above both.
    - Home: in a wide "Days left" card the rings spread across the card, as they do in the narrow one.
    - Home, Your requests: each request's status sits on the line with its leave type at every width.
    - Home, Coming holidays: the dates use even-width numbers, so they line up down the list.
35. Loading feedback (owner, 5 Dec 2026): given someone picks a tab, a switch, a filter, a month or
    a list page, then the choice shows as picked at once. If the new view takes longer than a blink
    (about 0.1 s), the part it changes dims a little under a soft shimmer, like the loading shapes,
    and screen readers hear it is busy; it clears when the new view arrives. Nothing changes size or
    moves while it waits. With animations off or reduced motion, it only dims. A new page shows
    loading shapes laid out like the page it opens, at every width.
36. Quiet motion (owner, 5 Dec 2026), within check 6: on arriving at a page, its cards rise into
    place once, one after another, quickly; a change of view on the same page doesn't replay it.
    Notices slide in, counts in tabs and switches roll to the new number, rows and cards ease
    their hover colour, and the confirms on a phone fade in with a short rise from the bottom, as the
    other dialogs do. Picking a choice never shifts a label, even by a pixel. Every move is a fade or a slide,
    and all of it is off with animations off or reduced motion.
37. Biscuit's looks (owner, 5 Dec 2026: "make the pet better and cute, big eyes… different style";
    the owner picks which ones ship). Given **My profile**, This device, then Biscuit's look offers
    Orange, Pup, Corgi, Orb, Mochi and Off, as small tiles with each look's face; this adds three
    looks to the two of Story 11 check 39. Orange is the default (owner, 6 Dec 2026), in place of
    Pup: a device with no pick, with blocked storage or with a look no longer offered shows Orange,
    and a device that already picked Pup or Orb keeps it. The owner's pick trims the list.
    - **Corgi**: a chibi corgi, a huge round head on a tiny body, big sparkly eyes, ears that perk
      and flop, a fluffy chest. **Mochi**: a soft pink rice cake with a two-leaf sprout, bean eyes
      low on its face and nub hands; it squashes, stretches and wobbles. **Orange**: a ginger tabby
      kitten with a cream muzzle and bib, whiskers and a curling tail, named after the owner's cat;
      a hover gets a slow, trusting blink.
    - Pup, Corgi, Mochi and Orange have soft fur at the edges (tufts at the cheeks and crown, fluffy
      chests or a fuzzy top) and gentle shading; the orb stays glassy. Each reads clearly at phone
      size.
    - Every look follows the pointer, blinks every 2 to 5 seconds (now and then twice), glances
      about a little at rest, breathes slowly, tilts and looks up and aside while an answer loads,
      gives a small hop with three little stars when an answer arrives, naps, and has its own sad
      (out of credits) and tired (small-talk limit) pose. The chat header's face matches the look
      and blinks with it.
    - The assistant takes the look's name everywhere on screen (6 Dec 2026), one name per device:
      Orange as Orange (so by default), and Biscuit as Pup, Corgi, Orb or Mochi or with the pet
      Off. A person who keeps Orange never meets the name Biscuit. The name shows in the hello
      bubble ("Hi Sara! I'm Orange…"), the pet's button ("Ask Orange"), the chat header, the name
      on its messages, its box ("Ask Orange about your leave…"), the zzz, This device's buttons,
      the HR assistant page's line under the heading ("Orange answers from your leave…"), the name
      on that page's answers, and the leave policy dialog's link ("Questions? Ask Orange"). Words
      that can't know the look name no one: This device's picker is headed "Pet", the page's error
      is "We can't load the HR assistant.", and the server's replies are "The HR assistant isn't
      available right now…" and "I've run out of credits for now ☹️…". The HR assistant page shows
      the right name from the first paint: the other name never flashes and nothing moves.
    - Small talk (hello, thanks, chat) uses the chosen look's name and manner (owner, 6 Dec 2026):
      as Orange, a gentle ginger kitten who says "Mew" and never "Woof" or pup; as Pup or Corgi,
      Biscuit the pup, as before; as Mochi, Orb or Off, Biscuit, a cheerful helper with no animal
      sound. The chat sends the look with each message, on the HR assistant page too, so the page's
      small talk uses the name the page shows; the server takes only
      a look on the list (anything else is Orange), and the look never changes who is asking, what
      is read or what is allowed. Small talk also knows the cat ("good kitty", "meow", "hi Orange").
    - The page keeps room below its last row for the tallest look, whatever the pick (Off too, so
      a pick never moves the page), and on a computer a message (toast) stops short of the pet's
      corner, so neither hides behind the other.
    - Nothing moves with reduced motion or "Play animations" off, and no move shifts the page.
    - The pet is never cut off: in every look and mood (a hop, a wag, listening, a cheer) its ears,
      paws and tail stay whole and inside the window with a small margin, at 1440 and 390 px, and
      none of it pokes out under the open chat. (owner, 6 Dec 2026, after the tour video)
38. Biscuit can nap out of the way (owner, 5 Dec 2026). Given the pet, then a double click or double
    tap sends it to sleep off-screen: its eyes close and it sinks below the bottom edge. Only a small
    "zzz" tab stays at the bottom edge under where it was, above a phone's tab bar or a form's
    pinned button bar. The zzz is a button, "Wake Biscuit" ("Wake Orange" as Orange), that works
    with the keyboard; it brings the pet back to the same spot with a little stretch. This device
    has the same move as a button, "Let him nap" or "Wake him". The nap is kept on this device, like
    the look. A double click no longer sends the pet to the corner; "Put Biscuit back in the
    corner" on This device still does, and the zzz follows. While it naps nothing of it moves, and a
    napping pet never shows while a page loads. With storage blocked the nap works until the page
    is left. With reduced motion or "Play animations" off, the pet simply goes and comes back.
39. Biscuit's chat lines up (owner, 6 Dec 2026): the name, each reply, its source line, its links and
    the questions to tap share one left edge, and the asker's messages end where the box ends.
    Questions to tap are one column of buttons of equal width with their words at the left, under a
    reply or centred under "Try asking"; none looks picked until it has focus. A reply keeps the same
    space to what follows it as one message to the next. Messages start under the header and fade
    softly as they scroll under it, so none looks cut off. On a phone the header's line under the
    name fits on one line ("Your leave, holidays and policy"). A message's time sits at the end of
    its last line: on hover with a mouse, always on a touch screen.
    The box to type in reads as one tidy composer (owner, 6 Dec 2026, after the tour video): the
    hint ("Ask Orange about your leave…") and typed words start at the box's inner left edge, the
    send button lines up with the line being typed, and "17 questions left this hour" starts at
    the box's left edge. The same in the pet's chat and on the HR assistant page, at 1440 and
    390 px, and nothing moves when typing starts or the count changes.
40. The leave policy opens in a dialog (owner, 6 Dec 2026: "when clicking on task new hire it opens
    hr assistant… very bad ux ui"). Given the new hire's "Read the leave policy" task, when they
    click it on Home (Open next task, or its title under My tasks) or on My checklist (Go to task,
    or its title), then the leave policy opens in a dialog over the page they are on, a bottom sheet
    on a phone, like the other small actions. It never opens the HR assistant page.
    - The dialog has one title, the policy's own ("Leave policy"), and the policy text as HR saved
      it, in full-strength body text at a comfortable line length. A blank line starts a new
      paragraph and lines that start with "- " show as a list. No rule or number is typed into the
      app. The yearly days stay in the policy text: the days set on each leave type are HR's
      settings, which only HR may read, so the dialog shows no separate figures.
    - The main button, "I've read it", marks the task done exactly as its tick does: the same check
      (only the new hire who owns the open task), the same log entry, and then My checklist with the
      same notice and Undo.
    - A quiet link, "Questions? Ask Orange" (the pet's name for the look, check 37), closes the
      dialog and opens the pet's chat. With the pet off, it opens the HR assistant page.
    - Anyone can read the same dialog from **My leave** ("Leave policy"), without the button.
    - The new hire's contact task opens its contact dialog the same way, on the page it shows on.
      Saving does the task as before and stays on that page (owner, 6 Dec 2026: a task opens and
      finishes where you are): the dialog closes, the usual notice shows ("Contact details saved.
      That onboarding task is done too."), and the checklist and Home update where they are, so the
      task ticks and "Next for you" moves on. A problem with a value shows in the dialog. When the
      save finishes the last open task, it lands on the finished checklist, as marking the last task
      does. Saving from My profile lands on My profile with its notice, as before. Every other task
      is ticked in place by whoever owns it (HR Admins tick the IT tasks: there is no IT sign-in),
      with the same notice and Undo; a task the viewer can't tick shows no button.
    - Only a click opens the dialog: no address opens it or marks the task. The HR assistant page is
      the chat only; an old link to it with `?topic=leave_policy` opens the plain chat.
    - Opening and closing the dialog moves nothing behind it.
    - The dialog reads well at 1440 and 390 px: the title once, lines of a comfortable length,
      "I've read it" a solid main button and "Questions? Ask Orange" clearly a quiet link.

41. Audit before the 4K video (owner, 6 Dec 2026: "just finish"):
    - Every task finishes where you are. "Mark as done" (Home, a checklist), "I've read it", "Reopen"
      and their Undo keep the page, its address and its scroll; the task ticks in place and the
      notice offers Undo as before. When a new hire finishes their own last task they become
      Active, and only then they land on their finished checklist, as with the contact task.
    - Nothing moves as a page loads at 1024 px either: the menu draws as the rail it will be. The
      folded rail shows no strip where the app name was. On a phone the onboarding list and a
      person's page don't shift at the bottom.
    - The pet never covers a button, link, badge or pager once the page is scrolled to its end, at
      1440, 1024 and 390 px; the nap's zzz tab shows whole at the bottom edge.
    - Home: My tasks is as tall as its rows; its count is the open tab's count. The new hire's
      card is "Your first weeks" (not a second "Welcome" under the greeting), it names the next
      task, and My tasks leaves that task out. The same action has one name: "Go to task".
    - Loading outlines are the size of what replaces them, on each role's Home, My leave, People,
      Approvals and the checklist.
    - The Onboarding list keeps a name on one line, at 1440 and 1024 px.
    - A person's History is a tab beside Profile and Leave under the one header (check 35 of
      Story 11): it lists the Activity log rows about that person, to the same people the Activity
      log's filter for that person shows them to (HR). "Change history" no longer leaves the page.
    - On a phone, Approve and Reject on Home and the small info and calendar icons have a 40 px or
      larger tap area, with no change to how they look on a computer.
    - Sign-in: "Added by HR" lines up with the row of people above it.

Throughout Story 12: prevent the mistake rather than refuse it. An action that commits several
things, or is hard to undo, asks first or offers Undo, and a disabled button says why, next to it.

## Rules

- **R-1**: No rule, permission, number or saved data changes. Every screen shows the same facts to
  exactly the same people. Only two things change where a user lands or what a notice offers:
  Add employee lands on the new hire's checklist, and removing a holiday offers Undo. Story 12
  check 17 (owner, 5 Dec 2026) lets the person who marked a task done, or HR, reopen it until the
  checklist is finished. Managers
  also get a **My team** menu page with the team facts their own profile already shows them
  (Story 8, added 5 Dec 2026). HR's default approval list narrows to requests with no manager, and people added in the app join the sign-in list (Story 8, checks 6 and 7); who may approve does not change. Story 9 adds the features in its checks, each traced to a red PRD line of 5 Dec 2026; the new rules are the late-joiner days, the reset and what each Home's changes may show. Story 10 adds the owner-approved changes of 5 Dec 2026: undoing an approval, moving all reports before an exit, HR recording or cancelling leave for someone, choosing new hire or existing employee, and a manager picker over all active people. Story 11 (added 5 Dec 2026, owner) adds one feature, **Approve selected**: each request in it passes the same `can()` check, balance check and log row as a single approval, each in its own transaction. Its other checks change only what a screen shows of facts that person may already see. A control may hide or block only what the server already refuses, or a date range that would run backwards.
- **R-2**: Undo is offered only where an existing action can put things back: removing a holiday
  (it comes back with the same name and date; the Activity log shows the removal and the add).
  Every other action that changes data keeps one clear confirm step. Added 5 Dec 2026 (code
  review): a holiday's Undo restores only a removal this HR Admin made in the last 30 minutes,
  taken from the Activity log, never from the page address; an approval's Undo never applies to
  leave HR recorded, which HR cancels instead.
- **R-3**: Every screen has exactly one main action; an approval list may have one per row.
- **R-4**: Every check runs as each role that uses the screen, at 1440 px and 390 px wide, with
  screenshots.
- **R-5**: A screen counts as done only when it passes R-3, Stories 2–6 and a `better-interface`
  review.

## Screens in scope

Sign in · Home (HR Admin, Manager, Employee, new hire) · `/approvals` · `/people` · `/people/new` ·
`/people/[id]` · `/people/[id]/edit` · `/people/[id]/exit` · `/people/[id]/leave` ·
`/people/[id]/leave/record` · `/my-team` · `/my-leave` · `/my-leave/apply` · `/onboarding` ·
`/onboarding/[id]` · `/leave-settings` · `/leave-settings/types/new` ·
`/leave-settings/types/[id]/edit` · `/activity-log` · `/assistant` · the menu, header and
Switch user · Not found, No access and Something went wrong. The small actions that were pages
(reject, contact details, cancel a request, allocations, add, edit or remove a holiday) are now
dialogs on the page they start from (Story 11 check 18).

## Left out

- New features, screens, notifications, reports or a team calendar (PRD "After the MVP"), apart
  from those Stories 8–11 name.
- Changes to the assistant's answers, tools or prompt (its evals stay as they are).
  Exceptions (owner, 5 Dec 2026), each covered by eval runs: the help reply of Story 12; the
  balances tool's words that the days left already have waiting days taken off; the small-talk
  prompt (check 39); one prompt line so a balance answer gives the days left after waiting days
  (T195); and the date lines moved to the end of the prompt, so OpenAI bills its repeated start
  for less (T196).
- Specific visual choices (colour, type, spacing, layout, a mascot): decided in the plan.

## Assumptions

- Phone width is 390 px and desktop is 1440 px, as in earlier browser checks.
- The demo sign-in stays; only its look and words may change.
- Light mode is required; a dark mode is optional and decided in the plan.
