// Screen text for Home, word for word from specs/004-onboarding/contracts/routes.md, "Home".

export const HOME_TEXT = {
  headings: {
    approvals: "Waiting for your approval",
    welcome: "Your first weeks",
    myTasks: "My tasks",
    myLeave: "My leave",
    daysLeft: "Days left",
    leaveMonth: "Your leave this month",
    whosOff: "Who's off",
    onboarding: "Onboarding",
    yourRequests: "Your requests",
    holidays: "Coming holidays",
  },
  notEnoughDays: "Not enough days",
  waitWithManagers: (n: number) => `None for you. ${n} ${n === 1 ? "waits" : "wait"} with managers.`,
  openMyLeave: "Open My leave",
  openOnboarding: "Open Onboarding",
  partError: "Something went wrong",
};

export const MY_TASKS_TEXT = {
  columns: { task: "Task", for: "For", due: "Due" },
  you: "You",
  /** A task's due day on a phone row: "due today", "due in 4 days"; a late one: "was due Sat 28 Nov". */
  dueOn: (relative: string) => `due ${relative}`,
  wasDue: (date: string) => `was due ${date}`,
  caption: "My tasks",
  emptySpan: { week: "Nothing due this week", next: "Nothing due next week" },
  /** An empty week whose other week has tasks says where they are (owner, 5 Dec). */
  elsewhere: { week: (n: number) => `${n} due next week`, next: (n: number) => `${n} due this week` },
  spans: { week: "This week", next: "Next week" },
  /** The main button of a new hire's Home: the task's name sits in Your first weeks. One name for this
   * action everywhere, as on the checklist (Story 12 check 41). */
  openTask: "Go to task",
};

/** Home's "My leave" card (Story 11 check 32). */
export const MY_LEAVE_PART_TEXT = {
  noLimit: "Your leave types have no yearly limit.",
  calendarLabel: "Your leave this month",
  /** On a phone, the month on Home is this link to My leave's Calendar tab (Story 12 check 11). */
  seeCalendar: "See calendar",
};

/** Home's "Who's off" card: today only (006 Story 11 check 38). */
export const WHOS_OFF_TEXT = {
  /** Read aloud for the "+ N" link: the names it stands for. */
  moreNames: (names: string[]) => `Also off: ${names.join(", ")}. Open the team calendar.`,
  noOne: "No one off for the next two weeks",
  halfDay: "(half day)",
  openLabel: "Open the leave calendar",
};

/** A new hire's progress card on Home (006 Story 11 check 10). Not a second "Welcome" under the greeting (Story 12 check 41). */
export const WELCOME_TEXT = {
  heading: "Your first weeks",
  progress: (done: number, total: number) => `${done} of ${total} done`,
  next: (title: string) => `Next: ${title}`,
  barLabel: "Your checklist",
};

/** Home's "Your requests" and "Coming holidays" cards for people without Who's off (006 Story 11 check 39). */
export const EMPLOYEE_HOME_TEXT = {
  noRequests: "No leave booked yet",
  apply: "Apply for leave",
  openRequests: "Open My leave",
  openHolidays: "Open the leave calendar",
  noHolidays: "No coming holidays",
};
