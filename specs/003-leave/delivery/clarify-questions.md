# Clarify questions: Leave (Phase 3)

**From**: planner3 | **Date**: 2026-12-04 | **Spec**: [../spec.md](../spec.md)
**For**: the owner. Agents don't answer these.

Five questions. Each has a recommended answer, and the spec already uses that answer as a working
assumption. Reply with one line, for example: `Q1: yes, Q2: B, Q3: yes, Q4: A, Q5: B`. "yes" takes
the recommendation. Nothing is written into the spec's Clarifications section until you answer.

---

### Question 1 of 5: What "yearly allocations" means

**Where this comes from**: spec FR-002, FR-036 and User Story 6. PRD LV-7 says "HR can configure
leave types, yearly allocations and holidays as data". Phase 1 stores two things: a "days per
year" number on each leave type, and one allocation per person, leave type and year.

**What's unclear**: which of the two numbers is a person's balance, and what HR changes. Two
examples. Priya adds a new engineer in People: phase 2 gives that person no allocations, so do
they have 18 Annual days or none? The client says "Annual is 21 days, not 18": how does Priya
change it for all 150 people, and for which year?

**Why it matters**: it decides the "allocated" number on every card, what the Leave settings
screen offers, and the balance rule and its tests. It affects every role.

**If we leave it open**: the plan picks one. New hires may show zero days, or a change to a leave
type may change nobody's balance.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | A person's own allocation counts if they have one. If not, the leave type's days per year counts. HR can set a type's days for everyone for one year (this year or next) in one step | New hires get the type's number without any extra step. Priya changes 18 to 21 for everyone for 2027 in one save, with one log entry. No screen for one person's allocation |
| B | As A, and HR can also change one person's allocation for a year | One more screen and form, its rules and tests. Useful for part-timers or a mid-year joiner. The PRD doesn't ask for it |
| C | Only the leave type's days per year counts, for every year. Per-person allocations are ignored | Simplest. But 2026 and 2027 can't differ, a change in December rewrites this year's balances, and one of the nine tables goes unused |
| D | Only a person's own allocation counts. No allocation means zero days | New hires have zero days until HR sets days for everyone again. HR must remember this after every add |

**Recommended:** Option A. It is the least that meets LV-7 for a whole company, it keeps new
hires from showing zero, and it needs no change to how data is stored. B is a safe step up if you
want per-person changes; it adds work that LV-7 doesn't name.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 2 of 5: Leave across New Year

**Where this comes from**: spec FR-005, FR-014 and Edge Cases "Across New Year". PRD §8 says
leave is "Granted 1 January; no carry-forward". The sample data has allocations for 2026 and
2027, and today is in December 2026.

**What's unclear**: allocations belong to a year, but a request can cross from one year to the
next. Example: Sara asks for 30 December 2026 to 4 January 2027. Which year's days does it use?
And when Sara opens My leave in December, do her cards show 2026, 2027 or both?

**Why it matters**: it sets the balance rule, the apply form's messages and what the cards show.
In a December demo, a request for January is likely.

**If we leave it open**: the plan picks one, and a January request may be checked against the
wrong year's balance.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | One request stays inside one calendar year. Across New Year, the person makes two requests. Cards show this year, with a switch to next year | Simplest rule and tests. Sara sees "Leave can't cross into a new year. Make one request for each year." A January request uses 2027 days and shows on the 2027 cards |
| B | A request may cross New Year. Its days are split, and each part is checked against its own year. Cards as in A | Friendlier for Sara. One request then counts in two years' cards, and the balance check, approval check and their tests all handle two years |
| C | As A, but the cards show this year only | Least to build. A person who applies for January can't see next year's numbers change, so "balances update at once" is hard to see |

**Recommended:** Option A. It keeps each request tied to one year's balance, which keeps the
leave maths simple and easy to test (PRD §6: "leave maths is where bugs cost money"). The year
switch costs little and lets a December demo show a January request.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 3 of 5: Leave for dates in the past

**Where this comes from**: spec FR-014 and Edge Cases "Dates allowed". PRD LV-2 lists the apply
form's fields but puts no limit on the dates.

**What's unclear**: whether a person may apply for dates that have already passed. Example: Sara
was ill on Monday and Tuesday and wants to record 2 Sick days on Wednesday.

**Why it matters**: it sets one check on the apply form and its tests. It also decides whether
sick leave can be recorded at all, since people rarely know about it in advance.

**If we leave it open**: the plan picks one. Either sick days can't be recorded afterwards, or
people can back-date leave with no limit.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Past dates are allowed, back to 1 January of this year. The manager still approves or rejects | Sara can record last week's sick days. One check: the dates are in this year or next year |
| B | No past dates. The start date is today or later | Strictest. Sick leave must be entered on the day or in advance, which often can't happen |
| C | Past dates only for some leave types, chosen by HR | A new setting per leave type, one more rule and its tests. The PRD doesn't name this setting |

**Recommended:** Option A. It lets the Sick type work as people use it, adds no setting, and the
approver stays in control. Dates stay inside this year and next year, where allocations and
holidays exist.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 4 of 5: Settings changed after requests exist

**Where this comes from**: spec FR-041, User Story 7 scenario 6, and Edge Cases "Holiday changed
after requests exist". PRD §6 says "Balances are never stored. They are calculated from
requests". Phase 1 also stores no day count on a request.

**What's unclear**: what happens to requests already made when HR changes a holiday or an
allocation. Example: Sara has an approved 3-day request. Priya then adds a holiday on one of
those days. Does Sara's request now count 2 days, giving her a day back? The other way round: if
Priya removes a holiday, Sara's request costs a day more and could take her below zero.

