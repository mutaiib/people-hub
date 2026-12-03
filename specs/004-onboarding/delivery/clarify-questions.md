# Clarify questions: Onboarding and oversight (Phase 4)

**From**: planner4 | **Date**: 2026-12-04 | **Spec**: [../spec.md](../spec.md)
**For**: the owner. Agents don't answer these.

Five questions. Each has a recommended answer, and the spec already uses that answer as a working
assumption. Reply with one line, for example: `Q1: yes, Q2: A, Q3: yes, Q4: B, Q5: A`. "yes" takes
the recommendation. Nothing is written into the spec's Clarifications section until you answer.

---

### Question 1 of 5: A screen to edit the template

**Where this comes from**: spec FR-004 and Assumptions "No template screen". PRD OB-1 says the
checklist is made "from a template". The constitution, Principle VI, says "HR MUST be able to
change ... the onboarding template ... as data. None of these changes may need new code."

**What's unclear**: whether phase 4 builds a screen where Priya edits the 8 template tasks. The
template is already stored as data, so changing it needs no new code. But today only someone with
database access can change it. Example: the client says "we also want a 'Book the induction
session' task". Can Priya add it herself?

**Why it matters**: it decides whether phase 4 has one more screen, with its form, rules, tests,
log entries and a new permission. PRD §5 has no row for it, and the constitution says the
permission check must match §5 exactly.

**If we leave it open**: the plan builds no template screen, and a reviewer may read Principle VI
as broken.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | No screen in the MVP. The template stays data that the owner changes in the database or the sample data | Nothing extra to build. OB-1 to OB-3 are met. A template change needs the owner, not new code. The plan records this reading of Principle VI |
| B | HR can edit the template tasks on a screen: title, owner and days after the join date. No adding or removing | One more screen, form, rule tests and log entry kind. A new permission that PRD §5 doesn't list, so the PRD needs a row first |
| C | As B, and HR can add and remove template tasks | Most work. Checklists then differ in length, so "8-task checklist" in OB-1 stops being true for later hires |

**Recommended:** Option A. OB-1 to OB-3 ask for a checklist from a template, not for a template
editor, and §5 has no permission for one. The brief for this phase asks for the minimum that
meets the PRD. B and C need a PRD change first (AGENTS.md, "Scope comes from the PRD only").

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 2 of 5: Manager tasks with no manager

**Where this comes from**: spec User Story 2 scenario 11, FR-031 and Edge Cases "A new hire with
no manager". PRD §5 says who completes tasks: "HR and IT tasks" for HR, "Own joiners" for a
Manager, "Own tasks" for an Employee. Phase 1's permission rule lets only the new hire's own
manager mark a Manager task.

**What's unclear**: who marks the two Manager tasks when the new hire has no manager. "No manager"
is a valid choice on the add form. Example: Priya adds a new head of Sales with no manager.
Nobody can mark "Welcome meeting and team introductions" done, so that person can never become
Active.

**Why it matters**: OB-3 says status changes to Active when all tasks are done. Without an answer,
some people stay Onboarding for ever. The answer changes the permission rule from phase 1 and its
tests.

**If we leave it open**: the plan keeps phase 1's rule, and a new hire with no manager is stuck.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | An HR Admin marks the Manager tasks of a new hire who has no manager. Where there is a manager, only that manager does | One more line in the permission rule and its tests. Nobody is stuck. It matches leave, where "requests with no manager go to HR" (LV-5) |
| B | An HR Admin can mark any Manager task, for anyone | Simpler rule, and HR can unblock a slow manager. But §5 gives HR "HR and IT tasks" only, so this goes past the PRD |
| C | Keep phase 1's rule. HR must give the person a manager first | Nothing extra to build. A person at the top of the company can't finish onboarding at all |

**Recommended:** Option A. It closes the dead end with the smallest change, and it copies the
PRD's own answer for leave with no manager (LV-5). B widens HR's rights beyond §5.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 3 of 5: What "my tasks" means

**Where this comes from**: spec User Story 3 scenarios 4 to 6 and FR-021. PRD DA-1 says the home
page shows "Employee: balances, my requests, my tasks", and that Manager and HR add more to
that.

