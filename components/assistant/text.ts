// Screen text for the HR assistant, word for word from specs/005-assistant/contracts/routes.md.

import { COMMON_TEXT } from "@/components/people/text";
import type { FixedKind, NextStep, QuestionsLeft, SourceKey } from "@/lib/domain/assistant";
import type { Role } from "@/lib/types";

export const ASSISTANT_TEXT = {
  heading: "HR assistant",
  boxLabel: "Your question",
  examplesHeading: "Try asking",
  lookingUp: "Looking that up…",
  /** The error page can't know the look, so it names no one (006 Story 12 check 37). */
  loadError: "We can't load the HR assistant.",
  /** The pet's name for every look but Orange, and with the pet off (006 Story 12 check 37). */
  petName: "Biscuit",
  /** Shown only, never read out or played. */
  petWoof: "Woof!",
  petHi: "Hi!",
  /** The buttons on Biscuit's chat bubble. */
  closeLabel: "Close",
  minimiseLabel: "Minimise",
  /** The line under Biscuit's name in its chat bubble. */
  petAbout: "Your leave, holidays and policy",
  /** The menu item that appears when Biscuit is off on this device. */
  navLabel: "HR assistant",
  /** My profile's "This device" card. */
  deviceTitle: "This device",
  deviceHelp: "These settings are kept in this browser only.",
  /** The look picker's heading names no pet: it offers both names (006 Story 12 check 37). */
  petLookLabel: "Pet",
  petLookPup: "Pup",
  petLookCorgi: "Corgi",
  petLookOrb: "Orb",
  petLookMochi: "Mochi",
  petLookOrange: "Orange",
  petLookOff: "Off",
  /** The pet's name when the orange cat look is chosen (owner, 5 Dec 2026: named after their cat). */
  petNameOrange: "Orange",
  /** This device: send the pet to nap off-screen, or wake it (Story 12 check 38). */
  petNap: "Let him nap",
  petWake: "Wake him",
  playLabel: "Play animations",
  playHelp: "Turns off moving effects on this device.",
  playOn: "On",
  playOff: "Off",
};

/**
 * The line under the HR assistant page's heading, in the look's name: "Orange answers…", or
 * "Biscuit answers…" (006 Story 12 check 37).
 */
export function assistantIntro(name: string): string {
  return `${name} answers from your leave, holidays and the leave policy. It sees only your own data.`;
}

/** The pet's chat box, in the chosen look's name (006 Story 12 check 37). */
export function petPlaceholder(name: string = ASSISTANT_TEXT.petName): string {
  return `Ask ${name} about your leave…`;
}

export function petChatHello(firstName: string): string {
  return firstName ? `Hi ${firstName}! What would you like to know?` : "Hi! What would you like to know?";
}

/** Biscuit's hello, once a visit (006 check 39). `name` is the pet's name for the chosen look. */
export function petGreeting(firstName: string, name: string = ASSISTANT_TEXT.petName): string {
  return firstName ? `Hi ${firstName}! I'm ${name}. Ask me about your leave.` : `Hi! I'm ${name}. Ask me about your leave.`;
}

/** The pet's button label: "Ask Biscuit", or "Ask Orange". */
export function petAskLabel(name: string): string {
  return `Ask ${name}`;
}

/** The small "zzz" button while the pet naps off-screen (Story 12 check 38). */
export function petWakeLabel(name: string): string {
  return `Wake ${name}`;
}

/** This device's corner button and its reasons, with the pet's name. */
export function petHomeLabel(name: string): string {
  return `Put ${name} back in the corner`;
}
export function petHomeOffReason(name: string): string {
  return `${name} is off.`;
}
export function petHomeAlreadyReason(name: string): string {
  return `${name} is already in the corner.`;
}

export const EXAMPLES: readonly string[] = [
  "How many sick days do I have left?",
  "Is 26 January a holiday?",
  "Do unused days carry over to next year?",
];

export const tryAgain = COMMON_TEXT.tryAgain;

/** Biscuit's own answer to "what can you do?" (006 Story 12 check 1), never from the AI. */
export const HELP_REPLY =
  "I can answer questions about your own leave balances, company holidays and the leave policy. I can't change anything or see other people's leave.";

