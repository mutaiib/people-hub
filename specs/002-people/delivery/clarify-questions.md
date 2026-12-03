# Clarify questions: People (Phase 2)

**From**: planner2 | **Date**: 2026-12-03 | **Spec**: [../spec.md](../spec.md)
**For**: the owner. Agents don't answer these.

Five questions. Each has a recommended answer, and the spec already uses that answer as a working
assumption. Reply with one line, for example: `Q1: yes, Q2: B, Q3: yes, Q4: A, Q5: B`. "yes" takes
the recommendation. Nothing is written into the spec's Clarifications section until you answer.

---

### Question 1 of 5: Who sees phone and emergency contact

**Where this comes from**: spec FR-009 and User Story 2, scenario 7. PRD ER-3 says "Employees can
edit only their own phone and emergency contact". PRD ER-2 says anyone can search the directory.

**What's unclear**: the PRD says who may *edit* contact details, but not who may *see* them. For
example, when Sara opens Arjun's profile, does she see his phone number and his emergency contact?
Does Arjun see Sara's?

**Why it matters**: these are the most personal fields we hold. The answer sets one row of the
permission rules, what the profile screen shows each role, and the permission tests.

**If we leave it open**: the plan picks one, and we may show personal details to 150 people that
HR meant to keep private.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Only the person themselves and HR Admins | Sara sees her own. Priya sees everyone's. Arjun doesn't see his team's. Fewest eyes on personal data; simplest rule and tests |
| B | The person, HR Admins, and their direct manager | As A, and Arjun also sees his direct reports' phone and emergency contact. One more rule and its tests |
| C | Phone for everyone; emergency contact only for the person and HR Admins | The directory works as a phone book. Two different rules for two fields, so more to build and test |
| D | Both fields for everyone | Simplest to build. Everyone's emergency contact is open to all 150 people |

**Recommended:** Option A. The PRD gives no reason for anyone else to see these fields, and
constitution Principle II says "HR data is personal". We can widen it later without rework; taking
access away later is harder.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 2 of 5: Who can be someone's manager

**Where this comes from**: spec FR-025 and User Story 3, scenario 4. The phase 1 plan left this
for you: "Does giving someone a direct report make them a Manager? Today the role decides, not the
tree" (`001-foundation/plan.md`, Open Points, item 4).

**What's unclear**: each person has a role (HR Admin, Manager, Employee) and, separately, a
manager. Nothing stops HR from choosing Sara, whose role is Employee, as someone's manager. Under
the phase 1 rules Sara still couldn't approve that person's leave, because her role is Employee.

**Why it matters**: it decides who appears in the manager list on the add and edit forms, whether
a role can change by itself, and who approves leave in phase 3.

**If we leave it open**: HR can create a "manager" who can't approve anything. Their team's leave
requests would then go to nobody, or the plan would guess a fix.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Only people whose role is Manager or HR Admin | The manager list shows only those people. To make Sara a manager, HR first changes her role, then gives her reports. HR also can't change a role to Employee while people report to that person. One extra tested rule |
| B | Anyone who is not Exited; roles never change by themselves | The manager list shows everyone. If HR picks an Employee, that person gets no manager rights, and their reports' leave goes to HR in phase 3. Nothing extra to build, but easy to get wrong |
| C | Anyone who is not Exited; PeopleHub makes them a Manager automatically | Giving Sara a report changes her role to Manager, and she gains approval rights without HR choosing that. Taking her last report away raises the question of changing her back. Most work, and rights change as a side effect |

**Recommended:** Option A. It keeps the phase 1 rule "role decides" (`contracts/permissions.md`,
Notes), so the tree and the rights can never disagree. Rights change only when HR changes a role
on purpose, and that change is logged.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 3 of 5: Can HR add or rename departments

**Where this comes from**: spec FR-015. PRD §7 says phase 2 builds "Records, profiles,
departments, reporting lines". But no requirement (ER-1 to ER-4) mentions adding or changing a
department, and neither does the §5 table.

**What's unclear**: does "departments" mean a screen where Priya adds, renames or removes
departments? Or does it mean each person has a department, shown on their profile and used as a
directory filter? The sample company already has 6 departments.

**Why it matters**: a department screen is one more set of pages, one more permission, more rules
(what happens to people in a removed department?) and more log entries.

**If we leave it open**: the plan either builds a screen no requirement asks for, or leaves it out
when you expected it.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | No department screen. HR picks from the existing 6 | Departments show on profiles, in the add and edit forms and as a filter. A new department would need a change to the sample data. Nothing extra to build |
| B | HR can add and rename departments | A small "Departments" screen, a new permission for HR, name rules (unique, not empty) and log entries. More to build and test. The PRD should gain a requirement first |
| C | As B, and HR can also remove an empty department | As B, plus a rule that refuses removing a department that still has people |

**Recommended:** Option A. Our rule is "no task without a spec requirement, no requirement without
the PRD", and no ER requirement covers managing departments. Choosing a department for each person
and filtering by it already meets ER-1 and ER-2. If you want B or C, the PRD needs a new
requirement first.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 4 of 5: Status of a newly added employee