**What's unclear**: what "my tasks" holds for someone who is not a new hire. For Kabir it is his
own checklist tasks. For Arjun and Priya the PRD doesn't say. Example: Kabir's "Welcome meeting
and team introductions" is open and its owner is Manager. Does it show under "My tasks" on
Arjun's home page?

**Why it matters**: it decides what Home shows for everyone who is not a new hire, and whether
managers and HR see their onboarding work without opening Onboarding. It affects one rule and
its tests.

**If we leave it open**: the plan picks one. Arjun and Priya may see an empty "My tasks" for
ever, or a list they didn't expect.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | The open onboarding tasks I may mark done. New hire: my own. Manager: Manager tasks of my new hires. HR Admin: HR and IT tasks of every new hire | Home shows each person their onboarding work. Both HR Admins see the same HR and IT tasks. Sara (Active, not a manager) sees "You have no tasks." |
| B | Only my own checklist tasks while I am onboarding | Simplest. Arjun's and Priya's "My tasks" is always empty. They find their tasks in Onboarding |
| C | As A, with a "Mark as done" button on each row of Home | Fastest for the user. A second place where tasks change, with its own tests |

**Recommended:** Option A. DA-1 gives every role "my tasks", and a task's owner is who it belongs
to (OB-1). Rows link to the checklist, so there is still one place where a task is marked done.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 4 of 5: HR's approvals and "off this week"

**Where this comes from**: spec User Story 3 scenario 16, FR-022 and FR-025. PRD DA-1 says
"Manager: adds pending approvals and who is off this week. HR: adds headcount by department and
onboarding in progress."

**What's unclear**: whether Priya's home page also has the two Manager parts, and for whom. A
manager's parts cover their direct reports. HR may approve anyone's leave and view anyone's leave
(§5). Example: Vikram has no manager, so only HR can decide his request. Does it show on Priya's
home page? And does "Off this week" list her own team or all 150 people?

**Why it matters**: it decides two of the seven parts of the HR home page and what they read. With
500 people, the whole-company lists are longer.

**If we leave it open**: the plan picks one. Requests that only HR can decide may never show on
anyone's home page.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | HR sees both parts for the whole company: every request she may decide (5 oldest, with a link to the rest) and everyone off this week | Same list as Approvals, so nothing new to work out. Requests with no manager show on Home. "Off this week" can be a long list in a big company |
| B | HR sees both parts for her own direct reports only, like a manager | Short lists. Requests from people with no manager show only in Approvals, so HR must remember to look there |
| C | HR sees "Waiting for your approval" for the whole company, and no "Off this week" | Shorter page. But DA-1's "adds" reads as HR keeping the manager parts, so one part would be missing |

**Recommended:** Option A. DA-1 says each role "adds" to the one before, and §5 gives HR "All"
for both approving and viewing leave. It also puts the no-manager requests (LV-5) where HR will
see them.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 5 of 5: How HR filters the log

**Where this comes from**: spec User Story 4 scenarios 5 to 8 and FR-040. PRD DA-2 says "HR can
filter the log" and names no filter.

**What's unclear**: which filters the Activity log screen has. Each entry holds who did it, what
they did, which record it was about, and when. Example: Priya wants to know who changed Sara's
manager last week. Does she filter by Sara, by "Edited an employee", or by the dates?

**Why it matters**: DA-2 is checked on the live URL, so "HR can filter" needs an exact meaning.
Each filter is a control, a read and tests. A filter by "the person it is about" is harder than
the others: a leave request or a task belongs to a person, but a holiday or a leave type doesn't.

**If we leave it open**: the plan picks the filters, and the walkthrough has nothing exact to
check DA-2 against.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Three filters: who did it, kind of change, and a date range | Covers the three things every entry has. Priya picks "Edited an employee" and last week, then reads the few rows. Nothing extra stored |
| B | As A, plus "about this person": changes to that person's record, leave requests and tasks | The best answer to "what happened to Sara?". More work: the plan must tie each entry to a person, and that may need a change to stored data that must be safe for the live site |
| C | Two filters: kind of change and a date range | Least to build. HR can't ask "what did Arjun do?" |

**Recommended:** Option A. It meets DA-2 with what every entry already records (actor, action,
time), and it needs no change to stored data. B is a good later step.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

## Smaller points the spec assumed without asking

These have a clear enough answer in the PRD or in earlier phases, so they are not questions. Tell
the coordinator if any is wrong.

