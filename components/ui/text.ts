// The words every screen shares: its loading, error and "back" text.

import { formatNumber } from "@/components/ui/format";

export const UI_TEXT = {
  loading: "Loading",
  tryAgain: "Try again",
  somethingWentWrong: "Something went wrong",
  searchPerson: "Type a name",
  noPersonFound: "No one with that name",
  /** The line under a form's buttons after Send: "3 fields need attention: Manager, Role, Department". */
  fieldsNeedAttention: (n: number) => `${n} ${n === 1 ? "field needs" : "fields need"} attention:`,
} as const;

/**
 * The words every group uses for the same thing (006, T091). A screen text file takes its words
 * from here, so one idea has one name.
 */
export const VOCAB = {
  /** What a balance is called: "days left", never "available". */
  daysLeft: (n: number) => `${n} ${n === 1 ? "day" : "days"} left`,
  /** The first line of an empty picker: "Choose …", never "Select …". */
  choose: (what: string) => `Choose ${what}`,
  /** A past date reads "Joined", a coming one "Joins". */
  joined: (isoDate: string, today: string) => (isoDate > today ? "Joins" : "Joined"),
  /** A request waiting on a manager reads "Waiting for approval", or "Waiting" where space is tight. Never "Pending". */
  waiting: { full: "Waiting for approval", short: "Waiting" },
} as const;

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The words of the shared month calendar (`leave-calendar.tsx`, Story 11 checks 22 and 33). */
export const CALENDAR_TEXT = {
  viewLabel: "Shown as",
  calendar: "Calendar",
  previous: "Previous",
  next: "Next",
  thisMonth: "This month",
  today: "Today",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  /** The month's count beside its name: "3 days off" on one person's calendar. */
  daysOff: (n: number) => `${n} ${n === 1 ? "day" : "days"} off`,
  /** One person's month: "3 days off · 2 waiting", or "2 days waiting" when none is approved yet. */
  daysOffWaiting: (off: number, waiting: number) =>
    off === 0 ? `${waiting} ${waiting === 1 ? "day" : "days"} waiting` : `${off} ${off === 1 ? "day" : "days"} off${waiting > 0 ? ` · ${waiting} waiting` : ""}`,
  /** The same in Home's narrow card: "3 off · 2 waiting". */
  daysOffShort: (off: number, waiting: number) => (off === 0 ? `${waiting} waiting` : `${off} off${waiting > 0 ? ` · ${waiting} waiting` : ""}`),
  /** The small key under Home's month. */
  keyApproved: "Off",
  keyWaiting: "Waiting",
  keyHoliday: "Holiday",
  /**
   * A calendar of people, counted as one person's month is (v1.2.1): "3 people off · 2 waiting",
   * where only someone with approved leave that month is off; "2 people waiting" when nobody is.
   */
  peopleOffWaiting: (off: number, waiting: number) =>
    off === 0
      ? `${waiting} ${waiting === 1 ? "person" : "people"} waiting`
      : `${off} ${off === 1 ? "person" : "people"} off${waiting > 0 ? ` · ${waiting} waiting` : ""}`,
  /** The month's holidays under a phone's grid, where a holiday is a bar with no words (v1.2.1). */
  holidaysLabel: "Holidays this month",
  holidayLine: (date: string, name: string) => `${date} · ${name}`,
  /** "December 2026" for a month key written YYYY-MM. */
  title: (key: string) => `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`,
  /** "Dec 2026": the title in a narrow calendar, so the count beside it fits on the one line. */
  shortTitle: (key: string) => `${MONTH_NAMES[Number(key.slice(5, 7)) - 1].slice(0, 3)} ${key.slice(0, 4)}`,
  more: (n: number) => `+${n} more`,
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  weekend: "Weekend",
  nobody: "No one off",
  /** One line of a day's tip: "Asha Mishra · half day · approved". */
  entry: (label: string, halfDay: boolean, waiting: boolean) =>
    `${label}${halfDay ? " · half day" : ""} · ${waiting ? "waiting for approval" : "approved"}`,
} as const;

/** The words of the leave strips (`leave-strip.tsx`). */
/** The tip on a leave meter or ring (owner audit, 6 Dec 2026): only the parts that aren't zero. */
export const METER_TEXT = {
  /** "Casual: 6 of 6 left", "Annual: 14 of 18 left, 1 waiting, 3 used". */
  tip: (name: string, left: number, pending: number, used: number, allocated: number) =>
    [
      `${name}: ${formatNumber(left)} of ${formatNumber(allocated)} left`,
      pending > 0 ? `${formatNumber(pending)} waiting` : null,
      used > 0 ? `${formatNumber(used)} used` : null,
    ]
      .filter(Boolean)
      .join(", "),
} as const;

export const STRIP_TEXT = {
  /** A day of a person's own leave with no type given. */
  yourLeave: "Your leave",
} as const;
