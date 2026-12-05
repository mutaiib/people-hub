// The words on the sign-in page (006 Story 8 check 7, Story 9 checks 1 and 2).

export const SIGN_IN_TEXT = {
  title: "Sign in to PeopleHub",
  tagline: "Leave, people and onboarding in one calm place.",
  demo: "A demo with made-up people. Pick anyone to try it as.",
  personLabel: "Sign in as",
  personPlaceholder: "Choose a person",
  searchPlaceholder: "Type a name",
  submit: "Sign in",
  signingIn: "Signing in…",
  sampleHeading: "Sample people",
  cantSignIn: "That person can't sign in. Choose someone else.",
  empty: "No sample people yet.",
  addedHeading: "Added by HR",
};

/** What you can try: the five-minute demo of PRD §9, in its order. */
export const TRY_TEXT = {
  heading: "What you can try",
  steps: [
    "Sara applies for 2 days",
    "Arjun approves",
    "Priya adds a new engineer",
    "The new engineer signs in",
  ],
};

/** Reset demo data: the button, its one confirm step, and what happens after. */
export const RESET_TEXT = {
  heading: "Start again",
  what: "Puts all sample people, leave and tasks back as they were. Everyone using the demo sees the change.",
  open: "Reset demo data",
  confirm: "Reset demo data?",
  removed: "People and changes added since the start are removed.",
  submit: "Reset demo data",
  cancel: "Keep the data",
  done: "The demo data is back as it was at the start.",
  tooSoon: (seconds: number) =>
    `The demo data was reset less than a minute ago. Try again in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`,
  failed: "We couldn't reset the demo data. Nothing changed. Try again.",
};
