// The words on the sign-in page (006 Story 8 check 7, Story 9 checks 1 and 2).

export const SIGN_IN_TEXT = {
  title: "Who are you today?",
  tagline: "Leave, people and onboarding in one calm place.",
  demo: "A demo with made-up people. Choose one to sign in as them.",
  signedOut: (name: string) => `Signed out of ${name}.`,
  continueAs: (firstName: string) => `Continue as ${firstName} \u2192`,
  signingIn: "Signing in\u2026",
  chooser: "Choose who to sign in as",
  sampleHeading: "Sample people",
  cantSignIn: "That person can't sign in. Choose someone else.",
  empty: "No sample people yet.",
  addedHeading: "Added by HR",
};

/** One warm line about each sample person, by name: who they are and what to try. Anyone else gets the line for their role. */
export const TRY_AS: Record<string, string> = {
  "Priya Nair": "Runs the place. Approves leave and welcomes new hires.",
  "Arjun Mehta": "Leads a team. Has Sara's leave request waiting.",
  "Sara Khan": "Needs a break. Ask for 2 days off.",
  "Vikram Rao": "Sits at the top. Approves requests nobody else can.",
  "Kabir Das": "Just joined. Work through the first-week checklist.",
  "Meera Iyer": "Looks after a big team of 12. See the full picture.",
};
export const TRY_AS_ROLE = {
  hr_admin: "Looks after people, leave rules and onboarding.",
  manager: "Leads a team. Approve their leave.",
  employee: "Apply for leave and check your balance.",
} as const;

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
