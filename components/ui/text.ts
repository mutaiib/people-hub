// The words every screen shares: its loading, error and "back" text.

export const UI_TEXT = {
  loading: "Loading",
  tryAgain: "Try again",
  somethingWentWrong: "Something went wrong",
  back: "Back",
  searchPerson: "Type a name",
  noPersonFound: "No one with that name",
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
  /** "Working" and "On leave" say where someone is today, on My team only. */
  today: { working: "Working", onLeave: "On leave" },
  /** "Onboarding", "Active" and "Exited" are only a person's status. */
  status: { onboarding: "Onboarding", active: "Active", exited: "Exited" },
  /** A request waiting on a manager reads "Waiting for approval", or "Waiting" where space is tight. Never "Pending". */
  waiting: { full: "Waiting for approval", short: "Waiting" },
} as const;