| Point | What the spec assumes | Why |
|---|---|---|
| No second copy | Phase 4 never copies the template. It shows the tasks phase 2 made | 002 FR-014 (its Q4, answer B) |
| "New hire" | A person whose status is Onboarding | 001 status model; OB-3 |
| "Own joiners" | The Manager tasks of a manager's direct reports. Not their HR, IT or New hire tasks | 001 permissions contract |
| IT tasks | HR Admins mark them. There is no IT sign-in | §5 "HR and IT tasks" |
| New hire's own tasks | Only the new hire marks them, HR can't. A new hire who never does them stays Onboarding | §5 "Own tasks" |
| Undo | None. A done task can't be reopened, and Active doesn't go back to Onboarding. One click, no confirmation | OB-3 names no undo; 003 decisions are final too |
| The last task | The same save makes the person Active. One log entry holds the task and the status change | OB-3; saving writes one entry per change, as "Add employee" does |
| Join date changed later | Due dates stay as they were | 002's edit doesn't touch the checklist |
| Overdue | Open, and due before today. Due today is not overdue | OB-2 |
| Next task | The open task with the earliest due date | OB-2 |
| What a new hire sees | Their whole checklist, with every owner and due date | §2 "visible onboarding" |
| Finished checklists | Not listed anywhere after the person is Active. The log keeps who did what | OB-2 is about new hires |
| A new hire is exited | They leave the list, and their tasks can't be marked done | 002: exit changes no other record |
| Home: "my requests" | My 5 latest leave requests, with a link to My leave | DA-1; leave is the only kind of request |
| Home: approve | "Approve" works on Home in one click. "Reject" opens phase 3's reject step | §2 "approves a request from the home page" |
| Home: tasks | Rows link to the checklist. Tasks are marked done there only | Keeps one place where a task changes |
| "This week" | Monday to Sunday, company time zone. Approved leave only. Names and dates, no leave type | DA-1; §6 dates |
| Headcount | People who are not Exited, by department. A total, then one bar and number per department, largest first, one colour | DA-1; `dataviz` skill |
| Log page | Newest first, 50 on a page, names and plain labels instead of ids. No export, no text search | DA-2 |
| What isn't logged | Signing in, switching user, and opening a page | DA-2 lists creates, updates, approvals and task changes |
| Sample data | No new sample records. Tasks the seed marks done have no log entry | 001 seed |
| Stored data | No new kind of record. Any change must work with the code already live | 001 log, decision Y1 |

## Notes for the coordinator

- `/speckit-specify` is done: `specs/004-onboarding/spec.md` and `checklists/requirements.md`.
- I skipped the `before_specify` git hook and the `speckit-git-commit` prompts, as told. I
  created and switched no branch, and committed nothing.
- `.specify/feature.json` in this worktree now says `specs/004-onboarding`.
- `/speckit-clarify`: I did not ask in the terminal. The five questions above are the whole
  queue. The checklist item "No [NEEDS CLARIFICATION] markers remain" stays unticked until the
  owner answers.
- After the owner answers, I will add the `## Clarifications` section, replace each "(working
  assumption, Qn)" in the spec, and tick the last checklist item.
- **Q1 touches the constitution.** Principle VI says HR must be able to change the template "as
  data". Option A reads that as "stored as data, no code change needed", without a screen. If the
  owner reads it as "HR needs a screen", that is option B and a PRD §5 row first.
- **Q2 changes a phase 1 rule.** Option A adds one case to the `onboarding.complete_task` rule
  in `001-foundation/contracts/permissions.md` ("An HR Admin counts here only as that person's
  manager (assumed)"). The plan would amend it through this spec.
- Two things the plan must settle, not the owner:
  - Saving writes at most one log entry per change (002 `contracts/changes.md` §1). So the last
    task and the status change share one entry (spec FR-035).
  - The log screen filters by who did it and by date. Phase 1 indexed the log by time and by
    record, not by actor. If the plan adds an index, it is an addition the live code doesn't
    notice (decision Y1).
- The home page reuses phase 3's pending list and balance cards (003 plan, note 7). Nothing in
  the spec asks for a second way to approve or a second balance rule.
- `CLAUDE.md` still points at `specs/001-foundation/plan.md`. I may write only under
  `specs/004-onboarding/`, so that line is yours to change after `/speckit-plan`.
