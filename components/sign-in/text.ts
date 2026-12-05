// The words on the sign-in page (006 Story 8 check 7, Story 9 checks 1 and 2).

export const SIGN_IN_TEXT = {
  title: "Sign in to PeopleHub",
  demo: "This is a demo. Everyone here is made up, and all data is sample data.",
  cantSignIn: "That person can't sign in. Choose someone else.",
  empty: "No sample users yet. Load the sample data first.",
  addedHeading: "People added by HR",
  addedHelp: "New people HR has added, newest first.",
};

/** What you can try: the five-minute demo of PRD §9, in its order, plus one thing for the others. */
export const TRY_TEXT = {
  heading: "What you can try",
  steps: [
    "Sara asks about her annual days and applies for 2 days.",
    "Arjun approves it.",
    "Priya adds a new engineer.",
    "The new engineer signs in for their first day.",
  ],
  where: "Each person's step is under their name.",
  /** Under each sample person's name, by full name. */
  byPerson: {
    "Sara Khan": "Step 1: ask the assistant how many annual days you have. Then apply for 2 days.",
    "Arjun Mehta": "Step 2: approve Sara's request from Home, then see her as on leave.",
    "Priya Nair": "Step 3: add a new engineer and see their checklist. Then open the Activity log to see every step.",
    "Vikram Rao": "Also try: apply for leave. You have no manager, so HR decides it.",
    "Kabir Das": "Also try: open your checklist and finish a task.",
    "Meera Iyer": "Also try: open My team to see your 12 people.",
  } as Record<string, string>,
  /** Under "People added by HR". */
  added: "Step 4: sign in as the new engineer to see their first day.",
};

/** What a sample person can try, if the demo names them. */
export function tryFor(fullName: string): string | undefined {
  return Object.hasOwn(TRY_TEXT.byPerson, fullName) ? TRY_TEXT.byPerson[fullName] : undefined;
}

/** Reset demo data: the button, its one confirm step, and what happens after. */
export const RESET_TEXT = {
  heading: "Start again",
  what: "Puts all sample people, leave and tasks back as they were at the start. Everyone using the demo sees the change.",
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