**Why it matters**: it decides whether a request's day count is fixed when it is made or follows
the current settings. It affects every card, the approval check and the tests.

**If we leave it open**: the plan picks one, and balances may shift in ways HR doesn't expect.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | Every count follows the current holidays and allocations. Available may go below zero; it shows as a negative number, and the person can't apply for that type until it is zero or more | Nothing is stored, as the PRD says. Adding a holiday gives days back by itself. Removing one, or lowering an allocation, can leave someone below zero for HR to sort out |
| B | A request's day count is fixed when it is made | Past requests never shift. But this stores a day count on each request, which needs a change to the stored data and moves away from "calculated from requests" |
| C | As A, but HR can't remove or move a holiday, or lower an allocation, if that would take anyone below zero | No negative balances. Each settings save must check every person, with more rules and tests. HR may be blocked from fixing a wrong holiday |

**Recommended:** Option A. It follows the PRD decision that nothing is stored, and it needs no
change to the data. A below-zero balance is rare and plain to see, and HR can put it right.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

### Question 5 of 5: Where a manager sees a person's leave

**Where this comes from**: spec User Story 5, FR-030 and FR-031. PRD §5 has the row "View
balances and leave history": All for HR, direct reports for a Manager, self for an Employee.

**What's unclear**: the PRD says who may see another person's balances and history, but not
where. Phase 1 named three leave sections: My leave, Approvals and Leave settings. None of them
is a place to look up one person. Example: Arjun wants to see Sara's past leave when she has no
pending request.

**Why it matters**: it decides whether phase 3 adds a page, where its link sits, and how the §5
row is checked for each role in the walkthrough.

**If we leave it open**: the plan picks a place, or the §5 row is met only in part.

| Option | Answer | What changes if you pick this |
|--------|--------|-------------------------------|
| A | A "View leave" link on the person's profile. It opens their cards and history, with no apply or cancel buttons | One new page that reuses the My leave layout, and one link on the phase 2 profile. Arjun reaches it from his own profile's list of direct reports; Priya from anyone's profile |
| B | Only inside Approvals: each pending request shows that person's balances and past requests | No new page. But balances and history can't be seen for a person with no pending request, so the §5 row is only partly met |
| C | A "Team leave" list in Approvals with one row per person, each opening their leave page | The page from A, plus a new list screen. More to build; close to the "team calendar" the PRD leaves for after the MVP |

**Recommended:** Option A. It meets the §5 row in full with the least new screen, and it uses the
profile that phase 2 already built. The menu doesn't change.

Reply with a letter (e.g., "A"), "yes" to take the recommendation, your own short answer, or
"explain more" for a longer explanation.

---

## Smaller points the spec assumed without asking

These have a clear enough answer in the PRD or in earlier phases, so they are not questions. Tell
the coordinator if any is wrong.

| Point | What the spec assumes | Why |
|---|---|---|
| Available | Allocated minus used minus pending. Pending days are held | LV-1 lists pending and available as separate numbers |
| Used | Approved days, past or still to come | §6: balances are "calculated from requests" |
| Unpaid leave | No limit. Overlap and zero-day rules still apply | Phase 1: no days per year "means no yearly allowance" |
| Overlap | Any shared date with the person's own Pending or Approved request, of any type. Two half days on one date still overlap | LV-4 names no exception; there is no morning or afternoon in the data |
| Half day | Only when start and end are the same day | `001-foundation/data-model.md`, leave requests |
| Reason | Optional | LV-2 lists it as a field; phase 1 stores it as optional |
| Weekend | Saturday and Sunday. No setting | LV-7 and §8 don't name the weekend as a setting |
| Approve | One click, no confirmation. Reject needs a comment | LV-5 |
| HR and people with a manager | An HR Admin can decide anyone's request except their own | §5: "Approve or reject leave: All" |
| Cancel | Only the person who asked. Approved leave: only while today is before the start date | LV-6; §5 "cancel own leave" |
| Decisions | Final. No undo, and no editing a request after it is sent | Not in LV-1 to LV-7 |
| Exited requester | Their pending requests leave Approvals and can't be decided | Phase 1: an Exited person has no rights; phase 2: exit changes no leave record |
| Leave types | Can be switched off, never removed. New types go last | History must keep its leave type |
| Holidays | Add, change, remove. One per date. This year and next year | LV-7 |
| "Set days for everyone" | Covers everyone who is not Exited. One log entry, not one per person | DA-2; phase 2 logs an add as one entry too |
| Approvals shows | Pending requests only, oldest first, with the person's available days | LV-5; SC "approve in under 30 seconds" |
| Stored data | No new kind of record and, as far as the spec can tell, no change to stored data | 001 log, A5 and Y1: one database serves the laptop and the live site |

## Notes for the coordinator

- `/speckit-specify` is done: `specs/003-leave/spec.md` and `checklists/requirements.md`.
- I skipped the `before_specify` git hook and the `speckit-git-commit` prompts, as told. I
  created and switched no branch.
- `.specify/feature.json` in this worktree now says `specs/003-leave`.
- `/speckit-clarify`: I did not ask in the terminal. The five questions above are the whole
  queue. The checklist item "No [NEEDS CLARIFICATION] markers remain" stays unticked until the
  owner answers.
- After the owner answers, I will add the `## Clarifications` section, replace each "(working
  assumption, Qn)" in the spec, and tick the last checklist item.
- One thing the plan must settle, not the owner: phase 2's add-employee creates no allocations.
  Under Q1 option A that is fine. Under option D, phase 3 would have to change a phase 2 flow.