**Where this comes from**: spec FR-014 and User Story 3, scenario 1. PRD OB-1 says "Adding an
employee creates an 8-task checklist". PRD OB-3 says "When all tasks are done, status changes to
Active". Both are phase 4. The add screen is phase 2.

**What's unclear**: when Priya adds someone in phase 2, there is no checklist yet. If the new
person starts as Onboarding, nothing in phases 2 and 3 can make them Active. If they start as
Active, they skip onboarding for good.

**Why it matters**: it decides what the add form saves, whether phase 2 touches onboarding tasks
at all, and what phase 4 must do for people added before it ships.

**If we leave it open**: the plan guesses. Either phase 2 quietly builds part of phase 4, or phase
4 finds new hires with no checklist and no rule for them.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Start as Onboarding, with no checklist until phase 4 | Phase 2 stays inside ER-1 to ER-4. People added before phase 4 stay Onboarding. The phase 4 spec must give a checklist to anyone Onboarding who has none. Until then they can use the app as normal |
| B | Start as Onboarding, and copy the 8 template tasks now | The checklist exists from day one, in the same save as the new person. It pulls a part of OB-1 from phase 4 into phase 2: more rule code and tests now, and the tasks stay invisible until phase 4 |
| C | HR chooses Onboarding or Active on the add form | One more field. HR can add an existing staff member as Active. People added as Onboarding still wait for phase 4, as in A |

**Recommended:** Option A. The brief for this phase is "nothing from phases 3 to 5", and OB-1
belongs to phase 4. The data is sample data, and the phase 4 spec can cover earlier hires in one
line. Note the cost of A: constitution Principle IV says to copy the tasks "when HR adds an
employee", so phase 4 must also change the add step. If you would rather build that once, pick B.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 5 of 5: Which exit date HR can record

**Where this comes from**: spec FR-020 and User Story 5, scenario 1. PRD ER-1 says "HR can add,
edit and exit an employee" and says nothing about a date. The phase 1 data model holds an exit
date for every Exited person.

**What's unclear**: when Priya exits someone, which date is recorded? Always today? A date she
picks? Could she enter next Friday for someone working their notice?

**Why it matters**: a future date means a person who is "leaving but still here". That needs a new
in-between state, a rule for when they lose access, and something that flips them to Exited on the
day. None of that is in the PRD.

**If we leave it open**: the plan picks one, and the exit form and its tests may be rebuilt.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Always today. No date field | Priya confirms, and the person is Exited as of today. Simplest form and rule. If HR records an exit a day late, the date is a day late |
| B | Priya picks a date: today or earlier, never before the join date | One date field, filled in as today. Two extra checks and their tests. The person is Exited at once either way |
| C | Priya picks any date, including a future one | Needs a "leaving on <date>" state and an automatic change on that day. Much more work, and it needs a PRD change first |

**Recommended:** Option A. It is the least that meets ER-1, and the person becomes Exited at once,
which is all the phase 1 rules need ("an exit takes effect on the very next request"). B is a
small, safe step up if you want the true last day on record. C is outside the PRD.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

## Smaller points the spec assumed without asking

These have a clear enough answer in the PRD or in phase 1, so they are not questions. Tell the
coordinator if any is wrong.

| Point | What the spec assumes | Why |
|---|---|---|
| Exited people in the directory | Every role can see them by choosing the Exited filter. They are hidden until then | ER-2: "Anyone can ... filter by ... status (Onboarding, Active, Exited)" |
| Manager is "required" | The field must be answered, but "No manager" is a valid answer | LV-5 and the sample company both have people with no manager |
| Working or On leave today | Shown to the team's manager and to HR Admins. "On leave" means an approved request includes today | ER-3, and the §5 row "View balances and leave history" |
| HR edits contact details | HR can edit anyone's phone and emergency contact | §5 "Add, edit, exit employees" has no limit for HR |
| Exited records | Read-only. No way back from Exited | `001-foundation/data-model.md`, Status changes |
| HR exits herself | Allowed. She is sent to the sign-in list | The PRD names no rule against it. Reloading the sample data undoes it |
| Moving a team | One person at a time, through Edit | No PRD requirement for a bulk move |
| Log entry content | Only the fields that changed. A save that changes nothing writes no entry | DA-2: "before and after values" |

## Notes for the coordinator

- `/speckit-specify` is done: `specs/002-people/spec.md` and `checklists/requirements.md`.
- I skipped the `before_specify` git hook, as told. The branch already existed.
- I did not update `.specify/feature.json`. It still says `specs/001-foundation`, and I may write
  only under `specs/002-people/`. Set it to `specs/002-people` before `/speckit-plan`, or check
  that the scripts find the folder from the branch name.
- For the same reason I did not run `check-prerequisites.sh` for `/speckit-clarify`. I used
  `specs/002-people/spec.md` directly.
- After the owner answers, I will add the `## Clarifications` section, replace each "(assumed,
  Qn)" and each [NEEDS CLARIFICATION] marker, and tick the last checklist item.