/** The questions to tap under the help reply and the "can't answer" reply. Each is one the tools answer. */
export const HELP_EXAMPLES: readonly string[] = [
  "How many annual leave days do I have left?",
  "When is the next company holiday?",
  "Can I carry leave over to next year?",
];

/** Names the group of questions to tap for a screen reader. */
export const EXAMPLES_LABEL = "Questions to try";

/** The quiet line under the box (006 Story 12 check 3). */
export function questionsLeftText({ left, againAt }: QuestionsLeft): string {
  if (left > 0) return left === 1 ? "1 question left this hour" : `${left} questions left this hour`;
  return againAt ? `No questions left. You can ask again at ${againAt}.` : "No questions left this hour.";
}

const SOURCE_NAMES: Record<SourceKey, string> = {
  policy: "Leave policy",
  holidays: "Holiday list",
  balances: "Your leave balances",
};

export function sourceName(key: SourceKey): string {
  return SOURCE_NAMES[key];
}

/** The line under an answer. The sources come already in order (sourceKeys). */
export function sourceLine(sources: readonly SourceKey[]): string {
  const names = sources.map(sourceName).join(", ");
  return sources.length === 1 ? `Source: ${names}` : `Sources: ${names}`;
}

const FIXED_REPLIES: Record<FixedKind, { text: string; forApprovers?: string }> = {
  not_in_sources: {
    text: "I can't answer that. I can help with your own leave balances, company holidays and the leave policy. For anything else, please ask the HR team.",
  },
  other_people: {
    text: "I can only see your own leave balances. I can't look up other people's records.",
    forApprovers: "You can see a team member's leave from their profile in People.",
  },
  cannot_change: {
    text: "I can't change anything in PeopleHub. To apply for leave or cancel it, use My leave.",
    forApprovers: "To approve or reject a request, use Approvals.",
  },
  own_requests: { text: "I can't see your leave requests. You can see them in My leave." },
  working_days: {
    text: "I don't count working days. The apply form in My leave shows the working days before you submit.",
  },
  whole_question: { text: "I don't remember earlier questions. Please ask your whole question again." },
};

/** A Manager and an HR Admin get one more sentence on some replies. */
export function fixedReplyText(key: FixedKind, role: Role): string {
  const { text, forApprovers } = FIXED_REPLIES[key];
  return role !== "employee" && forApprovers ? `${text} ${forApprovers}` : text;
}

const QUESTION_ERRORS = {
  empty: "Type a question first.",
  too_long: "Your question is too long. Keep it under 500 characters.",
};

export function questionErrorText(error: "empty" | "too_long"): string {
  return QUESTION_ERRORS[error];
}

export const limitedText = "You have asked a lot of questions. Try again in a while, or ask the HR team.";

/** 005 FR-028. The server can't know the look, so it names no one (006 Story 12 check 37). */
export const unavailableText =
  "The HR assistant isn't available right now. You can see your balances in My leave, or ask the HR team.";

/**
 * The AI account has run out of credits (owner, 5 Dec 2026). Shown as the pet's own reply, so it
 * speaks for itself and names no one: the server can't know the look (006 Story 12 check 37).
 */
export const outOfCreditsText =
  "I've run out of credits for now ☹️ You can still see your balances in My leave, or ask the HR team.";

export const noAccessText = "You don't have access to this";

/** The links under a reply, outside its text (006 Story 10 check 12). */
export const NEXT_STEP_LINKS: Record<NextStep, { label: string; open: string; href: string }> = {
  apply: { label: "Apply for leave", open: "Open Apply for leave", href: "/my-leave/apply" },
  my_leave: { label: "My leave", open: "Open My leave", href: "/my-leave" },
  approvals: { label: "Approvals", open: "Open Approvals", href: "/approvals" },
};

/** Names the group of links for a screen reader. */
export const NEXT_STEPS_LABEL = "Next steps";

/** Biscuit's hello on hover: "Hi Meera!", or "Hi!" when the name is not known. */
export function petHello(firstName: string): string {
  return firstName ? `Hi ${firstName}!` : "Hi!";
}
